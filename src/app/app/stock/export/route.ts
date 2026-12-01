import ExcelJS from "exceljs";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { dhakaToday } from "@/lib/dates";
import { exportRows } from "../rows";

const csvCell = (v: string | number) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: Request) {
  const { user, shopId, shop } = await requireUser("stock.view");
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const { rows, columns, sold } = await exportRows(shopId, params, can(user, "cost.view"));
  const name = `${shop.slug}-${sold ? "sold-products" : "products"}-${dhakaToday()}`;

  if (params.format === "xlsx") {
    const wb = new ExcelJS.Workbook();
    wb.creator = "Ornamo";
    const ws = wb.addWorksheet(sold ? "Sold products" : "Products", { views: [{ state: "frozen", ySplit: 1 }] });
    ws.columns = columns.map(([key, header]) => ({ key, header, width: Math.max(10, header.length + 4) }));
    ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F1A3D" } };
    rows.forEach((r) => ws.addRow(r));
    for (const k of ["gross", "stone", "atha", "mina", "net"]) {
      const col = ws.getColumn(k);
      if (columns.some(([c]) => c === k)) col.numFmt = "0.000";
    }
    const net = rows.reduce((s, r) => s + Number(r.net), 0);
    const total = ws.addRow({ name: `Total: ${rows.length} pieces`, net });
    total.font = { bold: true };
    const buf = await wb.xlsx.writeBuffer();
    return new Response(buf, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${name}.xlsx"`,
      },
    });
  }

  const lines = [columns.map(([, h]) => csvCell(h)).join(","), ...rows.map((r) => columns.map(([k]) => csvCell(r[k])).join(","))];
  return new Response("﻿" + lines.join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"` },
  });
}
