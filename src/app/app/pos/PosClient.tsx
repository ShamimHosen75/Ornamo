"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  Bookmark, CalendarDays, Check, ChevronDown, Coins, FileClock, Keyboard, Plus, Recycle, ScanBarcode, Search, Trash2, UserPlus, UserRound, X,
} from "lucide-react";
import { cardChargeOf, computeSale, grossForCard, priceOldGold, round2, type MakingType } from "@/lib/pricing";
import { karatLabel, taka, voriLabel } from "@/lib/format";
import { cancelDraftAction, findCustomers, findItems, quickAddCustomer, submitDraft, submitSale, type PosItem } from "./actions";

type Karat = "K24" | "K22" | "K21" | "K18" | "TRADITIONAL" | "SILVER";
const KARATS: Karat[] = ["K22", "K21", "K18", "K24", "TRADITIONAL", "SILVER"];

export type CartLine = {
  itemId?: string | null;
  barcode?: string;
  description: string;
  karat: Karat;
  weight: number;
  rate: number;
  makingType: MakingType;
  makingCharge: number;
  stoneWeight: number;
  stoneValue: number;
  athaWeight: number;
  athaValue: number;
  minaWeight: number;
  minaValue: number;
  discount: number;
  vatApplies: boolean;
};
type Line = CartLine & { key: string; open?: boolean };
type OldGold = { key: string; description: string; karat: Karat; weight: number; deductionPct: number; rate: number; isScrap: boolean };
type Method = { id: string; name: string; kind: string };
type Customer = { id?: string; name: string; phone: string };

export type InitialCart = {
  draft: { id: string; number: string; kind: "DRAFT" | "BOOKING"; advance: number; deliveryDate: string | null };
  customer: Customer;
  cart: { lines: CartLine[]; oldGold: Omit<OldGold, "key">[]; discount: number; note: string | null };
  dropped: number;
};

const uid = () => Math.random().toString(36).slice(2);
const n = (v: string) => (v === "" ? 0 : Number(v));

