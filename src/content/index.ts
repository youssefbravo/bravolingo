/* Content registry. Lektionen 1–3 are hand-written files; everything after is
   compiled from content-src/units/*.txt by `npm run units`. */
import type { BankLevel } from "./bank";
import type { Lektion, Level } from "./types";
import l1 from "./l1";
import l2 from "./l2";
import l3 from "./l3";
import units from "./units.json";
import { deepen, inCourseOrder, newUnits } from "./deep";

const first = [l1, l2, l3].map((l, i) => ({ ...l, level: "A1.1" as const, label: `Lektion ${i + 1}` }));

export const lektionen: Lektion[] = inCourseOrder([...first, ...(units as unknown as Lektion[]), ...newUnits]).map(deepen);

export const LEVELS: { id: Level; name: string; bank: BankLevel }[] = [
  { id: "A1.1", name: "First steps", bank: "a1" },
  { id: "A1.2", name: "Everyday life", bank: "a1" },
  { id: "A2", name: "Getting around", bank: "a2" },
  { id: "B1", name: "Independent", bank: "b1" },
  { id: "B2", name: "Fluent", bank: "b2" }
];

export type * from "./types";

export function getLektion(id: string): Lektion | undefined {
  return lektionen.find((l) => l.id === id);
}
export const unitsOf = (level: Level) => lektionen.filter((l) => l.level === level);
