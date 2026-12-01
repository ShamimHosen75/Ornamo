import Link from "next/link";
import { ArrowRight, Plus, ScanBarcode, Wrench } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { addDays, dayEnd, dayStart, dhakaToday, ymdOf } from "@/lib/dates";
import { dateTime, grams, karatLabel, KARATS, locationLabel, taka, voriLabel } from "@/lib/format";
import { partyBalances } from "@/lib/ledger";
import { Badge, Card, Empty, Stat } from "@/components/ui";
import { BarChart, Donut, Meter } from "@/components/charts";

const LOC_COLORS = { VAULT: "#1a162f", SHOWCASE: "#e6a531", REPAIR: "#e0654f", PERSONAL: "#7f72ae" } as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { denied } = await searchParams;
  const { user, shopId } = await requireUser();
  if (!can(user, "dashboard.view")) return <NoDashboard name={user.name} denied={!!denied} />;
  const today = dhakaToday();
  const start14 = dayStart(addDays(today, -13));
  const todayRange = { gte: dayStart(today), lt: dayEnd(today) };

  const [todayInv, todayPay, invoices14, stock, recent, repairs, balances, todayExp] = await Promise.all([
    db.invoice.findMany({ where: { shopId, createdAt: todayRange }, include: { lines: true } }),
    db.payment.aggregate({ where: { shopId, createdAt: todayRange }, _sum: { amount: true } }),
    db.invoice.findMany({ where: { shopId, createdAt: { gte: start14 } }, select: { createdAt: true, total: true, paid: true } }),
    db.item.groupBy({ by: ["location", "karat"], where: { shopId, location: { not: "SOLD" } }, _sum: { netWeight: true }, _count: true }),
    db.invoice.findMany({ where: { shopId }, orderBy: { createdAt: "desc" }, take: 6, include: { party: true } }),
    db.repairOrder.findMany({ where: { shopId, status: { in: ["READY", "IN_PROGRESS", "RECEIVED"] } }, orderBy: { dueDate: "asc" }, take: 5 }),
    partyBalances(shopId),
    db.expense.aggregate({ where: { shopId, createdAt: todayRange }, _sum: { amount: true } }),
  ]);

  const salesToday = todayInv.reduce((s, i) => s + i.total, 0);
  const dueToday = todayInv.reduce((s, i) => s + i.due, 0);
  const goldSoldToday = todayInv.flatMap((i) => i.lines).filter((l) => l.karat !== "SILVER").reduce((s, l) => s + l.weight, 0);
  const outstanding = [...balances.values()].filter((b) => b > 0).reduce((s, b) => s + b, 0);

  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const chart = days.map((d) => {
    const inv = invoices14.filter((i) => ymdOf(i.createdAt) === d);
    return { label: d.slice(8) + "/" + d.slice(5, 7), value: inv.reduce((s, i) => s + i.total, 0), sub: inv.reduce((s, i) => s + i.paid, 0) };
  });
  const total14 = chart.reduce((s, c) => s + c.value, 0);

  const byLoc = (["VAULT", "SHOWCASE", "REPAIR", "PERSONAL"] as const).map((loc) => {
    const rows = stock.filter((s) => s.location === loc);
    return { loc, weight: rows.reduce((s, r) => s + (r.karat === "SILVER" ? 0 : r._sum.netWeight ?? 0), 0), count: rows.reduce((s, r) => s + r._count, 0) };
  });
  const totalGold = byLoc.reduce((s, l) => s + l.weight, 0);
  const byKarat = KARATS.map((k) => ({ k, w: stock.filter((s) => s.karat === k).reduce((s, r) => s + (r._sum.netWeight ?? 0), 0) })).filter((x) => x.w > 0);
  const maxKarat = Math.max(...byKarat.map((x) => x.w), 1);

  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Dhaka" }).format(new Date()));
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-400">{greet}, {user.name.split(" ")[0]}</p>
          <h1 className="page-title text-3xl">Today at the counter</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/stock/new" className="btn-ghost"><Plus className="h-4 w-4" /> Add product</Link>
          <Link href="/app/repairs" className="btn-ghost"><Wrench className="h-4 w-4" /> New repair</Link>
          <Link href="/app/pos" className="btn-primary"><ScanBarcode className="h-4 w-4" /> Start a sale</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat tone="ink" label="Sales today" value={taka(salesToday)} hint={`${todayInv.length} invoice${todayInv.length === 1 ? "" : "s"}`} />
        <Stat label="Received today" value={taka(todayPay._sum.amount ?? 0)} hint="All methods, incl. dues" />
        <Stat label="New due today" value={taka(dueToday)} tone={dueToday ? "coral" : "plain"} />
        <Stat label="Gold sold today" value={grams(goldSoldToday)} hint={voriLabel(goldSoldToday)} tone="gold" />
        <Stat label="Expenses today" value={taka(todayExp._sum.amount ?? 0)} />
        <Stat label="Owed by customers" value={taka(outstanding)} hint={<Link href="/app/dues" className="underline">See dues</Link>} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card
          className="xl:col-span-2"
          title="Sales, last 14 days"
          actions={<span className="text-xs text-ink-400"><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-ink-800" />Billed <span className="ml-2 mr-1 inline-block h-2 w-2 rounded-sm bg-saffron-300" />Collected · {taka(total14)}</span>}
        >
          <BarChart data={chart} format={(n) => taka(n)} height={220} />
        </Card>

        <Card title="Where the gold is">
          <div className="flex items-center gap-5">
            <div className="relative">
              <Donut parts={byLoc.map((l) => ({ label: locationLabel[l.loc], value: l.weight, color: LOC_COLORS[l.loc] }))} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="font-display text-lg font-semibold tabular-nums">{totalGold.toFixed(1)}g</div>
                <div className="text-[10px] uppercase tracking-wider text-ink-400">in hand</div>
              </div>
            </div>
            <ul className="flex-1 space-y-2.5 text-sm">
              {byLoc.map((l) => (
                <li key={l.loc} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: LOC_COLORS[l.loc] }} />{locationLabel[l.loc]}</span>
                  <span className="text-right tabular-nums text-ink-500">{l.weight.toFixed(2)}g <span className="text-ink-300">· {l.count}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 space-y-3 border-t border-ink-100 pt-5">
            {byKarat.map((x) => (
              <Meter key={x.k} label={karatLabel[x.k]} value={x.w} max={maxKarat} right={grams(x.w)} tone={x.k === "SILVER" ? "ink" : "gold"} />
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Recent invoices" actions={<Link href="/app/sales" className="text-xs font-semibold text-ink-600 hover:text-ink-900">All sales <ArrowRight className="inline h-3 w-3" /></Link>} bodyClass="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Invoice</th><th>Customer</th><th>When</th><th className="num">Total</th><th className="num">Due</th></tr></thead>
            <tbody>
              {recent.map((i) => (
                <tr key={i.id}>
                  <td><Link href={`/app/sales/${i.id}`} className="font-mono text-xs font-semibold text-ink-800 hover:underline">{i.number}</Link></td>
                  <td>{i.party?.name ?? i.customerName ?? "Walk-in"}</td>
                  <td className="text-ink-400">{dateTime(i.createdAt)}</td>
                  <td className="num font-medium">{taka(i.total)}</td>
                  <td className="num">{i.due > 0 ? <Badge tone="coral">{taka(i.due)}</Badge> : <Badge tone="mint">Paid</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!recent.length && <div className="p-5"><Empty>No sales yet. Your first invoice will show up here.</Empty></div>}
        </Card>

        <Card title="Repairs & orders on the bench" actions={<Link href="/app/repairs" className="text-xs font-semibold text-ink-600 hover:text-ink-900">Open <ArrowRight className="inline h-3 w-3" /></Link>}>
          <ul className="space-y-3">
            {repairs.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{r.itemDescription}</div>
                  <div className="truncate text-xs text-ink-400">{r.number} · {r.customerName}</div>
                </div>
                <Badge tone={r.status === "READY" ? "mint" : r.status === "IN_PROGRESS" ? "gold" : "ink"}>{r.status.replace("_", " ").toLowerCase()}</Badge>
              </li>
            ))}
            {!repairs.length && <Empty>Nothing on the bench.</Empty>}
          </ul>
        </Card>
      </div>
    </div>
  );
}

const NoDashboard = ({ name, denied }: { name: string; denied: boolean }) => (
  <div className="card mx-auto mt-10 max-w-lg p-8 text-center">
    <h1 className="page-title">Hello, {name.split(" ")[0]}</h1>
    <p className="mt-2 text-sm text-ink-500">
      {denied ? "Your role doesn't include that page. Ask the shop owner if you need it." : "Your role starts at the counter."}
    </p>
    <Link href="/app/pos" className="btn-primary mt-6">Open new sale</Link>
  </div>
);
