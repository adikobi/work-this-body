"use client";
import { useEffect, useRef, useState } from "react";
import Visualizer from "@/components/Visualizer";
import Guide from "@/components/Guide";
import { NextExerciseIcon, PauseIcon, PlayIcon, ResetIcon, SkipRestIcon, SoundOffIcon, SoundOnIcon } from "@/components/Icons";
import { useI18n } from "@/components/LocaleProvider";
import { uxText } from "@/lib/i18n/ux";
import { setMuted, unlockAudio } from "@/lib/audio";
import type { Exercise } from "@/lib/exercises";
import { read, write } from "@/lib/storage";
import { useIntervalTimer } from "@/lib/useIntervalTimer";

const PREP = 5;
const BREAK = 20; // seconds to read about the next exercise
const C = 2 * Math.PI * 52;

interface Props {
  exercise: Exercise;
  next?: Exercise;
  inSession: boolean;
  onNext: (auto?: boolean) => void;
  autoStart: boolean;
  onComplete: (id: string) => void;
}

export default function Workout({ exercise, next, inSession, onNext, autoStart, onComplete }: Props) {
  const { t: ui, locale } = useI18n();
  const u = uxText[locale];
  const t = useIntervalTimer({ work: exercise.work, rest: exercise.rest, sets: exercise.sets, prep: PREP, sound: true });

  const [sound, setSound] = useState(true);
  useEffect(() => { const on = read("wtb:sound") !== "0"; setSound(on); setMuted(!on); }, []);
  const toggleSound = () => {
    setSound(!sound); setMuted(sound); write("wtb:sound", sound ? "0" : "1");
    if (!sound) unlockAudio();
  };

  useEffect(() => { if (autoStart) t.start(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => { if (t.status === "done") onComplete(exercise.id); }, [t.status, exercise.id, onComplete]);

  // Between exercises in a session: a readable break showing what comes next.
  const done = t.status === "done";
  const [cd, setCd] = useState<number | null>(null);
  const [wait, setWait] = useState(false);
  useEffect(() => { setCd(done && inSession && next ? BREAK : null); }, [done, inSession, next]);
  useEffect(() => {
    if (cd === null || wait) return;
    if (cd === 0) { onNext(true); return; }
    const id = window.setTimeout(() => setCd(cd - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cd, wait, onNext]);

  const running = t.status === "running";
  const prepping = t.phase === "prep" && t.status !== "idle" && !done;
  const resting = t.phase === "rest" && !done;
  const secs = cd ?? Math.ceil(t.remainingMs / 1000);
  const urgent = running && secs <= 3;
  const total = cd !== null ? BREAK : t.phase === "work" ? exercise.work : t.phase === "rest" ? exercise.rest : PREP;
  const frac = cd !== null ? cd / total : done ? 0 : Math.min(1, t.remainingMs / (total * 1000));
  const label = done ? ui.status.done : t.status === "idle" ? ui.status.ready : t.status === "paused" ? ui.status.paused
    : prepping ? ui.status.getReady : resting ? ui.status.rest : ui.status.work;
  const side = exercise.alternate ? ((resting ? t.set + 1 : t.set) % 2 ? ui.sideLeft : ui.sideRight) : null;
  const color = urgent ? "text-warn" : resting || done ? "text-rest" : "text-work";
  const showNext = done && next;

  const toggle = () => (running ? t.pause() : t.start());
  const toggleRef = useRef(toggle);
  useEffect(() => { toggleRef.current = toggle; });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || (e.target as HTMLElement).closest("button, a, input")) return;
      e.preventDefault(); toggleRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const figure = showNext ? next : exercise;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 landscape:flex-row">
      <section aria-label={ui.stage} className="flex shrink-0 flex-col rounded-3xl border border-white/10 bg-ink-900 p-3 landscape:min-h-0 landscape:flex-[1.2]">
        <h2 className="truncate font-display text-2xl font-bold text-zinc-50 sm:text-3xl">{exercise.name}</h2>
        {!figure.noVisual && (
          <div className="sheet relative my-2 h-40 overflow-hidden rounded-2xl sm:h-72 landscape:h-auto landscape:min-h-0 landscape:flex-1">
            <div className="absolute inset-0 [&>svg]:h-full [&>svg]:w-full">
              <Visualizer key={figure.id} motion={figure.motion} cycle={figure.cycle} playing={!!showNext || t.status === "idle" || (running && t.phase === "work")} hold={!showNext && (done || prepping || resting)} resting={resting} urgent={urgent} />
            </div>
          </div>
        )}
        <div className="flex items-center justify-center gap-5">
          <div className="relative h-32 w-32 sm:h-44 sm:w-44">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="60" cy="60" r="52" className="fill-none stroke-white/10" strokeWidth="7" />
              <circle cx="60" cy="60" r="52" className={`fill-none stroke-current ${color}`} strokeWidth="7" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} />
            </svg>
            <span className={`absolute inset-0 flex items-center justify-center font-display text-5xl font-extrabold tabular-nums sm:text-7xl ${urgent ? "text-warn" : "text-zinc-50"}`}>
              {done && cd === null ? "✓" : secs}
            </span>
          </div>
          <div>
            <p className={`font-display text-2xl font-bold uppercase ${color}`}>{label}</p>
            <p className="text-lg text-zinc-200">{ui.setOf(t.set, exercise.sets)}{side ? ` · ${side}` : ""}</p>
            {cd !== null && (
              <>
                <p className="text-sm text-zinc-300">{u.startsIn(cd)}</p>
                <button type="button" className="btn btn-secondary mt-2" onClick={() => setWait(!wait)}>{wait ? u.resume : u.wait}</button>
              </>
            )}
            {done && inSession && !next && <p className="text-sm text-work">{u.finished}</p>}
          </div>
        </div>
        <div className="mt-3 flex justify-center gap-3">
          <button type="button" className="btn btn-secondary btn-icon" onClick={t.reset} aria-label={ui.reset} disabled={t.status === "idle"}><ResetIcon /></button>
          <button type="button" className="btn btn-secondary btn-icon" onClick={toggleSound} aria-label={sound ? ui.muteCues : ui.unmuteCues}>{sound ? <SoundOnIcon /> : <SoundOffIcon />}</button>
          <button type="button" className="btn btn-primary btn-round" onClick={toggle} aria-label={running ? ui.pause : ui.start}>{running ? <PauseIcon /> : <PlayIcon />}</button>
          <button type="button" className="btn btn-secondary btn-icon" onClick={t.skipRest} aria-label={ui.skipRest} disabled={!resting}><span className="flex rtl:-scale-x-100"><SkipRestIcon /></span></button>
          <button type="button" className="btn btn-secondary btn-icon" onClick={() => onNext(inSession)} aria-label={ui.skipToNext} disabled={!next}><span className="flex rtl:-scale-x-100"><NextExerciseIcon /></span></button>
        </div>
      </section>
      <Guide
        key={`${figure.id}-${resting || running}`}
        exercise={figure}
        title={showNext ? u.upNext : undefined}
        suggested={showNext ? "how" : resting ? "why" : running ? "cues" : "how"}
      />
    </div>
  );
}
