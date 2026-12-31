"use client";
import { useEffect, useState } from "react";
import Visualizer from "@/components/Visualizer";
import { useI18n } from "@/components/LocaleProvider";
import { motionOf } from "@/lib/front";
import { positionOf, positions, ui } from "@/lib/catalog";
import { levelOrder, type Exercise } from "@/lib/exercises";
import { loadPlans, minutesOf, presetIds, savePlans, surprise, type Plan } from "@/lib/plans";
import { trainerText } from "@/lib/i18n/trainer";
import { VIEW, solve, type Pt } from "@/lib/rig";

export interface Queue { ids: string[]; set: (ids: string[]) => void; toggle: (id: string) => void }
const card = "rounded-2xl border border-white/10 bg-ink-900";
const field = "min-h-11 min-w-0 rounded-full bg-ink-800 px-4 text-sm text-zinc-50";
const h2 = "mb-3 mt-8 font-display text-lg font-bold text-zinc-50";

/** One frozen pose, used for thumbnails and start/end pictures. */
export function Still({ e, k = 0 }: { e: Exercise; k?: number }) {
  if (e.noVisual) return <div className="h-full rounded-xl bg-white/5" />;
  const m = motionOf(e);
  const s = solve(m.keys[k], m.pin, m.front);
  const line = (...p: Pt[]) => p.map((q) => q.join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="h-full w-full fill-none" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {e.motion.props?.map((p, i) => p.t === "rect"
        ? <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} className="fill-white/10" />
        : <line key={i} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} className="stroke-white/25" strokeWidth="3" />)}
      <polyline className="stroke-zinc-500" points={line(s.hipB, s.kneeB, s.ankleB)} />
      <polyline className="stroke-zinc-500" points={line(s.shoulderB, s.elbowB, s.wristB)} />
      <polyline className="stroke-zinc-100" points={line(s.hip, s.neck)} />
      <path className="stroke-zinc-100" d={`M${s.hipB}L${s.hipF}M${s.shoulderB}L${s.shoulderF}`} />
      <polyline className="stroke-work" points={line(s.hipF, s.kneeF, s.ankleF)} />
      <polyline className="stroke-work" points={line(s.shoulderF, s.elbowF, s.wristF)} />
      <circle cx={s.head[0]} cy={s.head[1]} r="7" className="fill-zinc-100" />
    </svg>
  );
}

