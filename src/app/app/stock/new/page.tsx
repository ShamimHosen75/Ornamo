import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { ItemForm } from "../ItemForm";
import { createItem } from "../actions";

export default async function NewItemPage({ searchParams }: { searchParams: Promise<{ opening?: string }> }) {
  const { opening } = await searchParams;
  const { shopId } = await requireUser("stock.edit");
  const [categories, suppliers] = await Promise.all([
    db.category.findMany({ where: { shopId }, orderBy: { name: "asc" } }),
    db.party.findMany({ where: { shopId, type: "SUPPLIER" }, orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <PageHeader title={opening ? "Add opening balance product" : "Add product"} subtitle="Each product gets the next running serial. Net weight is what the customer pays gold rate on." />
      <Card><ItemForm action={createItem} categories={categories} suppliers={suppliers} opening={opening === "1"} /></Card>
    </>
  );
}
