import Link from "next/link";
import { CreditCard } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rangeFromParams } from "@/lib/dates";
import { dateTime, taka } from "@/lib/format";
import { Card, DateRange, Empty, PageHeader, Stat } from "@/components/ui";
import { CashbookTabs } from "../CashbookTabs";

export default async function CardPaymentsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  const { shop, shopId } = await requireUser("cashbook.view");
  const r = rangeFromParams(sp, sp.from ? 0 : 29);
  const qs = `?from=${r.from}&to=${r.to}`;
  const payments = await db.payment.findMany({
    where: { shopId, kind: "CARD", createdAt: { gte: r.gte, lt: r.lt } },
    include: { method: true, invoice: true, party: true, draft: true, repair: true },
    orderBy: { createdAt: "desc" },
  });
  const gross = payments.reduce((s, p) => s + p.amount, 0);
  const charge = payments.reduce((s, p) => s + p.charge, 0);
  const byMethod = [...new Set(payments.map((p) => p.method?.name ?? "Card"))].map((name) => {
    const list = payments.filter((p) => (p.method?.name ?? "Card") === name);
    return { name, gross: list.reduce((s, p) => s + p.amount, 0), count: list.length };
  });

  return (
    <>
      <PageHeader title="Cash book" subtitle={`Card payments · ${r.from} to ${r.to}`} actions={<DateRange from={r.from} to={r.to} />} />
      <CashbookTabs active="/app/cashbook/card" qs={qs} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="ink" label="Card swipes" value={taka(gross)} hint={`${payments.length} payments`} />
        <Stat tone="gold" label="Card charge collected" value={taka(charge)} hint={shop.cardChargePct ? `${shop.cardChargePct}% on card, set in Settings` : "No card charge set"} />
        <Stat label="Towards bills" value={taka(gross - charge)} />
        <Stat label="Expected settlement" value={taka(gross)} hint="What the bank should deposit, before its fee" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Card title="Card payments" bodyClass="overflow-x-auto p-0">
          {payments.length ? (
            <table className="table">
              <thead><tr><th>Time</th><th>For</th><th>Customer</th><th>Terminal</th><th>Ref</th><th className="num">Swiped</th><th className="num">Charge</th><th className="num">To bill</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="whitespace-nowrap text-ink-400">{dateTime(p.createdAt)}</td>
                    <td>
                      {p.invoice ? <Link href={`/app/sales/${p.invoice.id}`} className="font-mono text-xs font-semibold hover:underline">{p.invoice.number}</Link>
                        : p.draft ? <span className="font-mono text-xs">{p.draft.number} advance</span>
                        : p.repair ? <span className="font-mono text-xs">{p.repair.number}</span>
                        : p.isDueCollection ? <span className="text-xs">Due collection</span> : "—"}
                    </td>
                    <td>{p.party?.name ?? p.invoice?.customerName ?? "Walk-in"}</td>
                    <td className="text-ink-500">{p.method?.name ?? "Card"}</td>
                    <td className="font-mono text-xs text-ink-400">{p.reference ?? ""}</td>
                    <td className="num font-medium">{taka(p.amount, { symbol: false })}</td>
                    <td className="num text-saffron-700">{p.charge ? taka(p.charge, { symbol: false }) : "—"}</td>
                    <td className="num">{taka(p.amount - p.charge, { symbol: false })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-5"><Empty>No card payments in this period.</Empty></div>
          )}
        </Card>
        <Card title={<span className="flex items-center gap-2"><CreditCard className="h-4 w-4" /> By terminal</span>}>
          <ul className="space-y-3 text-sm">
            {byMethod.map((m) => (
              <li key={m.name} className="flex justify-between"><span>{m.name} <span className="text-ink-400">· {m.count}</span></span><span className="tabular-nums font-medium">{taka(m.gross)}</span></li>
            ))}
            {!byMethod.length && <li className="text-ink-400">Nothing yet.</li>}
          </ul>
        </Card>
      </div>
    </>
  );
}
