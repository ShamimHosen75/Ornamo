import type { Karat, StockLocation } from "@prisma/client";

export const taka = (n: number, opts: { symbol?: boolean } = {}) => {
  const v = n || 0;
  const s = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(v));
  const sign = v < -0.004 ? "−" : "";
  return opts.symbol === false ? `${sign}${s}` : `${sign}৳${s}`;
};

export const grams = (n: number) => `${(n || 0).toFixed(3)} g`;

// Traditional Bangladeshi weight: 1 vori = 16 ana, 1 ana = 6 rati, 1 rati = 10 point.
export const GRAMS_PER_VORI = 11.664;

export const toVori = (g: number) => {
  let points = Math.round((g / GRAMS_PER_VORI) * 16 * 6 * 10);
  const vori = Math.floor(points / 960);
  points -= vori * 960;
  const ana = Math.floor(points / 60);
  points -= ana * 60;
  const rati = Math.floor(points / 10);
  points -= rati * 10;
  return { vori, ana, rati, point: points };
};

export const voriLabel = (g: number) => {
  const v = toVori(g);
  return `${v.vori}v ${v.ana}a ${v.rati}r ${v.point}p`;
};

export const KARATS: Karat[] = ["K24", "K22", "K21", "K18", "TRADITIONAL", "SILVER"];

export const karatLabel: Record<Karat, string> = {
  K24: "24K",
  K22: "22K",
  K21: "21K",
  K18: "18K",
  TRADITIONAL: "Traditional",
  SILVER: "Silver",
};

export const LOCATIONS: StockLocation[] = ["VAULT", "SHOWCASE", "REPAIR", "PERSONAL", "SOLD"];

export const locationLabel: Record<StockLocation, string> = {
  VAULT: "Vault",
  SHOWCASE: "Showcase",
  REPAIR: "At repair",
  PERSONAL: "Personal",
  BOOKED: "Booked",
  SOLD: "Sold",
  MERGED: "Merged",
};

export const dateTime = (d: Date | string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }).format(new Date(d));

export const dateOnly = (d: Date | string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" }).format(new Date(d));
