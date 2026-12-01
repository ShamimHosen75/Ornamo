import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rangeFromParams } from "@/lib/dates";
import { dateTime, taka } from "@/lib/format";
import { Card, DateRange, Empty, PageHeader, Stat } from "@/components/ui";
import { CashbookTabs } from "../CashbookTabs";

export default async function DuePaymentsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  const { shopId } = await requireUser("cashbook.view");
  const r = rangeFromParams(sp, sp.from ? 0 : 29);
  const qs = `?from=${r.from}&to=${r.to}`;
  const [payments, given, ledger] = await Promise.all([
    db.payment.findMany({
      where: { shopId, isDueCollection: true, createdAt: { gte: r.gte, lt: r.lt } },
      include: { method: true, party: true },
      orderBy: { createdAt: "desc" },
    }),
    db.invoice.aggregate({ where: { shopId, createdAt: { gte: r.gte, lt: r.lt }, due: { gt: 0 } }, _sum: { due: true }, _count: true }),
    db.ledgerEntry.groupBy({ by: ["partyId", "type"], where: { shopId, party: { type: "CUSTOMER" } }, _sum: { amount: true } }),
  ]);
  const collected = payments.reduce((s, p) => s + p.amount, 0);
  const balances = new Map<string, number>();
  for (const l of ledger) balances.set(l.partyId, (balances.get(l.partyId) ?? 0) + (l.type === "DEBIT" ? 1 : -1) * (l._sum.amount ?? 0));
  const outstanding = [...balances.values()].filter((v) => v > 0.5);

  return (
    <>
      <PageHeader title="Cash book" subtitle={`Due payments · ${r.from} to ${r.to}`} actions={<DateRange from={r.from} to={r.to} />} />
      <CashbookTabs active="/app/cashbook/dues" qs={qs} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="ink" label="Dues collected" value={taka(collected)} hint={`${payments.length} payments`} />
        <Stat tone="coral" label="New due given" value={taka(given._sum.due ?? 0)} hint={`${given._count} invoices`} />
        <Stat label="Net change" value={taka((given._sum.due ?? 0) - collected)} hint="Positive means dues grew" />
        <Stat tone="gold" label="Outstanding today" value={taka(outstanding.reduce((s, v) => s + v, 0))} hint={`${outstanding.length} customers owe`} />
      </div>
      <Card title="Collections" actions={<Link href="/app/dues" className="text-xs font-semibold text-ink-600">Collect a due</Link>} bodyClass="overflow-x-auto p-0">
        {payments.length ? (
          <table className="table">
            <thead><tr><th>Time</th><th>Customer</th><th>Phone</th><th>Paid by</th><th>Ref</th><th className="num">Amount</th><th className="num">Still owes</th></tr></thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap text-ink-400">{dateTime(p.createdAt)}</td>
                  <td>{p.party ? <Link href={`/app/customers/${p.party.id}`} className="hover:underline">{p.party.name}</Link> : "—"}</td>
                  <td className="text-ink-500">{p.party?.phone ?? ""}</td>
                  <td className="text-ink-500">{p.method?.name ?? p.kind.toLowerCase()}</td>
                  <td className="font-mono text-xs text-ink-400">{p.reference ?? ""}</td>
                  <td className="num font-medium">{taka(p.amount, { symbol: false })}</td>
                  <td className="num">{p.partyId && (balances.get(p.partyId) ?? 0) > 0.5 ? taka(balances.get(p.partyId)!, { symbol: false }) : <span className="text-mint-600">Clear</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-5"><Empty>No dues collected in this period.</Empty></div>
        )}
      </Card>
    </>
  );
}
