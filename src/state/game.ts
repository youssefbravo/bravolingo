/* Game rules as pure functions over Progress: XP, daily goal, streak,
   hearts, mistakes. All dates are LOCAL dates (YYYY-MM-DD), never UTC. */
import type { Exercise } from "../engine/exercises";
import { canMark, commit, dayNumber, markKnown, unmarkKnown, type Round } from "../engine/words";
import type { Progress, Task } from "./store";

export const MAX_HEARTS = 5;
export const HEART_MS = 30 * 60 * 1000;
export const XP = { station: 10, perfectBonus: 5, test: 20, practice: 10 };

export function localDay(d: Date | number = Date.now()): string {
  const x = new Date(d);
  const m = String(x.getMonth() + 1).padStart(2, "0");
  const day = String(x.getDate()).padStart(2, "0");
  return `${x.getFullYear()}-${m}-${day}`;
}

/** whole days from a to b (local dates) */
export function dayDiff(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

/* ---------- streak & daily goal ---------- */

/** Streak as shown now: broken if the last active day is before yesterday. */
export function currentStreak(p: Progress, now = Date.now()): number {
  if (!p.streak.last) return 0;
  return dayDiff(p.streak.last, localDay(now)) <= 1 ? p.streak.count : 0;
}

export function doneToday(p: Progress, now = Date.now()): boolean {
  return p.streak.last === localDay(now);
}

export function todayXp(p: Progress, now = Date.now()): number {
  return p.daily.date === localDay(now) ? p.daily.xp : 0;
}

/* ---------- hearts ---------- */

/** Apply the +1 per 30 min refill. */
export function regenHearts(p: Progress, now = Date.now()): Progress {
  const { n, at } = p.hearts;
  if (n >= MAX_HEARTS) return p.hearts.at === now ? p : { ...p, hearts: { n: MAX_HEARTS, at: now } };
  const gained = Math.floor((now - at) / HEART_MS);
  if (gained <= 0) return p;
  const nn = Math.min(MAX_HEARTS, n + gained);
  return { ...p, hearts: { n: nn, at: nn >= MAX_HEARTS ? now : at + gained * HEART_MS } };
}

export function loseHeart(p: Progress, now = Date.now()): Progress {
  if (!p.settings.heartsOn) return p;
  const r = regenHearts(p, now);
  const full = r.hearts.n >= MAX_HEARTS;
  return { ...r, hearts: { n: Math.max(0, r.hearts.n - 1), at: full ? now : r.hearts.at } };
}

export function addHeart(p: Progress, now = Date.now()): Progress {
  const r = regenHearts(p, now);
  return { ...r, hearts: { n: Math.min(MAX_HEARTS, r.hearts.n + 1), at: r.hearts.at } };
}

/** ms until the next heart, or null when full */
export function nextHeartIn(p: Progress, now = Date.now()): number | null {
  const r = regenHearts(p, now);
  if (r.hearts.n >= MAX_HEARTS) return null;
  return HEART_MS - ((now - r.hearts.at) % HEART_MS);
}

export function heartsNow(p: Progress, now = Date.now()): number {
  return regenHearts(p, now).hearts.n;
}

/* ---------- mistakes ---------- */

export function recordMistake(p: Progress, ex: Exercise, now = Date.now()): Progress {
  const rest = p.mistakes.filter((m) => m.key !== ex.key);
  const old = p.mistakes.find((m) => m.key === ex.key);
  return { ...p, mistakes: [{ key: ex.key, ex, count: (old?.count ?? 0) + 1, at: now }, ...rest].slice(0, 200) };
}

export function clearMistake(p: Progress, key: string): Progress {
  return p.mistakes.some((m) => m.key === key) ? { ...p, mistakes: p.mistakes.filter((m) => m.key !== key) } : p;
}

/* ---------- finishing ---------- */

export type FinishKind = "station" | "test" | "practice" | "drill" | "words" | "talk";

export function xpFor(kind: FinishKind, perfect: boolean): number {
  if (kind === "test" || kind === "talk") return XP.test;
  if (kind === "practice") return XP.practice;
  if (kind === "drill") return perfect ? XP.station : XP.station / 2;
  return XP.station + (perfect ? XP.perfectBonus : 0);
}

/** Award XP, bump the daily total and the streak, mark a station as done. */
export function finish(
  p: Progress,
  opts: { kind: FinishKind; perfect: boolean; accuracy: number; stationId?: string; task?: Task },
  now = Date.now()
): { p: Progress; xp: number } {
  const xp = xpFor(opts.kind, opts.perfect);
  const today = localDay(now);
  let next: Progress = {
    ...p,
    xp: p.xp + xp,
    daily: { date: today, xp: todayXp(p, now) + xp }
  };
  if (opts.task) next = { ...next, plan: { date: today, done: { ...planDone(p, now), [opts.task]: (planDone(p, now)[opts.task] ?? 0) + 1 } } };
  // Streak = days with at least one finished station, word session or Fehler üben.
  if (opts.kind !== "drill" && next.streak.last !== today) {
    const cont = next.streak.last && dayDiff(next.streak.last, today) === 1;
    next = { ...next, streak: { count: cont ? next.streak.count + 1 : 1, last: today }, days: [...next.days.filter((d) => d !== today), today].slice(-60) };
  }
  if (opts.kind === "practice") next = addHeart(next, now);
  if (opts.stationId) {
    const old = next.done[opts.stationId];
    next = {
      ...next,
      done: {
        ...next.done,
        [opts.stationId]: {
          best: Math.max(old?.best ?? 0, opts.accuracy),
          perfect: (old?.perfect ?? false) || opts.perfect,
          times: (old?.times ?? 0) + 1
        }
      }
    };
  }
  return { p: next, xp };
}

/* ---------- daily plan ---------- */

export const planDone = (p: Progress, now = Date.now()) => (p.plan.date === localDay(now) ? p.plan.done : {});

/** Count a plan part that isn't a lesson (hands-free listening). */
export function tickTask(p: Progress, task: Task, xp: number, now = Date.now()): Progress {
  const today = localDay(now);
  const done = planDone(p, now);
  return { ...p, xp: p.xp + xp, daily: { date: today, xp: todayXp(p, now) + xp }, plan: { date: today, done: { ...done, [task]: (done[task] ?? 0) + 1 } } };
}

/* ---------- words ---------- */

export function commitWord(p: Progress, id: string, ok: boolean, round: Round | null, last: number, now = Date.now()): Progress {
  return { ...p, words: { ...p.words, [id]: commit(p.words[id], ok, round, dayNumber(now), last) } };
}

export function memorize(p: Progress, id: string, now = Date.now()): Progress {
  return canMark(p.words[id]) ? { ...p, words: { ...p.words, [id]: markKnown(p.words[id], dayNumber(now)) } } : p;
}

export function forget(p: Progress, id: string, now = Date.now()): Progress {
  const s = p.words[id];
  return s ? { ...p, words: { ...p.words, [id]: unmarkKnown(s, dayNumber(now)) } } : p;
}
