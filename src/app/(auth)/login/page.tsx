import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { login } from "../actions";

export default function LoginPage() {
  return (
    <>
      <h1 className="font-display text-3xl font-semibold">Welcome back</h1>
      <p className="mt-2 text-sm text-ink-400">Sign in to open your counter.</p>
      <ActionForm action={login} className="mt-8 space-y-4" resetOnOk={false}>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="input" defaultValue="owner@ornamo.demo" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required className="input" defaultValue="demo1234" />
        </div>
        <SubmitButton className="btn-primary w-full py-3">Sign in</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-sm text-ink-400">
        New shop? <Link href="/signup" className="font-semibold text-ink-800 underline-offset-4 hover:underline">Start a free trial</Link>
      </p>
    </>
  );
}
