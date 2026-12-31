"use client";
import { useEffect, useState } from "react";
import Visualizer from "@/components/Visualizer";
import { PauseIcon, PlayIcon, ResetIcon, SoundOffIcon, SoundOnIcon } from "@/components/Icons";
import { useI18n } from "@/components/LocaleProvider";
import { ui } from "@/lib/catalog";
import { motionOf } from "@/lib/front";
import Guide from "@/components/Guide";
import { Still } from "@/components/Screens";
import { minutesOf } from "@/lib/plans";
import { setMuted, unlockAudio } from "@/lib/audio";
import type { Exercise } from "@/lib/exercises";
import { read, write } from "@/lib/storage";
import { useIntervalTimer } from "@/lib/useIntervalTimer";

interface Props { e: Exercise; next?: Exercise; index: number; total: number; list: Exercise[]; onPrev: () => void; onNext: () => void; onExit: () => void; onDone: (id: string) => void }

export default function Player({ e, next, index, total, list, onPrev, onNext, onExit, onDone }: Props) {
  const { locale, t: text } = useI18n();
  const s = ui[locale];
  const t = useIntervalTimer({ work: e.work, rest: e.rest, sets: e.sets, prep: 5, sound: true });
  const [sound, setSound] = useState(() => read("wtb:sound") !== "0");
  const [quit, setQuit] = useState(false);
  const [auto, setAuto] = useState(() => read("wtb:auto") !== "0");
  const [wait, setWait] = useState(10);
  const running = t.status === "running";
  const done = t.status === "done";
  const working = t.phase === "work";
  const secs = Math.ceil(t.remainingMs / 1000);

  useEffect(() => { setMuted(!sound); write("wtb:sound", sound ? "1" : "0"); }, [sound]);
  useEffect(() => { t.start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!done) return;
    onDone(e.id);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!done || !next || !auto || quit) return;
    if (wait <= 0) { onNext(); return; }
    const id = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(id);
  }, [done, wait, auto, quit]); // eslint-disable-line react-hooks/exhaustive-deps

  const label = done ? (next ? text.status.done : s.finished) : t.status === "paused" ? text.status.paused : t.phase === "prep" ? text.status.getReady : working ? text.status.work : text.status.rest;
  const upcoming = t.phase === "rest" ? t.set + 1 : t.set;
  const side = e.alternate ? (upcoming % 2 ? text.sideLeft : text.sideRight) : "";
  // One tip at a time; it changes every 6 seconds of work.
  const tip = e.cues[Math.floor((e.work - secs) / 6) % e.cues.length] ?? e.cues[0];

  if (done) return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 overflow-y-auto bg-ink-950 p-6 text-center">
      {next ? <>
        <p className="text-rest">{s.upNext}, {index + 2} / {total}</p>
        <h2 className="font-display text-3xl font-bold text-zinc-50">{next.name}</h2>
        <div className="h-48 w-full max-w-sm"><Still e={next} k={1} /></div>
        <p className="text-lg text-zinc-100">{next.cues[0]}</p>
        {auto && <p className="font-display text-5xl font-bold tabular-nums text-zinc-50">{wait}</p>}
        <button type="button" className="btn btn-primary" onClick={onNext}>{s.now}</button>
        <button type="button" aria-pressed={auto} className={`btn btn-secondary ${auto ? "btn-on" : ""}`} onClick={() => { write("wtb:auto", auto ? "0" : "1"); setAuto(!auto); }}>{s.auto}</button>
        <button type="button" className="btn btn-secondary" onClick={onExit}>{s.exit}</button>
      </> : <>
        <h2 className="font-display text-3xl font-bold text-zinc-50">{s.finished}</h2>
        <p className="text-zinc-200">{total} ✓, {minutesOf(list)} {s.min}</p>
        <ul className="space-y-1 text-sm text-zinc-300">{list.map((x, i) => <li key={i}>{x.name}</li>)}</ul>
        <button type="button" className="btn btn-primary" onClick={onExit}>{s.done}</button>
      </>}
    </div>
  );

  const length = (t.phase === "rest" ? e.rest : t.phase === "prep" && t.status !== "idle" ? 5 : e.work) * 1000;
  const C = 2 * Math.PI * 52;
  const tone = running && secs <= 3 ? "stroke-warn" : working ? "stroke-work" : "stroke-rest";

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink-950 p-3 md:grid md:grid-cols-[minmax(0,1fr)_min(22rem,36vw)] md:grid-rows-[minmax(0,1fr)] md:gap-4 md:overflow-hidden">
      <section className="flex flex-col gap-2 md:min-h-0 md:overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { t.pause(); setQuit(true); }}>{s.exit}</button>
          <h2 className="min-w-0 truncate font-display text-xl font-bold text-zinc-50">{e.name}</h2>
          <span dir="ltr" className="text-sm tabular-nums text-zinc-300">{index + 1} / {total}</span>
        </div>
        {quit && <div role="alertdialog" className="flex items-center justify-center gap-2 text-zinc-50">{s.quit}
          <button type="button" className="btn btn-primary btn-sm" onClick={onExit}>{s.exit}</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setQuit(false)}>{s.stay}</button></div>}
        {!e.noVisual && <div className="sheet relative aspect-[10/7] w-full shrink-0 overflow-hidden rounded-2xl md:aspect-auto md:min-h-48 md:flex-1">
          <div className="absolute inset-0 [&>svg]:h-full [&>svg]:w-full">
            <Visualizer motion={motionOf(e)} cycle={e.cycle} playing={running && working} hold={!working} resting={t.phase === "rest"} urgent={running && secs <= 3} />
          </div>
        </div>}
        <div className="flex items-center justify-center gap-4">
          <div className="relative w-40 shrink-0">
            <svg viewBox="0 0 120 120" className="block w-full -rotate-90" aria-hidden="true">
              <circle cx="60" cy="60" r="58" className="fill-none stroke-white/20" strokeWidth="3" strokeDasharray="1.2 4.874" />
              <circle cx="60" cy="60" r="52" className="fill-none stroke-white/10" strokeWidth="6" />
              <circle cx="60" cy="60" r="52" className={`fill-none ${tone}`} strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, t.remainingMs / length))} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-xs font-semibold ${working ? "text-work" : "text-rest"}`}>{label}</span>
              <span className="font-display text-5xl font-extrabold tabular-nums text-zinc-50">{secs}</span>
              <span className="text-xs text-zinc-300">{text.setOf(upcoming, e.sets)}</span>
            </div>
          </div>
          <div className="min-w-0 max-w-[14rem]" aria-live="polite">
            {side && <p className="text-sm font-semibold text-zinc-300">{side}</p>}
            <p className="text-lg font-semibold text-zinc-50">{tip}</p>
          </div>
        </div>
        <ol className="flex justify-center gap-1.5" aria-label={text.setProgress}>
          {Array.from({ length: e.sets }, (_, i) => <li key={i} className={`h-1.5 w-6 rounded-full ${i + 1 < t.set ? "bg-work" : i + 1 === t.set ? "bg-white/60" : "bg-white/15"}`} />)}
        </ol>
        {t.phase === "rest" && next && <div className="flex items-center justify-center gap-2 text-sm text-zinc-300"><span className="h-14 w-20"><Still e={next} k={1} /></span>{s.upNext}: {next.name}</div>}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button type="button" className="btn btn-secondary btn-sm" disabled={!index} onClick={onPrev}>{s.prev}</button>
          <button type="button" className="btn btn-secondary btn-icon" aria-label={text.reset} onClick={t.reset}><ResetIcon /></button>
          <button type="button" className="btn btn-primary btn-round" aria-label={running ? text.pause : text.start} onClick={() => (running ? t.pause() : t.start())}>{running ? <PauseIcon /> : <PlayIcon />}</button>
          <button type="button" className="btn btn-secondary btn-icon" aria-label={sound ? text.muteCues : text.unmuteCues} onClick={() => { unlockAudio(); setSound(!sound); }}>{sound ? <SoundOnIcon /> : <SoundOffIcon />}</button>
          {t.phase === "rest" && <button type="button" className="btn btn-secondary btn-sm" onClick={t.skipRest}>{text.skipRest}</button>}
          <button type="button" className="btn btn-secondary btn-sm" disabled={!next} onClick={onNext}>{s.skip}</button>
        </div>
      </section>
      <Guide exercise={e} />
    </div>
  );
}
