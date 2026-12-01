import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { requireUser } from "@/lib/auth";
import { currentRates } from "@/lib/rates";
import { dateOnly, karatLabel } from "@/lib/format";
import { permissionsFor } from "@/lib/permissions";
import { logout } from "../(auth)/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, shop, shopId } = await requireUser();
  const rates = await currentRates(shopId);
  const list = Object.values(rates).filter((r) => r.sellRate > 0);
  const latest = list.reduce<Date | null>((d, r) => (r.updatedAt && (!d || r.updatedAt > d) ? r.updatedAt : d), null);
  const trialDays =
    shop.trialEndsAt && shop.plan === "STARTER" ? Math.ceil((shop.trialEndsAt.getTime() - Date.now()) / 86400000) : null;

  return (
    <div className="min-h-screen">
      <Sidebar shopName={shop.name} userName={user.name} role={user.customRole?.name ?? user.role} logout={logout} permissions={permissionsFor(user)} lang={user.language} />
      <div className="app-main transition-[padding] duration-200 lg:pl-64">
        <Topbar
          rates={list.map((r) => ({ label: karatLabel[r.karat], sell: r.sellRate }))}
          rateDate={latest ? dateOnly(latest) : null}
          trialDays={trialDays}
          lang={user.language}
        />
        <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
