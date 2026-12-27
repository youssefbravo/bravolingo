/* Home: today's plan as a U-Bahn departure board, one button to go on. */
import { useMemo } from "react";
import { lektionen, LEVELS } from "../../content";
import { levelSize, TOTAL_WORDS, useBank } from "../../content/bank";
import { TIPS } from "../../content/tips";
import { currentRef, currentUnit, STARTS } from "../../engine/course";
import { STATIONS } from "../../engine/session";
import { currentRound, dayNumber, dueIds, roundCounts, ROUNDS, wordStats } from "../../engine/words";
import { currentStreak, localDay, planDone, todayXp } from "../../state/game";
import { useProgress, type Task } from "../../state/store";
import { Audio, Bear, Ring } from "../common/Bits";
import { Tap } from "../common/Word";

export interface HeuteProps {
  go: (t: Task) => void;
  onPlace: (id: string) => void;
  onPractice: () => void;
  onWords: () => void;
}

const greeting = (h: number) => (h < 5 ? "Gute Nacht" : h < 11 ? "Guten Morgen" : h < 18 ? "Guten Tag" : "Guten Abend");

export function Heute({ go, onPlace, onPractice, onWords }: HeuteProps) {
  const p = useProgress();
  const { bank, error, retry } = useBank();
  const now = new Date();
  const today = dayNumber(now);
  const due = useMemo(() => dueIds(p.words, today).length, [p.words, today]);
  const did = planDone(p);
  const unit = currentUnit(p);
  const ref = currentRef(p);
  const lv = LEVELS.find((l) => l.id === unit.level)!;
  const words = bank?.level[lv.bank] ?? [];
  const round = bank ? currentRound(words, p.words) : 1;
  const counts = roundCounts(words, p.words);
  const stats = wordStats(p.words);

  if (p.settings.startAt === null) return <Placement onPlace={onPlace} />;

  const rows: { task: Task; line: string; color: string; to: string; info: string; min: number; done: boolean }[] = [
    { task: "review", line: "R", color: "#e0442b", to: "Wiederholen", info: due ? `${due} ${due === 1 ? "word" : "words"} due` : "nothing due", min: Math.max(1, Math.ceil(Math.min(due, 20) / 5)), done: due === 0 },
    { task: "words", line: "W", color: "#2f6fdb", to: round === 2 ? "Wörter, Runde 2" : round === 3 ? "Wörter, Runde 3" : "Neue Wörter", info: round ? `${p.settings.perSession} words, ${lv.bank.toUpperCase()}` : `${lv.bank.toUpperCase()} complete`, min: Math.round(p.settings.perSession * 0.6), done: !!did.words || !round },
    { task: "course", line: unit.line, color: unit.color, to: unit.title, info: ref ? STATIONS.find((s) => s.kind === ref.kind)!.name : "course complete", min: 5, done: !!did.course || !ref },
    { task: "speak", line: "S", color: "#23934a", to: "Laut sprechen", info: `8 sentences, ${unit.label}`, min: 4, done: !!did.speak },
    { task: "listen", line: "H", color: "#8a5cc2", to: "Freihändig hören", info: "German, pause, English", min: 5, done: !!did.listen }
  ];
  const next = rows.find((r) => !r.done);
  const xp = todayXp(p);
  const day = Math.floor(today);
  const echt = lektionen.slice(0, lektionen.indexOf(unit) + 1).flatMap((l) => l.echt);
  const phrase = echt[day % echt.length];
  const tip = TIPS[day % TIPS.length];

  return (
    <div className="tab-page heute">
      <section className="hello">
        <div>
          <h1>{greeting(now.getHours())}!</h1>
          <Week days={p.days} now={now} />
        </div>
        <Ring value={xp / p.settings.goal} size={72} stroke={8}><span className="goal-num">{xp}<small>/{p.settings.goal} XP</small></span></Ring>
      </section>

      <section className="board" aria-label="Today's plan">
        <header><span>Linie</span><span>Heute</span><span>Min</span></header>
        {rows.map((r) => (
          <button key={r.task} className={`board-row ${r.done ? "gone" : ""} ${r === next ? "next" : ""}`} onClick={() => go(r.task)}>
            <span className="board-line" style={{ background: r.color }}>{r.line}</span>
            <span className="board-to"><b>{r.to}</b><small>{r.info}</small></span>
            <span className="board-min">{r.done ? "✓" : r.min}</span>
          </button>
        ))}
      </section>
      <button className="btn btn-primary btn-big" onClick={() => go(next?.task ?? "words")}>
        {next ? `Weiter: ${next.to}` : "Plan done. Keep going with words"}
      </button>
      {error && <p className="hint err">Couldn't load the words. <button className="link" onClick={retry}>Try again</button></p>}
      {p.mistakes.length > 0 && (
        <button className="btn btn-secondary btn-big" onClick={onPractice}>Fehler üben ({p.mistakes.length})</button>
      )}

      <button className="rounds-card" onClick={onWords}>
        <h2>{lv.bank.toUpperCase()} words, three rounds</h2>
        {ROUNDS.map((r) => (
          <span key={r.n} className="round-row">
            <span className="round-n">{r.n}</span>
            <span className="round-name">{r.name}</span>
            <span className="track"><i style={{ width: `${(counts[r.n - 1] / levelSize(lv.bank)) * 100}%` }} /></span>
            <span className="round-count">{counts[r.n - 1]}</span>
          </span>
        ))}
        <small>{stats.met} of {TOTAL_WORDS} words met, {stats.known} memorized</small>
      </button>

      <section className="phrase">
        <h2>Echt Deutsch today</h2>
        <div className="phrase-line"><Audio text={phrase.real[0]} /><Tap className="echt-phrase" text={phrase.real[0]} /></div>
        <p className="lead">In the book: <span lang="de">{phrase.book}</span></p>
        <p>{phrase.note}</p>
      </section>

      <section className="trick">
        <h2>{tip.t}</h2>
        <p>{tip.x}</p>
      </section>
      <p className="small center muted">{currentStreak(p) > 1 ? `${currentStreak(p)} days in a row.` : "One session a day keeps the streak."}</p>
    </div>
  );
}

function Week({ days, now }: { days: string[]; now: Date }) {
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const today = localDay(now);
  return (
    <ol className="week" aria-label="This week">
      {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((d, i) => {
        const key = localDay(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
        return <li key={d} className={`${days.includes(key) ? "on" : ""} ${key === today ? "today" : ""}`}>{d}</li>;
      })}
    </ol>
  );
}

function Placement({ onPlace }: { onPlace: (id: string) => void }) {
  return (
    <div className="tab-page placement">
      <Bear size={92} />
      <h1>Wo bist du?</h1>
      <p className="lead">Where are you in your course? Everything before that point stays open, and its words come back a few each day so you can prove you still know them.</p>
      {STARTS.map((s) => (
        <button key={s.id} className="option start-option" onClick={() => onPlace(s.id)}>
          <span><b>{s.title}</b><small>{s.desc}</small></span>
        </button>
      ))}
      <p className="small muted">You can change this in Settings.</p>
    </div>
  );
}
