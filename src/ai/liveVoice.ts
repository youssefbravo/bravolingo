/* A natural voice for sentences that can't be recorded in advance (the talk
   partner's answers), and transcription for the microphone. */
import { getKeys, hasLiveVoice } from "./keys";

const cache = new Map<string, Blob>();
const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);
const ELEVEN = "https://api.elevenlabs.io/v1";

async function azure(text: string): Promise<Blob> {
  const k = getKeys();
  const r = await fetch(`https://${k.azureRegion}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: { "Ocp-Apim-Subscription-Key": k.azureKey, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3" },
    body: `<speak version='1.0' xml:lang='de-DE'><voice xml:lang='de-DE' name='${esc(k.azureVoice)}'>${esc(text)}</voice></speak>`
  });
  if (!r.ok) throw new Error(r.status === 401 ? "Azure didn't accept the key. Check the key and the region." : `Azure answered with error ${r.status}.`);
  return r.blob();
}

export async function elevenVoices(): Promise<{ id: string; name: string; german: boolean }[]> {
  const r = await fetch(`${ELEVEN}/voices`, { headers: { "xi-api-key": getKeys().elevenKey } });
  if (!r.ok) throw new Error(r.status === 401 ? "ElevenLabs didn't accept the key." : `ElevenLabs answered with error ${r.status}.`);
  const j = (await r.json()) as { voices?: { voice_id: string; name: string; labels?: Record<string, string> }[] };
  return (j.voices ?? [])
    .map((v) => ({ id: v.voice_id, name: v.name, german: /german|^de$/i.test(Object.values(v.labels ?? {}).join(" ")) || v.labels?.language === "de" }))
    .sort((a, b) => Number(b.german) - Number(a.german));
}

async function eleven(text: string): Promise<Blob> {
  const k = getKeys();
  const voice = k.elevenVoice || (await elevenVoices())[0]?.id;
  if (!voice) throw new Error("No voice in this ElevenLabs account.");
  const r = await fetch(`${ELEVEN}/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_64`, {
    method: "POST",
    headers: { "xi-api-key": k.elevenKey, "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: "eleven_multilingual_v2" })
  });
  if (!r.ok) throw new Error(r.status === 401 ? "ElevenLabs didn't accept the key." : `ElevenLabs answered with error ${r.status}.`);
  return r.blob();
}

export async function liveClip(text: string): Promise<Blob> {
  const k = getKeys();
  const id = `${k.voice} ${k.azureVoice} ${k.elevenVoice} ${text}`;
  const hit = cache.get(id);
  if (hit) return hit;
  const b = await (k.voice === "azure" ? azure(text) : eleven(text));
  cache.set(id, b);
  if (cache.size > 80) cache.delete(cache.keys().next().value!);
  return b;
}

/** null when there is no live voice or it failed: the caller falls back. */
export async function tryLive(text: string): Promise<Blob | null> {
  if (!hasLiveVoice()) return null;
  try {
    return await liveClip(text);
  } catch {
    return null;
  }
}

/* ---------- microphone → text through ElevenLabs ---------- */

export const canTranscribe = () =>
  !!getKeys().elevenKey && getKeys().voice === "elevenlabs" && typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

/** Record until the returned function is called, then hand over the text. */
export async function record(h: { onText: (t: string) => void; onError: (m: string) => void; onEnd: () => void }): Promise<() => void> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    h.onError("Microphone blocked. Allow it for this page, or type your answer.");
    h.onEnd();
    return () => {};
  }
  const rec = new MediaRecorder(stream);
  const parts: Blob[] = [];
  rec.ondataavailable = (e) => parts.push(e.data);
  const max = setTimeout(() => rec.state !== "inactive" && rec.stop(), 60000);
  rec.onstop = async () => {
    clearTimeout(max);
    stream.getTracks().forEach((t) => t.stop());
    try {
      const f = new FormData();
      f.append("model_id", "scribe_v2");
      f.append("language_code", "de");
      f.append("file", new Blob(parts, { type: rec.mimeType }), "talk");
      const r = await fetch(`${ELEVEN}/speech-to-text`, { method: "POST", headers: { "xi-api-key": getKeys().elevenKey }, body: f });
      if (!r.ok) throw new Error(String(r.status));
      h.onText(((await r.json()) as { text: string }).text.trim());
    } catch {
      h.onError("Couldn't understand the recording. Try again or type it.");
    }
    h.onEnd();
  };
  rec.start();
  return () => rec.state !== "inactive" && rec.stop();
}
