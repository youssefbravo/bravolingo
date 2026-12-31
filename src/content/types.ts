/* Content types. Content is data: units are written in content-src/units and
   compiled to units.json. The engine never changes. */

/** [german, english] */
export type Pair = [de: string, en: string];

export interface Sentence {
  de: string;
  en: string;
  /** other accepted English translations */
  alt: string[];
}

export interface Gap {
  /** sentence with ___ */
  text: string;
  /** [correct, wrong, wrong] */
  options: [string, string, string];
  why: string;
  en: string;
}

export interface EchtCard {
  /** textbook phrase */
  book: string;
  /** what people actually say */
  real: string[];
  note: string;
  /** [region, phrase] */
  regions?: [string, string][];
}

export interface EchtPick {
  situation: string;
  /** [best, worse, worse] */
  options: [string, string, string];
  note: string;
}

/** A conversation to hear or a text to read, with questions about it. */
export interface Story {
  title: string;
  /** who, where: one English sentence */
  intro: string;
  lines: { who?: string; de: string; en: string }[];
  questions: { q: string; options: string[]; why: string }[];
}

/** Bravo asks, the learner answers about themself. */
export interface Ask {
  q: string;
  en: string;
  /** an answer holding any of these is on topic */
  need: string[];
  model: string;
  modelEn: string;
}

/** The talk at the end of a lesson: everything together, no help. */
export interface Talk {
  task: string;
  points: string[];
  model: string;
  modelEn: string;
}

export interface Roleplay {
  who: string;
  scene: string;
  goal: string;
}

export interface GrammarPart {
  h: string;
  p?: string;
  table?: string[][];
  /** table has no header row */
  noHeader?: boolean;
  /** word-order rows, one slot per cell */
  order?: string[][];
  note?: string;
}

export interface GrammarCard {
  title: string;
  parts: GrammarPart[];
}

export type Level = "A1.1" | "A1.2" | "A2" | "B1" | "B2";

export interface Lektion {
  id: string;
  level: Level;
  /** "Lektion 13" in A1 (same numbers as the book), "A2.4" later */
  label: string;
  /** U-Bahn line label, e.g. "U1" */
  line: string;
  color: string;
  title: string;
  topic: string;
  vocab: Pair[];
  /** unit teaches numbers up to this one (adds listen-to-number exercises) */
  numbers?: number;
  dialog?: Story;
  read?: Story;
  asks?: Ask[];
  talk?: Talk;
  sentences: Sentence[];
  gaps: Gap[];
  /** indexes into sentences used for word-order drills */
  order: number[];
  echt: EchtCard[];
  picks: EchtPick[];
  roleplay: Roleplay;
  grammar: GrammarCard;
}
