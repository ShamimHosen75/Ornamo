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
};

export type PricedLine = SaleLineInput & {
  goldValue: number;
  makingValue: number;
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
  return { ...line, stoneValue, goldValue, makingValue, amount: round2(goldValue + makingValue + stoneValue) };
};

export type OldGoldInput = { weight: number; rate: number; deductionPct: number };

export const priceOldGold = (g: OldGoldInput) =>
  round2(g.weight * (1 - g.deductionPct / 100) * g.rate);

export type SaleTotalsInput = {
  lines: SaleLineInput[];
  oldGold: OldGoldInput[];
  discount: number;
  vatPercent: number;
  payments: number[];
};

export type SaleTotals = {
  lines: PricedLine[];
  goldValue: number;
  makingTotal: number;
  stoneTotal: number;
  subtotal: number;
  discount: number;
  vatAmount: number;
  oldGoldValue: number;
  total: number; // what the customer owes after old gold
  paid: number;
  due: number; // positive = customer still owes
  change: number; // positive = return to customer
};

/**
 * VAT is charged on (gold + making + stone − discount). Old gold is then
 * deducted from the VAT-inclusive amount, matching how Bangladeshi
 * counters exchange gold after the sale value is known.
 */
export const computeSale = (input: SaleTotalsInput): SaleTotals => {
  const lines = input.lines.map(priceLine);
  const goldValue = round2(lines.reduce((s, l) => s + l.goldValue, 0));
  const makingTotal = round2(lines.reduce((s, l) => s + l.makingValue, 0));
  const stoneTotal = round2(lines.reduce((s, l) => s + (l.stoneValue ?? 0), 0));
  const subtotal = round2(goldValue + makingTotal + stoneTotal);
  const discount = round2(Math.min(Math.max(input.discount, 0), subtotal));
  const vatAmount = round2(((subtotal - discount) * input.vatPercent) / 100);
  const oldGoldValue = round2(input.oldGold.reduce((s, g) => s + priceOldGold(g), 0));
  const total = round2(subtotal - discount + vatAmount - oldGoldValue);
  const paid = round2(input.payments.reduce((s, p) => s + p, 0));
  const balance = round2(total - paid);
  return {
    lines,
    goldValue,
    makingTotal,
    stoneTotal,
    subtotal,
    discount,
    vatAmount,
    oldGoldValue,
    total,
    paid,
    due: balance > 0 ? balance : 0,
    change: balance < 0 ? -balance : 0,
  };
};