const NumInput = ({ value, onChange, className, step = "any", ...rest }: { value: number; onChange: (v: number) => void; className?: string; step?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) => {
  const [text, setText] = useState(value ? String(value) : "");
  useEffect(() => {
    if (n(text) !== value) setText(value ? String(value) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input
      {...rest}
      inputMode="decimal"
      type="number"
      step={step}
      min={0}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onChange(n(e.target.value));
      }}
      className={clsx("input px-2 py-1.5 text-right tabular-nums", className)}
    />
  );
};

export const PosClient = ({
  vatPercent,
  cardChargePct,
  roundTotals,
  defaultMaking,
  canBackdate,
  today,
  rates,
  methods,
  initial,
}: {
  vatPercent: number;
  cardChargePct: number;
  roundTotals: boolean;
  defaultMaking: number;
  canBackdate: boolean;
  today: string;
  rates: Record<string, { sell: number; buy: number }>;
  methods: Method[];
  initial?: InitialCart;
}) => {
  const router = useRouter();
  const scanRef = useRef<HTMLInputElement>(null);
  const draft = initial?.draft;
  const [scan, setScan] = useState("");
  const [results, setResults] = useState<PosItem[]>([]);
  const [notice, setNotice] = useState<{ tone: "ok" | "err"; text: string } | null>(
    initial?.dropped ? { tone: "err", text: `${initial.dropped} item(s) on this ${draft?.kind.toLowerCase()} were sold since, and were removed.` } : null,
  );
  const [lines, setLines] = useState<Line[]>(() => initial?.cart.lines.map((l) => ({ ...l, key: uid() })) ?? []);
  const [oldGold, setOldGold] = useState<OldGold[]>(() => initial?.cart.oldGold.map((g) => ({ ...g, key: uid() })) ?? []);
  const [discount, setDiscount] = useState(initial?.cart.discount ?? 0);
  const [pay, setPay] = useState<Record<string, { amount: number; reference: string }>>({});
  const [customer, setCustomer] = useState<Customer>(initial?.customer ?? { name: "", phone: "" });
  const [custQuery, setCustQuery] = useState("");
  const [custResults, setCustResults] = useState<{ id: string; name: string; phone: string | null }[]>([]);
  const [quickAdd, setQuickAdd] = useState(false);
  const [saleDate, setSaleDate] = useState(today);
  const [note, setNote] = useState(initial?.cart.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [bookingDialog, setBookingDialog] = useState(false);
  const [deliveryDate, setDeliveryDate] = useState(draft?.deliveryDate ?? "");
  const [pending, startTransition] = useTransition();

  useEffect(() => scanRef.current?.focus(), []);

  const methodKind = useCallback((id: string) => methods.find((m) => m.id === id)?.kind, [methods]);
  const paymentCharge = Object.entries(pay).reduce((s, [id, p]) => s + (methodKind(id) === "CARD" ? cardChargeOf(p.amount, cardChargePct) : 0), 0);

  const totals = useMemo(
    () =>
      computeSale({
        lines,
        oldGold,
        discount,
        vatPercent,
        payments: Object.values(pay).map((p) => p.amount),
        paymentCharge,
        advance: draft?.kind === "BOOKING" ? draft.advance : 0,
        roundTotals,
      }),
    [lines, oldGold, discount, vatPercent, pay, paymentCharge, draft, roundTotals],
  );

  const flash = (tone: "ok" | "err", text: string) => {
    setNotice({ tone, text });
    setTimeout(() => setNotice(null), 3000);
  };

  const addItem = (item: PosItem) => {
    if (lines.some((l) => l.itemId === item.id)) return flash("err", `${item.barcode} is already in the cart`);
    const k = item.karat as Karat;
    setLines((ls) => [
      ...ls,
      {
        key: uid(),
        itemId: item.id,
        barcode: item.barcode,
        description: item.name,
        karat: k,
        weight: item.netWeight,
        rate: rates[k]?.sell ?? 0,
        makingType: item.makingType,
        makingCharge: item.makingCharge,
        stoneWeight: item.stoneWeight,
        stoneValue: item.stoneValue,
        athaWeight: item.athaWeight,
        athaValue: item.athaValue,
        minaWeight: item.minaWeight,
        minaValue: item.minaValue,
        discount: 0,
        vatApplies: true,
        open: item.stoneValue + item.athaValue + item.minaValue > 0,
      },
    ]);
    setResults([]);
    setScan("");
    flash("ok", `Added ${item.barcode} · ${item.name}`);
    scanRef.current?.focus();
  };

  const runScan = (q: string) =>
    startTransition(async () => {
      const r = await findItems(q, draft?.id);
      if (r.exact) return addItem(r.exact);
      setResults(r.results);
      if (r.problem) flash("err", r.problem);
      else if (!r.results.length) flash("err", `Nothing in stock matches "${q}"`);
    });

  const addManual = () =>
    setLines((ls) => [
      ...ls,
      {
        key: uid(), description: "Custom item", karat: "K22", weight: 0, rate: rates.K22?.sell ?? 0, makingType: "PER_GRAM", makingCharge: defaultMaking,
        stoneWeight: 0, stoneValue: 0, athaWeight: 0, athaValue: 0, minaWeight: 0, minaValue: 0, discount: 0, vatApplies: true, open: false,
      },
    ]);

  const addOldGold = (isScrap = false) =>
    setOldGold((g) => [
      ...g,
      { key: uid(), description: isScrap ? "Scrap gold" : "Customer's old gold", karat: "K21", weight: 0, deductionPct: isScrap ? 10 : 5, rate: rates.K21?.buy ?? 0, isScrap },
    ]);

  const updLine = (key: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const updGold = (key: string, patch: Partial<OldGold>) => setOldGold((gs) => gs.map((g) => (g.key === key ? { ...g, ...patch } : g)));

  const remaining = Math.max(round2(totals.total - totals.paid), 0);
  const setPayAmount = (id: string, amount: number) => setPay((p) => ({ ...p, [id]: { amount, reference: p[id]?.reference ?? "" } }));
  /** Balance left if method `id` were paid `amount` (surcharge and rounding re-applied). */
  const balanceWith = (id: string, amount: number) => {
    const next = { ...pay, [id]: { amount, reference: "" } };
    const charge = Object.entries(next).reduce((s, [mid, p]) => s + (methodKind(mid) === "CARD" ? cardChargeOf(p.amount, cardChargePct) : 0), 0);
    const t = computeSale({
      lines, oldGold, discount, vatPercent, payments: Object.values(next).map((p) => p.amount), paymentCharge: charge,
      advance: draft?.kind === "BOOKING" ? draft.advance : 0, roundTotals,
    });
    return round2(t.total - t.paid);
  };
  const fillRest = (id: string) => {
    const current = pay[id]?.amount ?? 0;
    if (methodKind(id) !== "CARD" || !cardChargePct) return setPayAmount(id, round2(current + remaining));
    // Gross the card up so the surcharge is covered, then nudge to the amount that closes the
    // bill exactly once the surcharge and any rounding are re-applied.
    const guess = round2(current + grossForCard(remaining, cardChargePct));
    const candidates = [guess, ...[-2, -1, 0, 1, 2].map((d) => Math.round(guess) + d), ...[-3, -2, -1, 1, 2, 3].map((d) => round2(guess + d / 100))];
    const exact = candidates.find((c) => c >= 0 && Math.abs(balanceWith(id, c)) < 0.005);
    setPayAmount(id, exact ?? guess);
  };

  useEffect(() => {
    if (custQuery.length < 2) return setCustResults([]);
    const t = setTimeout(async () => setCustResults(await findCustomers(custQuery)), 220);
    return () => clearTimeout(t);
  }, [custQuery]);

  const cart = () => ({
    partyId: customer.id ?? null,
    customerName: customer.name || null,
    customerPhone: customer.phone || null,
    lines: lines.map(({ key: _k, barcode: _b, open: _o, ...l }) => l),
    oldGold: oldGold.map(({ key: _k, ...g }) => g),
    discount,
    payments: Object.entries(pay)
      .filter(([, p]) => p.amount > 0)
      .map(([methodId, p]) => ({ methodId, amount: p.amount, reference: p.reference || null })),
    note: note || null,
    saleDate: canBackdate && saleDate !== today ? saleDate : null,
    draftId: draft?.id ?? null,
  });

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const res = await submitSale(cart());
      if (res.error) setError(res.error);
      else if (res.id) router.push(`/app/sales/${res.id}?new=1`);
    });
  };

  const save = (kind: "DRAFT" | "BOOKING") => {
    setError(null);
    startTransition(async () => {
      const res = await submitDraft(cart(), kind, kind === "BOOKING" ? deliveryDate || null : null);
      if (res.error) return setError(res.error);
      setBookingDialog(false);
      router.push(`/app/sales/${kind === "BOOKING" ? "bookings" : "drafts"}?saved=${res.number}`);
    });
  };

  // Keyboard: F2 scan, F4 customer, F8 draft, F9 complete.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === "F2") { e.preventDefault(); scanRef.current?.focus(); }
      if (e.key === "F4") { e.preventDefault(); document.getElementById("cust-search")?.focus(); }
      if (e.key === "F8" && lines.length) { e.preventDefault(); save("DRAFT"); }
      if (e.key === "F9" && lines.length) { e.preventDefault(); submit(); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  const goldWeight = lines.filter((l) => l.karat !== "SILVER").reduce((s, l) => s + l.weight, 0);
  const advance = draft?.kind === "BOOKING" ? draft.advance : 0;

  return (
    <div className="pb-40">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">{draft ? `${draft.kind === "BOOKING" ? "Booking" : "Draft"} ${draft.number}` : "New sale"}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-400"><Keyboard className="h-3.5 w-3.5" /> F2 scan · F4 customer · F8 save draft · F9 complete</p>
        </div>
        <div className="flex gap-2">
          {(["K22", "K21", "K18"] as const).map((k) => (
            <div key={k} className="rounded-xl border border-ink-100 bg-white px-3 py-1.5 text-right shadow-card">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">{karatLabel[k]}</div>
              <div className="text-sm font-semibold tabular-nums">৳{(rates[k]?.sell ?? 0).toLocaleString("en-IN")}</div>
            </div>
          ))}
        </div>
      </div>

      {draft?.kind === "BOOKING" && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-saffron-200 bg-saffron-50 px-4 py-3 text-sm">
          <span>Completing booking <b>{draft.number}</b>. Advance of <b>{taka(advance)}</b> is counted as paid{draft.deliveryDate && <> · delivery {draft.deliveryDate}</>}.</span>
          <button onClick={() => startTransition(async () => { await cancelDraftAction(draft.id); router.push("/app/sales/bookings"); })} className="btn-ghost btn-sm">Cancel booking</button>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          {/* Customer + date */}
          <div className="card grid gap-4 p-4 md:grid-cols-[1fr_auto]">
            <div className="relative">
              <label className="label">Customer</label>
              {customer.name ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-ink-100 bg-ink-50/60 px-3 py-2">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-ink-900 text-sm font-semibold text-saffron-300">{customer.name[0]}</span>
                    <div>
                      <div className="text-sm font-semibold">{customer.name}</div>
                      <div className="text-xs text-ink-400">{customer.phone}{customer.id ? " · ledger will update" : " · new customer"}</div>
                    </div>
                  </div>
                  {!draft && <button onClick={() => setCustomer({ name: "", phone: "" })} className="rounded-lg p-1.5 text-ink-400 hover:bg-white hover:text-ink-900" aria-label="Change customer"><X className="h-4 w-4" /></button>}
                </div>
              ) : (
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                    <input id="cust-search" value={custQuery} onChange={(e) => setCustQuery(e.target.value)} placeholder="Search by name or phone, or leave blank for walk-in" className="input pl-9" />
                    {custResults.length > 0 && (
                      <ul className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-ink-100 bg-white shadow-lift">
                        {custResults.map((c) => (
                          <li key={c.id}>
                            <button onClick={() => { setCustomer({ id: c.id, name: c.name, phone: c.phone ?? "" }); setCustResults([]); setCustQuery(""); }} className="w-full px-3 py-2 text-left text-sm hover:bg-saffron-50">
                              {c.name} <span className="text-ink-400">· {c.phone}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <button onClick={() => setQuickAdd(true)} className="btn-ghost" title="Add a new customer"><UserPlus className="h-4 w-4" /> New</button>
                </div>
              )}
            </div>
            <div>
              <label className="label">Sale date</label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                <input type="date" value={saleDate} max={today} disabled={!canBackdate} onChange={(e) => setSaleDate(e.target.value)} className="input pl-9 disabled:bg-ink-50" />
              </div>
            </div>
          </div>

          {/* Scanner */}
          <div className="card relative p-4">
            <form onSubmit={(e) => { e.preventDefault(); if (scan.trim()) runScan(scan); }} className="flex gap-2">
              <div className="relative flex-1">
                <ScanBarcode className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-300" />
                <input ref={scanRef} value={scan} onChange={(e) => setScan(e.target.value)} placeholder="Scan barcode, type serial no. or product name" className="input h-12 pl-11 font-mono text-base" aria-label="Barcode or product name" />
              </div>
              <button className="btn-primary h-12 px-5" disabled={pending}><Search className="h-4 w-4" /> Find</button>
              <button type="button" onClick={addManual} className="btn-ghost h-12" title="Add an item that isn't in stock"><Plus className="h-4 w-4" /> Manual</button>
            </form>
            {notice && <div className={clsx("mt-3 rounded-lg px-3 py-2 text-sm", notice.tone === "ok" ? "bg-mint-500/10 text-mint-600" : "bg-coral-500/10 text-coral-600")}>{notice.text}</div>}
            {results.length > 0 && (
              <ul className="mt-3 divide-y divide-ink-50 overflow-hidden rounded-xl border border-ink-100">
                {results.map((r) => (
                  <li key={r.id}>
                    <button onClick={() => addItem(r)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-saffron-50">
                      <span><span className="font-mono text-xs font-semibold">{r.barcode}</span> <span className="text-ink-300">#{r.serial}</span> · {r.name}</span>
                      <span className="text-ink-400">{karatLabel[r.karat as Karat]} · {r.netWeight.toFixed(3)}g · {r.location.toLowerCase()}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Cart */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-ink-100 px-5 py-3.5">
              <h2 className="text-sm font-semibold">Items <span className="text-ink-400">({lines.length})</span></h2>
              {lines.length > 0 && <span className="text-xs text-ink-400">{goldWeight.toFixed(3)} g · {voriLabel(goldWeight)}</span>}
            </div>
            {lines.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-12 text-center text-sm text-ink-400">
                <ScanBarcode className="h-8 w-8 text-ink-200" />
                The cart is empty. Scan the first tag to begin.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th className="num">Weight (g)</th>
                      <th className="num">Rate/g</th>
                      <th>Making</th>
                      <th className="num">Disc.</th>
                      <th className="text-center">VAT</th>
                      <th className="num">Amount</th>
                      <th />
                    </tr>
                  </thead>
                  {lines.map((l, i) => {
                    const priced = totals.lines[i];
                    const fromStock = !!l.itemId;
                    const extras = l.stoneValue + l.athaValue + l.minaValue;
                    return (
                      <tbody key={l.key} className="border-b border-ink-100">
                        <tr className="hover:bg-transparent">
                          <td className="min-w-[220px]">
                            {fromStock ? (
                              <>
                                <div className="font-medium">{l.description}</div>
                                <div className="text-xs text-ink-400"><span className="font-mono">{l.barcode}</span> · {karatLabel[l.karat]}</div>
                              </>
                            ) : (
                              <div className="flex gap-1.5">
                                <input value={l.description} onChange={(e) => updLine(l.key, { description: e.target.value })} className="input px-2 py-1.5" />
                                <select value={l.karat} onChange={(e) => updLine(l.key, { karat: e.target.value as Karat, rate: rates[e.target.value]?.sell ?? l.rate })} className="input w-24 px-2 py-1.5">
                                  {KARATS.map((k) => <option key={k} value={k}>{karatLabel[k]}</option>)}
                                </select>
                              </div>
                            )}
                            <button onClick={() => updLine(l.key, { open: !l.open })} className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-ink-500 hover:text-ink-900">
                              <ChevronDown className={clsx("h-3 w-3 transition-transform", l.open && "rotate-180")} />
                              Stone · atha · mina {extras > 0 && <span className="text-saffron-700">{taka(extras)}</span>}
                            </button>
                          </td>
                          <td className="w-28">{fromStock ? <div className="num font-medium">{l.weight.toFixed(3)}</div> : <NumInput value={l.weight} onChange={(v) => updLine(l.key, { weight: v })} step="0.001" />}</td>
                          <td className="w-28"><NumInput value={l.rate} onChange={(v) => updLine(l.key, { rate: v })} className="min-w-[6.5rem]" /></td>
                          <td className="w-44">
                            <div className="flex gap-1">
                              <NumInput value={l.makingCharge} onChange={(v) => updLine(l.key, { makingCharge: v })} className="w-20" />
                              <select value={l.makingType} onChange={(e) => updLine(l.key, { makingType: e.target.value as MakingType })} className="input w-20 px-1.5 py-1.5 text-xs">
                                <option value="PER_GRAM">/g</option>
                                <option value="PERCENT">%</option>
                                <option value="FLAT">flat</option>
                              </select>
                            </div>
                            <div className="mt-0.5 text-right text-[11px] text-ink-400">{taka(priced?.makingValue ?? 0)}</div>
                          </td>
                          <td className="w-24"><NumInput value={l.discount} onChange={(v) => updLine(l.key, { discount: v })} /></td>
                          <td className="text-center"><input type="checkbox" checked={l.vatApplies} onChange={(e) => updLine(l.key, { vatApplies: e.target.checked })} className="h-4 w-4 accent-ink-900" aria-label="Charge VAT on this item" /></td>
                          <td className="num whitespace-nowrap font-semibold">{taka(priced?.amount ?? 0)}</td>
                          <td>
                            <button onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} className="rounded-lg p-1.5 text-ink-300 hover:bg-coral-500/10 hover:text-coral-600" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
                          </td>
                        </tr>
                        {l.open && (
                          <tr className="hover:bg-transparent">
                            <td colSpan={8} className="bg-ink-50/40 pt-0">
                              <div className="grid gap-3 py-2 sm:grid-cols-3">
                                {([["Stone", "stoneWeight", "stoneValue"], ["Atha (lac)", "athaWeight", "athaValue"], ["Mina (enamel)", "minaWeight", "minaValue"]] as const).map(([label, wk, vk]) => (
                                  <div key={label} className="rounded-xl border border-ink-100 bg-white p-2.5">
                                    <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{label}</div>
                                    <div className="flex gap-1.5">
                                      <div className="relative flex-1"><NumInput value={l[wk]} onChange={(v) => updLine(l.key, { [wk]: v })} step="0.001" className="pr-6" /><span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-ink-300">g</span></div>
                                      <div className="relative flex-1"><NumInput value={l[vk]} onChange={(v) => updLine(l.key, { [vk]: v })} className="pl-5" /><span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-ink-300">৳</span></div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    );
                  })}
                </table>
              </div>
            )}
          </div>

          {/* Old gold */}
          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 px-5 py-3.5">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><Recycle className="h-4 w-4 text-saffron-600" /> Old gold exchange</h2>
              <div className="flex gap-2">
                <button onClick={() => addOldGold(false)} className="btn-ghost btn-sm"><Plus className="h-3.5 w-3.5" /> Own gold</button>
                <button onClick={() => addOldGold(true)} className="btn-ghost btn-sm"><Plus className="h-3.5 w-3.5" /> Scrap</button>
              </div>
            </div>
            {oldGold.length === 0 ? (
              <p className="px-5 py-4 text-sm text-ink-400">Customer trading in old ornaments? Add them here and their value comes off the bill.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="table">
                  <thead><tr><th>Description</th><th>Karat</th><th className="num">Weight (g)</th><th className="num">Less %</th><th className="num">Buy rate</th><th className="num">Value</th><th /></tr></thead>
                  <tbody>
                    {oldGold.map((g) => (
                      <tr key={g.key}>
                        <td className="min-w-[160px]"><input value={g.description} onChange={(e) => updGold(g.key, { description: e.target.value })} className="input px-2 py-1.5" /></td>
                        <td>
                          <select value={g.karat} onChange={(e) => updGold(g.key, { karat: e.target.value as Karat, rate: rates[e.target.value]?.buy ?? g.rate })} className="input w-28 px-2 py-1.5">
                            {KARATS.map((k) => <option key={k} value={k}>{karatLabel[k]}</option>)}
                          </select>
                        </td>
                        <td className="w-28"><NumInput value={g.weight} onChange={(v) => updGold(g.key, { weight: v })} step="0.001" /></td>
                        <td className="w-20"><NumInput value={g.deductionPct} onChange={(v) => updGold(g.key, { deductionPct: v })} /></td>
                        <td className="w-28"><NumInput value={g.rate} onChange={(v) => updGold(g.key, { rate: v })} /></td>
                        <td className="num whitespace-nowrap font-semibold text-mint-600">−{taka(priceOldGold(g))}</td>
                        <td><button onClick={() => setOldGold((gs) => gs.filter((x) => x.key !== g.key))} className="rounded-lg p-1.5 text-ink-300 hover:bg-coral-500/10 hover:text-coral-600" aria-label="Remove"><X className="h-4 w-4" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card p-4">
            <label className="label">Sale note</label>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Printed on the invoice, e.g. size adjustments promised" rows={2} className="input" />
          </div>
        </div>

        {/* Right rail: payments */}
        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <div className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><Coins className="h-4 w-4" /> Payment</h2>
              {cardChargePct > 0 && <span className="text-[11px] text-ink-400">Card charge {cardChargePct}%</span>}
            </div>
            <div className="space-y-2">
              {methods.map((m) => (
                <div key={m.id} className="grid grid-cols-[1fr_auto] items-center gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="w-24 shrink-0 text-sm">{m.name}</span>
                    {m.kind !== "CASH" && (pay[m.id]?.amount ?? 0) > 0 && (
                      <input
                        value={pay[m.id]?.reference ?? ""}
                        onChange={(e) => setPay((p) => ({ ...p, [m.id]: { amount: p[m.id]?.amount ?? 0, reference: e.target.value } }))}
                        placeholder={m.kind === "CARD" ? "Last 4" : "TrxID"}
                        className="input min-w-0 px-2 py-1 text-xs"
                      />
                    )}
                  </div>
                  <div className="flex gap-1">
                    <NumInput value={pay[m.id]?.amount ?? 0} onChange={(v) => setPayAmount(m.id, v)} className="w-28" />
                    <button type="button" onClick={() => fillRest(m.id)} className="rounded-lg border border-ink-100 px-2 text-[11px] font-semibold text-ink-500 hover:bg-saffron-50 hover:text-ink-900" title="Fill the remaining amount">Rest</button>
                  </div>
                </div>
              ))}
            </div>
            {advance > 0 && <div className="mt-3 flex justify-between rounded-lg bg-saffron-50 px-3 py-2 text-sm"><span>Booking advance</span><span className="tabular-nums">{taka(advance)}</span></div>}
          </div>

          <div className="card overflow-hidden">
            <div className="space-y-2 p-4 text-sm">
              <Row label="Gold value" value={taka(totals.goldValue)} />
              <Row label="Making charge" value={taka(totals.makingTotal)} />
              {totals.stoneTotal > 0 && <Row label="Stone, atha & mina" value={taka(totals.stoneTotal)} />}
              {totals.lineDiscounts > 0 && <Row label="Item discounts" value={`−${taka(totals.lineDiscounts)}`} />}
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-500">Bill discount</span>
                <NumInput value={discount} onChange={setDiscount} className="w-32" />
              </div>
              <Row label={`VAT ${vatPercent}%`} value={taka(totals.vatAmount)} />
              {totals.oldGoldValue > 0 && <Row label="Old gold" value={`−${taka(totals.oldGoldValue)}`} tone="mint" />}
              {totals.paymentCharge > 0 && <Row label="Card charge" value={taka(totals.paymentCharge)} />}
              {totals.roundOff !== 0 && <Row label="Round off" value={taka(totals.roundOff)} />}
            </div>
          </div>
        </aside>
      </div>

      {/* Sticky totals bar */}
      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-ink-100 bg-white/95 backdrop-blur lg:left-64 [.sidebar-collapsed_&]:lg:left-[76px]">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
          <Figure label="Net total" value={taka(totals.subtotal - totals.discount)} />
          <Figure label="VAT" value={taka(totals.vatAmount)} />
          <Figure label="Making" value={taka(totals.makingTotal)} />
          {totals.oldGoldValue > 0 && <Figure label="Old gold" value={`−${taka(totals.oldGoldValue)}`} />}
          <Figure label="Grand total" value={taka(totals.total)} strong />
          <Figure label="Paid" value={taka(totals.paid)} />
          {totals.change > 0 ? <Figure label="Change" value={taka(totals.change)} tone="mint" /> : <Figure label="Due" value={taka(totals.due)} tone={totals.due > 0 ? "coral" : undefined} />}
          <div className="ml-auto flex flex-wrap gap-2">
            {draft?.kind !== "BOOKING" && (
              <button onClick={() => save("DRAFT")} disabled={pending || !lines.length} className="btn-ghost"><FileClock className="h-4 w-4" /> Draft</button>
            )}
            <button onClick={() => (draft?.kind === "BOOKING" ? save("BOOKING") : setBookingDialog(true))} disabled={pending || !lines.length} className="btn-ghost">
              <Bookmark className="h-4 w-4" /> {draft?.kind === "BOOKING" ? "Update booking" : "Booking"}
            </button>
            <button onClick={submit} disabled={pending || !lines.length} className="btn-gold px-6">
              <Check className="h-4 w-4" /> {pending ? "Saving…" : totals.due > 0 ? "Sell with due" : "Sell now"}
            </button>
          </div>
          {error && <p className="w-full rounded-lg bg-coral-500/10 px-3 py-2 text-sm text-coral-600">{error}</p>}
        </div>
      </div>

      {quickAdd && <QuickAdd onClose={() => setQuickAdd(false)} onAdded={(c) => { setCustomer(c); setQuickAdd(false); }} initialName={custQuery} />}

      {bookingDialog && (
        <Modal title="Hold as a booking" onClose={() => setBookingDialog(false)}>
          <p className="text-sm text-ink-500">Stock items on this cart are reserved for the customer and can&apos;t be sold to anyone else. Any amount entered under Payment is taken now as the advance.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div><label className="label">Delivery date</label><input type="date" value={deliveryDate} min={today} onChange={(e) => setDeliveryDate(e.target.value)} className="input" /></div>
            <div><label className="label">Advance now</label><div className="input bg-ink-50 tabular-nums">{taka(totals.paid - advance - totals.paymentCharge)}</div></div>
          </div>
          {!customer.name && <p className="mt-3 text-sm text-coral-600">Pick or add a customer first. A booking needs a name and phone.</p>}
          {error && <p className="mt-3 rounded-lg bg-coral-500/10 px-3 py-2 text-sm text-coral-600">{error}</p>}
          <div className="mt-5 flex justify-end gap-2">
            <button onClick={() => setBookingDialog(false)} className="btn-ghost">Back</button>
            <button onClick={() => save("BOOKING")} disabled={pending || !customer.name} className="btn-primary"><Bookmark className="h-4 w-4" /> Save booking</button>
          </div>
        </Modal>
      )}
    </div>
  );
};

const Modal = ({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) => (
  <div className="fixed inset-0 z-[70] grid place-items-center bg-ink-950/40 p-4 backdrop-blur-sm" onClick={onClose}>
    <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md animate-[fadeIn_.2s_ease] rounded-2xl bg-white p-6 shadow-lift" onClick={(e) => e.stopPropagation()}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        <button onClick={onClose} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-50" aria-label="Close"><X className="h-4 w-4" /></button>
      </div>
      {children}
    </div>
  </div>
);

const QuickAdd = ({ onClose, onAdded, initialName }: { onClose: () => void; onAdded: (c: Customer) => void; initialName: string }) => {
  const isPhone = /^[\d\s+-]+$/.test(initialName);
  const [name, setName] = useState(isPhone ? "" : initialName);
  const [phone, setPhone] = useState(isPhone ? initialName : "");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Modal title="New customer" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await quickAddCustomer({ name, phone, address });
            if (r.error) setError(r.error);
            else if (r.customer) onAdded({ id: r.customer.id, name: r.customer.name, phone: r.customer.phone ?? "" });
          });
        }}
        className="space-y-3"
      >
        <div><label className="label">Name</label><input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="input" required /></div>
        <div><label className="label">Phone</label><input value={phone} onChange={(e) => setPhone(e.target.value)} className="input" placeholder="01XXXXXXXXX" required /></div>
        <div><label className="label">Address</label><input value={address} onChange={(e) => setAddress(e.target.value)} className="input" /></div>
        {error && <p className="rounded-lg bg-coral-500/10 px-3 py-2 text-sm text-coral-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Add customer"}</button>
        </div>
      </form>
    </Modal>
  );
};

const Row = ({ label, value, tone, strong }: { label: string; value: string; tone?: "mint" | "coral"; strong?: boolean }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-ink-500">{label}</span>
    <span className={clsx("tabular-nums", strong && "text-base font-semibold", tone === "mint" && "text-mint-600", tone === "coral" && "text-coral-600")}>{value}</span>
  </div>
);

const Figure = ({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: "mint" | "coral" }) => (
  <div className={clsx(strong && "rounded-xl bg-ink-950 px-3 py-1.5 text-white")}>
    <div className={clsx("text-[10px] font-semibold uppercase tracking-wider", strong ? "text-saffron-300" : "text-ink-400")}>{label}</div>
    <div className={clsx("tabular-nums", strong ? "font-display text-xl font-semibold" : "text-sm font-semibold", tone === "mint" && "text-mint-600", tone === "coral" && "text-coral-600")}>{value}</div>
  </div>
);
