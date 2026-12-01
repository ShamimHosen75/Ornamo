import "server-only";
import { db } from "@/lib/db";
import { dateOnly, karatLabel, locationLabel } from "@/lib/format";
import { productWhere, type ProductFilters } from "./query";

export const EXPORT_COLUMNS = [
  ["serial", "Serial"], ["barcode", "Tag"], ["name", "Product"], ["category", "Category"], ["subCategory", "Sub category"], ["karat", "Karat"],
  ["gross", "Gross (g)"], ["stone", "Stone (g)"], ["atha", "Atha (g)"], ["mina", "Mina (g)"], ["net", "Net (g)"],
  ["making", "Making"], ["stoneValue", "Stone ৳"], ["location", "Where"], ["status", "Status"], ["added", "Added"], ["sold", "Sold"], ["cost", "Cost ৳"],
] as const;

export type ExportRow = Record<(typeof EXPORT_COLUMNS)[number][0], string | number>;

export const exportRows = async (shopId: string, f: ProductFilters & { view?: string }, showCost: boolean) => {
  const sold = f.view === "sold";
  const items = await db.item.findMany({
    where: productWhere(shopId, f, sold),
    include: { category: true, subCategory: true },
    orderBy: sold ? { soldAt: "desc" } : [{ serial: "desc" }, { createdAt: "desc" }],
    take: 20000,
  });
  const rows: ExportRow[] = items.map((i) => ({
    serial: i.serial,
    barcode: i.barcode,
    name: i.name,
    category: i.category?.name ?? "",
    subCategory: i.subCategory?.name ?? "",
    karat: karatLabel[i.karat],
    gross: i.grossWeight,
    stone: i.stoneWeight,
    atha: i.athaWeight,
    mina: i.minaWeight,
    net: i.netWeight,
    making: i.makingType === "PER_GRAM" ? `${i.makingCharge}/g` : i.makingType === "PERCENT" ? `${i.makingCharge}%` : `${i.makingCharge} flat`,
    stoneValue: i.stoneValue,
    location: locationLabel[i.location],
    status: i.isOpening ? "Opening" : i.approved ? "Approved" : "Waiting approval",
    added: dateOnly(i.createdAt),
    sold: i.soldAt ? dateOnly(i.soldAt) : "",
    cost: showCost ? i.costPrice : "",
  }));
  const columns = EXPORT_COLUMNS.filter(([k]) => showCost || k !== "cost").filter(([k]) => sold || k !== "sold");
  return { rows, columns, sold };
};
