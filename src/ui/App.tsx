import { useEffect, useState } from "react";
import { getBank, loadBank, allForms, type Bank, type Word } from "../content/bank";
import { lektionen } from "../content";
import type { Lektion } from "../content/types";
import { addKnownForms } from "../engine/check";
import { guides } from "../content/lessons";
import { unitName } from "../content/names";
import { FREE_TOPICS, type Report, type Topic } from "../ai/coach";
import { hasCoach } from "../ai/keys";
import { loadVoice } from "../audio/voice";
import { currentRef, currentUnit, unitsBefore, wordsBefore, type StationRef } from "../engine/course";
import { label } from "../engine/gender";
import { buildEchtDrill, buildSpeakDrill, buildStation, oldGaps, stationsOf } from "../engine/session";
import { rng, shuffle } from "../engine/text";
import { buildGender, buildReview, buildRound, currentRound, dayNumber, dueIds, nextWords, place, type Round } from "../engine/words";
import { currentStreak, finish, heartsNow, localDay, tickTask, todayXp } from "../state/game";
import { getProgress, setProgress, useProgress, type Task } from "../state/store";
import { Bear, Ring } from "./common/Bits";
import { IconBook, IconBubble, IconCards, IconDay, IconGear, IconHeart, IconStreak, IconTrack } from "./common/Icons";
import { Toaster, toast } from "./common/Toast";
import { openWord, WordSheet } from "./common/Word";
import { LessonScreen, type FinishInfo, type LessonSpec } from "./lesson/LessonScreen";
import { Player, type PlayItem } from "./lesson/Player";
import { Course } from "./tabs/Course";
import { Grammar } from "./tabs/Grammar";
import { Home } from "./tabs/Home";
import { Settings } from "./tabs/Settings";
import { Words } from "./tabs/Words";
import { TalkScreen } from "./talk/TalkScreen";
import { TalkTab, unitTopic } from "./talk/TalkTab";

type Tab = "home" | "course" | "words" | "talk" | "grammar";

const TABS: { id: Tab; label: string; Icon: typeof IconTrack }[] = [
  { id: "home", label: "Home", Icon: IconDay },
  { id: "course", label: "Course", Icon: IconTrack },
  { id: "words", label: "Words", Icon: IconCards },
  { id: "talk", label: "Talk", Icon: IconBubble },
  { id: "grammar", label: "Grammar", Icon: IconBook }
];

const toItem = (w: Word): PlayItem => ({ de: label(w), en: w.en, ex: w.ex[0] });

/** Course topics are spoken at their own level, free topics at the learner's. */
const talkUnit = (t: Topic, now: Lektion) => (FREE_TOPICS.includes(t) ? now : lektionen.find((l) => l.id === t.id) ?? now);

/** The word bank, with its forms known to the typo rule. */
let ready: Bank | null = null;
async function withBank(): Promise<Bank | null> {
  try {
    const b = getBank() ?? (await loadBank());
    if (ready !== b) {
      addKnownForms(allForms(b));
      ready = b;
    }
    return b;
  } catch {
    toast("Couldn't load the words. Check your connection and try again.");
    return null;
  }
}

