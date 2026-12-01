"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import type { ActionResult } from "@/components/ui/ActionForm";

const schema = z.object({
  kind: z.enum(["REPAIR", "CUSTOM"]),
  customerName: z.string().trim().min(2, "Enter the customer's name"),
  customerPhone: z.string().trim().min(6, "Enter a phone number so you can call when it's ready"),
  itemDescription: z.string().trim().min(2, "Describe the item"),
  karat: z.enum(["K24", "K22", "K21", "K18", "TRADITIONAL", "SILVER"]).optional(),
  weightIn: z.coerce.number().min(0).default(0),
  work: z.string().trim().min(2, "Describe the work"),
  estimate: z.coerce.number().min(0).default(0),
  advance: z.coerce.number().min(0).default(0),
  methodId: z.string().optional(),
  dueDate: z.string().optional(),
});

export const createRepair = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("repairs.manage");
  const parsed = schema.safeParse(Object.fromEntries([...fd.entries()].filter(([, v]) => v !== "")));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { methodId, dueDate, ...d } = parsed.data;
  const method = methodId ? await db.paymentMethod.findFirst({ where: { id: methodId, shopId } }) : null;
  if (d.advance > 0 && !method) return { error: "Choose how the advance was paid." };

  const number = await db.$transaction(async (tx) => {
    let party = await tx.party.findFirst({ where: { shopId, phone: d.customerPhone, type: "CUSTOMER" } });
    party ??= await tx.party.create({ data: { shopId, name: d.customerName, phone: d.customerPhone } });
    const shop = await tx.shop.update({ where: { id: shopId }, data: { repairSeq: { increment: 1 } } });
    const number = `RP-${shop.repairSeq}`;
    const order = await tx.repairOrder.create({
      data: { ...d, shopId, number, partyId: party.id, dueDate: dueDate ? new Date(dueDate) : null },
    });
    if (d.advance > 0 && method)
      await tx.payment.create({ data: { shopId, repairId: order.id, partyId: party.id, methodId: method.id, kind: method.kind, amount: d.advance, reference: `Advance ${number}` } });
    return number;
  });
  revalidatePath("/app/repairs");
  return { ok: `${number} created. Write it on the customer's slip.` };
};

const statusSchema = z.enum(["RECEIVED", "IN_PROGRESS", "READY", "CANCELLED"]);

export const setRepairStatus = async (id: string, status: string) => {
  const { shopId } = await requireUser("repairs.manage");
  const s = statusSchema.parse(status);
  await db.repairOrder.updateMany({ where: { id, shopId, status: { not: "DELIVERED" } }, data: { status: s } });
  revalidatePath("/app/repairs");
};

export const deliverRepair = async (id: string, _: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("repairs.manage");
  const order = await db.repairOrder.findFirst({ where: { id, shopId } });
  if (!order) return { error: "Order not found." };
  if (order.status === "DELIVERED") return { error: "Already delivered." };
  const finalCharge = Number(fd.get("finalCharge"));
  if (!(finalCharge >= 0)) return { error: "Enter the final charge." };
  const weightOut = fd.get("weightOut") ? Number(fd.get("weightOut")) : null;
  const balance = Math.round((finalCharge - order.advance) * 100) / 100;
  const method = await db.paymentMethod.findFirst({ where: { id: String(fd.get("methodId")), shopId } });
  if (balance > 0 && !method) return { error: "Choose how the balance was paid." };
  await db.$transaction(async (tx) => {
    await tx.repairOrder.update({ where: { id }, data: { status: "DELIVERED", finalCharge, weightOut, deliveredAt: new Date() } });
    if (balance > 0 && method)
      await tx.payment.create({ data: { shopId, repairId: id, partyId: order.partyId, methodId: method.id, kind: method.kind, amount: balance, reference: `Balance ${order.number}` } });
  });
  revalidatePath("/app/repairs");
  return { ok: balance < 0 ? `Delivered. Return ৳${-balance} of the advance.` : "Delivered." };
};
