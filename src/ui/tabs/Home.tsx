/* Home: one thing to do now, then the rest of today, then how far you are. */
import { useMemo } from "react";
import { hasCoach } from "../../ai/keys";
import { lektionen, LEVELS } from "../../content";
import { levelSize, TOTAL_WORDS, useBank } from "../../content/bank";
import { unitName } from "../../content/names";
import { TIPS } from "../../content/tips";
import { currentRef, currentUnit, STARTS } from "../../engine/course";
import { stationsOf } from "../../engine/session";
import { currentRound, dayNumber, dueIds, roundCounts, wordStats } from "../../engine/words";
import { currentStreak, localDay, planDone, todayXp } from "../../state/game";
import { useProgress, type Task } from "../../state/store";
import { Audio, Bear, Ring } from "../common/Bits";
import { IconCheck } from "../common/Icons";
import { Tap } from "../common/Word";

export interface HomeProps {
  go: (t: Task) => void;
  onPlace: (id: string) => void;
  onPractice: () => void;
  onWords: () => void;
}

interface Step { task: Task; pic: string; name: string; info: string; min: number; done: boolean; button: string }

export function Home({ go, onPlace, onPractice, onWords }: HomeProps) {
  const p = useProgress();
  const { bank, error, retry } = useBank();
  const now = new Date();
  const today = dayNumber(now);
  const due = useMemo(() => dueIds(p.words, today).length, [p.words, today]);
  if (p.settings.startAt === null) return <Placement onPlace={onPlace} />;

  const did = planDone(p);
  const unit = currentUnit(p);
  const un = unitName(unit);
  const ref = currentRef(p);
  const stations = stationsOf(unit);
  const at = ref ? stations.findIndex((s) => s.kind === ref.kind) : -1;
  const lv = LEVELS.find((l) => l.id === unit.level)!;
  const words = bank?.level[lv.bank] ?? [];
  const round = bank ? currentRound(words, p.words) : 1;
  const counts = roundCounts(words, p.words);
  const stats = wordStats(p.words);
  const n = p.settings.perSession;

  const steps: Step[] = [
    { task: "course", pic: un.pic, name: un.en, info: ref ? `Step ${at + 1} of ${stations.length}: ${stations[at].name.toLowerCase()}` : "Whole course done", min: 5, done: !!did.course || !ref, button: "Start the lesson" },
    { task: "words", pic: "🧠", name: round === 2 ? "Remember your words" : round === 3 ? "Use your words" : `${n} new words`, info: round === 2 ? "Second time: write them yourself" : round === 3 ? "Third time: say them in a sentence" : "See them, hear them, recognise them", min: Math.round(n * 0.6), done: !!did.words || !round, button: "Learn the words" },
    { task: "speak", pic: "💬", name: hasCoach() ? "Talk with Bravo" : "Say it out loud", info: hasCoach() ? `A short chat: ${un.en.toLowerCase()}` : `8 sentences about ${un.en.toLowerCase()}`, min: 5, done: !!did.speak, button: "Start talking" },
    { task: "review", pic: "🔁", name: "Don't forget", info: due ? `${due} ${due === 1 ? "word is" : "words are"} waiting to be repeated` : "Nothing to repeat today", min: Math.max(1, Math.ceil(Math.min(due, 20) / 5)), done: due === 0 || !!did.review, button: "Repeat old words" }
  ];
  const next = steps.find((s) => !s.done);
  const doneN = steps.filter((s) => s.done).length;
  const xp = todayXp(p);
  const day = Math.floor(today);
  const echt = lektionen.slice(0, lektionen.indexOf(unit) + 1).flatMap((l) => l.echt);
  const phrase = echt[day % echt.length];
  const tip = TIPS[day % TIPS.length];
  const streak = currentStreak(p);

  return (
    <div className="tab-page home">
      {next ? (
        <section className="hero">
          <span className="hero-pic" aria-hidden="true">{next.pic}</span>
          <p className="hero-sub">{doneN === 0 ? "Start here" : `${doneN} of ${steps.length} done. Next:`}</p>
          <h1>{next.name}</h1>
          <p>{next.task === "course" ? `After this you can ${un.can}.` : `${next.info}.`}</p>
          <button className="btn btn-dark btn-big" onClick={() => go(next.task)}>{next.button}</button>
          <small>{next.task === "course" ? `${next.info}, about` : "About"} {next.min} minutes</small>
        </section>
      ) : (
        <section className="hero">
          <Bear size={84} mood="wow" />
          <h1>Done for today!</h1>
          <p>{streak > 1 ? `${streak} days in a row. See you tomorrow.` : "Come back tomorrow to start a streak."}</p>
          <button className="btn btn-dark btn-big" onClick={() => go("course")}>Do one more lesson</button>
        </section>
      )}
      {error && <p className="hint err">Couldn't load the words. <button className="link" onClick={retry}>Try again</button></p>}

      <section>
        <h2 className="section-title">Your plan today</h2>
        <ol className="plan">
          {steps.map((s) => (
            <li key={s.task} className={`${s.done ? "done" : ""} ${s === next ? "next" : ""}`}>
              <button onClick={() => go(s.task)}>
                <span className="plan-pic" aria-hidden="true">{s.done ? <IconCheck size={22} /> : s.pic}</span>
                <span className="plan-text"><b>{s.name}</b><small>{s.done ? "Done" : s.info}</small></span>
                {!s.done && <span className="plan-min">{s.min} min</span>}
              </button>
            </li>
          ))}
        </ol>
        <div className="two">
          <button className="btn btn-secondary" onClick={() => go("listen")}>🎧 Just listen</button>
          <button className="btn btn-secondary" disabled={!p.mistakes.length} onClick={onPractice}>Fix mistakes ({p.mistakes.length})</button>
        </div>
      </section>

      <section className="far">
        <div className="far-top">
          <div>
            <h2>How far you are</h2>
            <Week days={p.days} now={now} />
          </div>
          <Ring value={xp / p.settings.goal} size={68} stroke={8}><span className="goal-num">{xp}<small>of {p.settings.goal} XP</small></span></Ring>
        </div>
        <button className="far-words" onClick={onWords}>
          <span><b>{stats.met.toLocaleString("en")}</b> of {TOTAL_WORDS.toLocaleString("en")} words seen, <b>{stats.known}</b> memorized</span>
          <span className="track"><i style={{ width: `${(counts[0] / levelSize(lv.bank)) * 100}%` }} /></span>
          <small>{lv.bank.toUpperCase()}: {counts[0]} of {levelSize(lv.bank)}</small>
        </button>
      </section>

      <section className="phrase">
        <h2>What Germans really say</h2>
        <div className="phrase-line"><Audio text={phrase.real[0]} /><Tap className="echt-phrase" text={phrase.real[0]} /></div>
        <p className="lead">In class you learn: <span lang="de">{phrase.book}</span></p>
        <p>{phrase.note}</p>
      </section>

      <section className="trick">
        <h2>💡 {tip.t}</h2>
        <p>{tip.x}</p>
      </section>
    </div>
  );
}

function Week({ days, now }: { days: string[]; now: Date }) {
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const today = localDay(now);
  return (
    <ol className="week" aria-label="Days you learned this week">
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => {
        const key = localDay(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
        const on = days.includes(key);
        return <li key={d} aria-label={`${d}${on ? ", learned" : ""}`} className={`${on ? "on" : ""} ${key === today ? "today" : ""}`}>{d[0]}</li>;
      })}
    </ol>
  );
}

function Placement({ onPlace }: { onPlace: (id: string) => void }) {
  return (
    <div className="tab-page placement">
      <Bear size={92} />
      <h1>Hi, I'm Bravo. How much German do you know?</h1>
      <p className="lead">I'll start you in the right place. You can change this later in Settings.</p>
      {STARTS.map((s) => (
        <button key={s.id} className="option start-option" onClick={() => onPlace(s.id)}>
          <span><b>{s.title}</b><small>{s.desc}</small></span>
        </button>
      ))}
    </div>
  );
}
