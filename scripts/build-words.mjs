/* Builds the word bank: content-src/words/*.txt + open data → src/content/bank/*.json
   Usage: npm run words -- <folder with deu.txt and de_50k.txt>
   deu.txt      manythings.org/anki/deu-eng.zip (Tatoeba, CC BY 2.0)
   de_50k.txt   github.com/hermitdave/FrequencyWords (CC BY-SA 4.0) */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { baseVerb, EXTRA, finite, forms } from "../src/engine/morph.ts";

const dir = process.argv[2];
const REPORT = process.argv.includes("--report");
if (!dir) throw new Error("Give the folder with deu.txt and de_50k.txt");

const PHRASES = ["zu Hause", "Viele Grüße", "am liebsten", "von ... bis", "Guten Appetit", "wie viele", "wie viel", "ein bisschen", "gute Besserung", "stimmt so",
  "zum Beispiel", "hin und zurück", "einmal pro Woche", "in Zukunft", "ab und zu", "gar nicht", "zum Glück", "gut gelaunt", "schlecht gelaunt",
  "soziale Medien", "im Gegensatz zu", "im Vergleich zu", "im Grunde", "im Allgemeinen", "vor allem", "je ... desto", "nach wie vor", "nicht nur", "auf jeden Fall",
  "auf keinen Fall", "von wegen", "zur Zeit", "in der Regel", "unter anderem", "so dass", "mit Absicht", "Berliner Mauer", "Europäische Union", "Angebot und Nachfrage", "Erste Hilfe", "künstliche Intelligenz", "biologisch abbaubar", "geschweige denn"];
const DROP = new Set(["Student sein", "Künstler sein", "Euro einführen", "Ausstellung besuchen", "Regel erklären", "dafür sein", "Entschuldigen",
  "notwendig sein", "Alltagsleben", "Versicherungen", "Soziales Netzwerk", "schnellste", "Rathausplatz", "Tischgebet",   "malen lassen", "erledigen lassen", "liefern lassen", "abbiegen", "auswandern", "voraussetzen", "Karten", "Lieblingsfilm", "Künstlername", "Programm schließen", "Klößchen", "nackt", "sinnlich", "Farbeimer", "Haushaltsbuch", "Soziales"]);
DROP.delete("abbiegen");

function plural(de, code) {
  if (!code || code === "0") return undefined;
  if (code.startsWith("=")) return code.slice(1);
  if (code === "-") return de;
  if (code.startsWith('"')) {
    const i = Math.max(de.lastIndexOf("a"), de.lastIndexOf("o"), de.lastIndexOf("u"), de.lastIndexOf("A"), de.lastIndexOf("O"), de.lastIndexOf("U"));
    let j = i;
    if (i > 0 && de[i] === "u" && /[aA]/.test(de[i - 1])) j = i - 1;
    // a trailing -er/-el/-en keeps the vowel before it
    const m = { a: "ä", o: "ö", u: "ü", A: "Ä", O: "Ö", U: "Ü" };
    let k = j;
    if (/[^aou]*[aou][^aou]*$/.test(de)) k = j;
    if (/(aa|oo)$/.test(de.slice(0, j + 1))) return (de.slice(0, j - 1) + m[de[j]] + de.slice(j + 1) + code.slice(1));
    return de.slice(0, k) + m[de[k]] + de.slice(k + 1) + code.slice(1);
  }
  return de + code.replace("-", "");
}

