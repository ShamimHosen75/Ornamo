"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { PLANS } from "@/lib/plans";

export const Pricing = () => {
  const [yearly, setYearly] = useState(false);
  return (
    <div>
      <div className="mx-auto mb-12 flex w-fit items-center gap-1 rounded-full border border-ink-200 bg-white p-1 shadow-card">
        {[false, true].map((y) => (
          <button key={String(y)} onClick={() => setYearly(y)} className={clsx("rounded-full px-5 py-2 text-sm font-semibold transition-colors", yearly === y ? "bg-ink-900 text-white" : "text-ink-500 hover:text-ink-900")}>
            {y ? "Yearly" : "Monthly"}
            {y && <span className={clsx("ml-2 rounded-full px-2 py-0.5 text-[10px]", yearly ? "bg-saffron-400 text-ink-950" : "bg-saffron-100 text-saffron-800")}>2 months free</span>}
          </button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        {PLANS.map((p) => {
          const pop = "popular" in p;
          return (
            <div key={p.id} className={clsx("relative flex flex-col rounded-3xl p-8 transition-transform duration-300 hover:-translate-y-1", pop ? "bg-ink-950 text-white shadow-lift" : "border border-ink-100 bg-white shadow-card")}>
              {pop && <span className="absolute -top-3 right-8 rounded-full bg-saffron-400 px-3 py-1 text-xs font-bold text-ink-950">Most shops pick this</span>}
              <h3 className="font-display text-2xl font-semibold">{p.name}</h3>
              <p className={clsx("mt-1 text-sm", pop ? "text-ink-300" : "text-ink-400")}>{p.tagline}</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="font-display text-5xl font-semibold tabular-nums">৳{(yearly ? p.yearly : p.monthly).toLocaleString("en-IN")}</span>
                <span className={pop ? "text-ink-300" : "text-ink-400"}>/{yearly ? "year" : "month"}</span>
              </div>
              <ul className="mt-8 flex-1 space-y-3 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-3"><Check className={clsx("mt-0.5 h-4 w-4 shrink-0", pop ? "text-saffron-300" : "text-mint-500")} />{f}</li>
                ))}
              </ul>
              <Link href="/signup" className={clsx("mt-8", pop ? "btn-gold" : "btn-primary")}>Start 14-day trial</Link>
            </div>
          );
        })}
      </div>
    </div>
  );
};
