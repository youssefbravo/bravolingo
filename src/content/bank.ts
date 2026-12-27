/* The word bank: ~6,500 words, A1 to B2. The JSON is big, so each level is
   its own chunk, loaded the first time it is needed (and precached offline). */
import { useEffect, useState } from "react";
import { EXTRA, finite, forms, type Morph } from "../engine/morph";
import themesJson from "./bank/themes.json";
import type { Pair } from "./types";

export type BankLevel = "a1" | "a2" | "b1" | "b2";
export const BANK_LEVELS: BankLevel[] = ["a1", "a2", "b1", "b2"];

export interface Word extends Morph {
  id: string;
  en: string;
  theme: string;
  level: BankLevel;
  /** perfect tense with sein */
  sein?: 1;
  ex: Pair[];
  /** frequency rank, 1 = most common */
  r: number;
}

export interface Theme {
  id: string;
  title: string;
  level: BankLevel;
  n: number;
}

export const themes = themesJson as Theme[];
export const themesOf = (level: BankLevel) => themes.filter((t) => t.level === level);
export const levelSize = (level: BankLevel) => themesOf(level).reduce((n, t) => n + t.n, 0);
export const TOTAL_WORDS = themes.reduce((n, t) => n + t.n, 0);

export interface Bank {
  words: Word[];
  byId: Map<string, Word>;
  level: Record<BankLevel, Word[]>;
  /** single English meaning → words that share it (accepted synonyms) */
  gloss: Map<string, Word[]>;
}

/** "to begin, start (coll.)" → ["to begin", "start"] */
const glossCache = new Map<string, string[]>();
export function glosses(en: string): string[] {
  let g = glossCache.get(en);
  if (!g) glossCache.set(en, (g = en.toLowerCase().replace(/\(.*?\)/g, "").split(/[,;/]/).map((s) => s.trim()).filter(Boolean)));
  return g;
}

/** Course order: by theme, most common words first. */
export function makeBank(rows: Record<BankLevel, Omit<Word, "level">[]>): Bank {
  const order = new Map(themes.map((t, i) => [t.id, i]));
  const level = {} as Bank["level"];
  const words: Word[] = [];
  for (const l of BANK_LEVELS) {
    level[l] = rows[l].map((w) => ({ ...w, ex: w.ex ?? [], level: l }))
      .sort((a, b) => order.get(a.theme)! - order.get(b.theme)! || a.r - b.r);
    words.push(...level[l]);
  }
  const gloss = new Map<string, Word[]>();
  for (const w of words) for (const g of glosses(w.en)) {
    const k = `${w.pos}:${g}`;
    gloss.set(k, [...(gloss.get(k) ?? []), w]);
  }
  return { words, byId: new Map(words.map((w) => [w.id, w])), level, gloss };
}

const files = import.meta.glob("./bank/{a1,a2,b1,b2}.json", { import: "default" }) as Record<string, () => Promise<unknown>>;

let bank: Bank | null = null;
let loading: Promise<Bank> | null = null;

export function loadBank(): Promise<Bank> {
  loading ??= Promise.all(BANK_LEVELS.map((l) => files[`./bank/${l}.json`]() as Promise<Omit<Word, "level">[]>))
    .then(([a1, a2, b1, b2]) => (bank = makeBank({ a1, a2, b1, b2 })))
    .catch((e) => {
      loading = null; // allow a retry
      throw e;
    });
  return loading;
}

export const getBank = () => bank;

/** The bank once it is loaded, else null. */
export function useBank(): { bank: Bank | null; error: boolean; retry: () => void } {
  const [b, setB] = useState<Bank | null>(bank);
  const [error, setError] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    if (!b) loadBank().then((x) => live && setB(x), () => live && setError(true));
    return () => {
      live = false;
    };
  }, [b, n]);
  return { bank: b, error: error && !b, retry: () => { setError(false); setN(n + 1); } };
}

/* ---------- look up any word in a sentence ---------- */

interface Index {
  /** lowercase form → words */
  form: Map<string, Word[]>;
  /** finite form → separable verbs ("fährt" → abfahren, …) */
  sep: Map<string, Word[]>;
}
let index: { of: Bank; ix: Index } | null = null;

function getIndex(b: Bank): Index {
  if (index?.of === b) return index.ix;
  const ix: Index = { form: new Map(), sep: new Map() };
  const add = (m: Map<string, Word[]>, k: string, w: Word) => {
    const list = m.get(k);
    if (!list) m.set(k, [w]);
    else if (!list.includes(w)) list.push(w);
  };
  for (const w of b.words) {
    for (const f of forms(w)) add(ix.form, f.toLowerCase(), w);
    if (w.sep) for (const f of finite(w)) add(ix.sep, f.toLowerCase(), w);
  }
  for (const [f, lemma] of Object.entries(EXTRA)) {
    const w = b.byId.get(lemma) ?? b.words.find((x) => x.de === lemma);
    if (w) ix.form.set(f, [w, ...(ix.form.get(f) ?? []).filter((x) => x !== w)]);
  }
  index = { of: b, ix };
  return ix;
}

export interface Hit {
  words: Word[];
  /** compound split: [first part, last part] */
  parts?: Word[];
}

/** Find the bank words behind a token. `sentence` helps with separable verbs
    ("Der Zug fährt um acht ab" → abfahren). */
export function lookup(b: Bank, token: string, sentence = ""): Hit {
  const ix = getIndex(b);
  const t = token.replace(/[^\p{L}\p{N}-]/gu, "");
  const low = t.toLowerCase();
  if (!low) return { words: [] };
  const hits: Word[] = [];
  const toks = sentence.toLowerCase().replace(/[^\p{L}\s-]/gu, " ").split(/\s+/);
  for (const w of ix.sep.get(low) ?? []) if (toks.includes(w.sep!)) hits.push(w);
  for (const w of ix.form.get(low) ?? []) if (!hits.includes(w)) hits.push(w);
  const cap = /^\p{Lu}/u.test(t);
  const start = sentence.trimStart().replace(/^[„"»]/, "").startsWith(t);
  // "Rad fahren" only counts when "Rad" is in the sentence too.
  const partial = (w: Word) => w.de.replace(/^sich /, "").toLowerCase().split(" ").slice(0, -1).some((x) => !toks.includes(x));
  const score = (w: Word) =>
    (partial(w) ? 40 : 0) +
    (w.sep && toks.includes(w.sep) && !ix.form.get(low)?.includes(w) ? -20 : 0) +
    (w.pos === "n" ? (cap ? (start ? 0 : -5) : 10) : cap && !start ? 5 : 0) + (w.de.toLowerCase() === low ? -2 : 0);
  hits.sort((x, y) => score(x) - score(y) || x.r - y.r);
  if (hits.length) return { words: hits.slice(0, 3) };
  // compound noun: longest known ending + known beginning
  for (let i = 3; i <= low.length - 3; i++) {
    const tail = ix.form.get(low.slice(i))?.find((w) => w.pos === "n");
    if (!tail) continue;
    const head = low.slice(0, i);
    const h = [head, head.replace(/(s|n|en|es)$/, ""), head + "e", head + "en"].map((x) => ix.form.get(x)?.[0]).find(Boolean);
    return { words: [], parts: h ? [h, tail] : [tail] };
  }
  return { words: [] };
}

/** Every form in the bank, for the typo rule. */
export const allForms = (b: Bank): Iterable<string> => getIndex(b).form.keys();
