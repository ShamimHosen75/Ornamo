"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Karat } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { KARATS } from "@/lib/format";
import { ALL_PERMISSIONS } from "@/lib/permissions";
import type { ActionResult } from "@/components/ui/ActionForm";

export const saveRates = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("prices.edit");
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
  const { shopId } = await requireUser("settings.shop");
  const parsed = shopSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  await db.shop.update({ where: { id: shopId }, data: { ...parsed.data, invoicePrefix: parsed.data.invoicePrefix.toUpperCase() } });
  revalidatePath("/app", "layout");
  return { ok: "Shop details saved." };
};

const staffSchema = z.object({
  name: z.string().trim().min(2, "Enter a name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z.string().trim().max(30).optional(),
  password: z.string().optional(),
  // "MANAGER" | "CASHIER" | "custom:<roleId>"
  access: z.string().min(1, "Pick a role"),
});

const resolveAccess = async (shopId: string, access: string) => {
  if (access === "MANAGER" || access === "CASHIER") return { role: access, customRoleId: null } as const;
  if (access.startsWith("custom:")) {
    const r = await db.customRole.findFirst({ where: { id: access.slice(7), shopId } });
    if (r) return { role: "CASHIER" as const, customRoleId: r.id };
  }
  return null;
};

export const addStaff = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("settings.users");
  const s = staffSchema.safeParse(Object.fromEntries(fd));
  if (!s.success) return { error: s.error.issues[0]?.message };
  if (!s.data.password || s.data.password.length < 8) return { error: "Password needs 8+ characters." };
  const access = await resolveAccess(shopId, s.data.access);
  if (!access) return { error: "Pick a role." };
  if (await db.user.findUnique({ where: { email: s.data.email } })) return { error: "That email is already in use." };
  await db.user.create({
    data: { shopId, name: s.data.name, email: s.data.email, phone: s.data.phone || null, ...access, passwordHash: await bcrypt.hash(s.data.password, 10) },
  });
  revalidatePath("/app/settings/users");
  return { ok: `${s.data.name} can now sign in.` };
};

export const updateStaff = async (id: string, _: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { user, shopId } = await requireUser("settings.users");
  const target = await db.user.findFirst({ where: { id, shopId } });
  if (!target) return { error: "User not found." };
  const s = staffSchema.safeParse(Object.fromEntries(fd));
  if (!s.success) return { error: s.error.issues[0]?.message };
  if (s.data.password && s.data.password.length < 8) return { error: "New password needs 8+ characters." };
  if (s.data.email !== target.email && (await db.user.findUnique({ where: { email: s.data.email } }))) return { error: "That email is already in use." };
  // The owner's role is fixed, and nobody changes their own access.
  const access = target.role === "OWNER" || target.id === user.id ? {} : await resolveAccess(shopId, s.data.access);
  if (access === null) return { error: "Pick a role." };
  await db.user.update({
    where: { id },
    data: {
      name: s.data.name,
      email: s.data.email,
      phone: s.data.phone || null,
      ...access,
      ...(s.data.password ? { passwordHash: await bcrypt.hash(s.data.password, 10) } : {}),
    },
  });
  revalidatePath("/app/settings/users");
  return { ok: "Saved." };
};

export const toggleStaff = async (id: string) => {
  const { user, shopId } = await requireUser("settings.users");
  if (id === user.id) return;
  const u = await db.user.findFirst({ where: { id, shopId } });
  if (!u || u.role === "OWNER") return;
  await db.user.update({ where: { id }, data: { active: !u.active } });
  revalidatePath("/app/settings/users");
};

