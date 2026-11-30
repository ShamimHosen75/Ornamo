"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Coins, Plus, Recycle, ScanBarcode, Search, Trash2, UserRound, X } from "lucide-react";
import { computeSale, priceOldGold, type MakingType } from "@/lib/pricing";
import { karatLabel, taka, voriLabel } from "@/lib/format";
import { findCustomers, findItems, submitSale, type PosItem } from "./actions";

type Karat = "K24" | "K22" | "K21" | "K18" | "TRADITIONAL" | "SILVER";
const KARATS: Karat[] = ["K22", "K21", "K18", "K24", "TRADITIONAL", "SILVER"];

type Line = {
  key: string;
  itemId?: string;
  barcode?: string;
  description: string;
  karat: Karat;
  weight: number;
  rate: number;
  makingType: MakingType;
  makingCharge: number;
  stoneValue: number;
};

type OldGold = { key: string; description: string; karat: Karat; weight: number; deductionPct: number; rate: number; isScrap: boolean };
type Method = { id: string; name: string; kind: string };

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
  rates,
  methods,
}: {
  vatPercent: number;
  rates: Record<string, { sell: number; buy: number }>;
  methods: Method[];
}) => {
  const router = useRouter();
  const scanRef = useRef<HTMLInputElement>(null);
  const [scan, setScan] = useState("");
  const [results, setResults] = useState<PosItem[]>([]);
  const [notice, setNotice] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [oldGold, setOldGold] = useState<OldGold[]>([]);
  const [discount, setDiscount] = useState(0);
  const [pay, setPay] = useState<Record<string, { amount: number; reference: string }>>({});
  const [customer, setCustomer] = useState<{ id?: string; name: string; phone: string }>({ name: "", phone: "" });
  const [custResults, setCustResults] = useState<{ id: string; name: string; phone: string | null }[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => scanRef.current?.focus(), []);

  const totals = useMemo(
    () =>
      computeSale({
        lines,
        oldGold,
        discount,
        vatPercent,
        payments: Object.values(pay).map((p) => p.amount),
      }),
    [lines, oldGold, discount, vatPercent, pay],
  );

  const flash = (tone: "ok" | "err", text: string) => {
    setNotice({ tone, text });
    setTimeout(() => setNotice(null), 2600);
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
        stoneValue: item.stoneValue,
      },
    ]);
    setResults([]);
    setScan("");
    flash("ok", `Added ${item.barcode} · ${item.name}`);
    scanRef.current?.focus();
  };

  const runScan = (q: string) =>
    startTransition(async () => {
      const r = await findItems(q);
      if (r.exact) return addItem(r.exact);
      setResults(r.results);
      if (r.soldMatch) flash("err", `${r.soldMatch} was already sold`);
      else if (!r.results.length) flash("err", `Nothing in stock matches "${q}"`);
    });

  const addManual = () =>
    setLines((ls) => [
      ...ls,
      { key: uid(), description: "Custom item", karat: "K22", weight: 0, rate: rates.K22?.sell ?? 0, makingType: "PER_GRAM", makingCharge: 0, stoneValue: 0 },
    ]);

  const addOldGold = (isScrap = false) =>
    setOldGold((g) => [
      ...g,
      { key: uid(), description: isScrap ? "Scrap gold" : "Customer's old gold", karat: "K21", weight: 0, deductionPct: isScrap ? 10 : 5, rate: rates.K21?.buy ?? 0, isScrap },
    ]);

  const updLine = (key: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const updGold = (key: string, patch: Partial<OldGold>) => setOldGold((gs) => gs.map((g) => (g.key === key ? { ...g, ...patch } : g)));

  const remaining = Math.max(totals.total - Object.values(pay).reduce((s, p) => s + p.amount, 0), 0);
  const setPayAmount = (id: string, amount: number) => setPay((p) => ({ ...p, [id]: { amount, reference: p[id]?.reference ?? "" } }));

  useEffect(() => {
    const q = customer.id ? "" : customer.name || customer.phone;
    if (!q || q.length < 2) return setCustResults([]);
    const t = setTimeout(async () => setCustResults(await findCustomers(q)), 250);
    return () => clearTimeout(t);
  }, [customer.name, customer.phone, customer.id]);

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const res = await submitSale({
        partyId: customer.id ?? null,
        customerName: customer.name || null,
        customerPhone: customer.phone || null,
        lines: lines.map(({ key: _k, barcode: _b, ...l }) => l),
        oldGold: oldGold.map(({ key: _k, ...g }) => g),
        discount,
        payments: Object.entries(pay)
          .filter(([, p]) => p.amount > 0)
          .map(([methodId, p]) => ({ methodId, amount: p.amount, reference: p.reference || null })),
        note: note || null,
      });
      if (res.error) setError(res.error);
      else if (res.id) router.push(`/app/sales/${res.id}?new=1`);
    });
  };

  const goldWeight = lines.filter((l) => l.karat !== "SILVER").reduce((s, l) => s + l.weight, 0);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
      <div className="min-w-0 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="page-title">New sale</h1>
            <p className="mt-1 text-sm text-ink-400">Scan a tag, or type a barcode or name and press Enter.</p>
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

        {/* Scanner */}
        <div className="card relative p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (scan.trim()) runScan(scan);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <ScanBarcode className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-300" />
              <input
                ref={scanRef}
                value={scan}
                onChange={(e) => setScan(e.target.value)}
                placeholder="Scan barcode, e.g. ORN100215"
                className="input h-12 pl-11 font-mono text-base"
                aria-label="Barcode or product name"
              />
            </div>
            <button className="btn-primary h-12 px-5" disabled={pending}><Search className="h-4 w-4" /> Find</button>
            <button type="button" onClick={addManual} className="btn-ghost h-12" title="Add an item that isn't in stock"><Plus className="h-4 w-4" /> Manual</button>
          </form>
          {notice && (
            <div className={clsx("mt-3 rounded-lg px-3 py-2 text-sm", notice.tone === "ok" ? "bg-mint-500/10 text-mint-600" : "bg-coral-500/10 text-coral-600")}>{notice.text}</div>
          )}
          {results.length > 0 && (
            <ul className="mt-3 divide-y divide-ink-50 overflow-hidden rounded-xl border border-ink-100">
              {results.map((r) => (
                <li key={r.id}>
                  <button onClick={() => addItem(r)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-saffron-50">
                    <span><span className="font-mono text-xs font-semibold">{r.barcode}</span> · {r.name}</span>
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
                    <th className="num">Stone</th>
                    <th className="num">Amount</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l, i) => {
                    const priced = totals.lines[i];
                    const fromStock = !!l.itemId;
                    return (
                      <tr key={l.key}>
                        <td className="min-w-[200px]">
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
                        </td>
                        <td className="w-28">
                          {fromStock ? <div className="num font-medium">{l.weight.toFixed(3)}</div> : <NumInput value={l.weight} onChange={(v) => updLine(l.key, { weight: v })} step="0.001" />}
                        </td>
                        <td className="w-28"><NumInput value={l.rate} onChange={(v) => updLine(l.key, { rate: v })} /></td>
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
                        <td className="w-24"><NumInput value={l.stoneValue} onChange={(v) => updLine(l.key, { stoneValue: v })} /></td>
                        <td className="num whitespace-nowrap font-semibold">{taka(priced?.amount ?? 0)}</td>
                        <td>
                          <button onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} className="rounded-lg p-1.5 text-ink-300 hover:bg-coral-500/10 hover:text-coral-600" aria-label="Remove">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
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
      </div>

      {/* Right rail */}
      <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
        <div className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><UserRound className="h-4 w-4" /> Customer</h2>
            {customer.id && <button onClick={() => setCustomer({ name: "", phone: "" })} className="text-xs text-ink-400 hover:text-ink-800">Change</button>}
          </div>
          {customer.id ? (
            <div className="rounded-xl bg-ink-50 px-3 py-2.5">
              <div className="font-semibold">{customer.name}</div>
              <div className="text-xs text-ink-400">{customer.phone} · ledger will be updated</div>
            </div>
          ) : (
            <div className="relative space-y-2">
              <input value={customer.name} onChange={(e) => setCustomer((c) => ({ ...c, name: e.target.value }))} placeholder="Name (search or new)" className="input" />
              <input value={customer.phone} onChange={(e) => setCustomer((c) => ({ ...c, phone: e.target.value }))} placeholder="Phone" className="input" />
              {custResults.length > 0 && (
                <ul className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-ink-100 bg-white shadow-lift">
                  {custResults.map((c) => (
                    <li key={c.id}>
                      <button onClick={() => { setCustomer({ id: c.id, name: c.name, phone: c.phone ?? "" }); setCustResults([]); }} className="w-full px-3 py-2 text-left text-sm hover:bg-saffron-50">
                        {c.name} <span className="text-ink-400">· {c.phone}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-[11px] text-ink-400">Leave blank for a walk-in. Name and phone are needed to keep a due.</p>
            </div>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="space-y-2 p-4 text-sm">
            <Row label="Gold value" value={taka(totals.goldValue)} />
            <Row label="Making charge" value={taka(totals.makingTotal)} />
            {totals.stoneTotal > 0 && <Row label="Stones" value={taka(totals.stoneTotal)} />}
            <div className="flex items-center justify-between gap-3">
              <span className="text-ink-500">Discount</span>
              <NumInput value={discount} onChange={setDiscount} className="w-32" />
            </div>
            <Row label={`VAT ${vatPercent}%`} value={taka(totals.vatAmount)} />
            {totals.oldGoldValue > 0 && <Row label="Old gold" value={`−${taka(totals.oldGoldValue)}`} tone="mint" />}
          </div>
          <div className="flex items-end justify-between bg-ink-950 px-4 py-4 text-white">
            <span className="text-xs uppercase tracking-wider text-ink-300">Payable</span>
            <span className="font-display text-3xl font-semibold tabular-nums">{taka(totals.total)}</span>
          </div>
        </div>

        <div className="card p-4">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold"><Coins className="h-4 w-4" /> Payment</h2>
          <div className="space-y-2">
            {methods.map((m) => (
              <div key={m.id} className="grid grid-cols-[1fr_auto] items-center gap-2">
                <div className="flex items-center gap-2">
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
                  <button
                    type="button"
                    onClick={() => setPayAmount(m.id, Math.round(((pay[m.id]?.amount ?? 0) + remaining) * 100) / 100)}
                    className="rounded-lg border border-ink-100 px-2 text-[11px] font-semibold text-ink-500 hover:bg-saffron-50 hover:text-ink-900"
                    title="Fill the remaining amount"
                  >
                    Rest
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1.5 border-t border-ink-100 pt-3 text-sm">
            <Row label="Paid" value={taka(totals.paid)} />
            {totals.change > 0 ? (
              <Row label="Change to return" value={taka(totals.change)} tone="mint" strong />
            ) : (
              <Row label="Due" value={taka(totals.due)} tone={totals.due > 0 ? "coral" : undefined} strong />
            )}
          </div>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for the invoice (optional)" rows={2} className="input mt-3 text-xs" />
          {error && <p className="mt-3 rounded-lg bg-coral-500/10 px-3 py-2 text-sm text-coral-600">{error}</p>}
          <button onClick={submit} disabled={pending || lines.length === 0} className="btn-gold mt-3 w-full py-3 text-base">
            {pending ? "Saving…" : totals.due > 0 ? "Complete sale with due" : "Complete sale"}
          </button>
        </div>
      </aside>
    </div>
  );
};

const Row = ({ label, value, tone, strong }: { label: string; value: string; tone?: "mint" | "coral"; strong?: boolean }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-ink-500">{label}</span>
    <span className={clsx("tabular-nums", strong && "text-base font-semibold", tone === "mint" && "text-mint-600", tone === "coral" && "text-coral-600")}>{value}</span>
  </div>
);
