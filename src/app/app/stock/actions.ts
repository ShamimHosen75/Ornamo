"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { StockLocation } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { nextBarcode, takeSerials } from "@/lib/stock";
import type { ActionResult } from "@/components/ui/ActionForm";

const itemSchema = z.object({
  barcode: z.string().trim().max(40).optional(),
  name: z.string().trim().min(2, "Give the product a name"),
  categoryId: z.string().optional(),
  subCategoryId: z.string().optional(),
  karat: z.enum(["K24", "K22", "K21", "K18", "TRADITIONAL", "SILVER"]),
  grossWeight: z.coerce.number().positive("Gross weight must be above zero"),
  stoneWeight: z.coerce.number().min(0).default(0),
  makingType: z.enum(["PER_GRAM", "FLAT", "PERCENT"]),
  makingCharge: z.coerce.number().min(0),
  stoneValue: z.coerce.number().min(0).default(0),
  athaWeight: z.coerce.number().min(0).default(0),
  athaValue: z.coerce.number().min(0).default(0),
  minaWeight: z.coerce.number().min(0).default(0),
  minaValue: z.coerce.number().min(0).default(0),
  costPrice: z.coerce.number().min(0).default(0),
  location: z.enum(["VAULT", "SHOWCASE", "REPAIR", "PERSONAL"]),
  supplierId: z.string().optional(),
  note: z.string().trim().max(300).optional(),
  isOpening: z.literal("on").optional(),
});

/** Billed metal = gross minus stone, atha (lac) and mina (enamel). */
const netOf = (d: { grossWeight: number; stoneWeight: number; athaWeight: number; minaWeight: number }) =>
  Math.round((d.grossWeight - d.stoneWeight - d.athaWeight - d.minaWeight) * 1000) / 1000;


const checkRefs = async (shopId: string, d: { categoryId?: string; subCategoryId?: string; supplierId?: string }) => {
  if (d.categoryId && !(await db.category.findFirst({ where: { id: d.categoryId, shopId } }))) return "Unknown category.";
  if (d.subCategoryId && !(await db.category.findFirst({ where: { id: d.subCategoryId, shopId, ...(d.categoryId ? { parentId: d.categoryId } : {}) } })))
    return "That sub category doesn't belong to the category.";
  if (d.supplierId && !(await db.party.findFirst({ where: { id: d.supplierId, shopId, type: "SUPPLIER" } }))) return "Unknown supplier.";
  return null;
};

const clean = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => v !== ""));

