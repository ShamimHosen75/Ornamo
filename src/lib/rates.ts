import "server-only";
import type { Karat } from "@prisma/client";
import { db } from "./db";
import { KARATS } from "./format";

export type RateRow = { karat: Karat; sellRate: number; buyRate: number; updatedAt: Date | null };

/** Latest rate per karat for a shop. */
export const currentRates = async (shopId: string): Promise<Record<Karat, RateRow>> => {
  const rows = await db.goldRate.findMany({
    where: { shopId },
    orderBy: { createdAt: "desc" },
    distinct: ["karat"],
  });
  const out = {} as Record<Karat, RateRow>;
  for (const k of KARATS) {
    const r = rows.find((x) => x.karat === k);
    out[k] = { karat: k, sellRate: r?.sellRate ?? 0, buyRate: r?.buyRate ?? 0, updatedAt: r?.createdAt ?? null };
  }
  return out;
};
