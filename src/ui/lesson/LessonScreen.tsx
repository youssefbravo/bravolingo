/* Full-screen lesson: close X, progress bar and hearts on top, the exercise,
   a big check button at the bottom, then the feedback bar. */
import { useEffect, useRef, useState } from "react";
import { say } from "../../audio/tts";
import { grade, type Result } from "../../engine/check";
import { UNSCORED, type Exercise } from "../../engine/exercises";
import { accuracy, answer, isDone, progress, startSession, type SessionState } from "../../engine/session";
import type { GrammarCard } from "../../content/types";
import { clearMistake, heartsNow, loseHeart, nextHeartIn, recordMistake, type FinishKind } from "../../state/game";
import { getProgress, setProgress, useProgress } from "../../state/store";
import { Bear, GrammarCardView } from "../common/Bits";
import { IconBolt, IconHeart, IconStreak, IconX } from "../common/Icons";
import { ExerciseView, titleFor } from "./Exercises";

export interface LessonSpec {
  title: string;
  color?: string;
  kind: FinishKind;
  stationId?: string;
  exercises: Exercise[];
  /** grammar card shown before the first exercise */
  intro?: GrammarCard;
}

export interface FinishInfo {
  perfect: boolean;
  accuracy: number;
  ms: number;
}

export function LessonScreen({
  spec, onClose, onFinish
}: {
  spec: LessonSpec;
  onClose: () => void;
  /** award XP etc.; returns what to show on the end screen */
  onFinish: (info: FinishInfo) => { xp: number; streak: number };
}) {
  const p = useProgress();
  const [st, setSt] = useState<SessionState>(() => startSession(spec.exercises));
  const [value, setValue] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [intro, setIntro] = useState(!!spec.intro);
  const [end, setEnd] = useState<null | { xp: number; streak: number; acc: number; ms: number }>(null);
  const extraMistakes = useRef(0);
  const started = useRef(Date.now());
  const startLen = spec.exercises.length;
  const ex = st.queue[0];
  // Fehler üben and drills never cost hearts.
  const heartsOn = p.settings.heartsOn && spec.kind !== "practice" && spec.kind !== "drill";
  const hearts = heartsNow(p);
  const [outOfHearts, setOutOfHearts] = useState(() => heartsOn && hearts <= 0);

  function wrongTap() {
    extraMistakes.current++;
    if (heartsOn) setProgress((q) => loseHeart(q));
  }

  function check(v = value) {
    if (!ex || result) return;
    const r = grade(ex, v);
    setResult(r);
    if (UNSCORED.includes(ex.kind)) return;
    if (r.ok) {
      setProgress((q) => clearMistake(q, ex.key));
    } else {
      setProgress((q) => {
        let n = recordMistake(q, ex);
        if (heartsOn) n = loseHeart(n);
        return n;
      });
    }
    // Speak the right German answer after a written/built German answer.
    if (!r.ok && (ex.kind === "type" || ex.kind === "order" || (ex.kind === "tiles" && ex.to === "de"))) say(r.correct);
  }

  function next(skipped = false) {
    const ok = skipped ? false : result?.ok ?? true;
    const ns = answer(st, ok, skipped);
    setSt(ns);
    setValue("");
    setResult(null);
    if (heartsOn && heartsNow(getProgress()) <= 0 && !isDone(ns)) {
      setOutOfHearts(true);
      return;
    }
    if (isDone(ns)) {
      const ms = Date.now() - started.current;
      const acc = accuracy(ns);
      const perfect = ns.mistakes + extraMistakes.current === 0;
      const r = onFinish({ perfect, accuracy: acc, ms });
      setEnd({ ...r, acc, ms });
    }
  }

  // Enter key = check / continue (handy with a keyboard)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || intro || end || e.repeat) return;
      if (e.target instanceof HTMLButtonElement) return; // the focused button handles it
      e.preventDefault();
      if (result) next();
      else if (value.trim()) check();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (end) return <EndScreen title={spec.title} {...end} perfect={st.mistakes + extraMistakes.current === 0} onDone={onClose} />;
  if (outOfHearts) return <NoHearts onClose={onClose} />;

  if (intro && spec.intro) {
    return (
      <div className="lesson">
        <LessonTop onClose={onClose} value={0} hearts={heartsOn ? hearts : null} />
        <main className="lesson-body"><GrammarCardView card={spec.intro} color={spec.color} /></main>
        <footer className="lesson-foot">
          <button className="btn btn-primary btn-big" onClick={() => setIntro(false)}>Los geht's</button>
        </footer>
      </div>
    );
  }

  if (!ex) return null;
  const isCard = ex.kind === "echtCard";
  const isMatch = ex.kind === "match";

  return (
    <div className="lesson">
      <LessonTop onClose={onClose} value={progress(st, startLen)} hearts={heartsOn ? hearts : null} />
      <main className="lesson-body" key={ex.key + st.answered}>
        <h2 className="ex-title">{titleFor(ex)}</h2>
        <ExerciseView
          ex={ex} value={value} setValue={setValue} result={result}
          onAuto={(v) => check(v)} onWrongTap={wrongTap}
        />
      </main>
      {result && !isCard ? (
        <Feedback ex={ex} result={result} onNext={() => next()} />
      ) : (
        <footer className="lesson-foot">
          {ex.kind === "speak" && (
            <button className="btn btn-ghost" onClick={() => next(true)}>Can't speak now</button>
          )}
          {isCard ? (
            <button className="btn btn-primary btn-big" onClick={() => next()}>Verstanden</button>
          ) : isMatch ? (
            <p className="hint center">Match all five pairs</p>
          ) : (
            <button className="btn btn-primary btn-big" disabled={!value.trim()} onClick={() => check()}>Prüfen</button>
          )}
        </footer>
      )}
    </div>
  );
}

