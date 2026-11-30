"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { createSale, SaleError, saleSchema } from "@/lib/sales";

export type PosItem = {
  id: string;
  barcode: string;
  name: string;
  karat: string;
  netWeight: number;
  grossWeight: number;
  makingType: "PER_GRAM" | "FLAT" | "PERCENT";
  makingCharge: number;
  stoneValue: number;
  location: string;
};

const toPosItem = (i: PosItem): PosItem => ({
  id: i.id, barcode: i.barcode, name: i.name, karat: i.karat, netWeight: i.netWeight, grossWeight: i.grossWeight,
  makingType: i.makingType, makingCharge: i.makingCharge, stoneValue: i.stoneValue, location: i.location,
});

/** Exact barcode match first (scanner), then name/barcode search. */
export const findItems = async (q: string): Promise<{ exact?: PosItem; results: PosItem[]; soldMatch?: string }> => {
  const { shopId } = await requireUser();
  const term = q.trim();
  if (!term) return { results: [] };
  const exact = await db.item.findFirst({ where: { shopId, barcode: { equals: term, mode: "insensitive" } } });
  if (exact && exact.location !== "SOLD") return { exact: toPosItem(exact), results: [] };
  const results = await db.item.findMany({
    where: {
      shopId,
      location: { not: "SOLD" },
      OR: [{ barcode: { contains: term, mode: "insensitive" } }, { name: { contains: term, mode: "insensitive" } }],
    },
    take: 8,
    orderBy: { createdAt: "desc" },
  });
  return { results: results.map(toPosItem), soldMatch: exact ? exact.barcode : undefined };
};

export const findCustomers = async (q: string) => {
  const { shopId } = await requireUser();
  const term = q.trim();
  if (term.length < 2) return [];
  return db.party.findMany({
    where: { shopId, type: "CUSTOMER", OR: [{ name: { contains: term, mode: "insensitive" } }, { phone: { contains: term } }] },
    select: { id: true, name: true, phone: true },
    take: 6,
  });
};

export const submitSale = async (payload: unknown): Promise<{ error?: string; id?: string }> => {
  const { user, shopId } = await requireUser();
  const parsed = saleSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the sale details." };
  try {
    const inv = await db.$transaction((tx) => createSale(tx, { shopId, userId: user.id, userName: user.name, input: parsed.data }));
    revalidatePath("/app", "layout");
    return { id: inv.id };
  } catch (e) {
    if (e instanceof SaleError) return { error: e.message };
    throw e;
  }
};
