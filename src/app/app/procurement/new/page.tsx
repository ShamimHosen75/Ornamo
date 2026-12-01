import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { currentRates } from "@/lib/rates";
import { PageHeader } from "@/components/ui";
import { PurchaseForm } from "./PurchaseForm";

export default async function NewPurchasePage() {
  const { shopId } = await requireUser("procurement.manage");
  const [suppliers, categories, methods, rates] = await Promise.all([
    db.party.findMany({ where: { shopId, type: "SUPPLIER" }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.category.findMany({ where: { shopId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.paymentMethod.findMany({ where: { shopId, active: true }, select: { id: true, name: true } }),
    currentRates(shopId),
  ]);
  return (
    <>
      <PageHeader title="Receive stock" subtitle="Each row becomes a tagged product. Cost defaults to net weight × today's buy rate." />
      <PurchaseForm suppliers={suppliers} categories={categories} methods={methods} buyRates={Object.fromEntries(Object.values(rates).map((r) => [r.karat, r.buyRate]))} />
    </>
  );
}
