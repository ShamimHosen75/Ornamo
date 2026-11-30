import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rangeFromParams } from "@/lib/dates";
import { dateTime, taka } from "@/lib/format";
import { Card, DateRange, Empty, Field, PageHeader, Stat, Tabs } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { Meter } from "@/components/charts";
import { addExpense } from "../actions";

const CATS = ["Staff salary", "Staff lunch", "Shop rent", "Electricity", "Polish & cleaning", "Courier", "Tea & snacks", "Packaging", "Karigar wages", "Security", "Other"];

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  const { shopId } = await requireUser();
  const r = rangeFromParams(sp, sp.from ? 0 : 29);
  const qs = `?from=${r.from}&to=${r.to}`;
  const expenses = await db.expense.findMany({ where: { shopId, createdAt: { gte: r.gte, lt: r.lt } }, orderBy: { createdAt: "desc" } });
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const byCat = [...expenses.reduce((m, e) => m.set(e.category, (m.get(e.category) ?? 0) + e.amount), new Map<string, number>())].sort((a, b) => b[1] - a[1]);

  return (
    <>
      <PageHeader title="Cash book" subtitle={`Expenses · ${r.from} to ${r.to}`} actions={<DateRange from={r.from} to={r.to} />} />
      <Tabs active={`/app/cashbook/expenses${qs}`} items={[
        { href: `/app/cashbook${qs}`, label: "Day book" },
        { href: `/app/cashbook/expenses${qs}`, label: "Expenses" },
        { href: `/app/cashbook/payments${qs}`, label: "Payments by method" },
      ]} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <Stat tone="ink" label="Total expenses" value={taka(total)} hint={`${expenses.length} entries`} />
            <Stat label="Cash only" value={taka(expenses.filter((e) => e.kind === "CASH").reduce((s, e) => s + e.amount, 0))} />
          </div>
          <Card title="By category">
            <div className="space-y-3">{byCat.map(([c, v]) => <Meter key={c} label={c} value={v} max={byCat[0][1]} right={taka(v)} tone="gold" />)}</div>
            {!byCat.length && <Empty>No expenses.</Empty>}
          </Card>
          <Card title="Entries" bodyClass="overflow-x-auto">
            <table className="table">
              <thead><tr><th>When</th><th>Category</th><th>Note</th><th>Paid by</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {expenses.map((e) => (
                  <tr key={e.id}><td className="whitespace-nowrap text-ink-400">{dateTime(e.createdAt)}</td><td>{e.category}</td><td className="text-ink-500">{e.note}</td><td className="text-ink-500">{e.kind.toLowerCase()}</td><td className="num">{taka(e.amount)}</td></tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
        <Card title="Add expense">
          <ActionForm action={addExpense} className="space-y-3">
            <Field label="Category">
              <input name="category" list="expense-cats" required className="input" />
              <datalist id="expense-cats">{CATS.map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
            <Field label="Amount (৳)"><input name="amount" type="number" step="any" min="0" required className="input" /></Field>
            <Field label="Paid by">
              <select name="kind" className="input"><option value="CASH">Cash</option><option value="CARD">Card</option><option value="MOBILE">bKash / Nagad</option><option value="BANK">Bank</option></select>
            </Field>
            <Field label="Note"><input name="note" className="input" /></Field>
            <SubmitButton className="btn-primary w-full">Save expense</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
