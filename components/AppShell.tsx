"use client";
import { useCallback, useEffect, useState } from "react";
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
  const [filters, setFilters] = useState<Filters>({ q: "", cat: "", pos: "", level: "" });

  useEffect(() => {
    try { setIds(JSON.parse(read("wtb:queue") ?? "[]")); } catch { /* ignore */ }
    const sync = () => { setRoute(window.location.hash.slice(1)); window.scrollTo({ top: 0 }); };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const save = (n: string[]) => { setIds(n); write("wtb:queue", JSON.stringify(n)); };
  const queue: Queue = { ids, set: save, toggle: (id) => save(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]) };
  const play = (list: string[]) => { unlockAudio(); setRun({ ids: list, i: 0 }); window.location.hash = "play"; };
  const done = useCallback((id: string) => {
    const key = `wtb:done:${today()}`;
    let list: string[] = [];
    try { list = JSON.parse(read(key) ?? "[]"); } catch { /* ignore */ }
    if (!list.includes(id)) write(key, JSON.stringify([...list, id]));
  }, []);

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
        onNext={() => setRun((r) => ({ ...r, i: Math.min(r.i + 1, r.ids.length - 1) }))}
        onExit={() => window.history.back()}
        onDone={done}
      />
    );
  }

  const home = !exercise && route !== "browse";
  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-4 pb-8 pt-4">
      <header className="mb-5 flex items-center justify-between gap-2">
        <h1 className="text-xl"><a href="#"><Brand /></a></h1>
        <div className="flex items-center gap-2"><ThemeSwitcher /><LocaleSwitcher /></div>
      </header>
      {!home && (
        <nav className="mb-4 flex gap-2">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.history.back()}>{s.back}</button>
          <a href="#" className="btn btn-secondary btn-sm">{s.home}{ids.length > 0 && ` (${ids.length})`}</a>
        </nav>
      )}
      <main>
        {exercise ? <ExercisePage key={exercise.id} e={exercise} queue={queue} onStart={() => play([exercise.id])} />
          : route === "browse" ? <Browse queue={queue} f={filters} setF={setFilters} />
          : <Home queue={queue} onStart={() => play(ids)} />}
      </main>
    </div>
  );
}
