/* Speaking. German comes from the recordings; anything that isn't recorded
   (and English) falls back to the phone's own voice. */
import { getKeys } from "../ai/keys";
import { tryLive } from "../ai/liveVoice";
import { clip, speakable } from "./voice";

export type SayLang = "de" | "en";
const voices: Record<SayLang, SpeechSynthesisVoice | null> = { de: null, en: null };
const TAG: Record<SayLang, string> = { de: "de-DE", en: "en-US" };

const synth = (): SpeechSynthesis | null =>
  typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;

function pickVoices() {
  const vs = synth()?.getVoices() ?? [];
  for (const l of ["de", "en"] as const) {
    const exact = vs.filter((v) => v.lang.replace("_", "-") === TAG[l]);
    voices[l] =
      exact.find((v) => /premium|enhanced|natural/i.test(v.name)) ??
      exact.find((v) => /anna|helena|google|samantha/i.test(v.name)) ??
      exact[0] ?? vs.find((v) => v.lang.startsWith(l)) ?? null;
  }
}
if (synth()) {
  pickVoices();
  synth()!.addEventListener?.("voiceschanged", pickVoices);
}

/* One <audio> element for everything: iPhones only let a page play sound by
   itself on an element that was first started by a tap. */
let el: HTMLAudioElement | null = null;
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
function player(): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  if (!el) {
    el = new Audio();
    el.preload = "auto";
  }
  return el;
}
if (typeof window !== "undefined") {
  const unlock = () => {
    const a = player();
    if (a && !a.src) {
      a.src = SILENCE;
      void Promise.resolve(a.play?.()).catch(() => {});
    }
  };
  window.addEventListener("pointerdown", unlock, { once: true, capture: true });
}

let turn = 0;
let finish: (() => void) | null = null;

export function stopSpeech() {
  turn++;
  synth()?.cancel();
  el?.pause?.();
  finish?.();
  finish = null;
}

/** Play a sound file and resolve when it ends or is stopped. */
export function playBlob(b: Blob, rate = 1): Promise<void> {
  stopSpeech();
  return play(b, rate, turn);
}

function play(b: Blob, rate: number, mine: number): Promise<void> {
  const a = player();
  if (!a || mine !== turn) return Promise.resolve();
  const url = URL.createObjectURL(b);
  return new Promise((done) => {
    let over = false;
    const end = () => {
      if (over) return;
      over = true;
      a.onended = a.onerror = null;
      URL.revokeObjectURL(url);
      if (finish === end) finish = null;
      done();
    };
    finish = end;
    a.onended = a.onerror = end;
    a.src = url;
    a.preservesPitch = true;
    a.defaultPlaybackRate = a.playbackRate = rate;
    Promise.resolve(a.play()).catch(end);
  });
}

function synthSay(text: string, lang: SayLang, rate: number): Promise<void> {
  const s = synth();
  if (!s) return Promise.resolve();
  if (!voices[lang]) pickVoices();
  return new Promise((done) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = TAG[lang];
    if (voices[lang]) u.voice = voices[lang];
    u.rate = rate;
    // iOS sometimes never fires "end": don't let the player hang on it.
    const t = setTimeout(done, 4000 + (text.length * 130) / rate);
    const end = () => {
      clearTimeout(t);
      done();
    };
    finish = end;
    u.onend = end;
    u.onerror = end;
    s.speak(u);
  });
}

/** Speak and resolve when finished (or stopped). */
export async function sayAsync(text: string, { lang = "de", slow = false, live = false }: { lang?: SayLang; slow?: boolean; live?: boolean } = {}): Promise<void> {
  if (!text) return;
  stopSpeech();
  const mine = turn;
  if (lang === "de") {
    text = speakable(text);
    // Azure's free amount is big enough for everything, ElevenLabs' only for talks.
    const b = (await clip(text)) ?? (live || getKeys().voice === "azure" ? await tryLive(text) : null);
    if (mine !== turn) return;
    if (b) return play(b, slow ? 0.7 : 1, mine);
  }
  return synthSay(text, lang, slow ? 0.6 : 0.95);
}

export const say = (text: string, slow = false) => void sayAsync(text, { slow });

/** A recording only: says nothing when there is none (long explanations). */
export async function sayRecorded(key: string): Promise<boolean> {
  stopSpeech();
  const mine = turn;
  const b = await clip(key);
  if (!b || mine !== turn) return false;
  await play(b, 1, mine);
  return true;
}
