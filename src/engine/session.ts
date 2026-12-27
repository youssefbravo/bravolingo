/* Session builder: turns a Lektion's content into the exercises of each
   station, and runs a session (wrong answers come back at the end). */
import type { Lektion } from "../content/types";
import type {
  ChoiceEx, EchtCardEx, EchtPickEx, Exercise, GapEx, Lang, ListenNumberEx,
  ListenPickEx, MatchEx, OrderEx, SpeakEx, TilesEx, TypeEx
} from "./exercises";
import { UNSCORED } from "./exercises";
import { NUMBER_WORDS } from "./numbers";
import { normalize, rng, sample, shuffle, tilesOf } from "./text";

/* ---------- stations ---------- */

export type StationKind = "grammar" | "words" | "sentences" | "speak" | "echt" | "test";

export const STATIONS: { kind: StationKind; name: string; desc: string }[] = [
  { kind: "grammar", name: "Grammatik", desc: "Grammar card, gap-fills and word order" },
  { kind: "words", name: "Wörter", desc: "New words: match, choose, listen" },
  { kind: "sentences", name: "Sätze", desc: "Build, hear and type sentences" },
  { kind: "speak", name: "Sprechen", desc: "Say the sentences out loud" },
  { kind: "echt", name: "Echt Deutsch", desc: "What Germans really say" },
  { kind: "test", name: "Lektionstest", desc: "12 mixed questions" }
];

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
  return { kind: "listenNumber", key: `num:${l.id}:${n}`, lektion: l.id, n, word: NUMBER_WORDS[n] };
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

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** `prev`: earlier units, mixed in so old grammar keeps coming back. */
export function buildStation(l: Lektion, kind: StationKind, seed = Date.now(), prev: Lektion[] = []): Exercise[] {
  const rand = rng(seed);
  const V = range(l.vocab.length);
  const S = range(l.sentences.length);
  switch (kind) {
    case "grammar": {
      const gaps = sample(range(l.gaps.length), 7, rand).map((i) => gap(l, i, rand));
      const ord = sample(l.order, 3, rand).map((i) => order(l, i, rand));
      return [...gaps, ...ord, ...oldGaps(prev, 2, rand)];
    }
    case "words": {
      const v = shuffle(V, rand);
      const out: Exercise[] = [
        match(l, v.slice(0, 5)),
        ...v.slice(0, 3).map((i) => choice(l, i, "de-en", rand)),
        ...v.slice(5, 7).map((i) => choice(l, i, "en-de", rand)),
        ...v.slice(7, 9).map((i) => listenPick(l, i, rand))
      ];
      if (l.numbers) {
        out.push(...sample(range(21), 2, rand).map((n) => listenNumber(l, n)));
      } else {
        out.push(match(l, v.slice(9, 14)), listenPick(l, v[3], rand));
      }
      return interleave(out, rand);
    }
    case "sentences": {
      const s = shuffle(S, rand);
      return interleave([
        ...s.slice(0, 3).map((i) => tiles(l, i, "en", rand)),
        ...s.slice(3, 5).map((i) => tiles(l, i, "de", rand)),
        ...s.slice(5, 7).map((i) => tiles(l, i, "de", rand, true)),
        ...s.slice(7, 10).map((i) => typeDe(l, i))
      ], rand);
    }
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
      const v = shuffle(V, rand);
      const s = shuffle(S, rand);
      const out: Exercise[] = [
        ...sample(range(l.gaps.length), 3, rand).map((i) => gap(l, i, rand)),
        choice(l, v[0], "de-en", rand),
        choice(l, v[1], "en-de", rand),
        listenPick(l, v[2], rand),
        tiles(l, s[0], "en", rand),
        tiles(l, s[1], "de", rand),
        typeDe(l, s[2]),
        order(l, l.order[Math.floor(rand() * l.order.length)], rand),
        echtPick(l, Math.floor(rand() * l.picks.length), rand),
        l.numbers ? listenNumber(l, Math.floor(rand() * 21)) : tiles(l, s[3], "de", rand, true)
      ];
      return shuffle(out, rand);
    }
  }
}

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
