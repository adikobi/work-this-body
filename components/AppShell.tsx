"use client";
import { useCallback, useEffect, useState } from "react";
import Brand from "@/components/Brand";
import Library from "@/components/Library";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import Workout from "@/components/Workout";
import { useI18n } from "@/components/LocaleProvider";
import { uxText } from "@/lib/i18n/ux";
import { trainerText } from "@/lib/i18n/trainer";
import { byId as baseById } from "@/lib/exercises";
import { read, today, write } from "@/lib/storage";

const isId = (id: string) => baseById(id).id === id;
const readIds = (key: string): string[] => {
  try { const v = JSON.parse(read(key) ?? "[]"); return Array.isArray(v) ? v.filter(isId) : []; } catch { return []; }
};

export default function AppShell() {
  const { content, locale } = useI18n();
  const u = uxText[locale];
  const tr = trainerText[locale];
  const [exId, setExId] = useState<string | null>(null); // null = choosing
  const [session, setSession] = useState<string[] | null>(null);
  const [queue, setQueueState] = useState<string[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [autoStart, setAutoStart] = useState(false);
  const [run, setRun] = useState(0);
  const key = `wtb:done:${today()}`;
  const setQueue = (ids: string[]) => { setQueueState(ids); write("wtb:queue", JSON.stringify(ids)); };

  const show = useCallback((id: string | null, start = false) => {
    setExId(id); setAutoStart(start); setRun((r) => r + 1);
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${id ? `#${id}` : ""}`);
  }, []);

  useEffect(() => {
    setQueueState(readIds("wtb:queue"));
    setDone(readIds(key));
    const fromHash = () => { const h = window.location.hash.slice(1); if (isId(h)) setExId(h); };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [key]);

  const complete = useCallback((id: string) => {
    setDone((d) => {
      if (d.includes(id)) return d;
      const n = [...d, id];
      write(key, JSON.stringify(n));
      return n;
    });
  }, [key]);

  const exercise = exId ? content.byId(exId) : null;
  const ids = session ?? content.exercises.filter((e) => e.cat === exercise?.cat).map((e) => e.id);
  const i = exId ? ids.indexOf(exId) : -1;
  const nextId = i >= 0 ? ids[i + 1] : undefined;
  const next = nextId ? content.byId(nextId) : undefined;
  const goNext = useCallback((auto?: boolean) => { if (nextId) show(nextId, !!auto); }, [nextId, show]);

  return (
    <div className="mx-auto flex h-dvh max-w-[1600px] flex-col gap-3 overflow-hidden p-3 sm:p-4">
      <header className="flex shrink-0 flex-wrap items-center gap-2">
        {exercise
          ? <button type="button" className="btn btn-secondary" onClick={() => { setSession(null); show(null); }}>{u.back}</button>
          : <h1 className="text-2xl"><Brand /></h1>}
        {exercise && session && <span className="text-sm tabular-nums text-zinc-300">{tr.session(i + 1, session.length)}</span>}
        <span className="flex-1" />
        <ThemeSwitcher />
        <LocaleSwitcher />
      </header>
      {exercise ? (
        <Workout key={`${exercise.id}-${run}`} exercise={exercise} next={next} inSession={!!session} onNext={goNext} autoStart={autoStart} onComplete={complete} />
      ) : (
        <Library queue={queue} done={done} setQueue={setQueue} onOpen={(id) => show(id)} onStart={(list) => { setSession(list); show(list[0], true); }} />
      )}
    </div>
  );
}
