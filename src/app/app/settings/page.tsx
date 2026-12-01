import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, Field, PageHeader } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { SettingsTabs } from "./tabs";
import { LanguagePicker } from "./LanguagePicker";
import { addCategory, saveSetup, saveShop } from "./actions";

export default async function SettingsPage() {
  const { user, shop, shopId } = await requireUser("settings.shop");
  const categories = await db.category.findMany({
    where: { shopId },
    orderBy: { name: "asc" },
    include: { _count: { select: { items: true, subItems: true } } },
  });
  const parents = categories.filter((c) => !c.parentId);

  return (
    <>
      <PageHeader title="Settings" subtitle="How the counter behaves, your shop's details, and how stock is grouped." />
      <SettingsTabs active="/app/settings" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Software setup">
          <ActionForm action={saveSetup} resetOnOk={false} className="grid gap-4 sm:grid-cols-2">
            <Field label="Card charge (%)">
              <input name="cardChargePct" type="number" step="0.01" min="0" max="10" defaultValue={shop.cardChargePct} className="input" />
              <span className="mt-1 block text-xs text-ink-400">Added on top when a customer pays by card. 0 to switch off.</span>
            </Field>
            <Field label="Default making (৳ per gram)">
              <input name="defaultMaking" type="number" step="any" min="0" defaultValue={shop.defaultMaking} className="input" />
              <span className="mt-1 block text-xs text-ink-400">Used for manual lines at the counter.</span>
            </Field>
            <label className="flex items-start gap-3 rounded-xl border border-ink-100 p-3 text-sm sm:col-span-2">
              <input type="checkbox" name="roundTotals" defaultChecked={shop.roundTotals} className="mt-0.5 accent-ink-900" />
              <span><b>Round bills to the nearest taka.</b> <span className="text-ink-500">The round-off shows as its own line on the invoice.</span></span>
            </label>
            <Field label="Note printed on every invoice" className="sm:col-span-2">
              <textarea name="receiptNote" rows={2} defaultValue={shop.receiptNote ?? ""} placeholder="e.g. Exchange within 7 days with this invoice. Gold weight checked in front of the customer." className="input" />
            </Field>
            <div className="flex justify-end sm:col-span-2"><SubmitButton>Save setup</SubmitButton></div>
          </ActionForm>
        </Card>

        <div className="space-y-6">
          <Card title="Language">
            <p className="mb-3 text-sm text-ink-500">Each person picks their own. Menus, the top bar and common buttons switch; invoices stay bilingual-friendly.</p>
            <LanguagePicker lang={user.language} />
          </Card>
          <Card title="Shop details">
            <ActionForm action={saveShop} resetOnOk={false} className="grid gap-3 sm:grid-cols-2">
              <Field label="Shop name" className="sm:col-span-2"><input name="name" defaultValue={shop.name} className="input" /></Field>
              <Field label="Phone"><input name="phone" defaultValue={shop.phone ?? ""} className="input" /></Field>
              <Field label="Trade licence"><input name="tradeLicense" defaultValue={shop.tradeLicense ?? ""} className="input" /></Field>
              <Field label="Address" className="sm:col-span-2"><input name="address" defaultValue={shop.address ?? ""} className="input" /></Field>
              <Field label="BIN (VAT reg.)"><input name="binNumber" defaultValue={shop.binNumber ?? ""} className="input" /></Field>
              <Field label="VAT %"><input name="vatPercent" type="number" step="any" defaultValue={shop.vatPercent} className="input" /></Field>
              <Field label="Invoice prefix"><input name="invoicePrefix" defaultValue={shop.invoicePrefix} className="input font-mono uppercase" /></Field>
              <Field label="Opening cash (৳)"><input name="openingCash" type="number" step="any" defaultValue={shop.openingCash} className="input" /></Field>
              <div className="flex justify-end sm:col-span-2"><SubmitButton>Save</SubmitButton></div>
            </ActionForm>
          </Card>
        </div>

        <Card title="Categories & sub categories" className="xl:col-span-2">
          <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {parents.map((p) => {
              const subs = categories.filter((c) => c.parentId === p.id);
              return (
                <div key={p.id} className="rounded-xl border border-ink-100 p-3">
                  <div className="flex items-baseline justify-between">
                    <span className="font-semibold">{p.name} <span className="font-mono text-xs text-ink-400">{p.code}</span></span>
                    <span className="text-xs text-ink-400">{p._count.items} pcs</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {subs.map((c) => <span key={c.id} className="rounded-lg bg-ink-50 px-2 py-0.5 text-xs">{c.name} <span className="text-ink-400">· {c._count.subItems}</span></span>)}
                    {!subs.length && <span className="text-xs text-ink-300">No sub categories</span>}
                  </div>
                </div>
              );
            })}
          </div>
          <ActionForm action={addCategory} className="flex flex-wrap items-end gap-2">
            <Field label="Name"><input name="name" required className="input" placeholder="Bridal bangle" /></Field>
            <Field label="Code"><input name="code" className="input w-24 font-mono uppercase" placeholder="BBG" /></Field>
            <Field label="Under">
              <select name="parentId" className="input">
                <option value="">— Main category —</option>
                {parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
            <SubmitButton className="btn-ghost">Add</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
