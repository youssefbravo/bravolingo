/* Course units: content-src/units/*.txt → src/content/units.json
   Run: npm run units
   Format per unit:
     == id | title | word-bank theme | topic
     card: title      h: section   t: table | row   p: text   o: word | order | row   n: note
     g: gap ___ | right / wrong / wrong | English | reason
     s: German | English | more accepted English ...
     e: textbook | real ; real | note | region: phrase ; ...
     k: situation | best / worse / worse | note
     r: who | scene | goal                                                        */
import { readFileSync, writeFileSync } from "node:fs";

const SRC = "content-src/units";
const BANK = "src/content/bank";
const COLORS = ["#55a630", "#d1495b", "#00798c", "#c77d00", "#7b4fa3", "#2f6fdb", "#8a5a2b", "#c2387e", "#2a7f62", "#b5442e", "#4059ad", "#6b7f1e"];
const ART = { r: "der", e: "die", s: "das", p: "die" };

const errors = [];
const bank = Object.fromEntries(["a1", "a2", "b1", "b2"].map((l) => [l, JSON.parse(readFileSync(`${BANK}/${l}.json`, "utf8"))]));
const used = {};
const cells = (s) => s.split("|").map((c) => c.trim());
const three = (s, where) => {
  const o = s.split(" / ").map((x) => x.trim());
  if (o.length !== 3 || new Set(o).size !== 3 || o.some((x) => !x)) errors.push(`${where}: needs 3 different options: ${s}`);
  return o;
};
const count = (s) => s.replace(/[.,!?;:"„“”…()]/g, " ").replace(/\s[–—-]\s/g, " ").split(/\s+/).filter(Boolean).length;

function vocab(level, theme, id) {
  const skip = used[theme] ?? 0;
  const seen = new Set();
  const all = bank[level].filter((w) => w.theme === theme).sort((a, b) => a.r - b.r).filter((w) => {
    const k = w.en.toLowerCase();
    return seen.has(k) || w.en.length > 34 ? false : (seen.add(k), true);
  });
  const list = all.slice(skip, skip + 18);
  used[theme] = skip + 18;
  if (list.length < 14) errors.push(`${id}: theme "${theme}" gives only ${list.length} words`);
  return list.map((w) => [w.pos === "n" ? `${ART[w.g]} ${w.de}` : w.de, w.en]);
}

const units = [];
for (const level of ["a1", "a2", "b1", "b2"]) {
  let u, part;
  readFileSync(`${SRC}/${level}.txt`, "utf8").split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const at = `${level}.txt:${i + 1}`;
    if (line.startsWith("== ")) {
      const [id, title, theme, topic] = cells(line.slice(3));
      const n = level === "a1" ? Number(id.slice(1)) : 0;
      u = {
        id, level: level === "a1" ? (n <= 12 ? "A1.1" : "A1.2") : level.toUpperCase(),
        line: level === "a1" ? `U${n}` : id, label: level === "a1" ? `Lektion ${n}` : id,
        color: COLORS[(units.length + 3) % COLORS.length], title, topic, vocab: vocab(level, theme, id),
        sentences: [], gaps: [], order: [], echt: [], picks: [], roleplay: null, grammar: { title: "", parts: [] }
      };
      units.push(u);
      part = null;
      return;
    }
    const m = /^(card|h|t|p|n|o|g|s|e|k|r):\s*(.*)$/.exec(line);
    if (!m) return errors.push(`${at}: can't read "${line}"`);
    const [, tag, text] = m;
    if ("tpno".includes(tag) && !part) return errors.push(`${at}: "${tag}:" before any "h:"`);
    if (tag === "card") u.grammar.title = text;
    else if (tag === "h") u.grammar.parts.push((part = { h: text }));
    else if (tag === "t") (part.table ??= []).push(cells(text));
    else if (tag === "o") (part.order ??= []).push(cells(text));
    else if (tag === "p") part.p = part.p ? `${part.p}\n${text}` : text;
    else if (tag === "n") part.note = part.note ? `${part.note}\n${text}` : text;
    else if (tag === "g") {
      const [t, o, en, why] = cells(text);
      if (!why || t.split("___").length !== 2) return errors.push(`${at}: bad gap`);
      u.gaps.push({ text: t, options: three(o, at), why, en });
    } else if (tag === "s") {
      const [de, en, ...alt] = cells(text);
      if (!en) return errors.push(`${at}: sentence without English`);
      u.sentences.push({ de, en, alt });
    } else if (tag === "e") {
      const [book, real, note, regions] = cells(text);
      if (!note) return errors.push(`${at}: bad echt card`);
      const card = { book, real: real.split(" ; ").map((x) => x.trim()), note };
      if (regions) card.regions = regions.split(" ; ").map((x) => x.split(/:\s*/).map((y) => y.trim()));
      u.echt.push(card);
    } else if (tag === "k") {
      const [situation, o, note] = cells(text);
      if (!note) return errors.push(`${at}: bad pick`);
      u.picks.push({ situation, options: three(o, at), note });
    } else if (tag === "r") {
      const [who, scene, goal] = cells(text);
      u.roleplay = { who, scene, goal };
    }
  });
}

for (const u of units) {
  u.order = u.sentences.map((s, i) => [count(s.de), i, s.de]).filter(([n, , de]) => n >= 4 && n <= 9 && !/ – /.test(de)).map(([, i]) => i);
  const need = { gaps: 8, sentences: 10, order: 3, echt: 2, picks: 1 };
  for (const [k, n] of Object.entries(need)) if (u[k].length < n) errors.push(`${u.id}: ${k} ${u[k].length} < ${n}`);
  if (!u.roleplay || !u.grammar.title || !u.grammar.parts.length) errors.push(`${u.id}: card or roleplay missing`);
  for (const p of u.grammar.parts) {
    if (p.table && new Set(p.table.map((r) => r.length)).size > 1) errors.push(`${u.id}: ragged table in "${p.h}"`);
    if (p.order?.some((r) => r.length !== 3)) errors.push(`${u.id}: word-order row needs 3 cells in "${p.h}"`);
  }
  if (new Set(u.sentences.map((s) => s.de)).size !== u.sentences.length) errors.push(`${u.id}: duplicate sentence`);
}
if (new Set(units.map((u) => u.id)).size !== units.length) errors.push("duplicate unit id");
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
writeFileSync("src/content/units.json", "[\n" + units.map((u) => JSON.stringify(u)).join(",\n") + "\n]\n");
console.log(`${units.length} units, ${units.reduce((n, u) => n + u.gaps.length, 0)} gaps, ${units.reduce((n, u) => n + u.sentences.length, 0)} sentences`);
