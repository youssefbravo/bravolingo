import { useRef, useState } from "react";
import { say, voiceName } from "../../audio/tts";
import { exportJson, importJson, resetProgress, setProgress, useProgress, type Settings as S } from "../../state/store";
import { IconBack } from "../common/Icons";

export function Settings({ onBack }: { onBack: () => void }) {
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

      <section className="set-group">
        <h2>Daily goal</h2>
        <div className="seg">
          {([10, 20, 30, 50] as const).map((g) => (
            <button key={g} className={p.settings.goal === g ? "on" : ""} onClick={() => set({ goal: g })}>{g} XP</button>
          ))}
        </div>
      </section>

      <section className="set-group">
        <label className="switch-row">
          <span><b>Hearts</b><small>Lose one per mistake, +1 every 30 min</small></span>
          <input type="checkbox" role="switch" checked={p.settings.heartsOn} onChange={(e) => set({ heartsOn: e.target.checked })} />
        </label>
        <label className="switch-row">
          <span><b>Unlock all stations</b><small>Jump ahead to what your class is doing</small></span>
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
        <h2>Voice</h2>
        <p className="small">{voiceName()}</p>
        <button className="btn btn-secondary" onClick={() => say("Hallo! Ich heiße Bravo. Wie geht's?")}>Test voice</button>
        <p className="small">Better voices on iPhone: Settings → Accessibility → Spoken Content → Voices → German → download “Anna (Enhanced)”.</p>
      </section>

      <section className="set-group">
        <h2>Backup</h2>
        <p className="small">Progress lives only on this phone. Export now and then.</p>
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

      <p className="small center muted">Bravolingo · content aligned to Menschen A1.1 · all sentences original</p>
    </div>
  );
}
