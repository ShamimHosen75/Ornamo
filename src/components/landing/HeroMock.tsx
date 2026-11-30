"use client";

import { useEffect, useState } from "react";
import { ScanBarcode } from "lucide-react";

const ITEMS = [
  { tag: "ORN100231", name: "22K Kangan pair", w: 23.412, rate: 12150, making: 650 },
  { tag: "ORN100187", name: "21K Jhumka", w: 7.845, rate: 11600, making: 550 },
  { tag: "ORN100266", name: "18K Stacking ring", w: 3.106, rate: 9950, making: 800 },
];
const fmt = (n: number) => "৳" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

/** A looping, self-playing miniature of the counter screen. */
export const HeroMock = () => {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setStep(ITEMS.length);
    const t = setInterval(() => setStep((s) => (s >= ITEMS.length + 2 ? 0 : s + 1)), 1500);
    return () => clearInterval(t);
  }, []);
  const lines = ITEMS.slice(0, Math.min(step, ITEMS.length));
  const sub = lines.reduce((s, l) => s + l.w * l.rate + l.w * l.making, 0);
  const vat = sub * 0.05;
  const scanning = step < ITEMS.length ? ITEMS[step] : null;

  return (
    <div className="relative rounded-[28px] border border-white/10 bg-white/95 p-5 text-ink-900 shadow-lift backdrop-blur">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-coral-500/70" /><span className="h-2.5 w-2.5 rounded-full bg-saffron-300" /><span className="h-2.5 w-2.5 rounded-full bg-mint-500/70" /></div>
        <span className="text-[11px] font-semibold uppercase tracking-widest text-ink-300">Counter 1</span>
      </div>
      <div className="flex items-center gap-2 rounded-xl border border-ink-100 bg-ivory px-3 py-2.5">
        <ScanBarcode className="h-4 w-4 text-ink-400" />
        <span className="font-mono text-sm text-ink-500">{scanning ? scanning.tag : "Ready"}</span>
        {scanning && <span className="ml-auto h-4 w-0.5 animate-pulse bg-ink-900" />}
      </div>
      <ul className="mt-3 min-h-[156px] space-y-2">
        {lines.map((l) => (
          <li key={l.tag} className="flex animate-[fadeIn_.5s_ease] items-center justify-between rounded-xl bg-ink-50/70 px-3 py-2.5">
            <div>
              <div className="text-sm font-semibold">{l.name}</div>
              <div className="font-mono text-[11px] text-ink-400">{l.w.toFixed(3)}g × {l.rate.toLocaleString("en-IN")} + making</div>
            </div>
            <div className="text-sm font-semibold tabular-nums">{fmt(l.w * (l.rate + l.making))}</div>
          </li>
        ))}
      </ul>
      <div className="mt-3 space-y-1 border-t border-dashed border-ink-200 pt-3 text-xs text-ink-500">
        <div className="flex justify-between"><span>VAT 5%</span><span className="tabular-nums">{fmt(vat)}</span></div>
        {step > ITEMS.length && <div className="flex justify-between text-mint-600"><span>Old gold 6.2g, 21K</span><span className="tabular-nums">−{fmt(6.2 * 10900)}</span></div>}
      </div>
      <div className="mt-3 flex items-end justify-between rounded-2xl bg-ink-950 px-4 py-3 text-white">
        <span className="text-[10px] uppercase tracking-widest text-ink-300">Payable</span>
        <span className="font-display text-2xl font-semibold tabular-nums">{fmt(sub + vat - (step > ITEMS.length ? 6.2 * 10900 : 0))}</span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] font-semibold">
        {["Cash", "bKash", "Card"].map((m, i) => (
          <span key={m} className={`rounded-lg border py-1.5 transition-colors duration-500 ${step > ITEMS.length && i < 2 ? "border-saffron-300 bg-saffron-50 text-ink-900" : "border-ink-100 text-ink-400"}`}>{m}</span>
        ))}
      </div>
    </div>
  );
};
