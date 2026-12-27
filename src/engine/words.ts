/* The memory engine. Every word goes through three rounds:
     1 Kennenlernen  see it, hear it, recognise it
     2 Erinnern      recall it: write it, take dictation, fill the gap
     3 Benutzen      use it: say it and build it into a sentence
   On top of that, every word seen comes back in spaced reviews. The exercise
   and the example sentence change each time, so it is never the same question.
   Words marked "memorized" leave the rounds and get one check a month later. */
import { glosses, type Bank, type BankLevel, type Word } from "../content/bank";
import type { Pair } from "../content/types";
import type { Exercise } from "./exercises";
import { article, genderTip, label } from "./gender";
import { finite, forms, participle } from "./morph";
import { rng, sample, shuffle, tilesOf } from "./text";

/* ---------- state ---------- */

export type Round = 1 | 2 | 3;
/** [rounds done 0–3, box 0–8, due day number, lapses, known (0 no, 1 check pending, 2 confirmed), last exercise] */
export type WordState = [round: number, box: number, due: number, lapses: number, known: number, last: number];
export type WordStates = Record<string, WordState>;

export const INTERVALS = [0, 1, 3, 7, 14, 30, 60, 120, 240];
export const KNOWN_CHECK_DAYS = 30;

export const ROUNDS: { n: Round; name: string; en: string; desc: string }[] = [
  { n: 1, name: "Kennenlernen", en: "Meet", desc: "See it, hear it, recognise it" },
  { n: 2, name: "Erinnern", en: "Recall", desc: "Write it from memory" },
  { n: 3, name: "Benutzen", en: "Use", desc: "Say it and put it in a sentence" }
];

