"use client";

import clsx from "clsx";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

export type ActionResult = { error?: string; ok?: string } | undefined;
export type FormAction = (prev: ActionResult, formData: FormData) => Promise<ActionResult>;

export const SubmitButton = ({ children, className }: { children: ReactNode; className?: string }) => {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className ?? "btn-primary"}>
      {pending ? "Saving…" : children}
    </button>
  );
};

/** A form bound to a server action that returns { error } or { ok }. Resets on success. */
export const ActionForm = ({
  action,
  children,
  className,
  resetOnOk = true,
}: {
  action: FormAction;
  children: ReactNode;
  className?: string;
  resetOnOk?: boolean;
}) => {
  const [state, formAction] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnOk) ref.current?.reset();
  }, [state, resetOnOk]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state && (state.error || state.ok) && (
        <p
          role="status"
          className={clsx(
            "col-span-full mt-2 rounded-lg px-3 py-2 text-sm",
            state.error ? "bg-coral-500/10 text-coral-600" : "bg-mint-500/10 text-mint-600",
          )}
        >
          {state.error ?? state.ok}
        </p>
      )}
    </form>
  );
};
