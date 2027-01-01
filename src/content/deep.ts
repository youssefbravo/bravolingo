/* The full course content of a lesson (content-src/deep, compiled by `npm run
   deep`), added to its short version: all topic words, a conversation, a text,
   more practice and questions the learner answers about themself. */
import type { GuideStep } from "./lessons";
import type { Ask, EchtCard, EchtPick, Gap, GrammarPart, Lektion, Level, Pair, Sentence, Story, Talk } from "./types";
import raw from "./deep.json";

export interface Deep {
  vocab: Pair[]; sentences: Sentence[]; gaps: Gap[]; picks: EchtPick[]; parts: GrammarPart[];
  steps: GuideStep[]; rules: string[]; asks: Ask[]; dialog?: Story; read?: Story; talk?: Talk; numbers?: number;
  /** Only for lessons that have no short version. */
  unit?: { title: string; topic: string; pic: string; name: string; can: string; partner: string; level: Level; echt: EchtCard[]; roleplay: Lektion["roleplay"]; card: string; trick: string };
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

const COLORS = ["#55a630", "#d1495b", "#00798c", "#c77d00", "#7b4fa3", "#2f6fdb", "#8a5a2b", "#c2387e", "#2a7f62", "#b5442e", "#4059ad", "#6b7f1e"];

/** Lessons written only in content-src/deep. */
export const newUnits: Lektion[] = Object.entries(deep).flatMap(([id, d], i) => (d.unit ? [{
  id, level: d.unit.level, line: id, label: id, color: COLORS[i % COLORS.length], title: d.unit.title, topic: d.unit.topic,
  vocab: [], sentences: [], gaps: [], order: [], echt: d.unit.echt, picks: [], roleplay: d.unit.roleplay, grammar: { title: d.unit.card, parts: [] }
}] : []));

/** The course follows the order of content-src/deep; labels count from 1 in each level. */
export function inCourseOrder(all: Lektion[]): Lektion[] {
  const ids = Object.keys(deep);
  const at = (l: Lektion) => (ids.includes(l.id) ? ids.indexOf(l.id) : 999);
  const levels = [...new Set(all.map((l) => l.level))];
  return levels.flatMap((lv) => all.filter((l) => l.level === lv).sort((a, b) => at(a) - at(b)).map((l, i) => (lv.startsWith("A1") ? l : { ...l, label: `${lv}, Lektion ${i + 1}` })));
}
