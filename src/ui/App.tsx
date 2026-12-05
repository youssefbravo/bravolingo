import { useEffect, useState } from "react";
import { lektionen } from "../content";
import type { Lektion } from "../content/types";
import { buildEchtDrill, buildSpeakDrill, buildStation, STATIONS } from "../engine/session";
import { currentStreak, finish, heartsNow, todayXp } from "../state/game";
import { setProgress, useProgress } from "../state/store";
import { Bear, Ring } from "./common/Bits";
import { IconBook, IconBubble, IconGear, IconHeart, IconSpark, IconStreak, IconTrack } from "./common/Icons";
import { LessonScreen, type FinishInfo, type LessonSpec } from "./lesson/LessonScreen";
import { Lernen, type StationRef } from "./tabs/Lernen";
import { EchtTab, GrammatikTab, SprechenTab } from "./tabs/Other";
import { Settings } from "./tabs/Settings";

type Tab = "lernen" | "sprechen" | "echt" | "grammatik";

const TABS: { id: Tab; label: string; Icon: typeof IconTrack }[] = [
  { id: "lernen", label: "Lernen", Icon: IconTrack },
  { id: "sprechen", label: "Sprechen", Icon: IconBubble },
  { id: "echt", label: "Echt", Icon: IconSpark },
  { id: "grammatik", label: "Grammatik", Icon: IconBook }
];

export default function App() {
  const p = useProgress();
  const [tab, setTab] = useState<Tab>("lernen");
  const [settings, setSettings] = useState(false);
  const [lesson, setLesson] = useState<LessonSpec | null>(null);
  const [, tick] = useState(0);

  // Re-render every minute so hearts refill on screen.
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 60000);
    return () => clearInterval(t);
  }, []);

  // Theme
  useEffect(() => {
    const t = p.settings.theme;
    if (t === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", t);
  }, [p.settings.theme]);

  function startStation(s: StationRef) {
    const meta = STATIONS.find((x) => x.kind === s.kind)!;
    setLesson({
      title: `${s.lektion.line} · ${meta.name}`,
      color: s.lektion.color,
      kind: s.kind === "test" ? "test" : "station",
      stationId: s.id,
      exercises: buildStation(s.lektion, s.kind),
      intro: s.kind === "grammar" ? s.lektion.grammar : undefined
    });
  }

  function startPractice() {
    const ex = p.mistakes.slice(0, 10).map((m) => m.ex);
    if (!ex.length) return;
    setLesson({ title: "Fehler üben", kind: "practice", exercises: ex });
  }

  function startDrill(l: Lektion) {
    setLesson({ title: `${l.line} · Sprechen`, color: l.color, kind: "drill", exercises: buildSpeakDrill(l) });
  }

  function startEcht() {
    setLesson({ title: "Echt Deutsch", kind: "drill", exercises: buildEchtDrill(lektionen) });
  }

  function onFinish(info: FinishInfo) {
    let out = { xp: 0, streak: 0 };
    setProgress((q) => {
      const r = finish(q, { kind: lesson!.kind, perfect: info.perfect, accuracy: info.accuracy, stationId: lesson!.stationId });
      out = { xp: r.xp, streak: currentStreak(r.p) };
      return r.p;
    });
    return out;
  }

  if (lesson) {
    return <LessonScreen key={lesson.title + lesson.exercises[0]?.key} spec={lesson} onClose={() => setLesson(null)} onFinish={onFinish} />;
  }

  const xpToday = todayXp(p);
  const streak = currentStreak(p);

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <Bear size={34} />
          <span>Bravolingo</span>
        </div>
        <div className="top-stats">
          <span className={`pill ${streak ? "" : "dim"}`} aria-label={`${streak} day streak`}><IconStreak size={18} />{streak}</span>
          <Ring value={xpToday / p.settings.goal} size={34} stroke={4}>
            <span className="ring-xp" aria-label={`${xpToday} of ${p.settings.goal} XP today`}>{xpToday}</span>
          </Ring>
          {p.settings.heartsOn && (
            <span className="pill hearts-pill" aria-label={`${heartsNow(p)} hearts`}><IconHeart size={18} />{heartsNow(p)}</span>
          )}
          <button className="icon-btn" onClick={() => setSettings(true)} aria-label="Settings"><IconGear size={22} /></button>
        </div>
      </header>

      <main className="content">
        {settings ? (
          <Settings onBack={() => setSettings(false)} />
        ) : tab === "lernen" ? (
          <>
            <div className="goal-strip">
              <span>Today: <b>{xpToday}</b> / {p.settings.goal} XP</span>
              <button className="btn btn-secondary btn-small" disabled={!p.mistakes.length} onClick={startPractice}>
                Fehler üben{p.mistakes.length ? ` (${p.mistakes.length})` : ""}
              </button>
            </div>
            <Lernen onStart={startStation} />
          </>
        ) : tab === "sprechen" ? (
          <SprechenTab onDrill={startDrill} />
        ) : tab === "echt" ? (
          <EchtTab onPractice={startEcht} />
        ) : (
          <GrammatikTab />
        )}
      </main>

      <nav className="tabbar">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id} className={!settings && tab === id ? "on" : ""} aria-current={!settings && tab === id ? "page" : undefined}
            onClick={() => {
              setSettings(false);
              setTab(id);
            }}
          >
            <Icon size={24} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
