import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { Badge, Card, Field, PageHeader } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { SettingsTabs } from "../tabs";
import { addStaff, toggleStaff, updateStaff } from "../actions";

type Opt = { value: string; label: string };

const AccessSelect = ({ options, value, disabled }: { options: Opt[]; value?: string; disabled?: boolean }) => (
  <select name="access" defaultValue={value} disabled={disabled} className="input">
    {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>
);

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const { user, shopId } = await requireUser("settings.users");
  const [staff, roles] = await Promise.all([
    db.user.findMany({ where: { shopId }, orderBy: [{ active: "desc" }, { createdAt: "asc" }], include: { customRole: true } }),
    db.customRole.findMany({ where: { shopId }, orderBy: { name: "asc" } }),
  ]);
  const options: Opt[] = [
    { value: "CASHIER", label: "Cashier (built-in)" },
    { value: "MANAGER", label: "Manager (built-in)" },
    ...roles.map((r) => ({ value: `custom:${r.id}`, label: r.name })),
  ];
  const accessOf = (s: (typeof staff)[number]) => (s.customRoleId ? `custom:${s.customRoleId}` : s.role);
  const editing = staff.find((s) => s.id === edit);

  return (
    <>
      <PageHeader title="Settings" subtitle="Who can sign in, and what each person is allowed to do." />
      <SettingsTabs active="/app/settings/users" />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card title="Users" bodyClass="overflow-x-auto p-0">
          <table className="table">
            <thead><tr><th>Name</th><th>Email / phone</th><th>Role</th><th>Language</th><th>Last sign in</th><th>Status</th><th /></tr></thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id} className={s.active ? "" : "opacity-60"}>
                  <td className="font-medium">{s.name} {s.id === user.id && <span className="text-ink-400">(you)</span>}</td>
                  <td className="text-ink-500">{s.email}<div className="text-xs text-ink-400">{s.phone}</div></td>
                  <td>
                    {s.role === "OWNER" ? <Badge tone="gold">Owner</Badge> : s.customRole ? <Badge tone="ink">{s.customRole.name}</Badge> : <Badge>{s.role === "MANAGER" ? "Manager" : "Cashier"}</Badge>}
                  </td>
                  <td className="text-ink-500">{s.language === "BN" ? "বাংলা" : "English"}</td>
                  <td className="whitespace-nowrap text-xs text-ink-400">{s.lastLoginAt ? dateTime(s.lastLoginAt) : "Never"}</td>
                  <td>{s.active ? <span className="text-xs text-mint-600">Active</span> : <span className="text-xs text-coral-600">Disabled</span>}</td>
                  <td className="whitespace-nowrap text-right">
                    <a href={`/app/settings/users?edit=${s.id}`} className="btn-ghost btn-sm">Edit</a>
                    {s.role !== "OWNER" && s.id !== user.id && (
                      <form action={toggleStaff.bind(null, s.id)} className="ml-1 inline">
                        <button className="btn-ghost btn-sm">{s.active ? "Disable" : "Enable"}</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        {editing ? (
          <Card title={`Edit ${editing.name}`} actions={<a href="/app/settings/users" className="text-xs font-semibold text-ink-500">Close</a>}>
            <ActionForm key={editing.id} action={updateStaff.bind(null, editing.id)} resetOnOk={false} className="space-y-3">
              <Field label="Name"><input name="name" required defaultValue={editing.name} className="input" /></Field>
              <Field label="Email"><input name="email" type="email" required defaultValue={editing.email} className="input" /></Field>
              <Field label="Phone"><input name="phone" defaultValue={editing.phone ?? ""} className="input" /></Field>
              <Field label="Role">
                {editing.role === "OWNER" || editing.id === user.id ? (
                  <>
                    <input type="hidden" name="access" value={accessOf(editing)} />
                    <p className="text-sm text-ink-500">{editing.role === "OWNER" ? "The owner always has every permission." : "You can't change your own role."}</p>
                  </>
                ) : (
                  <AccessSelect options={options} value={accessOf(editing)} />
                )}
              </Field>
              <Field label="New password"><input name="password" type="text" minLength={8} placeholder="Leave blank to keep" className="input" /></Field>
              <SubmitButton className="btn-primary w-full">Save changes</SubmitButton>
            </ActionForm>
          </Card>
        ) : (
          <Card title="Add a user">
            <ActionForm action={addStaff} className="space-y-3">
              <Field label="Name"><input name="name" required className="input" /></Field>
              <Field label="Email"><input name="email" type="email" required className="input" /></Field>
              <Field label="Phone"><input name="phone" className="input" /></Field>
              <Field label="Role"><AccessSelect options={options} value="CASHIER" /></Field>
              <Field label="Temporary password"><input name="password" type="text" required minLength={8} className="input" /></Field>
              <SubmitButton className="btn-primary w-full">Add user</SubmitButton>
              <p className="text-xs text-ink-400">Make your own roles in <a href="/app/settings/roles" className="font-semibold underline">Roles &amp; permissions</a>.</p>
            </ActionForm>
          </Card>
        )}
      </div>
    </>
  );
}
