"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Karat } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { KARATS } from "@/lib/format";
import type { ActionResult } from "@/components/ui/ActionForm";

export const saveRates = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser(["OWNER", "MANAGER"]);
  const rows: { karat: Karat; sellRate: number; buyRate: number }[] = [];
  for (const k of KARATS) {
    const sell = Number(fd.get(`sell_${k}`));
    const buy = Number(fd.get(`buy_${k}`));
    if (!sell && !buy) continue;
    if (!(sell > 0) || !(buy > 0)) return { error: `Enter both sell and buy rates for ${k.replace("K", "")}K, or leave both empty.` };
    if (buy > sell) return { error: `Buy rate for ${k} is higher than the sell rate. Check the numbers.` };
    rows.push({ karat: k, sellRate: sell, buyRate: buy });
  }
  if (!rows.length) return { error: "Enter at least one rate." };
  await db.goldRate.createMany({ data: rows.map((r) => ({ ...r, shopId })) });
  revalidatePath("/app", "layout");
  return { ok: "Today's rates are live on the counter." };
};

const shopSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  tradeLicense: z.string().trim().optional(),
  binNumber: z.string().trim().optional(),
  vatPercent: z.coerce.number().min(0).max(30),
  invoicePrefix: z.string().trim().min(1).max(6).regex(/^[A-Za-z0-9]+$/, "Prefix: letters and numbers only"),
  openingCash: z.coerce.number().min(0),
});

export const saveShop = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser(["OWNER"]);
  const parsed = shopSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  await db.shop.update({ where: { id: shopId }, data: { ...parsed.data, invoicePrefix: parsed.data.invoicePrefix.toUpperCase() } });
  revalidatePath("/app", "layout");
  return { ok: "Shop details saved." };
};

export const addStaff = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser(["OWNER"]);
  const s = z
    .object({
      name: z.string().trim().min(2, "Enter a name"),
      email: z.string().trim().toLowerCase().email("Enter a valid email"),
      password: z.string().min(8, "Password needs 8+ characters"),
      role: z.enum(["MANAGER", "CASHIER"]),
    })
    .safeParse(Object.fromEntries(fd));
  if (!s.success) return { error: s.error.issues[0]?.message };
  if (await db.user.findUnique({ where: { email: s.data.email } })) return { error: "That email is already in use." };
  await db.user.create({ data: { shopId, name: s.data.name, email: s.data.email, role: s.data.role, passwordHash: await bcrypt.hash(s.data.password, 10) } });
  revalidatePath("/app/settings");
  return { ok: `${s.data.name} can now sign in.` };
};

export const toggleStaff = async (id: string) => {
  const { user, shopId } = await requireUser(["OWNER"]);
  if (id === user.id) return;
  const u = await db.user.findFirst({ where: { id, shopId } });
  if (!u || u.role === "OWNER") return;
  await db.user.update({ where: { id }, data: { active: !u.active } });
  revalidatePath("/app/settings");
};

export const addCategory = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser(["OWNER", "MANAGER"]);
  const name = String(fd.get("name") ?? "").trim();
  const code = String(fd.get("code") ?? "").trim().toUpperCase() || name.slice(0, 3).toUpperCase();
  if (name.length < 2) return { error: "Enter a category name." };
  if (await db.category.findFirst({ where: { shopId, code } })) return { error: `Code ${code} is taken.` };
  await db.category.create({ data: { shopId, name, code } });
  revalidatePath("/app/settings");
  return { ok: "Category added." };
};

export const addMethod = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser(["OWNER", "MANAGER"]);
  const name = String(fd.get("name") ?? "").trim();
  const kind = z.enum(["CASH", "CARD", "MOBILE", "BANK"]).safeParse(fd.get("kind"));
  if (name.length < 2 || !kind.success) return { error: "Enter a name and type." };
  if (await db.paymentMethod.findFirst({ where: { shopId, name } })) return { error: "That method already exists." };
  await db.paymentMethod.create({ data: { shopId, name, kind: kind.data } });
  revalidatePath("/app/settings/payment-methods");
  return { ok: `${name} added. It now shows on the counter.` };
};

export const toggleMethod = async (id: string) => {
  const { shopId } = await requireUser(["OWNER", "MANAGER"]);
  const m = await db.paymentMethod.findFirst({ where: { id, shopId } });
  if (!m) return;
  await db.paymentMethod.update({ where: { id }, data: { active: !m.active } });
  revalidatePath("/app/settings/payment-methods");
};

export const choosePlan = async (plan: "STARTER" | "BUSINESS" | "ENTERPRISE") => {
  const { shopId } = await requireUser(["OWNER"]);
  // Billing integration goes here; for now the plan switch is recorded directly.
  await db.shop.update({ where: { id: shopId }, data: { plan, trialEndsAt: plan === "STARTER" ? undefined : null } });
  revalidatePath("/app", "layout");
};
