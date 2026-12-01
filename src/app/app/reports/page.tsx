import Link from "next/link";
import { Download } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { addDays, dhakaToday, rangeFromParams, ymdOf } from "@/lib/dates";
import { grams, karatLabel, KARATS, taka } from "@/lib/format";
import { Card, DateRange, PageHeader, Stat } from "@/components/ui";
import { BarChart, Meter } from "@/components/charts";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  const { shopId } = await requireUser("reports.view");
  const r = rangeFromParams({ from: sp.from ?? addDays(dhakaToday(), -29), to: sp.to });
  const where = { shopId, createdAt: { gte: r.gte, lt: r.lt } };

  const [invoices, payments, expenses, methods] = await Promise.all([
    db.invoice.findMany({ where, include: { lines: { include: { item: { include: { category: true } } } }, party: true, createdBy: true } }),
    db.payment.findMany({ where }),
    db.expense.aggregate({ where, _sum: { amount: true } }),
    db.paymentMethod.findMany({ where: { shopId } }),
  ]);
  const lines = invoices.flatMap((i) => i.lines);
  const sum = <T,>(a: T[], f: (x: T) => number) => a.reduce((s, x) => s + f(x), 0);
  const total = sum(invoices, (i) => i.total);
  const making = sum(invoices, (i) => i.makingTotal);
  const cost = sum(lines.filter((l) => l.item), (l) => l.item!.costPrice);
  const stockRevenue = sum(lines.filter((l) => l.item), (l) => l.amount);

  // Daily chart across the range (max 62 bars).
  const days: string[] = [];
  for (let d = r.from; d <= r.to && days.length < 62; d = addDays(d, 1)) days.push(d);
  const chart = days.map((d) => ({ label: d.slice(8) + "/" + d.slice(5, 7), value: sum(invoices.filter((i) => ymdOf(i.createdAt) === d), (i) => i.total) }));

  const byKarat = KARATS.map((k) => {
    const ls = lines.filter((l) => l.karat === k);
    return { k, w: sum(ls, (l) => l.weight), v: sum(ls, (l) => l.amount) };
  }).filter((x) => x.w > 0);
  const byCat = [...lines.reduce((m, l) => {
    const c = l.item?.category?.name ?? "Other";
    const prev = m.get(c) ?? { w: 0, v: 0, n: 0 };
    return m.set(c, { w: prev.w + l.weight, v: prev.v + l.amount, n: prev.n + 1 });
  }, new Map<string, { w: number; v: number; n: number }>())].sort((a, b) => b[1].v - a[1].v);
  const byMethod = methods.map((m) => ({ m: m.name, v: sum(payments.filter((p) => p.methodId === m.id), (p) => p.amount) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const topCustomers = [...invoices.filter((i) => i.party).reduce((m, i) => m.set(i.party!.name, (m.get(i.party!.name) ?? 0) + i.total), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const byStaff = [...invoices.reduce((m, i) => {
    const n = i.createdBy?.name ?? "Unknown";
    const p = m.get(n) ?? { c: 0, v: 0 };
    return m.set(n, { c: p.c + 1, v: p.v + i.total });
  }, new Map<string, { c: number; v: number }>())];

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle={`${r.from} to ${r.to}`}
        actions={
          <>
            <DateRange from={r.from} to={r.to} />
            <Link href={`/app/reports/export?from=${r.from}&to=${r.to}`} className="btn-ghost self-end py-2" prefetch={false}><Download className="h-4 w-4" /> CSV</Link>
          </>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Stat tone="ink" label="Net sales" value={taka(total)} hint={`${invoices.length} invoices`} />
        <Stat label="Gold sold" value={grams(sum(lines.filter((l) => l.karat !== "SILVER"), (l) => l.weight))} tone="gold" />
        <Stat label="Making earned" value={taka(making)} />
        <Stat label="VAT collected" value={taka(sum(invoices, (i) => i.vatAmount))} />
        <Stat label="Gross margin" value={taka(stockRevenue - cost)} hint="Stock items, sale − cost" tone="mint" />
        <Stat label="Expenses" value={taka(expenses._sum.amount ?? 0)} />
      </div>
      <Card title="Daily sales" className="mb-6"><BarChart data={chart} format={(n) => taka(n)} height={200} /></Card>
      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Card title="By karat">
          <div className="space-y-3">{byKarat.map((x) => <Meter key={x.k} label={`${karatLabel[x.k]} · ${grams(x.w)}`} value={x.v} max={Math.max(...byKarat.map((y) => y.v))} right={taka(x.v)} tone="gold" />)}</div>
        </Card>
        <Card title="By category">
          <div className="space-y-3">{byCat.map(([c, x]) => <Meter key={c} label={`${c} · ${x.n} pcs`} value={x.v} max={byCat[0][1].v} right={taka(x.v)} />)}</div>
        </Card>
        <Card title="By payment method">
          <div className="space-y-3">{byMethod.map((x) => <Meter key={x.m} label={x.m} value={x.v} max={byMethod[0].v} right={taka(x.v)} tone="mint" />)}</div>
        </Card>
        <Card title="Bill breakdown">
          <dl className="space-y-2 text-sm">
            {[
              ["Gold value", sum(invoices, (i) => i.goldValue)],
              ["Making", making],
              ["Stones", sum(invoices, (i) => i.stoneTotal)],
              ["Discounts", -sum(invoices, (i) => i.discount)],
              ["VAT", sum(invoices, (i) => i.vatAmount)],
              ["Old gold exchanged", -sum(invoices, (i) => i.oldGoldValue)],
            ].map(([k, v]) => <div key={k as string} className="flex justify-between"><dt className="text-ink-600">{k}</dt><dd className="tabular-nums">{taka(v as number)}</dd></div>)}
            <div className="flex justify-between border-t border-ink-900 pt-2 font-semibold"><dt>Net sales</dt><dd className="tabular-nums">{taka(total)}</dd></div>
            <div className="flex justify-between text-coral-600"><dt>Left as due</dt><dd className="tabular-nums">{taka(sum(invoices, (i) => i.due))}</dd></div>
          </dl>
        </Card>
        <Card title="Top customers">
          <ol className="space-y-2 text-sm">{topCustomers.map(([n, v], i) => <li key={n} className="flex justify-between"><span><span className="mr-2 text-ink-300">{i + 1}</span>{n}</span><span className="tabular-nums">{taka(v)}</span></li>)}</ol>
        </Card>
        <Card title="Sales by staff">
          <ul className="space-y-2 text-sm">{byStaff.map(([n, x]) => <li key={n} className="flex justify-between"><span>{n} <span className="text-ink-400">· {x.c}</span></span><span className="tabular-nums">{taka(x.v)}</span></li>)}</ul>
        </Card>
      </div>
    </>
  );
}