const pad = (n: number) => String(n).padStart(2, "0");
/** Local calendar day as a number (no time-zone surprises). */
export function dayNumber(now: Date | number = Date.now()): number {
  const d = new Date(now);
  return Date.parse(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T00:00:00Z`) / 86400000;
}

/** Record the outcome of a word's exercises. */
export function commit(s: WordState | undefined, ok: boolean, round: Round | null, today: number, last = 0): WordState {
  let [r, box, due, lapses, known] = s ?? [0, 0, 0, 0, 0, 0];
  const fresh = !s;
  if (round) r = Math.max(r, round);
  if (known === 1) {
    if (ok) return [r, box, 0, lapses, 2, last];
    return [r, 2, today + 1, lapses + 1, 0, last];
  }
  if (ok) {
    // Practising early is fine, but only a review that was due moves the box.
    if (fresh || due <= today) {
      box = Math.min(INTERVALS.length - 1, box + 1);
      due = today + INTERVALS[box];
    }
  } else {
    box = Math.max(1, box - 2);
    due = today + 1;
    if (!fresh) lapses++;
  }
  return [r, box, due, lapses, known, last];
}

export function markKnown(s: WordState | undefined, today: number): WordState {
  return [s?.[0] ?? 1, 8, today + KNOWN_CHECK_DAYS, s?.[3] ?? 0, 1, s?.[5] ?? 0];
}
export function unmarkKnown(s: WordState, today: number): WordState {
  return [s[0], 2, today, s[3], 0, s[5]];
}

/** "Memorized" is offered from the second meeting on. */
export const canMark = (s: WordState | undefined) => !!s && s[0] >= 1 && s[4] === 0;

export const isDue = (s: WordState, today: number) => s[4] !== 2 && s[0] > 0 && s[2] <= today;

/** Ids to review today, longest overdue first. */
export function dueIds(ws: WordStates, today: number): string[] {
  return Object.entries(ws).filter(([, s]) => isDue(s, today)).sort((a, b) => a[1][2] - b[1][2] || a[1][1] - b[1][1]).map(([id]) => id);
}

const doneIn = (s: WordState | undefined, r: Round) => !!s && (s[4] > 0 || s[0] >= r);

/** How many words finished each round. */
export function roundCounts(words: Word[], ws: WordStates): [number, number, number] {
  const c: [number, number, number] = [0, 0, 0];
  for (const w of words) for (const r of [1, 2, 3] as const) if (doneIn(ws[w.id], r)) c[r - 1]++;
  return c;
}

/** The round this set of words is in; null once all three are done. */
export function currentRound(words: Word[], ws: WordStates): Round | null {
  const c = roundCounts(words, ws);
  return c[0] < words.length ? 1 : c[1] < words.length ? 2 : c[2] < words.length ? 3 : null;
}

export const nextWords = (words: Word[], ws: WordStates, r: Round, n: number) => words.filter((w) => !doneIn(ws[w.id], r)).slice(0, n);

/** Someone who already did part of the course: their words count as met, and
    come up for recall a few each day instead of all at once. */
export function place(ws: WordStates, words: Word[], today: number, perDay = 25): WordStates {
  const out = { ...ws };
  let i = 0;
  for (const w of words) if (!out[w.id]) out[w.id] = [1, 1, today + Math.floor(i++ / perDay), 0, 0, 0];
  return out;
}

export interface Stats { met: number; strong: number; known: number }
export function wordStats(ws: WordStates): Stats {
  const v = Object.values(ws);
  return { met: v.length, strong: v.filter((s) => s[4] > 0 || s[1] >= 5).length, known: v.filter((s) => s[4] > 0).length };
}

/* ---------- exercises for one word ---------- */

const LEK = "words";
/** Meanings are shown whole: "(all)", "(formal)" and "(+ Dat)" are what tell words apart. */
const short = (en: string) => en;

function distractors(b: Bank, w: Word, n: number, rand: () => number): Word[] {
  const mine = new Set(glosses(w.en));
  const shape = (x: Word) => (x.g === "p" ? "p" : "") + (x.de.includes(" ") ? "s" : "");
  const pool = b.level[w.level].filter((x) => x.id !== w.id && x.pos === w.pos && !glosses(x.en).some((g) => mine.has(g)));
  const near = pool.filter((x) => shape(x) === shape(w));
  const out: Word[] = [];
  const seenEn = new Set([w.en]);
  const seenDe = new Set([label(w)]);
  for (const x of shuffle(near.length > 20 ? near : pool, rand)) {
    if (seenEn.has(x.en) || seenDe.has(label(x))) continue;
    seenEn.add(x.en);
    seenDe.add(label(x));
    out.push(x);
    if (out.length === n) break;
  }
  return out;
}

export const cardEx = (w: Word): Exercise => ({ kind: "wordCard", key: `w:${w.id}:card`, lektion: LEK, word: w.id });

function choiceEx(b: Bank, w: Word, dir: "de-en" | "en-de", rand: () => number): Exercise {
  const d = distractors(b, w, 3, rand);
  const show = (x: Word) => (dir === "de-en" ? short(x.en) : label(x));
  return {
    kind: "choice", key: `w:${w.id}:choice:${dir}`, lektion: LEK, word: w.id, dir,
    prompt: dir === "de-en" ? label(w) : short(w.en), answer: show(w),
    options: shuffle([...new Set([show(w), ...d.map(show)])], rand)
  };
}

function listenEx(b: Bank, w: Word, rand: () => number): Exercise {
  // Similar-sounding words make it a real listening task.
  const first = w.de[0].toLowerCase();
  const close = b.level[w.level].filter((x) => x.id !== w.id && x.pos === w.pos && x.de !== w.de && x.de[0].toLowerCase() === first && Math.abs(x.de.length - w.de.length) < 4);
  const opts = [...new Set([label(w), ...sample(close, 3, rand).map(label), ...distractors(b, w, 3, rand).map(label)])].slice(0, 4);
  return { kind: "listenPick", key: `w:${w.id}:listen`, lektion: LEK, word: w.id, audio: label(w), options: shuffle(opts, rand), answer: label(w), en: short(w.en) };
}

export function articleEx(w: Word): Exercise {
  return {
    kind: "article", key: `w:${w.id}:article`, lektion: LEK, word: w.id, noun: w.de, en: short(w.en),
    answer: article(w)!, why: genderTip(w) ?? ""
  };
}

function typeEx(b: Bank, w: Word): Exercise {
  const accepted = [label(w)];
  for (const g of glosses(w.en)) for (const x of b.gloss.get(`${w.pos}:${g}`) ?? []) if (!accepted.includes(label(x))) accepted.push(label(x));
  if (w.de.startsWith("sich ")) accepted.push(w.de.slice(5));
  const n = w.de.replace(/^sich /, "");
  return {
    kind: "type", key: `w:${w.id}:type`, lektion: LEK, word: w.id, prompt: short(w.en), answer: label(w), accepted,
    hint: `${w.pos === "n" ? "with der / die / das · " : ""}starts with “${n.slice(0, n.length > 6 ? 2 : 1)}”, ${n.length} letters`
  };
}

function dictEx(w: Word, s?: Pair): Exercise {
  return s
    ? { kind: "dictation", key: `w:${w.id}:dict:s`, lektion: LEK, word: w.id, answer: s[0], en: s[1] }
    : { kind: "dictation", key: `w:${w.id}:dict`, lektion: LEK, word: w.id, answer: label(w), en: short(w.en) };
}

/** Where the word stands in the sentence, as written there. */
export function findIn(w: Word, sentence: string): string | null {
  const f = new Set(forms(w).map((x) => (w.pos === "n" ? x : x.toLowerCase())));
  return tilesOf(sentence).find((t) => f.has(w.pos === "n" ? t : t.toLowerCase())) ?? null;
}

const blank = (sentence: string, token: string) =>
  sentence.replace(new RegExp(`(^|[^\\p{L}])${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[^\\p{L}])`, "u"), "$1___");

function clozeEx(w: Word, s: Pair): Exercise | null {
  const token = findIn(w, s[0]);
  if (!token || token.length < 2) return null;
  const text = blank(s[0], token);
  if (text.split("___").length !== 2) return null;
  return { kind: "cloze", key: `w:${w.id}:cloze`, lektion: LEK, word: w.id, text, answer: token, en: s[1], hint: `${label(w)} · ${short(w.en)}`, first: token.slice(0, token.length > 5 ? 2 : 1), full: s[0] };
}

function gapEx(b: Bank, w: Word, s: Pair, rand: () => number): Exercise | null {
  const token = findIn(w, s[0]);
  if (!token) return null;
  const text = blank(s[0], token);
  if (text.split("___").length !== 2) return null;
  // Wrong options need the same grammatical shape, or the ending gives it away.
  let shape: ((x: Word) => string | undefined) | null = null;
  if (token === w.de) shape = (x) => x.de;
  else if (w.pos === "n" && token === w.pl) shape = (x) => x.pl;
  else if (w.pos === "v" && token === participle(w)) shape = (x) => participle(x);
  else if (w.pos === "v" && !w.sep && token === finite(w)[2]) shape = (x) => (x.sep ? undefined : x.pres ?? finite(x)[2]);
  if (!shape) return null;
  const opts = distractors(b, w, 12, rand).filter((x) => !x.de.includes(" ") && x.g === w.g).map(shape).filter((x): x is string => !!x && x !== token);
  const options = [...new Set(opts)].slice(0, 2);
  if (options.length < 2) return null;
  return {
    kind: "gap", key: `w:${w.id}:gap`, lektion: LEK, word: w.id, text, options: shuffle([token, ...options], rand), answer: token,
    why: `${label(w)} = ${short(w.en)}`, en: s[1]
  };
}

function speakEx(w: Word, s?: Pair): Exercise {
  return { kind: "speak", key: `w:${w.id}:speak`, lektion: LEK, word: w.id, de: s ? s[0] : label(w), en: s ? s[1] : short(w.en) };
}

function buildEx(b: Bank, w: Word, s: Pair, rand: () => number): Exercise | null {
  const t = tilesOf(s[0]);
  if (t.length < 3 || t.length > 9 || /[–—"“„]/.test(s[0])) return null;
  const have = new Set(t.map((x) => x.toLowerCase()));
  const extra = shuffle(b.level[w.level], rand).slice(0, 40).map((x) => x.de).filter((x) => !x.includes(" ") && !have.has(x.toLowerCase())).slice(0, 2);
  return { kind: "tiles", key: `w:${w.id}:build`, lektion: LEK, word: w.id, to: "de", prompt: s[1], tiles: shuffle([...t, ...extra], rand), answer: s[0], accepted: [s[0]] };
}

/** Numbered so the engine can remember the last one and pick another. */
type Maker = { id: number; make: (b: Bank, w: Word, s: Pair | undefined, rand: () => number) => Exercise | null };
const M = {
  deEn: { id: 1, make: (b, w, _s, r) => choiceEx(b, w, "de-en", r) },
  enDe: { id: 2, make: (b, w, _s, r) => choiceEx(b, w, "en-de", r) },
  listen: { id: 3, make: (b, w, _s, r) => listenEx(b, w, r) },
  art: { id: 4, make: (_b, w) => (w.pos === "n" && w.g !== "p" ? articleEx(w) : null) },
  type: { id: 5, make: (b, w) => typeEx(b, w) },
  dict: { id: 6, make: (_b, w) => dictEx(w) },
  gap: { id: 7, make: (b, w, s, r) => (s ? gapEx(b, w, s, r) : null) },
  cloze: { id: 8, make: (_b, w, s) => (s ? clozeEx(w, s) : null) },
  speak: { id: 9, make: (_b, w, s) => speakEx(w, s) },
  build: { id: 10, make: (b, w, s, r) => (s ? buildEx(b, w, s, r) : null) },
  dictS: { id: 11, make: (_b, w, s) => (s && tilesOf(s[0]).length <= 7 ? dictEx(w, s) : null) }
} satisfies Record<string, Maker>;

const POOL: Record<Round, Maker[]> = {
  1: [M.deEn, M.enDe, M.listen, M.art],
  2: [M.type, M.dict, M.gap, M.cloze, M.type],
  3: [M.speak, M.build, M.cloze, M.dictS, M.speak]
};

/** Pick `n` different exercises for a word, avoiding last time's. */
function pickFor(b: Bank, w: Word, pool: Maker[], n: number, last: number, rand: () => number): { ex: Exercise; id: number }[] {
  const s = w.ex.length ? w.ex[Math.floor(rand() * w.ex.length)] : undefined;
  const order = shuffle(pool, rand);
  const ranked = [...order.filter((m) => m.id !== last), ...order.filter((m) => m.id === last)];
  const out: { ex: Exercise; id: number }[] = [];
  for (const m of ranked) {
    if (out.length === n) break;
    if (out.some((o) => o.id === m.id)) continue;
    const ex = m.make(b, w, s, rand);
    if (ex) out.push({ ex, id: m.id });
  }
  return out;
}

/* ---------- sessions ---------- */

export interface WordSession {
  exercises: Exercise[];
  round: Round | null;
  /** word id → last exercise type, stored so next time differs */
  last: Record<string, number>;
}

/** New ground in a round: the next few words. */
export function buildRound(b: Bank, words: Word[], round: Round, ws: WordStates, seed = Date.now()): WordSession {
  const rand = rng(seed);
  const last: Record<string, number> = {};
  const exercises: Exercise[] = [];
  if (round === 1) {
    const later: Exercise[] = [];
    for (let i = 0; i < words.length; i += 3) {
      const chunk = words.slice(i, i + 3);
      exercises.push(...chunk.map(cardEx));
      for (const w of shuffle(chunk, rand)) {
        const nounish = w.pos === "n" && w.g !== "p";
        const [a] = pickFor(b, w, [M.deEn, M.listen], 1, 0, rand);
        const [c] = pickFor(b, w, nounish && rand() < 0.6 ? [M.art] : [M.enDe], 1, 0, rand);
        exercises.push(a.ex);
        later.push(c.ex);
        last[w.id] = c.id;
      }
    }
    exercises.push(...shuffle(later, rand));
  } else {
    const picks = words.map((w) => pickFor(b, w, POOL[round], 2, ws[w.id]?.[5] ?? 0, rand));
    exercises.push(...shuffle(picks.map((p) => p[0]), rand).map((p) => p.ex), ...shuffle(picks.flatMap((p) => p.slice(1)), rand).map((p) => p.ex));
    words.forEach((w, i) => (last[w.id] = picks[i][picks[i].length - 1].id));
  }
  return { exercises, round, last };
}

/** Spaced review: one exercise per word, harder the better it is known. */
export function buildReview(b: Bank, ids: string[], ws: WordStates, extra: Exercise[] = [], seed = Date.now()): WordSession {
  const rand = rng(seed);
  const last: Record<string, number> = {};
  const exs: Exercise[] = [];
  for (const id of ids) {
    const w = b.byId.get(id);
    if (!w) continue;
    const box = ws[id]?.[1] ?? 0;
    const pool = box <= 1 ? [...POOL[1], M.type] : box <= 3 ? [...POOL[2], M.art] : [...POOL[3], M.type];
    const [p] = pickFor(b, w, pool, 1, ws[id]?.[5] ?? 0, rand);
    exs.push(p.ex);
    last[id] = p.id;
  }
  return { exercises: shuffle([...exs, ...extra], rand), round: null, last };
}

/** Gender trainer: only der / die / das. */
export function buildGender(words: Word[], n = 20, seed = Date.now()): Exercise[] {
  // `word` is left out: guessing one of three articles shouldn't move a word's box.
  return sample(words.filter((w) => w.pos === "n" && w.g !== "p"), n, rng(seed)).map((w) => {
    const { word: _w, ...ex } = articleEx(w) as Exercise & { word?: string };
    return ex as Exercise;
  });
}

export const wordsUpTo = (b: Bank, level: BankLevel, ws: WordStates) => b.level[level].filter((w) => ws[w.id]);
