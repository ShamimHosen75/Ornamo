/** Small dependency-free SVG charts. */

export const BarChart = ({
  data,
  height = 180,
  format = (n: number) => n.toLocaleString("en-IN"),
}: {
  data: { label: string; value: number; sub?: number }[];
  height?: number;
  format?: (n: number) => string;
}) => {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 100 / data.length;
  return (
    <div>
      <div className="relative" style={{ height }}>
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <div key={g} className="absolute inset-x-0 border-t border-dashed border-ink-100" style={{ bottom: `${g * 100}%` }} />
        ))}
        <div className="absolute inset-0 flex items-end">
          {data.map((d, i) => (
            <div key={i} className="group relative flex h-full flex-col justify-end px-[3px]" style={{ width: `${w}%` }}>
              <div
                className="relative w-full rounded-t-md bg-ink-800 transition-colors group-hover:bg-saffron-400"
                style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 3 : 0 }}
              >
                {d.sub !== undefined && d.value > 0 && (
                  <div className="absolute inset-x-0 bottom-0 rounded-t-md bg-saffron-300/80" style={{ height: `${Math.min(d.sub / d.value, 1) * 100}%` }} />
                )}
              </div>
              <div className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-ink-950 px-2 py-1 text-[11px] text-white group-hover:block">
                {d.label}: {format(d.value)}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex">
        {data.map((d, i) => (
          <div key={i} className="truncate text-center text-[10px] text-ink-400" style={{ width: `${w}%` }}>
            {data.length > 16 ? (i % 3 === 0 ? d.label : "") : d.label}
          </div>
        ))}
      </div>
    </div>
  );
};

export const Meter = ({ label, value, max, right, tone = "ink" }: { label: string; value: number; max: number; right: string; tone?: "ink" | "gold" | "coral" | "mint" }) => {
  const color = { ink: "bg-ink-800", gold: "bg-saffron-400", coral: "bg-coral-500", mint: "bg-mint-500" }[tone];
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-ink-700">{label}</span>
        <span className="tabular-nums text-ink-500">{right}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-ink-50">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${max ? Math.min((value / max) * 100, 100) : 0}%` }} />
      </div>
    </div>
  );
};

export const Donut = ({ parts, size = 140 }: { parts: { label: string; value: number; color: string }[]; size?: number }) => {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const r = 15.9155;
  let offset = 25;
  return (
    <svg viewBox="0 0 42 42" width={size} height={size} className="-rotate-0">
      <circle cx="21" cy="21" r={r} fill="none" stroke="#f4f3f9" strokeWidth="6" />
      {parts.map((p) => {
        const pct = (p.value / total) * 100;
        const el = (
          <circle key={p.label} cx="21" cy="21" r={r} fill="none" stroke={p.color} strokeWidth="6" strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={offset}>
            <title>{p.label}</title>
          </circle>
        );
        offset -= pct;
        return el;
      })}
    </svg>
  );
};