function LessonTop({ onClose, value, hearts }: { onClose: () => void; value: number; hearts: number | null }) {
  return (
    <header className="lesson-top">
      <button className="icon-btn" onClick={onClose} aria-label="Close lesson"><IconX /></button>
      <div className="bar" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className="bar-fill" style={{ width: `${value * 100}%` }} />
      </div>
      {hearts !== null && (
        <span className="hearts" aria-label={`${hearts} hearts`}>
          <IconHeart size={22} /> {hearts}
        </span>
      )}
    </header>
  );
}

function Feedback({ ex, result, onNext }: { ex: Exercise; result: Result; onNext: () => void }) {
  const ok = result.ok;
  const german = !(ex.kind === "tiles" && ex.to === "en") && ex.kind !== "choice" && ex.kind !== "match" && ex.kind !== "listenNumber";
  let headline = ok ? "Richtig!" : "Nicht ganz.";
  if (ok && result.verdict === "umlaut") headline = "Richtig, but watch the umlauts!";
  if (ok && result.verdict === "typo") headline = "Richtig, but you have a typo.";
  if (ex.kind === "speak" && result.score !== undefined) {
    headline = ok ? `Sehr gut! ${Math.round(result.score * 100)} % of the words` : `${Math.round(result.score * 100)} % of the words. Try it again later.`;
  }
  const showAnswer = !ok || result.verdict === "umlaut" || result.verdict === "typo";
  return (
    <footer className={`feedback ${ok ? "ok" : "bad"}`} role="status">
      <div className="feedback-text">
        <strong className="feedback-head">{headline}</strong>
        {showAnswer && result.correct && (
          <p className="feedback-answer">
            {!ok && <span className="feedback-label">Correct answer: </span>}
            <span lang={german ? "de" : "en"}>{result.correct}</span>
            {german && <button className="audio-inline" onClick={() => say(result.correct)} aria-label="Play">▶</button>}
          </p>
        )}
        {result.why && (!ok || ex.kind === "echtPick") && <p className="feedback-why">{result.why}</p>}
      </div>
      <button className={`btn btn-big ${ok ? "btn-ok" : "btn-bad"}`} onClick={onNext} autoFocus>Weiter</button>
    </footer>
  );
}

function fmt(ms: number) {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function EndScreen({ title, xp, streak, acc, ms, perfect, onDone }: { title: string; xp: number; streak: number; acc: number; ms: number; perfect: boolean; onDone: () => void }) {
  return (
    <div className="lesson end">
      <main className="end-body">
        <Bear size={120} mood="wow" />
        <h1>{perfect ? "Perfekt!" : "Geschafft!"}</h1>
        <p className="end-sub">{title}</p>
        <div className="stats">
          <div className="stat xp"><IconBolt size={20} /><b>+{xp}</b><span>XP</span></div>
          <div className="stat acc"><b>{Math.round(acc * 100)} %</b><span>accuracy</span></div>
          <div className="stat time"><b>{fmt(ms)}</b><span>time</span></div>
          <div className="stat streak"><IconStreak size={20} /><b>{streak}</b><span>day streak</span></div>
        </div>
      </main>
      <footer className="lesson-foot">
        <button className="btn btn-primary btn-big" onClick={onDone} autoFocus>Weiter</button>
      </footer>
    </div>
  );
}

function NoHearts({ onClose }: { onClose: () => void }) {
  const p = useProgress();
  const ms = nextHeartIn(p) ?? 0;
  return (
    <div className="lesson end">
      <main className="end-body">
        <Bear size={110} mood="sad" />
        <h1>Keine Herzen mehr</h1>
        <p className="end-sub">Next heart in {Math.ceil(ms / 60000)} min. Finish a "Fehler üben" round to earn one now, or turn hearts off in Settings.</p>
      </main>
      <footer className="lesson-foot">
        <button className="btn btn-primary btn-big" onClick={onClose}>OK</button>
      </footer>
    </div>
  );
}
