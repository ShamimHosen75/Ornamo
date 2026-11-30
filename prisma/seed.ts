/* Demo data: two shops (to show tenant isolation), 30 days of trading. */
import { PrismaClient, type Karat, type MakingType, type StockLocation } from "@prisma/client";
import bcrypt from "bcryptjs";
import { bootstrapShop } from "../src/lib/bootstrap";
import { collectDue, createSale } from "../src/lib/sales";
import { computeSale } from "../src/lib/pricing";

const db = new PrismaClient();

// Deterministic pseudo-random so the demo looks the same every time.
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)];
const between = (a: number, b: number) => a + rand() * (b - a);
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const DAY = 86400000;

const BASE_RATES: Record<Karat, [number, number]> = {
  K24: [13250, 12600],
  K22: [12150, 11450],
  K21: [11600, 10900],
  K18: [9950, 9300],
  TRADITIONAL: [8250, 7700],
  SILVER: [210, 180],
};

const PRODUCTS: { cat: string; names: string[]; karats: Karat[]; w: [number, number] }[] = [
  { cat: "RNG", names: ["Paisley ring", "Lotus band", "Twisted rope ring", "Signet ring", "Stacking ring"], karats: ["K22", "K21", "K18"], w: [2.2, 6] },
  { cat: "NCK", names: ["Kadam necklace", "Rani haar", "Choker set", "Jhumka necklace", "Layered chain set"], karats: ["K22", "K21"], w: [18, 48] },
  { cat: "BNG", names: ["Plain churi", "Filigree bangle", "Kangan pair", "Mina bangle"], karats: ["K22", "K21"], w: [11, 26] },
  { cat: "BRC", names: ["Link bracelet", "Charm bracelet", "Cuff bracelet"], karats: ["K22", "K18"], w: [6, 14] },
  { cat: "EAR", names: ["Jhumka", "Stud pair", "Chandbali", "Hoop pair", "Drop earrings"], karats: ["K22", "K21", "K18"], w: [3, 11] },
  { cat: "CHN", names: ["Box chain", "Rope chain", "Singapore chain", "Ball chain"], karats: ["K22", "K21", "K18"], w: [5, 16] },
  { cat: "PND", names: ["Allah pendant", "Heart pendant", "Leaf pendant", "Om pendant"], karats: ["K22", "K18"], w: [1.6, 5] },
  { cat: "NSP", names: ["Nose pin", "Nath"], karats: ["K22", "K18"], w: [0.4, 2.2] },
  { cat: "TKL", names: ["Tikli", "Matha patti"], karats: ["K22", "K21"], w: [4, 12] },
  { cat: "BAR", names: ["1 vori coin", "Half vori coin"], karats: ["K24"], w: [5.832, 11.664] },
];

const CUSTOMERS = [
  ["Farzana Akter", "01711-204518"], ["Mahmudul Hasan", "01819-336720"], ["Nusrat Jahan", "01912-118294"],
  ["Rafiq Uddin", "01556-402981"], ["Shirin Sultana", "01716-775302"], ["Tanvir Ahmed", "01818-660417"],
  ["Rumana Begum", "01713-908223"], ["Kamal Hossain", "01915-212093"], ["Sadia Islam", "01710-551824"],
  ["Habibur Rahman", "01817-430915"], ["Moushumi Das", "01914-627318"], ["Arif Chowdhury", "01712-389406"],
  ["Laila Parvin", "01819-012774"], ["Sohel Rana", "01558-743109"], ["Jannatul Ferdous", "01711-860342"],
  ["Abdul Karim", "01816-224597"], ["Priya Saha", "01913-509186"], ["Nazmul Haque", "01714-118630"],
  ["Ayesha Siddiqua", "01815-947203"], ["Mizanur Rahman", "01717-301458"],
] as const;

const SUPPLIERS = [
  ["Tanti Bazar Karigar House", "01711-990011"],
  ["Shankhari Gold Works", "01819-445566"],
  ["Chattogram Filigree Co.", "01913-778899"],
] as const;

const makeShop = async (name: string, slug: string, email: string, withHistory: boolean) => {
  const shop = await db.shop.create({
    data: {
      name,
      slug,
      phone: "01700-000000",
      address: withHistory ? "Shop 14, Level 2, Baitul Mukarram Jewellery Market, Dhaka 1000" : "Station Road, Rangpur",
      tradeLicense: "TRAD/DNCC/045812/2025",
      binNumber: "004512398-0101",
      vatPercent: 5,
      invoicePrefix: withHistory ? "NJ" : "RO",
      openingCash: 35000,
      plan: withHistory ? "BUSINESS" : "STARTER",
      trialEndsAt: withHistory ? null : new Date(Date.now() + 9 * DAY),
    },
  });
  await bootstrapShop(db, shop.id);
  const passwordHash = await bcrypt.hash("demo1234", 10);
  const owner = await db.user.create({ data: { shopId: shop.id, name: withHistory ? "Imran Hossain" : "Rupa Rani", email, passwordHash, role: "OWNER" } });
  if (withHistory) {
    const cashier = await db.user.create({ data: { shopId: shop.id, name: "Sumon Mia", email: "cashier@ornamo.demo", passwordHash, role: "CASHIER" } });
    return { shop, owner, cashier };
    await db.user.create({ data: { shopId: shop.id, name: "Nasima Khatun", email: "manager@ornamo.demo", passwordHash, role: "MANAGER" } });
  }
  return { shop, owner, cashier: owner };
};

