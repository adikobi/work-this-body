"use client";
import { useState } from "react";
import { useI18n } from "@/components/LocaleProvider";
import { uxText } from "@/lib/i18n/ux";
import type { Exercise } from "@/lib/exercises";

export type Tab = "how" | "cues" | "why";

/** Large-type coaching panel, readable from a metre or two away. */
export default function Guide({ exercise: e, suggested, title }: { exercise: Exercise; suggested: Tab; title?: string }) {
  const { t, locale } = useI18n();
  const u = uxText[locale];
  const [picked, setTab] = useState<Tab | null>(null);
  const tab = picked ?? suggested;
  return (
    <article dir="auto" className="flex min-h-0 flex-1 flex-col rounded-3xl border border-white/10 bg-ink-900">
      <header className="shrink-0 space-y-3 p-4">
        {title && <p className="text-sm font-semibold uppercase tracking-widest text-rest">{title}</p>}
        {title && <h3 className="font-display text-2xl font-bold text-zinc-50">{e.name}</h3>}
        <div className="flex gap-2">
          {(["how", "cues", "why"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`btn btn-secondary flex-1 ${tab === k ? "btn-on" : ""}`}>{u[k]}</button>
          ))}
        </div>
      </header>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-6 text-lg leading-relaxed text-zinc-100">
        {tab === "how" && (
          <>
            <p className="text-zinc-300">{e.tagline}</p>
            <ol className="space-y-4">
              {e.steps.map((s, i) => (
                <li key={s} className="flex gap-3"><span className="font-display font-bold text-work">{i + 1}</span><span>{s}</span></li>
              ))}
            </ol>
          </>
        )}
        {tab === "cues" && (
          <ul className="space-y-4 font-display text-3xl font-bold leading-snug">
            {e.cues.map((c) => <li key={c} className="border-b border-white/10 pb-4">{c}</li>)}
          </ul>
        )}
        {tab === "why" && (
          <>
            <ul className="list-disc space-y-3 ps-5">{(e.benefits ?? []).map((b) => <li key={b}>{b}</li>)}</ul>
            <p className="text-sm text-zinc-400">{t.guide.strengthens}</p>
            <p className="text-work">{e.muscles.primary.join(" · ")}</p>
            <p className="text-sm text-zinc-400">{t.guide.alsoWorks}</p>
            <p>{e.muscles.secondary.join(" · ")}</p>
          </>
        )}
        <p className="text-sm text-zinc-400">{t.guide.safety}</p>
      </div>
    </article>
  );
}
