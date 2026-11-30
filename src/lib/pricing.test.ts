import { describe, expect, it } from "vitest";
import { computeSale, priceLine, priceOldGold } from "./pricing";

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
