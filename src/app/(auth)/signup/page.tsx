import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { signup } from "../actions";

export default function SignupPage() {
  return (
    <>
      <h1 className="font-display text-3xl font-semibold">Open your shop</h1>
      <p className="mt-2 text-sm text-ink-400">14 days free. No card needed.</p>
      <ActionForm action={signup} className="mt-8 space-y-4" resetOnOk={false}>
        <div>
          <label className="label" htmlFor="shopName">Shop name</label>
          <input id="shopName" name="shopName" required className="input" placeholder="e.g. Noor Jewellers" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="name">Your name</label>
            <input id="name" name="name" required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="phone">Phone</label>
            <input id="phone" name="phone" className="input" placeholder="01XXXXXXXXX" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" minLength={8} required className="input" />
        </div>
        <SubmitButton className="btn-gold w-full py-3">Create shop</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-sm text-ink-400">
        Already have an account? <Link href="/login" className="font-semibold text-ink-800 underline-offset-4 hover:underline">Sign in</Link>
      </p>
    </>
  );
}
