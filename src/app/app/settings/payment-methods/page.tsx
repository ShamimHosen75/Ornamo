import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { taka } from "@/lib/format";
import { Badge, Card, Field, PageHeader } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { SettingsTabs } from "../tabs";
import { addMethod, toggleMethod } from "../actions";

export default async function MethodsPage() {
  const { shopId } = await requireUser("settings.shop");
  const [methods, totals] = await Promise.all([
    db.paymentMethod.findMany({ where: { shopId }, orderBy: { name: "asc" } }),
    db.payment.groupBy({ by: ["methodId"], where: { shopId }, _sum: { amount: true }, _count: true }),
  ]);
  return (
    <>
      <PageHeader title="Settings" subtitle="The buttons your cashier sees when taking payment." />
      <SettingsTabs active="/app/settings/payment-methods" />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card title="Payment methods" bodyClass="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Name</th><th>Type</th><th className="num">Payments</th><th className="num">Received</th><th>Status</th><th /></tr></thead>
            <tbody>
              {methods.map((m) => {
                const t = totals.find((x) => x.methodId === m.id);
                return (
                  <tr key={m.id}>
                    <td className="font-medium">{m.name}</td>
                    <td className="text-ink-500">{{ CASH: "Cash", CARD: "Card", MOBILE: "Mobile banking", BANK: "Bank" }[m.kind]}</td>
                    <td className="num">{t?._count ?? 0}</td>
                    <td className="num">{taka(t?._sum.amount ?? 0)}</td>
                    <td>{m.active ? <Badge tone="mint">Active</Badge> : <Badge>Hidden</Badge>}</td>
                    <td className="text-right"><form action={toggleMethod.bind(null, m.id)}><button className="btn-ghost btn-sm">{m.active ? "Hide" : "Show"}</button></form></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
        <Card title="Add method">
          <ActionForm action={addMethod} className="space-y-3">
            <Field label="Name"><input name="name" required placeholder="Rocket, City Bank POS…" className="input" /></Field>
            <Field label="Type"><select name="kind" className="input"><option value="MOBILE">Mobile banking</option><option value="CARD">Card</option><option value="BANK">Bank</option><option value="CASH">Cash</option></select></Field>
            <SubmitButton className="btn-primary w-full">Add</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
