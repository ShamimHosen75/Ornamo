"use server";

import { revalidatePath } from "next/cache";
import type { Item } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { cancelDraft, cartSchema, createSale, SaleError, saveDraft } from "@/lib/sales";

export type PosItem = {
  id: string;
  barcode: string;
  serial: number;
  name: string;
  karat: string;
  netWeight: number;
  stoneWeight: number;
  stoneValue: number;
  athaWeight: number;
  athaValue: number;
  minaWeight: number;
  minaValue: number;
  makingType: "PER_GRAM" | "FLAT" | "PERCENT";
  makingCharge: number;
  location: string;
  approved: boolean;
  bookingId: string | null;
};

const toPosItem = (i: Item): PosItem => ({
  id: i.id, barcode: i.barcode, serial: i.serial, name: i.name, karat: i.karat, netWeight: i.netWeight,
  stoneWeight: i.stoneWeight, stoneValue: i.stoneValue, athaWeight: i.athaWeight, athaValue: i.athaValue,
  minaWeight: i.minaWeight, minaValue: i.minaValue, makingType: i.makingType, makingCharge: i.makingCharge,
  location: i.location, approved: i.approved, bookingId: i.bookingId,
});

const SELLABLE = { notIn: ["SOLD", "MERGED"] as ("SOLD" | "MERGED")[] };

/** Exact barcode or serial match first (scanner), then name/barcode search. */
export const findItems = async (q: string, draftId?: string | null): Promise<{ exact?: PosItem; results: PosItem[]; problem?: string }> => {
  const { shopId } = await requireUser("sales.create");
  const term = q.trim();
  if (!term) return { results: [] };
  const serial = /^\d{1,7}$/.test(term) ? Number(term) : null;
  const exact = await db.item.findFirst({
    where: { shopId, OR: [{ barcode: { equals: term, mode: "insensitive" } }, ...(serial ? [{ serial }] : [])] },
  });
  if (exact) {
    if (exact.location === "SOLD" || exact.location === "MERGED") return { results: [], problem: `${exact.barcode} was already sold.` };
    if (exact.location === "BOOKED" && exact.bookingId !== draftId) return { results: [], problem: `${exact.barcode} is booked for another customer.` };
    if (!exact.approved) return { results: [], problem: `${exact.barcode} is waiting for approval in Products.` };
    return { exact: toPosItem(exact), results: [] };
  }
  const results = await db.item.findMany({
    where: { shopId, location: SELLABLE, approved: true, OR: [{ barcode: { contains: term, mode: "insensitive" } }, { name: { contains: term, mode: "insensitive" } }] },
    take: 8,
    orderBy: { createdAt: "desc" },
  });
  return { results: results.map(toPosItem).filter((r) => r.location !== "BOOKED" || r.bookingId === draftId) };
};

export const findCustomers = async (q: string) => {
  const { shopId } = await requireUser("sales.create");
  const term = q.trim();
  if (term.length < 2) return [];
  return db.party.findMany({
    where: { shopId, type: "CUSTOMER", OR: [{ name: { contains: term, mode: "insensitive" } }, { phone: { contains: term } }] },
    select: { id: true, name: true, phone: true },
    take: 6,
  });
};

export const quickAddCustomer = async (input: { name: string; phone: string; address?: string }): Promise<{ error?: string; customer?: { id: string; name: string; phone: string | null } }> => {
  const { shopId } = await requireUser("sales.create");
  const name = input.name?.trim(), phone = input.phone?.trim();
  if (!name || name.length < 2) return { error: "Enter the customer's name." };
  if (!phone || phone.replace(/\D/g, "").length < 10) return { error: "Enter a valid phone number." };
  const existing = await db.party.findFirst({ where: { shopId, phone, type: "CUSTOMER" }, select: { id: true, name: true, phone: true } });
  if (existing) return { customer: existing };
  const c = await db.party.create({ data: { shopId, name, phone, address: input.address?.trim() || null }, select: { id: true, name: true, phone: true } });
  return { customer: c };
};

const guard = async <T,>(fn: () => Promise<T>): Promise<T | { error: string }> => {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof SaleError) return { error: e.message };
    throw e;
  }
};

export const submitSale = async (payload: unknown): Promise<{ error?: string; id?: string }> => {
  const { user, shopId } = await requireUser("sales.create");
  const parsed = cartSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the sale details." };
  if (parsed.data.saleDate && !can(user, "sales.backdate")) parsed.data.saleDate = null;
  const res = await guard(async () => {
    const inv = await db.$transaction((tx) => createSale(tx, { shopId, userId: user.id, userName: user.name, input: parsed.data }));
    return { id: inv.id };
  });
  revalidatePath("/app", "layout");
  return res;
};

export const submitDraft = async (payload: unknown, kind: "DRAFT" | "BOOKING", deliveryDate?: string | null): Promise<{ error?: string; id?: string; number?: string }> => {
  const { user, shopId } = await requireUser("sales.create");
  const parsed = cartSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the details." };
  const res = await guard(async () => {
    const d = await db.$transaction((tx) => saveDraft(tx, { shopId, userName: user.name, kind, input: parsed.data, deliveryDate }));
    return { id: d.id, number: d.number };
  });
  revalidatePath("/app", "layout");
  return res;
};

export const cancelDraftAction = async (draftId: string) => {
  const { user, shopId } = await requireUser("sales.create");
  await db.$transaction((tx) => cancelDraft(tx, { shopId, draftId, userName: user.name }));
  revalidatePath("/app", "layout");
};
