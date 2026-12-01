import "server-only";
import type { Karat, Prisma, StockLocation } from "@prisma/client";
import { KARATS } from "@/lib/format";

export type ProductFilters = { q?: string; cat?: string; sub?: string; karat?: string; loc?: string; status?: string; opening?: string; from?: string; to?: string };

const IN_STOCK: StockLocation[] = ["VAULT", "SHOWCASE", "REPAIR", "PERSONAL", "BOOKED"];

/** Shared by the product list, sold list and exports so they always agree. */
export const productWhere = (shopId: string, f: ProductFilters, sold = false): Prisma.ItemWhereInput => {
  const karat = KARATS.includes(f.karat as Karat) ? (f.karat as Karat) : undefined;
  const loc = IN_STOCK.includes(f.loc as StockLocation) ? (f.loc as StockLocation) : undefined;
  const q = f.q?.trim();
  const serial = q && /^\d{1,7}$/.test(q) ? Number(q) : null;
  const range = (d?: string, end = false) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T${end ? "23:59:59.999" : "00:00:00"}+06:00`) : undefined);
  const gte = range(f.from);
  const lte = range(f.to, true);
  return {
    shopId,
    location: sold ? "SOLD" : loc ?? { in: IN_STOCK },
    ...(karat ? { karat } : {}),
    ...(f.cat ? { categoryId: f.cat } : {}),
    ...(f.sub ? { subCategoryId: f.sub } : {}),
    ...(!sold && f.status === "pending" ? { approved: false } : {}),
    ...(!sold && f.status === "approved" ? { approved: true } : {}),
    ...(f.opening === "1" ? { isOpening: true } : {}),
    ...(sold && (gte || lte) ? { soldAt: { ...(gte ? { gte } : {}), ...(lte ? { lte } : {}) } } : {}),
    ...(q
      ? { OR: [{ barcode: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }, ...(serial ? [{ serial }] : [])] }
      : {}),
  };
};

export const filterQuery = (f: ProductFilters, extra: Record<string, string> = {}) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...f, ...extra })) if (v) p.set(k, v);
  return p.toString();
};
