import Link from "next/link";
import type { StockLocation } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rangeFromParams } from "@/lib/dates";
import { dateTime, karatLabel, LOCATIONS, locationLabel } from "@/lib/format";
import { Card, DateRange, Empty, PageHeader } from "@/components/ui";
import { BulkMoveForm } from "@/components/MoveForm";

export default async function TransfersPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; loc?: string }> }) {
  const sp = await searchParams;
  const { shopId } = await requireUser("stock.view");
  const range = rangeFromParams(sp, 6);
  const loc = LOCATIONS.includes(sp.loc as StockLocation) ? (sp.loc as StockLocation) : undefined;
  const moves = await db.stockMovement.findMany({
    where: { shopId, createdAt: { gte: range.gte, lt: range.lt }, ...(loc ? { OR: [{ to: loc }, { from: loc }] } : {}) },
    include: { item: true },
    orderBy: { createdAt: "desc" },
    take: 400,
  });
  return (
    <>
      <PageHeader title="Transfers" subtitle="Every time a piece changed hands inside the shop: showcase, vault, karigar or personal." />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="card overflow-hidden">
          <div className="border-b border-ink-100 p-4">
            <DateRange
              from={range.from}
              to={range.to}
              extra={
                <div>
                  <label className="label">Location</label>
                  <select name="loc" defaultValue={loc ?? ""} className="input py-1.5">
                    <option value="">Any</option>
                    {LOCATIONS.map((l) => <option key={l} value={l}>{locationLabel[l]}</option>)}
                  </select>
                </div>
              }
            />
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>When</th><th>Tag</th><th>Item</th><th className="num">Net</th><th>From</th><th>To</th><th>Note</th><th>By</th></tr></thead>
              <tbody>
                {moves.map((m) => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap text-ink-400">{dateTime(m.createdAt)}</td>
                    <td><Link href={`/app/stock/${m.itemId}`} className="font-mono text-xs font-semibold hover:underline">{m.item.barcode}</Link></td>
                    <td>{m.item.name} <span className="text-xs text-ink-400">{karatLabel[m.item.karat]}</span></td>
                    <td className="num">{m.item.netWeight.toFixed(3)}</td>
                    <td className="text-ink-500">{m.from ? locationLabel[m.from] : "New"}</td>
                    <td className="font-medium">{locationLabel[m.to]}</td>
                    <td className="max-w-[220px] truncate text-ink-500">{m.note}</td>
                    <td className="text-ink-500">{m.byName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!moves.length && <div className="p-5"><Empty>No transfers in this period.</Empty></div>}
          </div>
        </div>
        <Card title="New transfer"><BulkMoveForm /></Card>
      </div>
    </>
  );
}
