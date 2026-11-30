import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Badge, Card, Field, PageHeader } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { SettingsTabs } from "./tabs";
import { addCategory, addStaff, saveShop, toggleStaff } from "./actions";

export default async function SettingsPage() {
  const { user, shop, shopId } = await requireUser();
  const [staff, categories] = await Promise.all([
    db.user.findMany({ where: { shopId }, orderBy: { createdAt: "asc" } }),
    db.category.findMany({ where: { shopId }, orderBy: { name: "asc" }, include: { _count: { select: { items: true } } } }),
  ]);
  const owner = user.role === "OWNER";

  return (
    <>
      <PageHeader title="Settings" subtitle="Your shop's details, who can sign in, and how stock is grouped." />
      <SettingsTabs active="/app/settings" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Shop details">
          <ActionForm action={saveShop} resetOnOk={false} className="grid gap-3 sm:grid-cols-2">
            <fieldset disabled={!owner} className="contents">
              <Field label="Shop name" className="sm:col-span-2"><input name="name" defaultValue={shop.name} className="input" /></Field>
              <Field label="Phone"><input name="phone" defaultValue={shop.phone ?? ""} className="input" /></Field>
              <Field label="Trade licence"><input name="tradeLicense" defaultValue={shop.tradeLicense ?? ""} className="input" /></Field>
              <Field label="Address" className="sm:col-span-2"><input name="address" defaultValue={shop.address ?? ""} className="input" /></Field>
              <Field label="BIN (VAT reg.)"><input name="binNumber" defaultValue={shop.binNumber ?? ""} className="input" /></Field>
              <Field label="VAT %"><input name="vatPercent" type="number" step="any" defaultValue={shop.vatPercent} className="input" /></Field>
              <Field label="Invoice prefix"><input name="invoicePrefix" defaultValue={shop.invoicePrefix} className="input font-mono uppercase" /></Field>
              <Field label="Opening cash (৳)"><input name="openingCash" type="number" step="any" defaultValue={shop.openingCash} className="input" /></Field>
              {owner && <div className="sm:col-span-2 flex justify-end"><SubmitButton>Save</SubmitButton></div>}
            </fieldset>
          </ActionForm>
        </Card>

        <Card title="Staff">
          <ul className="mb-5 divide-y divide-ink-50">
            {staff.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <div className="text-sm font-medium">{s.name} {s.id === user.id && <span className="text-ink-400">(you)</span>}</div>
                  <div className="text-xs text-ink-400">{s.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={s.role === "OWNER" ? "gold" : s.role === "MANAGER" ? "ink" : "plain"}>{s.role.toLowerCase()}</Badge>
                  {owner && s.role !== "OWNER" && (
                    <form action={toggleStaff.bind(null, s.id)}>
                      <button className="btn-ghost btn-sm">{s.active ? "Disable" : "Enable"}</button>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {owner && (
            <ActionForm action={addStaff} className="grid gap-3 border-t border-ink-100 pt-4 sm:grid-cols-2">
              <Field label="Name"><input name="name" required className="input" /></Field>
              <Field label="Role"><select name="role" className="input"><option value="CASHIER">Cashier: sales only</option><option value="MANAGER">Manager: stock and rates</option></select></Field>
              <Field label="Email"><input name="email" type="email" required className="input" /></Field>
              <Field label="Temporary password"><input name="password" type="text" required minLength={8} className="input" /></Field>
              <div className="sm:col-span-2 flex justify-end"><SubmitButton className="btn-ghost">Add staff member</SubmitButton></div>
            </ActionForm>
          )}
        </Card>

        <Card title="Categories" className="xl:col-span-2">
          <div className="mb-4 flex flex-wrap gap-2">
            {categories.map((c) => <span key={c.id} className="rounded-xl border border-ink-100 bg-ink-50/50 px-3 py-1.5 text-sm">{c.name} <span className="font-mono text-xs text-ink-400">{c.code}</span> <span className="text-ink-400">· {c._count.items}</span></span>)}
          </div>
          <ActionForm action={addCategory} className="flex flex-wrap items-end gap-2">
            <Field label="Name"><input name="name" required className="input" placeholder="Anklet" /></Field>
            <Field label="Code"><input name="code" className="input w-24 font-mono uppercase" placeholder="ANK" /></Field>
            <SubmitButton className="btn-ghost">Add category</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
