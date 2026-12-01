"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export const setLanguage = async (lang: "EN" | "BN") => {
  const { user } = await requireUser();
  if (lang !== "EN" && lang !== "BN") return;
  await db.user.update({ where: { id: user.id }, data: { language: lang } });
  revalidatePath("/app", "layout");
};
