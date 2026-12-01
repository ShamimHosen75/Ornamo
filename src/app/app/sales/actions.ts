"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cancelDraft } from "@/lib/sales";

export const cancelDraftForm = async (formData: FormData) => {
  const { user, shopId } = await requireUser("sales.create");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.$transaction((tx) => cancelDraft(tx, { shopId, draftId: id, userName: user.name }));
  revalidatePath("/app", "layout");
};
