import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone } from "lucide-react";
import type { PartyType } from "@prisma/client";
import { db } from "@/lib/db";
import { dateTime, taka } from "@/lib/format";
import { Badge, Card, Empty, Field, Stat } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { PrintButton } from "@/components/PrintButton";
import { collectDueAction, paySupplier, updateParty } from "./actions";

export const PartyDetail = async ({ shopId, id, type }: { shopId: string; id: string; type: PartyType }) => {
  const isCustomer = type === "CUSTOMER";
  const party = await db.party.findFirst({
    where: { id, shopId, type },
    include: {
      ledger: { orderBy: { createdAt: "asc" } },
      invoices: { orderBy: { createdAt: "desc" }, take: 20 },
      repairs: { orderBy: { createdAt: "desc" }, take: 10 },
      purchases: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!party) notFound();
  const methods = await db.paymentMethod.findMany({ where: { shopId, active: true } });

  let running = 0;
  const rows = party.ledger.map((e) => {
    running += e.type === "DEBIT" ? e.amount : -e.amount;
    return { ...e, balance: running };
  });
  const balance = running;
  const totalDebit = party.ledger.filter((e) => e.type === "DEBIT").reduce((s, e) => s + e.amount, 0);
  const totalCredit = party.ledger.filter((e) => e.type === "CREDIT").reduce((s, e) => s + e.amount, 0);
  const balanceLabel = isCustomer ? (balance >= 0 ? "Due from customer" : "Advance held") : balance <= 0 ? "Payable to supplier" : "Advance paid";

  return (
    <div className="space-y-6">
      <Link href={isCustomer ? "/app/customers" : "/app/suppliers"} className="no-print inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> {isCustomer ? "Customers" : "Suppliers"}</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title text-3xl">{party.name}</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-ink-400"><Phone className="h-3.5 w-3.5" /> {party.phone ?? "No phone"} {party.address && `· ${party.address}`}</p>
        </div>
        <div className="no-print"><PrintButton label="Print statement" /></div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone={Math.abs(balance) > 0.009 ? "coral" : "mint"} label={balanceLabel} value={taka(Math.abs(balance))} />
        <Stat label={isCustomer ? "Total billed" : "Total paid to them"} value={taka(totalDebit)} />
        <Stat label={isCustomer ? "Total paid" : "Total purchased"} value={taka(totalCredit)} />
        <Stat label={isCustomer ? "Invoices" : "Batches"} value={isCustomer ? party.invoices.length : party.purchases.length} tone="gold" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card title="Ledger" bodyClass="overflow-x-auto">
          <table className="table">
            <thead>
              <tr><th>Date</th><th>Details</th><th className="num">{isCustomer ? "Billed" : "Paid"}</th><th className="num">{isCustomer ? "Received" : "Purchased"}</th><th className="num">Balance</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap text-ink-400">{dateTime(r.createdAt)}</td>
                  <td>{r.invoiceId ? <Link href={`/app/sales/${r.invoiceId}`} className="hover:underline">{r.description}</Link> : r.description}</td>
                  <td className="num">{r.type === "DEBIT" ? taka(r.amount) : ""}</td>
                  <td className="num text-mint-600">{r.type === "CREDIT" ? taka(r.amount) : ""}</td>
                  <td className={`num font-medium ${r.balance > 0.009 ? (isCustomer ? "text-coral-600" : "") : r.balance < -0.009 ? (isCustomer ? "" : "text-coral-600") : "text-ink-400"}`}>{taka(Math.abs(r.balance))}{r.balance > 0.009 ? " Dr" : r.balance < -0.009 ? " Cr" : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <div className="p-5"><Empty>No entries yet.</Empty></div>}
        </Card>

        <div className="no-print space-y-6">
          <Card title={isCustomer ? "Collect payment" : "Pay supplier"}>
            <ActionForm action={isCustomer ? collectDueAction : paySupplier} className="space-y-3">
              <input type="hidden" name="partyId" value={party.id} />
              <Field label="Amount (৳)"><input name="amount" type="number" step="any" min="0" required defaultValue={Math.abs(balance) > 0.009 ? Math.round(Math.abs(balance) * 100) / 100 : undefined} className="input" /></Field>
              <Field label="Method">
                <select name="methodId" className="input">{methods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
              </Field>
              <Field label="Reference"><input name="reference" className="input" placeholder="TrxID, cheque no." /></Field>
              <SubmitButton className="btn-gold w-full">{isCustomer ? "Record payment" : "Record payment"}</SubmitButton>
            </ActionForm>
          </Card>
          {isCustomer && party.repairs.length > 0 && (
            <Card title="Repairs & orders">
              <ul className="space-y-2 text-sm">
                {party.repairs.map((r) => (
                  <li key={r.id} className="flex justify-between gap-2"><span>{r.number} · {r.itemDescription}</span><Badge>{r.status.replace("_", " ").toLowerCase()}</Badge></li>
                ))}
              </ul>
            </Card>
          )}
          <Card title="Details">
            <ActionForm action={updateParty.bind(null, party.id)} resetOnOk={false} className="space-y-3">
              <Field label="Name"><input name="name" defaultValue={party.name} className="input" /></Field>
              <Field label="Phone"><input name="phone" defaultValue={party.phone ?? ""} className="input" /></Field>
              <Field label="Address"><input name="address" defaultValue={party.address ?? ""} className="input" /></Field>
              <Field label="Note"><input name="note" defaultValue={party.note ?? ""} className="input" /></Field>
              <SubmitButton className="btn-ghost w-full">Save details</SubmitButton>
            </ActionForm>
          </Card>
        </div>
      </div>
    </div>
  );
};
