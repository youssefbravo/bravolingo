/* Content registry. To add a Lektion: create lN.ts, import it here, add it to
   `lektionen`, and remove its entry from later.ts. */
import type { Lektion } from "./types";
import l1 from "./l1";
import l2 from "./l2";
import l3 from "./l3";

export const book = "Menschen A1.1";

export const lektionen: Lektion[] = [l1, l2, l3];

export { later, levels } from "./later";
export type * from "./types";

export function getLektion(id: string): Lektion | undefined {
  return lektionen.find((l) => l.id === id);
}
