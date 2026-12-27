/* Two tiny sounds made with WebAudio (no files). */
import { getProgress } from "../state/store";

let ctx: AudioContext | null = null;

export function chime(kind: "right" | "wrong" | "done") {
  if (!getProgress().settings.sounds || typeof AudioContext === "undefined") return;
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    const notes = kind === "right" ? [660, 880] : kind === "done" ? [523, 659, 784, 1047] : [220, 185];
    notes.forEach((f, i) => {
      const t = ctx!.currentTime + i * 0.09;
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = kind === "wrong" ? "triangle" : "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g).connect(ctx!.destination);
      o.start(t);
      o.stop(t + 0.24);
    });
  } catch {
    /* no audio: fine */
  }
}
