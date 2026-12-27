/* The talk partner's keys: the learner pastes them here, they stay here. */
import { useEffect, useState } from "react";
import { MODELS, setKeys, useKeys } from "../../ai/keys";
import { elevenVoices, liveClip } from "../../ai/liveVoice";
import { playBlob } from "../../audio/tts";

function KeyField({ label, value, onSave, placeholder }: { label: string; value: string; onSave: (v: string) => void; placeholder: string }) {
  const [v, setV] = useState("");
  if (value) {
    return (
      <div className="key-saved"><span>{label} saved, ends in {value.slice(-4)}</span><button className="link" onClick={() => onSave("")}>Remove</button></div>
    );
  }
  return (
    <form className="talk-form" onSubmit={(e) => { e.preventDefault(); if (v.trim()) onSave(v.trim()); setV(""); }}>
      <input type="password" value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} aria-label={label} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} />
      <button className="btn btn-primary" disabled={!v.trim()}>Save</button>
    </form>
  );
}

const AZURE_VOICES = [["de-DE-KatjaNeural", "Katja"], ["de-DE-ConradNeural", "Conrad"], ["de-DE-AmalaNeural", "Amala"], ["de-DE-KillianNeural", "Killian"]];

export function CoachSettings() {
  const k = useKeys();
  const [voices, setVoices] = useState<{ id: string; name: string; german: boolean }[]>([]);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (k.voice !== "elevenlabs" || !k.elevenKey) return;
    elevenVoices().then((v) => {
      setVoices(v);
      if (!k.elevenVoice && v[0]) setKeys({ elevenVoice: v[0].id });
    }, (e: Error) => setMsg(e.message));
  }, [k.voice, k.elevenKey]); // eslint-disable-line react-hooks/exhaustive-deps

  async function test() {
    setMsg("Asking the voice …");
    try {
      const b = await liveClip("Hallo! Schön, dass du da bist. Worüber wollen wir heute sprechen?");
      setMsg("");
      await playBlob(b);
    } catch (e) {
      setMsg(e instanceof TypeError ? "Couldn't reach the voice service. Check the region and your connection." : (e as Error).message);
    }
  }
  const ready = (k.voice === "azure" && k.azureKey) || (k.voice === "elevenlabs" && k.elevenKey);

  return (
    <>
      <section className="set-group" id="coach">
        <h2>Talk partner</h2>
        <p className="small">Bravo speaks with you using Claude. Create a key in the <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">Claude Console</a>, add a little credit there, and paste the key here. It stays on this phone and is never part of a backup. What you say in a talk is sent to Anthropic.</p>
        <KeyField label="Claude key" value={k.claude} onSave={(claude) => setKeys({ claude })} placeholder="Paste your Claude key" />
        {k.claude && (
          <div className="choices" role="radiogroup" aria-label="Model">
            {MODELS.map((m) => (
              <button key={m.id} role="radio" aria-checked={k.model === m.id} className={k.model === m.id ? "on" : ""} onClick={() => setKeys({ model: m.id })}><b>{m.name}</b><small>{m.hint}</small></button>
            ))}
          </div>
        )}
      </section>
      <section className="set-group">
        <h2>Talk partner's voice</h2>
        <p className="small">For a natural voice in talks, connect one of these. Without it your phone's own voice reads the answers.</p>
        <div className="seg">
          {([["none", "Phone"], ["azure", "Azure"], ["elevenlabs", "ElevenLabs"]] as const).map(([id, name]) => (
            <button key={id} className={k.voice === id ? "on" : ""} onClick={() => { setMsg(""); setKeys({ voice: id }); }}>{name}</button>
          ))}
        </div>
        {k.voice === "azure" && (
          <>
            <p className="small">Microsoft's native German voices. Create a Speech resource in the <a href="https://portal.azure.com" target="_blank" rel="noreferrer">Azure portal</a>, then copy its key and region.</p>
            <KeyField label="Azure key" value={k.azureKey} onSave={(azureKey) => setKeys({ azureKey })} placeholder="Paste your Azure Speech key" />
            <label className="field"><span>Region</span><input value={k.azureRegion} onChange={(e) => setKeys({ azureRegion: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "") })} autoCapitalize="none" autoCorrect="off" /></label>
            <label className="field"><span>Voice</span><select value={k.azureVoice} onChange={(e) => setKeys({ azureVoice: e.target.value })}>{AZURE_VOICES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
          </>
        )}
        {k.voice === "elevenlabs" && (
          <>
            <p className="small">Also writes down what you say into the microphone. Create a key at <a href="https://elevenlabs.io" target="_blank" rel="noreferrer">elevenlabs.io</a>. Pick a German voice, or you hear a foreign accent.</p>
            <KeyField label="ElevenLabs key" value={k.elevenKey} onSave={(elevenKey) => setKeys({ elevenKey, elevenVoice: "" })} placeholder="Paste your ElevenLabs key" />
            {voices.length > 0 && <label className="field"><span>Voice</span><select value={k.elevenVoice} onChange={(e) => setKeys({ elevenVoice: e.target.value })}>{voices.map((v) => <option key={v.id} value={v.id}>{v.name}{v.german ? " (German)" : ""}</option>)}</select></label>}
          </>
        )}
        {ready && <button className="btn btn-secondary" onClick={() => void test()}>Test this voice</button>}
        {msg && <p className="small" role="status">{msg}</p>}
      </section>
    </>
  );
}
