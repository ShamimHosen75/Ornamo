import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { currentRates } from "@/lib/rates";
import { dayStart, dhakaToday } from "@/lib/dates";
import { grams, KARATS, karatLabel, taka, voriLabel } from "@/lib/format";
import { Card, PageHeader, Stat } from "@/components/ui";
import { StockTabs } from "../StockTabs";

const LOCS = ["SHOWCASE", "VAULT", "REPAIR", "PERSONAL", "BOOKED"] as const;

export default async function KaratStockPage() {
  const { shopId } = await requireUser("stock.view");
  const monthStart = dayStart(dhakaToday().slice(0, 8) + "01");
  const [stock, sold, oldGold, rates] = await Promise.all([
    db.item.groupBy({ by: ["karat", "location"], where: { shopId, location: { notIn: ["SOLD", "MERGED"] } }, _sum: { netWeight: true, costPrice: true }, _count: true }),
    db.invoiceLine.groupBy({ by: ["karat"], where: { invoice: { shopId, createdAt: { gte: monthStart } } }, _sum: { weight: true } }),
    db.oldGoldLine.groupBy({ by: ["karat", "isScrap"], where: { invoice: { shopId } }, _sum: { weight: true, value: true } }),
    currentRates(shopId),
  ]);

  const rows = KARATS.map((k) => {
    const of = (loc: string) => stock.find((s) => s.karat === k && s.location === loc);
    const total = LOCS.reduce((s, l) => s + (of(l)?._sum.netWeight ?? 0), 0);
    const pieces = LOCS.reduce((s, l) => s + (of(l)?._count ?? 0), 0);
    return {
      k,
      byLoc: LOCS.map((l) => of(l)?._sum.netWeight ?? 0),
      total,
      pieces,
      value: total * rates[k].sellRate,
      sold: sold.find((s) => s.karat === k)?._sum.weight ?? 0,
      own: oldGold.find((g) => g.karat === k && !g.isScrap)?._sum.weight ?? 0,
      scrap: oldGold.find((g) => g.karat === k && g.isScrap)?._sum.weight ?? 0,
    };
  }).filter((r) => r.pieces || r.sold || r.own || r.scrap);

  const gold = rows.filter((r) => r.k !== "SILVER");
  const totalGold = gold.reduce((s, r) => s + r.total, 0);
  const pure = gold.reduce((s, r) => s + r.total * ({ K24: 0.999, K22: 0.916, K21: 0.875, K18: 0.75, TRADITIONAL: 0.6, SILVER: 0 }[r.k]), 0);

  return (
    <>
      <StockTabs active="/app/stock/karat" />
      <PageHeader title="Karat-wise stock" subtitle="Net metal weight on hand, split by purity and where it's kept." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="ink" label="Gold on hand" value={grams(totalGold)} hint={voriLabel(totalGold)} />
        <Stat label="Fine gold equivalent" value={grams(pure)} hint="24K content" tone="gold" />
        <Stat label="Stock value today" value={taka(rows.reduce((s, r) => s + r.value, 0))} hint="At sell rate, before making" />
        <Stat label="Old gold received" value={grams(rows.reduce((s, r) => s + r.own + r.scrap, 0))} hint="From exchanges, all time" />
      </div>
      <Card title="By karat" bodyClass="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Karat</th><th className="num">Pieces</th>
              <th className="num">Showcase</th><th className="num">Vault</th><th className="num">Repair</th><th className="num">Personal</th><th className="num">Booked</th>
              <th className="num">Total (g)</th><th className="num">Vori</th><th className="num">Rate/g</th><th className="num">Value</th><th className="num">Sold this month</th><th className="num">Own / scrap gold in</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.k}>
                <td className="font-semibold">{karatLabel[r.k]}</td>
                <td className="num">{r.pieces}</td>
                {r.byLoc.map((w, i) => <td key={i} className="num text-ink-500">{w ? w.toFixed(3) : "—"}</td>)}
                <td className="num font-semibold">{r.total.toFixed(3)}</td>
                <td className="num text-xs text-ink-500">{voriLabel(r.total)}</td>
                <td className="num">{rates[r.k].sellRate.toLocaleString("en-IN")}</td>
                <td className="num">{taka(r.value)}</td>
                <td className="num">{r.sold.toFixed(3)}</td>
                <td className="num text-ink-500">{r.own.toFixed(3)} / {r.scrap.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-semibold">
              <td className="px-3 py-3">Total gold</td>
              <td className="num px-3">{gold.reduce((s, r) => s + r.pieces, 0)}</td>
              {LOCS.map((_, i) => <td key={i} className="num px-3">{gold.reduce((s, r) => s + r.byLoc[i], 0).toFixed(3)}</td>)}
              <td className="num px-3">{totalGold.toFixed(3)}</td>
              <td colSpan={5} />
            </tr>
          </tfoot>
        </table>
      </Card>
    </>
  );
}
