import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rangeFromParams } from "@/lib/dates";
import { dateTime, taka } from "@/lib/format";
import { Badge, Card, DateRange, Empty, PageHeader, Stat, Tabs } from "@/components/ui";

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; m?: string }> }) {
  const sp = await searchParams;
  const { shopId } = await requireUser();
  const r = rangeFromParams(sp, sp.from ? 0 : 29);
  const qs = `?from=${r.from}&to=${r.to}`;
  const [methods, payments] = await Promise.all([
    db.paymentMethod.findMany({ where: { shopId }, orderBy: { name: "asc" } }),
    db.payment.findMany({
      where: { shopId, createdAt: { gte: r.gte, lt: r.lt }, ...(sp.m ? { methodId: sp.m } : {}) },
      include: { method: true, invoice: true, party: true, repair: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const all = sp.m ? await db.payment.groupBy({ by: ["methodId"], where: { shopId, createdAt: { gte: r.gte, lt: r.lt } }, _sum: { amount: true } }) : null;
  const totals = methods.map((m) => ({
    m,
    v: all ? all.find((a) => a.methodId === m.id)?._sum.amount ?? 0 : payments.filter((p) => p.methodId === m.id).reduce((s, p) => s + p.amount, 0),
  }));

  return (
    <>
      <PageHeader title="Cash book" subtitle={`Payments by method · ${r.from} to ${r.to}`} actions={<DateRange from={r.from} to={r.to} extra={sp.m ? <input type="hidden" name="m" value={sp.m} /> : null} />} />
      <Tabs active={`/app/cashbook/payments${qs}`} items={[
        { href: `/app/cashbook${qs}`, label: "Day book" },
        { href: `/app/cashbook/expenses${qs}`, label: "Expenses" },
        { href: `/app/cashbook/payments${qs}`, label: "Payments by method" },
      ]} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Link href={`/app/cashbook/payments${qs}`}><Stat tone={!sp.m ? "ink" : "plain"} label="All methods" value={taka(totals.reduce((s, t) => s + t.v, 0))} /></Link>
        {totals.map(({ m, v }) => (
          <Link key={m.id} href={`/app/cashbook/payments${qs}&m=${m.id}`}><Stat tone={sp.m === m.id ? "ink" : "plain"} label={m.name} value={taka(v)} /></Link>
        ))}
      </div>
      <Card title="Receipts" bodyClass="overflow-x-auto">
        <table className="table">
          <thead><tr><th>When</th><th>Method</th><th>For</th><th>From</th><th>Reference</th><th className="num">Amount</th></tr></thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="whitespace-nowrap text-ink-400">{dateTime(p.createdAt)}</td>
                <td>{p.method?.name ?? p.kind}</td>
                <td>
                  {p.invoice ? <Link href={`/app/sales/${p.invoice.id}`} className="font-mono text-xs hover:underline">{p.invoice.number}</Link>
                    : p.repair ? <Link href={`/app/repairs/${p.repair.id}`} className="font-mono text-xs hover:underline">{p.repair.number}</Link>
                    : <Badge tone="gold">Due collection</Badge>}
                </td>
                <td>{p.party?.name ?? p.invoice?.customerName ?? "Walk-in"}</td>
                <td className="font-mono text-xs text-ink-500">{p.reference}</td>
                <td className="num font-medium">{taka(p.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!payments.length && <div className="p-5"><Empty>No payments.</Empty></div>}
      </Card>
    </>
  );
}
