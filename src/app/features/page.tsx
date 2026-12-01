import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, ArrowLeftRight, BadgeCheck, Barcode, BookMarked, CalendarClock, CreditCard, FileSpreadsheet, Gem, HandCoins,
  KeyRound, Languages, Layers, PanelLeftClose, Percent, Printer, Recycle, Scale, ScanBarcode, ShieldCheck, Sparkles, Truck, Users, Wallet,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Reveal } from "@/components/landing/motion";

export const metadata: Metadata = {
  title: "Features · Ornamo",
  description: "Everything Ornamo does for a gold jewellery shop: serial-tagged stock, weight-based billing with atha and mina, bookings, weight transfer, cash book and role-based staff access.",
};

type Section = {
  id: string;
  kicker: string;
  title: string;
  blurb: string;
  shots: { src: string; alt: string }[];
  points: { icon: React.ComponentType<{ className?: string }>; title: string; text: string }[];
};

const SECTIONS: Section[] = [
  {
    id: "stock",
    kicker: "01 · Stock",
    title: "Every piece has a serial, a tag and a home.",
    blurb: "New stock gets the next running serial the moment it's received. A second person approves it in one go by serial range, so nothing reaches the counter unchecked.",
    shots: [
      { src: "/features/stock.jpg", alt: "Ornamo product list with serials, filters and approval banner" },
      { src: "/features/karat.jpg", alt: "Karat-wise stock split by showcase, vault, repair and bookings" },
    ],
    points: [
      { icon: BadgeCheck, title: "Approve by serial range", text: "Type 164 to 169 and the whole batch goes live. Unapproved pieces can't be scanned at the counter." },
      { icon: Layers, title: "Category and sub category", text: "Bangle → Kangan, Earring → Jhumka. Filter by either, plus karat, vault or location and status." },
      { icon: FileSpreadsheet, title: "CSV, Excel and print", text: "Export exactly what's filtered. The print view saves as a clean PDF for the auditor." },
      { icon: BookMarked, title: "Opening balance pieces", text: "Bring in what you owned before Ornamo without faking a purchase." },
    ],
  },
  {
    id: "selling",
    kicker: "02 · Selling",
    title: "A counter that bills the way jewellers actually price.",
    blurb: "Gold value, making, stone, atha (lac) and mina (enamel) on every line, with a line discount and a VAT switch. The totals bar stays pinned so the customer sees the same number you do.",
    shots: [
      { src: "/features/selling.jpg", alt: "Ornamo new sale screen with a scanned line and sticky totals bar" },
      { src: "/features/bookings.jpg", alt: "Bookings list with delivery dates and advances held" },
    ],
    points: [
      { icon: ScanBarcode, title: "Scan tag or serial", text: "Barcode gun, serial number or a name. Booked or sold pieces are refused with a reason." },
      { icon: CreditCard, title: "Card charge built in", text: "Set it once. The Rest button grosses up the card amount so the bill closes exactly." },
      { icon: CalendarClock, title: "Drafts and bookings", text: "Park a cart, or reserve the pieces against an advance and a delivery date. Late deliveries turn red." },
      { icon: Users, title: "Quick-add customer", text: "Name and phone in one popup, without leaving the sale." },
    ],
  },
  {
    id: "movement",
    kicker: "03 · Gold movement",
    title: "Weight never goes missing between pieces.",
    blurb: "When a broken chain is cut into a longer one, move the grams from one tag to the other. If a piece gives up all its metal it's marked merged and leaves stock with a trail.",
    shots: [
      { src: "/features/transfer.jpg", alt: "Weight transfer form and history" },
      { src: "/features/procurement.jpg", alt: "Procurement list with source, approval status, gram and vori totals" },
    ],
    points: [
      { icon: ArrowLeftRight, title: "Weight transfer", text: "Same karat only, never more than the piece holds, and every move is logged with who did it." },
      { icon: Truck, title: "Three ways in", text: "From a supplier on account, remade from your own scrap gold, or bought from a customer." },
      { icon: Scale, title: "Gram and vori totals", text: "Each batch shows grams and vori-ana-rati-point, with a running total at the foot." },
      { icon: Printer, title: "Purchase receipt", text: "A print view with serials, weights and signature lines for the karigar." },
    ],
  },
  {
    id: "records",
    kicker: "04 · Records",
    title: "The day closes in minutes, not an evening.",
    blurb: "The cash book splits what came in by how it came in. Card swipes show the surcharge separately so the bank deposit reconciles, and due collections sit on their own tab.",
    shots: [{ src: "/features/records.jpg", alt: "Cash book card payments with surcharge column" }],
    points: [
      { icon: Wallet, title: "Day book", text: "Opening cash, sales, booking advances, dues, repairs and expenses down to cash in hand." },
      { icon: Percent, title: "Card payments", text: "Swiped, charge and the part that went to the bill, by terminal." },
      { icon: HandCoins, title: "Due payments", text: "What was collected, new due given, and who still owes after each payment." },
      { icon: Recycle, title: "Invoices that explain themselves", text: "Extras, card charge, round-off and booking advance each get their own line." },
    ],
  },
  {
    id: "people",
    kicker: "05 · People & the shop",
    title: "Give each person exactly the keys they need.",
    blurb: "Owner, manager and cashier work out of the box. When someone needs a different mix, make a role from 21 permissions and the menu rearranges itself for them.",
    shots: [{ src: "/features/people.jpg", alt: "Role permission matrix" }],
    points: [
      { icon: KeyRound, title: "Custom roles", text: "Senior salesman can back-date a sale and see reports, but never cost price." },
      { icon: ShieldCheck, title: "Users", text: "Add, edit, disable, reset a password and see the last sign-in." },
      { icon: Languages, title: "English or বাংলা", text: "Each person picks their language. Menus and the top bar switch instantly." },
      { icon: PanelLeftClose, title: "Menu search", text: "Ctrl K jumps to any page. Collapse the sidebar to give the counter more room." },
    ],
  },
];

