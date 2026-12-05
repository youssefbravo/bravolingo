/* Lektionen not written yet: shown as locked stations. */
import type { FutureLektion } from "./types";

export const later: FutureLektion[] = [
  {
    "id": "L4",
    "line": "U4",
    "title": "Wohnung & Möbel",
    "grammar": "der / das / die · er / es / sie"
  },
  {
    "id": "L5",
    "line": "U5",
    "title": "Dinge",
    "grammar": "ein / eine · kein / keine"
  },
  {
    "id": "L6",
    "line": "U6",
    "title": "Büro & Plural",
    "grammar": "plural · accusative after haben, brauchen"
  },
  {
    "id": "L7",
    "line": "U7",
    "title": "Freizeit",
    "grammar": "können · verb bracket"
  },
  {
    "id": "L8",
    "line": "U8",
    "title": "Zeit & Termine",
    "grammar": "am, um · verb in position 2"
  },
  {
    "id": "L9",
    "line": "U9",
    "title": "Essen & Trinken",
    "grammar": "möchte · compound nouns"
  },
  {
    "id": "L10",
    "line": "S1",
    "title": "Alltag",
    "grammar": "separable verbs"
  },
  {
    "id": "L11",
    "line": "S2",
    "title": "Was hast du gemacht?",
    "grammar": "perfect tense with haben"
  },
  {
    "id": "L12",
    "line": "S3",
    "title": "Feste & Reisen",
    "grammar": "perfect tense with sein · im + month"
  }
];

/** After Lektion 12 the line continues through the levels. */
export const levels = ["A1.2", "A2", "B1", "B2"];
