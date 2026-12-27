/* A guided grammar lesson: Bravo explains one idea, you hear examples, answer
   a question, and at the end say the rules from memory. */
import { useEffect, useMemo, useState } from "react";
import { chime } from "../../audio/chime";
import { sayAsync, sayRecorded, stopSpeech } from "../../audio/tts";
import { hasClip, prefetch } from "../../audio/voice";
import { narrationKey, spoken, type Guide } from "../../content/lessons";
import { rng, shuffle } from "../../engine/text";
import { Audio, Bear } from "../common/Bits";
import { IconSpeaker } from "../common/Icons";
import { AskButton } from "../talk/Ask";
import { Focus, Mixed } from "./Mixed";

type Screen = { kind: "teach" | "ask"; i: number } | { kind: "rules" };

export function GuideView({ unit, guide, onProgress, known = false, onDone }: { unit: string; guide: Guide; onProgress: (v: number) => void; known?: boolean; onDone: () => void }) {
  const screens = useMemo<Screen[]>(() => [...guide.steps.flatMap((_, i) => [{ kind: "teach" as const, i }, { kind: "ask" as const, i }]), { kind: "rules" }], [guide]);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState<number[]>([]);
  const s = screens[at];

  useEffect(() => { onProgress(at / screens.length); }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    void prefetch(guide.steps.flatMap((x, i) => [narrationKey(unit, i), ...x.ex.map(([de]) => spoken(de))]));
    return stopSpeech;
  }, [guide, unit]);

  // Bravo talks as soon as an idea appears, then the examples are read out.
  useEffect(() => {
    if (s.kind !== "teach") return;
    let live = true;
    void (async () => {
      await sayRecorded(narrationKey(unit, s.i));
      if (!live) return;
      for (const [de] of guide.steps[s.i].ex) {
        await new Promise((r) => setTimeout(r, 350));
        if (!live) return;
        await sayAsync(spoken(de));
      }
    })();
    return () => {
      live = false;
      stopSpeech();
    };
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => {
    setPicked(null);
    if (at + 1 < screens.length) setAt(at + 1);
    else onDone();
  };

  if (s.kind === "rules") {
    const all = open.length === guide.rules.length;
    return (
      <>
        <main className="lesson-body guide" key="rules">
          <h2 className="ex-title">Now say the rules</h2>
          <p className="lead">Say each missing part out loud. Then tap to check yourself.</p>
          <ol className="rules">
            {guide.rules.map((r, i) => (
              <li key={i}>
                <button className={open.includes(i) ? "open" : ""} onClick={() => setOpen((o) => (o.includes(i) ? o : [...o, i]))}>
                  <span>{r.split(/\*\*(.+?)\*\*/).map((t, j) => (j % 2 ? (open.includes(i) ? <mark key={j}>{t}</mark> : <span key={j} className="blank" aria-label="hidden">{"\u00a0?\u00a0"}</span>) : t))}</span>
                </button>
              </li>
            ))}
          </ol>
          {all && <section className="hook"><span aria-hidden="true">💡</span><p><b>Remember it like this:</b> {guide.trick}</p></section>}
        </main>
        <footer className="lesson-foot">
          <button className="btn btn-primary btn-big" disabled={!all} onClick={next}>{all ? "I know them. Let's practise" : "Tap each rule to check"}</button>
        </footer>
      </>
    );
  }

  const step = guide.steps[s.i];
  if (s.kind === "teach") {
    const key = narrationKey(unit, s.i);
    return (
      <>
        <main className="lesson-body guide" key={at}>
          <h2 className="ex-title">{step.h}</h2>
          <div className="teacher">
            <Bear size={64} />
            <div className="bubble">
              <p><Mixed text={step.text} /></p>
              {hasClip(key) && <button className="hear" onClick={() => void sayRecorded(key)}><IconSpeaker size={18} /> Hear it again</button>}
            </div>
          </div>
          <ul className="ex-cards">
            {step.ex.map(([de, en]) => (
              <li key={de}>
                <Audio text={spoken(de)} slow={false} />
                <div><b lang="de"><Focus text={de} /></b><span>{en}</span></div>
              </li>
            ))}
          </ul>
        </main>
        <footer className="lesson-foot">
          {known && at === 0 && <button className="btn btn-ghost" onClick={onDone}>I know this rule. Go to the exercises</button>}
          <AskButton about={`Grammar topic "${guide.title}", idea "${step.h}": ${step.text}`} label="I don't get it" />
          <button className="btn btn-primary btn-big" onClick={next}>Got it</button>
        </footer>
      </>
    );
  }

  const q = step.q;
  const right = q.options[0];
  const options = shuffle(q.options, rng(at * 7 + unit.length + q.q.length));
  const ok = picked === right;
  return (
    <>
      <main className="lesson-body guide" key={at}>
        <h2 className="ex-title">Quick check</h2>
        <p className="quiz-q">{q.q}</p>
        <div className="options" role="radiogroup">
          {options.map((o, i) => (
            <button
              key={o} type="button" role="radio" aria-checked={picked === o} disabled={!!picked}
              className={`option ${picked ? (o === right ? "is-right" : o === picked ? "is-wrong" : "") : ""}`}
              onClick={() => {
                setPicked(o);
                chime(o === right ? "right" : "wrong");
              }}
            >
              <span className="option-num">{i + 1}</span><span>{o}</span>
            </button>
          ))}
        </div>
      </main>
      {picked ? (
        <footer className={`feedback ${ok ? "ok" : "bad"}`} role="status">
          <div className="feedback-text">
            <strong className="feedback-head">{ok ? "Right!" : "Not quite."}</strong>
            <p className="feedback-why"><Mixed text={q.why} /></p>
          </div>
          <button className={`btn btn-big ${ok ? "btn-ok" : "btn-bad"}`} onClick={next} autoFocus>Continue</button>
        </footer>
      ) : (
        <footer className="lesson-foot"><p className="hint center">Tap an answer</p></footer>
      )}
    </>
  );
}
