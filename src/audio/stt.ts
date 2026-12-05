/* Speech recognition (de-DE) where the browser has it. iOS keyboard
   dictation into the text box is the reliable fallback. */

interface Rec {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type RecCtor = new () => Rec;

function ctor(): RecCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const sttAvailable = () => ctor() !== null;

/** Start listening. Returns a stop function. */
export function listen(handlers: {
  onText: (text: string, final: boolean) => void;
  onEnd: () => void;
  onError: (msg: string) => void;
}): () => void {
  const C = ctor();
  if (!C) {
    handlers.onError("Speech recognition isn't available here. Use the keyboard mic.");
    handlers.onEnd();
    return () => {};
  }
  let rec: Rec;
  try {
    rec = new C();
  } catch {
    handlers.onError("Couldn't start the microphone. Use the keyboard mic.");
    handlers.onEnd();
    return () => {};
  }
  rec.lang = "de-DE";
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  rec.onresult = (e) => {
    let text = "";
    let final = true;
    for (let i = 0; i < e.results.length; i++) {
      text += e.results[i][0].transcript;
      if (!e.results[i].isFinal) final = false;
    }
    handlers.onText(text.trim(), final);
  };
  rec.onerror = (e) =>
    handlers.onError(
      e.error === "not-allowed" ? "Microphone blocked. Allow it in Settings, or use the keyboard mic." : "Didn't catch that. Try again or use the keyboard mic."
    );
  rec.onend = () => handlers.onEnd();
  try {
    rec.start();
  } catch {
    handlers.onError("Couldn't start the microphone.");
    handlers.onEnd();
  }
  return () => {
    try {
      rec.stop();
    } catch {
      /* already stopped */
    }
  };
}
