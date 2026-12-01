import Link from "next/link";
import {
  ArrowRight, BarChart3, Boxes, Coins, CreditCard, Gem, HandCoins, Lock, Printer, Recycle, Scale, ScanBarcode,
  ShieldCheck, ShoppingBag, Sparkles, Star, Store, Truck, Users, Wrench,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/Logo";
import { CountUp, Parallax, Reveal, ScrollProgress, TypedReceipt } from "@/components/landing/motion";
import { HeroMock } from "@/components/landing/HeroMock";
import { Pricing } from "@/components/landing/Pricing";

const MODULES = [
  { icon: ShoppingBag, title: "Sales", text: "Scan, weigh, bill. Making charge per gram, flat or percent, with VAT worked out for you." },
  { icon: Boxes, title: "Procurement", text: "Receive batches from wholesalers and karigars. Every piece gets a tag on the way in." },
  { icon: Scale, title: "Karat-wise stock", text: "24K to traditional, in grams and vori-ana-rati. Fine-gold equivalent at a glance." },
  { icon: ShieldCheck, title: "Vault", text: "Count what goes in at closing and what comes out at opening. A log for every move." },
  { icon: Wrench, title: "Repairs & orders", text: "Slips with weight in and out, promise dates, advances, and a board for the bench." },
  { icon: Users, title: "Customers", text: "A ledger per customer with a running balance. Statement printed in one click." },
  { icon: Truck, title: "Suppliers", text: "What you bought, what you paid, what you still owe each supplier." },
  { icon: HandCoins, title: "Payments & dues", text: "Split one bill across cash, card, bKash and Nagad. Collect dues from a single list." },
  { icon: BarChart3, title: "Reports", text: "Sales by karat, category, staff and method. Margin, making earned, CSV export." },
  { icon: Coins, title: "Price setting", text: "Set the morning rate once. Tags, quotes and old gold buy-back follow it." },
];

const STEPS = [
  { icon: ScanBarcode, title: "Scan the tag", text: "The piece, its karat and net weight land in the bill." },
  { icon: Scale, title: "Weight × rate", text: "Today's rate, plus making, stones and VAT." },
  { icon: Recycle, title: "Take old gold", text: "Weigh it, set the purity cut, it comes off the total." },
  { icon: CreditCard, title: "Split the payment", text: "Part cash, part bKash, the rest as a due." },
  { icon: Printer, title: "Print two copies", text: "One for the customer, one for your file." },
];

const FAQ = [
  ["Do I need to install anything?", "No. Ornamo runs in the browser on any laptop, desktop or tablet. A USB barcode scanner and a regular printer work out of the box."],
  ["Can I bill in vori and ana?", "Weights are stored in grams for accuracy, and every screen and invoice also shows vori, ana, rati and point."],
  ["What happens to my data if I stop paying?", "You can export your sales and customer ledger as CSV at any time. We keep a read-only copy for 90 days after a plan ends."],
  ["Can my staff see the cost price?", "Only owners and managers see cost and margin. Cashiers can sell, take repairs and collect dues."],
  ["Is VAT handled?", "Set your VAT rate once. It's applied after discount on every bill and shown separately on the invoice."],
  ["Does each shop get its own data?", "Yes. Every shop's records are separated at the database level and every query is scoped to the signed-in shop."],
];

const TESTIMONIALS = [
  { quote: "Closing used to mean an hour with a calculator. Now the cash book tells me what should be in the drawer before I count it.", name: "Shop owner", role: "Placeholder · Old Dhaka" },
  { quote: "Old gold exchange was where mistakes happened. Seeing the purity cut on screen settled most arguments.", name: "Counter manager", role: "Placeholder · Chattogram" },
  { quote: "I know which customer owes what without opening the khata. My son set it up in an afternoon.", name: "Second-generation jeweller", role: "Placeholder · Sylhet" },
];

const SHOPS = [
  { icon: Store, title: "Neighbourhood jewellers", text: "One counter, a few hundred pieces, loyal families on credit." },
  { icon: Gem, title: "Showrooms", text: "Several counters, a sales team, a vault that opens every morning." },
  { icon: Wrench, title: "Workshops", text: "More repairs and custom orders than ready stock." },
  { icon: Sparkles, title: "Bridal specialists", text: "Big tickets, advance bookings, and gold exchange on almost every sale." },
];

export default function Landing() {
  return (
    <div className="overflow-x-clip bg-ivory">
      <ScrollProgress />

      <header className="sticky top-0 z-50 border-b border-ink-100/60 bg-ivory/80 backdrop-blur-lg">
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
          <Link href="/"><Logo /></Link>
          <div className="hidden items-center gap-8 text-sm font-medium text-ink-600 md:flex">
            <Link href="/features" className="hover:text-ink-900">Features</Link>
            <a href="#modules" className="hover:text-ink-900">Modules</a>
            <a href="#flow" className="hover:text-ink-900">How it works</a>
            <a href="#pricing" className="hover:text-ink-900">Pricing</a>
            <a href="#faq" className="hover:text-ink-900">FAQ</a>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost hidden border-0 bg-transparent sm:inline-flex">Sign in</Link>
            <Link href="/signup" className="btn-primary">Start free</Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-ink-950 text-white">
        <Parallax speed={0.12} className="pointer-events-none absolute inset-0">
          <div className="absolute -left-40 top-20 h-[34rem] w-[34rem] rounded-full border-[56px] border-saffron-400/[.07]" />
          <div className="absolute right-[-10rem] top-[-8rem] h-[40rem] w-[40rem] rounded-full bg-ink-600/30 blur-3xl" />
          <div className="absolute bottom-[-12rem] left-1/3 h-[28rem] w-[28rem] rounded-full bg-saffron-500/10 blur-3xl" />
        </Parallax>
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-16 lg:grid-cols-[1.1fr_.9fr] lg:pb-32 lg:pt-24">
          <div>
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-ink-100">
                <span className="h-1.5 w-1.5 rounded-full bg-saffron-300" /> Gold jewellery software, made for Bangladesh
              </span>
            </Reveal>
            <Reveal delay={80}>
              <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
                Every gram,<br />
                <span className="bg-gradient-to-r from-saffron-200 via-saffron-300 to-saffron-500 bg-[length:200%_auto] bg-clip-text text-transparent animate-shimmer">accounted for.</span>
              </h1>
            </Reveal>
            <Reveal delay={160}>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-200">
                Ornamo runs the whole shop from one calm screen: weight-based billing, old gold exchange, karat-wise stock,
                the vault, repairs and every customer&apos;s running due.
              </p>
            </Reveal>
            <Reveal delay={240}>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/signup" className="btn-gold px-6 py-3.5 text-base">Start 14-day free trial <ArrowRight className="h-4 w-4" /></Link>
                <Link href="/login" className="btn border border-white/20 px-6 py-3.5 text-base text-white hover:bg-white/10">Open the live demo</Link>
              </div>
              <p className="mt-4 text-xs text-ink-300">No card needed · Works with any USB barcode scanner</p>
            </Reveal>
          </div>
          <Reveal delay={200} className="relative">
            <div className="absolute -inset-6 rounded-[36px] bg-gradient-to-br from-saffron-400/30 via-transparent to-ink-500/30 blur-2xl" />
            <div className="relative animate-floaty">
              <HeroMock />
            </div>
            <div className="absolute -left-8 top-[46%] hidden rotate-[-6deg] rounded-2xl bg-saffron-300 px-4 py-3 text-ink-950 shadow-lift sm:block">
              <div className="text-[10px] font-bold uppercase tracking-widest">22K today</div>
              <div className="font-display text-xl font-semibold">৳12,150/g</div>
            </div>
            <div className="absolute -bottom-6 right-4 hidden rotate-[4deg] rounded-2xl bg-white px-4 py-3 text-ink-900 shadow-lift sm:block">
              <div className="text-[10px] font-bold uppercase tracking-widest text-ink-400">Vault tonight</div>
              <div className="font-display text-xl font-semibold">1,284.6 g</div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Marquee */}
      <section className="border-b border-ink-100 bg-white py-6">
        <div className="mx-auto max-w-7xl overflow-hidden px-5 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          <div className="flex w-max animate-marquee items-center gap-14 text-ink-300">
            {[...Array(2)].flatMap((_, r) =>
              ["Sample Jewellers", "Demo Gold House", "Placeholder Ornaments", "Example Bridal", "Your Shop Here", "Test Karigar Works", "Sample Swarna Bitan"].map((n) => (
                <span key={`${r}-${n}`} className="flex items-center gap-2 whitespace-nowrap font-display text-lg"><LogoMark className="h-5 w-5 opacity-50" />{n}</span>
              )),
            )}
          </div>
        </div>
      </section>

      {/* Modules */}
      <section id="modules" className="mx-auto max-w-7xl px-5 py-24 lg:py-32">
        <Reveal className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[.2em] text-saffron-600">Ten modules, one ledger</p>
          <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Built around the counter, <em className="text-ink-500">not the accountant.</em></h2>
          <p className="mt-4 text-lg text-ink-500">Each module writes to the same books, so a sale moves stock, updates the customer&apos;s balance and lands in tonight&apos;s cash count at once.</p>
        </Reveal>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {MODULES.map((m, i) => (
            <Reveal key={m.title} delay={(i % 5) * 70}>
              <div className="group h-full rounded-2xl border border-ink-100 bg-white p-5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-saffron-300 hover:shadow-lift">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink-950 text-saffron-300 transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-110">
                  <m.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-semibold">{m.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{m.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Flow */}
      <section id="flow" className="bg-white py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-5">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[.2em] text-saffron-600">A sale in five moves</p>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">From the tray to the receipt in under a minute.</h2>
          </Reveal>
          <ol className="relative mt-16 grid gap-6 md:grid-cols-5">
            <div aria-hidden className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-transparent via-saffron-300 to-transparent md:block" />
            {STEPS.map((s, i) => (
              <Reveal key={s.title} as="li" delay={i * 110} className="relative text-center">
                <span className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-saffron-200 bg-ivory text-ink-900 shadow-card">
                  <s.icon className="h-6 w-6" />
                  <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-ink-950 text-[11px] font-bold text-saffron-300">{i + 1}</span>
                </span>
                <h3 className="mt-5 font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-ink-500">{s.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Invoice math */}
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 lg:grid-cols-2 lg:py-32">
        <Reveal>
          <p className="text-sm font-semibold uppercase tracking-[.2em] text-saffron-600">Honest arithmetic</p>
          <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">The bill shows its working.</h2>
          <p className="mt-4 text-lg text-ink-500">
            Customers in a jewellery shop check every number. Ornamo prints gold value, making, stones, VAT and old gold on
            separate lines, so the total is never a mystery.
          </p>
          <ul className="mt-8 space-y-3 text-ink-700">
            {["Making per gram, flat, or as a percent of gold value", "Purity cut on old gold, set per piece", "Change to return, or the remainder kept as a due"].map((t) => (
              <li key={t} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron-400" />{t}</li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={150}>
          <div className="relative mx-auto max-w-md rotate-[1.5deg] rounded-3xl border border-ink-100 bg-white p-7 shadow-lift">
            <div className="mb-5 flex items-center justify-between">
              <Logo />
              <span className="rounded-full bg-saffron-300 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-ink-950">Customer copy</span>
            </div>
            <TypedReceipt
              rows={[
                { k: "22K Kangan pair · 23.412g", v: "৳2,84,456" },
                { k: "  @ ৳12,150/g", v: "", tone: "muted" },
                { k: "Making ৳650/g", v: "৳15,218" },
                { k: "VAT 5%", v: "৳14,984" },
                { k: "Old gold 21K · 6.2g − 5%", v: "−৳64,201", tone: "mint" },
                { k: "bKash", v: "৳1,00,000" },
                { k: "Cash", v: "৳1,40,000" },
              ]}
              total="৳2,50,457"
            />
            <p className="mt-4 text-right text-xs text-coral-600">Due kept on ledger: ৳10,457</p>
          </div>
        </Reveal>
      </section>

      {/* Locations */}
      <section className="relative overflow-hidden bg-ink-950 py-24 text-white lg:py-32">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(230,165,49,.12),transparent_45%)]" />
        <div className="relative mx-auto max-w-7xl px-5">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[.2em] text-saffron-300">Where the gold sleeps</p>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Every piece has an address.</h2>
            <p className="mt-4 text-lg text-ink-200">Showcase in the day, vault at night, a few pieces with the karigar, one set at home for a wedding. Ornamo tracks all four and who moved what.</p>
          </Reveal>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { t: "Showcase", g: 842.31, n: 96, c: "from-saffron-300 to-saffron-500" },
              { t: "Vault", g: 1284.6, n: 141, c: "from-ink-300 to-ink-500" },
              { t: "At repair", g: 38.47, n: 6, c: "from-coral-500 to-coral-600" },
              { t: "Personal", g: 52.9, n: 3, c: "from-mint-500 to-mint-600" },
            ].map((l, i) => (
              <Reveal key={l.t} delay={i * 90}>
                <div className="rounded-2xl border border-white/10 bg-white/[.04] p-6 backdrop-blur transition-colors hover:bg-white/[.07]">
                  <div className={`h-1 w-10 rounded-full bg-gradient-to-r ${l.c}`} />
                  <div className="mt-5 text-sm text-ink-300">{l.t}</div>
                  <div className="mt-1 font-display text-4xl font-semibold"><CountUp to={l.g} decimals={1} suffix=" g" /></div>
                  <div className="mt-1 text-sm text-ink-400">{l.n} pieces</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Ledger */}
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 lg:grid-cols-[.9fr_1.1fr] lg:py-32">
        <Reveal>
          <p className="text-sm font-semibold uppercase tracking-[.2em] text-saffron-600">The khata, digitised</p>
          <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">A running balance for every family you serve.</h2>
          <p className="mt-4 text-lg text-ink-500">Sales on credit, part payments by bKash, an advance for a wedding order. It all lands on one ledger per customer, with the balance after every line.</p>
          <Link href="/login" className="mt-8 inline-flex items-center gap-2 font-semibold text-ink-900 underline-offset-4 hover:underline">See a ledger in the demo <ArrowRight className="h-4 w-4" /></Link>
        </Reveal>
        <Reveal delay={150}>
          <div className="overflow-hidden rounded-3xl border border-ink-100 bg-white shadow-lift">
            <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
              <div><div className="font-semibold">Sample Customer</div><div className="text-xs text-ink-400">017XX-XXXXXX · Mirpur</div></div>
              <span className="rounded-full bg-coral-500/10 px-3 py-1 text-xs font-semibold text-coral-600">Due ৳18,400</span>
            </div>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-[10px] uppercase tracking-widest text-ink-400"><th className="px-6 py-3">Date</th><th>Details</th><th className="text-right">Billed</th><th className="text-right">Paid</th><th className="px-6 text-right">Balance</th></tr></thead>
              <tbody>
                {[
                  ["02 Nov", "Sale · 22K chain", "86,400", "", "86,400"],
                  ["02 Nov", "Paid at counter", "", "60,000", "26,400"],
                  ["14 Nov", "bKash part payment", "", "8,000", "18,400"],
                  ["21 Nov", "Repair advance", "", "500", "17,900"],
                  ["21 Nov", "Repair charge", "500", "", "18,400"],
                ].map((r, i) => (
                  <tr key={i} className="border-t border-ink-50">
                    <td className="px-6 py-3 text-ink-400">{r[0]}</td><td>{r[1]}</td><td className="text-right tabular-nums">{r[2]}</td><td className="text-right tabular-nums text-mint-600">{r[3]}</td><td className="px-6 text-right font-semibold tabular-nums">{r[4]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </section>

      {/* Numbers + isolation */}
      <section className="bg-white py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <Reveal>
            <div className="flex items-start gap-4 rounded-3xl bg-ink-950 p-8 text-white">
              <Lock className="mt-1 h-8 w-8 shrink-0 text-saffron-300" />
              <div>
                <h3 className="font-display text-2xl font-semibold">Your books are yours alone.</h3>
                <p className="mt-2 text-ink-200">Each shop is a separate tenant. Staff sign in to their own shop and every record is scoped to it. Owners decide who sees cost and margin.</p>
              </div>
            </div>
          </Reveal>
          <div className="grid grid-cols-3 gap-6 text-center">
            {[
              { to: 47, suffix: " sec", label: "Average time to bill a two-piece sale" },
              { to: 0.001, decimals: 3, suffix: " g", label: "Weight precision on every line" },
              { to: 6, label: "Purities tracked, 24K to silver" },
            ].map((s, i) => (
              <Reveal key={s.label} delay={i * 100}>
                <div className="font-display text-4xl font-semibold text-ink-900 sm:text-5xl"><CountUp to={s.to} decimals={s.decimals ?? 0} suffix={s.suffix ?? ""} /></div>
                <p className="mt-2 text-sm text-ink-500">{s.label}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-7xl px-5 py-24 lg:py-32">
        <Reveal className="mx-auto mb-12 max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[.2em] text-saffron-600">Pricing</p>
          <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">One price per shop. No per-invoice fees.</h2>
          <p className="mt-4 text-lg text-ink-500">Every plan starts with 14 free days. Prices below are placeholders for this preview.</p>
        </Reveal>
        <Reveal><Pricing /></Reveal>
      </section>

      {/* Shop types */}
      <section className="bg-saffron-50 py-24">
        <div className="mx-auto max-w-7xl px-5">
          <Reveal className="max-w-2xl">
            <h2 className="font-display text-4xl font-semibold tracking-tight">Fits the shop you already run.</h2>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SHOPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 80}>
                <div className="h-full rounded-2xl bg-white p-6 shadow-card">
                  <s.icon className="h-6 w-6 text-saffron-600" />
                  <h3 className="mt-4 font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-ink-500">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-5 py-24 lg:py-32">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">What shop owners say.</h2>
          <p className="text-sm text-ink-400">Placeholder quotes. Replace with real customer stories before launch.</p>
        </Reveal>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={i} delay={i * 100}>
              <figure className="flex h-full flex-col rounded-3xl border border-ink-100 bg-white p-7 shadow-card">
                <div className="flex gap-0.5 text-saffron-400">{[...Array(5)].map((_, j) => <Star key={j} className="h-4 w-4 fill-current" />)}</div>
                <blockquote className="mt-4 flex-1 font-display text-lg leading-snug">“{t.quote}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-ink-950 font-semibold text-saffron-300">{t.name[0]}</span>
                  <span><span className="block text-sm font-semibold">{t.name}</span><span className="text-xs text-ink-400">{t.role}</span></span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-white py-24 lg:py-32">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-[.8fr_1.2fr]">
          <Reveal>
            <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Questions shop owners ask.</h2>
            <p className="mt-4 text-ink-500">Something else? Write to us and a person will reply the same day.</p>
          </Reveal>
          <div className="divide-y divide-ink-100 border-y border-ink-100">
            {FAQ.map(([q, a], i) => (
              <Reveal key={q} delay={i * 50}>
                <details className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">
                    {q}
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-ink-200 text-ink-500 transition-transform duration-300 group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 max-w-2xl text-ink-500">{a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 py-24">
        <Reveal>
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[36px] bg-ink-950 px-8 py-16 text-center text-white sm:px-16">
            <div aria-hidden className="absolute -right-24 -top-24 h-80 w-80 rounded-full border-[40px] border-saffron-400/10" />
            <div aria-hidden className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-saffron-500/15 blur-3xl" />
            <h2 className="relative font-display text-4xl font-semibold tracking-tight sm:text-6xl">Bill your first piece today.</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-lg text-ink-200">Set the morning rate, scan a tag, print two copies. Your free trial includes every module.</p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className="btn-gold px-6 py-3.5 text-base">Start free trial</Link>
              <Link href="/login" className="btn border border-white/20 px-6 py-3.5 text-base text-white hover:bg-white/10">Try the demo shop</Link>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-ink-100">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-10 text-sm text-ink-400">
          <div className="flex items-center gap-4"><Logo /><span>Gold jewellery software</span></div>
          <div className="flex gap-6">
            <Link href="/features" className="hover:text-ink-800">Features</Link>
            <a href="#modules" className="hover:text-ink-800">Modules</a>
            <a href="#pricing" className="hover:text-ink-800">Pricing</a>
            <a href="#faq" className="hover:text-ink-800">FAQ</a>
            <Link href="/login" className="hover:text-ink-800">Sign in</Link>
          </div>
          <span>© {new Date().getFullYear()} Ornamo</span>
        </div>
      </footer>
    </div>
  );
}
