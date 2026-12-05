/* German text-to-speech with speechSynthesis. Prefers a de-DE voice. */
let voice: SpeechSynthesisVoice | null = null;

const synth = (): SpeechSynthesis | null =>
  typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;

function pickVoice() {
  const s = synth();
  if (!s) return;
  const vs = s.getVoices();
  voice =
    vs.find((v) => v.lang === "de-DE" && /anna|helena|google|premium|enhanced/i.test(v.name)) ??
    vs.find((v) => v.lang === "de-DE") ??
    vs.find((v) => v.lang.replace("_", "-").startsWith("de")) ??
    null;
}

if (synth()) {
  pickVoice();
  synth()!.addEventListener?.("voiceschanged", pickVoice);
}

export const ttsAvailable = () => synth() !== null;

export function voiceName(): string {
  if (!voice) pickVoice();
  return voice ? `${voice.name} (${voice.lang})` : "System default (de-DE)";
}

export function say(text: string, slow = false) {
  const s = synth();
  if (!s || !text) return;
  if (!voice) pickVoice();
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "de-DE";
  if (voice) u.voice = voice;
  u.rate = slow ? 0.6 : 0.95;
  s.speak(u);
}
