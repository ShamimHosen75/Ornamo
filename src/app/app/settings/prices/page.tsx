import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { currentRates } from "@/lib/rates";
import { dateTime, GRAMS_PER_VORI, KARATS, karatLabel } from "@/lib/format";
import { addDays, dhakaToday, dayStart, ymdOf } from "@/lib/dates";
import { Card, PageHeader } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { SettingsTabs } from "../tabs";
import { saveRates } from "../actions";

export default async function PricesPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { welcome } = await searchParams;
  const { user, shopId } = await requireUser("dashboard.view");
  const rates = await currentRates(shopId);
  const history = await db.goldRate.findMany({
    where: { shopId, karat: "K22", createdAt: { gte: dayStart(addDays(dhakaToday(), -29)) } },
    orderBy: { createdAt: "asc" },
  });
  const pts = history.map((h) => ({ d: ymdOf(h.createdAt), v: h.sellRate }));
  const min = Math.min(...pts.map((p) => p.v)), max = Math.max(...pts.map((p) => p.v));
  const path = pts.map((p, i) => `${i ? "L" : "M"}${(i / Math.max(pts.length - 1, 1)) * 100},${40 - ((p.v - min) / Math.max(max - min, 1)) * 36 - 2}`).join(" ");
  const canEdit = can(user, "prices.edit");

  return (
    <>
      <PageHeader title="Settings" subtitle="Set today's rate once in the morning. Every new sale, tag price and old gold quote uses it." />
      <SettingsTabs active="/app/settings/prices" />
      {welcome && <div className="mb-6 rounded-xl bg-saffron-100 px-4 py-3 text-sm text-saffron-900">Welcome to Ornamo. Start by entering today&apos;s gold rates below. Then add your first product.</div>}
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card title="Today's rates (৳ per gram)">
          <ActionForm action={saveRates} resetOnOk={false}>
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Karat</th><th className="num">Sell /g</th><th className="num">Buy /g (old gold)</th><th className="num">Sell per vori</th><th>Last changed</th></tr></thead>
                <tbody>
                  {KARATS.map((k) => (
                    <tr key={k}>
                      <td className="font-semibold">{karatLabel[k]}</td>
                      <td className="w-40"><input name={`sell_${k}`} type="number" step="any" min="0" defaultValue={rates[k].sellRate || ""} disabled={!canEdit} className="input text-right" /></td>
                      <td className="w-40"><input name={`buy_${k}`} type="number" step="any" min="0" defaultValue={rates[k].buyRate || ""} disabled={!canEdit} className="input text-right" /></td>
                      <td className="num text-ink-500">৳{Math.round(rates[k].sellRate * GRAMS_PER_VORI).toLocaleString("en-IN")}</td>
                      <td className="text-xs text-ink-400">{rates[k].updatedAt ? dateTime(rates[k].updatedAt!) : "Never"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {canEdit && <div className="mt-4 flex justify-end"><SubmitButton className="btn-gold">Publish rates</SubmitButton></div>}
          </ActionForm>
        </Card>
        <Card title="22K sell rate, last 30 days">
          {pts.length > 1 ? (
            <>
              <svg viewBox="0 0 100 40" className="h-40 w-full" preserveAspectRatio="none">
                <defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#e6a531" stopOpacity=".35" /><stop offset="1" stopColor="#e6a531" stopOpacity="0" /></linearGradient></defs>
                <path d={`${path} L100,40 L0,40 Z`} fill="url(#g)" />
                <path d={path} fill="none" stroke="#b06a15" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="mt-2 flex justify-between text-xs text-ink-400"><span>Low ৳{min.toLocaleString("en-IN")}</span><span>High ৳{max.toLocaleString("en-IN")}</span></div>
            </>
          ) : <p className="text-sm text-ink-400">History appears after a few days of rate updates.</p>}
        </Card>
      </div>
    </>
  );
}
