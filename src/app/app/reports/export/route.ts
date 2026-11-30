import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { rangeFromParams } from "@/lib/dates";

const esc = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });
  const sp = req.nextUrl.searchParams;
  const r = rangeFromParams({ from: sp.get("from") ?? undefined, to: sp.get("to") ?? undefined }, 29);
  const invoices = await db.invoice.findMany({
    where: { shopId: user.shopId, createdAt: { gte: r.gte, lt: r.lt } },
    include: { party: true, lines: true },
    orderBy: { createdAt: "asc" },
  });
  const head = ["Invoice", "Date", "Customer", "Phone", "Weight (g)", "Gold value", "Making", "Stones", "Discount", "VAT", "Old gold", "Total", "Paid", "Due"];
  const rows = invoices.map((i) => [
    i.number, i.createdAt.toISOString(), i.party?.name ?? i.customerName, i.party?.phone ?? i.customerPhone,
    i.lines.reduce((s, l) => s + l.weight, 0).toFixed(3), i.goldValue, i.makingTotal, i.stoneTotal, i.discount, i.vatAmount, i.oldGoldValue, i.total, i.paid, i.due,
  ]);
  const csv = [head, ...rows].map((r) => r.map(esc).join(",")).join("\n");
  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="ornamo-sales-${r.from}-to-${r.to}.csv"` },
  });
}
