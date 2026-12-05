// One-off: converts content.js (window.COURSE) into typed TS modules without
// touching any wording. Usage: node scripts/convert-content.cjs content.js
const fs = require("fs");
const vm = require("vm");

const src = fs.readFileSync(process.argv[2], "utf8");
const ctx = { window: {} };
vm.runInNewContext(src, ctx);
const C = ctx.window.COURSE;

// Pretty JSON, but arrays of plain strings/numbers stay on one line.
const j = (v) =>
  JSON.stringify(v, null, 2).replace(/\[\s*((?:"(?:[^"\\]|\\.)*"|-?\d+)(?:,\s*(?:"(?:[^"\\]|\\.)*"|-?\d+))*)\s*\]/g, (_, inner) =>
    "[" + inner.replace(/,\s+/g, ", ") + "]"
  );

for (const u of C.units) {
  const lek = {
    id: u.id,
    line: u.line,
    color: u.color,
    title: u.title,
    topic: u.topic,
    vocab: u.v,
    ...(u.nums ? { numbers: true } : {}),
    sentences: u.s.map(([de, en, alt]) => ({ de, en, alt })),
    gaps: u.g.map(([text, options, why, en]) => ({ text, options, why, en })),
    order: u.ord,
    echt: u.ec.map((c) => ({ book: c.b, real: c.r, note: c.n, ...(c.reg ? { regions: c.reg } : {}) })),
    picks: u.ep.map((p) => ({ situation: p.s, options: p.o, note: p.n })),
    roleplay: u.rp,
    grammar: {
      title: u.gc.t,
      parts: u.gc.parts.map((p) => ({
        h: p.h,
        ...(p.p ? { p: p.p } : {}),
        ...(p.tbl ? { table: p.tbl } : {}),
        ...(p.nh ? { noHeader: true } : {}),
        ...(p.ord ? { order: p.ord } : {}),
        ...(p.note ? { note: p.note } : {})
      }))
    }
  };
  // The compact formatter must not change a single character of content.
  require("assert").deepStrictEqual(JSON.parse(j(lek)), JSON.parse(JSON.stringify(lek)));
  const name = u.id.toLowerCase();
  fs.writeFileSync(
    `src/content/${name}.ts`,
    `/* ${u.id} · ${u.title} — aligned to ${C.book}. Original content. */\nimport type { Lektion } from "./types";\n\nconst ${name}: Lektion = ${j(lek)};\n\nexport default ${name};\n`
  );
  console.log("wrote", name);
}

const later = C.later.map(([id, line, title, grammar]) => ({ id, line, title, grammar }));
fs.writeFileSync(
  "src/content/later.ts",
  `/* Lektionen not written yet: shown as locked stations. */\nimport type { FutureLektion } from "./types";\n\nexport const later: FutureLektion[] = ${j(later)};\n\n/** After Lektion 12 the line continues through the levels. */\nexport const levels = ["A1.2", "A2", "B1", "B2"];\n`
);
console.log("wrote later");
