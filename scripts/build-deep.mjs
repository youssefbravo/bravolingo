/* What turns a lesson into a full course lesson: content-src/deep/*.txt →
   src/content/deep.json, added to the unit of the same id.   Run: npm run deep
     == id
     v: word ; word            topic words, looked up in the word bank
     vt: theme | 1-40          words of a word-bank topic, most frequent first, except those already listed
   The order of the lessons here is the order of the course. A lesson that isn't in
   content-src/units at all starts with:
     new: German title | topic | picture | English name | You can ... | who you talk to
     card: title of the grammar card
     e: textbook | real ; real | note
     role: who | scene | goal
     trick: memory hook         (gs/gx/gq steps and gr rules are its grammar lesson)
     v+: German | English      words the bank doesn't have
     s: German | English | more accepted English ...
     g: gap ___ | right / wrong / wrong | English | reason
     k: situation | best / worse / worse | note
     h: section   t: table | row   p: text   n: note          more on the grammar card
     gs: heading | text   gx: German | English   gq: question | right / wrong / wrong | why   gr: rule    more guided steps
     d: title | intro   > who | German | English   ? question | right / wrong / wrong | why      conversation
     r: title | intro   > German | English         ? ...                                         text to read
     a: question | English | on-topic start / start | model answer | English
     f: task | point ; point | model talk | English
     num: 100                  numbers up to                                                      */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const SRC = "content-src/deep";
const ART = { r: "der", e: "die", s: "das", p: "die" };
const LEVELS = ["a1", "a2", "b1", "b2"];
const errors = [];
const bank = Object.fromEntries(LEVELS.map((l) => [l, JSON.parse(readFileSync(`src/content/bank/${l}.json`, "utf8"))]));
const cells = (s) => s.split("|").map((c) => c.trim());
// Countries have no article, except the few that do (die Türkei).
const BARE = new Set(["Deutschland", "Österreich", "Europa", "Englisch", "Deutsch", "Weihnachten", "Ostern", "Silvester"]);
const label = (w) => (w.pos === "n" && ART[w.g] && !BARE.has(w.de) ? `${ART[w.g]} ${w.de}` : w.de);

function word(q, level) {
  const from = LEVELS.indexOf(level);
  for (const l of [...LEVELS.slice(from), ...LEVELS.slice(0, from).reverse()]) {
    const hits = bank[l].filter((w) => w.de === q || label(w) === q);
    if (hits.length) return [label(hits[0]), hits[0].en];
  }
  return null;
}

const out = {};
for (const file of readdirSync(SRC).filter((f) => f.endsWith(".txt")).sort()) {
  const level = file.slice(0, 2);
  let u, story;
  readFileSync(`${SRC}/${file}`, "utf8").split(/\r?\n/).forEach((line, i) => {
    if (!line.trim() || line.startsWith("//")) return;
    const at = `${file}:${i + 1}`;
    const bad = (m) => errors.push(`${at}: ${m}: ${line.slice(0, 90)}`);
    const three = (s) => {
      const o = s.split(" / ").map((x) => x.trim());
      if (o.length !== 3 || new Set(o).size !== 3 || o.some((x) => !x)) bad("needs 3 different options");
      return o;
    };
    if (line.startsWith("== ")) {
      const id = line.slice(3).trim();
      if (out[id]) bad("lesson twice");
      u = out[id] = { vocab: [], sentences: [], gaps: [], picks: [], parts: [], steps: [], rules: [], asks: [] };
      return;
    }
    const m = /^(new|card|role|trick|e|v\+|vt|v|s|g|k|h|t|p|n|gs|gx|gq|gr|d|r|a|f|num|>|\?):?\s+(.*)$/.exec(line);
    if (!m) return bad("can't read");
    const [, tag, text] = m, c = cells(text);
    const need = (n) => (c.length < n || c.slice(0, n).some((x) => !x) ? (bad(`needs ${n} parts`), false) : true);
    if (tag === "new") need(6) && (u.unit = { title: c[0], topic: c[1], pic: c[2], name: c[3], can: c[4], partner: c[5], level: level.toUpperCase(), echt: [], roleplay: null, card: "", trick: "" });
    else if (["card", "role", "trick", "e"].includes(tag) && !u.unit) bad("only for a new lesson");
    else if (tag === "card" || tag === "trick") u.unit[tag] = text;
    else if (tag === "role") need(3) && (u.unit.roleplay = { who: c[0], scene: c[1], goal: c[2] });
    else if (tag === "e") need(3) && u.unit.echt.push({ book: c[0], real: c[1].split(" ; ").map((x) => x.trim()), note: c[2] });
    else if (tag === "v") for (const q of text.split(";").map((x) => x.trim()).filter(Boolean)) {
      const w = word(q, level);
      if (w) u.vocab.push(w); else errors.push(`${at}: not in the bank: ${q}`);
    }
    else if (tag === "vt") {
      const [from, to] = (c[1] ?? "1-999").split("-").map(Number);
      const ws = LEVELS.flatMap((l) => bank[l]).filter((w) => w.theme === c[0]).sort((x, y) => x.r - y.r).slice(from - 1, to);
      if (!ws.length) bad("no such topic");
      // Synonyms stay in the word bank: here they would make two right answers.
      const have = new Set(u.vocab.flatMap((v) => [v[0], `=${v[1].toLowerCase()}`]));
      for (const w of ws) if (!have.has(label(w)) && !have.has(w.de) && !have.has(`=${w.en.toLowerCase()}`) && w.en.length < 40) {
        u.vocab.push([label(w), w.en]);
        have.add(`=${w.en.toLowerCase()}`);
      }
    }
    else if (tag === "v+") need(2) && u.vocab.push([c[0], c[1]]);
    else if (tag === "s") need(2) && u.sentences.push({ de: c[0], en: c[1], alt: c.slice(2) });
    else if (tag === "g") (c[0].split("___").length === 2 || bad("gap needs one ___")) && need(4) && u.gaps.push({ text: c[0], options: three(c[1]), en: c[2], why: c[3] });
    else if (tag === "k") need(3) && u.picks.push({ situation: c[0], options: three(c[1]), note: c[2] });
    else if (tag === "h") u.parts.push({ h: text });
    else if (tag === "t") (u.parts.at(-1).table ??= []).push(c);
    else if (tag === "p" || tag === "n") { const p = u.parts.at(-1), k = tag === "p" ? "p" : "note"; p[k] = p[k] ? `${p[k]}\n${text}` : text; }
    else if (tag === "gs") need(2) && u.steps.push({ h: c[0], text: c[1], ex: [], q: null });
    else if (tag === "gx") need(2) && u.steps.at(-1).ex.push([c[0], c[1]]);
    else if (tag === "gq") need(3) && (u.steps.at(-1).q = { q: c[0], options: three(c[1]), why: c[2] });
    else if (tag === "gr") u.rules.push(text);
    else if (tag === "d" || tag === "r") need(2) && (story = u[tag === "d" ? "dialog" : "read"] = { title: c[0], intro: c[1], lines: [], questions: [] });
    else if (tag === ">") story === u.dialog ? need(3) && story.lines.push({ who: c[0], de: c[1], en: c[2] }) : need(2) && story.lines.push({ de: c[0], en: c[1] });
    else if (tag === "?") need(3) && story.questions.push({ q: c[0], options: three(c[1]), why: c[2] });
    else if (tag === "a") need(5) && u.asks.push({ q: c[0], en: c[1], need: c[2] === "*" ? [] : c[2].split(" / ").map((x) => x.trim()), model: c[3], modelEn: c[4] });
    else if (tag === "f") need(4) && (u.talk = { task: c[0], points: c[1].split(";").map((x) => x.trim()), model: c[2], modelEn: c[3] });
    else if (tag === "num") u.numbers = Number(text);
  });
}

