# Ornamo

Gold jewellery shop management software for Bangladeshi jewellers. Ornamo runs the counter: weight-based billing with barcode scanning, old gold exchange, karat-wise stock, the vault, repairs, customer and supplier ledgers, dues, the daily cash book and reports. Each shop is a separate tenant.

## Modules

| Module | Where | What it does |
| --- | --- | --- |
| Sales | `/app/pos`, `/app/sales`, `/app/sales/drafts`, `/app/sales/bookings` | Scan a tag, serial or name; quick-add customer; sale date (with permission); per line weight × rate + making (per gram, flat or %) + stone, atha and mina, line discount and a VAT switch; card charge with exact "Rest" gross-up; round-off; drafts; bookings that reserve pieces against an advance and a delivery date; old/scrap gold exchange, split payment across cash/card/bKash/Nagad/bank, due on the customer's ledger, customer and shop copy invoices with barcode |
| Procurement | `/app/procurement` | Receive stock from a supplier, from own gold remade, or bought from a customer. Rows get running serials and wait for approval; gram and vori totals, status filter, printable receipt |
| Products & karat-wise stock | `/app/stock`, `/app/stock/sold`, `/app/stock/karat`, `/app/stock/transfer` | Serial-numbered products with gross/stone/atha/mina/net weight; approve by serial range; category, sub category, karat, location and status filters; CSV, Excel and print/PDF export; opening balance products; sold products; weight transfer between pieces; stock by karat × location, fine-gold equivalent, vori-ana-rati |
| Vault | `/app/vault` | What's in the vault, bulk in/out by scanning tags, today's vault log |
| Transfers | `/app/transfers` | Every move between showcase, vault, repair and personal, with who and why |
| Repairs & orders | `/app/repairs` | Repair slips and custom orders on a board (received → bench → ready → delivered) with weight in/out, advance and balance |
| Customers / Suppliers | `/app/customers`, `/app/suppliers` | Ledger with running balance, collect/pay, printable statement |
| Dues | `/app/dues` | Everyone who owes the shop, age of the oldest unpaid bill, collect inline |
| Cash book | `/app/cashbook` | Day book: sales, received, due, expenses, cash drawer reconciliation (opening + cash in − cash out = cash in hand), non-cash receipts, own/scrap gold taken; expenses; payments by method; card payments with the surcharge split out; due payments |
| Reports | `/app/reports` | Daily sales, by karat/category/method/staff, bill breakdown, margin, top customers, CSV export |
| Price setting | `/app/settings/prices` | Morning sell/buy rate per karat with 30-day history; the top bar ticker shows live rates |
| Settings | `/app/settings`, `/app/settings/users`, `/app/settings/roles` | Software setup (card charge %, rounding, default making, invoice note), shop profile, English/বাংলা per user, users (add, edit, disable, reset password), custom roles from a permission matrix, categories and sub categories, payment methods, subscription plan |

The sidebar collapses to icons, filters itself by the user's permissions, and has a menu search (Ctrl K). `/features` walks through the product in five sections using screenshots from the demo shop. The landing page at `/` has scroll-reveal animations, a self-playing counter demo, pricing with a monthly/yearly toggle, FAQ and placeholder testimonials.

## Stack

Next.js 15 (App Router, server actions) · React 19 · TypeScript · Tailwind CSS 3 · Prisma 6 + PostgreSQL · JWT session cookie (jose) · Vitest.

## Run it locally

```bash
cp .env.example .env              # set DATABASE_URL and AUTH_SECRET
docker compose up -d              # or use any Postgres 14+
npm install
npx prisma migrate deploy
npm run db:seed                   # demo data: 2 shops, 30 days of trading
npm run dev                       # http://localhost:3000
```

Demo logins (password `demo1234` for all):

- `owner@ornamo.demo`: Noor Jewellers, owner
- `manager@ornamo.demo`, `cashier@ornamo.demo`: same shop, lower roles (the cashier uses Bangla)
- `salesman@ornamo.demo`: same shop, custom "Senior salesman" role
- `rupali@ornamo.demo`: a second shop, to see that tenants can't see each other

## How the money works

All pricing lives in `src/lib/pricing.ts` and is unit tested (`npm test`). The POS screen uses it for the live preview; the server recomputes everything in `src/lib/sales.ts` and never trusts client totals.

```
line     = net weight × rate + making + stone + atha + mina − line discount
subtotal = Σ lines
VAT      = VAT% of the VAT-able lines, after their share of the bill discount
old gold = weight × (1 − purity cut%) × buy rate
card fee = card amount × pct / (100 + pct)      (the swipe includes the fee)
total    = subtotal − discount + VAT − old gold + card fee, rounded if the shop rounds
due      = total − paid − booking advance   (overpayment in cash is returned as change)
```

Customer and supplier balances come from `LedgerEntry` rows (debit − credit), so a sale on credit, a later bKash part payment and a repair advance all show on one running ledger.

Permissions live in `src/lib/permissions.ts`. The owner has all of them; managers and cashiers have defaults; a custom role carries its own list. Pages and actions call `requireUser("<permission>")`.

## Multi-tenancy

Every business table carries `shopId`. `requireUser()` in `src/lib/auth.ts` resolves the signed-in user and shop, and every query and action filters by that `shopId`. Records looked up by id are fetched with `{ id, shopId }`, so another shop's ids return 404.

## Not done yet

- Subscription billing is stubbed: choosing a plan records it directly.
- Multi-branch (the "Chain" plan) and SMS receipts are listed on pricing but not built.
- Landing page testimonials, shop names in the logo strip and prices are placeholders.