export const createItem = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { user, shopId } = await requireUser("stock.edit");
  const parsed = itemSchema.safeParse(clean(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { isOpening, ...d } = parsed.data;
  const net = netOf(d);
  if (net <= 0) return { error: "Stone, atha and mina together must weigh less than the gross weight." };
  const barcode = d.barcode || (await nextBarcode(shopId));
  if (await db.item.findFirst({ where: { shopId, barcode } })) return { error: `Barcode ${barcode} is already used.` };
  const refError = await checkRefs(shopId, d);
  if (refError) return { error: refError };
  // Opening balance and items added by someone who can approve go straight to stock.
  const approved = !!isOpening || can(user, "stock.approve");
  const item = await db.$transaction(async (tx) => {
    const [serial] = await takeSerials(tx, shopId, 1);
    return tx.item.create({
      data: {
        ...d,
        shopId,
        barcode,
        serial,
        isOpening: !!isOpening,
        approved,
        approvedAt: approved ? new Date() : null,
        categoryId: d.categoryId || null,
        subCategoryId: d.subCategoryId || null,
        supplierId: d.supplierId || null,
        netWeight: net,
        movements: { create: { shopId, to: d.location, note: isOpening ? "Opening balance" : "Added to stock", byName: user.name } },
      },
    });
  });
  revalidatePath("/app", "layout");
  redirect(`/app/stock/${item.id}?created=1`);
};

export const updateItem = async (id: string, _: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("stock.edit");
  const item = await db.item.findFirst({ where: { id, shopId } });
  if (!item) return { error: "Item not found." };
  if (item.location === "SOLD" || item.location === "MERGED") return { error: "Sold or merged items can't be edited." };
  const parsed = itemSchema.omit({ location: true, isOpening: true }).safeParse(clean(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  const net = netOf(d);
  if (net <= 0) return { error: "Stone, atha and mina together must weigh less than the gross weight." };
  const refError = await checkRefs(shopId, d);
  if (refError) return { error: refError };
  if (d.barcode && d.barcode !== item.barcode && (await db.item.findFirst({ where: { shopId, barcode: d.barcode } })))
    return { error: `Barcode ${d.barcode} is already used.` };
  await db.item.update({
    where: { id },
    data: {
      ...d,
      barcode: d.barcode || item.barcode,
      categoryId: d.categoryId || null,
      subCategoryId: d.subCategoryId || null,
      supplierId: d.supplierId || null,
      netWeight: net,
    },
  });
  revalidatePath(`/app/stock/${id}`);
  return { ok: "Saved." };
};

const LOCS = ["VAULT", "SHOWCASE", "REPAIR", "PERSONAL"] as const;

/** Move one or more items between vault, showcase, repair and personal. */
export const moveItems = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { user, shopId } = await requireUser("stock.transfer");
  const to = String(fd.get("to")) as StockLocation;
  if (!LOCS.includes(to as (typeof LOCS)[number])) return { error: "Pick where the items are going." };
  const ids = fd.getAll("itemId").map(String).filter(Boolean);
  const codes = String(fd.get("barcodes") ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const note = String(fd.get("note") ?? "").trim() || null;
  const items = await db.item.findMany({
    where: { shopId, location: { notIn: ["SOLD", "MERGED", "BOOKED"] }, OR: [{ id: { in: ids } }, { barcode: { in: codes, mode: "insensitive" } }] },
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

/** Approves every waiting product whose serial falls in the range. */
export const approveRange = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { shopId } = await requireUser("stock.approve");
  const from = Math.trunc(Number(fd.get("from")));
  const to = Math.trunc(Number(fd.get("to") || fd.get("from")));
  if (!(from > 0) || !(to >= from)) return { error: "Enter a serial range, e.g. 120 to 145." };
  if (to - from > 5000) return { error: "Approve at most 5,000 serials at a time." };
  const res = await db.item.updateMany({
    where: { shopId, approved: false, serial: { gte: from, lte: to } },
    data: { approved: true, approvedAt: new Date() },
  });
  revalidatePath("/app", "layout");
  if (!res.count) return { error: `Nothing waiting between serial ${from} and ${to}.` };
  return { ok: `Approved ${res.count} product${res.count === 1 ? "" : "s"} (serial ${from}–${to}). They can now be sold.` };
};

export const approveOne = async (fd: FormData) => {
  const { shopId } = await requireUser("stock.approve");
  await db.item.updateMany({ where: { id: String(fd.get("id")), shopId, approved: false }, data: { approved: true, approvedAt: new Date() } });
  revalidatePath("/app", "layout");
};

const transferSchema = z.object({
  from: z.string().trim().min(1, "Scan the piece the gold comes from"),
  to: z.string().trim().min(1, "Scan the piece the gold goes into"),
  weight: z.coerce.number().positive("Enter the weight to move"),
  note: z.string().trim().max(200).optional(),
});

const findByCode = (shopId: string, code: string) => {
  const serial = /^\d{1,7}$/.test(code) ? Number(code) : null;
  return db.item.findFirst({ where: { shopId, OR: [{ barcode: { equals: code, mode: "insensitive" } }, ...(serial ? [{ serial }] : [])] } });
};

/** Moves metal weight from one piece to another of the same karat (e.g. a broken chain melted into a new one). */
export const transferWeight = async (_: ActionResult, fd: FormData): Promise<ActionResult> => {
  const { user, shopId } = await requireUser("stock.transfer");
  const parsed = transferSchema.safeParse(clean(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  const [src, dst] = await Promise.all([findByCode(shopId, d.from), findByCode(shopId, d.to)]);
  if (!src) return { error: `No product with tag or serial ${d.from}.` };
  if (!dst) return { error: `No product with tag or serial ${d.to}.` };
  if (src.id === dst.id) return { error: "Pick two different pieces." };
  for (const i of [src, dst]) {
    if (["SOLD", "MERGED", "BOOKED"].includes(i.location)) return { error: `${i.barcode} is ${i.location.toLowerCase()} and can't take part in a transfer.` };
  }
  if (src.karat !== dst.karat) return { error: "Both pieces must be the same karat." };
  const w = Math.round(d.weight * 1000) / 1000;
  if (w > src.netWeight + 1e-9) return { error: `${src.barcode} only has ${src.netWeight.toFixed(3)} g of metal.` };
  const emptied = Math.abs(src.netWeight - w) < 0.0005;
  await db.$transaction([
    db.item.update({
      where: { id: src.id },
      data: {
        netWeight: { decrement: w },
        grossWeight: { decrement: w },
        ...(emptied ? { location: "MERGED" as const } : {}),
      },
    }),
    db.item.update({ where: { id: dst.id }, data: { netWeight: { increment: w }, grossWeight: { increment: w } } }),
    db.weightTransfer.create({ data: { shopId, fromItemId: src.id, toItemId: dst.id, weight: w, note: d.note || null, byName: user.name } }),
    ...(emptied
      ? [db.stockMovement.create({ data: { shopId, itemId: src.id, from: src.location, to: "MERGED", note: `All metal moved into ${dst.barcode}`, byName: user.name } })]
      : []),
  ]);
  revalidatePath("/app", "layout");
  return { ok: `Moved ${w.toFixed(3)} g from ${src.barcode} to ${dst.barcode}.${emptied ? ` ${src.barcode} is now marked merged.` : ""}` };
};
