/* The learner's own keys. They stay on this phone: never part of the progress
   backup, only ever sent to the service they belong to. */
import { useSyncExternalStore } from "react";

export const MODELS = [
  { id: "claude-opus-5-6", name: "Best teacher", hint: "Claude Opus 5.6" },
  { id: "claude-sonnet-5-6", name: "Cheaper", hint: "Claude Sonnet 5.6, half the price" },
  { id: "claude-haiku-5-5", name: "Cheapest", hint: "Claude Haiku 5.5, simpler corrections" }
] as const;
export type ModelId = (typeof MODELS)[number]["id"];

export interface Keys {
  claude: string;
  model: ModelId;
  voice: "none" | "azure" | "elevenlabs";
  azureKey: string;
  azureRegion: string;
  azureVoice: string;
  elevenKey: string;
  elevenVoice: string;
}
const KEY = "bravolingo:keys";
const empty: Keys = {
  claude: "", model: "claude-opus-5-6", voice: "none",
  azureKey: "", azureRegion: "germanywestcentral", azureVoice: "de-DE-KatjaNeural", elevenKey: "", elevenVoice: ""
};

function load(): Keys {
  try {
    const k = { ...empty, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Keys>) };
    return MODELS.some((m) => m.id === k.model) ? k : { ...k, model: empty.model };
  } catch {
    return empty;
  }
}
let keys = load();
const subs = new Set<() => void>();
export const getKeys = () => keys;
export function setKeys(patch: Partial<Keys>) {
  keys = { ...keys, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(keys));
  } catch {
    /* blocked: works until the app is closed */
  }
  subs.forEach((f) => f());
}
export const useKeys = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), getKeys, getKeys);
export const hasCoach = () => !!keys.claude;
export const hasLiveVoice = () => (keys.voice === "azure" && !!keys.azureKey) || (keys.voice === "elevenlabs" && !!keys.elevenKey);
