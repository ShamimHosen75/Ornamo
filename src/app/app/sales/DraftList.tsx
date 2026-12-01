import Link from "next/link";
import { CalendarClock, CheckCircle2, FilePen, Play, X } from "lucide-react";
import type { DraftKind, DraftStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateOnly, dateTime, taka } from "@/lib/format";
import { Badge, Empty, PageHeader, Stat } from "@/components/ui";
import { SalesTabs } from "./SalesTabs";
import { cancelDraftForm } from "./actions";

type Line = { weight?: number; karat?: string; name?: string };
const statusTone: Record<DraftStatus, "gold" | "mint" | "plain"> = { OPEN: "gold", CONVERTED: "mint", CANCELLED: "plain" };

export const DraftList = async ({ kind, sp }: { kind: DraftKind; sp: { status?: string; q?: string; saved?: string } }) => {
  const { shopId } = await requireUser("sales.view");
  const status = (["OPEN", "CONVERTED", "CANCELLED"].includes(sp.status ?? "") ? sp.status : "OPEN") as DraftStatus;
  const q = sp.q?.trim();
  const where: Prisma.SaleDraftWhereInput = {
    shopId,
    kind,
    status,
    ...(q ? { OR: [{ number: { contains: q, mode: "insensitive" } }, { customerName: { contains: q, mode: "insensitive" } }, { customerPhone: { contains: q } }, { party: { name: { contains: q, mode: "insensitive" } } }] } : {}),
  };
  const [drafts, open] = await Promise.all([
    db.saleDraft.findMany({ where, include: { party: true }, orderBy: kind === "BOOKING" ? [{ deliveryDate: "asc" }, { createdAt: "desc" }] : { createdAt: "desc" }, take: 300 }),
    db.saleDraft.findMany({ where: { shopId, kind, status: "OPEN" }, select: { estimate: true, advance: true, deliveryDate: true } }),
  ]);
  const booking = kind === "BOOKING";
  const href = booking ? "/app/sales/bookings" : "/app/sales/drafts";
  const today = new Date(new Date().toDateString());
  const overdue = open.filter((d) => d.deliveryDate && d.deliveryDate < today).length;

  return (
    <>
      <SalesTabs active={href} />
      <PageHeader
        title={booking ? "Bookings" : "Draft sales"}
        subtitle={booking ? "Orders with an advance. The pieces stay reserved until the sale is completed." : "Carts saved for later. Pick one up any time from the new sale screen."}
      />
      {sp.saved && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-mint-500/30 bg-mint-500/10 px-4 py-3 text-sm text-mint-600">
          <CheckCircle2 className="h-4 w-4" /> {booking ? "Booking" : "Draft"} <b className="font-mono">{sp.saved}</b> saved.
        </div>
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="ink" label={booking ? "Open bookings" : "Open drafts"} value={String(open.length)} />
        <Stat label="Estimated value" value={taka(open.reduce((s, d) => s + d.estimate, 0))} />
        {booking && <Stat tone="gold" label="Advance held" value={taka(open.reduce((s, d) => s + d.advance, 0))} />}
        {booking && <Stat tone="coral" label="Past delivery date" value={String(overdue)} />}
      </div>
      <div className="card overflow-hidden">
        <form className="flex flex-wrap items-end gap-3 border-b border-ink-100 p-4">
          <div>
            <label className="label">Status</label>
            <select name="status" defaultValue={status} className="input py-1.5">
              <option value="OPEN">Open</option>
              <option value="CONVERTED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="label">Search</label>
            <input name="q" defaultValue={q} placeholder="Number, name or phone" className="input py-1.5" />
          </div>
          <button className="btn-ghost btn-sm">Filter</button>
        </form>
        {drafts.length === 0 ? (
          <Empty>{booking ? "No bookings here yet. Use “Booking” on the new sale screen to take an advance." : "No drafts here. Use “Draft” on the new sale screen to park a cart."}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>No.</th><th>Saved</th><th>Customer</th><th>Items</th>
                  {booking && <th>Delivery</th>}
                  <th className="num">Estimate</th>
                  {booking && <th className="num">Advance</th>}
                  <th>Status</th><th />
                </tr>
              </thead>
              <tbody>
                {drafts.map((d) => {
                  const lines = ((d.payload as { lines?: Line[] })?.lines ?? []) as Line[];
                  const late = booking && d.status === "OPEN" && d.deliveryDate && d.deliveryDate < today;
                  return (
                    <tr key={d.id}>
                      <td className="font-mono text-xs font-semibold">{d.number}</td>
                      <td className="whitespace-nowrap text-ink-400">{dateTime(d.createdAt)}<div className="text-[11px]">{d.createdByName}</div></td>
                      <td>{d.party ? <Link href={`/app/customers/${d.party.id}`} className="hover:underline">{d.party.name}</Link> : d.customerName || "Walk-in"}<div className="text-xs text-ink-400">{d.party?.phone ?? d.customerPhone}</div></td>
                      <td className="text-xs text-ink-500">{lines.length} item{lines.length === 1 ? "" : "s"} · {lines.reduce((s, l) => s + (l.weight ?? 0), 0).toFixed(3)}g</td>
                      {booking && (
                        <td className="whitespace-nowrap">
                          {d.deliveryDate ? <span className={late ? "font-semibold text-coral-600" : ""}><CalendarClock className="mr-1 inline h-3.5 w-3.5" />{dateOnly(d.deliveryDate)}</span> : <span className="text-ink-300">—</span>}
                        </td>
                      )}
                      <td className="num font-medium">{taka(d.estimate)}</td>
                      {booking && <td className="num">{d.advance > 0 ? taka(d.advance) : "—"}</td>}
                      <td><Badge tone={statusTone[d.status]}>{d.status === "CONVERTED" ? "Completed" : d.status === "OPEN" ? "Open" : "Cancelled"}</Badge></td>
                      <td className="whitespace-nowrap text-right">
                        {d.status === "OPEN" ? (
                          <div className="flex justify-end gap-1.5">
                            <Link href={`/app/pos?draft=${d.id}`} className="btn-primary btn-sm">{booking ? <Play className="h-3.5 w-3.5" /> : <FilePen className="h-3.5 w-3.5" />} {booking ? "Complete sale" : "Resume"}</Link>
                            <form action={cancelDraftForm}>
                              <input type="hidden" name="id" value={d.id} />
                              <button className="btn-ghost btn-sm" title={booking && d.advance > 0 ? "Cancel. The advance stays on the customer's account as credit." : "Cancel"}><X className="h-3.5 w-3.5" /></button>
                            </form>
                          </div>
                        ) : d.invoiceId ? (
                          <Link href={`/app/sales/${d.invoiceId}`} className="text-xs font-semibold hover:underline">View invoice</Link>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
};
