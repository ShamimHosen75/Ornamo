"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3, Boxes, Coins, CreditCard, FileText, Gem, HandCoins, LayoutDashboard, LogOut, Menu,
  Settings, ShoppingBag, ShieldCheck, Truck, Users, Wallet, Wrench, X, ArrowLeftRight, Scale,
} from "lucide-react";
import { Logo } from "./Logo";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; exact?: boolean };

const groups: { title: string; items: NavItem[] }[] = [
  {
    title: "Counter",
    items: [
      { href: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/app/pos", label: "New sale", icon: ShoppingBag },
      { href: "/app/sales", label: "Sales & invoices", icon: FileText },
      { href: "/app/cashbook", label: "Cash book", icon: Wallet },
    ],
  },
  {
    title: "Stock",
    items: [
      { href: "/app/stock", label: "Products", icon: Gem },
      { href: "/app/stock/karat", label: "Karat-wise stock", icon: Scale },
      { href: "/app/vault", label: "Vault", icon: ShieldCheck },
      { href: "/app/transfers", label: "Transfers", icon: ArrowLeftRight },
      { href: "/app/procurement", label: "Procurement", icon: Boxes },
    ],
  },
  {
    title: "People & work",
    items: [
      { href: "/app/customers", label: "Customers", icon: Users },
      { href: "/app/suppliers", label: "Suppliers", icon: Truck },
      { href: "/app/repairs", label: "Repairs & orders", icon: Wrench },
      { href: "/app/dues", label: "Dues", icon: HandCoins },
    ],
  },
  {
    title: "Insight & setup",
    items: [
      { href: "/app/reports", label: "Reports", icon: BarChart3 },
      { href: "/app/settings/prices", label: "Price setting", icon: Coins },
      { href: "/app/settings/payment-methods", label: "Payment methods", icon: CreditCard },
      { href: "/app/settings", label: "Settings", icon: Settings, exact: true },
    ],
  },
];

const isActive = (path: string, item: NavItem) => {
  if (item.exact) return path === item.href;
  if (item.href === "/app/stock") return path.startsWith("/app/stock") && !path.startsWith("/app/stock/karat");
  return path === item.href || path.startsWith(item.href + "/");
};

export const Sidebar = ({ shopName, userName, role, logout }: { shopName: string; userName: string; role: string; logout: () => Promise<void> }) => {
  const path = usePathname();
  const [open, setOpen] = useState(false);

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
          "no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-ink-950 text-ink-100 transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-5 pb-4 pt-5">
          <Link href="/app" onClick={() => setOpen(false)}><Logo light /></Link>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
        </div>
        <div className="mx-4 mb-3 rounded-xl bg-white/5 px-3 py-2.5">
          <div className="truncate text-sm font-semibold text-white">{shopName}</div>
          <div className="truncate text-xs text-ink-300">{userName} · {role.toLowerCase()}</div>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
          {groups.map((g) => (
            <div key={g.title}>
              <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[.14em] text-ink-400">{g.title}</div>
              <ul className="space-y-0.5">
                {g.items.map((item) => {
                  const active = isActive(path, item);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={clsx(
                          "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                          active ? "bg-white/10 font-semibold text-white" : "text-ink-200 hover:bg-white/5 hover:text-white",
                        )}
                      >
                        {active && <span className="absolute inset-y-1.5 left-0 w-1 rounded-r bg-saffron-400" />}
                        <Icon className={clsx("h-4 w-4", active ? "text-saffron-300" : "text-ink-400 group-hover:text-ink-200")} />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <form action={logout} className="border-t border-white/10 p-3">
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-300 hover:bg-white/5 hover:text-white">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </form>
      </aside>
    </>
  );
};