export default function App() {
  const p = useProgress();
  const [tab, setTab] = useState<Tab>("home");
  const [settings, setSettings] = useState(false);
  const [lesson, setLessonRaw] = useState<(LessonSpec & { n: number }) | null>(null);
  const [player, setPlayer] = useState<{ title: string; items: PlayItem[]; start?: "echo" } | null>(null);
  const [talk, setTalk] = useState<Topic | null>(null);
  const [, tick] = useState(0);
  const setLesson = (l: LessonSpec | null) => {
    openWord(null);
    setLessonRaw(l && { ...l, n: Date.now() });
  };

  // Re-render every minute so hearts and due words stay current.
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => void loadVoice(), []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, settings]);

  // Theme
  useEffect(() => {
    const t = p.settings.theme;
    if (t === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", t);
  }, [p.settings.theme]);

  function startStation(s: StationRef) {
    const meta = stationsOf(s.lektion).find((x) => x.kind === s.kind)!;
    setLesson({
      title: `${unitName(s.lektion).en}: ${meta.name.toLowerCase()}`,
      color: s.lektion.color,
      kind: s.kind === "test" ? "test" : "station",
      stationId: s.id,
      task: "course",
      exercises: buildStation(s.lektion, s.kind, Date.now(), unitsBefore(s.lektion).slice(-8)),
      guide: s.kind === "grammar" ? { unit: s.lektion.id, guide: guides[s.lektion.id], known: !!p.done[s.id] } : undefined
    });
  }

  async function startReview() {
    const b = await withBank();
    if (!b) return;
    const q = getProgress();
    const due = dueIds(q.words, dayNumber());
    const ids = due.slice(0, 20);
    // Old grammar comes back together with old words.
    const old = unitsBefore(currentUnit(q)).filter((l) => q.done[`${l.id}-grammar`] || q.settings.startAt !== "L1");
    const extra = oldGaps(old, due.length ? 3 : 10, rng(Date.now()));
    const s = buildReview(b, ids, q.words, extra);
    if (!s.exercises.length) return toast("Nothing to review yet. Learn a few new words first.");
    setLesson({ title: "Don't forget", kind: "words", task: "review", exercises: s.exercises, words: s, again: due.length > 20 ? { label: `${due.length - 20} more to review`, go: () => void startReview() } : undefined });
  }

  async function startRound(pool: Word[] | null, round: Round | null, title: string) {
    const b = await withBank();
    if (!b) return;
    const q = getProgress();
    const words = pool ?? b.level[currentUnit(q).level.slice(0, 2).toLowerCase() as "a1"];
    const r = round ?? currentRound(words, q.words);
    const next = r ? nextWords(words, q.words, r, q.settings.perSession) : [];
    if (!r || !next.length) return toast("Every word here has been through all three rounds.");
    const s = buildRound(b, next, r, q.words);
    setLesson({
      title: title || `Words, round ${r}`, kind: "words", task: "words", exercises: s.exercises, words: s,
      again: { label: "Next words", go: () => void startRound(pool, currentRound(words, getProgress().words), title) }
    });
  }

  function startPractice() {
    const ex = p.mistakes.slice(0, 10).map((m) => m.ex);
    if (ex.length) setLesson({ title: "Fix mistakes", kind: "practice", exercises: ex });
  }

  const startDrill = (l: Lektion, n = 99) =>
    setLesson({ title: `${unitName(l).en}: say it`, color: l.color, kind: "drill", task: "speak", exercises: buildSpeakDrill(l).slice(0, n) });

  const startEcht = (l: Lektion) =>
    setLesson({ title: "What Germans really say", kind: "drill", exercises: buildEchtDrill(lektionen.slice(0, lektionen.indexOf(l) + 1)) });

  async function go(t: Task) {
    if (t === "review") return startReview();
    if (t === "words") return startRound(null, null, "");
    if (t === "course") {
      const r = currentRef(p);
      return r ? startStation(r) : setTab("course");
    }
    if (t === "speak" && hasCoach()) return setTalk(unitTopic(currentUnit(p)));
    if (t === "speak") return startDrill(currentUnit(p), 8);
    const b = await withBank();
    if (!b) return;
    const q = getProgress();
    const met = shuffle(b.words.filter((w) => q.words[w.id] && !q.words[w.id][4]), rng(Date.now()));
    const pool = met.length >= 10 ? met : b.level[currentUnit(q).level.slice(0, 2).toLowerCase() as "a1"];
    setPlayer({ title: met.length >= 10 ? "Words you have met" : "First words", items: pool.slice(0, 30).map(toItem) });
  }

  async function placeAt(id: string) {
    const b = id === "L1" ? null : await withBank();
    if (id !== "L1" && !b) return;
    setProgress((q) => ({
      ...q, settings: { ...q.settings, startAt: id },
      words: b ? place(q.words, wordsBefore(b, id), dayNumber()) : q.words
    }));
  }

  function onFinish(info: FinishInfo) {
    let out = { xp: 0, streak: 0 };
    setProgress((q) => {
      const r = finish(q, { kind: lesson!.kind, perfect: info.perfect, accuracy: info.accuracy, stationId: lesson!.stationId, task: lesson!.task });
      out = { xp: r.xp, streak: currentStreak(r.p) };
      return r.p;
    });
    return out;
  }

  function onTalkDone(topic: Topic, r: Report) {
    let xp = 0;
    setProgress((q) => {
      const f = finish(q, { kind: "talk", perfect: false, accuracy: 1, task: "speak" });
      xp = f.xp;
      const rank = { again: 0, good: 1, great: 2 };
      const old = q.talks[topic.id];
      const verdict = old && rank[old.verdict] > rank[r.verdict] ? old.verdict : r.verdict;
      return { ...f.p, talks: { ...q.talks, [topic.id]: { verdict, times: (old?.times ?? 0) + 1, last: localDay() } } };
    });
    return { xp };
  }

  const xpToday = todayXp(p);
  const streak = currentStreak(p);
  let screen;
  if (lesson) {
    screen = <LessonScreen key={lesson.n} spec={lesson} onClose={() => setLesson(null)} onFinish={onFinish} />;
  } else if (talk) {
    screen = <TalkScreen key={talk.id} topic={talk} unit={talkUnit(talk, currentUnit(p))} onClose={() => { openWord(null); setTalk(null); }} onDone={(r) => onTalkDone(talk, r)} />;
  } else if (player) {
    screen = <Player {...player} onClose={() => setPlayer(null)} onDone={() => { setProgress((q) => tickTask(q, "listen", 5)); toast("+5 XP for listening"); }} />;
  } else {
    screen = (
      <div className="app">
        <header className="top">
          <div className="brand">
            <Bear size={34} />
            <span>Bravolingo</span>
          </div>
          <div className="top-stats">
            <span className={`pill ${streak ? "" : "dim"}`} aria-label={`${streak} day streak`}><IconStreak size={18} />{streak}</span>
            {tab !== "home" && (
              <Ring value={xpToday / p.settings.goal} size={34} stroke={4}>
                <span className="ring-xp" aria-label={`${xpToday} of ${p.settings.goal} XP today`}>{xpToday}</span>
              </Ring>
            )}
            {p.settings.heartsOn && (
              <span className="pill hearts-pill" aria-label={`${heartsNow(p)} hearts`}><IconHeart size={18} />{heartsNow(p)}</span>
            )}
            <button className="icon-btn" onClick={() => setSettings(true)} aria-label="Settings"><IconGear size={22} /></button>
          </div>
        </header>

        <main className="content">
          {settings ? (
            <Settings onBack={() => setSettings(false)} onPlace={(id) => void placeAt(id)} />
          ) : tab === "home" ? (
            <Home go={(t) => void go(t)} onPlace={(id) => void placeAt(id)} onPractice={startPractice} onWords={() => setTab("words")} />
          ) : tab === "course" ? (
            <Course onStart={startStation} />
          ) : tab === "words" ? (
            <Words
              onRound={(w, r, t) => void startRound(w, r, t)}
              onGender={(w) => setLesson({ title: "der, die or das?", kind: "words", exercises: buildGender(w) })}
              onListen={(w, title) => setPlayer({ title, items: w.map(toItem) })}
            />
          ) : tab === "talk" ? (
            <TalkTab onTalk={setTalk} onSetup={() => setSettings(true)} onDrill={(l) => startDrill(l)} onPractice={startEcht} onListen={(l) => setPlayer({ title: unitName(l).en, start: "echo", items: l.sentences.map((s) => ({ de: s.de, en: s.en })) })} />
          ) : (
            <Grammar onLearn={(l) => startStation({ lektion: l, kind: "grammar", id: `${l.id}-grammar` })} />
          )}
        </main>

        <nav className="tabbar">
          {TABS.map(({ id, label: name, Icon }) => (
            <button
              key={id} className={!settings && tab === id ? "on" : ""} aria-current={!settings && tab === id ? "page" : undefined}
              onClick={() => {
                setSettings(false);
                setTab(id);
              }}
            >
              <Icon size={24} />
              <span>{name}</span>
            </button>
          ))}
        </nav>
      </div>
    );
  }
  return <>{screen}<WordSheet /><Toaster /></>;
}
