import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { currentRates } from "@/lib/rates";
import { PosClient } from "./PosClient";

export default async function PosPage() {
  const { shop, shopId } = await requireUser();
  const [rates, methods] = await Promise.all([
    currentRates(shopId),
    db.paymentMethod.findMany({ where: { shopId, active: true }, orderBy: { name: "asc" } }),
  ]);
  const order = { CASH: 0, CARD: 1, MOBILE: 2, BANK: 3 };
  return (
    <PosClient
      vatPercent={shop.vatPercent}
      rates={Object.fromEntries(Object.values(rates).map((r) => [r.karat, { sell: r.sellRate, buy: r.buyRate }]))}
      methods={methods.sort((a, b) => order[a.kind] - order[b.kind]).map((m) => ({ id: m.id, name: m.name, kind: m.kind }))}
    />
  );
}
