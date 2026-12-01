import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { currentRates } from "@/lib/rates";
import { can } from "@/lib/permissions";
import { dhakaToday } from "@/lib/dates";
import { SalesTabs } from "../sales/SalesTabs";
import { PosClient, type InitialCart } from "./PosClient";

export default async function PosPage({ searchParams }: { searchParams: Promise<{ draft?: string }> }) {
  const { draft: draftId } = await searchParams;
  const { user, shop, shopId } = await requireUser("sales.create");
  const [rates, methods, draft] = await Promise.all([
    currentRates(shopId),
    db.paymentMethod.findMany({ where: { shopId, active: true }, orderBy: { name: "asc" } }),
    draftId ? db.saleDraft.findFirst({ where: { id: draftId, shopId, status: "OPEN" }, include: { party: true } }) : null,
  ]);
  const order = { CASH: 0, CARD: 1, MOBILE: 2, BANK: 3 };

  let initial: InitialCart | undefined;
  if (draft) {
    const p = draft.payload as unknown as InitialCart["cart"];
    // Refresh item details so a draft can't sell something that has since changed.
    const itemIds = p.lines.map((l) => l.itemId).filter((x): x is string => !!x);
    const items = await db.item.findMany({ where: { id: { in: itemIds }, shopId } });
    const lines = p.lines.filter((l) => !l.itemId || items.some((i) => i.id === l.itemId && (i.location !== "SOLD" && i.location !== "MERGED")));
    initial = {
      draft: { id: draft.id, number: draft.number, kind: draft.kind, advance: draft.advance, deliveryDate: draft.deliveryDate?.toISOString().slice(0, 10) ?? null },
      customer: draft.party ? { id: draft.party.id, name: draft.party.name, phone: draft.party.phone ?? "" } : { name: draft.customerName ?? "", phone: draft.customerPhone ?? "" },
      cart: { ...p, lines: lines.map((l) => ({ ...l, barcode: items.find((i) => i.id === l.itemId)?.barcode })) },
      dropped: p.lines.length - lines.length,
    };
  }

  return (
    <>
      <SalesTabs active="/app/pos" />
      <PosClient
        key={draft?.id ?? "new"}
        vatPercent={shop.vatPercent}
        cardChargePct={shop.cardChargePct}
        roundTotals={shop.roundTotals}
        defaultMaking={shop.defaultMaking}
        canBackdate={can(user, "sales.backdate")}
        today={dhakaToday()}
        rates={Object.fromEntries(Object.values(rates).map((r) => [r.karat, { sell: r.sellRate, buy: r.buyRate }]))}
        methods={methods.sort((a, b) => order[a.kind] - order[b.kind]).map((m) => ({ id: m.id, name: m.name, kind: m.kind }))}
        initial={initial}
      />
    </>
  );
}
