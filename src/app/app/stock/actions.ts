"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { StockLocation } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import type { ActionResult } from "@/components/ui/ActionForm";

const itemSchema = z.object({
  barcode: z.string().trim().max(40).optional(),
  name: z.string().trim().min(2, "Give the product a name"),
  categoryId: z.string().optional(),
  karat: z.enum(["K24", "K22", "K21", "K18", "TRADITIONAL", "SILVER"]),
  grossWeight: z.coerce.number().positive("Gross weight must be above zero"),
  stoneWeight: z.coerce.number().min(0).default(0),
  makingType: z.enum(["PER_GRAM", "FLAT", "PERCENT"]),
  makingCharge: z.coerce.number().min(0),
  stoneValue: z.coerce.number().min(0).default(0),
  costPrice: z.coerce.number().min(0).default(0),
  location: z.enum(["VAULT", "SHOWCASE", "REPAIR", "PERSONAL"]),
  supplierId: z.string().optional(),
  note: z.string().trim().max(300).optional(),
});

/** Next free barcode for a shop, e.g. ORN100342. */
export const nextBarcode = async (shopId: string) => {
  const count = await db.item.count({ where: { shopId } });
  for (let n = 100200 + count; ; n++) {
    const code = `ORN${n}`;
    if (!(await db.item.findFirst({ where: { shopId, barcode: code }, select: { id: true } }))) return code;
  }
};

const clean = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => v !== ""));

export const createItem = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { user, shopId } = await requireUser(["OWNER", "MANAGER"]);
  const parsed = itemSchema.safeParse(clean(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  if (d.stoneWeight >= d.grossWeight) return { error: "Stone weight must be less than gross weight." };
  const barcode = d.barcode || (await nextBarcode(shopId));
  if (await db.item.findFirst({ where: { shopId, barcode } })) return { error: `Barcode ${barcode} is already used.` };
  if (d.categoryId && !(await db.category.findFirst({ where: { id: d.categoryId, shopId } }))) return { error: "Unknown category." };
  if (d.supplierId && !(await db.party.findFirst({ where: { id: d.supplierId, shopId, type: "SUPPLIER" } }))) return { error: "Unknown supplier." };
  const item = await db.item.create({
    data: {
      ...d,
      shopId,
      barcode,
      categoryId: d.categoryId || null,
      supplierId: d.supplierId || null,
      netWeight: Math.round((d.grossWeight - d.stoneWeight) * 1000) / 1000,
      movements: { create: { shopId, to: d.location, note: "Added to stock", byName: user.name } },
    },
  });
  revalidatePath("/app", "layout");
  redirect(`/app/stock/${item.id}?created=1`);
};

export const updateItem = async (id: string, _: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser(["OWNER", "MANAGER"]);
  const item = await db.item.findFirst({ where: { id, shopId } });
  if (!item) return { error: "Item not found." };
  if (item.location === "SOLD") return { error: "Sold items can't be edited." };
  const parsed = itemSchema.omit({ location: true }).safeParse(clean(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  if (d.stoneWeight >= d.grossWeight) return { error: "Stone weight must be less than gross weight." };
  if (d.barcode && d.barcode !== item.barcode && (await db.item.findFirst({ where: { shopId, barcode: d.barcode } })))
    return { error: `Barcode ${d.barcode} is already used.` };
  await db.item.update({
    where: { id },
    data: {
      ...d,
      barcode: d.barcode || item.barcode,
      categoryId: d.categoryId || null,
      supplierId: d.supplierId || null,
      netWeight: Math.round((d.grossWeight - d.stoneWeight) * 1000) / 1000,
    },
  });
  revalidatePath(`/app/stock/${id}`);
  return { ok: "Saved." };
};

const LOCS = ["VAULT", "SHOWCASE", "REPAIR", "PERSONAL"] as const;

/** Move one or more items between vault, showcase, repair and personal. */
export const moveItems = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { user, shopId } = await requireUser();
  const to = String(fd.get("to")) as StockLocation;
  if (!LOCS.includes(to as (typeof LOCS)[number])) return { error: "Pick where the items are going." };
  const ids = fd.getAll("itemId").map(String).filter(Boolean);
  const codes = String(fd.get("barcodes") ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const note = String(fd.get("note") ?? "").trim() || null;
  const items = await db.item.findMany({
    where: { shopId, location: { not: "SOLD" }, OR: [{ id: { in: ids } }, { barcode: { in: codes, mode: "insensitive" } }] },
  });
  const moving = items.filter((i) => i.location !== to);
  if (!moving.length) return { error: items.length ? "Those items are already there." : "No matching items in stock." };
  await db.$transaction([
    db.item.updateMany({ where: { id: { in: moving.map((i) => i.id) }, shopId }, data: { location: to } }),
    db.stockMovement.createMany({
      data: moving.map((i) => ({ shopId, itemId: i.id, from: i.location, to, note, byName: user.name })),
    }),
  ]);
  revalidatePath("/app", "layout");
  const missing = codes.filter((c) => !items.some((i) => i.barcode.toLowerCase() === c.toLowerCase()));
  return {
    ok: `Moved ${moving.length} item${moving.length === 1 ? "" : "s"} to ${to.toLowerCase()}.${missing.length ? ` Not found: ${missing.join(", ")}` : ""}`,
  };
};
