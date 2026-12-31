/* Every German text the app reads aloud, grouped into bundles, in the order it
   should be recorded. Usage: node scripts/voice/texts.mjs <out.json> */
import { writeFileSync, readFileSync } from "node:fs";
import { createServer } from "vite";

const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom", logLevel: "error" });
const { lektionen } = await vite.ssrLoadModule("/src/content/index.ts");
const { guides, spoken } = await vite.ssrLoadModule("/src/content/lessons.ts");
const { clipKey, speakable } = await vite.ssrLoadModule("/src/audio/voice.ts");
const { label } = await vite.ssrLoadModule("/src/engine/gender.ts");
const { talkLines } = await vite.ssrLoadModule("/src/engine/text.ts");
const { numbersOf } = await vite.ssrLoadModule("/src/engine/session.ts");
const bank = (l) => JSON.parse(readFileSync(`src/content/bank/${l}.json`, "utf8"));
const themes = bank("themes");

const seen = new Map();
const out = [];
const add = (bundle, texts) => {
  for (const raw of texts) {
    const text = speakable(raw).normalize("NFC").replace(/\s+/g, " ").trim();
    if (!/\p{L}|\d/u.test(text) || text.includes("___")) continue;
    const key = clipKey(text);
    if (seen.has(key)) {
      if (seen.get(key) !== text) throw new Error(`Two texts share a key: "${text}" and "${seen.get(key)}"`);
      continue;
    }
    seen.set(key, text);
    out.push({ key, bundle, text });
  }
};
const unit = (l) => add(`u-${l.id.toLowerCase().replace(".", "-")}`, [
  ...l.vocab.map((v) => v[0]),
  ...l.sentences.map((s) => s.de),
  ...(guides[l.id]?.steps ?? []).flatMap((s) => s.ex.map(([de]) => spoken(de))),
  ...l.gaps.map((g) => g.text.replace("___", g.options[0])),
  ...l.echt.flatMap((e) => [e.book, ...e.real, ...(e.regions ?? []).map(([, p]) => p.replace(/\(.*?\)/g, ""))]),
  ...l.picks.map((p) => p.options[0]),
  ...[l.dialog, l.read].flatMap((s) => s?.lines ?? []).map((x) => x.de),
  ...(l.asks ?? []).flatMap((a) => [a.q, a.model]),
  ...(l.talk ? talkLines(l.talk.model) : []),
  ...(l.numbers ? numbersOf(l).map(String) : [])
]);
const words = (level) => themes.filter((t) => t.level === level).forEach((t) => add(`w-${t.id}`, bank(level).filter((w) => w.theme === t.id).map(label)));
const examples = (level) => themes.filter((t) => t.level === level).forEach((t) => {
  const ex = bank(level).filter((w) => w.theme === t.id).flatMap((w) => (w.ex ?? []).map((e) => e[0]));
  for (let i = 0; i < ex.length; i += 60) add(`x-${t.id}-${i / 60}`, ex.slice(i, i + 60));
});

add("start", ["Wie heißt du?", ...Array.from({ length: 21 }, (_, i) => String(i))]);
const a11 = lektionen.filter((l) => l.level === "A1.1"), a12 = lektionen.filter((l) => l.level === "A1.2");
a12.forEach(unit); // the learner is here
a11.forEach(unit);
words("a1");
for (const [lv, b] of [["A2", "a2"], ["B1", "b1"], ["B2", "b2"]]) lektionen.filter((l) => l.level === lv).forEach(unit), words(b);
for (const b of ["a1", "a2", "b1", "b2"]) examples(b);

writeFileSync(process.argv[2], JSON.stringify(out));
const by = {};
for (const o of out) (by[o.bundle.replace(/-.*/, "")] ??= [0, 0]), by[o.bundle.replace(/-.*/, "")][0]++, (by[o.bundle.replace(/-.*/, "")][1] += o.text.length);
console.log(out.length, "texts", by, "a1 part:", out.findIndex((o) => o.bundle.startsWith("u-a2")));
await vite.close();
