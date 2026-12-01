"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { collectDue, SaleError } from "@/lib/sales";
import type { ActionResult } from "@/components/ui/ActionForm";

const partySchema = z.object({
  type: z.enum(["CUSTOMER", "SUPPLIER"]),
  name: z.string().trim().min(2, "Enter a name"),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(200).optional(),
  note: z.string().trim().max(300).optional(),
  opening: z.coerce.number().optional(),
});

export const createParty = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser();
  const parsed = partySchema.safeParse(Object.fromEntries([...fd.entries()].filter(([, v]) => v !== "")));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { opening, ...d } = parsed.data;
  if (d.phone && (await db.party.findFirst({ where: { shopId, phone: d.phone, type: d.type } })))
    return { error: "Someone with this phone number is already saved." };
  await db.$transaction(async (tx) => {
    const p = await tx.party.create({ data: { ...d, shopId } });
    if (opening) {
      // Customer opening due → they owe us (DEBIT). Supplier opening → we owe them (CREDIT).
      await tx.ledgerEntry.create({
        data: { shopId, partyId: p.id, type: d.type === "CUSTOMER" ? "DEBIT" : "CREDIT", amount: Math.abs(opening), description: "Opening balance" },
      });
    }
  });
  revalidatePath(d.type === "CUSTOMER" ? "/app/customers" : "/app/suppliers");
  return { ok: `${d.name} saved.` };
};

export const updateParty = async (id: string, _: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser();
  const p = await db.party.findFirst({ where: { id, shopId } });
  if (!p) return { error: "Not found." };
  const name = String(fd.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Enter a name" };
  await db.party.update({
    where: { id },
    data: { name, phone: String(fd.get("phone") ?? "").trim() || null, address: String(fd.get("address") ?? "").trim() || null, note: String(fd.get("note") ?? "").trim() || null },
  });
  revalidatePath(`/app/${p.type === "CUSTOMER" ? "customers" : "suppliers"}/${id}`);
  return { ok: "Saved." };
};

export const collectDueAction = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("dues.collect");
  try {
    await collectDue(db, {
      shopId,
      partyId: String(fd.get("partyId")),
      methodId: String(fd.get("methodId")),
      amount: Number(fd.get("amount")),
      reference: String(fd.get("reference") ?? "") || null,
    });
  } catch (e) {
    if (e instanceof SaleError) return { error: e.message };
    throw e;
  }
  revalidatePath("/app", "layout");
  return { ok: "Payment recorded and ledger updated." };
};

/** Shop pays a supplier: reduces what we owe and books the cash out as an expense. */
export const paySupplier = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("suppliers.manage");
  const amount = Number(fd.get("amount"));
  if (!(amount > 0)) return { error: "Enter an amount above zero." };
  const party = await db.party.findFirst({ where: { id: String(fd.get("partyId")), shopId, type: "SUPPLIER" } });
  if (!party) return { error: "Supplier not found." };
  const method = await db.paymentMethod.findFirst({ where: { id: String(fd.get("methodId")), shopId } });
  if (!method) return { error: "Choose a payment method." };
  const ref = String(fd.get("reference") ?? "").trim();
  await db.$transaction([
    db.ledgerEntry.create({ data: { shopId, partyId: party.id, type: "DEBIT", amount, description: `Paid · ${method.name}${ref ? ` · ${ref}` : ""}` } }),
    db.expense.create({ data: { shopId, category: "Supplier payment", note: party.name, amount, kind: method.kind } }),
  ]);
  revalidatePath("/app", "layout");
  return { ok: "Payment to supplier recorded." };
};
