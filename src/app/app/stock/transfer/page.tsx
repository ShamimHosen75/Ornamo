import Link from "next/link";
import { ArrowRight, Scale } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { dateTime, grams } from "@/lib/format";
import { Card, Empty, Field, PageHeader, Stat } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { StockTabs } from "../StockTabs";
import { transferWeight } from "../actions";

export default async function WeightTransferPage() {
  const { user, shopId } = await requireUser("stock.view");
  const moves = await db.weightTransfer.findMany({ where: { shopId }, orderBy: { createdAt: "desc" }, take: 200 });
  const ids = [...new Set(moves.flatMap((m) => [m.fromItemId, m.toItemId]))];
  const items = await db.item.findMany({ where: { shopId, id: { in: ids } }, select: { id: true, barcode: true, name: true, serial: true, location: true } });
  const byId = new Map(items.map((i) => [i.id, i]));
  const monthAgo = new Date(Date.now() - 30 * 86400000);
  const recent = moves.filter((m) => m.createdAt >= monthAgo);

  return (
    <>
      <StockTabs active="/app/stock/transfer" />
      <PageHeader title="Weight transfer" subtitle="Move metal from one piece into another of the same karat, e.g. when a broken chain is melted into a new design. Both tags keep an honest weight." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat tone="ink" label="Transfers, last 30 days" value={recent.length} />
        <Stat label="Weight moved, last 30 days" value={grams(recent.reduce((s, m) => s + m.weight, 0))} tone="gold" />
        <Stat label="Pieces merged away" value={items.filter((i) => i.location === "MERGED").length} hint="Fully emptied into another piece" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        {can(user, "stock.transfer") ? (
          <Card title={<span className="flex items-center gap-2"><Scale className="h-4 w-4" /> New transfer</span>}>
            <ActionForm action={transferWeight} className="space-y-3">
              <Field label="From piece (tag or serial)">
                <input name="from" required placeholder="Scan or type" className="input font-mono" autoFocus />
              </Field>
              <Field label="Into piece (tag or serial)">
                <input name="to" required placeholder="Scan or type" className="input font-mono" />
              </Field>
              <Field label="Weight to move (g)">
                <input name="weight" type="number" step="0.001" min="0.001" required className="input" />
              </Field>
              <Field label="Note">
                <input name="note" placeholder="Why the metal moved" className="input" />
              </Field>
              <p className="text-xs text-ink-400">If the whole weight leaves a piece, it is marked merged and drops out of stock.</p>
              <SubmitButton className="btn-primary w-full">Transfer weight</SubmitButton>
            </ActionForm>
          </Card>
        ) : (
          <Card title="New transfer"><p className="text-sm text-ink-500">Your role can see transfers but not make them.</p></Card>
        )}
        <Card title="Transfer history" bodyClass="overflow-x-auto p-0">
          {moves.length ? (
            <table className="table">
              <thead><tr><th>When</th><th>From</th><th /><th>Into</th><th className="num">Weight</th><th>By</th><th>Note</th></tr></thead>
              <tbody>
                {moves.map((m) => {
                  const a = byId.get(m.fromItemId);
                  const b = byId.get(m.toItemId);
                  return (
                    <tr key={m.id}>
                      <td className="whitespace-nowrap text-ink-400">{dateTime(m.createdAt)}</td>
                      <td>{a ? <Link href={`/app/stock/${a.id}`} className="font-mono text-xs font-semibold hover:underline">{a.barcode}</Link> : "—"}<div className="text-[11px] text-ink-400">{a?.name}</div></td>
                      <td><ArrowRight className="h-3.5 w-3.5 text-saffron-600" /></td>
                      <td>{b ? <Link href={`/app/stock/${b.id}`} className="font-mono text-xs font-semibold hover:underline">{b.barcode}</Link> : "—"}<div className="text-[11px] text-ink-400">{b?.name}</div></td>
                      <td className="num font-medium">{m.weight.toFixed(3)} g</td>
                      <td className="text-ink-500">{m.byName ?? "—"}</td>
                      <td className="text-xs text-ink-500">{m.note ?? ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="p-5"><Empty>No weight has been moved yet.</Empty></div>
          )}
        </Card>
      </div>
    </>
  );
}
