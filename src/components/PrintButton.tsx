"use client";

import { Printer } from "lucide-react";

export const PrintButton = ({ label = "Print", only }: { label?: string; only?: "customer" | "shop" }) => (
  <button
    className="btn-ghost"
    onClick={() => {
      document.body.dataset.printOnly = only ?? "";
      window.print();
      setTimeout(() => (document.body.dataset.printOnly = ""), 500);
    }}
  >
    <Printer className="h-4 w-4" /> {label}
  </button>
);
