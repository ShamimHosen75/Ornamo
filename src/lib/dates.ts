// Shop days follow Asia/Dhaka (UTC+6, no DST).
const OFFSET_MS = 6 * 60 * 60 * 1000;

export const dhakaToday = () => new Date(Date.now() + OFFSET_MS).toISOString().slice(0, 10);

export const dayStart = (ymd: string) => new Date(new Date(`${ymd}T00:00:00Z`).getTime() - OFFSET_MS);

export const dayEnd = (ymd: string) => new Date(dayStart(ymd).getTime() + 24 * 60 * 60 * 1000);

export const ymdOf = (d: Date) => new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 10);

export const addDays = (ymd: string, n: number) => ymdOf(new Date(dayStart(ymd).getTime() + n * 86400000 + 1));

/** Parse ?from=&to= search params into a date range, defaulting to today. */
export const rangeFromParams = (sp: { from?: string; to?: string }, defaultDays = 0) => {
  const valid = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
  const to = valid(sp.to) ?? dhakaToday();
  const from = valid(sp.from) ?? addDays(to, -defaultDays);
  return { from, to, gte: dayStart(from), lt: dayEnd(to) };
};
