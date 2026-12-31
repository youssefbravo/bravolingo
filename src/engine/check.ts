/* Answer checker.
   - ignores case and punctuation
   - accepts every listed translation
   - a/o/u/ss for ä/ö/ü/ß counts as right, with "watch the umlauts"
   - one 1-letter typo counts as right ONLY if the typed word is not another
     real word in the course (so "heißt" for "heiße" is wrong)
   - speaking: each target word green/red, pass at ≥ 75 % */
import { lektionen } from "../content";
import type { Lektion } from "../content/types";
import type { Exercise, Lang } from "./exercises";
import { foldUmlauts, levenshtein, normalize, words } from "./text";
import { NUMBER_WORDS } from "./numbers";

export type Verdict = "correct" | "umlaut" | "typo" | "wrong";

export interface TextResult {
  verdict: Verdict;
  /** the accepted answer the input was matched against (or the main answer) */
  matched: string;
}

export interface Result {
  ok: boolean;
  verdict: Verdict;
  /** the answer to show */
  correct: string;
  /** grammar reason or usage note */
  why?: string;
  /** speaking: one flag per target word */
  marks?: { word: string; ok: boolean }[];
  score?: number;
  /** answer was skipped (no penalty) */
  skipped?: boolean;
}

export const SPEAK_PASS = 0.75;

/* ---------- course word lists (for the typo rule) ---------- */

const wordSets: Record<Lang, Set<string>> = { de: new Set(), en: new Set() };
let builtFor: Lektion[] | null = null;

function addAll(lang: Lang, ...texts: string[]) {
  for (const t of texts) for (const w of words(t)) wordSets[lang].add(w);
}

export function courseWords(lang: Lang, content: Lektion[] = lektionen): Set<string> {
  if (builtFor !== content) {
    wordSets.de = new Set();
    wordSets.en = new Set();
    addAll("de", ...NUMBER_WORDS);
    for (const l of content) {
      for (const [de, en] of l.vocab) {
        addAll("de", de);
        addAll("en", en);
      }
      for (const s of l.sentences) {
        addAll("de", s.de);
        addAll("en", s.en, ...s.alt);
      }
      for (const g of l.gaps) addAll("de", g.text.replace("___", " "), ...g.options);
      for (const c of l.echt) addAll("de", c.book, ...c.real);
      for (const p of l.picks) addAll("de", ...p.options);
      for (const s of [l.dialog, l.read]) for (const x of s?.lines ?? []) addAll("de", x.de);
      for (const a of l.asks ?? []) addAll("de", a.q, a.model);
    }
    builtFor = content;
  }
  return lang === "de" && bankForms.size ? bankForms : wordSets[lang];
}

/* Once the word bank is loaded its forms count as real words too. */
let bankForms: Set<string> = new Set();
let foldedForms: Set<string> | null = null;
export function addKnownForms(forms: Iterable<string>) {
  bankForms = new Set([...courseWords("de"), ...forms]);
  foldedForms = null;
}

/* ---------- text answers ---------- */

/** Exactly one token differs by one edit and that token isn't a known word. */
function oneTypo(input: string[], target: string[], known: Set<string>): boolean {
  if (input.length !== target.length) return false;
  let diffs = 0;
  for (let i = 0; i < input.length; i++) {
    if (input[i] === target[i]) continue;
    diffs++;
    if (diffs > 1) return false;
    if (target[i].length < 3) return false;
    if (levenshtein(input[i], target[i]) !== 1) return false;
    if (known.has(input[i])) return false;
  }
  return diffs === 1;
}

export function checkText(input: string, accepted: string[], lang: Lang): TextResult {
  const main = accepted[0] ?? "";
  const inp = normalize(input);
  if (!inp) return { verdict: "wrong", matched: main };

  for (const a of accepted) if (normalize(a) === inp) return { verdict: "correct", matched: a };

  if (lang === "de") {
    const fin = foldUmlauts(inp);
    for (const a of accepted) if (foldUmlauts(normalize(a)) === fin) return { verdict: "umlaut", matched: a };
  }

  const known = courseWords(lang);
  const iw = inp.split(" ");
  for (const a of accepted) {
    if (oneTypo(iw, words(a), known)) return { verdict: "typo", matched: a };
  }
  if (lang === "de") {
    const foldedKnown = known === bankForms ? (foldedForms ??= new Set([...known].map(foldUmlauts))) : new Set([...known].map(foldUmlauts));
    const fiw = iw.map(foldUmlauts);
    for (const a of accepted) {
      if (oneTypo(fiw, words(a).map(foldUmlauts), foldedKnown)) return { verdict: "typo", matched: a };
    }
  }
  return { verdict: "wrong", matched: main };
}

