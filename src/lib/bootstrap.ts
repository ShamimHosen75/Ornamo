import type { Prisma, PrismaClient } from "@prisma/client";

type Tx = Prisma.TransactionClient | PrismaClient;

export const DEFAULT_CATEGORIES = [
  ["Ring", "RNG"],
  ["Necklace", "NCK"],
  ["Bangle", "BNG"],
  ["Bracelet", "BRC"],
  ["Earring", "EAR"],
  ["Chain", "CHN"],
  ["Pendant", "PND"],
  ["Nose pin", "NSP"],
  ["Tikli", "TKL"],
  ["Coin & bar", "BAR"],
] as const;

export const DEFAULT_METHODS = [
  ["Cash", "CASH"],
  ["Card", "CARD"],
  ["bKash", "MOBILE"],
  ["Nagad", "MOBILE"],
  ["Bank transfer", "BANK"],
] as const;

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "shop";

/** Defaults every new shop starts with. */
export const bootstrapShop = async (tx: Tx, shopId: string) => {
  await tx.category.createMany({
    data: DEFAULT_CATEGORIES.map(([name, code]) => ({ shopId, name, code })),
  });
  await tx.paymentMethod.createMany({
    data: DEFAULT_METHODS.map(([name, kind]) => ({ shopId, name, kind })),
  });
};
