"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { round2 } from "@/lib/pricing";

const schema = z.object({
  supplierId: z.string().min(1, "Choose a supplier"),
  note: z.string().trim().max(300).optional().nullable(),
  paid: z.coerce.number().min(0),
  methodId: z.string().optional().nullable(),
  location: z.enum(["VAULT", "SHOWCASE"]),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(2, "Every row needs a product name"),
        categoryId: z.string().optional().nullable(),
        karat: z.enum(["K24", "K22", "K21", "K18", "TRADITIONAL", "SILVER"]),
        grossWeight: z.coerce.number().positive("Every row needs a gross weight"),
        stoneWeight: z.coerce.number().min(0),
        makingType: z.enum(["PER_GRAM", "FLAT", "PERCENT"]),
        makingCharge: z.coerce.number().min(0),
        costPrice: z.coerce.number().min(0),
      }),
    )
    .min(1, "Add at least one product"),
});

export const createPurchase = async (payload: unknown): Promise<{ error?: string; id?: string }> => {
  const { user, shopId } = await requireUser(["OWNER", "MANAGER"]);
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  const supplier = await db.party.findFirst({ where: { id: d.supplierId, shopId, type: "SUPPLIER" } });
  if (!supplier) return { error: "Supplier not found." };
  if (d.items.some((i) => i.stoneWeight >= i.grossWeight)) return { error: "Stone weight must be less than gross weight." };
  const method = d.methodId ? await db.paymentMethod.findFirst({ where: { id: d.methodId, shopId } }) : null;
  if (d.paid > 0 && !method) return { error: "Choose how you paid the supplier." };
  const total = round2(d.items.reduce((s, i) => s + i.costPrice, 0));
  if (d.paid > total) return { error: "Paid is more than the purchase total." };

  const id = await db.$transaction(async (tx) => {
    const shop = await tx.shop.update({ where: { id: shopId }, data: { purchaseSeq: { increment: 1 } } });
    const number = `PO-${shop.purchaseSeq}`;
    const purchase = await tx.purchase.create({ data: { shopId, number, supplierId: supplier.id, total, paid: d.paid, note: d.note || null } });
    const count = await tx.item.count({ where: { shopId } });
    let n = 100200 + count;
    for (const i of d.items) {
      let barcode = `ORN${n++}`;
      while (await tx.item.findFirst({ where: { shopId, barcode }, select: { id: true } })) barcode = `ORN${n++}`;
      await tx.item.create({
        data: {
          shopId,
          barcode,
          name: i.name,
          categoryId: i.categoryId || null,
          karat: i.karat,
          grossWeight: i.grossWeight,
          stoneWeight: i.stoneWeight,
          netWeight: Math.round((i.grossWeight - i.stoneWeight) * 1000) / 1000,
          makingType: i.makingType,
          makingCharge: i.makingCharge,
          costPrice: i.costPrice,
          location: d.location,
          supplierId: supplier.id,
          purchaseId: purchase.id,
          movements: { create: { shopId, to: d.location, note: `Received on ${number}`, byName: user.name } },
        },
      });
    }
    await tx.ledgerEntry.create({ data: { shopId, partyId: supplier.id, type: "CREDIT", amount: total, description: `Purchase ${number}`, purchaseId: purchase.id } });
    if (d.paid > 0) {
      await tx.ledgerEntry.create({ data: { shopId, partyId: supplier.id, type: "DEBIT", amount: d.paid, description: `Paid for ${number} · ${method!.name}`, purchaseId: purchase.id } });
      await tx.expense.create({ data: { shopId, category: "Supplier payment", note: `${supplier.name} · ${number}`, amount: d.paid, kind: method!.kind } });
    }
    return purchase.id;
  });
  revalidatePath("/app", "layout");
  return { id };
};
