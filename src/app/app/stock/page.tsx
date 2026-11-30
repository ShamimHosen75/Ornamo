import Link from "next/link";
import { Plus } from "lucide-react";
import type { Karat, Prisma, StockLocation } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { currentRates } from "@/lib/rates";
import { grams, KARATS, karatLabel, LOCATIONS, locationLabel, taka } from "@/lib/format";
import { Badge, Empty, PageHeader, Stat } from "@/components/ui";

const locTone = { VAULT: "ink", SHOWCASE: "gold", REPAIR: "coral", PERSONAL: "plain", SOLD: "mint" } as const;

export default async function StockPage({ searchParams }: { searchParams: Promise<{ q?: string; karat?: string; loc?: string; cat?: string }> }) {
  const sp = await searchParams;
  const { shopId } = await requireUser();
  const karat = KARATS.includes(sp.karat as Karat) ? (sp.karat as Karat) : undefined;
  const loc = LOCATIONS.includes(sp.loc as StockLocation) ? (sp.loc as StockLocation) : undefined;
  const where: Prisma.ItemWhereInput = {
    shopId,
    location: loc ?? { not: "SOLD" },
    ...(karat ? { karat } : {}),
    ...(sp.cat ? { categoryId: sp.cat } : {}),
    ...(sp.q ? { OR: [{ barcode: { contains: sp.q, mode: "insensitive" } }, { name: { contains: sp.q, mode: "insensitive" } }] } : {}),
  };
  const [items, categories, rates] = await Promise.all([
    db.item.findMany({ where, include: { category: true }, orderBy: { createdAt: "desc" }, take: 500 }),
    db.category.findMany({ where: { shopId }, orderBy: { name: "asc" } }),
    currentRates(shopId),
  ]);
  const weight = items.reduce((s, i) => s + i.netWeight, 0);
  const value = items.reduce((s, i) => s + i.netWeight * rates[i.karat].sellRate, 0);
  const cost = items.reduce((s, i) => s + i.costPrice, 0);

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Every tagged piece, with where it sits right now."
        actions={<Link href="/app/stock/new" className="btn-primary"><Plus className="h-4 w-4" /> Add product</Link>}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="ink" label="Pieces" value={items.length} />
        <Stat label="Net weight" value={grams(weight)} />
        <Stat label="Value at today's rate" value={taka(value)} tone="gold" hint="Gold only, before making" />
        <Stat label="Cost on books" value={taka(cost)} />
      </div>
      <div className="card overflow-hidden">
        <form className="flex flex-wrap items-end gap-2 border-b border-ink-100 p-4">
          <div className="min-w-[200px] flex-1">
            <label className="label">Search</label>
            <input name="q" defaultValue={sp.q} placeholder="Barcode or name" className="input py-1.5" />
          </div>
          <div>
            <label className="label">Karat</label>
            <select name="karat" defaultValue={karat ?? ""} className="input py-1.5">
              <option value="">All</option>
              {KARATS.map((k) => <option key={k} value={k}>{karatLabel[k]}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Location</label>
            <select name="loc" defaultValue={loc ?? ""} className="input py-1.5">
              <option value="">In stock</option>
              {LOCATIONS.map((l) => <option key={l} value={l}>{locationLabel[l]}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Category</label>
            <select name="cat" defaultValue={sp.cat ?? ""} className="input py-1.5">
              <option value="">All</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <button className="btn-primary py-2">Filter</button>
        </form>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr><th>Tag</th><th>Product</th><th>Category</th><th>Karat</th><th className="num">Gross</th><th className="num">Net</th><th>Making</th><th>Where</th></tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td><Link href={`/app/stock/${i.id}`} className="font-mono text-xs font-semibold hover:underline">{i.barcode}</Link></td>
                  <td><Link href={`/app/stock/${i.id}`} className="hover:underline">{i.name}</Link></td>
                  <td className="text-ink-500">{i.category?.name ?? "—"}</td>
                  <td>{karatLabel[i.karat]}</td>
                  <td className="num text-ink-500">{i.grossWeight.toFixed(3)}</td>
                  <td className="num font-medium">{i.netWeight.toFixed(3)}</td>
                  <td className="text-xs text-ink-500">{i.makingType === "PER_GRAM" ? `৳${i.makingCharge}/g` : i.makingType === "PERCENT" ? `${i.makingCharge}%` : `৳${i.makingCharge} flat`}</td>
                  <td><Badge tone={locTone[i.location]}>{locationLabel[i.location]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && <div className="p-5"><Empty>No products match.</Empty></div>}
        </div>
      </div>
    </>
  );
}
