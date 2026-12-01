"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import type { ActionResult } from "@/components/ui/ActionForm";

const KINDS = ["CASH", "CARD", "MOBILE", "BANK"] as const;

export const addExpense = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("expenses.add");
  const amount = Number(fd.get("amount"));
  const category = String(fd.get("category") ?? "").trim();
  const kind = String(fd.get("kind")) as (typeof KINDS)[number];
  if (!category) return { error: "Pick or type a category." };
  if (!(amount > 0)) return { error: "Enter an amount above zero." };
  if (!KINDS.includes(kind)) return { error: "Choose how it was paid." };
  await db.expense.create({ data: { shopId, category, amount, kind, note: String(fd.get("note") ?? "").trim() || null } });
  revalidatePath("/app", "layout");
  return { ok: "Expense saved." };
};
