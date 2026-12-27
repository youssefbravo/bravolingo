/* der / die / das: endings that give the gender away, and a picture to
   remember the rest. */
import type { Word } from "../content/bank";
import { baseVerb, participle, type Morph } from "./morph";

export type Article = "der" | "die" | "das";
export const ARTICLE: Record<NonNullable<Morph["g"]>, Article> = { r: "der", e: "die", s: "das", p: "die" };

export const article = (w: Morph): Article | null => (w.pos === "n" && w.g ? ARTICLE[w.g] : null);

/** The way a word is shown and learned: nouns always with their article. */
export const label = (w: Morph): string => (w.pos === "n" && w.g ? `${ARTICLE[w.g]} ${w.de}` : w.de);

const RULES: { end: RegExp; name: string; art: Article; how: string }[] = [
  { end: /(ung|heit|keit|schaft|tion|sion|tät)$/, name: "", art: "die", how: "always" },
  { end: /(ismus|ling)$/, name: "", art: "der", how: "always" },
  { end: /(chen|lein)$/, name: "", art: "das", how: "always" },
  { end: /(enz|anz|ik|ie|ei)$/, name: "", art: "die", how: "almost always" },
  { end: /(ment|tum|[^a]um)$/, name: "", art: "das", how: "almost always" },
  { end: /(or|ig|ich|eur|ant|ent|ist)$/, name: "", art: "der", how: "usually" },
  { end: /(e)$/, name: "", art: "die", how: "usually" },
  { end: /(er)$/, name: "", art: "der", how: "usually" }
];

export const PICTURE: Record<Article, string> = {
  der: "frozen in blue ice",
  die: "painted bright pink",
  das: "overgrown with green jungle"
};

/** One line that helps to remember this noun's gender. */
export function genderTip(w: Morph): string | null {
  if (w.pos !== "n" || !w.g) return null;
  if (w.g === "p") return "Only used in the plural, so it is always die.";
  const art = ARTICLE[w.g];
  if (/^\p{Lu}\p{Ll}+en$/u.test(w.de) && art === "das" && !w.pl && w.de !== "Wochen") return "A verb used as a noun is always das: das Essen, das Lesen.";
  if (w.de.length > 4) {
    for (const r of RULES) {
      const m = r.end.exec(w.de);
      if (!m) continue;
      if (r.art === art) return `Nouns in -${m[1].replace(/^[^a]um$/, "um")} are ${r.how} ${art}.`;
      return `Exception! Nouns in -${m[1].replace(/^[^a]um$/, "um")} are ${r.how} ${r.art}, but it is ${art} ${w.de}. Picture it ${PICTURE[art]}.`;
    }
  }
  return `No rule here, so use a picture: imagine it ${PICTURE[art]} (${art}).`;
}

/** "fährt ab · fuhr ab · ist abgefahren" */
export function verbForms(w: Word): string | null {
  if (w.pos !== "v") return null;
  const stem = baseVerb(w);
  if (!/n$/.test(stem) || (w.de.includes(" ") && !w.de.startsWith("sich "))) return null;
  const refl = w.de.startsWith("sich ") ? " sich" : "";
  const sep = w.sep ? ` ${w.sep}` : "";
  const root = /(el|er)n$/.test(stem) ? stem.slice(0, -1) : stem.replace(/e?n$/, "");
  const e = /([td]|(ch|[^lrhmnaeiouäöü])[mn])$/.test(root) ? "e" : "";
  const pres = w.pres ?? `${root}${e}t`;
  const past = w.past ?? `${root}${e}te`;
  return `er ${pres}${refl}${sep} · er ${past}${refl}${sep} · er ${w.sein ? "ist" : "hat"}${refl} ${participle(w)}`;
}
