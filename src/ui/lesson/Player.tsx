/* Hands-free: listen and answer out loud while cooking or walking.
   Learn: German, pause, English, German again, example.
   Recall: English, pause to say it, German twice.
   Echo: German, pause to repeat, German. */
import { useEffect, useRef, useState } from "react";
import { sayAsync, stopSpeech, ttsAvailable } from "../../audio/tts";
import { Tap } from "../common/Word";
import { IconPause, IconPlay, IconSkip, IconX } from "../common/Icons";

export interface PlayItem { de: string; en: string; ex?: [string, string] }
type Mode = "learn" | "recall" | "echo";
const MODES: { id: Mode; name: string; hint: string }[] = [
  { id: "learn", name: "Learn", hint: "German, then the meaning" },
  { id: "recall", name: "Recall", hint: "English first, you say the German" },
  { id: "echo", name: "Echo", hint: "Repeat after the voice" }
];

export function Player({ title, items, start = "learn", onClose, onDone }: { title: string; items: PlayItem[]; start?: Mode; onClose: () => void; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [on, setOn] = useState(false);
  const [mode, setMode] = useState<Mode>(start);
  const [phase, setPhase] = useState<"de" | "you" | "en">("de");
  const heard = useRef(0);
  const counted = useRef(false);
  const it = items[i];

  useEffect(() => {
    if (!on || !it) return;
    let live = true;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const think = 900 + it.de.length * 90;
    const step = async (ph: typeof phase, f: () => Promise<unknown>) => {
      if (!live) return;
      setPhase(ph);
      await f();
    };
    const de = () => sayAsync(it.de);
    const en = () => sayAsync(it.en.replace(/\(.*?\)/g, ""), { lang: "en" });
    void (async () => {
      if (mode === "learn") {
        await step("de", de);
        await step("you", () => wait(think));
        await step("en", en);
        await step("de", de);
        if (it.ex) await step("de", async () => { await wait(300); if (live) await sayAsync(it.ex![0]); });
      } else if (mode === "recall") {
        await step("en", en);
        await step("you", () => wait(think + 1200));
        await step("de", de);
        await step("de", async () => { await wait(300); if (live) await de(); });
      } else {
        await step("de", de);
        await step("you", () => wait(think + it.de.length * 40));
        await step("de", de);
      }
      if (!live) return;
      await wait(500);
      if (!live) return;
      if (++heard.current >= Math.min(10, items.length) && !counted.current) {
        counted.current = true;
        onDone();
      }
      if (i + 1 < items.length) setI(i + 1);
      else setOn(false);
    })();
    return () => {
      live = false;
      stopSpeech();
    };
  }, [on, i, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the screen awake while playing: iPhones stop the voice when locked.
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let off = false;
    navigator.wakeLock.request("screen").then((l) => (off ? void l.release() : (lock = l)), () => {});
    return () => {
      off = true;
      void lock?.release();
    };
  }, [on]);

  const show = phase !== "you" || mode !== "recall";
  const jump = (n: number) => setI(Math.max(0, Math.min(items.length - 1, n)));
  if (!it) return null;
  return (
    <div className="lesson player">
      <header className="lesson-top">
        <button className="icon-btn" onClick={onClose} aria-label="Close player"><IconX /></button>
        <div className="bar" role="progressbar" aria-valuenow={i + 1} aria-valuemin={1} aria-valuemax={items.length}><div className="bar-fill" style={{ width: `${((i + 1) / items.length) * 100}%` }} /></div>
        <span className="count">{i + 1}/{items.length}</span>
      </header>
      <main className="player-body">
        <p className="lead">{title}</p>
        <div className="player-card">
          {mode === "recall" && phase !== "de" ? <span className="player-de hidden">? ? ?</span> : <Tap className="player-de" text={it.de} />}
          <span className="player-en">{show && (mode !== "learn" || phase !== "you") ? it.en : it.en.replace(/\S/g, "·")}</span>
          {it.ex && mode === "learn" && <p className="player-ex"><Tap text={it.ex[0]} /><small>{it.ex[1]}</small></p>}
        </div>
        <p className={`player-you ${on && phase === "you" ? "on" : ""}`}>{on && phase === "you" ? "Jetzt du!" : " "}</p>
        {!ttsAvailable() && <p className="hint err">This browser has no voice output.</p>}
      </main>
      <footer className="lesson-foot player-foot">
        <div className="seg">
          {MODES.map((m) => <button key={m.id} className={m.id === mode ? "on" : ""} onClick={() => setMode(m.id)}>{m.name}</button>)}
        </div>
        <p className="hint center">{MODES.find((m) => m.id === mode)!.hint}</p>
        <div className="player-ctl">
          <button className="icon-btn flip" onClick={() => jump(i - 1)} aria-label="Previous"><IconSkip size={30} /></button>
          <button className="play" onClick={() => setOn(!on)} aria-label={on ? "Pause" : "Play"}>{on ? <IconPause size={34} /> : <IconPlay size={34} />}</button>
          <button className="icon-btn" onClick={() => jump(i + 1)} aria-label="Next"><IconSkip size={30} /></button>
        </div>
      </footer>
    </div>
  );
}
