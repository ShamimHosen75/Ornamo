import type { Karat, MakingType, Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { computeSale, priceOldGold, round2 } from "./pricing";

type Tx = Prisma.TransactionClient | PrismaClient;

const karat = z.enum(["K24", "K22", "K21", "K18", "TRADITIONAL", "SILVER"]);
const making = z.enum(["PER_GRAM", "FLAT", "PERCENT"]);
const num = z.coerce.number().finite();

export const saleSchema = z.object({
  partyId: z.string().optional().nullable(),
  customerName: z.string().trim().max(120).optional().nullable(),
  customerPhone: z.string().trim().max(30).optional().nullable(),
  lines: z
    .array(
      z.object({
        itemId: z.string().optional().nullable(),
        description: z.string().trim().min(1).max(160),
        karat,
        weight: num.positive("Weight must be above zero"),
        rate: num.positive("Rate must be above zero"),
        makingType: making,
        makingCharge: num.min(0),
        stoneValue: num.min(0).default(0),
      }),
    )
    .min(1, "Add at least one item to the sale"),
  oldGold: z
    .array(
      z.object({
        description: z.string().trim().min(1).max(160),
        karat,
        weight: num.positive(),
        deductionPct: num.min(0).max(100),
        rate: num.positive(),
        isScrap: z.boolean().default(false),
      }),
    )
    .default([]),
  discount: num.min(0).default(0),
  payments: z
    .array(z.object({ methodId: z.string(), amount: num.positive(), reference: z.string().trim().max(80).optional().nullable() }))
    .default([]),
  note: z.string().trim().max(500).optional().nullable(),
});

export type SaleInput = z.infer<typeof saleSchema>;

export class SaleError extends Error {}

/**
 * Records a counter sale atomically: invoice, lines, old gold, payments,
 * stock moved to SOLD, and the customer's ledger. All money is recomputed here.
 */
export const createSale = async (
  tx: Tx,
  opts: { shopId: string; userId?: string; userName?: string; input: SaleInput; at?: Date },
) => {
  const { shopId, input } = opts;
  const at = opts.at ?? new Date();
  const shop = await tx.shop.findUniqueOrThrow({ where: { id: shopId } });

  // Stock lines: weight, karat and identity come from the item record, not the client.
  const itemIds = input.lines.map((l) => l.itemId).filter((x): x is string => !!x);
  if (new Set(itemIds).size !== itemIds.length) throw new SaleError("The same item is in the cart twice.");
  const items = itemIds.length ? await tx.item.findMany({ where: { id: { in: itemIds }, shopId } }) : [];
  const lines = input.lines.map((l) => {
    if (!l.itemId) return { ...l, barcode: null as string | null };
    const item = items.find((i) => i.id === l.itemId);
    if (!item) throw new SaleError("An item in the cart no longer exists.");
    if (item.location === "SOLD") throw new SaleError(`${item.barcode} is already sold.`);
    return {
      ...l,
      description: item.name,
      karat: item.karat,
      weight: item.netWeight,
      barcode: item.barcode,
    };
  });

  const methods = await tx.paymentMethod.findMany({ where: { shopId } });
  const payments = input.payments.map((p) => {
    const m = methods.find((x) => x.id === p.methodId);
    if (!m) throw new SaleError("Unknown payment method.");
    return { ...p, kind: m.kind };
  });

  const totals = computeSale({
    lines,
    oldGold: input.oldGold,
    discount: input.discount,
    vatPercent: shop.vatPercent,
    payments: payments.map((p) => p.amount),
  });

  if (totals.total < 0) throw new SaleError("Old gold is worth more than the sale. Record it as a purchase instead.");

  // Hand back change from cash; non-cash overpayment is a mistake at the counter.
  if (totals.change > 0) {
    let change = totals.change;
    for (let i = payments.length - 1; i >= 0 && change > 0; i--) {
      if (payments[i].kind !== "CASH") continue;
      const take = Math.min(change, payments[i].amount);
      payments[i].amount = round2(payments[i].amount - take);
      change = round2(change - take);
    }
    if (change > 0) throw new SaleError("Card, mobile or bank payments add up to more than the bill.");
  }
  const finalPayments = payments.filter((p) => p.amount > 0);
  const paid = round2(finalPayments.reduce((s, p) => s + p.amount, 0));
  const due = round2(Math.max(totals.total - paid, 0));

  // A due needs someone to owe it.
  let partyId = input.partyId || null;
  if (partyId) {
    const p = await tx.party.findFirst({ where: { id: partyId, shopId } });
    if (!p) throw new SaleError("Customer not found.");
  } else if (due > 0 || input.customerPhone) {
    if (!input.customerName || !input.customerPhone)
      throw new SaleError("Add the customer's name and phone to leave a due.");
    const existing = await tx.party.findFirst({ where: { shopId, phone: input.customerPhone, type: "CUSTOMER" } });
    partyId =
      existing?.id ??
      (await tx.party.create({ data: { shopId, name: input.customerName, phone: input.customerPhone, type: "CUSTOMER" } })).id;
  }

  const seq = await tx.shop.update({ where: { id: shopId }, data: { invoiceSeq: { increment: 1 } } });
  const number = `${shop.invoicePrefix}-${seq.invoiceSeq}`;

  const invoice = await tx.invoice.create({
    data: {
      shopId,
      number,
      partyId,
      customerName: input.customerName || null,
      customerPhone: input.customerPhone || null,
      goldValue: totals.goldValue,
      makingTotal: totals.makingTotal,
      stoneTotal: totals.stoneTotal,
      discount: totals.discount,
      vatPercent: shop.vatPercent,
      vatAmount: totals.vatAmount,
      oldGoldValue: totals.oldGoldValue,
      total: totals.total,
      paid,
      due,
      note: input.note || null,
      createdById: opts.userId,
      createdAt: at,
      lines: {
        create: totals.lines.map((l, i) => ({
          itemId: lines[i].itemId || null,
          description: lines[i].description,
          barcode: lines[i].barcode,
          karat: lines[i].karat as Karat,
          weight: l.weight,
          rate: l.rate,
          goldValue: l.goldValue,
          makingType: l.makingType as MakingType,
          makingCharge: l.makingCharge,
          makingValue: l.makingValue,
          stoneValue: l.stoneValue ?? 0,
          amount: l.amount,
        })),
      },
      exchange: {
        create: input.oldGold.map((g) => ({ ...g, value: priceOldGold(g) })),
      },
      payments: {
        create: finalPayments.map((p) => ({
          shopId,
          methodId: p.methodId,
          kind: p.kind,
          amount: p.amount,
          reference: p.reference || null,
          partyId,
          createdAt: at,
        })),
      },
    },
  });

  if (itemIds.length) {
    await tx.item.updateMany({ where: { id: { in: itemIds }, shopId }, data: { location: "SOLD", soldAt: at } });
    await tx.stockMovement.createMany({
      data: items.map((i) => ({
        shopId,
        itemId: i.id,
        from: i.location,
        to: "SOLD" as const,
        note: `Sold on ${number}`,
        byName: opts.userName,
        createdAt: at,
      })),
    });
  }

  if (partyId) {
    await tx.ledgerEntry.create({
      data: { shopId, partyId, type: "DEBIT", amount: totals.total, description: `Sale ${number}`, invoiceId: invoice.id, createdAt: at },
    });
    if (paid > 0)
      await tx.ledgerEntry.create({
        data: { shopId, partyId, type: "CREDIT", amount: paid, description: `Paid at counter · ${number}`, invoiceId: invoice.id, createdAt: at },
      });
  }

  return invoice;
};

/** Collects money against a customer's running due. */
export const collectDue = async (
  tx: Tx,
  opts: { shopId: string; partyId: string; methodId: string; amount: number; reference?: string | null; at?: Date },
) => {
  const { shopId, partyId } = opts;
  if (!(opts.amount > 0)) throw new SaleError("Enter an amount above zero.");
  const party = await tx.party.findFirst({ where: { id: partyId, shopId } });
  if (!party) throw new SaleError("Customer not found.");
  const method = await tx.paymentMethod.findFirst({ where: { id: opts.methodId, shopId } });
  if (!method) throw new SaleError("Unknown payment method.");
  const at = opts.at ?? new Date();
  await tx.payment.create({
    data: { shopId, partyId, methodId: method.id, kind: method.kind, amount: round2(opts.amount), reference: opts.reference || null, isDueCollection: true, createdAt: at },
  });
  await tx.ledgerEntry.create({
    data: { shopId, partyId, type: "CREDIT", amount: round2(opts.amount), description: `Due collected · ${method.name}`, createdAt: at },
  });
};
