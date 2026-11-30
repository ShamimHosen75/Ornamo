import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rangeFromParams } from "@/lib/dates";
import { dateTime, taka } from "@/lib/format";
import { Badge, DateRange, Empty, PageHeader, Stat } from "@/components/ui";

export default async function ProcurementPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; created?: string }> }) {
  const sp = await searchParams;
  const { shopId } = await requireUser();
  const range = rangeFromParams(sp, 59);
  const purchases = await db.purchase.findMany({
    where: { shopId, createdAt: { gte: range.gte, lt: range.lt } },
    include: { supplier: true, items: { select: { netWeight: true, location: true } } },
    orderBy: { createdAt: "desc" },
  });
  const total = purchases.reduce((s, p) => s + p.total, 0);
  const paid = purchases.reduce((s, p) => s + p.paid, 0);
  const weight = purchases.reduce((s, p) => s + p.items.reduce((w, i) => w + i.netWeight, 0), 0);
  return (
    <>
      <PageHeader title="Procurement" subtitle="Stock bought from suppliers and karigars." actions={<Link href="/app/procurement/new" className="btn-primary"><Plus className="h-4 w-4" /> Receive stock</Link>} />
      {sp.created && <div className="mb-6 rounded-xl bg-mint-500/10 px-4 py-3 text-sm text-mint-600">Stock received and tagged. Print tags from each product page.</div>}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="ink" label="Purchased" value={taka(total)} hint={`${purchases.length} batches`} />
        <Stat label="Paid" value={taka(paid)} />
        <Stat label="Owed to suppliers" value={taka(total - paid)} tone="coral" />
        <Stat label="Net weight in" value={`${weight.toFixed(3)} g`} tone="gold" />
      </div>
      <div className="card overflow-hidden">
        <div className="border-b border-ink-100 p-4"><DateRange from={range.from} to={range.to} /></div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Batch</th><th>Date</th><th>Supplier</th><th className="num">Pieces</th><th className="num">Net (g)</th><th className="num">Still in stock</th><th className="num">Total</th><th className="num">Paid</th><th className="num">Balance</th></tr></thead>
            <tbody>
              {purchases.map((p) => (
                <tr key={p.id}>
                  <td className="font-mono text-xs font-semibold">{p.number}</td>
                  <td className="whitespace-nowrap text-ink-400">{dateTime(p.createdAt)}</td>
                  <td>{p.supplier ? <Link href={`/app/suppliers/${p.supplier.id}`} className="hover:underline">{p.supplier.name}</Link> : "—"}</td>
                  <td className="num">{p.items.length}</td>
                  <td className="num">{p.items.reduce((s, i) => s + i.netWeight, 0).toFixed(3)}</td>
                  <td className="num">{p.items.filter((i) => i.location !== "SOLD").length}</td>
                  <td className="num font-medium">{taka(p.total)}</td>
                  <td className="num">{taka(p.paid)}</td>
                  <td className="num">{p.total - p.paid > 0 ? <Badge tone="coral">{taka(p.total - p.paid)}</Badge> : <Badge tone="mint">Settled</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!purchases.length && <div className="p-5"><Empty>No purchases in this period.</Empty></div>}
        </div>
      </div>
    </>
  );
}