/* Every lesson has to be a full one. */
const norm = (s) => ` ${s.toLowerCase().replace(/[^\p{L}\d ]/gu, " ").replace(/\s+/g, " ").trim()} `;
for (const [id, u] of Object.entries(out)) {
  const min = u.unit ? { vocab: 28, sentences: 16, gaps: 12, asks: 6, steps: 3, rules: 2, picks: 1, parts: 1 } : { vocab: 28, sentences: 10, gaps: 8, asks: 6 };
  if (u.unit && (u.unit.echt.length < 2 || !u.unit.roleplay || !u.unit.card || !u.unit.trick)) errors.push(`${id}: e, role, card or trick is missing`);
  for (const [k, n] of Object.entries(min)) if (u[k].length < n) errors.push(`${id}: ${k} ${u[k].length} < ${n}`);
  for (const k of ["dialog", "read"]) if (!u[k] || u[k].lines.length < 6 || u[k].questions.length < 3) errors.push(`${id}: ${k} is missing or too short`);
  if (!u.talk) errors.push(`${id}: no final talk`);
  for (const s of u.steps) if (!s.q || !s.ex.length) errors.push(`${id}: step "${s.h}" needs examples and a question`);
  for (const a of u.asks) if (a.need.length && !a.need.some((x) => norm(a.model).includes(norm(x)))) errors.push(`${id}: the model answer to "${a.q}" isn't on topic by its own rule`);
  for (const p of u.parts) if (p.table && new Set(p.table.map((r) => r.length)).size > 1) errors.push(`${id}: ragged table in "${p.h}"`);
  // Two words must not share one translation: der Lehrer / die Lehrerin.
  const by = Map.groupBy(u.vocab, (v) => v[1].toLowerCase());
  for (const [en, vs] of by) if (vs.length > 1) {
    const bare = vs.map((v) => v[0].replace(/^(der|die|das) /, ""));
    const w = vs.find((v, i) => /in$/.test(bare[i]) && v[0].startsWith("die "));
    if (vs.length === 2 && w) for (const v of vs) v[1] += v === w ? " (woman)" : " (man)";
    else errors.push(`${id}: same English "${en}": ${vs.map((v) => v[0]).join(", ")}`);
  }
  const dup = u.vocab.map((v) => v[0]).filter((v, i, a) => a.indexOf(v) !== i);
  if (dup.length) errors.push(`${id}: word twice: ${dup.join(", ")}`);
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
writeFileSync("src/content/deep.json", "{\n" + Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n") + "\n}\n");
const sum = (k) => Object.values(out).reduce((n, u) => n + u[k].length, 0);
console.log(`${Object.keys(out).length} lessons: ${sum("vocab")} words, ${sum("sentences")} sentences, ${sum("gaps")} gaps, ${sum("asks")} questions to you`);
