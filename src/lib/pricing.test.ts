import { describe, expect, it } from "vitest";
import { cardChargeOf, computeSale, grossForCard, priceLine, priceOldGold } from "./pricing";

describe("priceLine", () => {
  it("charges making per gram", () => {
    const l = priceLine({ weight: 10, rate: 12000, makingType: "PER_GRAM", makingCharge: 600 });
    expect(l.goldValue).toBe(120000);
    expect(l.makingValue).toBe(6000);
    expect(l.amount).toBe(126000);
  });
  it("charges making as a percent of gold value", () => {
    const l = priceLine({ weight: 5, rate: 10000, makingType: "PERCENT", makingCharge: 8 });
    expect(l.makingValue).toBe(4000);
  });
  it("charges flat making and adds stones", () => {
    const l = priceLine({ weight: 2.5, rate: 11000, makingType: "FLAT", makingCharge: 3500, stoneValue: 1200 });
    expect(l.amount).toBe(27500 + 3500 + 1200);
  });
});

describe("priceOldGold", () => {
  it("applies the purity deduction", () => {
    expect(priceOldGold({ weight: 10, rate: 10000, deductionPct: 10 })).toBe(90000);
  });
});

describe("computeSale", () => {
  const base = {
    lines: [{ weight: 10, rate: 12000, makingType: "PER_GRAM" as const, makingCharge: 600 }],
    oldGold: [],
    discount: 1000,
    vatPercent: 5,
    payments: [],
  };

  it("applies VAT after discount", () => {
    const t = computeSale(base);
    expect(t.subtotal).toBe(126000);
    expect(t.vatAmount).toBe(6250);
    expect(t.total).toBe(131250);
    expect(t.due).toBe(131250);
  });

  it("deducts old gold and splits payments", () => {
    const t = computeSale({
      ...base,
      oldGold: [{ weight: 5, rate: 10000, deductionPct: 0 }],
      payments: [50000, 20000],
    });
    expect(t.oldGoldValue).toBe(50000);
    expect(t.total).toBe(81250);
    expect(t.paid).toBe(70000);
    expect(t.due).toBe(11250);
    expect(t.change).toBe(0);
  });

  it("reports change when overpaid", () => {
    const t = computeSale({ ...base, discount: 0, vatPercent: 0, payments: [130000] });
    expect(t.due).toBe(0);
    expect(t.change).toBe(4000);
  });

  it("never lets discount exceed subtotal", () => {
    const t = computeSale({ ...base, discount: 999999, vatPercent: 0 });
    expect(t.total).toBe(0);
  });
});

describe("extras, line discount and VAT toggle", () => {
  it("adds atha and mina and takes off a line discount", () => {
    const l = priceLine({ weight: 2, rate: 10000, makingType: "FLAT", makingCharge: 1000, athaValue: 300, minaValue: 700, discount: 500 });
    expect(l.extrasValue).toBe(1000);
    expect(l.amount).toBe(20000 + 1000 + 1000 - 500);
  });
  it("skips VAT on lines marked VAT-free", () => {
    const t = computeSale({
      lines: [
        { weight: 1, rate: 10000, makingType: "FLAT", makingCharge: 0 },
        { weight: 1, rate: 10000, makingType: "FLAT", makingCharge: 0, vatApplies: false },
      ],
      oldGold: [], discount: 0, vatPercent: 5, payments: [],
    });
    expect(t.vatAmount).toBe(500);
  });
  it("shares the bill discount across VAT and non-VAT lines", () => {
    const t = computeSale({
      lines: [
        { weight: 1, rate: 10000, makingType: "FLAT", makingCharge: 0 },
        { weight: 1, rate: 10000, makingType: "FLAT", makingCharge: 0, vatApplies: false },
      ],
      oldGold: [], discount: 2000, vatPercent: 5, payments: [],
    });
    expect(t.vatAmount).toBe(450);
  });
});

describe("card surcharge, advance and rounding", () => {
  it("splits a gross card swipe into net and charge", () => {
    expect(grossForCard(10000, 2)).toBe(10200);
    expect(cardChargeOf(10200, 2)).toBe(200);
  });
  it("adds the surcharge to the total and counts the advance as paid", () => {
    const t = computeSale({
      lines: [{ weight: 1, rate: 10000, makingType: "FLAT", makingCharge: 0 }],
      oldGold: [], discount: 0, vatPercent: 0,
      payments: [5100], paymentCharge: 100, advance: 5000,
    });
    expect(t.total).toBe(10100);
    expect(t.paid).toBe(10100);
    expect(t.due).toBe(0);
  });
  it("rounds the payable to the nearest taka", () => {
    const t = computeSale({
      lines: [{ weight: 1.2345, rate: 10000, makingType: "FLAT", makingCharge: 0 }],
      oldGold: [], discount: 0, vatPercent: 5, payments: [], roundTotals: true,
    });
    expect(t.total).toBe(12962);
    expect(t.roundOff).toBe(-0.25);
  });
});
