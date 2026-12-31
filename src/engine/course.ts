/* Where the learner is in the course. */
import { lektionen, LEVELS } from "../content";
import type { Lektion } from "../content/types";
import type { Word, Bank } from "../content/bank";
import type { Progress } from "../state/store";
import { stationsOf, stationId, type StationKind } from "./session";

export interface StationRef {
  lektion: Lektion;
  kind: StationKind;
  id: string;
}

const all: StationRef[] = lektionen.flatMap((l) => stationsOf(l).map((s) => ({ lektion: l, kind: s.kind, id: stationId(l.id, s.kind) })));
export const allStations = () => all;

const startIndex = (p: Progress) => Math.max(0, all.findIndex((s) => s.lektion.id === p.settings.startAt));

/** Next station not done yet, from the starting point on. */
export function currentRef(p: Progress): StationRef | null {
  return all.slice(startIndex(p)).find((s) => !p.done[s.id]) ?? null;
}
export const currentStation = (p: Progress) => currentRef(p)?.id ?? null;

/** Open: done, before the starting point, or the current one. */
export function isOpen(p: Progress, id: string): boolean {
  if (p.settings.unlockAll || p.done[id]) return true;
  const i = all.findIndex((s) => s.id === id);
  return i < startIndex(p) || currentStation(p) === id;
}

/** The unit being studied now (the last one when everything is done). */
export const currentUnit = (p: Progress): Lektion => currentRef(p)?.lektion ?? lektionen[lektionen.length - 1];

/** Units already behind the learner, newest last. */
export const unitsBefore = (l: Lektion): Lektion[] => lektionen.slice(0, lektionen.indexOf(l));

/** How often every station of a unit has been done (0–3). */
export const unitRounds = (p: Progress, l: Lektion) => Math.min(3, ...stationsOf(l).map((s) => p.done[stationId(l.id, s.kind)]?.times ?? 0));
export const unitDone = (p: Progress, l: Lektion) => stationsOf(l).filter((s) => p.done[stationId(l.id, s.kind)]).length;

/** Choices for "where are you?" and the words that come before each. */
export const STARTS: { id: string; title: string; desc: string }[] = [
  { id: "L1", title: "Nothing yet", desc: "We start with hello" },
  { id: "L13", title: "I finished A1.1", desc: "Half of the beginner level. You continue with lesson 13" },
  { id: "A2.1", title: "I finished A1", desc: "You can manage simple everyday talks" },
  { id: "B1.1", title: "I finished A2", desc: "You can talk about your life and your past" },
  { id: "B2.1", title: "I finished B1", desc: "You can explain opinions and plans" }
];

/** Words the learner has already met before this starting point. */
export function wordsBefore(b: Bank, startAt: string): Word[] {
  const l = lektionen.find((x) => x.id === startAt);
  if (!l || startAt === "L1") return [];
  const order = LEVELS.map((x) => x.id);
  const at = order.indexOf(l.level);
  const banks = new Set(LEVELS.slice(0, at).map((x) => x.bank));
  if (l.level !== "A1.2") return b.words.filter((w) => banks.has(w.level));
  // half of A1: the themes of Lektion 1–12
  const half = new Set(["hallo", "beruf", "familie", "wohnen", "dinge", "buero", "freizeit", "zeit", "essen", "reise", "alltag", "feste"]);
  return b.level.a1.filter((w) => half.has(w.theme));
}
