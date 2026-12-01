import type { Karat, MakingType, Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { cardChargeOf, computeSale, priceOldGold, round2 } from "./pricing";

type Tx = Prisma.TransactionClient | PrismaClient;

const karat = z.enum(["K24", "K22", "K21", "K18", "TRADITIONAL", "SILVER"]);
const making = z.enum(["PER_GRAM", "FLAT", "PERCENT"]);
const num = z.coerce.number().finite();

const lineSchema = z.object({
  itemId: z.string().optional().nullable(),
  description: z.string().trim().min(1).max(160),
  karat,
  weight: num.positive("Weight must be above zero"),
  rate: num.positive("Rate must be above zero"),
  makingType: making,
  makingCharge: num.min(0),
  stoneWeight: num.min(0).default(0),
  stoneValue: num.min(0).default(0),
  athaWeight: num.min(0).default(0),
  athaValue: num.min(0).default(0),
  minaWeight: num.min(0).default(0),
  minaValue: num.min(0).default(0),
  discount: num.min(0).default(0),
  vatApplies: z.boolean().default(true),
});

const oldGoldSchema = z.object({
  description: z.string().trim().min(1).max(160),
  karat,
  weight: num.positive(),
  deductionPct: num.min(0).max(100),
  rate: num.positive(),
  isScrap: z.boolean().default(false),
});

const paymentSchema = z.object({ methodId: z.string(), amount: num.positive(), reference: z.string().trim().max(80).optional().nullable() });

/** The cart the POS sends: shared by sales, drafts and bookings. */
export const cartSchema = z.object({
  partyId: z.string().optional().nullable(),
  customerName: z.string().trim().max(120).optional().nullable(),
  customerPhone: z.string().trim().max(30).optional().nullable(),
  lines: z.array(lineSchema).min(1, "Add at least one item"),
  oldGold: z.array(oldGoldSchema).default([]),
  discount: num.min(0).default(0),
  payments: z.array(paymentSchema).default([]),
  note: z.string().trim().max(500).optional().nullable(),
  saleDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  draftId: z.string().optional().nullable(), // draft or booking being completed
});

export const saleSchema = cartSchema;
export type SaleInput = z.infer<typeof cartSchema>;

export class SaleError extends Error {}

type Shop = { id: string; vatPercent: number; cardChargePct: number; roundTotals: boolean; invoicePrefix: string };

const loadMethods = async (tx: Tx, shopId: string, payments: SaleInput["payments"], cardChargePct: number) => {
  const methods = await tx.paymentMethod.findMany({ where: { shopId } });
  return payments.map((p) => {
    const m = methods.find((x) => x.id === p.methodId);
    if (!m) throw new SaleError("Unknown payment method.");
    return { ...p, kind: m.kind, charge: m.kind === "CARD" ? cardChargeOf(p.amount, cardChargePct) : 0 };
  });
};

/** Finds or creates the customer a due, booking or phone number belongs to. */
const resolveParty = async (tx: Tx, shopId: string, input: SaleInput, required: boolean) => {
  if (input.partyId) {
    const p = await tx.party.findFirst({ where: { id: input.partyId, shopId } });
    if (!p) throw new SaleError("Customer not found.");
    return p.id;
  }
  if (!required && !input.customerPhone) return null;
  if (!input.customerName || !input.customerPhone) throw new SaleError("Add the customer's name and phone to leave a due or make a booking.");
  const existing = await tx.party.findFirst({ where: { shopId, phone: input.customerPhone, type: "CUSTOMER" } });
  return (
    existing?.id ??
    (await tx.party.create({ data: { shopId, name: input.customerName, phone: input.customerPhone, type: "CUSTOMER" } })).id
  );
};

/** Loads the stock items on the cart and checks they can be sold or booked. */
const loadItems = async (tx: Tx, shopId: string, input: SaleInput, draftId: string | null) => {
  const itemIds = input.lines.map((l) => l.itemId).filter((x): x is string => !!x);
  if (new Set(itemIds).size !== itemIds.length) throw new SaleError("The same item is in the cart twice.");
  const items = itemIds.length ? await tx.item.findMany({ where: { id: { in: itemIds }, shopId } }) : [];
  const lines = input.lines.map((l) => {
    if (!l.itemId) return { ...l, barcode: null as string | null };
    const item = items.find((i) => i.id === l.itemId);
    if (!item) throw new SaleError("An item in the cart no longer exists.");
    if (item.location === "SOLD" || item.location === "MERGED") throw new SaleError(`${item.barcode} is already sold.`);
    if (item.location === "BOOKED" && item.bookingId !== draftId) throw new SaleError(`${item.barcode} is booked for another customer.`);
    if (!item.approved) throw new SaleError(`${item.barcode} hasn't been approved yet. Ask a manager to approve it in Products.`);
    return { ...l, description: item.name, karat: item.karat, weight: item.netWeight, barcode: item.barcode };
  });
  return { items, itemIds, lines };
};

const atTime = (saleDate?: string | null, at?: Date) => {
  if (at) return at;
  if (!saleDate) return new Date();
  const now = new Date();
  const d = new Date(`${saleDate}T${now.toISOString().slice(11, 19)}Z`);
  return isNaN(d.getTime()) ? now : d;
};

/**
 * Records a counter sale atomically: invoice, lines, old gold, payments,
 * stock moved to SOLD, and the customer's ledger. All money is recomputed here.
 * Completing a booking applies its advance and releases its reserved stock.
 */
export const createSale = async (
  tx: Tx,
  opts: { shopId: string; userId?: string; userName?: string; input: SaleInput; at?: Date },
) => {
  const { shopId, input } = opts;
  const at = atTime(input.saleDate, opts.at);
  const shop: Shop = await tx.shop.findUniqueOrThrow({ where: { id: shopId } });

  const draft = input.draftId ? await tx.saleDraft.findFirst({ where: { id: input.draftId, shopId, status: "OPEN" } }) : null;
  if (input.draftId && !draft) throw new SaleError("That draft or booking is no longer open.");
  const advance = draft?.kind === "BOOKING" ? draft.advance : 0;

  const { items, itemIds, lines } = await loadItems(tx, shopId, input, draft?.id ?? null);
  const payments = await loadMethods(tx, shopId, input.payments, shop.cardChargePct);

  const calc = (ps: typeof payments) =>
    computeSale({
      lines,
      oldGold: input.oldGold,
      discount: input.discount,
      vatPercent: shop.vatPercent,
      payments: ps.map((p) => p.amount),
      paymentCharge: ps.reduce((s, p) => s + p.charge, 0),
      advance,
      roundTotals: shop.roundTotals,
    });
  let totals = calc(payments);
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
    if (change > 0.009) throw new SaleError("Card, mobile or bank payments add up to more than the bill.");
    totals = calc(payments);
  }
  const finalPayments = payments.filter((p) => p.amount > 0);
  const newPaid = round2(finalPayments.reduce((s, p) => s + p.amount, 0));
  const due = totals.due;

  const partyId = draft?.partyId ?? (await resolveParty(tx, shopId, input, due > 0));

  const seq = await tx.shop.update({ where: { id: shopId }, data: { invoiceSeq: { increment: 1 } } });
  const number = `${shop.invoicePrefix}-${seq.invoiceSeq}`;

  const invoice = await tx.invoice.create({
    data: {
      shopId,
      number,
      partyId,
      customerName: input.customerName || draft?.customerName || null,
      customerPhone: input.customerPhone || draft?.customerPhone || null,
      goldValue: totals.goldValue,
      makingTotal: totals.makingTotal,
      stoneTotal: totals.stoneTotal,
      discount: round2(totals.discount + totals.lineDiscounts),
      vatPercent: shop.vatPercent,
      vatAmount: totals.vatAmount,
      oldGoldValue: totals.oldGoldValue,
      paymentCharge: totals.paymentCharge,
      roundOff: totals.roundOff,
      advanceApplied: advance,
      bookingId: draft?.kind === "BOOKING" ? draft.id : null,
      total: totals.total,
      paid: round2(newPaid + advance),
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
          stoneWeight: lines[i].stoneWeight,
          athaWeight: lines[i].athaWeight,
          athaValue: lines[i].athaValue,
          minaWeight: lines[i].minaWeight,
          minaValue: lines[i].minaValue,
          discount: l.discount ?? 0,
          vatApplies: lines[i].vatApplies,
          amount: l.amount,
        })),
      },
      exchange: { create: input.oldGold.map((g) => ({ ...g, value: priceOldGold(g) })) },
      payments: {
        create: finalPayments.map((p) => ({
          shopId,
          methodId: p.methodId,
          kind: p.kind,
          amount: p.amount,
          charge: p.charge,
          reference: p.reference || null,
          partyId,
          createdAt: at,
        })),
      },
    },
  });

  if (itemIds.length) {
    await tx.item.updateMany({ where: { id: { in: itemIds }, shopId }, data: { location: "SOLD", soldAt: at, bookingId: null } });
    await tx.stockMovement.createMany({
      data: items.map((i) => ({ shopId, itemId: i.id, from: i.location, to: "SOLD" as const, note: `Sold on ${number}`, byName: opts.userName, createdAt: at })),
    });
  }

  if (partyId) {
    await tx.ledgerEntry.create({
      data: { shopId, partyId, type: "DEBIT", amount: totals.total, description: `Sale ${number}`, invoiceId: invoice.id, createdAt: at },
    });
    // A booking's advance is already on the ledger as a credit.
    if (newPaid > 0)
      await tx.ledgerEntry.create({
        data: { shopId, partyId, type: "CREDIT", amount: newPaid, description: `Paid at counter · ${number}`, invoiceId: invoice.id, createdAt: at },
      });
  }

  if (draft) {
    await tx.saleDraft.update({ where: { id: draft.id }, data: { status: "CONVERTED", invoiceId: invoice.id } });
    // Anything still reserved for this booking but not sold goes back on the showcase.
    const leftovers = await tx.item.findMany({ where: { shopId, bookingId: draft.id, location: "BOOKED" } });
    if (leftovers.length) {
      await tx.item.updateMany({ where: { id: { in: leftovers.map((i) => i.id) } }, data: { location: "SHOWCASE", bookingId: null } });
      await tx.stockMovement.createMany({
        data: leftovers.map((i) => ({ shopId, itemId: i.id, from: "BOOKED" as const, to: "SHOWCASE" as const, note: `Released from ${draft.number}`, byName: opts.userName })),
      });
    }
  }

  return invoice;
};

