/* Every exercise the engine can build. All are plain JSON so they can be
   stored in the mistakes list and rebuilt later. */
import type { EchtCard, Story } from "../content/types";

export type Lang = "de" | "en";

interface Base {
  /** stable key: same exercise from the same content → same key */
  key: string;
  lektion: string;
  /** word-bank id: the answer counts for this word's memory */
  word?: string;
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
  /** meaning, shown with the result */
  en?: string;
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
  hint?: string;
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

/** Hear a conversation or read a text. Not scored. */
export interface StoryEx extends Base {
  kind: "story";
  story: Story;
  /** a conversation is heard first, a text is read first */
  listen: boolean;
}

/** A question about the story. */
export interface QuestionEx extends Base {
  kind: "question";
  q: string;
  options: string[];
  answer: string;
  why: string;
}

/** Bravo asks; the learner answers about themself. */
export interface AnswerEx extends Base {
  kind: "answer";
  q: string;
  en: string;
  need: string[];
  model: string;
  modelEn: string;
}

/** Talk or write about the whole topic. Not scored. */
export interface TalkEx extends Base {
  kind: "talk";
  task: string;
  points: string[];
  model: string;
  modelEn: string;
}

/** First meeting with a word. Not scored. The view looks it up in the bank. */
export interface WordCardEx extends Base {
  kind: "wordCard";
  word: string;
}

/** der, die or das? */
export interface ArticleEx extends Base {
  kind: "article";
  noun: string;
  en: string;
  answer: "der" | "die" | "das";
  why: string;
}

/** Hear German, write it down. */
export interface DictationEx extends Base {
  kind: "dictation";
  answer: string;
  en: string;
}

/** Type the missing word. */
export interface ClozeEx extends Base {
  kind: "cloze";
  text: string;
  answer: string;
  en: string;
  hint: string;
  /** first letter(s), shown in the box */
  first: string;
  full: string;
}

export type Exercise =
  | WordCardEx
  | ArticleEx
  | DictationEx
  | ClozeEx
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
  | EchtPickEx
  | StoryEx
  | QuestionEx
  | AnswerEx
  | TalkEx;

export type Kind = Exercise["kind"];

export const ALL_KINDS: Kind[] = [
  "match", "choice", "listenPick", "listenNumber", "tiles", "type",
  "gap", "order", "speak", "echtCard", "echtPick",
  "wordCard", "article", "dictation", "cloze",
  "story", "question", "answer", "talk"
];

/** Exercises that are just shown, never wrong. */
export const UNSCORED: Kind[] = ["echtCard", "wordCard", "story", "talk"];
