import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateOnly, dateTime, karatLabel, taka } from "@/lib/format";
import { Badge, Card, Field } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { Barcode } from "@/components/Barcode";
import { PrintButton } from "@/components/PrintButton";
import { LogoMark } from "@/components/Logo";
import { deliverRepair } from "../actions";
import { StatusButtons } from "../StatusButtons";

export default async function RepairPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { shop, shopId } = await requireUser("repairs.manage");
  const o = await db.repairOrder.findFirst({ where: { id, shopId }, include: { payments: { include: { method: true } } } });
  if (!o) notFound();
  const methods = await db.paymentMethod.findMany({ where: { shopId, active: true } });
  const open = o.status !== "DELIVERED" && o.status !== "CANCELLED";

  return (
    <div className="space-y-6">
      <div className="no-print flex items-center justify-between">
        <Link href="/app/repairs" className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> Repairs</Link>
        <PrintButton label="Print slip" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <article className="card p-6 sm:p-8">
          <header className="flex items-start justify-between gap-4 border-b border-dashed border-ink-200 pb-4">
            <div className="flex gap-3">
              <LogoMark className="h-9 w-9" />
              <div><div className="font-display text-lg font-semibold">{shop.name}</div><div className="text-xs text-ink-500">{shop.phone}</div></div>
            </div>
            <div className="text-right">
              <div className="label">{o.kind === "CUSTOM" ? "Order slip" : "Repair slip"}</div>
              <div className="font-mono text-lg font-semibold">{o.number}</div>
              <Badge tone={o.status === "READY" ? "mint" : o.status === "DELIVERED" ? "ink" : "gold"}>{o.status.replace("_", " ").toLowerCase()}</Badge>
            </div>
          </header>
          <dl className="grid grid-cols-2 gap-4 py-5 text-sm sm:grid-cols-3">
            <div><dt className="label">Customer</dt><dd className="font-medium">{o.customerName}</dd><dd className="text-xs text-ink-500">{o.customerPhone}</dd></div>
            <div><dt className="label">Received</dt><dd>{dateTime(o.createdAt)}</dd></div>
            <div><dt className="label">Promised</dt><dd>{o.dueDate ? dateOnly(o.dueDate) : "—"}</dd></div>
            <div className="col-span-2"><dt className="label">Item</dt><dd className="font-medium">{o.itemDescription}{o.karat && ` · ${karatLabel[o.karat]}`}</dd></div>
            <div><dt className="label">Weight in</dt><dd className="tabular-nums">{o.weightIn.toFixed(3)} g</dd>{o.weightOut != null && <dd className="text-xs text-ink-500">out {o.weightOut.toFixed(3)} g</dd>}</div>
            <div className="col-span-2 sm:col-span-3"><dt className="label">Work</dt><dd>{o.work}</dd></div>
            <div><dt className="label">Estimate</dt><dd className="tabular-nums">{taka(o.estimate)}</dd></div>
            <div><dt className="label">Advance</dt><dd className="tabular-nums">{taka(o.advance)}</dd></div>
            {o.finalCharge != null && <div><dt className="label">Final charge</dt><dd className="font-semibold tabular-nums">{taka(o.finalCharge)}</dd></div>}
          </dl>
          {o.payments.length > 0 && (
            <div className="border-t border-ink-100 pt-3 text-xs text-ink-500">
              {o.payments.map((p) => <div key={p.id}>{dateOnly(p.createdAt)} · {p.method?.name ?? p.kind} · {taka(p.amount)} · {p.reference}</div>)}
            </div>
          )}
          <footer className="mt-6 flex items-end justify-between border-t border-dashed border-ink-200 pt-4">
            <p className="max-w-xs text-[11px] text-ink-400">Bring this slip to collect. Pieces not collected within 90 days of the promise date may be charged storage.</p>
            <Barcode value={o.number} height={32} />
          </footer>
        </article>
        <div className="no-print space-y-6">
          {open && o.status !== "READY" && <Card title="Status"><StatusButtons id={o.id} status={o.status} /></Card>}
          {open && (
            <Card title="Deliver to customer">
              <ActionForm action={deliverRepair.bind(null, o.id)} className="space-y-3" resetOnOk={false}>
                <Field label="Final charge (৳)"><input name="finalCharge" type="number" step="any" required defaultValue={o.estimate} className="input" /></Field>
                <Field label="Weight out (g)"><input name="weightOut" type="number" step="0.001" defaultValue={o.weightIn || undefined} className="input" /></Field>
                <Field label="Balance paid by"><select name="methodId" className="input">{methods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
                <p className="text-xs text-ink-400">Advance of {taka(o.advance)} is deducted automatically.</p>
                <SubmitButton className="btn-gold w-full">Mark delivered</SubmitButton>
              </ActionForm>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
