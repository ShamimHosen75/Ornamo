import Link from "next/link";
import { FileSpreadsheet, FileText } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { dateTime, grams, KARATS, karatLabel, taka, voriLabel } from "@/lib/format";
import { Empty, PageHeader, Stat } from "@/components/ui";
import { StockTabs } from "../StockTabs";
import { filterQuery, productWhere, type ProductFilters } from "../query";

export default async function SoldProductsPage({ searchParams }: { searchParams: Promise<ProductFilters> }) {
  const sp = await searchParams;
  const { user, shopId } = await requireUser("stock.view");
  const [items, categories] = await Promise.all([
    db.item.findMany({
      where: productWhere(shopId, sp, true),
      include: { category: true, invoiceLines: { include: { invoice: { select: { id: true, number: true, customerName: true, party: { select: { name: true } } } } }, take: 1 } },
      orderBy: { soldAt: "desc" },
      take: 500,
    }),
    db.category.findMany({ where: { shopId, parentId: null }, orderBy: { name: "asc" } }),
  ]);
  const weight = items.reduce((s, i) => s + i.netWeight, 0);
  const billed = items.reduce((s, i) => s + (i.invoiceLines[0]?.amount ?? 0), 0);
  const cost = items.reduce((s, i) => s + i.costPrice, 0);
  const showCost = can(user, "cost.view");
  const qs = filterQuery(sp, { view: "sold" });

  return (
    <>
      <StockTabs active="/app/stock/sold" />
      <PageHeader title="Sold products" subtitle="Pieces that left the shop, with the invoice they went out on." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="ink" label="Pieces sold" value={items.length} />
        <Stat label="Net weight" value={grams(weight)} hint={voriLabel(weight)} />
        <Stat label="Billed" value={taka(billed)} tone="gold" hint="Line amounts before VAT" />
        {showCost && <Stat label="Margin over cost" value={taka(billed - cost)} tone={billed - cost >= 0 ? "mint" : "coral"} />}
      </div>
      <div className="card overflow-hidden">
        <form className="flex flex-wrap items-end gap-2 border-b border-ink-100 p-4">
          <div className="min-w-[180px] flex-1">
            <label className="label">Search</label>
            <input name="q" defaultValue={sp.q} placeholder="Tag, serial or name" className="input py-1.5" />
          </div>
          <div>
            <label className="label">Sold from</label>
            <input type="date" name="from" defaultValue={sp.from} className="input py-1.5" />
          </div>
          <div>
            <label className="label">to</label>
            <input type="date" name="to" defaultValue={sp.to} className="input py-1.5" />
          </div>
          <div>
            <label className="label">Category</label>
            <select name="cat" defaultValue={sp.cat ?? ""} className="input py-1.5">
              <option value="">All</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Karat</label>
            <select name="karat" defaultValue={sp.karat ?? ""} className="input py-1.5">
              <option value="">All</option>
              {KARATS.map((k) => <option key={k} value={k}>{karatLabel[k]}</option>)}
            </select>
          </div>
          <button className="btn-primary py-2">Filter</button>
          <a href={`/app/stock/export?format=csv&${qs}`} className="btn-ghost btn-sm"><FileText className="h-3.5 w-3.5" /> CSV</a>
          <a href={`/app/stock/export?format=xlsx&${qs}`} className="btn-ghost btn-sm"><FileSpreadsheet className="h-3.5 w-3.5" /> Excel</a>
        </form>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Serial</th><th>Tag</th><th>Product</th><th>Karat</th><th className="num">Net</th><th>Sold</th><th>Invoice</th><th>Customer</th>
                <th className="num">Billed</th>{showCost && <th className="num">Cost</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((i) => {
                const line = i.invoiceLines[0];
                return (
                  <tr key={i.id}>
                    <td className="font-mono text-xs text-ink-400">#{i.serial || "—"}</td>
                    <td><Link href={`/app/stock/${i.id}`} className="font-mono text-xs font-semibold hover:underline">{i.barcode}</Link></td>
                    <td>{i.name}<div className="text-[11px] text-ink-400">{i.category?.name}</div></td>
                    <td>{karatLabel[i.karat]}</td>
                    <td className="num font-medium">{i.netWeight.toFixed(3)}</td>
                    <td className="whitespace-nowrap text-ink-400">{i.soldAt ? dateTime(i.soldAt) : "—"}</td>
                    <td>{line ? <Link href={`/app/sales/${line.invoice.id}`} className="font-mono text-xs hover:underline">{line.invoice.number}</Link> : "—"}</td>
                    <td className="text-ink-500">{line?.invoice.party?.name ?? line?.invoice.customerName ?? "Walk-in"}</td>
                    <td className="num">{line ? taka(line.amount) : "—"}</td>
                    {showCost && <td className="num text-ink-500">{taka(i.costPrice)}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!items.length && <div className="p-5"><Empty>Nothing sold in this range.</Empty></div>}
        </div>
      </div>
    </>
  );
}
