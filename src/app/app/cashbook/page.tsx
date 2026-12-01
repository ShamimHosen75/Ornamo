import Link from "next/link";
import { Banknote, Coins } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CashbookTabs } from "./CashbookTabs";
import { rangeFromParams } from "@/lib/dates";
import { dateTime, grams, taka } from "@/lib/format";
import { Card, DateRange, Empty, PageHeader, Stat } from "@/components/ui";

export default async function CashBookPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  const { shop, shopId } = await requireUser("cashbook.view");
  const r = rangeFromParams(sp, 0);
  const inRange = { gte: r.gte, lt: r.lt };
  const qs = `?from=${r.from}&to=${r.to}`;

  const [invoices, payments, expenses, cashInBefore, cashOutBefore, oldGold] = await Promise.all([
    db.invoice.findMany({ where: { shopId, createdAt: inRange }, include: { party: true, lines: { select: { weight: true } }, payments: { include: { method: true } } }, orderBy: { createdAt: "asc" } }),
    db.payment.findMany({ where: { shopId, createdAt: inRange } }),
    db.expense.findMany({ where: { shopId, createdAt: inRange }, orderBy: { createdAt: "asc" } }),
    db.payment.aggregate({ where: { shopId, kind: "CASH", createdAt: { lt: r.gte } }, _sum: { amount: true } }),
    db.expense.aggregate({ where: { shopId, kind: "CASH", createdAt: { lt: r.gte } }, _sum: { amount: true } }),
    db.oldGoldLine.findMany({ where: { invoice: { shopId, createdAt: inRange } } }),
  ]);

  const sum = <T,>(a: T[], f: (x: T) => number) => a.reduce((s, x) => s + f(x), 0);
  const opening = shop.openingCash + (cashInBefore._sum.amount ?? 0) - (cashOutBefore._sum.amount ?? 0);
  const cash = payments.filter((p) => p.kind === "CASH");
  const cashSales = sum(cash.filter((p) => p.invoiceId), (p) => p.amount);
  const cashDue = sum(cash.filter((p) => p.isDueCollection), (p) => p.amount);
  const cashRepair = sum(cash.filter((p) => p.repairId), (p) => p.amount);
  const cashAdvance = sum(cash.filter((p) => p.draftId && !p.invoiceId), (p) => p.amount);
  const cashExp = sum(expenses.filter((e) => e.kind === "CASH"), (e) => e.amount);
  const inHand = opening + cashSales + cashDue + cashRepair + cashAdvance - cashExp;

  const nonCash = (k: string) => sum(payments.filter((p) => p.kind === k), (p) => p.amount);
  const ownGold = oldGold.filter((g) => !g.isScrap);
  const scrap = oldGold.filter((g) => g.isScrap);

  return (
    <>
      <PageHeader title="Cash book" subtitle={r.from === r.to ? `Day book for ${r.from}` : `${r.from} to ${r.to}`} actions={<DateRange from={r.from} to={r.to} />} />
      <CashbookTabs active="/app/cashbook" qs={qs} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Sales" value={taka(sum(invoices, (i) => i.total))} hint={`${invoices.length} invoices`} />
        <Stat label="Received" value={taka(sum(payments, (p) => p.amount))} hint="Cash, card, mobile, bank" />
        <Stat label="Due given" value={taka(sum(invoices, (i) => i.due))} tone="coral" />
        <Stat label="Expenses" value={taka(sum(expenses, (e) => e.amount))} />
        <Stat label="Cash in hand" value={taka(inHand)} tone="ink" hint="Should match the drawer" />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card title={<span className="flex items-center gap-2"><Banknote className="h-4 w-4" /> Cash drawer</span>} actions={<span className="text-xs text-ink-400">BDT</span>}>
          <dl className="space-y-2 text-sm">
            <Row k="Opening cash" v={taka(opening)} />
            <Row k="+ Cash from sales" v={taka(cashSales)} />
            <Row k="+ Dues collected in cash" v={taka(cashDue)} />
            <Row k="+ Repair & order cash" v={taka(cashRepair)} />
            <Row k="+ Booking advances in cash" v={taka(cashAdvance)} />
            <Row k="− Cash paid out (expenses, deposits)" v={taka(cashExp)} tone="coral" />
            <div className="flex justify-between border-t border-ink-900 pt-2 font-display text-lg font-semibold"><dt>= Cash in hand</dt><dd className="tabular-nums">{taka(inHand)}</dd></div>
          </dl>
        </Card>
        <Card title={<span className="flex items-center gap-2"><Coins className="h-4 w-4" /> Other receipts</span>} actions={<span className="text-xs text-ink-400">Not cash</span>}>
          <dl className="space-y-2 text-sm">
            <Row k="Card" v={taka(nonCash("CARD"))} />
            <Row k="bKash / Nagad" v={taka(nonCash("MOBILE"))} />
            <Row k="Bank transfer" v={taka(nonCash("BANK"))} />
            <Row k={`Own gold taken · ${grams(sum(ownGold, (g) => g.weight))}`} v={taka(sum(ownGold, (g) => g.value))} />
            <Row k={`Scrap gold taken · ${grams(sum(scrap, (g) => g.weight))}`} v={taka(sum(scrap, (g) => g.value))} />
            <div className="flex justify-between border-t border-ink-200 pt-2 font-semibold"><dt>= Gold taken</dt><dd className="tabular-nums">{grams(sum(oldGold, (g) => g.weight))}</dd></div>
          </dl>
        </Card>
      </div>

      <Card title="Sales" actions={<span className="text-xs text-ink-400">Amounts in BDT</span>} bodyClass="overflow-x-auto" className="mb-6">
        <table className="table">
          <thead><tr><th>Invoice</th><th>Time</th><th>Customer</th><th className="num">Weight (g)</th><th className="num">Total</th><th>Paid by</th><th className="num">Due</th></tr></thead>
          <tbody>
            {invoices.map((i) => (
              <tr key={i.id}>
                <td><Link href={`/app/sales/${i.id}`} className="font-mono text-xs font-semibold hover:underline">{i.number}</Link></td>
                <td className="whitespace-nowrap text-ink-400">{dateTime(i.createdAt)}</td>
                <td>{i.party?.name ?? i.customerName ?? "Walk-in"}</td>
                <td className="num">{sum(i.lines, (l) => l.weight).toFixed(3)}</td>
                <td className="num font-medium">{taka(i.total, { symbol: false })}</td>
                <td className="text-xs text-ink-500">{i.payments.map((p) => `${p.method?.name ?? p.kind} ${taka(p.amount, { symbol: false })}`).join(" · ") || "—"}</td>
                <td className="num">{i.due > 0 ? taka(i.due, { symbol: false }) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!invoices.length && <div className="p-5"><Empty>No sales found for the selected period.</Empty></div>}
      </Card>

      <Card title="Expenses" actions={<Link href={`/app/cashbook/expenses${qs}`} className="text-xs font-semibold text-ink-600">Add expense</Link>} bodyClass="overflow-x-auto">
        <table className="table">
          <thead><tr><th>Time</th><th>Category</th><th>Note</th><th>Paid by</th><th className="num">Amount</th></tr></thead>
          <tbody>
            {expenses.map((e) => (
              <tr key={e.id}>
                <td className="whitespace-nowrap text-ink-400">{dateTime(e.createdAt)}</td>
                <td>{e.category}</td>
                <td className="text-ink-500">{e.note}</td>
                <td className="text-ink-500">{e.kind.toLowerCase()}</td>
                <td className="num">{taka(e.amount, { symbol: false })}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!expenses.length && <div className="p-5"><Empty>No expenses for the selected period.</Empty></div>}
      </Card>
    </>
  );
}

const Row = ({ k, v, tone }: { k: string; v: string; tone?: "coral" }) => (
  <div className="flex justify-between"><dt className="text-ink-600">{k}</dt><dd className={`tabular-nums ${tone === "coral" ? "text-coral-600" : ""}`}>{v}</dd></div>
);
