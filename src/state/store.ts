/* Progress lives in localStorage under a versioned schema, with JSON
   export/import for backups. */
import { useSyncExternalStore } from "react";
import type { Exercise } from "../engine/exercises";
import type { WordStates } from "../engine/words";

export const STORAGE_KEY = "bravolingo:progress";
export const SCHEMA_VERSION = 2;

export interface Mistake {
  key: string;
  ex: Exercise;
  count: number;
  at: number;
}

export interface Settings {
  goal: 10 | 20 | 30 | 50 | 100;
  heartsOn: boolean;
  unlockAll: boolean;
  theme: "system" | "light" | "dark";
  /** unit to start from (everything before it is open); null = not asked yet */
  startAt: string | null;
  /** new words per session */
  perSession: 5 | 8 | 12;
  /** little sounds for right and wrong */
  sounds: boolean;
}

/** Parts of the daily plan. */
export type Task = "review" | "words" | "course" | "speak" | "listen";

export interface Progress {
  version: typeof SCHEMA_VERSION;
  xp: number;
  daily: { date: string; xp: number };
  streak: { count: number; last: string | null };
  hearts: { n: number; at: number };
  done: Record<string, { best: number; perfect: boolean; times: number }>;
  mistakes: Mistake[];
  /** memory of every word met so far */
  words: WordStates;
  /** daily plan: how often each part was done today */
  plan: { date: string; done: Partial<Record<Task, number>> };
  /** last active days (YYYY-MM-DD), newest last, for the week strip */
  days: string[];
  /** best verdict of each talk topic */
  talks: Record<string, { verdict: "great" | "good" | "again"; times: number; last: string }>;
  /** station id where the train was last drawn (for the move animation) */
  train: string | null;
  settings: Settings;
}

export function fresh(now = Date.now()): Progress {
  return {
    version: SCHEMA_VERSION,
    xp: 0,
    daily: { date: "", xp: 0 },
    streak: { count: 0, last: null },
    hearts: { n: 5, at: now },
    done: {},
    mistakes: [],
    words: {},
    plan: { date: "", done: {} },
    days: [],
    talks: {},
    train: null,
    settings: { goal: 20, heartsOn: true, unlockAll: false, theme: "system", startAt: null, perSession: 8, sounds: true }
  };
}

/** Bring any stored shape up to the current schema. Throws on junk. */
export function migrate(raw: unknown): Progress {
  if (!raw || typeof raw !== "object") throw new Error("Not a Bravolingo backup");
  const r = raw as Partial<Progress> & { version?: number };
  if (typeof r.version !== "number") throw new Error("Not a Bravolingo backup (no version)");
  if (r.version > SCHEMA_VERSION) throw new Error("Backup is from a newer version of the app");
  // v1 → v2 only added fields (words, plan, days, new settings): the defaults below fill them in.
  const base = fresh();
  return {
    ...base,
    ...r,
    version: SCHEMA_VERSION,
    daily: { ...base.daily, ...r.daily },
    streak: { ...base.streak, ...r.streak },
    hearts: { ...base.hearts, ...r.hearts },
    done: { ...(r.done ?? {}) },
    mistakes: Array.isArray(r.mistakes) ? r.mistakes : [],
    words: r.words && typeof r.words === "object" ? r.words : {},
    plan: { ...base.plan, ...r.plan },
    days: Array.isArray(r.days) ? r.days : r.streak?.last ? [r.streak.last] : [],
    talks: r.talks && typeof r.talks === "object" ? r.talks : {},
    settings: { ...base.settings, ...r.settings }
  };
}

function load(): Progress {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    return s ? migrate(JSON.parse(s)) : fresh();
  } catch {
    return fresh();
  }
}

let state: Progress = load();
const listeners = new Set<() => void>();

export function getProgress(): Progress {
  return state;
}

export function setProgress(next: Progress | ((p: Progress) => Progress)) {
  state = typeof next === "function" ? next(state) : next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep going in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, getProgress, getProgress);
}

export function exportJson(): string {
  return JSON.stringify({ app: "bravolingo", exportedAt: new Date().toISOString(), ...state }, null, 2);
}

export function importJson(text: string): Progress {
  const p = migrate(JSON.parse(text));
  setProgress(p);
  return p;
}

export function resetProgress() {
  setProgress(fresh());
}
