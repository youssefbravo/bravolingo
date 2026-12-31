/* Full-screen lesson: close X, progress bar and hearts on top, the exercise,
   a big check button at the bottom, then the feedback bar. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { chime } from "../../audio/chime";
import { say, stopSpeech } from "../../audio/tts";
import { getBank } from "../../content/bank";
import { grade, type Result } from "../../engine/check";
import { UNSCORED, type Exercise } from "../../engine/exercises";
import { label } from "../../engine/gender";
import { canMark, type Round } from "../../engine/words";
import { accuracy, answer, dropWord, isDone, progress, startSession, type SessionState } from "../../engine/session";
import type { Guide } from "../../content/lessons";
import { prefetch } from "../../audio/voice";
import { clearMistake, commitWord, heartsNow, loseHeart, memorize, nextHeartIn, recordMistake, type FinishKind } from "../../state/game";
import { getProgress, setProgress, useProgress, type Task } from "../../state/store";
import { Bear, De } from "../common/Bits";
import { toast } from "../common/Toast";
import { openWord, Tap } from "../common/Word";
import { IconBolt, IconCheck, IconHeart, IconStreak, IconX } from "../common/Icons";
import { AskButton } from "../talk/Ask";
import { ExerciseView, titleFor } from "./Exercises";
import { GuideView } from "./GuideView";

export interface LessonSpec {
  title: string;
  color?: string;
  kind: FinishKind;
  stationId?: string;
  exercises: Exercise[];
  /** guided grammar lesson shown before the first exercise */
  guide?: { unit: string; guide: Guide; known: boolean };
  /** which part of the daily plan this counts for */
  task?: Task;
  /** word session: how results are written to memory */
  words?: { round: Round | null; last: Record<string, number> };
  /** offered on the end screen */
  again?: { label: string; go: () => void };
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
  const [intro, setIntro] = useState(!!spec.guide);
  const [guideAt, setGuideAt] = useState(0);
  const [end, setEnd] = useState<null | { xp: number; streak: number; acc: number; ms: number }>(null);
  const [combo, setCombo] = useState(0);
  const [report, setReport] = useState<{ id: string; ok: boolean }[]>([]);
  // Memory as it was when the session began: decides who may be marked as memorized.
  const [before] = useState(() => getProgress().words);
  const extraMistakes = useRef(0);
  const started = useRef(Date.now());
  const startLen = spec.exercises.length;
  const ex = st.queue[0];
  // Fehler üben and drills never cost hearts.
  const heartsOn = p.settings.heartsOn && (spec.kind === "station" || spec.kind === "test");
  const hearts = heartsNow(p);
  const [outOfHearts, setOutOfHearts] = useState(() => heartsOn && hearts <= 0);

  useEffect(() => void prefetch(spec.exercises.map((e) => pairOf(e)?.[0] ?? "").filter(Boolean)), [spec]);

  function wrongTap() {
    extraMistakes.current++;
    if (heartsOn) setProgress((q) => loseHeart(q));
  }

  function check(v = value) {
    if (!ex || result) return;
    const r = grade(ex, v);
    setResult(r);
    if (UNSCORED.includes(ex.kind)) return;
    if (ex.kind !== "match") chime(r.ok ? "right" : "wrong");
    setCombo(r.ok ? combo + 1 : 0);
    if (ex.word) {
      // The memory engine brings words back; no need for the mistakes list.
    } else if (r.ok) {
      setProgress((q) => clearMistake(q, ex.key));
    } else {
      setProgress((q) => {
        let n = recordMistake(q, ex);
        if (heartsOn) n = loseHeart(n);
        return n;
      });
    }
    // Always hear the full German once it has been answered.
    const pair = pairOf(ex);
    if (pair && !["listenPick", "dictation", "article", "speak", "listenNumber"].includes(ex.kind)) setTimeout(() => say(pair[0]), 260);
  }

  function next(skipped = false) {
    const ok = skipped ? false : result?.ok ?? true;
    const ns = answer(st, ok, skipped);
    if (ex?.word && spec.words && !ns.queue.some((e) => e.word === ex.word)) settle(ex.word, ns);
    advance(ns);
  }

  /** A word's last exercise is done: write the result to memory right away, so
      leaving in the middle loses nothing. */
  function settle(id: string, ns: SessionState) {
    const seen = spec.exercises.filter((e) => e.word === id && e.key in ns.first);
    if (!seen.length) return;
    const ok = seen.every((e) => ns.first[e.key]);
    setProgress((q) => commitWord(q, id, ok, spec.words!.round, spec.words!.last[id] ?? 0));
    setReport((r) => [...r, { id, ok }]);
  }

  function memorized() {
    const id = ex?.word;
    if (!id) return;
    setProgress((q) => memorize(q, id));
    const w = getBank()?.byId.get(id);
    toast(`${w ? label(w) : "Word"}: out of the rounds. One check in 30 days.`);
    setReport((r) => [...r, { id, ok: true }]);
    advance(dropWord(st, id));
  }

  function advance(ns: SessionState) {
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
      chime("done");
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

  if (end) return <EndScreen title={spec.title} {...end} perfect={st.mistakes + extraMistakes.current === 0} report={report} again={spec.again} onDone={onClose} />;
  if (outOfHearts) return <NoHearts onClose={onClose} onGoOn={() => {
    setProgress((q) => ({ ...q, settings: { ...q.settings, heartsOn: false } }));
    setOutOfHearts(false);
  }} />;

  if (intro && spec.guide) {
    return (
      <div className="lesson">
        <LessonTop onClose={onClose} value={guideAt} hearts={null} />
        <GuideView {...spec.guide} onProgress={setGuideAt} onDone={() => { stopSpeech(); setIntro(false); }} />
      </div>
    );
  }

  if (!ex) return null;
  const isCard = UNSCORED.includes(ex.kind);
  const markable = !!ex.word && !!spec.words && canMark(before[ex.word]) && (!result || result.ok);
  const mark = markable ? (
    <button className="btn btn-ghost memorized" onClick={memorized}><IconCheck size={18} /> I memorized this, move on</button>
  ) : null;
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
        <Feedback ex={ex} given={value} result={result} combo={combo} mark={mark} onNext={() => next()} />
      ) : (
        <footer className="lesson-foot">
          {mark}
          {(ex.kind === "speak" || ex.kind === "answer") && (
            <button className="btn btn-ghost" onClick={() => next(true)}>Can't speak now</button>
          )}
          {isCard ? (
            <button className="btn btn-primary btn-big" onClick={() => next()}>{ex.kind === "wordCard" ? "Next" : ex.kind === "story" ? "Now the questions" : ex.kind === "talk" ? "I did it" : "Got it"}</button>
          ) : isMatch ? (
            <p className="hint center">Match all five pairs</p>
          ) : ex.kind === "article" ? (
            <p className="hint center">Tap the right article</p>
          ) : (
            <button className="btn btn-primary btn-big" disabled={!value.trim()} onClick={() => check()}>Check</button>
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

/** The full German and its English, for every kind of exercise. */
export function pairOf(ex: Exercise): [de: string, en: string] | null {
  switch (ex.kind) {
    case "choice": return ex.dir === "de-en" ? [ex.prompt, ex.answer] : [ex.answer, ex.prompt];
    case "listenPick": return [ex.answer, ex.en ?? ""];
    case "listenNumber": return [ex.word, String(ex.n)];
    case "tiles": return ex.to === "en" ? [ex.prompt, ex.answer] : [ex.answer, ex.prompt];
    case "type": return [ex.answer, ex.prompt];
    case "gap": return [ex.text.replace("___", ex.answer), ex.en];
    case "order": return [ex.answer, ex.en];
    case "speak": return [ex.de, ex.en];
    case "echtPick": return [ex.answer, ""];
    case "article": return [`${ex.answer} ${ex.noun}`, ex.en];
    case "dictation": return [ex.answer, ex.en];
    case "cloze": return [ex.full, ex.en];
    case "answer": return [ex.model, ex.modelEn];
    default: return null;
  }
}

const PRAISE = ["Correct!", "Correct!", "Exactly!", "Super!", "Great!", "Strong!", "Amazing!"];

function Feedback({ ex, given, result, combo, mark, onNext }: { ex: Exercise; given: string; result: Result; combo: number; mark: ReactNode; onNext: () => void }) {
  const ok = result.ok;
  const pair = pairOf(ex);
  let headline = ok ? PRAISE[Math.min(combo, PRAISE.length - 1)] : "Not quite.";
  if (ok && result.verdict === "umlaut") headline = "Correct, but watch the dots (ä ö ü)!";
  if (ok && result.verdict === "typo") headline = "Correct, but you have a typo.";
  if (ex.kind === "speak" && result.score !== undefined) {
    headline = ok ? `Very good! ${Math.round(result.score * 100)} % of the words` : `${Math.round(result.score * 100)} % of the words. Try it again later.`;
  }
  if (ex.kind === "answer") headline = ok ? "Good, that answers it!" : "Hmm, I expected something else.";
  if (ex.kind === "question" && !ok) headline = `Not quite. It's: ${ex.answer}`;
  const other = ok && ex.kind === "type" && result.correct !== ex.answer;
  const showWhy = result.why && ex.kind !== "dictation" && (!ok || ["echtPick", "question", "article", "cloze", "gap"].includes(ex.kind));
  return (
    <footer className={`feedback ${ok ? "ok" : "bad"}`} role="status">
      <div className="feedback-text">
        <strong className="feedback-head">{headline}{ok && combo >= 5 && <span className="combo">{combo} in a row</span>}</strong>
        {other && <p className="feedback-why">Also right: “{result.correct}”. We were looking for:</p>}
        {pair && (
          <div className="feedback-pair">
            <button className="audio-inline" onClick={() => say(pair[0])} aria-label="Play">▶</button>
            <p className="feedback-answer">
              {ex.kind === "answer" ? <span className="feedback-label">For example: </span> : !ok && <span className="feedback-label">Correct answer: </span>}
              <Tap text={pair[0]} />
              {pair[1] && <small>{pair[1]}</small>}
            </p>
          </div>
        )}
        {showWhy && <p className="feedback-why">{result.why}</p>}
      </div>
      {mark}
      {!ok && pair && <AskButton label="Why?" about={`An exercise ("${titleFor(ex)}"). Correct German: "${pair[0]}" (${pair[1]}). The learner answered: "${given}".${result.why ? ` Hint shown: ${result.why}` : ""}`} />}
      <button className={`btn btn-big ${ok ? "btn-ok" : "btn-bad"}`} onClick={onNext} autoFocus>Continue</button>
    </footer>
  );
}

function fmt(ms: number) {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function EndScreen({ title, xp, streak, acc, ms, perfect, report, again, onDone }: {
  title: string; xp: number; streak: number; acc: number; ms: number; perfect: boolean;
  report: { id: string; ok: boolean }[]; again?: LessonSpec["again"]; onDone: () => void;
}) {
  const bank = getBank();
  return (
    <div className="lesson end">
      {perfect && <div className="confetti" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ ["--i" as string]: i }} />)}</div>}
      <main className="end-body">
        <Bear size={120} mood="wow" />
        <h1>{perfect ? "Perfect!" : "Done!"}</h1>
        <p className="end-sub">{title}</p>
        <div className="stats">
          <div className="stat xp"><IconBolt size={20} /><b>+{xp}</b><span>XP</span></div>
          <div className="stat acc"><b>{Math.round(acc * 100)} %</b><span>accuracy</span></div>
          <div className="stat time"><b>{fmt(ms)}</b><span>time</span></div>
          <div className="stat streak"><IconStreak size={20} /><b>{streak}</b><span>day streak</span></div>
        </div>
        {report.length > 0 && bank && (
          <ul className="report" aria-label="Words in this session">
            {report.map(({ id, ok }) => {
              const w = bank.byId.get(id);
              return w ? (
                <li key={id}>
                  <button className={ok ? "good" : "again"} onClick={() => openWord({ word: w })}>
                    <De text={label(w)} /><small>{ok ? w.en : "back tomorrow"}</small>
                  </button>
                </li>
              ) : null;
            })}
          </ul>
        )}
      </main>
      <footer className="lesson-foot">
        {again && <button className="btn btn-ghost" onClick={again.go}>{again.label}</button>}
        <button className="btn btn-primary btn-big" onClick={onDone} autoFocus>Continue</button>
      </footer>
    </div>
  );
}

function NoHearts({ onClose, onGoOn }: { onClose: () => void; onGoOn: () => void }) {
  const p = useProgress();
  const ms = nextHeartIn(p) ?? 0;
  return (
    <div className="lesson end">
      <main className="end-body">
        <Bear size={110} mood="sad" />
        <h1>No hearts left</h1>
        <p className="end-sub">Next heart in {Math.ceil(ms / 60000)} min. Finish a “Fix mistakes” round to earn one now, or switch hearts off and keep learning. You can switch them back on in Settings.</p>
      </main>
      <footer className="lesson-foot">
        <button className="btn btn-ghost" onClick={onClose}>Stop here</button>
        <button className="btn btn-primary btn-big" onClick={onGoOn}>Keep going without hearts</button>
      </footer>
    </div>
  );
}
