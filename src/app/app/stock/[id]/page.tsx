import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { currentRates } from "@/lib/rates";
import { priceLine } from "@/lib/pricing";
import { dateTime, karatLabel, locationLabel, taka, voriLabel } from "@/lib/format";
import { Badge, Card, Field } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { Barcode } from "@/components/Barcode";
import { PrintButton } from "@/components/PrintButton";
import { ItemForm } from "../ItemForm";
import { moveItems, updateItem } from "../actions";

export default async function ItemPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const { created } = await searchParams;
  const { user, shopId } = await requireUser("stock.view");
  const item = await db.item.findFirst({
    where: { id, shopId },
    include: { category: true, subCategory: true, supplier: true, movements: { orderBy: { createdAt: "desc" } }, invoiceLines: { include: { invoice: true } } },
  });
  if (!item) notFound();
  const [rates, categories, suppliers] = await Promise.all([
    currentRates(shopId),
    db.category.findMany({ where: { shopId }, orderBy: { name: "asc" } }),
    db.party.findMany({ where: { shopId, type: "SUPPLIER" }, orderBy: { name: "asc" } }),
  ]);
  const price = priceLine({ weight: item.netWeight, rate: rates[item.karat].sellRate, makingType: item.makingType, makingCharge: item.makingCharge, stoneValue: item.stoneValue, athaValue: item.athaValue, minaValue: item.minaValue });
  const canEdit = can(user, "stock.edit") && !["SOLD", "MERGED"].includes(item.location);
  const transfers = await db.weightTransfer.findMany({ where: { shopId, OR: [{ fromItemId: item.id }, { toItemId: item.id }] }, orderBy: { createdAt: "desc" } });
  const sale = item.invoiceLines[0]?.invoice;

  return (
    <div className="space-y-6">
      <Link href="/app/stock" className="no-print inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> Products</Link>
      {created && <div className="no-print rounded-xl bg-mint-500/10 px-4 py-3 text-sm text-mint-600">Added to stock. Print the tag and attach it.</div>}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="no-print space-y-6">
          <div className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="font-mono text-xs text-ink-400">Serial #{item.serial} · {item.barcode}</div>
                <h1 className="page-title mt-1">{item.name}</h1>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge tone="gold">{karatLabel[item.karat]}</Badge>
                  <Badge tone="ink">{locationLabel[item.location]}</Badge>
                  {item.category && <Badge>{item.category.name}{item.subCategory ? ` / ${item.subCategory.name}` : ""}</Badge>}
                  {!item.approved && <Badge tone="coral">Waiting approval</Badge>}
                  {item.isOpening && <Badge>Opening balance</Badge>}
                </div>
              </div>
              <div className="text-right">
                <div className="label">Price today</div>
                <div className="font-display text-3xl font-semibold tabular-nums">{taka(price.amount)}</div>
                <div className="text-xs text-ink-400">before VAT · gold {taka(price.goldValue)} + making {taka(price.makingValue)}{price.extrasValue > 0 ? ` + extras ${taka(price.extrasValue)}` : ""}</div>
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div><dt className="label">Gross</dt><dd className="tabular-nums">{item.grossWeight.toFixed(3)} g</dd></div>
              <div><dt className="label">Stone</dt><dd className="tabular-nums">{item.stoneWeight.toFixed(3)} g</dd></div>
              <div><dt className="label">Net</dt><dd className="font-semibold tabular-nums">{item.netWeight.toFixed(3)} g</dd><dd className="text-xs text-ink-400">{voriLabel(item.netWeight)}</dd></div>
              <div><dt className="label">Supplier</dt><dd>{item.supplier?.name ?? "—"}</dd></div>
              {item.athaWeight > 0 && <div><dt className="label">Atha</dt><dd className="tabular-nums">{item.athaWeight.toFixed(3)} g · {taka(item.athaValue)}</dd></div>}
              {item.minaWeight > 0 && <div><dt className="label">Mina</dt><dd className="tabular-nums">{item.minaWeight.toFixed(3)} g · {taka(item.minaValue)}</dd></div>}
              {item.stoneValue > 0 && <div><dt className="label">Stone value</dt><dd className="tabular-nums">{taka(item.stoneValue)}</dd></div>}
            </dl>
            {transfers.length > 0 && (
              <p className="mt-4 rounded-xl bg-ink-50 px-3 py-2 text-xs text-ink-500">
                Weight transfers: {transfers.map((t) => `${t.fromItemId === item.id ? "−" : "+"}${t.weight.toFixed(3)} g on ${dateTime(t.createdAt)}`).join(" · ")}
              </p>
            )}
            {sale && (
              <p className="mt-4 rounded-xl bg-mint-500/10 px-3 py-2 text-sm text-mint-600">
                Sold on <Link href={`/app/sales/${sale.id}`} className="font-semibold underline">{sale.number}</Link> · {dateTime(sale.createdAt)}
              </p>
            )}
          </div>

          {canEdit && (
            <Card title="Edit product">
              <ItemForm action={updateItem.bind(null, item.id)} categories={categories} suppliers={suppliers} item={item} />
            </Card>
          )}

          <Card title="Movement history" bodyClass="overflow-x-auto">
            <table className="table">
              <thead><tr><th>When</th><th>From</th><th>To</th><th>Note</th><th>By</th></tr></thead>
              <tbody>
                {item.movements.map((m) => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap text-ink-400">{dateTime(m.createdAt)}</td>
                    <td>{m.from ? locationLabel[m.from] : "—"}</td>
                    <td className="font-medium">{locationLabel[m.to]}</td>
                    <td className="text-ink-500">{m.note}</td>
                    <td className="text-ink-500">{m.byName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="space-y-6">
          <div id="tag" className="card p-5">
            <div className="no-print mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Tag</h2>
              <PrintButton label="Print tag" />
            </div>
            <div className="mx-auto w-fit rounded-lg border border-dashed border-ink-300 p-3 text-center">
              <div className="text-[11px] font-semibold">{item.name}</div>
              <div className="mb-1 text-[10px] text-ink-500">#{item.serial} · {karatLabel[item.karat]} · N {item.netWeight.toFixed(3)}g · G {item.grossWeight.toFixed(3)}g</div>
              <Barcode value={item.barcode} height={34} width={1.3} />
            </div>
          </div>
          {!["SOLD", "MERGED", "BOOKED"].includes(item.location) && (
            <Card title="Move" className="no-print">
              <ActionForm action={moveItems} className="space-y-3">
                <input type="hidden" name="itemId" value={item.id} />
                <Field label="To">
                  <select name="to" defaultValue="" className="input" required>
                    <option value="" disabled>Choose…</option>
                    {(["SHOWCASE", "VAULT", "REPAIR", "PERSONAL"] as const).filter((l) => l !== item.location).map((l) => <option key={l} value={l}>{locationLabel[l]}</option>)}
                  </select>
                </Field>
                <Field label="Note"><input name="note" className="input" placeholder="Why it's moving" /></Field>
                <SubmitButton className="btn-primary w-full">Move item</SubmitButton>
              </ActionForm>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
