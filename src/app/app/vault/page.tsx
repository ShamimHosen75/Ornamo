import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayEnd, dayStart, dhakaToday } from "@/lib/dates";
import { dateTime, grams, karatLabel, locationLabel, voriLabel } from "@/lib/format";
import { Card, Empty, PageHeader, Stat } from "@/components/ui";
import { BulkMoveForm } from "@/components/MoveForm";

export default async function VaultPage() {
  const { shopId } = await requireUser("stock.view");
  const today = dhakaToday();
  const [items, todayMoves, showcase] = await Promise.all([
    db.item.findMany({ where: { shopId, location: "VAULT" }, include: { category: true }, orderBy: [{ karat: "asc" }, { name: "asc" }] }),
    db.stockMovement.findMany({
      where: { shopId, createdAt: { gte: dayStart(today), lt: dayEnd(today) }, OR: [{ to: "VAULT" }, { from: "VAULT" }] },
      include: { item: true },
      orderBy: { createdAt: "desc" },
    }),
    db.item.aggregate({ where: { shopId, location: "SHOWCASE" }, _sum: { netWeight: true }, _count: true }),
  ]);
  const weight = items.reduce((s, i) => s + i.netWeight, 0);
  const inToday = todayMoves.filter((m) => m.to === "VAULT");
  const outToday = todayMoves.filter((m) => m.from === "VAULT");

  const byCat = new Map<string, typeof items>();
  for (const i of items) {
    const k = i.category?.name ?? "Uncategorised";
    byCat.set(k, [...(byCat.get(k) ?? []), i]);
  }

  return (
    <>
      <PageHeader title="Vault" subtitle="What's locked away overnight, and what came in or out today." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="ink" label="In the vault" value={grams(weight)} hint={`${items.length} pieces · ${voriLabel(weight)}`} />
        <Stat label="On showcase" value={grams(showcase._sum.netWeight ?? 0)} hint={`${showcase._count} pieces`} tone="gold" />
        <Stat label="Into vault today" value={inToday.length} hint={grams(inToday.reduce((s, m) => s + m.item.netWeight, 0))} />
        <Stat label="Out of vault today" value={outToday.length} hint={grams(outToday.reduce((s, m) => s + m.item.netWeight, 0))} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {[...byCat.entries()].map(([cat, list]) => (
            <Card key={cat} title={<span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-ink-400" />{cat} <span className="font-normal text-ink-400">· {list.length} · {list.reduce((s, i) => s + i.netWeight, 0).toFixed(3)}g</span></span>} bodyClass="overflow-x-auto">
              <table className="table">
                <tbody>
                  {list.map((i) => (
                    <tr key={i.id}>
                      <td className="w-36"><Link href={`/app/stock/${i.id}`} className="font-mono text-xs font-semibold hover:underline">{i.barcode}</Link></td>
                      <td>{i.name}</td>
                      <td>{karatLabel[i.karat]}</td>
                      <td className="num font-medium">{i.netWeight.toFixed(3)} g</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          ))}
          {!items.length && <Empty>The vault is empty.</Empty>}
        </div>
        <div className="space-y-6">
          <Card title="Vault in / out"><BulkMoveForm defaultTo="VAULT" title="Tags" /></Card>
          <Card title="Today's vault log">
            <ul className="space-y-2 text-sm">
              {todayMoves.map((m) => (
                <li key={m.id} className="flex justify-between gap-2">
                  <span><span className="font-mono text-xs">{m.item.barcode}</span> {m.to === "VAULT" ? "in from" : "out to"} {locationLabel[m.to === "VAULT" ? m.from ?? "SHOWCASE" : m.to].toLowerCase()}</span>
                  <span className="text-xs text-ink-400">{dateTime(m.createdAt).split(", ")[1]}</span>
                </li>
              ))}
              {!todayMoves.length && <li className="text-ink-400">No vault movement today.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
