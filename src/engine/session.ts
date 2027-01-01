/* Session builder: turns a Lektion's content into the exercises of each
   station, and runs a session (wrong answers come back at the end). */
import type { Lektion } from "../content/types";
import type {
  ChoiceEx, EchtCardEx, EchtPickEx, Exercise, GapEx, Lang, ListenNumberEx,
  ListenPickEx, MatchEx, OrderEx, SpeakEx, TilesEx, TypeEx
} from "./exercises";
import { UNSCORED } from "./exercises";
import { numberWord } from "./numbers";
import { normalize, rng, sample, shuffle, tilesOf } from "./text";

/* ---------- stations ---------- */

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export type StationKind =
  | "grammar" | "practice" | `words${"" | 2 | 3 | 4 | 5 | 6}` | "sentences" | "sentences2"
  | "dialog" | "read" | "speak" | "answer" | "echt" | "test";
export interface Station { kind: StationKind; name: string; desc: string }

const PACK = 14;
/** Words are learned in packs of about 14, so every single one gets its turn. */
export function wordPacks(l: Lektion): number[][] {
  const n = Math.min(6, Math.max(1, Math.round(l.vocab.length / PACK)));
  const size = l.vocab.length / n;
  return Array.from({ length: n }, (_, p) => range(l.vocab.length).slice(Math.round(p * size), Math.round((p + 1) * size)));
}
/** A big pool is split over two stations, so nothing is left to chance. */
const half = (n: number, part: 0 | 1, min: number) => n < min ? range(n) : range(n).filter((i) => i % 2 === part);
const TWO_GAPS = 16, TWO_SENTENCES = 20;

