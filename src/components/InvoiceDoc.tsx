import type { Invoice, InvoiceLine, OldGoldLine, Party, Payment, PaymentMethod, Shop, User } from "@prisma/client";
import { dateTime, karatLabel, taka, voriLabel } from "@/lib/format";
import { LogoMark } from "./Logo";
import { Barcode } from "./Barcode";

type Full = Invoice & {
  lines: InvoiceLine[];
  exchange: OldGoldLine[];
  payments: (Payment & { method: PaymentMethod | null })[];
  party: Party | null;
  createdBy: User | null;
};

const makingLabel = (l: InvoiceLine) =>
  l.makingType === "PER_GRAM" ? `${taka(l.makingCharge)}/g` : l.makingType === "PERCENT" ? `${l.makingCharge}%` : "flat";

export const InvoiceDoc = ({ invoice: inv, shop, copy }: { invoice: Full; shop: Shop; copy: "customer" | "shop" }) => {
  const weight = inv.lines.reduce((s, l) => s + l.weight, 0);
  return (
    <article data-copy={copy} className="print-break relative overflow-hidden rounded-2xl border border-ink-100 bg-white p-6 shadow-card print:border-0 print:shadow-none sm:p-8">
      <div className={`absolute right-0 top-0 rounded-bl-2xl px-4 py-1.5 text-[11px] font-bold uppercase tracking-[.18em] ${copy === "customer" ? "bg-saffron-300 text-ink-950" : "bg-ink-900 text-white"}`}>
        {copy === "customer" ? "Customer copy" : "Shop copy"}
      </div>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-ink-200 pb-5">
        <div className="flex gap-3">
          <LogoMark className="h-10 w-10 text-ink-900" />
          <div>
            <div className="font-display text-xl font-semibold">{shop.name}</div>
            <div className="max-w-xs text-xs text-ink-500">{shop.address}</div>
            <div className="text-xs text-ink-500">{shop.phone}{shop.binNumber && ` · BIN ${shop.binNumber}`}</div>
          </div>
        </div>
        <div className="pt-6 text-right text-sm">
          <div className="font-mono text-base font-semibold">{inv.number}</div>
          <div className="text-xs text-ink-500">{dateTime(inv.createdAt)}</div>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 py-4 text-sm">
        <div>
          <div className="label">Billed to</div>
          <div className="font-semibold">{inv.party?.name ?? inv.customerName ?? "Walk-in customer"}</div>
          <div className="text-xs text-ink-500">{inv.party?.phone ?? inv.customerPhone}</div>
          {inv.party?.address && <div className="text-xs text-ink-500">{inv.party.address}</div>}
        </div>
        <div className="text-right">
          <div className="label">Total weight</div>
          <div className="font-semibold tabular-nums">{weight.toFixed(3)} g</div>
          <div className="text-xs text-ink-500">{voriLabel(weight)}</div>
        </div>
      </div>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-y border-ink-100 text-left text-[10px] uppercase tracking-wider text-ink-400">
            <th className="py-2 pr-2">Item</th>
            <th className="py-2 pr-2 text-right">Wt (g)</th>
            <th className="py-2 pr-2 text-right">Rate</th>
            <th className="py-2 pr-2 text-right">Making</th>
            <th className="py-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {inv.lines.map((l) => (
            <tr key={l.id} className="border-b border-ink-50 align-top">
              <td className="py-2 pr-2">
                <div className="font-medium">{l.description}</div>
                <div className="text-[11px] text-ink-400">{karatLabel[l.karat]}{l.barcode && ` · ${l.barcode}`}{l.stoneValue > 0 && ` · stone ${taka(l.stoneValue)}`}{l.athaValue > 0 && ` · atha ${l.athaWeight}g ${taka(l.athaValue)}`}{l.minaValue > 0 && ` · mina ${l.minaWeight}g ${taka(l.minaValue)}`}{l.discount > 0 && ` · less ${taka(l.discount)}`}{!l.vatApplies && " · no VAT"}</div>
              </td>
              <td className="py-2 pr-2 text-right tabular-nums">{l.weight.toFixed(3)}</td>
              <td className="py-2 pr-2 text-right tabular-nums">{l.rate.toLocaleString("en-IN")}</td>
              <td className="py-2 pr-2 text-right tabular-nums">
                {taka(l.makingValue)}
                {copy === "shop" && <div className="text-[10px] text-ink-400">{makingLabel(l)}</div>}
              </td>
              <td className="py-2 text-right font-medium tabular-nums">{taka(l.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {inv.exchange.length > 0 && (
        <div className="mt-4 rounded-xl bg-saffron-50 p-3 text-sm">
          <div className="label">Old gold received</div>
          {inv.exchange.map((g) => (
            <div key={g.id} className="flex justify-between gap-2">
              <span>{g.description} · {karatLabel[g.karat]} · {g.weight.toFixed(3)}g{g.deductionPct ? ` less ${g.deductionPct}%` : ""} @ {g.rate.toLocaleString("en-IN")}</span>
              <span className="tabular-nums">−{taka(g.value)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap justify-between gap-6">
        <div className="space-y-1 text-xs text-ink-500">
          <div className="label">Payments</div>
          {inv.payments.length ? inv.payments.map((p) => (
            <div key={p.id}>{p.method?.name ?? p.kind}: <span className="tabular-nums text-ink-800">{taka(p.amount)}</span>{copy === "shop" && p.reference ? ` · ${p.reference}` : ""}</div>
          )) : <div>None</div>}
          {copy === "shop" && inv.createdBy && <div className="pt-2">Served by {inv.createdBy.name}</div>}
          {inv.note && <div className="max-w-xs pt-2 italic">“{inv.note}”</div>}
        </div>
        <dl className="ml-auto w-64 space-y-1 text-sm">
          <Line k="Gold value" v={taka(inv.goldValue)} />
          <Line k="Making" v={taka(inv.makingTotal)} />
          {inv.stoneTotal > 0 && <Line k="Stone, atha & mina" v={taka(inv.stoneTotal)} />}
          {inv.discount > 0 && <Line k="Discount" v={`−${taka(inv.discount)}`} />}
          <Line k={`VAT ${inv.vatPercent}%`} v={taka(inv.vatAmount)} />
          {inv.oldGoldValue > 0 && <Line k="Old gold" v={`−${taka(inv.oldGoldValue)}`} />}
          {inv.paymentCharge > 0 && <Line k="Card charge" v={taka(inv.paymentCharge)} />}
          {Math.abs(inv.roundOff) >= 0.01 && <Line k="Round off" v={`${inv.roundOff > 0 ? "+" : "−"}${taka(Math.abs(inv.roundOff))}`} />}
          <div className="flex justify-between border-t border-ink-900 pt-2 font-display text-lg font-semibold"><dt>Total</dt><dd className="tabular-nums">{taka(inv.total)}</dd></div>
          <Line k="Paid" v={taka(inv.paid)} />
          {inv.advanceApplied > 0 && <Line k="  incl. booking advance" v={taka(inv.advanceApplied)} />}
          <div className={`flex justify-between font-semibold ${inv.due > 0 ? "text-coral-600" : "text-mint-600"}`}><dt>Due</dt><dd className="tabular-nums">{taka(inv.due)}</dd></div>
        </dl>
      </div>

      <footer className="mt-6 flex items-end justify-between gap-4 border-t border-dashed border-ink-200 pt-4">
        <p className="max-w-xs text-[11px] text-ink-400">
          {copy === "customer"
            ? shop.receiptNote || "Please keep this copy. Exchange and buy-back are based on the weight and karat above."
            : "Office record. Signature of customer:"}
        </p>
        <Barcode value={inv.number} height={36} />
      </footer>
    </article>
  );
};

const Line = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between text-ink-600"><dt>{k}</dt><dd className="tabular-nums">{v}</dd></div>
);
