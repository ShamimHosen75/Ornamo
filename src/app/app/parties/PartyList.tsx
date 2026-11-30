import Link from "next/link";
import type { PartyType } from "@prisma/client";
import { db } from "@/lib/db";
import { partyBalances } from "@/lib/ledger";
import { taka } from "@/lib/format";
import { Badge, Card, Empty, Field, PageHeader, Stat } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { createParty } from "./actions";

export const PartyList = async ({ shopId, type, q }: { shopId: string; type: PartyType; q?: string }) => {
  const isCustomer = type === "CUSTOMER";
  const base = isCustomer ? "/app/customers" : "/app/suppliers";
  const parties = await db.party.findMany({
    where: { shopId, type, ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] } : {}) },
    orderBy: { name: "asc" },
    include: { _count: { select: { invoices: true, purchases: true } } },
  });
  const balances = await partyBalances(shopId, parties.map((p) => p.id));
  const owedToUs = [...balances.values()].filter((b) => b > 0).reduce((s, b) => s + b, 0);
  const weOwe = -[...balances.values()].filter((b) => b < 0).reduce((s, b) => s + b, 0);

  return (
    <>
      <PageHeader title={isCustomer ? "Customers" : "Suppliers"} subtitle={isCustomer ? "Everyone who buys from you, with a running balance." : "Wholesalers and karigars you buy from."} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat tone="ink" label={isCustomer ? "Customers" : "Suppliers"} value={parties.length} />
        {isCustomer ? <Stat label="They owe you" value={taka(owedToUs)} tone="coral" /> : <Stat label="You owe them" value={taka(weOwe)} tone="coral" />}
        {isCustomer ? <Stat label="Advance held" value={taka(weOwe)} /> : <Stat label="Advance paid" value={taka(owedToUs)} />}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="card overflow-hidden">
          <form className="flex gap-2 border-b border-ink-100 p-4">
            <input name="q" defaultValue={q} placeholder="Search name or phone" className="input py-1.5" />
            <button className="btn-primary py-2">Search</button>
          </form>
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Name</th><th>Phone</th><th>Address</th><th className="num">{isCustomer ? "Invoices" : "Batches"}</th><th className="num">Balance</th></tr></thead>
              <tbody>
                {parties.map((p) => {
                  const b = balances.get(p.id) ?? 0;
                  const owesUs = b > 0.009, weOweThem = b < -0.009;
                  return (
                    <tr key={p.id}>
                      <td><Link href={`${base}/${p.id}`} className="font-medium hover:underline">{p.name}</Link></td>
                      <td className="text-ink-500">{p.phone}</td>
                      <td className="max-w-[200px] truncate text-ink-500">{p.address}</td>
                      <td className="num">{isCustomer ? p._count.invoices : p._count.purchases}</td>
                      <td className="num">
                        {owesUs ? <Badge tone={isCustomer ? "coral" : "mint"}>{isCustomer ? "Due" : "Advance"} {taka(b)}</Badge>
                          : weOweThem ? <Badge tone={isCustomer ? "mint" : "coral"}>{isCustomer ? "Advance" : "Payable"} {taka(-b)}</Badge>
                          : <span className="text-ink-300">Settled</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!parties.length && <div className="p-5"><Empty>Nobody here yet.</Empty></div>}
          </div>
        </div>
        <Card title={isCustomer ? "Add customer" : "Add supplier"}>
          <ActionForm action={createParty} className="space-y-3">
            <input type="hidden" name="type" value={type} />
            <Field label="Name"><input name="name" required className="input" /></Field>
            <Field label="Phone"><input name="phone" className="input" placeholder="01XXXXXXXXX" /></Field>
            <Field label="Address"><input name="address" className="input" /></Field>
            <Field label={isCustomer ? "Opening due (৳)" : "Opening payable (৳)"}><input name="opening" type="number" step="any" className="input" placeholder="0" /></Field>
            <SubmitButton className="btn-primary w-full">Save</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
};
