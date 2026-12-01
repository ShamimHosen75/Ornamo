import { Check } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import { dateOnly } from "@/lib/format";
import { PageHeader } from "@/components/ui";
import { SettingsTabs } from "../tabs";
import { choosePlan } from "../actions";

export default async function SubscriptionPage() {
  const { user, shop } = await requireUser("settings.billing");
  return (
    <>
      <PageHeader title="Settings" subtitle={shop.trialEndsAt ? `Trial ends ${dateOnly(shop.trialEndsAt)}.` : "Your plan and billing."} />
      <SettingsTabs active="/app/settings/subscription" />
      <div className="grid gap-6 lg:grid-cols-3">
        {PLANS.map((p) => {
          const current = shop.plan === p.id && !(p.id === "STARTER" && shop.trialEndsAt);
          return (
            <div key={p.id} className={`card relative p-6 ${"popular" in p ? "ring-2 ring-saffron-400" : ""}`}>
              {"popular" in p && <span className="badge absolute -top-3 left-6 bg-saffron-400 text-ink-950">Most shops pick this</span>}
              <h3 className="font-display text-xl font-semibold">{p.name}</h3>
              <p className="text-sm text-ink-400">{p.tagline}</p>
              <div className="mt-4 font-display text-3xl font-semibold">৳{p.monthly.toLocaleString("en-IN")}<span className="text-sm font-normal text-ink-400"> /month</span></div>
              <ul className="mt-5 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-mint-500" />{f}</li>)}</ul>
              {user.role === "OWNER" && (
                <form action={choosePlan.bind(null, p.id)} className="mt-6">
                  <button disabled={current} className={current ? "btn-ghost w-full" : "btn-primary w-full"}>{current ? "Current plan" : `Switch to ${p.name}`}</button>
                </form>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-6 text-xs text-ink-400">Payment by bKash, card or bank transfer. Billing hooks are stubbed in this build: switching plans records the choice directly.</p>
    </>
  );
}
