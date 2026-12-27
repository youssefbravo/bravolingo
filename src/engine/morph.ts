/* German word forms: every plural, conjugation and ending the app needs to
   recognise a word inside a sentence. Used by the word-bank build script and,
   in the app, to look up any word the learner taps. */

export type Pos = "n" | "v" | "x";

export interface Morph {
  /** lemma without article; separable verbs without the bar ("aufstehen") */
  de: string;
  pos: Pos;
  /** noun gender: r = der, e = die, s = das, p = plural only */
  g?: "r" | "e" | "s" | "p";
  /** full plural form */
  pl?: string;
  /** separable prefix */
  sep?: string;
  /** irregular verb parts */
  pres?: string;
  past?: string;
  part?: string;
}

const INSEP = /^(be|ge|er|ver|zer|ent|emp|miss|hinter|über|unter|wider|voll)(?=[a-zäöüß]{4,})/;

/** Infinitive without reflexive pronoun, object or separable prefix. */
export function baseVerb(w: Morph): string {
  let v = w.de.replace(/^sich /, "");
  const sp = v.lastIndexOf(" ");
  if (sp >= 0) v = v.slice(sp + 1);
  return w.sep && v.startsWith(w.sep) ? v.slice(w.sep.length) : v;
}

export const stemOf = (inf: string) => (/(el|er)n$/.test(inf) ? inf.slice(0, -1) : inf.replace(/e?n$/, ""));

export function participle(w: Morph): string {
  if (w.part) return w.part;
  const b = baseVerb(w);
  const st = stemOf(b);
  const t = /([td]|(ch|[^lrhmnaeiouäöü])[mn])$/.test(st) ? "et" : "t";
  const ge = /ieren$/.test(b) || INSEP.test(b) ? "" : "ge";
  return `${w.sep ?? ""}${ge}${st}${t}`;
}

/** Finite forms without the separable prefix. */
export function finite(w: Morph): string[] {
  const b = baseVerb(w);
  const st = stemOf(b);
  const e = /([td]|(ch|[^lrhmnaeiouäöü])[mn])$/.test(st) ? "e" : "";
  const sib = /[sßzx]$/.test(st);
  const out = [st + "e", st + e + (sib ? "t" : "st"), st + e + "t", b, st];
  if (/eln$/.test(b)) out.push(st.slice(0, -2) + "le");
  if (w.pres) {
    const p = w.pres;
    const base = p.replace(/e?t$/, "");
    out.push(p, base, /[sßz]$/.test(base) ? base + "t" : base + "st", p + "st");
  }
  if (w.past) {
    const p = w.past;
    if (/e$/.test(p)) out.push(p, p + "n", p + "st", p + "t");
    else out.push(p, p + "en", p + "st", p + "est", p + "t", p + "e");
  } else {
    const p = st + e + "te";
    out.push(p, p + "n", p + "st", p + "t");
  }
  return [...new Set(out)];
}

const COMP: Record<string, string[]> = {
  gut: ["besser", "best"], viel: ["mehr", "meist"], hoch: ["höher", "höchst", "hoh"], nah: ["näher", "nächst"],
  groß: ["größer", "größt"], alt: ["älter", "ältest"], jung: ["jünger", "jüngst"], lang: ["länger", "längst"],
  kurz: ["kürzer", "kürzest"], warm: ["wärmer", "wärmst"], kalt: ["kälter", "kältest"], stark: ["stärker", "stärkst"],
  krank: ["kränker"], arm: ["ärmer", "ärmst"], klug: ["klüger", "klügst"], dumm: ["dümmer", "dümmst"], gern: ["lieber"]
};

/** Single tokens this word can appear as (separable finite forms excluded). */
export function forms(w: Morph): string[] {
  const out = new Set<string>();
  if (w.pos === "n") {
    out.add(w.de);
    if (w.pl) {
      out.add(w.pl);
      if (!/[ns]$/.test(w.pl)) out.add(w.pl + "n");
    }
    if (w.g === "r" || w.g === "s") {
      if (!/[sßzx]$/.test(w.de)) out.add(w.de + "s");
      if (!/(e|en|er|el|chen|lein)$/.test(w.de)) out.add(w.de + "es");
    }
  } else if (w.pos === "v") {
    const p = participle(w);
    const b = baseVerb(w);
    out.add((w.sep ?? "") + b);
    out.add(p);
    if (w.sep) {
      out.add(`${w.sep}zu${b}`);
      for (const f of finite(w)) out.add(w.sep + f);
    } else for (const f of finite(w)) out.add(f);
  } else if (!w.de.includes(" ")) {
    out.add(w.de);
    if (w.de.length > 2) {
      const stems = [w.de, ...(COMP[w.de] ?? [])];
      if (/e$/.test(w.de)) stems.push(w.de.slice(0, -1));
      if (/[^aeiou](el|er)$/.test(w.de)) stems.push(w.de.slice(0, -2) + w.de.slice(-1));
      if (!COMP[w.de]) stems.push(w.de + "er", w.de + (/[tdsßz]$/.test(w.de) ? "est" : "st"));
      for (const s of stems) for (const x of ["", "e", "en", "er", "es", "em"]) if (s !== w.de.slice(0, -1) || x) out.add(s + x);
    }
  }
  return [...out];
}

/** Extra forms no rule produces. */
export const EXTRA: Record<string, string> = {
  bin: "sein", bist: "sein", sind: "sein", seid: "sein", wäre: "sein", wären: "sein", wärst: "sein", sei: "sein", waren: "sein",
  hätte: "haben", hätten: "haben", hättest: "haben", hast: "haben", habt: "haben", habe: "haben",
  würde: "werden", würden: "werden", würdest: "werden", worden: "werden", wirst: "werden",
  könnte: "können", könnten: "können", könntest: "können", kannst: "können", möchte: "möchten", möchtest: "möchten",
  müsste: "müssen", müssten: "müssen", musst: "müssen", dürfte: "dürfen", darfst: "dürfen", willst: "wollen", magst: "mögen", sollst: "sollen",
  weißt: "wissen", tun: "tun", tut: "tun", tue: "tun", tust: "tun", tat: "tun", getan: "tun",
  mich: "ich", mir: "ich", dich: "du", dir: "du", ihn: "er", ihm: "er", uns: "wir", euch: "ihr", ihnen: "sie",
  den: "der", dem: "der", des: "der", die: "der", das: "der", im: "in", ins: "in", am: "an", ans: "an", zum: "zu", zur: "zu", vom: "von", beim: "bei",
  all: "alle", alles: "alles", allem: "alle", allen: "alle", aller: "alle", jede: "jeder", jedes: "jeder", jeden: "jeder", jedem: "jeder",
  welche: "welcher", welches: "welcher", welchen: "welcher", welchem: "welcher", wem: "wer", wen: "wer", wessen: "wer", denen: "der", deren: "der", dessen: "der",
  eure: "euer", euren: "euer", eurem: "euer", eurer: "euer", wüsste: "wissen", käme: "kommen", täte: "tun", teure: "teuer", teuren: "teuer", teurer: "teuer",
  aufs: "auf", ums: "um", fürs: "für", durchs: "durch", schwimmt: "schwimmen", einen: "ein", einem: "ein", einer: "ein", eines: "ein", eine: "ein"
};
