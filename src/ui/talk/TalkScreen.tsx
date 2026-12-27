/* One conversation: the partner speaks, you answer by voice or typing, every
   answer gets a verdict, and at the end the teacher tells you how it went. */
import { useEffect, useRef, useState } from "react";
import { Talk, type Report, type Topic, type Turn } from "../../ai/coach";
import { canTranscribe, record } from "../../ai/liveVoice";
import { chime } from "../../audio/chime";
import { listen, sttAvailable } from "../../audio/stt";
import { sayAsync, stopSpeech } from "../../audio/tts";
import type { Lektion } from "../../content/types";
import { Audio, Bear } from "../common/Bits";
import { IconMic, IconX } from "../common/Icons";
import { Tap } from "../common/Word";
import { Mixed } from "../lesson/Mixed";
import { VERDICT } from "./TalkTab";

interface Line { me?: string; turn?: Turn; live?: string }
const MIN_TURNS = 3;

export function TalkScreen({ topic, unit, onClose, onDone }: { topic: Topic; unit: Lektion; onClose: () => void; onDone: (r: Report) => { xp: number } }) {
  const [talk] = useState(() => new Talk(topic, unit));
  const [lines, setLines] = useState<Line[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [text, setText] = useState("");
  const [mic, setMic] = useState<"off" | "starting" | "on" | "writing">("off");
  const [help, setHelp] = useState(false);
  const [english, setEnglish] = useState<number[]>([]);
  const [report, setReport] = useState<(Report & { xp: number }) | null>(null);
  const [judging, setJudging] = useState(false);
  const failed = useRef<string | null | undefined>(undefined);
  const stopMic = useRef<(() => void) | null>(null);
  const ctl = useRef(new AbortController());
  const end = useRef<HTMLDivElement>(null);
  const mine = lines.filter((l) => l.me !== undefined).length;
  const last = [...lines].reverse().find((l) => l.turn)?.turn;

  async function send(t: string | null) {
    const signal = ctl.current.signal;
    stopSpeech();
    setErr("");
    setHelp(false);
    setBusy(true);
    failed.current = undefined;
    if (t !== null) setLines((x) => [...x, { me: t }]);
    setLines((x) => [...x, { live: "" }]);
    const put = (l: Line) => setLines((x) => [...x.slice(0, -1), l]);
    let spoken = false;
    try {
      const turn = await talk.say(t, (r) => {
        if (signal.aborted) return;
        put({ live: r.text });
        if (r.done && !spoken) {
          spoken = true;
          void sayAsync(r.text, { live: true });
        }
      }, signal);
      if (signal.aborted) return;
      put({ turn });
      if (t !== null) chime(turn.verdict === "wrong" ? "wrong" : "right");
      if (!spoken) void sayAsync(turn.reply, { live: true });
    } catch (e) {
      if (signal.aborted) return;
      setLines((x) => x.slice(0, t === null ? -1 : -2));
      if (t !== null) setText(t);
      failed.current = t;
      setErr((e as Error).message);
    }
    setBusy(false);
  }

  useEffect(() => {
    // React's development double mount: start again with a fresh signal.
    ctl.current = new AbortController();
    const c = ctl.current;
    const t = setTimeout(() => void send(null), 0);
    return () => {
      clearTimeout(t);
      c.abort();
      stopMic.current?.();
      stopSpeech();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Newer browsers return a promise here, which React would call as a clean-up.
  useEffect(() => { void end.current?.scrollIntoView?.({ block: "end", behavior: "smooth" }); }, [lines, help, err]);

  const canMic = canTranscribe() || sttAvailable();
  async function toggleMic() {
    if (mic === "on") {
      if (canTranscribe()) setMic("writing");
      stopMic.current?.();
      return;
    }
    if (mic !== "off") return;
    stopSpeech();
    setErr("");
    const h = { onError: setErr, onEnd: () => { stopMic.current = null; setMic("off"); } };
    if (canTranscribe()) {
      setMic("starting");
      let over = false;
      const stop = await record({ ...h, onText: (t) => setText(t), onEnd: () => { over = true; h.onEnd(); } });
      if (over) return;
      stopMic.current = stop;
      if (ctl.current.signal.aborted) return stop();
      setMic("on");
    } else {
      setMic("on");
      stopMic.current = listen({ ...h, onText: (t) => setText(t) });
    }
  }

  async function finish() {
    stopSpeech();
    stopMic.current?.();
    setJudging(true);
    setErr("");
    const signal = ctl.current.signal;
    try {
      const r = await talk.report(signal);
      if (signal.aborted) return;
      setReport({ ...r, ...onDone(r) });
      chime("done");
    } catch (e) {
      if (!signal.aborted) setErr((e as Error).message);
    }
    if (!signal.aborted) setJudging(false);
  }

  if (report) return <ReportView topic={topic} r={report} onClose={onClose} />;

  return (
    <div className="lesson talk">
      <header className="lesson-top talk-top">
        <button className="icon-btn" onClick={onClose} aria-label="Leave talk"><IconX /></button>
        <div className="talk-title"><b>{topic.pic} {topic.title}</b><small>Your job: {topic.goal}</small></div>
        <button className="btn btn-small btn-secondary" disabled={(mine < MIN_TURNS && !last?.goal_reached) || busy || judging} onClick={() => void finish()}>{judging ? "Checking" : "Finish"}</button>
      </header>
      <main className="lesson-body talk-log" aria-live="polite">
        {lines.map((l, i) => {
          if (l.me !== undefined) {
            const v = lines[i + 1]?.turn;
            return (
              <div key={i} className="me">
                <p lang="de">{l.me}</p>
                {v && <Verdict v={v} />}
              </div>
            );
          }
          const de = l.turn?.reply ?? l.live ?? "";
          return (
            <div key={i} className="them">
              <Bear size={40} />
              <div>
                {de ? <p><Tap text={de} /></p> : <span className="dots" aria-label="Thinking"><i /><i /><i /></span>}
                {l.turn && (
                  <div className="them-tools">
                    <Audio text={de} live />
                    {english.includes(i)
                      ? <small>{l.turn.reply_en}</small>
                      : <button className="link" onClick={() => setEnglish((x) => [...x, i])}>In English</button>}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {last?.goal_reached && !busy && <p className="goal-note">You did your job here. Keep talking, or tap Finish to see how you did.</p>}
        {judging && <p className="hint center">Reading your answers …</p>}
        {err && (
          <p className="hint err" role="alert">
            {err} {failed.current === null && <button className="link" onClick={() => void send(null)}>Try again</button>}
          </p>
        )}
        <div ref={end} />
      </main>
      <footer className="lesson-foot talk-foot">
        {help && last && (
          <div className="ideas">
            {last.ideas.map((s) => (
              <button key={s.de} onClick={() => { setText(s.de); setHelp(false); void sayAsync(s.de, { live: true }); }}>
                <b lang="de">{s.de}</b><small>{s.en}</small>
              </button>
            ))}
          </div>
        )}
        <form className="talk-form" onSubmit={(e) => {
          e.preventDefault();
          const t = text.trim();
          if (!t || busy || judging || !last) return;
          setText("");
          void send(t);
        }}>
          <textarea
            rows={2} value={text} onChange={(e) => setText(e.target.value)} aria-label="Your answer" lang="de"
            placeholder={mic === "on" ? "Listening …" : mic === "writing" ? "Writing it down …" : "Answer in German. Stuck? Write it in English."}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
          {canMic && !text.trim() ? (
            <button type="button" className={`talk-mic ${mic === "on" ? "on" : ""}`} disabled={busy || !last || mic === "starting" || mic === "writing"} onClick={() => void toggleMic()} aria-label={mic === "on" ? "Stop recording" : "Speak"}><IconMic size={28} /></button>
          ) : (
            <button className="btn btn-primary" disabled={!text.trim() || busy || judging || !last || mic === "on"}>Send</button>
          )}
        </form>
        <div className="talk-help">
          <button className="link" disabled={!last || busy} aria-expanded={help} onClick={() => setHelp(!help)}>{help ? "Hide ideas" : "What could I say?"}</button>
          <small>{canMic ? "Tap the mic and speak" : "Use the mic on your German keyboard to speak"}</small>
        </div>
      </footer>
    </div>
  );
}

function Verdict({ v }: { v: Turn }) {
  if (v.verdict === "start") return null;
  if (v.verdict === "perfect" || !v.better) return <div className="check good"><b>Perfect</b></div>;
  return (
    <div className={`check ${v.verdict === "wrong" ? "bad" : "okay"}`}>
      <b>{v.verdict === "wrong" ? "Not right yet" : "Okay, but better:"}</b>
      <div className="check-line"><Audio text={v.better} slow={false} live /><Tap text={v.better} /></div>
      {v.why && <p><Mixed text={v.why} /></p>}
    </div>
  );
}

function ReportView({ topic, r, onClose }: { topic: Topic; r: Report & { xp: number }; onClose: () => void }) {
  return (
    <div className="lesson">
      <main className="lesson-body report-body">
        <div className="report-head">
          <Bear size={96} mood={r.verdict === "again" ? "happy" : "wow"} />
          <span className={`verdict v-${r.verdict}`}>{VERDICT[r.verdict]}</span>
          <h1>{r.headline}</h1>
          <p className="lead">{topic.title} · +{r.xp} XP</p>
          <p>{r.summary}</p>
        </div>
        {r.good.length > 0 && <section><h2>You did this well</h2><ul className="ticks">{r.good.map((g) => <li key={g}><Mixed text={g} /></li>)}</ul></section>}
        {r.fixes.length > 0 && (
          <section>
            <h2>Fix these</h2>
            <ul className="fixes">
              {r.fixes.map((f, i) => (
                <li key={i}>
                  <s lang="de">{f.said}</s>
                  <div className="check-line"><Audio text={f.better} slow={false} live /><Tap text={f.better} /></div>
                  <small><Mixed text={f.why} /></small>
                </li>
              ))}
            </ul>
          </section>
        )}
        {r.words.length > 0 && (
          <section>
            <h2>Words to keep</h2>
            <ul className="phrase-list">{r.words.map((w) => <li key={w.de}><Audio text={w.de} slow={false} live /><div><Tap text={w.de} /><small>{w.en}</small></div></li>)}</ul>
          </section>
        )}
      </main>
      <footer className="lesson-foot"><button className="btn btn-primary btn-big" onClick={onClose}>Done</button></footer>
    </div>
  );
}
