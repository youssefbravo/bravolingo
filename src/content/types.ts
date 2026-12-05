/* Content types. Content is data: adding a Lektion means adding one file in
   src/content/ and one line in index.ts. The engine never changes. */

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

export interface Lektion {
  id: string;
  /** U-Bahn line label, e.g. "U1" */
  line: string;
  color: string;
  title: string;
  topic: string;
  vocab: Pair[];
  /** unit teaches numbers 0–20 (adds listen-to-number exercises) */
  numbers?: boolean;
  sentences: Sentence[];
  gaps: Gap[];
  /** indexes into sentences used for word-order drills */
  order: number[];
  echt: EchtCard[];
  picks: EchtPick[];
  roleplay: Roleplay;
  grammar: GrammarCard;
}

/** A Lektion that is not written yet: shown locked on the map. */
export interface FutureLektion {
  id: string;
  line: string;
  title: string;
  grammar: string;
}