const seedRates = async (shopId: string, days: number) => {
  for (let d = days; d >= 0; d--) {
    const drift = 1 + (days - d) * 0.0012 + between(-0.004, 0.004);
    const at = new Date(Date.now() - d * DAY - 2 * 3600000);
    await db.goldRate.createMany({
      data: (Object.keys(BASE_RATES) as Karat[]).map((k) => ({
        shopId,
        karat: k,
        sellRate: Math.round(BASE_RATES[k][0] * drift),
        buyRate: Math.round(BASE_RATES[k][1] * drift),
        createdAt: at,
      })),
    });
  }
};

const rateOn = (k: Karat, daysAgo: number) => Math.round(BASE_RATES[k][0] * (1 + (30 - daysAgo) * 0.0012));

async function main() {
  console.log("Clearing database…");
  await db.shop.deleteMany();

  const { shop, owner, cashier } = await makeShop("Noor Jewellers", "noor-jewellers", "owner@ornamo.demo", true);
  const shopId = shop.id;
  await seedRates(shopId, 30);

  const cats = await db.category.findMany({ where: { shopId } });
  const methods = await db.paymentMethod.findMany({ where: { shopId } });
  const method = (n: string) => methods.find((m) => m.name === n)!;

  const suppliers = [];
  for (const [n, p] of SUPPLIERS) suppliers.push(await db.party.create({ data: { shopId, type: "SUPPLIER", name: n, phone: p, address: "Dhaka" } }));

  const customers = [];
  for (const [n, p] of CUSTOMERS) customers.push(await db.party.create({ data: { shopId, name: n, phone: p, address: pick(["Mirpur", "Dhanmondi", "Uttara", "Old Dhaka", "Mohammadpur", "Badda"]) + ", Dhaka" } }));

  // Procurement batches create the stock.
  console.log("Stocking inventory…");
  let barcode = 100200;
  const allItems = [];
  for (let b = 0; b < 4; b++) {
    const supplier = suppliers[b % suppliers.length];
    const at = new Date(Date.now() - (40 - b * 3) * DAY);
    const purchase = await db.purchase.create({
      data: { shopId, number: `PO-${101 + b}`, supplierId: supplier.id, total: 0, paid: 0, createdAt: at, note: "Opening stock batch" },
    });
    let total = 0;
    for (let i = 0; i < 40; i++) {
      const p = pick(PRODUCTS);
      const k = pick(p.karats);
      const gross = p.cat === "BAR" ? pick([5.832, 11.664]) : r3(between(p.w[0], p.w[1]));
      const stone = p.cat === "BAR" || rand() > 0.25 ? 0 : r3(between(0.1, 0.8));
      const net = r3(gross - stone);
      const makingType: MakingType = p.cat === "BAR" ? "FLAT" : rand() > 0.8 ? "PERCENT" : "PER_GRAM";
      const makingCharge = makingType === "FLAT" ? 1500 : makingType === "PERCENT" ? pick([8, 10, 12]) : pick([450, 550, 650, 800]);
      const cost = Math.round(net * BASE_RATES[k][1] * 1.02);
      total += cost;
      const loc: StockLocation = rand() > 0.7 ? "VAULT" : "SHOWCASE";
      const item = await db.item.create({
        data: {
          shopId,
          barcode: `ORN${barcode++}`,
          name: `${k === "K24" ? "" : karatLabelShort(k) + " "}${pick(p.names)}`.trim(),
          categoryId: cats.find((c) => c.code === p.cat)!.id,
          karat: k,
          grossWeight: gross,
          stoneWeight: stone,
          netWeight: net,
          makingType,
          makingCharge,
          stoneValue: stone ? Math.round(stone * 4500) : 0,
          costPrice: cost,
          location: loc,
          supplierId: supplier.id,
          purchaseId: purchase.id,
          createdAt: at,
        },
      });
      await db.stockMovement.create({ data: { shopId, itemId: item.id, to: loc, note: `Received on ${purchase.number}`, byName: owner.name, createdAt: at } });
      allItems.push(item);
    }
    const paid = Math.round(total * (b === 3 ? 0.6 : 1));
    await db.purchase.update({ where: { id: purchase.id }, data: { total, paid } });
    await db.ledgerEntry.create({ data: { shopId, partyId: supplier.id, type: "CREDIT", amount: total, description: `Purchase ${purchase.number}`, purchaseId: purchase.id, createdAt: at } });
    await db.ledgerEntry.create({ data: { shopId, partyId: supplier.id, type: "DEBIT", amount: paid, description: `Paid for ${purchase.number}`, purchaseId: purchase.id, createdAt: at } });
  }

  // A couple of items out for repair / on personal hold.
  for (const [i, loc] of [[3, "REPAIR"], [7, "PERSONAL"], [11, "REPAIR"]] as const) {
    const it = allItems[i];
    await db.item.update({ where: { id: it.id }, data: { location: loc } });
    await db.stockMovement.create({ data: { shopId, itemId: it.id, from: it.location, to: loc, note: loc === "REPAIR" ? "Clasp loose, sent to karigar" : "Held for owner's family", byName: owner.name } });
    it.location = loc;
  }

  console.log("Recording 30 days of sales…");
  const available = allItems.filter((i) => i.location === "SHOWCASE" || i.location === "VAULT");
  for (let d = 29; d >= 0; d--) {
    const salesToday = Math.floor(between(1, 3.6));
    for (let s = 0; s < salesToday && available.length > 30; s++) {
      const n = rand() > 0.75 ? 2 : 1;
      const items = Array.from({ length: n }, () => available.splice(Math.floor(rand() * available.length), 1)[0]);
      const cust = rand() > 0.3 ? pick(customers) : null;
      const at = new Date(Date.now() - d * DAY - between(1, 8) * 3600000);
      const lines = items.map((it) => ({
        itemId: it.id,
        description: it.name,
        karat: it.karat,
        weight: it.netWeight,
        rate: rateOn(it.karat, d),
        makingType: it.makingType,
        makingCharge: it.makingCharge,
        stoneValue: it.stoneValue,
      }));
      let oldGold =
        rand() > 0.7
          ? [{ description: "Old bangle", karat: "K21" as Karat, weight: r3(between(4, 14)), deductionPct: pick([4, 6, 8]), rate: Math.round(BASE_RATES.K21[1]), isScrap: false }]
          : [];
      const discount = rand() > 0.7 ? pick([500, 1000, 2000]) : 0;
      if (computeSale({ lines, oldGold, discount, vatPercent: 5, payments: [] }).total < 5000) oldGold = [];
      const est = computeSale({ lines, oldGold, discount, vatPercent: 5, payments: [] }).total;
      const leaveDue = cust && rand() > 0.6;
      const payable = Math.max(Math.floor(leaveDue ? est * between(0.55, 0.85) : est), 0);
      const split = rand();
      const nonCash = Math.round(payable * 0.5);
      const payments =
        payable <= 0
          ? []
          : split > 0.6
            ? [{ methodId: method(pick(["bKash", "Card", "Nagad"])).id, amount: nonCash, reference: `TX${Math.floor(rand() * 1e8)}` }, { methodId: method("Cash").id, amount: Math.ceil((payable - nonCash) / 1000) * 1000 }]
            : split > 0.4
              ? [{ methodId: method("Card").id, amount: leaveDue ? payable : est, reference: `****${Math.floor(between(1000, 9999))}` }]
              : [{ methodId: method("Cash").id, amount: leaveDue ? payable : Math.ceil(payable / 500) * 500 }];
      await db.$transaction((tx) =>
        createSale(tx, {
          shopId,
          userId: s % 2 ? cashier.id : owner.id,
          userName: s % 2 ? cashier.name : owner.name,
          at,
          input: {
            partyId: cust?.id ?? null,
            customerName: cust?.name ?? "Walk-in customer",
            customerPhone: cust?.phone ?? null,
            lines,
            oldGold,
            discount,
            payments,
            note: null,
          },
        }),
      );
    }
    // Some due collections.
    if (d % 6 === 0 && d > 0) {
      const debtor = pick(customers);
      const bal = await db.ledgerEntry.groupBy({ by: ["type"], where: { partyId: debtor.id }, _sum: { amount: true } });
      const owed = (bal.find((b) => b.type === "DEBIT")?._sum.amount ?? 0) - (bal.find((b) => b.type === "CREDIT")?._sum.amount ?? 0);
      if (owed > 1000)
        await collectDue(db, { shopId, partyId: debtor.id, methodId: method("bKash").id, amount: Math.round(owed * 0.5), reference: "Part payment", at: new Date(Date.now() - d * DAY) });
    }
    // Cash goes to the bank every few days, as it would in a real shop.
    if (d % 3 === 0) {
      const dayEnd = new Date(Date.now() - d * DAY);
      const cashIn = await db.payment.aggregate({ where: { shopId, kind: "CASH", createdAt: { lt: dayEnd } }, _sum: { amount: true } });
      const cashOut = await db.expense.aggregate({ where: { shopId, kind: "CASH", createdAt: { lt: dayEnd } }, _sum: { amount: true } });
      const drawer = 35000 + (cashIn._sum.amount ?? 0) - (cashOut._sum.amount ?? 0);
      if (drawer > 120000)
        await db.expense.create({ data: { shopId, category: "Bank deposit", note: "Cash deposited to Islami Bank", amount: Math.floor((drawer - 80000) / 1000) * 1000, createdAt: new Date(dayEnd.getTime() - 3600000) } });
    }
    // Daily expenses.
    if (rand() > 0.35)
      await db.expense.create({
        data: { shopId, category: pick(["Staff lunch", "Electricity", "Polish & cleaning", "Courier", "Tea & snacks", "Packaging"]), amount: Math.round(between(150, 2500)), createdAt: new Date(Date.now() - d * DAY - 3 * 3600000) },
      });
  }
  await db.expense.create({ data: { shopId, category: "Shop rent", amount: 45000, kind: "BANK", createdAt: new Date(Date.now() - 25 * DAY) } });

  console.log("Repairs and custom orders…");
  const statuses = ["RECEIVED", "IN_PROGRESS", "IN_PROGRESS", "READY", "READY", "DELIVERED", "DELIVERED", "DELIVERED"] as const;
  const REPAIR_ITEMS = [["22K chain", "Re-solder broken link"], ["21K bangle", "Fix bangle crack"], ["Jhumka pair", "New hook for jhumka"], ["18K ring", "Resize ring to 16"], ["Necklace", "Replace lost stone"], ["22K chain", "Lengthen chain by 2 inches"], ["Bracelet", "Polish and rhodium"], ["Nose pin", "Replace screw back"], ["21K bangle", "Polish and rhodium"]];
  for (let i = 0; i < 12; i++) {
    const c = pick(customers);
    const custom = i >= 9;
    const status = custom ? (i === 11 ? "IN_PROGRESS" : "RECEIVED") : statuses[i % statuses.length];
    const created = new Date(Date.now() - between(1, 20) * DAY);
    await db.repairOrder.create({
      data: {
        shopId,
        number: `RP-${101 + i}`,
        kind: custom ? "CUSTOM" : "REPAIR",
        partyId: c.id,
        customerName: c.name,
        customerPhone: c.phone,
        itemDescription: custom ? pick(["22K wedding set to design", "Name pendant (Arabic)", "Baby bala pair"]) : REPAIR_ITEMS[i % REPAIR_ITEMS.length][0],
        karat: pick(["K22", "K21", "K18"] as const),
        weightIn: r3(between(2, 20)),
        work: custom ? "Make to customer sketch, 22K" : REPAIR_ITEMS[i % REPAIR_ITEMS.length][1],
        estimate: custom ? Math.round(between(60000, 180000)) : Math.round(between(500, 3500)),
        advance: custom ? Math.round(between(20000, 50000)) : rand() > 0.5 ? 500 : 0,
        status,
        dueDate: new Date(created.getTime() + between(3, 14) * DAY),
        deliveredAt: status === "DELIVERED" ? new Date(created.getTime() + 5 * DAY) : null,
        finalCharge: status === "DELIVERED" ? Math.round(between(600, 3000)) : null,
        createdAt: created,
      },
    });
  }
  await db.shop.update({ where: { id: shopId }, data: { repairSeq: 112, purchaseSeq: 103 } });

  // Second tenant: proves shops can't see each other's books.
  console.log("Second demo shop…");
  const other = await makeShop("Rupali Ornaments", "rupali-ornaments", "rupali@ornamo.demo", false);
  await seedRates(other.shop.id, 2);
  const ocats = await db.category.findMany({ where: { shopId: other.shop.id } });
  for (let i = 0; i < 8; i++) {
    await db.item.create({
      data: {
        shopId: other.shop.id,
        barcode: `RUP${5000 + i}`,
        name: `22K ${pick(PRODUCTS[i % PRODUCTS.length].names)}`,
        categoryId: ocats[i % ocats.length].id,
        karat: "K22",
        grossWeight: r3(between(3, 15)),
        netWeight: r3(between(3, 15)),
        makingCharge: 600,
      },
    });
  }

  const count = await db.invoice.count({ where: { shopId } });
  console.log(`Done. ${count} invoices, ${allItems.length} items. Log in as owner@ornamo.demo / demo1234`);
}

function karatLabelShort(k: Karat) {
  return { K24: "24K", K22: "22K", K21: "21K", K18: "18K", TRADITIONAL: "Trad.", SILVER: "Silver" }[k];
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
