import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";

export const PageHeader = ({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="page-title">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-ink-400">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const Stat = ({
  label,
  value,
  hint,
  tone = "plain",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "plain" | "gold" | "ink" | "coral" | "mint";
}) => (
  <div
    className={clsx(
      "rounded-2xl border p-4",
      tone === "plain" && "border-ink-100 bg-white shadow-card",
      tone === "gold" && "border-saffron-200 bg-saffron-50",
      tone === "ink" && "border-ink-800 bg-ink-900 text-white",
      tone === "coral" && "border-coral-500/20 bg-coral-500/5",
      tone === "mint" && "border-mint-500/20 bg-mint-500/5",
    )}
  >
    <div className={clsx("text-[11px] font-semibold uppercase tracking-wider", tone === "ink" ? "text-ink-200" : "text-ink-400")}>
      {label}
    </div>
    <div className="mt-1.5 font-display text-2xl font-semibold tabular-nums">{value}</div>
    {hint && <div className={clsx("mt-1 text-xs", tone === "ink" ? "text-ink-300" : "text-ink-400")}>{hint}</div>}
  </div>
);

export const Card = ({ title, actions, children, className, bodyClass }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) => (
  <section className={clsx("card", className)}>
    {(title || actions) && (
      <header className="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-ink-800">{title}</h2>
        {actions}
      </header>
    )}
    <div className={clsx(bodyClass ?? "p-5")}>{children}</div>
  </section>
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="rounded-xl border border-dashed border-ink-200 px-4 py-10 text-center text-sm text-ink-400">{children}</div>
);

const badgeTones = {
  ink: "bg-ink-100 text-ink-700",
  gold: "bg-saffron-100 text-saffron-800",
  coral: "bg-coral-500/10 text-coral-600",
  mint: "bg-mint-500/10 text-mint-600",
  plain: "bg-ink-50 text-ink-500",
};

export const Badge = ({ tone = "plain", children }: { tone?: keyof typeof badgeTones; children: ReactNode }) => (
  <span className={clsx("badge", badgeTones[tone])}>{children}</span>
);

export const Tabs = ({ items, active }: { items: { href: string; label: string }[]; active: string }) => (
  <nav className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-ink-100 bg-white p-1 shadow-card">
    {items.map((t) => (
      <Link
        key={t.href}
        href={t.href}
        className={clsx(
          "whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
          active === t.href ? "bg-ink-900 text-white" : "text-ink-500 hover:bg-ink-50 hover:text-ink-800",
        )}
      >
        {t.label}
      </Link>
    ))}
  </nav>
);

export const DateRange = ({ from, to, extra }: { from: string; to: string; extra?: ReactNode }) => (
  <form className="flex flex-wrap items-end gap-2">
    <div>
      <label className="label">From</label>
      <input type="date" name="from" defaultValue={from} className="input py-1.5" />
    </div>
    <div>
      <label className="label">To</label>
      <input type="date" name="to" defaultValue={to} className="input py-1.5" />
    </div>
    {extra}
    <button className="btn-primary py-2">Apply</button>
  </form>
);

export const Field = ({ label, children, className }: { label: string; children: ReactNode; className?: string }) => (
  <div className={className}>
    <label className="label">{label}</label>
    {children}
  </div>
);
