import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { dateTime, grams, voriLabel } from "@/lib/format";
import { PrintButton } from "@/components/PrintButton";
import { exportRows } from "../rows";
import { filterQuery, type ProductFilters } from "../query";

export default async function StockPrintPage({ searchParams }: { searchParams: Promise<ProductFilters & { view?: string }> }) {
  const sp = await searchParams;
  const { user, shopId, shop } = await requireUser("stock.view");
  const { rows, columns, sold } = await exportRows(shopId, sp, can(user, "cost.view"));
  const net = rows.reduce((s, r) => s + Number(r.net), 0);
  const back = `${sold ? "/app/stock/sold" : "/app/stock"}?${filterQuery({ ...sp, view: undefined } as ProductFilters)}`;
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="no-print mb-4 flex items-center justify-between">
        <Link href={back} className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> Back</Link>
        <PrintButton label="Print or save as PDF" />
      </div>
      <div className="rounded-2xl border border-ink-100 bg-white p-6 print:border-0 print:p-0">
        <div className="mb-4 flex items-end justify-between border-b border-ink-100 pb-3">
          <div>
            <div className="font-display text-xl font-semibold">{shop.name}</div>
            <div className="text-sm text-ink-500">{sold ? "Sold products" : "Product list"} · {rows.length} pieces · {grams(net)} ({voriLabel(net)})</div>
          </div>
          <div className="text-right text-xs text-ink-400">Printed {dateTime(new Date())}</div>
        </div>
        <table className="w-full text-[11px]">
          <thead>
            <tr className="border-b border-ink-200 text-left text-ink-500">
              {columns.map(([k, h]) => <th key={k} className="py-1.5 pr-2 font-semibold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-ink-50">
                {columns.map(([k]) => <td key={k} className="py-1 pr-2 tabular-nums">{typeof r[k] === "number" && ["gross", "stone", "atha", "mina", "net"].includes(k) ? Number(r[k]).toFixed(3) : r[k]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
