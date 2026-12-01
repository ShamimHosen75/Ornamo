// Pure pricing maths shared by the POS screen (client) and the sale action (server).
// The server always recomputes; the client copy is only for live display.

export type MakingType = "PER_GRAM" | "FLAT" | "PERCENT";

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export type SaleLineInput = {
  weight: number; // net grams billed
  rate: number; // BDT per gram
  makingType: MakingType;
  makingCharge: number; // per gram, flat, or percent of gold value
  stoneValue?: number;
  athaValue?: number; // lac / filling
  minaValue?: number; // enamel
  discount?: number; // line discount, BDT
  vatApplies?: boolean; // default true
};

export type PricedLine = SaleLineInput & {
  goldValue: number;
  makingValue: number;
  extrasValue: number;
  amount: number;
};

export const makingValueFor = (goldValue: number, weight: number, type: MakingType, charge: number) => {
  switch (type) {
    case "PER_GRAM":
      return round2(weight * charge);
    case "FLAT":
      return round2(charge);
    case "PERCENT":
      return round2((goldValue * charge) / 100);
  }
};

export const priceLine = (line: SaleLineInput): PricedLine => {
  const goldValue = round2(line.weight * line.rate);
  const makingValue = makingValueFor(goldValue, line.weight, line.makingType, line.makingCharge);
  const stoneValue = round2(line.stoneValue ?? 0);
  const extrasValue = round2(stoneValue + (line.athaValue ?? 0) + (line.minaValue ?? 0));
  const gross = goldValue + makingValue + extrasValue;
  const discount = round2(Math.min(Math.max(line.discount ?? 0, 0), gross));
  return { ...line, stoneValue, discount, goldValue, makingValue, extrasValue, amount: round2(gross - discount) };
};

export type OldGoldInput = { weight: number; rate: number; deductionPct: number };

export const priceOldGold = (g: OldGoldInput) =>
  round2(g.weight * (1 - g.deductionPct / 100) * g.rate);

/** Surcharge contained in a gross card swipe: gross = net × (1 + pct/100). */
export const cardChargeOf = (gross: number, pct: number) => (pct > 0 ? round2((gross * pct) / (100 + pct)) : 0);

/** Gross card amount needed so that `net` reaches the bill after the surcharge. */
export const grossForCard = (net: number, pct: number) => round2(net * (1 + pct / 100));

export type SaleTotalsInput = {
  lines: SaleLineInput[];
  oldGold: OldGoldInput[];
  discount: number;
  vatPercent: number;
  payments: number[]; // gross amounts received, card surcharge included
  paymentCharge?: number; // surcharge part of card payments
  advance?: number; // booking advance already received
  roundTotals?: boolean;
};

export type SaleTotals = {
  lines: PricedLine[];
  goldValue: number;
  makingTotal: number;
  stoneTotal: number;
  lineDiscounts: number;
  subtotal: number;
  discount: number;
  vatAmount: number;
  oldGoldValue: number;
  paymentCharge: number;
  roundOff: number;
  total: number; // what the customer owes after old gold
  paid: number;
  due: number; // positive = customer still owes
  change: number; // positive = return to customer
};

/**
 * VAT is charged on each VAT-able line after discounts (the bill discount is
 * shared across lines by value). Old gold comes off the VAT-inclusive amount,
 * then any card surcharge is added and the total is optionally rounded.
 */
export const computeSale = (input: SaleTotalsInput): SaleTotals => {
  const lines = input.lines.map(priceLine);
  const sum = (f: (l: PricedLine) => number) => round2(lines.reduce((s, l) => s + f(l), 0));
  const goldValue = sum((l) => l.goldValue);
  const makingTotal = sum((l) => l.makingValue);
  const stoneTotal = sum((l) => l.extrasValue);
  const lineDiscounts = sum((l) => l.discount ?? 0);
  const subtotal = sum((l) => l.amount);
  const discount = round2(Math.min(Math.max(input.discount, 0), subtotal));
  const vatLines = sum((l) => (l.vatApplies === false ? 0 : l.amount));
  const vatBase = subtotal > 0 ? vatLines - (discount * vatLines) / subtotal : 0;
  const vatAmount = round2((vatBase * input.vatPercent) / 100);
  const oldGoldValue = round2(input.oldGold.reduce((s, g) => s + priceOldGold(g), 0));
  const paymentCharge = round2(input.paymentCharge ?? 0);
  const raw = round2(subtotal - discount + vatAmount - oldGoldValue + paymentCharge);
  const total = input.roundTotals ? Math.round(raw) : raw;
  const roundOff = round2(total - raw);
  const paid = round2(input.payments.reduce((s, p) => s + p, 0) + (input.advance ?? 0));
  const balance = round2(total - paid);
  return {
    lines,
    goldValue,
    makingTotal,
    stoneTotal,
    lineDiscounts,
    subtotal,
    discount,
    vatAmount,
    oldGoldValue,
    paymentCharge,
    roundOff,
    total,
    paid,
    due: balance > 0 ? balance : 0,
    change: balance < 0 ? -balance : 0,
  };
};
