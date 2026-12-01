"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { endSession, startSession } from "@/lib/auth";
import { bootstrapShop, slugify } from "@/lib/bootstrap";
import type { ActionResult } from "@/components/ui/ActionForm";

export const login = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "That email and password don't match an account." };
  }
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await startSession(user.id, user.shopId);
  redirect("/app");
};

const signupSchema = z.object({
  shopName: z.string().trim().min(2, "Shop name is too short"),
  name: z.string().trim().min(2, "Your name is too short"),
  phone: z.string().trim().optional(),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters for the password"),
});

export const signup = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const parsed = signupSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { shopName, name, phone, email, password } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) return { error: "An account with this email already exists." };

  const base = slugify(shopName);
  let slug = base;
  for (let i = 2; await db.shop.findUnique({ where: { slug } }); i++) slug = `${base}-${i}`;

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await db.$transaction(async (tx) => {
    const shop = await tx.shop.create({
      data: { name: shopName, slug, phone, trialEndsAt: new Date(Date.now() + 14 * 86400000) },
    });
    await bootstrapShop(tx, shop.id);
    return tx.user.create({ data: { shopId: shop.id, name, email, passwordHash, role: "OWNER" } });
  });
  await startSession(user.id, user.shopId);
  redirect("/app/settings/prices?welcome=1");
};

export const logout = async () => {
  await endSession();
  redirect("/login");
};
