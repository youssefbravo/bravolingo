/* The full course content of a lesson (content-src/deep, compiled by `npm run
   deep`), added to its short version: all topic words, a conversation, a text,
   more practice and questions the learner answers about themself. */
import type { GuideStep } from "./lessons";
import type { Ask, EchtPick, Gap, GrammarPart, Lektion, Pair, Sentence, Story, Talk } from "./types";
import raw from "./deep.json";

export interface Deep {
  vocab: Pair[]; sentences: Sentence[]; gaps: Gap[]; picks: EchtPick[]; parts: GrammarPart[];
  steps: GuideStep[]; rules: string[]; asks: Ask[]; dialog?: Story; read?: Story; talk?: Talk; numbers?: number;
}
export const deep = raw as unknown as Record<string, Deep>;

const bare = (w: string) => w.toLowerCase().replace(/^(der|die|das) /, "").replace(/ss$/, "s").replace(/[?!.]/g, "");
const en = (s: string) => `=${s.toLowerCase().replace(/^(the|to) /, "")}`;
const wordCount = (s: string) => s.replace(/[.,!?;:"„“”…()–]/g, " ").split(/\s+/).filter(Boolean).length;

export function deepen(l: Lektion): Lektion {
  const d = deep[l.id];
  if (!d) return l;
  const seen = new Set(d.vocab.flatMap((v) => [bare(v[0]), en(v[1])]));
  const has = new Set(l.sentences.map((s) => s.de));
  const more = d.sentences.filter((s) => !has.has(s.de));
  const sentences = [...l.sentences, ...more];
  return {
    ...l, sentences,
    vocab: [...d.vocab, ...l.vocab.filter((v) => !seen.has(bare(v[0])) && !seen.has(en(v[1])))],
    gaps: [...l.gaps, ...d.gaps],
    picks: [...l.picks, ...d.picks],
    // One clear sentence each: those are the ones to put in order.
    order: [...l.order, ...more.flatMap((s, i) => (wordCount(s.de) >= 4 && wordCount(s.de) <= 9 && !/[.!?] | – /.test(s.de) ? [l.sentences.length + i] : []))],
    grammar: { ...l.grammar, parts: [...l.grammar.parts, ...d.parts.map((p) => (p.table ? { ...p, noHeader: true } : p))] },
    dialog: d.dialog, read: d.read, asks: d.asks, talk: d.talk, numbers: d.numbers ?? l.numbers
  };
}
