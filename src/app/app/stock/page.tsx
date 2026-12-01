import Link from "next/link";
import { Barcode as BarcodeIcon, CheckCheck, Eye, FileSpreadsheet, FileText, Plus, Printer, ShieldCheck } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { currentRates } from "@/lib/rates";
import { grams, KARATS, karatLabel, locationLabel, taka, voriLabel } from "@/lib/format";
import { Badge, Empty, PageHeader, Stat } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { StockTabs } from "./StockTabs";
import { approveOne, approveRange } from "./actions";
import { filterQuery, productWhere, type ProductFilters } from "./query";

const locTone = { VAULT: "ink", SHOWCASE: "gold", REPAIR: "coral", PERSONAL: "plain", BOOKED: "mint", SOLD: "mint", MERGED: "plain" } as const;

export default async function StockPage({ searchParams }: { searchParams: Promise<ProductFilters> }) {
  const sp = await searchParams;
  const { user, shopId } = await requireUser("stock.view");
  const where = productWhere(shopId, sp);
  const [items, categories, rates, pending] = await Promise.all([
    db.item.findMany({ where, include: { category: true, subCategory: true }, orderBy: [{ serial: "desc" }, { createdAt: "desc" }], take: 500 }),
    db.category.findMany({ where: { shopId }, orderBy: { name: "asc" } }),
    currentRates(shopId),
    db.item.aggregate({ where: { shopId, approved: false, location: { notIn: ["SOLD", "MERGED"] } }, _count: true, _min: { serial: true }, _max: { serial: true } }),
  ]);
  const weight = items.reduce((s, i) => s + i.netWeight, 0);
  const value = items.reduce((s, i) => s + i.netWeight * rates[i.karat].sellRate, 0);
  const cost = items.reduce((s, i) => s + i.costPrice, 0);
  const showCost = can(user, "cost.view");
  const canApprove = can(user, "stock.approve");
  const parents = categories.filter((c) => !c.parentId);
  const subs = categories.filter((c) => c.parentId && (!sp.cat || c.parentId === sp.cat));
  const qs = filterQuery(sp);

  return (
    <>
      <StockTabs active="/app/stock" />
      <PageHeader
        title="Products"
        subtitle="Every tagged piece with its serial, weights and where it sits right now."
        actions={
          can(user, "stock.edit") ? (
            <>
              <Link href="/app/stock/new?opening=1" className="btn-ghost">Opening balance</Link>
              <Link href="/app/stock/new" className="btn-primary"><Plus className="h-4 w-4" /> Add product</Link>
            </>
          ) : null
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="ink" label="Pieces" value={items.length} hint={items.length === 500 ? "Showing the newest 500" : undefined} />
        <Stat label="Net weight" value={grams(weight)} hint={voriLabel(weight)} />
        <Stat label="Value at today's rate" value={taka(value)} tone="gold" hint="Gold only, before making" />
        {showCost ? <Stat label="Cost on books" value={taka(cost)} /> : <Stat label="Waiting approval" value={pending._count} tone="coral" />}
      </div>

      {pending._count > 0 && (
        <div className="card mb-6 flex flex-wrap items-center justify-between gap-4 border-saffron-300 bg-saffron-50/60 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-saffron-700" />
            <div>
              <div className="font-semibold text-ink-900">{pending._count} product{pending._count === 1 ? "" : "s"} waiting for approval</div>
              <div className="text-sm text-ink-500">
                Serials {pending._min.serial} to {pending._max.serial}. They can&apos;t be sold until approved.{" "}
                <Link href={`/app/stock?status=pending`} className="font-semibold text-ink-800 underline">Show them</Link>
              </div>
            </div>
          </div>
          {canApprove && (
            <ActionForm action={approveRange} className="flex flex-wrap items-end gap-2">
              <div>
                <label className="label">Serial from</label>
                <input name="from" type="number" min="1" defaultValue={pending._min.serial ?? ""} className="input w-28 py-1.5" />
              </div>
              <div>
                <label className="label">to</label>
                <input name="to" type="number" min="1" defaultValue={pending._max.serial ?? ""} className="input w-28 py-1.5" />
              </div>
              <SubmitButton className="btn-primary py-2"><CheckCheck className="h-4 w-4" /> Approve range</SubmitButton>
            </ActionForm>
          )}
        </div>
      )}

      <div className="card overflow-hidden">
        <form className="grid gap-2 border-b border-ink-100 p-4 sm:grid-cols-3 lg:grid-cols-7">
          <div className="sm:col-span-3 lg:col-span-2">
            <label className="label">Search</label>
            <input name="q" defaultValue={sp.q} placeholder="Tag, serial or name" className="input py-1.5" />
          </div>
          <div>
            <label className="label">Category</label>
            <select name="cat" defaultValue={sp.cat ?? ""} className="input py-1.5">
              <option value="">All</option>
              {parents.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Sub category</label>
            <select name="sub" defaultValue={sp.sub ?? ""} className="input py-1.5">
              <option value="">All</option>
              {subs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Karat</label>
            <select name="karat" defaultValue={sp.karat ?? ""} className="input py-1.5">
              <option value="">All</option>
              {KARATS.map((k) => <option key={k} value={k}>{karatLabel[k]}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Vault / location</label>
            <select name="loc" defaultValue={sp.loc ?? ""} className="input py-1.5">
              <option value="">All in stock</option>
              {(["SHOWCASE", "VAULT", "REPAIR", "PERSONAL", "BOOKED"] as const).map((l) => <option key={l} value={l}>{locationLabel[l]}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select name="status" defaultValue={sp.status ?? ""} className="input py-1.5">
              <option value="">Any</option>
              <option value="approved">Approved</option>
              <option value="pending">Waiting approval</option>
            </select>
          </div>
          <div className="col-span-full flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm text-ink-600">
              <input type="checkbox" name="opening" value="1" defaultChecked={sp.opening === "1"} className="accent-ink-900" /> Opening balance only
            </label>
            <div className="flex flex-wrap gap-2">
              <a href={`/app/stock/export?format=csv&${qs}`} className="btn-ghost btn-sm"><FileText className="h-3.5 w-3.5" /> CSV</a>
              <a href={`/app/stock/export?format=xlsx&${qs}`} className="btn-ghost btn-sm"><FileSpreadsheet className="h-3.5 w-3.5" /> Excel</a>
              <Link href={`/app/stock/print?${qs}`} className="btn-ghost btn-sm"><Printer className="h-3.5 w-3.5" /> Print / PDF</Link>
              <Link href="/app/stock" className="btn-ghost btn-sm">Reset</Link>
              <button className="btn-primary btn-sm">Filter</button>
            </div>
          </div>
        </form>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Serial</th><th>Tag</th><th>Product</th><th>Category</th><th>Karat</th>
                <th className="num">Gross</th><th className="num">Net</th><th>Making</th>
                {showCost && <th className="num">Cost</th>}
                <th>Where</th><th>Status</th><th />
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td className="font-mono text-xs text-ink-400">#{i.serial || "—"}</td>
                  <td><Link href={`/app/stock/${i.id}`} className="font-mono text-xs font-semibold hover:underline">{i.barcode}</Link></td>
                  <td>
                    <Link href={`/app/stock/${i.id}`} className="hover:underline">{i.name}</Link>
                    {(i.athaWeight > 0 || i.minaWeight > 0 || i.stoneWeight > 0) && (
                      <div className="text-[11px] text-ink-400">
                        {[i.stoneWeight > 0 && `stone ${i.stoneWeight}g`, i.athaWeight > 0 && `atha ${i.athaWeight}g`, i.minaWeight > 0 && `mina ${i.minaWeight}g`].filter(Boolean).join(" · ")}
                      </div>
                    )}
                  </td>
                  <td className="text-ink-500">{i.category?.name ?? "—"}{i.subCategory && <span className="text-ink-300"> / {i.subCategory.name}</span>}</td>
                  <td>{karatLabel[i.karat]}</td>
                  <td className="num text-ink-500">{i.grossWeight.toFixed(3)}</td>
                  <td className="num font-medium">{i.netWeight.toFixed(3)}</td>
                  <td className="text-xs text-ink-500">{i.makingType === "PER_GRAM" ? `৳${i.makingCharge}/g` : i.makingType === "PERCENT" ? `${i.makingCharge}%` : `৳${i.makingCharge} flat`}</td>
                  {showCost && <td className="num text-ink-500">{taka(i.costPrice)}</td>}
                  <td><Badge tone={locTone[i.location]}>{locationLabel[i.location]}</Badge></td>
                  <td>
                    {i.approved ? (
                      <span className="text-xs text-mint-600">{i.isOpening ? "Opening" : "Approved"}</span>
                    ) : canApprove ? (
                      <form action={approveOne}><input type="hidden" name="id" value={i.id} /><button className="badge bg-saffron-100 text-saffron-800 hover:bg-saffron-200">Approve</button></form>
                    ) : (
                      <Badge tone="gold">Waiting</Badge>
                    )}
                  </td>
                  <td className="whitespace-nowrap text-right">
                    <Link href={`/app/stock/${i.id}#tag`} title="Barcode tag" className="btn-ghost btn-sm px-2"><BarcodeIcon className="h-3.5 w-3.5" /></Link>
                    <Link href={`/app/stock/${i.id}`} title="View" className="btn-ghost btn-sm px-2"><Eye className="h-3.5 w-3.5" /></Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && <div className="p-5"><Empty>No products match these filters.</Empty></div>}
        </div>
      </div>
    </>
  );
}
