"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Brand from "@/components/Brand";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import { useI18n } from "@/components/LocaleProvider";
import Player from "@/components/Player";
import { Browse, ExercisePage, Home, type Filters, type Queue } from "@/components/Screens";
import { unlockAudio } from "@/lib/audio";
import { ui } from "@/lib/catalog";
import { read, today, write } from "@/lib/storage";

export default function AppShell() {
  const { locale, content } = useI18n();
  const s = ui[locale];
  // The hash is the screen: "" home, "browse", "play", or an exercise id (old links keep working).
  const [route, setRoute] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  const [run, setRun] = useState<{ ids: string[]; i: number }>({ ids: [], i: 0 });
  const [gear, setGear] = useState(false);
  const scroll = useRef(0);
  const [filters, setFilters] = useState<Filters>({ q: "", cat: "", pos: "", level: "" });

  useEffect(() => {
    try { setIds(JSON.parse(read("wtb:queue") ?? "[]")); } catch { /* ignore */ }
    const sync = () => { setRoute(window.location.hash.slice(1)); };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    const track = () => { if (window.location.hash === "#browse") scroll.current = window.scrollY; };
    window.addEventListener("scroll", track);
    return () => window.removeEventListener("scroll", track);
  }, []);
  useLayoutEffect(() => { window.scrollTo(0, route === "browse" ? scroll.current : 0); }, [route]);

  const save = (n: string[]) => { setIds(n); write("wtb:queue", JSON.stringify(n)); };
  const queue: Queue = { ids, set: save, toggle: (id) => save(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]) };
  const play = (list: string[]) => { unlockAudio(); setRun({ ids: list, i: 0 }); window.location.hash = "play"; };
  const done = useCallback((id: string) => {
    const key = `wtb:done:${today()}`;
    let list: string[] = [];
    try { list = JSON.parse(read(key) ?? "[]"); } catch { /* ignore */ }
    if (!list.includes(id)) write(key, JSON.stringify([...list, id]));
  }, []);

  let doneIds: string[] = [];
  try { doneIds = JSON.parse((typeof window !== "undefined" && read(`wtb:done:${today()}`)) || "[]"); } catch { /* ignore */ }
  const finished = doneIds.length;
  const exercise = content.exercises.find((e) => e.id === route);

  if (route === "play" && run.ids.length) {
    const next = run.ids[run.i + 1];
    return (
      <Player
        key={`${run.i}-${run.ids[run.i]}`}
        e={content.byId(run.ids[run.i])}
        next={next ? content.byId(next) : undefined}
        index={run.i}
        total={run.ids.length}
        list={run.ids.map(content.byId)}
        onPrev={() => setRun((r) => ({ ...r, i: Math.max(0, r.i - 1) }))}
        onNext={() => setRun((r) => ({ ...r, i: Math.min(r.i + 1, r.ids.length - 1) }))}
        onExit={() => { if (!next) setRun({ ids: [], i: 0 }); window.history.back(); }}
        onDone={done}
      />
    );
  }

  const home = !exercise && route !== "browse";
  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-4 pb-8 pt-4">
      <header className="mb-5 flex items-center justify-between gap-2">
        <h1 className="text-xl"><a href="#"><Brand /></a></h1>
        <div className="flex items-center gap-2">{gear && <><ThemeSwitcher /><LocaleSwitcher /></>}<button type="button" className="btn btn-secondary btn-square" aria-label={s.settings} aria-expanded={gear} onClick={() => setGear(!gear)}>⚙</button></div>
      </header>
      {!home && (
        <nav className="mb-4 flex gap-2">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.history.back()}>{s.back}</button>
          <a href="#" className="btn btn-secondary btn-sm">{s.home}{ids.length > 0 && ` (${ids.length})`}</a>
        </nav>
      )}
      <main>
        {home && run.ids.length > 1 && <button type="button" className="btn btn-secondary btn-on mb-3 w-full" onClick={() => { unlockAudio(); window.location.hash = "play"; }}>{s.resume} ({run.i + 1} / {run.ids.length})</button>}
        {home && finished > 0 && <p className="mb-2 text-sm text-work">{finished} {s.today}</p>}
        {exercise ? <ExercisePage key={exercise.id} e={exercise} queue={queue} onStart={() => play([exercise.id])} />
          : route === "browse" ? <Browse queue={queue} f={filters} setF={setFilters} finished={doneIds} onStart={() => play(ids)} />
          : <Home queue={queue} onStart={play} />}
      </main>
    </div>
  );
}