export function Home({ queue, onStart }: { queue: Queue; onStart: (ids: string[]) => void }) {
  const { locale, content } = useI18n();
  const s = ui[locale];
  const [saved, setSaved] = useState<Plan[]>([]);
  const [name, setName] = useState("");
  const [peek, setPeek] = useState<Plan | null>(null);
  const [undo, setUndo] = useState<(() => void) | null>(null);
  const replace = (ids: string[]) => { const old = queue.ids; queue.set(ids); setPeek(null); setUndo(() => () => queue.set(old)); };
  useEffect(() => setSaved(loadPlans()), []);
  const store = (p: Plan[]) => { setSaved(p); savePlans(p); };
  const list = queue.ids.map((id) => content.byId(id));
  const ready = Object.entries(presetIds(content.exercises)).map(([k, ids]) => ({ name: trainerText[locale].presetNames[k], ids }));
  const plans = (items: Plan[], removable = false) => (
    <div className="grid gap-2 sm:grid-cols-2">
      {items.map((p) => (
        <div key={p.name} className={`${card} flex items-center`}>
          <button type="button" className="min-h-16 flex-1 px-4 text-start" aria-expanded={peek?.name === p.name} onClick={() => setPeek(peek?.name === p.name ? null : p)}>
            <span className="block font-semibold text-zinc-50">{p.name}</span>
            <span className="text-xs text-zinc-400">{minutesOf(p.ids.map((id) => content.byId(id)))} {s.min}</span>
          </button>
          {removable && <button type="button" className="btn btn-square" aria-label={`${s.remove} ${p.name}`} onClick={() => { const old = saved; store(saved.filter((x) => x.name !== p.name)); setUndo(() => () => store(old)); }}>×</button>}
        </div>
      ))}
    </div>
  );
  return (
    <>
      <h2 className="mb-4 font-display text-3xl font-extrabold text-zinc-50">{s.today}</h2>
      <div className="flex gap-2">
        <a href="#browse" className={`btn flex-1 ${list.length ? "btn-secondary" : "btn-primary"}`}>{s.browse}</a>
        <button type="button" className="btn btn-secondary" onClick={() => replace(surprise(content.exercises))}>{trainerText[locale].surprise}</button>
      </div>
      {undo && <button type="button" className="btn btn-secondary btn-on mt-3 w-full" onClick={() => { undo(); setUndo(null); }}>{s.undo}</button>}
      {peek && <div role="dialog" aria-label={peek.name} className="fixed inset-x-3 bottom-3 z-40 mx-auto max-h-[70dvh] max-w-md overflow-y-auto rounded-2xl border border-white/20 bg-ink-800 p-4">
        <h3 className="font-bold text-zinc-50">{peek.name}</h3>
        <ol className="my-3 list-decimal ps-5 text-sm text-zinc-200">{peek.ids.map((id) => <li key={id}>{content.byId(id).name}</li>)}</ol>
        <div className="flex gap-2"><button type="button" className="btn btn-primary flex-1" onClick={() => onStart(peek.ids)}>{s.start}</button>
          <button type="button" className="btn btn-secondary" onClick={() => replace(peek.ids)}>{s.edit}</button>
          <button type="button" className="btn btn-secondary" aria-label={s.back} onClick={() => setPeek(null)}>×</button></div>
      </div>}
      {list.length > 0 && (
        <section>
          <h2 className={h2}>{s.mine} ({minutesOf(list)} {s.min})</h2>
          <ol className="space-y-2">
            {list.map((e, i) => (
              <li key={e.id} className={`${card} flex items-center gap-2 pe-1`}>
                <a href={`#${e.id}`} className="flex min-h-14 flex-1 items-center gap-3 ps-2"><span className="h-12 w-16"><Still e={e} k={1} /></span><span className="text-sm text-zinc-50">{e.name}</span></a>
                <button type="button" className="btn btn-square" aria-label={s.up} disabled={!i} onClick={() => { const n = [...queue.ids]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; queue.set(n); }}>↑</button>
                <button type="button" className="btn btn-square" aria-label={s.remove} onClick={() => queue.toggle(e.id)}>×</button>
              </li>
            ))}
          </ol>
          <button type="button" className="btn btn-primary mt-3 w-full" onClick={() => onStart(queue.ids)}>{s.start}</button>
          <button type="button" className="btn btn-secondary mt-2 w-full" onClick={() => { const b = content.bookends(list[0].cat, 1); replace([...new Set([...b.warmup.map((x) => x.id), ...queue.ids, ...b.cooldown.map((x) => x.id)])]); }}>{trainerText[locale].withBookends}</button>
          <form className="mt-2 flex gap-2" onSubmit={(ev) => { ev.preventDefault(); const n = name.trim(); if (n) { store([...saved.filter((p) => p.name !== n), { name: n, ids: queue.ids }]); setName(""); } }}>
            <input className={`${field} flex-1`} value={name} onChange={(ev) => setName(ev.target.value)} placeholder={s.name} aria-label={s.name} />
            <button type="submit" className="btn btn-secondary">{s.save}</button>
            <button type="button" className="btn btn-secondary" onClick={() => replace([])}>{s.clear}</button>
          </form>
        </section>
      )}
      {saved.length > 0 && <><h2 className={h2}>{s.saved}</h2>{plans(saved, true)}</>}
      <h2 className={h2}>{s.ready}</h2>
      {plans(ready)}
    </>
  );
}

export interface Filters { q: string; cat: string; pos: string; level: string }

