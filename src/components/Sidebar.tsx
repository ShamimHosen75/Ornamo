"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3, Boxes, ChevronsLeft, ChevronsRight, Coins, CreditCard, FileText, Gem, HandCoins, LayoutDashboard, LogOut, Menu,
  Search, Settings, ShoppingBag, ShieldCheck, Truck, Users, Wallet, Wrench, X, ArrowLeftRight, Scale, UserCog, NotebookPen,
} from "lucide-react";
import type { Permission } from "@/lib/permissions";
import { t, type Lang } from "@/lib/i18n";
import { Logo } from "./Logo";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; exact?: boolean; perm?: Permission; also?: string[] };

const groups: { title: string; items: NavItem[] }[] = [
  {
    title: "Counter",
    items: [
      { href: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/app/pos", label: "New sale", icon: ShoppingBag, perm: "sales.create" },
      { href: "/app/sales", label: "Sales & invoices", icon: FileText, perm: "sales.view", exact: true, also: ["/app/sales/"] },
      { href: "/app/sales/bookings", label: "Drafts & bookings", icon: NotebookPen, perm: "sales.view", also: ["/app/sales/drafts"] },
      { href: "/app/cashbook", label: "Cash book", icon: Wallet, perm: "cashbook.view" },
    ],
  },
  {
    title: "Stock",
    items: [
      { href: "/app/stock", label: "Products", icon: Gem, perm: "stock.view" },
      { href: "/app/stock/karat", label: "Karat-wise stock", icon: Scale, perm: "stock.view" },
      { href: "/app/stock/transfer", label: "Weight transfer", icon: ArrowLeftRight, perm: "stock.view" },
      { href: "/app/vault", label: "Vault", icon: ShieldCheck, perm: "stock.view" },
      { href: "/app/transfers", label: "Transfers", icon: ArrowLeftRight, perm: "stock.view" },
      { href: "/app/procurement", label: "Procurement", icon: Boxes, perm: "procurement.manage" },
    ],
  },
  {
    title: "People & work",
    items: [
      { href: "/app/customers", label: "Customers", icon: Users, perm: "customers.manage" },
      { href: "/app/suppliers", label: "Suppliers", icon: Truck, perm: "suppliers.manage" },
      { href: "/app/repairs", label: "Repairs & orders", icon: Wrench, perm: "repairs.manage" },
      { href: "/app/dues", label: "Dues", icon: HandCoins, perm: "dues.collect" },
    ],
  },
  {
    title: "Insight & setup",
    items: [
      { href: "/app/reports", label: "Reports", icon: BarChart3, perm: "reports.view" },
      { href: "/app/settings/prices", label: "Price setting", icon: Coins },
      { href: "/app/settings/payment-methods", label: "Payment methods", icon: CreditCard, perm: "settings.shop" },
      { href: "/app/settings/users", label: "Users & roles", icon: UserCog, perm: "settings.users", also: ["/app/settings/roles"] },
      { href: "/app/settings", label: "Settings", icon: Settings, exact: true, perm: "settings.shop", also: ["/app/settings/subscription"] },
    ],
  },
];

const SPECIFIC = ["/app/stock/karat", "/app/stock/transfer", "/app/sales/bookings", "/app/sales/drafts"];

const isActive = (path: string, item: NavItem) => {
  if (item.also?.some((a) => (a.endsWith("/") ? path.startsWith(a) && !SPECIFIC.some((s) => path.startsWith(s)) : path.startsWith(a)))) return true;
  if (item.exact) return path === item.href;
  if (path === item.href) return true;
  return path.startsWith(item.href + "/") && !SPECIFIC.some((s) => s !== item.href && s.startsWith(item.href + "/") && path.startsWith(s));
};

const KEY = "ornamo.sidebar";

export const Sidebar = ({
  shopName, userName, role, logout, permissions, lang,
}: { shopName: string; userName: string; role: string; logout: () => Promise<void>; permissions: Permission[]; lang: Lang }) => {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [q, setQ] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(KEY) === "collapsed");
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("sidebar-collapsed", collapsed);
  }, [collapsed]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCollapsed(false);
        setOpen(true);
        setTimeout(() => searchRef.current?.focus(), 30);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggle = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(KEY, c ? "open" : "collapsed");
      } catch {}
      return !c;
    });

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (i) => (!i.perm || permissions.includes(i.perm)) && (!term || i.label.toLowerCase().includes(term) || t(lang, i.label).toLowerCase().includes(term)),
        ),
      }))
      .filter((g) => g.items.length);
  }, [q, permissions, lang]);

  const mini = collapsed && !open;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="no-print fixed left-3 top-3 z-40 rounded-xl bg-ink-900 p-2 text-white shadow-lift lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>
      {open && <div className="fixed inset-0 z-40 bg-ink-950/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={clsx(
          "no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-ink-950 text-ink-100 transition-[transform,width] duration-200 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
          mini && "lg:w-[4.5rem]",
        )}
      >
        <div className={clsx("flex items-center justify-between pb-4 pt-5", mini ? "lg:justify-center lg:px-2" : "px-5")}>
          <Link href="/app" onClick={() => setOpen(false)} className={clsx(mini && "lg:hidden")}><Logo light /></Link>
          {mini && <Link href="/app" className="hidden h-9 w-9 place-items-center rounded-xl bg-saffron-400 font-display text-lg font-bold text-ink-950 lg:grid">O</Link>}
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
        </div>
        <div className={clsx("mx-4 mb-3 rounded-xl bg-white/5 px-3 py-2.5", mini && "lg:hidden")}>
          <div className="truncate text-sm font-semibold text-white">{shopName}</div>
          <div className="truncate text-xs text-ink-300">{userName} · {t(lang, role.toLowerCase())}</div>
        </div>
        <div className={clsx("relative mx-3 mb-3", mini && "lg:hidden")}>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
          <input
            ref={searchRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQ("");
              if (e.key === "Enter") {
                const first = visible[0]?.items[0];
                if (first) {
                  setQ("");
                  setOpen(false);
                  window.location.assign(first.href);
                }
              }
            }}
            placeholder={t(lang, "Search menu")}
            aria-label={t(lang, "Search menu")}
            className="w-full rounded-lg border border-white/10 bg-white/5 py-1.5 pl-8 pr-12 text-sm text-white placeholder:text-ink-400 outline-none focus:border-saffron-400/60"
          />
          <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-white/10 px-1.5 text-[10px] text-ink-400">Ctrl K</kbd>
        </div>
        <nav className={clsx("flex-1 space-y-5 scroll-thin overflow-y-auto pb-4", mini ? "px-2" : "px-3")}>
          {visible.map((g) => (
            <div key={g.title}>
              <div className={clsx("px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[.14em] text-ink-400", mini && "lg:hidden")}>{t(lang, g.title)}</div>
              {mini && <div className="mx-auto mb-2 hidden h-px w-6 bg-white/10 lg:block" />}
              <ul className="space-y-0.5">
                {g.items.map((item) => {
                  const active = isActive(path, item);
                  const Icon = item.icon;
                  const label = t(lang, item.label);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => { setOpen(false); setQ(""); }}
                        title={mini ? label : undefined}
                        className={clsx(
                          "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                          mini && "lg:justify-center lg:px-0",
                          active ? "bg-white/10 font-semibold text-white" : "text-ink-200 hover:bg-white/5 hover:text-white",
                        )}
                      >
                        {active && <span className="absolute inset-y-1.5 left-0 w-1 rounded-r bg-saffron-400" />}
                        <Icon className={clsx("h-4 w-4 shrink-0", active ? "text-saffron-300" : "text-ink-400 group-hover:text-ink-200")} />
                        <span className={clsx("truncate", mini && "lg:hidden")}>{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {!visible.length && <p className="px-3 text-sm text-ink-400">{t(lang, "No menu matches")}</p>}
        </nav>
        <div className="border-t border-white/10 p-3">
          <button
            onClick={toggle}
            className={clsx("mb-1 hidden w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-300 hover:bg-white/5 hover:text-white lg:flex", mini && "lg:justify-center lg:px-0")}
            title={t(lang, collapsed ? "Expand menu" : "Collapse menu")}
          >
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            <span className={clsx(mini && "lg:hidden")}>{t(lang, collapsed ? "Expand menu" : "Collapse menu")}</span>
          </button>
          <form action={logout}>
            <button className={clsx("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-300 hover:bg-white/5 hover:text-white", mini && "lg:justify-center lg:px-0")} title={mini ? t(lang, "Log out") : undefined}>
              <LogOut className="h-4 w-4" /> <span className={clsx(mini && "lg:hidden")}>{t(lang, "Log out")}</span>
            </button>
          </form>
        </div>
      </aside>
    </>
  );
};
