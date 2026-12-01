import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@prisma/client";
import { can, type Permission } from "./permissions";
import { db } from "./db";
import { SESSION_COOKIE, signSession, verifySession } from "./session";

export const startSession = async (uid: string, sid: string) => {
  const token = await signSession({ uid, sid });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
};

export const endSession = async () => {
  (await cookies()).delete(SESSION_COOKIE);
};

/** The signed-in user with their shop, or null. Cached per request. */
export const getCurrentUser = cache(async () => {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await db.user.findUnique({ where: { id: session.uid }, include: { shop: true, customRole: true } });
  if (!user || !user.active || user.shopId !== session.sid) return null;
  return user;
});

/**
 * Use at the top of every dashboard page and action. Pass a permission (or a
 * list of base roles) to gate access. Returns the user and shopId for scoping.
 */
export const requireUser = async (need?: Permission | Role[]) => {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (Array.isArray(need) ? !need.includes(user.role) : need && !can(user, need)) redirect("/app?denied=1");
  return { user, shop: user.shop, shopId: user.shopId };
};