function parse(line, theme, level) {
  line = line.trim();
  for (const p of PHRASES) if (line.startsWith(p + " ")) return { de: p, pos: "x", en: line.slice(p.length + 1), theme, level };
  let m = /^(\S+) (r|e|s) (=\S+|"\S*|-\S*|0) (.+)$/.exec(line);
  if (m) return { de: m[1], pos: "n", g: m[2], pl: plural(m[1], m[3]), en: m[4], theme, level };
  m = /^(\S+) p (.+)$/.exec(line);
  if (m) return { de: m[1], pos: "n", g: "p", en: m[2], theme, level };
  m = /^((?:\S+ )*?)(\S+\/\S+)(?: (.+))$/.exec(line);
  const verb = (pre, spec, en) => {
    const sein = spec.endsWith("+");
    const parts = spec.replace(/\+$/, "").split("/");
    const [sep, stem] = parts[0].includes("|") ? parts[0].split("|") : [undefined, parts[0]];
    const w = { de: pre + (sep ?? "") + stem, pos: "v", en: en.trim(), theme, level };
    if (sep) w.sep = sep;
    if (parts.length === 4) w.pres = parts[1];
    if (parts.length >= 3) { w.past = parts[parts.length - 2]; w.part = parts[parts.length - 1]; }
    if (sein) w.sein = 1;
    return w;
  };
  if (m && /n(\+)?$|n\//.test(m[2])) return verb(m[1], m[2], m[3]);
  m = /^((?:\S+ )*?)(\S*n\+?) (to .+)$/.exec(line);
  if (m && !/^(an|in|von|nach|hin|dann|wen)$/.test(m[2])) return verb(m[1], m[2], m[3]);
  const sp = line.indexOf(" ");
  if (sp < 0) throw new Error("No translation: " + line);
  return { de: line.slice(0, sp), pos: "x", en: line.slice(sp + 1), theme, level };
}

/* ---------- read ---------- */
const words = [], themes = [], byKey = new Map();
let raw = 0;
for (const level of ["a1", "a2", "b1", "b2"]) {
  let text;
  try { text = readFileSync(`content-src/words/${level}.txt`, "utf8"); } catch { continue; }
  let theme;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (line.startsWith("#")) {
      const [id, title] = line.slice(1).split("|").map((s) => s.trim());
      theme = id;
      themes.push({ id, title, level });
      continue;
    }
    for (const item of line.split(";")) {
      if (!item.trim()) continue;
      raw++;
      const w = parse(item, theme, level);
      if (DROP.has(w.de)) continue;
      const lemma = w.de.replace(/^sich /, "");
      const key = lemma + (w.pos === "n" ? "|" + w.g : "|" + (w.pos === "v" ? "v" : "x"));
      const old = byKey.get(key);
      if (old) {
        const have = old.en.toLowerCase();
        const fresh = w.en.split(/, (?![^(]*\))/).filter((g) => !have.includes(g.toLowerCase().replace(/^to /, "").replace(/ \(.*/, "")));
        if (fresh.length && old.en.length < 45) old.en += "; " + fresh.join(", ");
        continue;
      }
      byKey.set(key, w);
      w.id = words.some((x) => x.id === w.de) ? `${w.de}_${w.g ?? w.pos}` : w.de;
      words.push(w);
    }
  }
}

/* ---------- frequency ---------- */
const freq = new Map();
readFileSync(`${dir}/de_50k.txt`, "utf8").split(/\r?\n/).forEach((l, i) => { const w = l.split(" ")[0]; if (w) freq.set(w, i + 1); });
const formIdx = new Map(); // form → word indexes
const lc = (s) => s.toLowerCase();
words.forEach((w, i) => {
  w.f = forms(w);
  for (const f of w.f) { const a = formIdx.get(f) ?? []; a.push(i); formIdx.set(f, a); }
  w.rank = Math.min(...w.f.map((f) => freq.get(lc(f)) ?? 60000));
});

/* ---------- examples ---------- */
const WRONG = /ich woll keinen|^Diese Erzähler ist/; // mistakes in the source sentences
const BAD = /\b(sex|sexy|sexuell|nackt|fick|scheiß|hure|vergewaltig|selbstmord|umbringen|umgebracht|ermord|erschoss|hitler|nazi|arsch|penis|vagina|porno|schlampe|neger|zigeuner|boston|sch?wul)/i;
const lvl = { a1: 0, a2: 1, b1: 2, b2: 3 };
const knownAt = new Map();
for (const w of words) for (const f of w.f) { const k = lc(f); knownAt.set(k, Math.min(knownAt.get(k) ?? 9, lvl[w.level])); }
for (const k of Object.keys(EXTRA)) knownAt.set(k, 0);
for (const k of ["der", "die", "das", "ein", "eine", "tom", "maria", "sich", "ihre", "ihren", "seine", "meine", "deine", "unser", "unsere", "nicht"]) knownAt.set(k, 0);

const OLD = /(\bda[ß]|\bm[uü]ß|w[uü]ßt|\bi[ß]t?\b|\be[ß]t|l[äa][ß]t|\bFlu[ß]|\bSchlu[ß]|\bKu[ß]|k[üu][ß]t|pa[ß]t|bewu[ß]t|vermi[ß]t|gewi[ß]|letztemal|erstenmal|jedesmal|bi[ß]chen|soviel|zuviel|wieviel|allzu\w|Fitne[ß]|\bwi[ß]t|Parkstraße)/;
const seenDe = new Set();
const sents = [];
for (const l of readFileSync(`${dir}/deu.txt`, "utf8").split(/\r?\n/)) {
  const [en, de] = l.split("\t");
  if (!de || seenDe.has(de) || de.length > 95 || en.length > 105 || BAD.test(de) || OLD.test(de) || WRONG.test(de) || /\b(fuck|shit|sex|rape|kill yourself|suicide)/i.test(en)) continue;
  if (/["„“»«]/.test(de) || (de.match(/[.!?]/g) ?? []).length > 1) continue;
  seenDe.add(de);
  const tok = de.replace(/[.,!?;:…()]/g, " ").split(/\s+/).filter(Boolean);
  if (tok.length < 3 || tok.length > 14) continue;
  let hard = 0, top = 0;
  for (const t of tok) { const k = knownAt.get(lc(t)); if (k === undefined) hard++; else top = Math.max(top, k); }
  sents.push({ de, en, tok, hard, top, clause: de.split(/[,;:]/), used: 0 });
}
const tokIdx = new Map();
sents.forEach((s, i) => { s.tok.forEach((t, j) => { for (const k of j === 0 ? new Set([t, lc(t)]) : [t]) { const a = tokIdx.get(k) ?? []; if (a[a.length - 1] !== i) a.push(i); tokIdx.set(k, a); } }); });

function candidates(w) {
  const out = new Set();
  if (w.pos === "x" && w.de.includes(" ")) {
    const p = w.de.split(" ");
    if (w.de.includes("...")) return out;
    const re = new RegExp(`(^|\\s)${w.de}(\\s|[.,!?]|$)`, "i");
    for (const i of tokIdx.get(p[p.length - 1]) ?? []) if (re.test(sents[i].de)) out.add(i);
    return out;
  }
  const refl = w.de.startsWith("sich ");
  const obj = w.pos === "v" && !refl && w.de.includes(" ") ? w.de.split(" ")[0] : null;
  const okR = (i) => (!refl || /\b(sich|mich|dich|uns|euch|mir|dir)\b/.test(sents[i].de)) && (!obj || sents[i].tok.includes(obj));
  for (const f of w.f) for (const i of tokIdx.get(f) ?? []) {
    // sentence-initial capital: a noun form must not be a disguised small word
    if (w.pos === "n" && sents[i].tok[0] === f && !sents[i].tok.slice(1).includes(f) && (formIdx.has(lc(f)))) continue;
    if (w.pos !== "n" && sents[i].tok[0] !== f && sents[i].tok[0].toLowerCase() === f && !sents[i].tok.slice(1).includes(f) && formIdx.has(sents[i].tok[0])) continue;
    if (okR(i)) out.add(i);
  }
  if (w.sep) {
    const ends = tokIdx.get(w.sep) ?? [];
    const fin = new Set(finite(w));
    for (const i of ends) if (sents[i].clause.some((c) => { const t = c.replace(/[.!?]/g, "").trim().split(/\s+/); return t[t.length - 1] === w.sep && t.some((x, j) => fin.has(j === 0 ? lc(x) : x)); }) && okR(i)) out.add(i);
  }
  return out;
}
const stop = new Set(["to", "the", "a", "an", "be", "of", "for", "with", "in", "on", "at", "and", "or", "something", "someone"]);
function score(w, s) {
  const L = lvl[w.level];
  const ideal = [5, 6, 8, 9][L];
  let sc = -Math.abs(s.tok.length - ideal) * 0.8 - s.hard * 2.5 - Math.max(0, s.top - L) * 3 - s.used * 4;
  if (/\bTom\b|\bMaria\b/.test(s.de)) sc -= 1.2;
  const g = w.en.toLowerCase().replace(/\(.*?\)/g, "").split(/[^a-z']+/).filter((x) => x.length > 1 && !stop.has(x));
  const en = s.en.toLowerCase();
  if (g.some((x) => en.includes(x.length > 5 ? x.slice(0, -2) : x))) sc += 6;
  return sc;
}
// rare words choose first, so good sentences are not used up by common words
const order = words.map((w) => ({ w, c: [...candidates(w)] })).sort((a, b) => a.c.length - b.c.length);
let noEx = 0;
const own = new Map();
try {
  for (const l of readFileSync("content-src/words/examples.txt", "utf8").split(/\r?\n/)) {
    const [k, de, en] = l.split("|").map((x) => x?.trim());
    if (en) own.set(k, [de, en]);
  }
} catch { /* optional file */ }
for (const { w, c } of order) {
  w.ex = c.map((i) => [score(w, sents[i]), i]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, i]) => { sents[i].used++; return [sents[i].de, sents[i].en]; });
  if (own.has(w.id)) w.ex = [own.get(w.id), ...w.ex].slice(0, 2);
  if (!w.ex.length) noEx++;
}
// a B2 word that never occurs in 300,000 sentences is too rare to spend time on
const dropped = words.filter((w) => w.level === "b2" && !w.ex.length);
for (const w of dropped) words.splice(words.indexOf(w), 1);

/* ---------- write ---------- */
console.log(`dropped rare b2: ${dropped.length}`);
console.log(`raw ${raw} → ${words.length} words, ${noEx} without example, themes ${themes.length}`);
console.log(["a1", "a2", "b1", "b2"].map((l) => `${l}: ${words.filter((w) => w.level === l).length}`).join("  "));
if (REPORT) {
  const all = new Set([...formIdx.keys()].map(lc).concat(Object.keys(EXTRA)));
  const cnt = new Map();
  for (const s of sents) for (const t of s.tok.slice(1)) if (!all.has(lc(t))) cnt.set(t, (cnt.get(t) ?? 0) + 1);
  const n = Number(process.argv[process.argv.indexOf("--report") + 1]) || 600;
  console.log([...cnt].filter(([t]) => /^[A-Za-zäöüÄÖÜß]{3,}$/.test(t)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([t]) => t).join(" "));
} else {
  mkdirSync("src/content/bank", { recursive: true });
  for (const level of ["a1", "a2", "b1", "b2"]) {
    const rows = words.filter((w) => w.level === level).map(({ f, rank, level: _l, ...w }) => ({ ...w, r: rank }));
    const byTheme = themes.filter((t) => t.level === level).flatMap((t) => rows.filter((r) => r.theme === t.id));
    writeFileSync(`src/content/bank/${level}.json`, "[\n" + byTheme.map((r) => JSON.stringify(r)).join(",\n") + "\n]\n");
  }
  writeFileSync("src/content/bank/themes.json", "[\n" + themes.map((t) => JSON.stringify({ ...t, n: words.filter((w) => w.theme === t.id).length })).join(",\n") + "\n]\n");
  const missing = words.filter((w) => !w.ex.length).map((w) => w.de);
  writeFileSync(`${dir}/missing.txt`, missing.join("; "));
}
