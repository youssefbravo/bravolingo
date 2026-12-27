import { useRef, useState } from "react";
import { say } from "../../audio/tts";
import { clipCount } from "../../audio/voice";
import { exportJson, importJson, resetProgress, setProgress, useProgress, type Settings as S } from "../../state/store";
import { STARTS } from "../../engine/course";
import { IconBack } from "../common/Icons";
import { CoachSettings } from "./CoachSettings";

export function Settings({ onBack, onPlace }: { onBack: () => void; onPlace: (id: string) => void }) {
  const p = useProgress();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const set = (patch: Partial<S>) => setProgress((q) => ({ ...q, settings: { ...q.settings, ...patch } }));

  function download() {
    const blob = new Blob([exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bravolingo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg("Backup saved. On iPhone choose “Save to Files”.");
  }

  async function upload(f: File) {
    try {
      importJson(await f.text());
      setMsg("Backup restored.");
    } catch (e) {
      setMsg(`Couldn't import: ${(e as Error).message}`);
    }
  }

  return (
    <div className="tab-page settings">
      <header className="sub-head">
        <button className="icon-btn" onClick={onBack} aria-label="Back"><IconBack /></button>
        <h1>Settings</h1>
      </header>

      <CoachSettings />

      <section className="set-group">
        <h2>Daily goal</h2>
        <div className="seg">
          {([20, 30, 50, 100] as const).map((g) => (
            <button key={g} className={p.settings.goal === g ? "on" : ""} onClick={() => set({ goal: g })}>{g} XP</button>
          ))}
        </div>
      </section>

      <section className="set-group">
        <h2>Where you are in the course</h2>
        <select className="select" value={p.settings.startAt ?? "L1"} onChange={(e) => onPlace(e.target.value)} aria-label="Starting point">
          {STARTS.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        <p className="small">Moving ahead marks earlier words as seen. They come back for review, a few each day.</p>
      </section>

      <section className="set-group">
        <h2>New words per session</h2>
        <div className="seg">
          {([5, 8, 12] as const).map((n) => (
            <button key={n} className={p.settings.perSession === n ? "on" : ""} onClick={() => set({ perSession: n })}>{n}</button>
          ))}
        </div>
      </section>

      <section className="set-group">
        <label className="switch-row">
          <span><b>Sounds</b><small>Short tones for right and wrong</small></span>
          <input type="checkbox" role="switch" checked={p.settings.sounds} onChange={(e) => set({ sounds: e.target.checked })} />
        </label>
        <label className="switch-row">
          <span><b>Hearts</b><small>Course lessons only. Lose one per mistake, +1 every 30 min</small></span>
          <input type="checkbox" role="switch" checked={p.settings.heartsOn} onChange={(e) => set({ heartsOn: e.target.checked })} />
        </label>
        <label className="switch-row">
          <span><b>Open every lesson</b><small>Jump ahead to what your class is doing</small></span>
          <input type="checkbox" role="switch" checked={p.settings.unlockAll} onChange={(e) => set({ unlockAll: e.target.checked })} />
        </label>
      </section>

      <section className="set-group">
        <h2>Theme</h2>
        <div className="seg">
          {(["system", "light", "dark"] as const).map((t) => (
            <button key={t} className={p.settings.theme === t ? "on" : ""} onClick={() => set({ theme: t })}>
              {t === "system" ? "Auto" : t === "light" ? "Light" : "Dark"}
            </button>
          ))}
        </div>
      </section>

      <section className="set-group">
        <h2>German voice in lessons</h2>
        <p className="small">{clipCount() ? `${clipCount().toLocaleString("en")} natural recordings. Anything not recorded yet is read by your phone.` : "The recordings aren't loaded, so your phone reads for now."}</p>
        <button className="btn btn-secondary" onClick={() => say("Wie heißt du?")}>Test voice</button>
      </section>

      <section className="set-group">
        <h2>Backup</h2>
        <p className="small">Progress lives only on this phone. Export now and then. Your keys are not in the backup.</p>
        <div className="row">
          <button className="btn btn-secondary" onClick={download}>Export</button>
          <button className="btn btn-secondary" onClick={() => file.current?.click()}>Import</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </div>
        {msg && <p className="small" role="status">{msg}</p>}
      </section>

      <section className="set-group">
        <button
          className="btn btn-danger"
          onClick={() => {
            if (confirm("Delete all progress on this phone? Export a backup first if you want to keep it.")) {
              resetProgress();
              setMsg("Progress reset.");
            }
          }}
        >
          Reset progress
        </button>
      </section>

      <section className="set-group credits">
        <h2>Credits</h2>
        <p className="small">A1 follows the topic order of <i>Menschen</i>. Lessons are original and not from the book or its publisher.</p>
        <p className="small">Most word examples: <a href="https://tatoeba.org" target="_blank" rel="noreferrer">Tatoeba</a> contributors via <a href="https://www.manythings.org/anki/" target="_blank" rel="noreferrer">manythings.org</a> (<a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>). Word order by frequency: <a href="https://github.com/hermitdave/FrequencyWords" target="_blank" rel="noreferrer">FrequencyWords</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>). The recorded German voice is AI-generated with Chatterbox.</p>
      </section>
    </div>
  );
}
