/* Every exercise the engine can build. All are plain JSON so they can be
   stored in the mistakes list and rebuilt later. */
import type { EchtCard } from "../content/types";

export type Lang = "de" | "en";

interface Base {
  /** stable key: same exercise from the same content → same key */
  key: string;
  lektion: string;
}

/** Tap German ↔ English pairs. */
export interface MatchEx extends Base {
  kind: "match";
  pairs: [de: string, en: string][];
}

/** Word → meaning, either direction. */
export interface ChoiceEx extends Base {
  kind: "choice";
  dir: "de-en" | "en-de";
  prompt: string;
  options: string[];
  answer: string;
}

/** Hear a German word, pick it. */
export interface ListenPickEx extends Base {
  kind: "listenPick";
  audio: string;
  options: string[];
  answer: string;
}

/** Hear a number, type the digits. */
export interface ListenNumberEx extends Base {
  kind: "listenNumber";
  n: number;
  word: string;
}

/** Build a sentence from tiles (with distractors). */
export interface TilesEx extends Base {
  kind: "tiles";
  /** language of the answer */
  to: Lang;
  /** shown text; empty when listen === true */
  prompt: string;
  /** listen → build what you hear */
  listen?: boolean;
  /** German audio for the prompt */
  audio?: string;
  tiles: string[];
  answer: string;
  accepted: string[];
}

/** Type the German sentence. */
export interface TypeEx extends Base {
  kind: "type";
  prompt: string;
  answer: string;
  accepted: string[];
}

/** Grammar gap-fill. */
export interface GapEx extends Base {
  kind: "gap";
  text: string;
  options: string[];
  answer: string;
  why: string;
  en: string;
}

/** Put the words in order (no distractors). */
export interface OrderEx extends Base {
  kind: "order";
  en: string;
  tiles: string[];
  answer: string;
  hint: string;
}

/** Say the sentence. */
export interface SpeakEx extends Base {
  kind: "speak";
  de: string;
  en: string;
}

/** Textbook vs real German. Not scored. */
export interface EchtCardEx extends Base {
  kind: "echtCard";
  card: EchtCard;
}

/** Which phrase fits the situation? */
export interface EchtPickEx extends Base {
  kind: "echtPick";
  situation: string;
  options: string[];
  answer: string;
  note: string;
}

export type Exercise =
  | MatchEx
  | ChoiceEx
  | ListenPickEx
  | ListenNumberEx
  | TilesEx
  | TypeEx
  | GapEx
  | OrderEx
  | SpeakEx
  | EchtCardEx
  | EchtPickEx;

export type Kind = Exercise["kind"];

export const ALL_KINDS: Kind[] = [
  "match", "choice", "listenPick", "listenNumber", "tiles", "type",
  "gap", "order", "speak", "echtCard", "echtPick"
];

/** Exercises that are just shown, never wrong. */
export const UNSCORED: Kind[] = ["echtCard"];
