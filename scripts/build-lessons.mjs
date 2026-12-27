/* Guided grammar lessons: content-src/lessons/*.txt → src/content/lessons.json
   Run: npm run lessons
     == unit id | title
     s: heading | explanation spoken by the teacher (*German words* in stars)
     x: German with **focus** | English          (belongs to the step above)
     q: question | right / wrong / wrong | why   (ends the step)
     rule: text with the part to remember in **stars**
     trick: memory hook                                                       */
import { readFileSync, writeFileSync } from "node:fs";

const out = {};
const errors = [];
for (const f of ["a1", "a2", "b1", "b2"]) {
  let l, step;
  readFileSync(`content-src/lessons/${f}.txt`, "utf8").split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const at = `${f}.txt:${i + 1}`;
    const bad = (m) => errors.push(`${at}: ${m}`);
    const cells = (s, n) => {
      const c = s.split("|").map((x) => x.trim());
      if (c.length !== n || c.some((x) => !x)) bad(`needs ${n} parts: ${s}`);
      return c;
    };
    if ((line.match(/\*\*/g) ?? []).length % 2) bad("unclosed **");
    if (line.startsWith("== ")) {
      const [id, title] = cells(line.slice(3), 2);
      if (out[id]) bad(`${id} twice`);
      l = out[id] = { title, steps: [], rules: [], trick: "" };
      step = null;
      return;
    }
    const m = line.match(/^(s|x|q|rule|trick): (.+)$/);
    if (!m) return bad(`can't read: ${line}`);
    const [, k, v] = m;
    if (k === "s") {
      const [h, text] = cells(v, 2);
      if (v.replace(/[^*]/g, "").length % 2) bad("unclosed *");
      l.steps.push((step = { h, text, ex: [], q: null }));
    } else if (k === "x") step.ex.push(cells(v, 2));
    else if (k === "q") {
      const [q, o, why] = cells(v, 3);
      const options = o.split(" / ").map((x) => x.trim());
      if (options.length < 2 || new Set(options).size !== options.length) bad(`options: ${o}`);
      if (step.q) bad("two questions in one step");
      step.q = { q, options, why };
    } else if (k === "rule") {
      if (!v.includes("**")) bad("rule without **part to remember**");
      l.rules.push(v);
    } else l.trick = v;
  });
}
const ids = ["L1", "L2", "L3", ...JSON.parse(readFileSync("src/content/units.json", "utf8")).map((u) => u.id)];
for (const id of ids) {
  const l = out[id];
  if (!l) errors.push(`${id}: no lesson`);
  else {
    if (l.steps.length < 2 || l.rules.length < 2 || !l.trick) errors.push(`${id}: too short`);
    l.steps.forEach((s) => (s.q && s.ex.length <= 4 ? 0 : errors.push(`${id} "${s.h}": needs a question and at most 4 examples`)));
  }
}
for (const id of Object.keys(out)) if (!ids.includes(id)) errors.push(`${id}: unknown unit`);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
writeFileSync("src/content/lessons.json", JSON.stringify(out));
const n = Object.values(out).reduce((a, l) => a + l.steps.length, 0);
console.log(`${Object.keys(out).length} lessons, ${n} steps`);