/* ---------- speaking ---------- */

export function scoreSpeech(target: string, spoken: string): { marks: { word: string; ok: boolean }[]; score: number } {
  const display = target.replace(/[.,!?;:"„“”…]/g, "").split(/\s+/).filter(Boolean);
  const tw = display.map((w) => foldUmlauts(normalize(w)));
  const pool = words(spoken).map(foldUmlauts);
  const used = new Array(pool.length).fill(false);
  const marks = display.map((word, i) => {
    const t = tw[i];
    let idx = pool.findIndex((p, j) => !used[j] && p === t);
    if (idx < 0 && t.length >= 4) idx = pool.findIndex((p, j) => !used[j] && levenshtein(p, t) <= 1);
    if (idx >= 0) used[idx] = true;
    return { word, ok: idx >= 0 };
  });
  const score = marks.length ? marks.filter((m) => m.ok).length / marks.length : 0;
  return { marks, score };
}

/* ---------- grade any exercise ---------- */

/** `value` is what the learner gave: the chosen option, the joined tiles, the
    typed text, or the transcript. For match it is "ok" or "mistake". */
export function grade(ex: Exercise, value: string): Result {
  switch (ex.kind) {
    case "match":
      return { ok: value === "ok", verdict: value === "ok" ? "correct" : "wrong", correct: "" };
    case "echtCard":
    case "wordCard":
    case "story":
    case "talk":
      return { ok: true, verdict: "correct", correct: "" };
    case "choice":
    case "listenPick":
      return pick(value, ex.answer);
    case "gap":
      return { ...pick(value, ex.answer, ex.text.replace("___", ex.answer)), why: ex.why };
    case "article":
      return { ...pick(value, ex.answer, `${ex.answer} ${ex.noun}`), why: ex.why };
    case "dictation":
      return { ...fromText(checkText(value, [ex.answer], "de"), ex.answer), why: ex.en };
    case "cloze": {
      // The first letters are printed in the box: accept the rest alone too.
      const r = checkText(value, [ex.answer], "de");
      const rest = r.verdict === "wrong" ? checkText(ex.first + value.trim(), [ex.answer], "de") : r;
      return { ...fromText(rest, ex.answer), correct: ex.full, why: ex.hint };
    }
    case "echtPick":
      return { ...pick(value, ex.answer), why: ex.note };
    case "question":
      return { ...pick(value, ex.answer), why: ex.why };
    case "answer": {
      // Any answer that is on topic counts; the model shows how else to say it.
      const said = ` ${foldUmlauts(normalize(value))} `;
      const ok = !ex.need.length || ex.need.some((x) => said.includes(` ${foldUmlauts(normalize(x))} `));
      return { ok, verdict: ok ? "correct" : "wrong", correct: ex.model, why: ok ? undefined : `Start like this: ${ex.need[0]} …` };
    }
    case "listenNumber": {
      const digits = value.replace(/\D/g, "");
      const ok = digits !== "" && Number(digits) === ex.n;
      return { ok, verdict: ok ? "correct" : "wrong", correct: `${ex.n} (${ex.word})` };
    }
    case "tiles":
    case "type":
      return fromText(checkText(value, ex.accepted, ex.kind === "tiles" ? ex.to : "de"), ex.answer);
    case "order":
      return { ...fromText(checkText(value, [ex.answer], "de"), ex.answer), why: ex.hint };
    case "speak": {
      const { marks, score } = scoreSpeech(ex.de, value);
      const ok = score >= SPEAK_PASS;
      return { ok, verdict: ok ? "correct" : "wrong", correct: ex.de, marks, score };
    }
  }
}

function pick(value: string, answer: string, show = answer): Result {
  const ok = value === answer;
  return { ok, verdict: ok ? "correct" : "wrong", correct: show };
}

function fromText(r: TextResult, main: string): Result {
  const ok = r.verdict !== "wrong";
  return { ok, verdict: r.verdict, correct: ok ? r.matched : main };
}
