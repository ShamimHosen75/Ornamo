"use client";

import { useTransition } from "react";
import { setRepairStatus } from "./actions";

const NEXT: Record<string, { to: string; label: string }[]> = {
  RECEIVED: [{ to: "IN_PROGRESS", label: "Start work" }],
  IN_PROGRESS: [{ to: "READY", label: "Mark ready" }, { to: "RECEIVED", label: "Back" }],
  READY: [{ to: "IN_PROGRESS", label: "Back to bench" }],
};

export const StatusButtons = ({ id, status }: { id: string; status: string }) => {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap gap-1.5">
      {(NEXT[status] ?? []).map((n) => (
        <button key={n.to} disabled={pending} onClick={() => start(() => setRepairStatus(id, n.to))} className={n.label === "Back" || n.label === "Back to bench" ? "btn-ghost btn-sm" : "btn-primary btn-sm"}>
          {n.label}
        </button>
      ))}
    </div>
  );
};