export function Browse({ queue, f, setF, finished, onStart }: { queue: Queue; f: Filters; setF: (f: Filters) => void; finished: string[]; onStart: () => void }) {
  const { locale, content } = useI18n();
  const s = ui[locale];
  const list = content.exercises.filter((e) =>
    (!f.cat || e.cat === f.cat) && (!f.pos || positionOf(e) === f.pos) && (!f.level || e.level === f.level) &&
    e.name.toLowerCase().includes(f.q.trim().toLowerCase()));
  const select = (key: "cat" | "pos" | "level", label: string, opts: [string, string][]) => (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-zinc-400">{label}
      <select className={field} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })}>
        <option value="">{s.all}</option>
        {opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
  return (
    <>
      <div className="sticky top-0 z-10 bg-ink-950 pt-2">
      <input type="search" className={`${field} w-full`} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder={s.search} aria-label={s.search} />
      <div className="my-3 grid grid-cols-3 gap-2">
        {select("cat", s.area, content.categories.map((c) => [c.id, c.short]))}
        {select("pos", s.position, positions.map((p) => [p, s[p]]))}
        {select("level", s.level, levelOrder.map((l) => [l, content.levels[l].label]))}
      </div>
      {(f.q || f.cat || f.pos || f.level) && <button type="button" className="btn btn-secondary btn-sm mb-2" onClick={() => setF({ q: "", cat: "", pos: "", level: "" })}>{s.reset}</button>}
      </div>
      {!list.length && <p className="py-8 text-center text-zinc-300">{s.none}</p>}
      {content.categories.filter((c) => list.some((e) => e.cat === c.id)).map((c) => (
      <section key={c.id}>
      <h3 className="flex items-center gap-2 py-3 font-display text-base font-bold text-zinc-50">
        <span className={`h-2 w-2 rounded-full ${c.dot}`} />{c.name}
      </h3>
      <ul className="divide-y divide-white/10 sm:grid sm:grid-cols-2 sm:gap-x-6">
        {list.filter((e) => e.cat === c.id).map((e) => {
          const on = queue.ids.includes(e.id);
          return (
            <li key={e.id} className="flex items-center gap-2 py-2">
              <a href={`#${e.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <span className="h-16 w-20 shrink-0"><Still e={e} k={1} /></span>
                <span><span className="block text-sm font-semibold text-zinc-50">{e.name}{finished.includes(e.id) && " ✓"}</span>
                  <span className="text-xs text-zinc-400">{content.levels[e.level].label}, {minutesOf([e])} {s.min}</span></span>
              </a>
              <button type="button" aria-pressed={on} className={`btn btn-secondary btn-sm ${on ? "btn-on" : ""}`} onClick={() => queue.toggle(e.id)}>{on ? s.added : s.add}</button>
            </li>
          );
        })}
      </ul>
      </section>
      ))}
      {queue.ids.length > 0 && <button type="button" className="btn btn-primary sticky bottom-3 mt-4 w-full" onClick={onStart}>{s.start} ({queue.ids.length}, {minutesOf(queue.ids.map((id) => content.byId(id)))} {s.min})</button>}
    </>
  );
}

export function ExercisePage({ e, queue, onStart }: { e: Exercise; queue: Queue; onStart: () => void }) {
  const { locale, content, t } = useI18n();
  const s = ui[locale];
  const on = queue.ids.includes(e.id);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <article>
      <h2 className="font-display text-2xl font-extrabold text-zinc-50">{e.name}</h2>
      <p className="mt-1 text-sm text-zinc-300">{e.tagline}</p>
      <p className="mt-2 text-xs text-zinc-400">{content.levels[e.level].label}, {s[positionOf(e)]}, {t.summary(e.sets, e.work, e.rest)}</p>
      {!e.noVisual && <>
        <div className="sheet relative mt-4 overflow-hidden rounded-2xl"><Visualizer motion={motionOf(e)} cycle={e.cycle} playing={!still} hold={false} resting={false} urgent={false} /></div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {[s.from, s.to].map((label, k) => <figure key={label} className={`${card} p-2`}><div className="h-24"><Still e={e} k={k} /></div><figcaption className="text-center text-xs text-zinc-300">{label}</figcaption></figure>)}
        </div>
      </>}
      <ul className="mt-4 flex flex-wrap gap-2">{e.cues.map((c) => <li key={c} className="rounded-full bg-work/15 px-3 py-1.5 text-sm font-semibold text-work">{c}</li>)}</ul>
      <h3 className={h2}>{s.steps}</h3>
      <ol className="list-decimal space-y-3 ps-5 text-base leading-relaxed text-zinc-100">{e.steps.map((x) => <li key={x}>{x}</li>)}</ol>
      {!!e.benefits?.length && <><h3 className={h2}>{t.guide.benefits}</h3><ul className="list-disc space-y-1 ps-5 text-sm text-zinc-200">{e.benefits.map((x) => <li key={x}>{x}</li>)}</ul></>}
      <p className="mt-6 text-xs text-zinc-400">{t.guide.safety}</p>
      <div className="sticky bottom-0 mt-4 flex gap-2 bg-ink-950 py-3">
        <button type="button" className="btn btn-primary flex-1" onClick={onStart}>{s.startOne}</button>
        <button type="button" aria-pressed={on} className={`btn btn-secondary flex-1 ${on ? "btn-on" : ""}`} onClick={() => queue.toggle(e.id)}>{on ? s.added : s.add}</button>
      </div>
    </article>
  );
}
