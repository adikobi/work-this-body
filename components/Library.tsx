"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/LocaleProvider";
import { uxText } from "@/lib/i18n/ux";
import { trainerText } from "@/lib/i18n/trainer";
import { levelOrder, type Exercise } from "@/lib/exercises";
import { loadPlans, minutesOf, presetIds, savePlans, surprise, type Plan } from "@/lib/plans";
import { solve, type Pt } from "@/lib/rig";

/** Still picture of the key position, so you know what an exercise is before opening it. */
function Thumb({ e }: { e: Exercise }) {
  if (e.noVisual) return null;
  const { keys, pin, props } = e.motion;
  const s = solve(keys[1] ?? keys[0], pin);
  const line = (...p: Pt[]) => p.map((q) => q.join(",")).join(" ");
  return (
    <svg viewBox="0 0 200 140" className="sheet h-28 w-full rounded-2xl" aria-hidden="true">
      {props?.map((p, i) => p.t === "rect"
        ? <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} className="fill-white/10" />
        : <line key={i} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} className="stroke-white/25" strokeWidth="3" />)}
      <g fill="none" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
        <polyline className="stroke-zinc-500" points={line(s.hip, s.kneeB, s.ankleB)} />
        <polyline className="stroke-zinc-500" points={line(s.neck, s.elbowB, s.wristB)} />
        <polyline className="stroke-zinc-100" points={line(s.hip, s.neck)} />
        <polyline className="stroke-work" points={line(s.hip, s.kneeF, s.ankleF)} />
        <polyline className="stroke-work" points={line(s.neck, s.elbowF, s.wristF)} />
      </g>
      <circle cx={s.head[0]} cy={s.head[1]} r="7" className="fill-zinc-100" />
    </svg>
  );
}

interface Props {
  queue: string[];
  done: string[];
  setQueue: (ids: string[]) => void;
  onOpen: (id: string) => void;
  onStart: (ids: string[]) => void;
}

