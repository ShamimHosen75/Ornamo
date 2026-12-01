"use client";

import clsx from "clsx";
import { useTransition } from "react";
import { setLanguage } from "../i18nActions";

export const LanguagePicker = ({ lang }: { lang: "EN" | "BN" }) => {
  const [pending, start] = useTransition();
  return (
    <div className="grid grid-cols-2 gap-3">
      {([["EN", "English", "Menus in English"], ["BN", "বাংলা", "মেনু বাংলায়"]] as const).map(([v, name, hint]) => (
        <button
          key={v}
          disabled={pending}
          onClick={() => start(() => setLanguage(v))}
          className={clsx("rounded-xl border p-3 text-left transition-colors", lang === v ? "border-ink-900 bg-ink-900 text-white" : "border-ink-100 hover:border-ink-300")}
        >
          <div className="font-semibold">{name}</div>
          <div className={clsx("text-xs", lang === v ? "text-ink-200" : "text-ink-400")}>{hint}</div>
        </button>
      ))}
    </div>
  );
};
