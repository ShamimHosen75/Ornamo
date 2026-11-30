import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { ItemForm } from "../ItemForm";
import { createItem } from "../actions";

export default async function NewItemPage() {
  const { shopId } = await requireUser(["OWNER", "MANAGER"]);
  const [categories, suppliers] = await Promise.all([
    db.category.findMany({ where: { shopId }, orderBy: { name: "asc" } }),
    db.party.findMany({ where: { shopId, type: "SUPPLIER" }, orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <PageHeader title="Add product" subtitle="Net weight is gross minus stones. That's the weight the customer pays gold rate on." />
      <Card><ItemForm action={createItem} categories={categories} suppliers={suppliers} /></Card>
    </>
  );
}