export default function Library({ queue, done, setQueue, onOpen, onStart }: Props) {
  const { t, content, locale } = useI18n();
  const u = uxText[locale];
  const tr = trainerText[locale];
  const { exercises, categories, levels, byId } = content;
  const [cat, setCat] = useState("all");
  const [level, setLevel] = useState("all");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState(false);
  const [warm, setWarm] = useState(true);
  const [saved, setSaved] = useState<Plan[]>([]);
  const [name, setName] = useState("");
  useEffect(() => { setSaved(loadPlans()); }, []);

  const list = exercises.filter((e) => (cat === "all" || e.cat === cat) && (level === "all" || e.level === level) && e.name.toLowerCase().includes(q.trim().toLowerCase()));
  const full = () => {
    if (!warm || !queue.length) return queue;
    const b = content.bookends(byId(queue[0]).cat, 1);
    return Array.from(new Set([...b.warmup.map((e) => e.id), ...queue, ...b.cooldown.map((e) => e.id)]));
  };
  const toggle = (id: string) => setQueue(queue.includes(id) ? queue.filter((x) => x !== id) : [...queue, id]);
  const up = (i: number) => { const n = [...queue]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; setQueue(n); };
  const store = (p: Plan[]) => { setSaved(p); savePlans(p); };
  const chip = (on: boolean, text: string, click: () => void, key?: string) => (
    <button key={key ?? text} type="button" aria-pressed={on} onClick={click} className={`btn btn-secondary ${on ? "btn-on" : ""}`}>{text}</button>
  );
  const h = "mb-2 text-base font-semibold text-zinc-50";

  return (
    <div dir="auto" className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto pb-4">
        <section>
          <h2 className={h}>{u.quick}</h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(presetIds(exercises)).map(([k, ids]) => chip(false, tr.presetNames[k], () => { setQueue(ids); setEdit(true); }, k))}
            {chip(false, tr.surprise, () => { setQueue(surprise(exercises)); setEdit(true); })}
            {saved.map((p) => (
              <span key={p.name} className="flex gap-1">
                {chip(false, `★ ${p.name}`, () => { setQueue(p.ids); setEdit(true); })}
                <button type="button" className="btn btn-secondary btn-square" aria-label={`${tr.delete}: ${p.name}`} onClick={() => store(saved.filter((x) => x.name !== p.name))}>×</button>
              </span>
            ))}
          </div>
        </section>
        <section>
          <h2 className={h}>{u.goal}</h2>
          <div className="flex flex-wrap gap-2">
            {chip(cat === "all", u.all, () => setCat("all"))}
            {categories.map((c) => chip(cat === c.id, c.short, () => setCat(c.id), c.id))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm text-zinc-300">{u.level}:</span>
            {chip(level === "all", t.allLevels, () => setLevel("all"))}
            {levelOrder.map((l) => chip(level === l, levels[l].label, () => setLevel(l), l))}
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr.search} aria-label={tr.search} className="min-h-11 min-w-48 flex-1 rounded-full bg-white/10 px-4 text-zinc-50" />
          </div>
        </section>
        {!list.length && <p className="text-zinc-300">{u.none}</p>}
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((e) => (
            <li key={e.id} className={`flex flex-col gap-2 rounded-3xl border bg-ink-900 p-3 ${queue.includes(e.id) ? "border-work" : "border-white/10"}`}>
              <Thumb e={e} />
              <h3 className="font-display text-xl font-bold text-zinc-50">{e.name} {done.includes(e.id) && <span className="text-work">✓</span>}</h3>
              <p className="text-xs text-zinc-400">{levels[e.level].label} · {tr.minutes(minutesOf([e]))}</p>
              <p className="flex-1 text-sm leading-relaxed text-zinc-200">{e.tagline}</p>
              <p className="text-xs text-work">{e.muscles.primary.join(" · ")}</p>
              <div className="flex gap-2">
                <button type="button" className="btn btn-secondary flex-1" onClick={() => onOpen(e.id)}>{u.details}</button>
                {chip(queue.includes(e.id), queue.includes(e.id) ? u.added : u.add, () => toggle(e.id), "add")}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <footer className="shrink-0 rounded-3xl border border-white/10 bg-ink-800 p-3">
        {edit && queue.length > 0 && (
          <div className="mb-3 max-h-[35dvh] space-y-2 overflow-y-auto">
            {queue.map((id, i) => (
              <div key={id} className="flex items-center gap-2">
                <span className="flex-1 truncate text-zinc-100">{i + 1}. {byId(id).name}</span>
                <button type="button" className="btn btn-secondary btn-square" aria-label={tr.up} disabled={!i} onClick={() => up(i)}>↑</button>
                <button type="button" className="btn btn-secondary btn-square" aria-label={tr.remove} onClick={() => toggle(id)}>×</button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              {chip(warm, tr.withBookends, () => setWarm(!warm))}
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr.saveName} aria-label={tr.saveName} className="min-h-11 min-w-0 flex-1 rounded-full bg-white/10 px-4 text-zinc-50" />
              <button type="button" className="btn btn-secondary" disabled={!name.trim()} onClick={() => { store([...saved.filter((p) => p.name !== name.trim()), { name: name.trim(), ids: queue }]); setName(""); }}>{tr.save}</button>
            </div>
          </div>
        )}
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-sm text-zinc-100">
            {queue.length ? `${u.mine}: ${queue.length} · ${tr.minutes(minutesOf(full().map(byId)))}` : u.emptyHint}
          </p>
          {queue.length > 0 && chip(edit, edit ? u.hide : u.edit, () => setEdit(!edit), "edit")}
          <button type="button" className="btn btn-primary" disabled={!queue.length} onClick={() => onStart(full())}>{tr.start}</button>
        </div>
      </footer>
    </div>
  );
}
