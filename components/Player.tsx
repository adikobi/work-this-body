"use client";
import { useEffect, useState } from "react";
import Visualizer from "@/components/Visualizer";
import { NextExerciseIcon, PauseIcon, PlayIcon, SoundOffIcon, SoundOnIcon } from "@/components/Icons";
import { useI18n } from "@/components/LocaleProvider";
import { ui } from "@/lib/catalog";
import { setMuted, unlockAudio } from "@/lib/audio";
import type { Exercise } from "@/lib/exercises";
import { read, write } from "@/lib/storage";
import { useIntervalTimer } from "@/lib/useIntervalTimer";

interface Props { e: Exercise; next?: Exercise; index: number; total: number; onNext: () => void; onExit: () => void; onDone: (id: string) => void }

export default function Player({ e, next, index, total, onNext, onExit, onDone }: Props) {
  const { locale, t: text } = useI18n();
  const s = ui[locale];
  const t = useIntervalTimer({ work: e.work, rest: e.rest, sets: e.sets, prep: 5, sound: true });
  const [sound, setSound] = useState(() => read("wtb:sound") !== "0");
  const [steps, setSteps] = useState(false);
  const running = t.status === "running";
  const done = t.status === "done";
  const working = t.phase === "work";
  const secs = Math.ceil(t.remainingMs / 1000);

  useEffect(() => { setMuted(!sound); write("wtb:sound", sound ? "1" : "0"); }, [sound]);
  useEffect(() => { t.start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!done) return;
    onDone(e.id);
    if (!next) return;
    const id = window.setTimeout(onNext, 3000);
    return () => window.clearTimeout(id);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const label = done ? (next ? text.status.done : s.finished) : t.status === "paused" ? text.status.paused : t.phase === "prep" ? text.status.getReady : working ? text.status.work : text.status.rest;
  const upcoming = t.phase === "rest" ? t.set + 1 : t.set;
  const side = e.alternate ? (upcoming % 2 ? text.sideLeft : text.sideRight) : "";
  // One tip at a time; it changes every 6 seconds of work.
  const tip = e.cues[Math.floor((e.work - secs) / 6) % e.cues.length] ?? e.cues[0];

  return (
    <div className="fixed inset-0 z-50 flex flex-col gap-3 bg-ink-950 p-4">
      <div className="flex items-center justify-between gap-3">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onExit}>{s.exit}</button>
        <span dir="ltr" className="text-sm tabular-nums text-zinc-300">{index + 1} / {total}</span>
        <button type="button" className="btn btn-secondary btn-sm" aria-expanded={steps} onClick={() => { if (!steps) t.pause(); setSteps(!steps); }}>{s.steps}</button>
      </div>
      <h2 className="text-center font-display text-2xl font-bold text-zinc-50">{e.name}</h2>
      <div className="sheet relative min-h-0 flex-1 overflow-y-auto rounded-2xl">
        {steps || e.noVisual ? (
          <ol className="list-decimal space-y-3 p-4 ps-9 text-lg text-zinc-100">{e.steps.map((x) => <li key={x}>{x}</li>)}</ol>
        ) : (
          <div className="absolute inset-0 [&>svg]:h-full [&>svg]:w-full">
            <Visualizer motion={e.motion} cycle={e.cycle} playing={running && working} hold={done || !working} resting={t.phase === "rest"} urgent={running && secs <= 3} />
          </div>
        )}
      </div>
      <div className="text-center" aria-live="polite">
        <p className={`text-sm font-semibold ${working ? "text-work" : "text-rest"}`}>{label}{side && `, ${side}`}</p>
        <p className="font-display text-7xl font-extrabold tabular-nums text-zinc-50">{done ? "✓" : secs}</p>
        <p className="min-h-7 text-lg text-zinc-100">{done || !working ? (next && (done || t.set === e.sets) ? `${s.next}: ${next.name}` : text.setOf(upcoming, e.sets)) : tip}</p>
      </div>
      <div className="flex items-center justify-center gap-3 pb-2">
        <button type="button" className="btn btn-secondary btn-icon" aria-label={sound ? text.muteCues : text.unmuteCues} onClick={() => { unlockAudio(); setSound(!sound); }}>{sound ? <SoundOnIcon /> : <SoundOffIcon />}</button>
        <button type="button" className="btn btn-primary btn-round" aria-label={running ? text.pause : text.start} onClick={() => { setSteps(false); running ? t.pause() : t.start(); }}>{running ? <PauseIcon /> : <PlayIcon />}</button>
        {t.phase === "rest" && !done ? (
          <button type="button" className="btn btn-secondary" onClick={t.skipRest}>{text.skipRest}</button>
        ) : (
          <button type="button" className="btn btn-secondary btn-icon" aria-label={text.skipToNext} disabled={!next} onClick={onNext}><span className="flex rtl:-scale-x-100"><NextExerciseIcon /></span></button>
        )}
      </div>
    </div>
  );
}
