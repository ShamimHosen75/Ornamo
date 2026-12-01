import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { partyBalances } from "@/lib/ledger";
import { dateOnly, taka } from "@/lib/format";
import { Badge, Card, Empty, PageHeader, Stat } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { collectDueAction } from "../parties/actions";

export default async function DuesPage() {
  const { shopId } = await requireUser("dues.collect");
  const balances = await partyBalances(shopId);
  const ids = [...balances.entries()].filter(([, b]) => b > 0.009).map(([id]) => id);
  const [parties, methods, collected] = await Promise.all([
    db.party.findMany({
      where: { id: { in: ids }, shopId },
      include: { invoices: { where: { due: { gt: 0 } }, orderBy: { createdAt: "asc" }, take: 1 } },
    }),
    db.paymentMethod.findMany({ where: { shopId, active: true } }),
    db.payment.aggregate({ where: { shopId, isDueCollection: true, createdAt: { gte: new Date(Date.now() - 30 * 86400000) } }, _sum: { amount: true } }),
  ]);
  const rows = parties
    .map((p) => ({ p, bal: balances.get(p.id) ?? 0, since: p.invoices[0]?.createdAt }))
    .sort((a, b) => b.bal - a.bal);
  const customers = rows.filter((r) => r.p.type === "CUSTOMER");
  const total = customers.reduce((s, r) => s + r.bal, 0);
  const age = (d?: Date) => (d ? Math.floor((Date.now() - d.getTime()) / 86400000) : null);

  return (
    <>
      <PageHeader title="Dues" subtitle="Who owes the shop, oldest due first in mind. Collect right from this list." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="ink" label="Total receivable" value={taka(total)} hint={`${customers.length} customers`} />
        <Stat label="Over 15 days" value={taka(customers.filter((r) => (age(r.since) ?? 0) > 15).reduce((s, r) => s + r.bal, 0))} tone="coral" />
        <Stat label="Collected, last 30 days" value={taka(collected._sum.amount ?? 0)} tone="mint" />
        <Stat label="Largest single due" value={taka(customers[0]?.bal ?? 0)} hint={customers[0]?.p.name} />
      </div>
      <Card title="Outstanding" bodyClass="overflow-x-auto">
        <table className="table">
          <thead><tr><th>Customer</th><th>Phone</th><th>Oldest unpaid bill</th><th className="num">Due</th><th>Collect</th></tr></thead>
          <tbody>
            {customers.map(({ p, bal, since }) => {
              const days = age(since);
              return (
                <tr key={p.id}>
                  <td><Link href={`/app/customers/${p.id}`} className="font-medium hover:underline">{p.name}</Link></td>
                  <td className="text-ink-500">{p.phone}</td>
                  <td>{since ? <span className="text-ink-500">{dateOnly(since)} <Badge tone={days! > 15 ? "coral" : "plain"}>{days}d</Badge></span> : "Opening balance"}</td>
                  <td className="num font-semibold text-coral-600">{taka(bal)}</td>
                  <td>
                    <ActionForm action={collectDueAction} className="flex flex-wrap items-center gap-1.5">
                      <input type="hidden" name="partyId" value={p.id} />
                      <input name="amount" type="number" step="any" min="0" defaultValue={Math.round(bal * 100) / 100} className="input w-28 px-2 py-1" />
                      <select name="methodId" className="input w-28 px-2 py-1">{methods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
                      <SubmitButton className="btn-gold btn-sm">Collect</SubmitButton>
                    </ActionForm>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!customers.length && <div className="p-5"><Empty>Nobody owes you anything. Nice.</Empty></div>}
      </Card>
    </>
  );
}
