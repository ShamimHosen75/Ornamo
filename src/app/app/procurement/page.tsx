import Link from "next/link";
import { Plus, Printer } from "lucide-react";
import type { Prisma, PurchaseSource } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rangeFromParams } from "@/lib/dates";
import { dateTime, grams, taka, voriLabel } from "@/lib/format";
import { Badge, DateRange, Empty, PageHeader, Stat } from "@/components/ui";

const sourceLabel: Record<PurchaseSource, string> = { SUPPLIER: "Supplier", OWN_GOLD: "Own gold", CUSTOMER: "Customer" };

type SP = { from?: string; to?: string; created?: string; supplier?: string; source?: string; status?: string };

export default async function ProcurementPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { shopId } = await requireUser("procurement.manage");
  const range = rangeFromParams(sp, 59);
  const source = (["SUPPLIER", "OWN_GOLD", "CUSTOMER"] as const).find((s) => s === sp.source);
  const where: Prisma.PurchaseWhereInput = {
    shopId,
    createdAt: { gte: range.gte, lt: range.lt },
    ...(sp.supplier ? { supplierId: sp.supplier } : {}),
    ...(source ? { source } : {}),
    ...(sp.status === "pending" ? { items: { some: { approved: false } } } : sp.status === "approved" ? { items: { every: { approved: true } } } : {}),
  };
  const [purchases, suppliers] = await Promise.all([
    db.purchase.findMany({
      where,
      include: { supplier: true, items: { select: { netWeight: true, grossWeight: true, location: true, approved: true, serial: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.party.findMany({ where: { shopId, type: "SUPPLIER" }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const total = purchases.reduce((s, p) => s + p.total, 0);
  const paid = purchases.reduce((s, p) => s + p.paid, 0);
  const net = purchases.reduce((s, p) => s + p.items.reduce((w, i) => w + i.netWeight, 0), 0);
  const gross = purchases.reduce((s, p) => s + p.items.reduce((w, i) => w + i.grossWeight, 0), 0);
  const waiting = purchases.filter((p) => p.items.some((i) => !i.approved)).length;

  return (
    <>
      <PageHeader
        title="Procurement"
        subtitle="Stock bought from suppliers and karigars, remade from own gold, or bought from customers."
        actions={<Link href="/app/procurement/new" className="btn-primary"><Plus className="h-4 w-4" /> Receive stock</Link>}
      />
      {sp.created && <div className="mb-6 rounded-xl bg-mint-500/10 px-4 py-3 text-sm text-mint-600">Stock received and tagged with running serials. Approve the serial range in Products, then print the tags.</div>}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat tone="ink" label="Purchased" value={taka(total)} hint={`${purchases.length} batches`} />
        <Stat label="Paid" value={taka(paid)} />
        <Stat label="Owed to suppliers" value={taka(total - paid)} tone="coral" />
        <Stat label="Net weight in" value={grams(net)} hint={`${voriLabel(net)} · gross ${gross.toFixed(3)} g`} tone="gold" />
        <Stat label="Awaiting approval" value={waiting} hint="Batches with unapproved pieces" />
      </div>
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink-100 p-4">
          <DateRange
            from={range.from}
            to={range.to}
            extra={
              <>
                <div>
                  <label className="label">Supplier</label>
                  <select name="supplier" defaultValue={sp.supplier ?? ""} className="input py-1.5">
                    <option value="">All</option>
                    {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Source</label>
                  <select name="source" defaultValue={source ?? ""} className="input py-1.5">
                    <option value="">All</option>
                    {Object.entries(sourceLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Status</label>
                  <select name="status" defaultValue={sp.status ?? ""} className="input py-1.5">
                    <option value="">Any</option>
                    <option value="pending">Awaiting approval</option>
                    <option value="approved">Approved</option>
                  </select>
                </div>
              </>
            }
          />
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Batch</th><th>Date</th><th>Source</th><th>Supplier</th><th>Serials</th><th className="num">Pieces</th>
                <th className="num">Gram</th><th className="num">Vori</th><th>Status</th><th className="num">Total</th><th className="num">Balance</th><th />
              </tr>
            </thead>
            <tbody>
              {purchases.map((p) => {
                const w = p.items.reduce((s, i) => s + i.netWeight, 0);
                const serials = p.items.map((i) => i.serial).filter(Boolean);
                const pending = p.items.filter((i) => !i.approved).length;
                return (
                  <tr key={p.id}>
                    <td><Link href={`/app/procurement/${p.id}`} className="font-mono text-xs font-semibold hover:underline">{p.number}</Link></td>
                    <td className="whitespace-nowrap text-ink-400">{dateTime(p.createdAt)}</td>
                    <td><Badge tone={p.source === "SUPPLIER" ? "ink" : p.source === "OWN_GOLD" ? "gold" : "plain"}>{sourceLabel[p.source]}</Badge></td>
                    <td>{p.supplier ? <Link href={`/app/suppliers/${p.supplier.id}`} className="hover:underline">{p.supplier.name}</Link> : "—"}</td>
                    <td className="font-mono text-xs text-ink-400">{serials.length ? `#${Math.min(...serials)}–${Math.max(...serials)}` : "—"}</td>
                    <td className="num">{p.items.length}</td>
                    <td className="num">{w.toFixed(3)}</td>
                    <td className="num text-ink-500">{voriLabel(w)}</td>
                    <td>{pending ? <Badge tone="gold">Awaiting approval ({pending})</Badge> : <Badge tone="mint">Approved</Badge>}</td>
                    <td className="num font-medium">{taka(p.total)}</td>
                    <td className="num">{p.source !== "SUPPLIER" ? <span className="text-ink-300">—</span> : p.total - p.paid > 0 ? <Badge tone="coral">{taka(p.total - p.paid)}</Badge> : <Badge tone="mint">Settled</Badge>}</td>
                    <td><Link href={`/app/procurement/${p.id}`} title="Print view" className="btn-ghost btn-sm px-2"><Printer className="h-3.5 w-3.5" /></Link></td>
                  </tr>
                );
              })}
            </tbody>
            {purchases.length > 0 && (
              <tfoot>
                <tr className="font-semibold">
                  <td colSpan={5} className="px-4 py-3">Total</td>
                  <td className="num">{purchases.reduce((s, p) => s + p.items.length, 0)}</td>
                  <td className="num">{net.toFixed(3)}</td>
                  <td className="num">{voriLabel(net)}</td>
                  <td />
                  <td className="num">{taka(total)}</td>
                  <td className="num">{taka(total - paid)}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
          {!purchases.length && <div className="p-5"><Empty>No purchases match.</Empty></div>}
        </div>
      </div>
    </>
  );
}