export const addCategory = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("stock.edit");
  const name = String(fd.get("name") ?? "").trim();
  const code = String(fd.get("code") ?? "").trim().toUpperCase() || name.slice(0, 3).toUpperCase();
  if (name.length < 2) return { error: "Enter a category name." };
  if (await db.category.findFirst({ where: { shopId, code } })) return { error: `Code ${code} is taken.` };
  const parentId = String(fd.get("parentId") ?? "") || null;
  if (parentId && !(await db.category.findFirst({ where: { id: parentId, shopId, parentId: null } }))) return { error: "Pick a main category as the parent." };
  await db.category.create({ data: { shopId, name, code, parentId } });
  revalidatePath("/app/settings");
  return { ok: parentId ? "Sub category added." : "Category added." };
};

export const addMethod = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("settings.shop");
  const name = String(fd.get("name") ?? "").trim();
  const kind = z.enum(["CASH", "CARD", "MOBILE", "BANK"]).safeParse(fd.get("kind"));
  if (name.length < 2 || !kind.success) return { error: "Enter a name and type." };
  if (await db.paymentMethod.findFirst({ where: { shopId, name } })) return { error: "That method already exists." };
  await db.paymentMethod.create({ data: { shopId, name, kind: kind.data } });
  revalidatePath("/app/settings/payment-methods");
  return { ok: `${name} added. It now shows on the counter.` };
};

export const toggleMethod = async (id: string) => {
  const { shopId } = await requireUser("settings.shop");
  const m = await db.paymentMethod.findFirst({ where: { id, shopId } });
  if (!m) return;
  await db.paymentMethod.update({ where: { id }, data: { active: !m.active } });
  revalidatePath("/app/settings/payment-methods");
};

export const choosePlan = async (plan: "STARTER" | "BUSINESS" | "ENTERPRISE") => {
  const { shopId } = await requireUser("settings.billing");
  // Billing integration goes here; for now the plan switch is recorded directly.
  await db.shop.update({ where: { id: shopId }, data: { plan, trialEndsAt: plan === "STARTER" ? undefined : null } });
  revalidatePath("/app", "layout");
};

const setupSchema = z.object({
  cardChargePct: z.coerce.number().min(0, "Card charge can't be negative").max(10, "Card charge above 10% looks wrong"),
  defaultMaking: z.coerce.number().min(0),
  receiptNote: z.string().trim().max(300).optional(),
  roundTotals: z.literal("on").optional(),
});

export const saveSetup = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("settings.shop");
  const parsed = setupSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  await db.shop.update({ where: { id: shopId }, data: { cardChargePct: d.cardChargePct, defaultMaking: d.defaultMaking, receiptNote: d.receiptNote || null, roundTotals: d.roundTotals === "on" } });
  revalidatePath("/app", "layout");
  return { ok: "Software setup saved. The counter uses it from the next sale." };
};

export const saveRole = async (id: string | null, _: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("settings.users");
  const name = String(fd.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Give the role a name." };
  const permissions = fd.getAll("perm").map(String).filter((p) => (ALL_PERMISSIONS as string[]).includes(p));
  if (!permissions.length) return { error: "Tick at least one permission." };
  const clash = await db.customRole.findFirst({ where: { shopId, name: { equals: name, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) } });
  if (clash) return { error: "A role with that name exists." };
  if (id) {
    const r = await db.customRole.findFirst({ where: { id, shopId } });
    if (!r) return { error: "Role not found." };
    await db.customRole.update({ where: { id }, data: { name, permissions } });
  } else {
    await db.customRole.create({ data: { shopId, name, permissions } });
  }
  revalidatePath("/app/settings/roles");
  return { ok: id ? `${name} updated. Staff with this role see the change on their next page.` : `${name} created. Assign it in Users.` };
};

export const deleteRole = async (fd: FormData) => {
  const { shopId } = await requireUser("settings.users");
  const id = String(fd.get("id") ?? "");
  const r = await db.customRole.findFirst({ where: { id, shopId }, include: { _count: { select: { users: true } } } });
  if (!r || r._count.users > 0) return;
  await db.customRole.delete({ where: { id } });
  revalidatePath("/app/settings/roles");
};
