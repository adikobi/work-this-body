"use client";
import { useEffect, useState } from "react";
import Visualizer from "@/components/Visualizer";
import { PauseIcon, PlayIcon, SoundOffIcon, SoundOnIcon } from "@/components/Icons";
import { useI18n } from "@/components/LocaleProvider";
import { ui } from "@/lib/catalog";
import { motionOf } from "@/lib/front";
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
  const [steps, setSteps] = useState(false);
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

  return (
    <div className="fixed inset-0 z-50 flex flex-col gap-3 bg-ink-950 p-4">
      <div className="flex items-center justify-between gap-3">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => { t.pause(); setQuit(true); }}>{s.exit}</button>
        <span dir="ltr" className="text-sm tabular-nums text-zinc-300">{index + 1} / {total}</span>
        <button type="button" className="btn btn-secondary btn-sm" aria-expanded={steps} onClick={() => { if (!steps) t.pause(); setSteps(!steps); }}>{s.steps}</button>
      </div>
      <h2 className="text-center font-display text-2xl font-bold text-zinc-50">{e.name}</h2>
      {quit && <div role="alertdialog" className="flex items-center justify-center gap-2 text-zinc-50">{s.quit}
        <button type="button" className="btn btn-primary btn-sm" onClick={onExit}>{s.exit}</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setQuit(false)}>{s.stay}</button></div>}
      <div className="flex min-h-0 flex-1 flex-col gap-3 landscape:flex-row">
      <div className="sheet relative min-h-0 flex-1 overflow-y-auto rounded-2xl">
        {steps || e.noVisual ? (
          <ol className="list-decimal space-y-3 p-4 ps-9 text-lg text-zinc-100">{e.steps.map((x) => <li key={x}>{x}</li>)}</ol>
        ) : (
          <div className="absolute inset-0 [&>svg]:h-full [&>svg]:w-full">
            <Visualizer motion={motionOf(e)} cycle={e.cycle} playing={running && working} hold={done || !working} resting={t.phase === "rest"} urgent={running && secs <= 3} />
          </div>
        )}
      </div>
      <div className="shrink-0 text-center landscape:flex landscape:w-64 landscape:flex-col landscape:justify-center" aria-live="polite">
        <p className={`text-sm font-semibold ${working ? "text-work" : "text-rest"}`}>{label}{side && `, ${side}`}</p>
        <p className="font-display text-6xl landscape:text-8xl font-extrabold tabular-nums text-zinc-50">{done ? "✓" : secs}</p>
        <p className="min-h-7 text-lg text-zinc-100">{working ? tip : text.setOf(upcoming, e.sets)}</p>
        {t.phase === "rest" && next && <div className="flex items-center justify-center gap-2 text-sm text-zinc-300"><span className="h-14 w-20"><Still e={next} k={1} /></span>{s.upNext}: {next.name}</div>}
      </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 pb-2">
        <button type="button" className="btn btn-secondary btn-sm" disabled={!index} onClick={onPrev}>{s.prev}</button>
        <button type="button" className="btn btn-secondary btn-icon" aria-label={sound ? text.muteCues : text.unmuteCues} onClick={() => { unlockAudio(); setSound(!sound); }}>{sound ? <SoundOnIcon /> : <SoundOffIcon />}</button>
        <button type="button" className="btn btn-primary btn-round" aria-label={running ? text.pause : text.start} onClick={() => { setSteps(false); running ? t.pause() : t.start(); }}>{running ? <PauseIcon /> : <PlayIcon />}</button>
        {t.phase === "rest" && <button type="button" className="btn btn-secondary btn-sm" onClick={t.skipRest}>{text.skipRest}</button>}
        <button type="button" className="btn btn-secondary btn-sm" disabled={!next} onClick={onNext}>{s.skip}</button>
      </div>
    </div>
  );
}
