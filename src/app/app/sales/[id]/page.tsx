import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, ScanBarcode } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { InvoiceDoc } from "@/components/InvoiceDoc";
import { PrintButton } from "@/components/PrintButton";

export default async function InvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const { id } = await params;
  const { new: isNew } = await searchParams;
  const { shop, shopId } = await requireUser("sales.view");
  const invoice = await db.invoice.findFirst({
    where: { id, shopId },
    include: { lines: true, exchange: true, payments: { include: { method: true } }, party: true, createdBy: true },
  });
  if (!invoice) notFound();

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/app/sales" className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> All sales</Link>
        <div className="flex flex-wrap gap-2">
          <PrintButton label="Customer copy" only="customer" />
          <PrintButton label="Shop copy" only="shop" />
          <PrintButton label="Print both" />
          <Link href="/app/pos" className="btn-primary"><ScanBarcode className="h-4 w-4" /> Next sale</Link>
        </div>
      </div>
      {isNew && (
        <div className="no-print flex items-center gap-3 rounded-2xl border border-mint-500/20 bg-mint-500/10 px-4 py-3 text-sm text-mint-600">
          <CheckCircle2 className="h-5 w-5" /> Sale saved as {invoice.number}. Stock and the customer&apos;s ledger are updated.
        </div>
      )}
      <div className="grid gap-6 2xl:grid-cols-2">
        <InvoiceDoc invoice={invoice} shop={shop} copy="customer" />
        <InvoiceDoc invoice={invoice} shop={shop} copy="shop" />
      </div>
    </div>
  );
}
