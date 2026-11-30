# Ornamo

Gold jewellery shop management software for Bangladeshi jewellers. Ornamo runs the counter: weight-based billing with barcode scanning, old gold exchange, karat-wise stock, the vault, repairs, customer and supplier ledgers, dues, the daily cash book and reports. Each shop is a separate tenant.

## Modules

| Module | Where | What it does |
| --- | --- | --- |
| Sales | `/app/pos`, `/app/sales` | Scan a tag or search, weight × rate + making (per gram, flat or %) + stones, discount, VAT, old/scrap gold exchange, split payment across cash/card/bKash/Nagad/bank, due on the customer's ledger, customer and shop copy invoices with barcode |
| Procurement | `/app/procurement` | Receive stock batches from a supplier. Each row becomes a tagged product; the supplier ledger is updated |
| Karat-wise stock | `/app/stock`, `/app/stock/karat` | Products with gross/stone/net weight, tag printing, movement history; stock by karat × location, fine-gold equivalent, vori-ana-rati |
| Vault | `/app/vault` | What's in the vault, bulk in/out by scanning tags, today's vault log |
| Transfers | `/app/transfers` | Every move between showcase, vault, repair and personal, with who and why |
| Repairs & orders | `/app/repairs` | Repair slips and custom orders on a board (received → bench → ready → delivered) with weight in/out, advance and balance |
| Customers / Suppliers | `/app/customers`, `/app/suppliers` | Ledger with running balance, collect/pay, printable statement |
| Dues | `/app/dues` | Everyone who owes the shop, age of the oldest unpaid bill, collect inline |
| Cash book | `/app/cashbook` | Day book: sales, received, due, expenses, cash drawer reconciliation (opening + cash in − cash out = cash in hand), non-cash receipts, own/scrap gold taken; expenses; payments by method |
| Reports | `/app/reports` | Daily sales, by karat/category/method/staff, bill breakdown, margin, top customers, CSV export |
| Price setting | `/app/settings/prices` | Morning sell/buy rate per karat with 30-day history; the top bar ticker shows live rates |
| Settings | `/app/settings` | Shop profile, VAT, invoice prefix, opening cash, staff with roles (owner/manager/cashier), categories, payment methods, subscription plan |

The landing page at `/` has scroll-reveal animations, a self-playing counter demo, pricing with a monthly/yearly toggle, FAQ and placeholder testimonials.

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
- `manager@ornamo.demo`, `cashier@ornamo.demo`: same shop, lower roles
- `rupali@ornamo.demo`: a second shop, to see that tenants can't see each other

## How the money works

All pricing lives in `src/lib/pricing.ts` and is unit tested (`npm test`). The POS screen uses it for the live preview; the server recomputes everything in `src/lib/sales.ts` and never trusts client totals.

```
line     = net weight × rate + making + stones
subtotal = Σ lines
VAT      = (subtotal − discount) × VAT%
old gold = weight × (1 − purity cut%) × buy rate
total    = subtotal − discount + VAT − old gold
due      = total − paid   (overpayment in cash is returned as change)
```

Customer and supplier balances come from `LedgerEntry` rows (debit − credit), so a sale on credit, a later bKash part payment and a repair advance all show on one running ledger.

## Multi-tenancy

Every business table carries `shopId`. `requireUser()` in `src/lib/auth.ts` resolves the signed-in user and shop, and every query and action filters by that `shopId`. Records looked up by id are fetched with `{ id, shopId }`, so another shop's ids return 404.

## Not done yet

- Subscription billing is stubbed: choosing a plan records it directly.
- Multi-branch (the "Chain" plan) and SMS receipts are listed on pricing but not built.
- Landing page testimonials, shop names in the logo strip and prices are placeholders.
