import clsx from "clsx";

/** Ornamo mark: an open ring with a faceted stone set at the top. */
export const LogoMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden>
    <circle cx="20" cy="23" r="12" fill="none" stroke="currentColor" strokeWidth="3.5" />
    <path d="M20 3 27 9.5 20 16 13 9.5Z" fill="#e6a531" />
    <path d="M13 9.5h14L20 16Z" fill="#b06a15" opacity=".55" />
  </svg>
);

export const Logo = ({ className, light }: { className?: string; light?: boolean }) => (
  <span className={clsx("inline-flex items-center gap-2", light ? "text-white" : "text-ink-900", className)}>
    <LogoMark className="h-7 w-7" />
    <span className="font-display text-xl font-semibold tracking-tight">Ornamo</span>
  </span>
);
