import "server-only";
import { db } from "./db";

/** Balance per party: positive = party owes the shop. */
export const partyBalances = async (shopId: string, partyIds?: string[]) => {
  const rows = await db.ledgerEntry.groupBy({
    by: ["partyId", "type"],
    where: { shopId, ...(partyIds ? { partyId: { in: partyIds } } : {}) },
    _sum: { amount: true },
  });
  const map = new Map<string, number>();
  for (const r of rows) {
    const v = r._sum.amount ?? 0;
    map.set(r.partyId, (map.get(r.partyId) ?? 0) + (r.type === "DEBIT" ? v : -v));
  }
  return map;
};