export default function FeaturesPage() {
  return (
    <div className="bg-ivory">
      <header className="sticky top-0 z-40 border-b border-ink-100 bg-ivory/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
          <Link href="/"><Logo /></Link>
          <nav className="hidden items-center gap-7 text-sm text-ink-600 md:flex">
            {SECTIONS.map((s) => <a key={s.id} href={`#${s.id}`} className="hover:text-ink-900">{s.kicker.split(" · ")[1]}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost hidden border-0 bg-transparent sm:inline-flex">Sign in</Link>
            <Link href="/signup" className="btn-primary">Start free</Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-ink-950 text-white">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-saffron-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-5 py-20 lg:py-28">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-saffron-300"><Sparkles className="h-3.5 w-3.5" /> Every feature, shown on the real app</span>
          <h1 className="mt-6 max-w-3xl font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">Built around the weight, the karat and the person at the counter.</h1>
          <p className="mt-6 max-w-2xl text-lg text-ink-200">Five parts of the shop, one system. Every screenshot below comes from the demo shop you can open right now.</p>
          <div className="mt-10 flex flex-wrap gap-2">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="rounded-full border border-white/15 px-4 py-2 text-sm text-ink-100 transition-colors hover:border-saffron-300 hover:text-white">{s.kicker}</a>
            ))}
          </div>
        </div>
      </section>

      {SECTIONS.map((s, i) => (
        <section key={s.id} id={s.id} className={i % 2 ? "scroll-mt-16 bg-white py-20 lg:py-28" : "scroll-mt-16 py-20 lg:py-28"}>
          <div className="mx-auto max-w-7xl px-5">
            <Reveal className="max-w-3xl">
              <div className="text-xs font-bold uppercase tracking-[.2em] text-saffron-700">{s.kicker}</div>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">{s.title}</h2>
              <p className="mt-4 text-lg text-ink-500">{s.blurb}</p>
            </Reveal>
            <div className={`mt-12 grid items-start gap-6 ${s.shots.length > 1 ? "lg:grid-cols-[1.35fr_1fr]" : ""}`}>
              {s.shots.map((shot, j) => (
                <Reveal key={shot.src} delay={j * 120}>
                  <figure className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-lift">
                    <div className="flex items-center gap-1.5 border-b border-ink-100 bg-ink-50/60 px-4 py-2.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-coral-500/70" /><span className="h-2.5 w-2.5 rounded-full bg-saffron-400" /><span className="h-2.5 w-2.5 rounded-full bg-mint-500/70" />
                      <span className="ml-3 truncate font-mono text-[11px] text-ink-400">Ornamo · demo shop</span>
                    </div>
                    <Image src={shot.src} alt={shot.alt} width={2040} height={1230} className="h-auto w-full" sizes="(min-width: 1024px) 60vw, 100vw" priority={i === 0 && j === 0} />
                  </figure>
                </Reveal>
              ))}
            </div>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {s.points.map((p, j) => {
                const Icon = p.icon;
                return (
                  <Reveal key={p.title} delay={j * 80}>
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-ink-900 text-saffron-300"><Icon className="h-5 w-5" /></div>
                    <h3 className="mt-4 font-semibold text-ink-900">{p.title}</h3>
                    <p className="mt-1.5 text-sm text-ink-500">{p.text}</p>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      ))}

      <section className="px-5 py-24">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] bg-ink-950 px-8 py-16 text-center text-white">
          <div className="pointer-events-none absolute inset-x-0 -bottom-24 mx-auto h-64 w-[80%] rounded-full bg-saffron-400/25 blur-3xl" />
          <div className="relative">
            <div className="mx-auto mb-6 flex w-fit gap-2 text-saffron-300"><Gem className="h-6 w-6" /><Barcode className="h-6 w-6" /><Scale className="h-6 w-6" /></div>
            <h2 className="font-display text-3xl font-semibold sm:text-5xl">See it with your own stock.</h2>
            <p className="mx-auto mt-4 max-w-xl text-ink-200">Fourteen days free, no card. Or walk around the demo shop first. It&apos;s full of sales, bookings and approvals waiting.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className="btn-gold px-6 py-3.5 text-base">Start free trial <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/login" className="btn border border-white/20 px-6 py-3.5 text-base text-white hover:bg-white/10">Open the demo shop</Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-100 py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 text-sm text-ink-500">
          <Logo />
          <div className="flex gap-6">
            <Link href="/" className="hover:text-ink-800">Home</Link>
            <Link href="/#pricing" className="hover:text-ink-800">Pricing</Link>
            <Link href="/login" className="hover:text-ink-800">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
