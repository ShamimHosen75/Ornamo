"use client";

import clsx from "clsx";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const useInView = <T extends Element>(threshold = 0.18) => {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView] as const;
};

/** Fades and lifts children into place the first time they scroll into view. */
export const Reveal = ({ children, delay = 0, className, as: Tag = "div" }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "li" | "section" }) => {
  const [ref, inView] = useInView<HTMLDivElement>();
  return (
    <Tag ref={ref as never} className={clsx("reveal", inView && "is-in", className)} style={{ transitionDelay: `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
};

/** Counts up to a number once visible. */
export const CountUp = ({ to, decimals = 0, prefix = "", suffix = "", duration = 1400 }: { to: number; decimals?: number; prefix?: string; suffix?: string; duration?: number }) => {
  const [ref, inView] = useInView<HTMLSpanElement>(0.5);
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setV(to);
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min((t - start) / duration, 1);
      setV(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);
  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {v.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
};

/** Thin gold bar at the top that tracks page scroll. */
export const ScrollProgress = () => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = () => {
      const h = document.documentElement;
      const p = h.scrollTop / Math.max(h.scrollHeight - h.clientHeight, 1);
      if (ref.current) ref.current.style.transform = `scaleX(${p})`;
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return <div ref={ref} className="fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-gradient-to-r from-saffron-300 via-saffron-400 to-coral-500" style={{ transform: "scaleX(0)" }} />;
};

/** Moves children slightly against the scroll for depth. */
export const Parallax = ({ children, speed = 0.15, className }: { children: ReactNode; speed?: number; className?: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (ref.current) ref.current.style.transform = `translate3d(0, ${window.scrollY * -speed}px, 0)`;
      });
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [speed]);
  return <div ref={ref} className={clsx("will-change-transform", className)}>{children}</div>;
};

/** Lines of an invoice that print one after another once in view. */
export const TypedReceipt = ({ rows, total }: { rows: { k: string; v: string; tone?: "mint" | "muted" }[]; total: string }) => {
  const [ref, inView] = useInView<HTMLDivElement>(0.4);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(rows.length + 1);
    const t = setInterval(() => setShown((s) => (s > rows.length ? s : s + 1)), 380);
    return () => clearInterval(t);
  }, [inView, rows.length]);
  return (
    <div ref={ref} className="space-y-2 font-mono text-sm">
      {rows.map((r, i) => (
        <div key={r.k} className={clsx("flex justify-between gap-4 transition-all duration-500", i < shown ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0", r.tone === "mint" && "text-mint-600", r.tone === "muted" && "text-ink-400")}>
          <span>{r.k}</span>
          <span>{r.v}</span>
        </div>
      ))}
      <div className={clsx("mt-3 flex items-end justify-between border-t-2 border-dashed border-ink-200 pt-3 transition-all duration-700", shown > rows.length ? "opacity-100" : "opacity-0")}>
        <span className="font-sans text-xs uppercase tracking-widest text-ink-400">Payable</span>
        <span className="font-display text-3xl font-semibold text-ink-900">{total}</span>
      </div>
    </div>
  );
};
