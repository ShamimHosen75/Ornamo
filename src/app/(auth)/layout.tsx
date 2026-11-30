import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full border-[40px] border-saffron-400/10" />
        <div aria-hidden className="absolute -bottom-40 -left-20 h-[32rem] w-[32rem] rounded-full bg-ink-700/30 blur-3xl" />
        <Link href="/"><Logo light /></Link>
        <div className="relative">
          <p className="font-display text-4xl leading-tight">
            Every gram accounted for, <em className="text-saffron-300">from vault to receipt.</em>
          </p>
          <p className="mt-4 max-w-md text-ink-200">
            Weight-based billing, old gold exchange, karat-wise stock and customer dues — in one calm screen.
          </p>
        </div>
        <p className="relative text-xs text-ink-300">Demo login: owner@ornamo.demo / demo1234</p>
      </aside>
      <main className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-10 inline-block lg:hidden"><Logo /></Link>
          {children}
        </div>
      </main>
    </div>
  );
}
