import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { dateTime, grams, karatLabel, taka, voriLabel } from "@/lib/format";
import { PrintButton } from "@/components/PrintButton";
import { Badge } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { approveRange } from "../../stock/actions";

const sourceLabel = { SUPPLIER: "Supplier", OWN_GOLD: "Own gold remade", CUSTOMER: "Bought from customer" } as const;

export default async function PurchasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, shopId, shop } = await requireUser("procurement.manage");
  const p = await db.purchase.findFirst({
    where: { id, shopId },
    include: { supplier: true, items: { include: { category: true }, orderBy: { serial: "asc" } } },
  });
  if (!p) notFound();
  const net = p.items.reduce((s, i) => s + i.netWeight, 0);
  const gross = p.items.reduce((s, i) => s + i.grossWeight, 0);
  const pending = p.items.filter((i) => !i.approved);
  const serials = pending.map((i) => i.serial);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="no-print flex items-center justify-between">
        <Link href="/app/procurement" className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> Procurement</Link>
        <PrintButton label="Print or save as PDF" />
      </div>
      {pending.length > 0 && can(user, "stock.approve") && (
        <div className="no-print card flex flex-wrap items-center justify-between gap-3 p-4">
          <span className="text-sm text-ink-600">{pending.length} piece{pending.length === 1 ? "" : "s"} from this batch waiting for approval.</span>
          <ActionForm action={approveRange} className="flex items-center gap-2">
            <input type="hidden" name="from" value={Math.min(...serials)} />
            <input type="hidden" name="to" value={Math.max(...serials)} />
            <SubmitButton className="btn-primary btn-sm">Approve #{Math.min(...serials)}–{Math.max(...serials)}</SubmitButton>
          </ActionForm>
        </div>
      )}
      <div className="rounded-2xl border border-ink-100 bg-white p-8 print:border-0 print:p-0">
        <div className="flex items-start justify-between border-b border-ink-100 pb-4">
          <div>
            <div className="font-display text-2xl font-semibold">{shop.name}</div>
            <div className="text-sm text-ink-500">{shop.address}</div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wider text-ink-400">Purchase receipt</div>
            <div className="font-mono text-lg font-semibold">{p.number}</div>
            <div className="text-xs text-ink-400">{dateTime(p.createdAt)}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 py-4 text-sm sm:grid-cols-4">
          <div><div className="label">Source</div>{sourceLabel[p.source]}</div>
          <div><div className="label">Supplier</div>{p.supplier?.name ?? "—"}</div>
          <div><div className="label">Status</div>{pending.length ? <Badge tone="gold">Awaiting approval</Badge> : <Badge tone="mint">Approved</Badge>}</div>
          <div><div className="label">Note</div>{p.note ?? "—"}</div>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-ink-100 text-left text-xs uppercase tracking-wider text-ink-400">
              <th className="py-2">Serial</th><th>Tag</th><th>Product</th><th>Karat</th><th className="text-right">Gross g</th><th className="text-right">Net g</th><th className="text-right">Cost</th>
            </tr>
          </thead>
          <tbody>
            {p.items.map((i) => (
              <tr key={i.id} className="border-b border-ink-50">
                <td className="py-1.5 font-mono text-xs">#{i.serial}</td>
                <td className="font-mono text-xs">{i.barcode}</td>
                <td>{i.name}<span className="text-xs text-ink-400"> {i.category?.name}</span></td>
                <td>{karatLabel[i.karat]}</td>
                <td className="text-right tabular-nums">{i.grossWeight.toFixed(3)}</td>
                <td className="text-right tabular-nums">{i.netWeight.toFixed(3)}</td>
                <td className="text-right tabular-nums">{taka(i.costPrice)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-semibold">
              <td colSpan={4} className="py-2">{p.items.length} pieces · {voriLabel(net)}</td>
              <td className="text-right tabular-nums">{gross.toFixed(3)}</td>
              <td className="text-right tabular-nums">{net.toFixed(3)}</td>
              <td className="text-right tabular-nums">{taka(p.total)}</td>
            </tr>
          </tfoot>
        </table>
        <div className="mt-4 flex justify-end gap-8 text-sm">
          <div>Net weight <b>{grams(net)}</b></div>
          <div>Paid <b>{taka(p.paid)}</b></div>
          {p.source === "SUPPLIER" && <div>Balance <b>{taka(p.total - p.paid)}</b></div>}
        </div>
        <div className="mt-16 grid grid-cols-2 gap-16 text-center text-xs text-ink-400">
          <div className="border-t border-ink-200 pt-2">Received by</div>
          <div className="border-t border-ink-200 pt-2">Supplier signature</div>
        </div>
      </div>
    </div>
  );
}
