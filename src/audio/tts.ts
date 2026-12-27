/* Text-to-speech with speechSynthesis: German everywhere, English for the
   hands-free mode. Prefers a good de-DE voice. */
export type SayLang = "de" | "en";
const voices: Record<SayLang, SpeechSynthesisVoice | null> = { de: null, en: null };
const TAG: Record<SayLang, string> = { de: "de-DE", en: "en-US" };

const synth = (): SpeechSynthesis | null =>
  typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;

function pickVoices() {
  const s = synth();
  if (!s) return;
  const vs = s.getVoices();
  for (const l of ["de", "en"] as const) {
    const exact = vs.filter((v) => v.lang.replace("_", "-") === TAG[l]);
    voices[l] =
      exact.find((v) => /premium|enhanced|natural/i.test(v.name)) ??
      exact.find((v) => /anna|helena|google|samantha/i.test(v.name)) ??
      exact[0] ??
      vs.find((v) => v.lang.startsWith(l)) ??
      null;
  }
}

if (synth()) {
  pickVoices();
  synth()!.addEventListener?.("voiceschanged", pickVoices);
}

export const ttsAvailable = () => synth() !== null;

export function voiceName(): string {
  if (!voices.de) pickVoices();
  return voices.de ? `${voices.de.name} (${voices.de.lang})` : "System default (de-DE)";
}

export const stopSpeech = () => synth()?.cancel();

/** Speak and resolve when finished (or cancelled). */
export function sayAsync(text: string, { lang = "de", rate = 0.95 }: { lang?: SayLang; rate?: number } = {}): Promise<void> {
  const s = synth();
  if (!s || !text) return Promise.resolve();
  if (!voices[lang]) pickVoices();
  s.cancel();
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
    u.onend = end;
    u.onerror = end;
    s.speak(u);
  });
}

export function say(text: string, slow = false) {
  void sayAsync(text, { rate: slow ? 0.6 : 0.95 });
}
