import Link from "next/link";
import { ScanBarcode } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rangeFromParams } from "@/lib/dates";
import { dateTime, grams, taka } from "@/lib/format";
import { Badge, DateRange, Empty, PageHeader, Stat } from "@/components/ui";
import { SalesTabs } from "./SalesTabs";

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; q?: string; due?: string }> }) {
  const sp = await searchParams;
  const { shopId } = await requireUser("sales.view");
  const range = rangeFromParams(sp, 29);
  const q = sp.q?.trim();
  const where: Prisma.InvoiceWhereInput = {
    shopId,
    createdAt: { gte: range.gte, lt: range.lt },
    ...(sp.due === "1" ? { due: { gt: 0 } } : {}),
    ...(q
      ? { OR: [{ number: { contains: q, mode: "insensitive" } }, { customerName: { contains: q, mode: "insensitive" } }, { customerPhone: { contains: q } }, { party: { name: { contains: q, mode: "insensitive" } } }] }
      : {}),
  };
  const invoices = await db.invoice.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { party: true, lines: { select: { weight: true, karat: true } }, payments: { include: { method: true } } },
    take: 300,
  });
  const sum = (f: (i: (typeof invoices)[number]) => number) => invoices.reduce((s, i) => s + f(i), 0);

  return (
    <>
      <SalesTabs active="/app/sales" />
      <PageHeader
        title="Sales & invoices"
        subtitle={`${range.from} to ${range.to}`}
        actions={<Link href="/app/pos" className="btn-primary"><ScanBarcode className="h-4 w-4" /> New sale</Link>}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat tone="ink" label="Sales" value={taka(sum((i) => i.total))} hint={`${invoices.length} invoices`} />
        <Stat label="Received" value={taka(sum((i) => i.paid))} />
        <Stat label="Due" value={taka(sum((i) => i.due))} tone="coral" />
        <Stat label="Old gold taken" value={taka(sum((i) => i.oldGoldValue))} tone="gold" />
        <Stat label="Gold sold" value={grams(sum((i) => i.lines.filter((l) => l.karat !== "SILVER").reduce((s, l) => s + l.weight, 0)))} />
      </div>
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink-100 p-4">
          <DateRange
            from={range.from}
            to={range.to}
            extra={
              <>
                <div>
                  <label className="label">Search</label>
                  <input name="q" defaultValue={q} placeholder="Invoice, name or phone" className="input py-1.5" />
                </div>
                <label className="flex items-center gap-2 pb-2 text-sm text-ink-600">
                  <input type="checkbox" name="due" value="1" defaultChecked={sp.due === "1"} className="accent-ink-900" /> With due only
                </label>
              </>
            }
          />
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr><th>Invoice</th><th>Date</th><th>Customer</th><th className="num">Weight</th><th>Paid by</th><th className="num">Total</th><th className="num">Paid</th><th className="num">Due</th></tr>
            </thead>
            <tbody>
              {invoices.map((i) => (
                <tr key={i.id}>
                  <td><Link href={`/app/sales/${i.id}`} className="font-mono text-xs font-semibold hover:underline">{i.number}</Link></td>
                  <td className="whitespace-nowrap text-ink-400">{dateTime(i.createdAt)}</td>
                  <td>{i.party ? <Link href={`/app/customers/${i.party.id}`} className="hover:underline">{i.party.name}</Link> : i.customerName ?? "Walk-in"}</td>
                  <td className="num">{i.lines.reduce((s, l) => s + l.weight, 0).toFixed(3)}g</td>
                  <td className="text-xs text-ink-500">{[...new Set(i.payments.map((p) => p.method?.name ?? p.kind))].join(", ") || "—"}</td>
                  <td className="num font-medium">{taka(i.total)}</td>
                  <td className="num">{taka(i.paid)}</td>
                  <td className="num">{i.due > 0 ? <Badge tone="coral">{taka(i.due)}</Badge> : <span className="text-ink-300">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!invoices.length && <div className="p-5"><Empty>No invoices in this period.</Empty></div>}
        </div>
      </div>
    </>
  );
}