/**
 * Saves the cart as a DRAFT (nothing changes in stock or money) or a BOOKING
 * (stock items are reserved and any advance is taken and put on the ledger).
 */
export const saveDraft = async (
  tx: Tx,
  opts: { shopId: string; userName?: string; kind: "DRAFT" | "BOOKING"; input: SaleInput; deliveryDate?: string | null; at?: Date },
) => {
  const { shopId, input, kind } = opts;
  const shop = await tx.shop.findUniqueOrThrow({ where: { id: shopId } });
  const existing = input.draftId ? await tx.saleDraft.findFirst({ where: { id: input.draftId, shopId, status: "OPEN" } }) : null;
  if (existing && existing.kind !== kind) throw new SaleError("Finish or cancel this booking before saving it as a draft.");

  const { items, itemIds, lines } = await loadItems(tx, shopId, input, existing?.id ?? null);
  const payments = await loadMethods(tx, shopId, kind === "BOOKING" ? input.payments : [], shop.cardChargePct);
  const estimate = computeSale({ lines, oldGold: input.oldGold, discount: input.discount, vatPercent: shop.vatPercent, payments: [], roundTotals: shop.roundTotals }).total;
  const newAdvance = round2(payments.reduce((s, p) => s + p.amount - p.charge, 0));

  const partyId = existing?.partyId ?? (await resolveParty(tx, shopId, input, kind === "BOOKING"));
  const payload = { lines: input.lines, oldGold: input.oldGold, discount: input.discount, note: input.note ?? null } as Prisma.InputJsonValue;

  let draft;
  if (existing) {
    draft = await tx.saleDraft.update({
      where: { id: existing.id },
      data: { payload, estimate, advance: round2(existing.advance + newAdvance), note: input.note || null, deliveryDate: opts.deliveryDate ? new Date(opts.deliveryDate) : existing.deliveryDate },
    });
  } else {
    const seq = await tx.shop.update({ where: { id: shopId }, data: { bookingSeq: { increment: 1 } } });
    draft = await tx.saleDraft.create({
      data: {
        shopId,
        number: `${kind === "BOOKING" ? "BK" : "DR"}-${seq.bookingSeq}`,
        kind,
        partyId,
        customerName: input.customerName || null,
        customerPhone: input.customerPhone || null,
        payload,
        estimate,
        advance: newAdvance,
        deliveryDate: opts.deliveryDate ? new Date(opts.deliveryDate) : null,
        note: input.note || null,
        createdByName: opts.userName,
        createdAt: opts.at,
      },
    });
  }

  if (kind === "BOOKING") {
    const toReserve = items.filter((i) => i.location !== "BOOKED");
    if (toReserve.length) {
      await tx.item.updateMany({ where: { id: { in: toReserve.map((i) => i.id) } }, data: { location: "BOOKED", bookingId: draft.id } });
      await tx.stockMovement.createMany({
        data: toReserve.map((i) => ({ shopId, itemId: i.id, from: i.location, to: "BOOKED" as const, note: `Reserved for ${draft.number}`, byName: opts.userName, createdAt: opts.at })),
      });
    }
    // Items taken off an existing booking go back on the showcase.
    const dropped = await tx.item.findMany({ where: { shopId, bookingId: draft.id, id: { notIn: itemIds } } });
    if (dropped.length) {
      await tx.item.updateMany({ where: { id: { in: dropped.map((i) => i.id) } }, data: { location: "SHOWCASE", bookingId: null } });
      await tx.stockMovement.createMany({
        data: dropped.map((i) => ({ shopId, itemId: i.id, from: "BOOKED" as const, to: "SHOWCASE" as const, note: `Removed from ${draft.number}`, byName: opts.userName })),
      });
    }
    for (const p of payments) {
      await tx.payment.create({
        data: { shopId, draftId: draft.id, partyId, methodId: p.methodId, kind: p.kind, amount: p.amount, charge: p.charge, reference: p.reference || `Advance ${draft.number}`, createdAt: opts.at },
      });
    }
    if (newAdvance > 0 && partyId)
      await tx.ledgerEntry.create({ data: { shopId, partyId, type: "CREDIT", amount: newAdvance, description: `Booking advance · ${draft.number}`, createdAt: opts.at } });
  }
  return draft;
};

/** Cancels a draft or booking. Reserved stock is released; an advance stays on the customer's ledger as credit. */
export const cancelDraft = async (tx: Tx, opts: { shopId: string; draftId: string; userName?: string }) => {
  const draft = await tx.saleDraft.findFirst({ where: { id: opts.draftId, shopId: opts.shopId, status: "OPEN" } });
  if (!draft) throw new SaleError("That draft is no longer open.");
  const held = await tx.item.findMany({ where: { shopId: opts.shopId, bookingId: draft.id } });
  if (held.length) {
    await tx.item.updateMany({ where: { id: { in: held.map((i) => i.id) } }, data: { location: "SHOWCASE", bookingId: null } });
    await tx.stockMovement.createMany({
      data: held.map((i) => ({ shopId: opts.shopId, itemId: i.id, from: "BOOKED" as const, to: "SHOWCASE" as const, note: `Booking ${draft.number} cancelled`, byName: opts.userName })),
    });
  }
  await tx.saleDraft.update({ where: { id: draft.id }, data: { status: "CANCELLED" } });
  return draft;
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
