"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ScanBarcode } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";
import { setLanguage } from "@/app/app/i18nActions";

type Rate = { label: string; sell: number };

const Clock = () => {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!now) return <span className="w-[7.5rem]" />;
  const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Dhaka", hour12: true });
  const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Dhaka" });
  return (
    <div className="text-right leading-tight">
      <div className="font-mono text-sm font-semibold tabular-nums text-ink-900">{fmt.format(now)}</div>
      <div className="text-[11px] text-ink-400">{day.format(now)}</div>
    </div>
  );
};

const LangSwitch = ({ lang }: { lang: Lang }) => (
  <div className="flex shrink-0 rounded-lg border border-ink-200 bg-white p-0.5 text-[11px] font-semibold" role="group" aria-label="Language">
    {(["EN", "BN"] as const).map((l) => (
      <button
        key={l}
        onClick={() => l !== lang && setLanguage(l)}
        aria-pressed={l === lang}
        className={l === lang ? "rounded-md bg-ink-900 px-2 py-1 text-white" : "rounded-md px-2 py-1 text-ink-500 hover:text-ink-900"}
      >
        {l === "EN" ? "EN" : "বাং"}
      </button>
    ))}
  </div>
);

export const Topbar = ({ rates, rateDate, trialDays, lang = "EN" }: { rates: Rate[]; rateDate: string | null; trialDays: number | null; lang?: Lang }) => {
  const ticker = [...rates, ...rates];
  return (
    <div className="no-print sticky top-0 z-30 border-b border-ink-100 bg-ivory/85 backdrop-blur">
      {trialDays !== null && trialDays >= 0 && (
        <div className="flex items-center justify-center gap-3 bg-saffron-100 px-4 py-1.5 text-xs text-saffron-900">
          <span>Your free trial has {trialDays} day{trialDays === 1 ? "" : "s"} left.</span>
          <Link href="/app/settings/subscription" className="font-semibold underline underline-offset-2">{t(lang, "Choose a plan")}</Link>
        </div>
      )}
      <div className="flex h-14 items-center gap-4 pl-16 pr-4 lg:pl-6">
        <Link href="/app/settings/prices" className="group flex min-w-0 flex-1 items-center gap-3 overflow-hidden" title="Today's rates — click to update">
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-ink-900 px-2.5 py-1 text-[11px] font-semibold text-saffron-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-saffron-300" /> {t(lang, "Live rate")} {rateDate && <span className="hidden text-ink-300 sm:inline">· {rateDate}</span>}
          </span>
          {rates.length === 0 && <span className="text-sm font-medium text-coral-600">{t(lang, "No rate set yet. Set today's rate")}</span>}
          <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
            <div className="flex w-max animate-marquee gap-8 group-hover:[animation-play-state:paused]">
              {ticker.map((r, i) => (
                <span key={i} className="whitespace-nowrap text-sm">
                  <span className="font-semibold text-ink-800">{r.label}</span>{" "}
                  <span className="tabular-nums text-ink-500">৳{r.sell.toLocaleString("en-IN")}/g</span>
                </span>
              ))}
            </div>
          </div>
        </Link>
        <Link href="/app/pos" className="btn-gold btn-sm hidden sm:inline-flex"><ScanBarcode className="h-4 w-4" /> {t(lang, "New sale")}</Link>
        <LangSwitch lang={lang} />
        <Clock />
      </div>
    </div>
  );
};
