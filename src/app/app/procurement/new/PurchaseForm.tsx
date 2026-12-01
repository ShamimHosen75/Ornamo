"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { taka } from "@/lib/format";
import { createPurchase } from "../actions";

type Opt = { id: string; name: string };
type Row = { key: number; name: string; categoryId: string; karat: string; grossWeight: string; stoneWeight: string; makingType: string; makingCharge: string; costPrice: string };

const KARATS = [["K22", "22K"], ["K21", "21K"], ["K18", "18K"], ["K24", "24K"], ["TRADITIONAL", "Traditional"], ["SILVER", "Silver"]];
const blank = (key: number): Row => ({ key, name: "", categoryId: "", karat: "K22", grossWeight: "", stoneWeight: "0", makingType: "PER_GRAM", makingCharge: "600", costPrice: "" });

export const PurchaseForm = ({ suppliers, categories, methods, buyRates }: { suppliers: Opt[]; categories: Opt[]; methods: Opt[]; buyRates: Record<string, number> }) => {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([blank(1)]);
  const [supplierId, setSupplierId] = useState("");
  const [source, setSource] = useState<"SUPPLIER" | "OWN_GOLD" | "CUSTOMER">("SUPPLIER");
  const [paid, setPaid] = useState("");
  const [methodId, setMethodId] = useState(methods[0]?.id ?? "");
  const [location, setLocation] = useState("VAULT");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const upd = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const total = rows.reduce((s, r) => s + (Number(r.costPrice) || 0), 0);
  const weight = rows.reduce((s, r) => s + (Number(r.grossWeight) || 0) - (Number(r.stoneWeight) || 0), 0);

  const suggestCost = (r: Row) => {
    const net = (Number(r.grossWeight) || 0) - (Number(r.stoneWeight) || 0);
    return net > 0 ? String(Math.round(net * (buyRates[r.karat] ?? 0))) : "";
  };

  return (
    <div className="space-y-6">
      <div className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label">Source</label>
          <select value={source} onChange={(e) => setSource(e.target.value as typeof source)} className="input">
            <option value="SUPPLIER">Supplier / karigar</option>
            <option value="OWN_GOLD">Own gold remade</option>
            <option value="CUSTOMER">Bought from a customer</option>
          </select>
        </div>
        <div>
          <label className="label">{source === "SUPPLIER" ? "Supplier / karigar" : "Made by (optional)"}</label>
          <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="input">
            <option value="">{source === "SUPPLIER" ? "Choose…" : "—"}</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Receive into</label>
          <select value={location} onChange={(e) => setLocation(e.target.value)} className="input">
            <option value="VAULT">Vault</option>
            <option value="SHOWCASE">Showcase</option>
          </select>
        </div>
        <div className="sm:col-span-2 lg:col-span-1">
          <label className="label">Note</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} className="input" placeholder="Challan no., remarks" />
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr><th>Product</th><th>Category</th><th>Karat</th><th className="num">Gross (g)</th><th className="num">Stone (g)</th><th>Making</th><th className="num">Cost (৳)</th><th /></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td className="min-w-[180px]"><input value={r.name} onChange={(e) => upd(r.key, { name: e.target.value })} className="input px-2 py-1.5" placeholder="22K Kangan pair" /></td>
                <td><select value={r.categoryId} onChange={(e) => upd(r.key, { categoryId: e.target.value })} className="input px-2 py-1.5"><option value="">—</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></td>
                <td><select value={r.karat} onChange={(e) => upd(r.key, { karat: e.target.value })} className="input w-24 px-2 py-1.5">{KARATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></td>
                <td className="w-28"><input type="number" step="0.001" value={r.grossWeight} onChange={(e) => upd(r.key, { grossWeight: e.target.value })} className="input px-2 py-1.5 text-right" /></td>
                <td className="w-24"><input type="number" step="0.001" value={r.stoneWeight} onChange={(e) => upd(r.key, { stoneWeight: e.target.value })} className="input px-2 py-1.5 text-right" /></td>
                <td className="w-40">
                  <div className="flex gap-1">
                    <input type="number" value={r.makingCharge} onChange={(e) => upd(r.key, { makingCharge: e.target.value })} className="input w-20 px-2 py-1.5 text-right" />
                    <select value={r.makingType} onChange={(e) => upd(r.key, { makingType: e.target.value })} className="input w-16 px-1 py-1.5 text-xs"><option value="PER_GRAM">/g</option><option value="PERCENT">%</option><option value="FLAT">flat</option></select>
                  </div>
                </td>
                <td className="w-32"><input type="number" value={r.costPrice} placeholder={suggestCost(r)} onFocus={() => !r.costPrice && upd(r.key, { costPrice: suggestCost(r) })} onChange={(e) => upd(r.key, { costPrice: e.target.value })} className="input px-2 py-1.5 text-right" /></td>
                <td><button onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} className="rounded-lg p-1.5 text-ink-300 hover:text-coral-600" aria-label="Remove row"><Trash2 className="h-4 w-4" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between p-3">
          <button onClick={() => setRows((rs) => [...rs, blank(Date.now())])} className="btn-ghost btn-sm"><Plus className="h-3.5 w-3.5" /> Add row</button>
          <span className="text-sm text-ink-500">{rows.length} pieces · {weight.toFixed(3)} g net</span>
        </div>
      </div>

      <div className="card flex flex-wrap items-end justify-between gap-4 p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label">Paid now (৳)</label>
            <input type="number" value={paid} onChange={(e) => setPaid(e.target.value)} className="input w-40" placeholder="0" />
          </div>
          <div>
            <label className="label">Paid by</label>
            <select value={methodId} onChange={(e) => setMethodId(e.target.value)} className="input">{methods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
          </div>
          {source === "SUPPLIER" && <div className="pb-2 text-sm text-ink-500">Still owed to supplier: <span className="font-semibold text-coral-600">{taka(Math.max(total - (Number(paid) || 0), 0))}</span></div>}
        </div>
        <div className="text-right">
          <div className="label">Purchase total</div>
          <div className="font-display text-2xl font-semibold tabular-nums">{taka(total)}</div>
        </div>
        {error && <p className="w-full rounded-lg bg-coral-500/10 px-3 py-2 text-sm text-coral-600">{error}</p>}
        <button
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const res = await createPurchase({
                supplierId: supplierId || null, source, note, paid: Number(paid) || 0, methodId, location,
                items: rows.map(({ key: _k, ...r }) => ({ ...r, costPrice: r.costPrice || suggestCost({ ...r, key: 0 }) || 0 })),
              });
              if (res.error) setError(res.error);
              else router.push(`/app/procurement?created=${res.id}`);
            })
          }
          className="btn-primary w-full sm:w-auto"
        >
          {pending ? "Saving…" : "Receive stock"}
        </button>
        <p className="w-full text-right text-xs text-ink-400">New pieces get running serials and wait for approval in Products before they can be sold.</p>
      </div>
    </div>
  );
};
