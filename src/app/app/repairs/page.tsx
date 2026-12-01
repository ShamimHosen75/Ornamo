import Link from "next/link";
import clsx from "clsx";
import { CalendarClock } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateOnly, karatLabel, KARATS, taka } from "@/lib/format";
import { Badge, Card, Field, PageHeader } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { createRepair } from "./actions";
import { StatusButtons } from "./StatusButtons";

const COLS = [
  { status: "RECEIVED", title: "Received", tone: "bg-ink-100" },
  { status: "IN_PROGRESS", title: "On the bench", tone: "bg-saffron-200" },
  { status: "READY", title: "Ready for pickup", tone: "bg-mint-500/20" },
] as const;

export default async function RepairsPage() {
  const { shopId } = await requireUser("repairs.manage");
  const [open, delivered, methods] = await Promise.all([
    db.repairOrder.findMany({ where: { shopId, status: { in: ["RECEIVED", "IN_PROGRESS", "READY"] } }, orderBy: { dueDate: "asc" } }),
    db.repairOrder.findMany({ where: { shopId, status: { in: ["DELIVERED", "CANCELLED"] } }, orderBy: { deliveredAt: "desc" }, take: 15 }),
    db.paymentMethod.findMany({ where: { shopId, active: true } }),
  ]);
  const now = Date.now();

  return (
    <>
      <PageHeader title="Repairs & orders" subtitle="Customer pieces in for repair, and made-to-order work, from counter to karigar and back." />
      <div className="grid gap-6 2xl:grid-cols-[1fr_360px]">
        <div className="grid gap-4 md:grid-cols-3">
          {COLS.map((c) => {
            const list = open.filter((o) => o.status === c.status);
            return (
              <div key={c.status} className="rounded-2xl bg-ink-50/70 p-3">
                <div className="mb-3 flex items-center justify-between px-1">
                  <h2 className="flex items-center gap-2 text-sm font-semibold"><span className={clsx("h-2.5 w-2.5 rounded-full", c.tone)} />{c.title}</h2>
                  <span className="text-xs text-ink-400">{list.length}</span>
                </div>
                <div className="space-y-3">
                  {list.map((o) => {
                    const late = o.dueDate && o.dueDate.getTime() < now;
                    return (
                      <div key={o.id} className="card p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <Link href={`/app/repairs/${o.id}`} className="font-mono text-xs font-semibold hover:underline">{o.number}</Link>
                          <Badge tone={o.kind === "CUSTOM" ? "gold" : "ink"}>{o.kind === "CUSTOM" ? "Order" : "Repair"}</Badge>
                        </div>
                        <div className="mt-1.5 font-medium leading-snug">{o.itemDescription}</div>
                        <div className="text-xs text-ink-500">{o.work}</div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-400">
                          <span>{o.customerName}</span>
                          {o.weightIn > 0 && <span>{o.weightIn.toFixed(3)}g{o.karat && ` ${karatLabel[o.karat]}`}</span>}
                          {o.dueDate && <span className={clsx("inline-flex items-center gap-1", late && "font-semibold text-coral-600")}><CalendarClock className="h-3 w-3" />{dateOnly(o.dueDate)}</span>}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="text-ink-500">Est. {taka(o.estimate)} · adv. {taka(o.advance)}</span>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <StatusButtons id={o.id} status={o.status} />
                          {o.status === "READY" && <Link href={`/app/repairs/${o.id}`} className="btn-gold btn-sm">Deliver</Link>}
                        </div>
                      </div>
                    );
                  })}
                  {!list.length && <div className="rounded-xl border border-dashed border-ink-200 p-4 text-center text-xs text-ink-400">Empty</div>}
                </div>
              </div>
            );
          })}
        </div>

        <Card title="Take in a piece">
          <ActionForm action={createRepair} className="grid grid-cols-2 gap-3">
            <Field label="Type" className="col-span-2">
              <select name="kind" className="input"><option value="REPAIR">Repair</option><option value="CUSTOM">Custom order</option></select>
            </Field>
            <Field label="Customer"><input name="customerName" required className="input" /></Field>
            <Field label="Phone"><input name="customerPhone" required className="input" /></Field>
            <Field label="Item" className="col-span-2"><input name="itemDescription" required placeholder="22K chain, broken clasp" className="input" /></Field>
            <Field label="Karat">
              <select name="karat" className="input"><option value="">—</option>{KARATS.map((k) => <option key={k} value={k}>{karatLabel[k]}</option>)}</select>
            </Field>
            <Field label="Weight in (g)"><input name="weightIn" type="number" step="0.001" className="input" /></Field>
            <Field label="Work to do" className="col-span-2"><input name="work" required className="input" /></Field>
            <Field label="Estimate (৳)"><input name="estimate" type="number" step="any" className="input" /></Field>
            <Field label="Promise date"><input name="dueDate" type="date" className="input" /></Field>
            <Field label="Advance (৳)"><input name="advance" type="number" step="any" className="input" /></Field>
            <Field label="Advance by">
              <select name="methodId" className="input">{methods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
            </Field>
            <div className="col-span-2"><SubmitButton className="btn-primary w-full">Create slip</SubmitButton></div>
          </ActionForm>
        </Card>
      </div>

      <Card title="Recently delivered" className="mt-6" bodyClass="overflow-x-auto">
        <table className="table">
          <thead><tr><th>No.</th><th>Customer</th><th>Item</th><th>Work</th><th className="num">Charged</th><th>Delivered</th></tr></thead>
          <tbody>
            {delivered.map((o) => (
              <tr key={o.id}>
                <td><Link href={`/app/repairs/${o.id}`} className="font-mono text-xs font-semibold hover:underline">{o.number}</Link></td>
                <td>{o.customerName}</td>
                <td>{o.itemDescription}</td>
                <td className="text-ink-500">{o.work}</td>
                <td className="num">{o.finalCharge != null ? taka(o.finalCharge) : "—"}</td>
                <td className="text-ink-400">{o.deliveredAt ? dateOnly(o.deliveredAt) : <Badge tone="coral">Cancelled</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