const cache = new Map<Lektion, Station[]>();
/** The steps of a lesson. A lesson only has the steps it has content for. */
export function stationsOf(l: Lektion): Station[] {
  let s = cache.get(l);
  if (s) return s;
  const packs = wordPacks(l);
  const words = packs.map((p, i): Station => ({
    kind: (i ? `words${i + 1}` : "words") as StationKind,
    name: packs.length > 1 ? `New words ${i + 1}` : "New words",
    desc: p.slice(0, 3).map((x) => l.vocab[x][1].split(/[,;(]/)[0].trim()).join(", ") + " …"
  }));
  s = [
    { kind: "grammar", name: "The rule", desc: "Bravo explains it, then you try" },
    ...words.slice(0, 2),
    { kind: "sentences", name: "Sentences", desc: "Build them and write them" },
    ...(l.dialog ? [{ kind: "dialog" as const, name: "Listen", desc: l.dialog.title }] : []),
    ...words.slice(2),
    ...(l.gaps.length >= TWO_GAPS ? [{ kind: "practice" as const, name: "Practise the rule", desc: "The same rule, new sentences" }] : []),
    ...(l.sentences.length >= TWO_SENTENCES ? [{ kind: "sentences2" as const, name: "More sentences", desc: "The other half" }] : []),
    ...(l.read ? [{ kind: "read" as const, name: "Read", desc: l.read.title }] : []),
    { kind: "speak", name: "Say it", desc: "Speak the sentences out loud" },
    { kind: "echt", name: "Real German", desc: "What people say on the street" },
    ...(l.asks?.length ? [{ kind: "answer" as const, name: "Your turn", desc: "Bravo asks, you answer about yourself" }] : []),
    { kind: "test", name: "Test", desc: "Mixed questions about everything" }
  ];
  cache.set(l, s);
  return s;
}

export const stationId = (lektion: string, kind: StationKind) => `${lektion}-${kind}`;

/* ---------- single exercise generators ---------- */

const W_WORDS = ["wer", "wie", "woher", "wo", "was", "wann", "warum", "welche", "welcher", "welches", "wohin"];

export function orderHint(de: string): string {
  const first = normalize(de).split(" ")[0];
  if (W_WORDS.includes(first)) return "W-question: the W-word comes first, the verb is in position 2.";
  if (de.trim().endsWith("?")) return "Yes/no question: the verb comes first.";
  return "The verb is in position 2.";
}

export function choice(l: Lektion, i: number, dir: ChoiceEx["dir"], rand: () => number): ChoiceEx {
  const side = dir === "de-en" ? 1 : 0;
  const [de, en] = l.vocab[i];
  const answer = l.vocab[i][side];
  const others = uniq(l.vocab.filter((_, j) => j !== i).map((p) => p[side])).filter((o) => o !== answer);
  return {
    kind: "choice", key: `choice:${l.id}:${i}:${dir}`, lektion: l.id, dir,
    prompt: dir === "de-en" ? de : en,
    options: shuffle([answer, ...sample(others, 3, rand)], rand),
    answer
  };
}

export function listenPick(l: Lektion, i: number, rand: () => number): ListenPickEx {
  const answer = l.vocab[i][0];
  const others = uniq(l.vocab.filter((_, j) => j !== i).map((p) => p[0])).filter((o) => o !== answer);
  return {
    kind: "listenPick", key: `listen:${l.id}:${i}`, lektion: l.id, audio: answer,
    options: shuffle([answer, ...sample(others, 3, rand)], rand), answer
  };
}

export function match(l: Lektion, idx: number[]): MatchEx {
  return {
    kind: "match", key: `match:${l.id}:${[...idx].sort((a, b) => a - b).join(".")}`, lektion: l.id,
    pairs: idx.map((i) => [l.vocab[i][0], l.vocab[i][1]])
  };
}

export function listenNumber(l: Lektion, n: number): ListenNumberEx {
  return { kind: "listenNumber", key: `num:${l.id}:${n}`, lektion: l.id, n, word: numberWord(n) };
}

/** Distractor tiles: words from other sentences that aren't in the answer. */
function distractors(l: Lektion, i: number, lang: Lang, n: number, rand: () => number): string[] {
  const inAnswer = new Set(tilesOf(lang === "de" ? l.sentences[i].de : l.sentences[i].en).map((t) => t.toLowerCase()));
  const pool = uniqBy(
    l.sentences.filter((_, j) => j !== i).flatMap((s) => tilesOf(lang === "de" ? s.de : s.en)),
    (t) => t.toLowerCase()
  ).filter((t) => !inAnswer.has(t.toLowerCase()));
  return sample(pool, n, rand);
}

export function tiles(l: Lektion, i: number, to: Lang, rand: () => number, listen = false): TilesEx {
  const s = l.sentences[i];
  const answer = to === "de" ? s.de : s.en;
  return {
    kind: "tiles",
    key: `tiles:${l.id}:${i}:${to}${listen ? ":listen" : ""}`,
    lektion: l.id, to,
    prompt: listen ? "" : to === "de" ? s.en : s.de,
    listen: listen || undefined,
    audio: to === "en" || listen ? s.de : undefined,
    tiles: shuffle([...tilesOf(answer), ...distractors(l, i, to, listen ? 2 : 3, rand)], rand),
    answer,
    accepted: to === "de" ? [s.de] : [s.en, ...s.alt]
  };
}

export function typeDe(l: Lektion, i: number): TypeEx {
  const s = l.sentences[i];
  return { kind: "type", key: `type:${l.id}:${i}`, lektion: l.id, prompt: s.en, answer: s.de, accepted: [s.de] };
}

export function gap(l: Lektion, i: number, rand: () => number): GapEx {
  const g = l.gaps[i];
  return {
    kind: "gap", key: `gap:${l.id}:${i}`, lektion: l.id, text: g.text,
    options: shuffle([...g.options], rand), answer: g.options[0], why: g.why, en: g.en
  };
}

export function order(l: Lektion, i: number, rand: () => number): OrderEx {
  const s = l.sentences[i];
  const t = tilesOf(s.de);
  let shuffled = shuffle(t, rand);
  for (let k = 0; k < 5 && shuffled.join(" ") === t.join(" "); k++) shuffled = shuffle(t, rand);
  return { kind: "order", key: `order:${l.id}:${i}`, lektion: l.id, en: s.en, tiles: shuffled, answer: s.de, hint: orderHint(s.de) };
}

export function speak(l: Lektion, i: number): SpeakEx {
  const s = l.sentences[i];
  return { kind: "speak", key: `speak:${l.id}:${i}`, lektion: l.id, de: s.de, en: s.en };
}

export function echtCard(l: Lektion, i: number): EchtCardEx {
  return { kind: "echtCard", key: `echt:${l.id}:${i}`, lektion: l.id, card: l.echt[i] };
}

export function echtPick(l: Lektion, i: number, rand: () => number): EchtPickEx {
  const p = l.picks[i];
  return {
    kind: "echtPick", key: `pick:${l.id}:${i}`, lektion: l.id, situation: p.situation,
    options: shuffle([...p.options], rand), answer: p.options[0], note: p.note
  };
}

/* ---------- stations ---------- */


/** `prev`: earlier units, mixed in so old grammar keeps coming back. */
export function buildStation(l: Lektion, kind: StationKind, seed = Date.now(), prev: Lektion[] = []): Exercise[] {
  const rand = rng(seed);
  const V = range(l.vocab.length);
  const S = range(l.sentences.length);
  const words = /^words(\d?)$/.exec(kind);
  if (words) {
    const packs = wordPacks(l);
    const at = Math.min(packs.length, Number(words[1] || 1)) - 1;
    const v = shuffle(packs[at], rand);
    const last = at === packs.length - 1;
    // Everyone is met once in a match, then once more on its own.
    const out: Exercise[] = [];
    for (let i = 0; i < v.length; i += 5) out.push(match(l, [...v.slice(i, i + 5), ...shuffle(v.slice(0, i), rand)].slice(0, 5)));
    const third = Math.ceil(v.length / 3);
    out.push(
      ...v.slice(0, third).map((i) => choice(l, i, "de-en", rand)),
      ...v.slice(third, 2 * third).map((i) => choice(l, i, "en-de", rand)),
      ...v.slice(2 * third).map((i) => listenPick(l, i, rand))
    );
    if (l.numbers && last) out.push(...numbers(l, 4, rand));
    return [...out.slice(0, 1), ...interleave(out.slice(1), rand)];
  }
  switch (kind) {
    case "grammar":
    case "practice": {
      const pool = half(l.gaps.length, kind === "grammar" ? 0 : 1, TWO_GAPS);
      const gaps = sample(pool, kind === "grammar" ? 9 : 14, rand).map((i) => gap(l, i, rand));
      const ord = sample(l.order, 3, rand).map((i) => order(l, i, rand));
      return [...gaps, ...ord, ...oldGaps(prev, kind === "grammar" ? 2 : 3, rand)];
    }
    case "sentences":
    case "sentences2": {
      const s = shuffle(half(S.length, kind === "sentences" ? 0 : 1, TWO_SENTENCES), rand);
      return interleave([
        ...s.slice(0, 3).map((i) => tiles(l, i, "en", rand)),
        ...s.slice(3, 5).map((i) => tiles(l, i, "de", rand)),
        ...s.slice(5, 7).map((i) => tiles(l, i, "de", rand, true)),
        ...s.slice(7, 16).map((i) => typeDe(l, i))
      ], rand);
    }
    case "dialog":
    case "read": {
      const st = l[kind];
      if (!st) return [];
      const words = (i: number) => st.lines[i].de.split(" ").length;
      const long = range(st.lines.length).filter((i) => words(i) > 2).sort((x, y) => words(x) - words(y));
      const short = long.filter((i) => words(i) < 13);
      // Texts at higher levels have few short lines: then the shortest ones are said out loud.
      const own = shuffle(short.length > 3 ? short : long.slice(0, 4), rand);
      return [
        { kind: "story", key: `${kind}:${l.id}`, lektion: l.id, story: st, listen: kind === "dialog" },
        ...st.questions.map((q, i): Exercise => ({
          kind: "question", key: `${kind}q:${l.id}:${i}`, lektion: l.id, q: q.q, options: shuffle([...q.options], rand), answer: q.options[0], why: q.why
        })),
        ...own.slice(0, 4).map((i): Exercise => ({ kind: "speak", key: `${kind}s:${l.id}:${i}`, lektion: l.id, de: st.lines[i].de, en: st.lines[i].en }))
      ];
    }
    case "answer":
      return [
        ...(l.asks ?? []).map((a, i): Exercise => ({ kind: "answer", key: `ask:${l.id}:${i}`, lektion: l.id, ...a })),
        ...(l.talk ? [{ kind: "talk" as const, key: `talk:${l.id}`, lektion: l.id, ...l.talk }] : [])
      ];
    case "speak": {
      const s = shuffle(S, rand);
      return [
        ...s.slice(0, 4).map((i) => speak(l, i)),
        tiles(l, s[8], "de", rand, true),
        ...s.slice(4, 8).map((i) => speak(l, i)),
        tiles(l, s[9], "de", rand, true)
      ];
    }
    case "echt": {
      const out: Exercise[] = [];
      for (let i = 0; i < Math.max(l.echt.length, l.picks.length); i++) {
        if (i < l.echt.length) {
          out.push(echtCard(l, i));
          if (l.echt.length < 4) out.push(sayReal(l, i));
        }
        if (i < l.picks.length) out.push(echtPick(l, i, rand));
      }
      const old = prev.flatMap((x) => x.picks.map((_, i) => echtPick(x, i, rand)));
      return [...out, ...sample(old, Math.max(0, 4 - l.picks.length), rand)];
    }
    case "test": {
      // A longer lesson gets a longer test.
      const big = l.vocab.length > 30;
      const v = shuffle(V, rand);
      const s = shuffle(S, rand);
      return shuffle<Exercise>([
        ...sample(range(l.gaps.length), big ? 6 : 3, rand).map((i) => gap(l, i, rand)),
        ...v.slice(0, big ? 4 : 1).map((i) => choice(l, i, "de-en", rand)),
        ...v.slice(4, big ? 8 : 5).map((i) => choice(l, i, "en-de", rand)),
        ...v.slice(8, big ? 11 : 9).map((i) => listenPick(l, i, rand)),
        tiles(l, s[0], "en", rand),
        tiles(l, s[1], "de", rand),
        ...s.slice(4, big ? 7 : 5).map((i) => typeDe(l, i)),
        order(l, l.order[Math.floor(rand() * l.order.length)], rand),
        echtPick(l, Math.floor(rand() * l.picks.length), rand),
        ...(l.numbers ? numbers(l, 1, rand) : [tiles(l, s[3], "de", rand, true)])
      ], rand);
    }
  }
  throw new Error(`No station ${kind}`);
}

/** All numbers to 100; past that, a fixed choice, so that each one can be recorded. */
export const numbersOf = (l: Lektion) => range((l.numbers ?? -1) + 1).filter((x) => x <= 100 || x % 100 === 0 || x % 37 === 0);
/** Different numbers; past 20, mostly the ones that are said back to front. */
const numbers = (l: Lektion, n: number, rand: () => number) =>
  sample(numbersOf(l).filter((x) => x < 21 || x % 10 > 1 || x % 100 === 0), n, rand).map((x) => listenNumber(l, x));

/** Say what people really say. */
function sayReal(l: Lektion, i: number): SpeakEx {
  const c = l.echt[i];
  return { kind: "speak", key: `real:${l.id}:${i}`, lektion: l.id, de: c.real[0].replace(/ ?\.\.\./g, "").replace(/\(.*?\)/g, "").trim(), en: `Everyday German for “${c.book}”` };
}

/** Grammar gaps from earlier units. */
export function oldGaps(ls: Lektion[], n: number, rand: () => number): Exercise[] {
  return sample(ls.flatMap((x) => x.gaps.map((_, i) => ({ x, i }))), n, rand).map(({ x, i }) => gap(x, i, rand));
}

/** Speaking drill for the Sprechen tab: every sentence of a Lektion. */
export function buildSpeakDrill(l: Lektion, seed = Date.now()): Exercise[] {
  return shuffle(range(l.sentences.length), rng(seed)).map((i) => speak(l, i));
}

/** Situation picks for the Echt tab. */
export function buildEchtDrill(ls: Lektion[], seed = Date.now()): Exercise[] {
  const rand = rng(seed);
  return sample(ls.flatMap((l) => l.picks.map((_, i) => echtPick(l, i, rand))), 10, rand);
}

/* ---------- running a session ---------- */

export interface SessionState {
  queue: Exercise[];
  /** number of scored exercises at the start */
  total: number;
  /** key → right on the first try? */
  first: Record<string, boolean>;
  /** exercises answered (including repeats) */
  answered: number;
  mistakes: number;
}

export function startSession(exercises: Exercise[]): SessionState {
  return {
    queue: exercises.slice(),
    total: exercises.filter((e) => !UNSCORED.includes(e.kind)).length,
    first: {},
    answered: 0,
    mistakes: 0
  };
}

/** Drop everything that is left for one word ("I memorized this"). */
export function dropWord(st: SessionState, id: string): SessionState {
  return { ...st, queue: st.queue.filter((e) => e.word !== id), answered: st.answered + 1 };
}

/** Record the result for queue[0]. Wrong answers go to the end of the queue.
    `skipped` (Can't speak now) drops the exercise without penalty. */
export function answer(st: SessionState, ok: boolean, skipped = false): SessionState {
  const [cur, ...rest] = st.queue;
  if (!cur) return st;
  const scored = !UNSCORED.includes(cur.kind) && !skipped;
  const first = { ...st.first };
  if (scored && !(cur.key in first)) first[cur.key] = ok;
  return {
    ...st,
    queue: scored && !ok ? [...rest, cur] : rest,
    first,
    answered: st.answered + 1,
    mistakes: st.mistakes + (scored && !ok ? 1 : 0)
  };
}

export const isDone = (st: SessionState) => st.queue.length === 0;

/** 0..1 for the progress bar */
export function progress(st: SessionState, startLen: number): number {
  const remaining = st.queue.length;
  const goal = Math.max(startLen, st.answered + remaining);
  return goal ? (goal - remaining) / goal : 1;
}

/** share of scored exercises right on the first try */
export function accuracy(st: SessionState): number {
  const vals = Object.values(st.first);
  return vals.length ? vals.filter(Boolean).length / vals.length : 1;
}

/* ---------- utils ---------- */

function uniq<T>(a: T[]): T[] {
  return [...new Set(a)];
}
function uniqBy<T>(a: T[], f: (t: T) => string): T[] {
  const seen = new Set<string>();
  return a.filter((t) => (seen.has(f(t)) ? false : (seen.add(f(t)), true)));
}
/** shuffle, but never two of the same kind in a row when avoidable */
function interleave(a: Exercise[], rand: () => number): Exercise[] {
  const s = shuffle(a, rand);
  for (let i = 1; i < s.length; i++) {
    if (s[i].kind === s[i - 1].kind) {
      const j = s.findIndex((e, k) => k > i && e.kind !== s[i].kind && (k + 1 >= s.length || s[k + 1]?.kind !== s[i - 1].kind));
      if (j > 0) [s[i], s[j]] = [s[j], s[i]];
    }
  }
  return s;
}
