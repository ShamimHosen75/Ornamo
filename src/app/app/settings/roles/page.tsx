import { Fragment } from "react";
import { Check, Minus } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PERMISSION_GROUPS, permissionsFor, type Permission } from "@/lib/permissions";
import { Badge, Card, Field, PageHeader } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { SettingsTabs } from "../tabs";
import { deleteRole, saveRole } from "../actions";

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const { shopId } = await requireUser("settings.users");
  const roles = await db.customRole.findMany({ where: { shopId }, orderBy: { name: "asc" }, include: { _count: { select: { users: true } } } });
  const columns = [
    { key: "OWNER", name: "Owner", perms: permissionsFor({ role: "OWNER" }), fixed: true, users: 0 },
    { key: "MANAGER", name: "Manager", perms: permissionsFor({ role: "MANAGER" }), fixed: true, users: 0 },
    { key: "CASHIER", name: "Cashier", perms: permissionsFor({ role: "CASHIER" }), fixed: true, users: 0 },
    ...roles.map((r) => ({ key: r.id, name: r.name, perms: r.permissions as Permission[], fixed: false, users: r._count.users })),
  ];
  const editing = roles.find((r) => r.id === edit);
  const formPerms = new Set<string>(editing?.permissions ?? permissionsFor({ role: "CASHIER" }));

  return (
    <>
      <PageHeader title="Settings" subtitle="Built-in roles cover most shops. Make your own when someone needs a different mix." />
      <SettingsTabs active="/app/settings/roles" />
      <Card title="Permission matrix" className="mb-6" bodyClass="overflow-x-auto p-0">
        <table className="table">
          <thead>
            <tr>
              <th className="min-w-[220px]">Permission</th>
              {columns.map((c) => (
                <th key={c.key} className="text-center">
                  <div className="text-ink-700">{c.name}</div>
                  <div className="text-[10px] font-normal normal-case tracking-normal text-ink-400">
                    {c.fixed ? "built-in" : <a href={`/app/settings/roles?edit=${c.key}`} className="underline">edit · {c.users} user{c.users === 1 ? "" : "s"}</a>}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERMISSION_GROUPS.map((g) => (
              <Fragment key={g.group}>
                <tr className="bg-ink-50/60"><td colSpan={columns.length + 1} className="py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-500">{g.group}</td></tr>
                {g.items.map(([key, label]) => (
                  <tr key={key}>
                    <td>{label}</td>
                    {columns.map((c) => (
                      <td key={c.key} className="text-center">
                        {c.perms.includes(key) ? <Check className="mx-auto h-4 w-4 text-mint-600" /> : <Minus className="mx-auto h-4 w-4 text-ink-200" />}
                      </td>
                    ))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </Card>

      <Card
        title={editing ? `Edit role: ${editing.name}` : "New role"}
        actions={editing ? <a href="/app/settings/roles" className="text-xs font-semibold text-ink-500">New role instead</a> : <Badge>Starts from the cashier set</Badge>}
      >
        <ActionForm key={editing?.id ?? "new"} action={saveRole.bind(null, editing?.id ?? null)} resetOnOk={!editing} className="space-y-5">
          <Field label="Role name" className="max-w-sm"><input name="name" required defaultValue={editing?.name} placeholder="e.g. Senior salesman" className="input" /></Field>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {PERMISSION_GROUPS.map((g) => (
              <fieldset key={g.group} className="rounded-xl border border-ink-100 p-3">
                <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-ink-500">{g.group}</legend>
                <div className="space-y-2">
                  {g.items.map(([key, label]) => (
                    <label key={key} className="flex items-start gap-2 text-sm">
                      <input type="checkbox" name="perm" value={key} defaultChecked={formPerms.has(key)} className="mt-0.5 accent-ink-900" />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <SubmitButton>{editing ? "Save role" : "Create role"}</SubmitButton>
          </div>
        </ActionForm>
        {editing && (
          <form action={deleteRole} className="mt-3 flex justify-end">
            <input type="hidden" name="id" value={editing.id} />
            <button disabled={editing._count.users > 0} className="btn-ghost btn-sm text-coral-600" title={editing._count.users ? "Move its users to another role first" : undefined}>
              Delete role{editing._count.users ? ` (used by ${editing._count.users})` : ""}
            </button>
          </form>
        )}
      </Card>
    </>
  );
}
