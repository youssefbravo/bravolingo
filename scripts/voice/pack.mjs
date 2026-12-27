/* Packs recorded clips into bundles for the app.
   Usage: node scripts/voice/pack.mjs <texts.json> <clips folder>
   Bundle: uint32 LE index length, index JSON {key: [offset, length]}, mp3s. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const [, , textsFile, clips] = process.argv;
const out = "public/audio";
mkdirSync(out, { recursive: true });
const groups = new Map();
for (const t of JSON.parse(readFileSync(textsFile, "utf8"))) {
  const f = `${clips}/${t.key}.mp3`;
  if (existsSync(f)) (groups.get(t.bundle) ?? groups.set(t.bundle, []).get(t.bundle)).push([t.key, readFileSync(f)]);
}
const index = {};
let bytes = 0, n = 0;
for (const [name, list] of groups) {
  const idx = {};
  let at = 0;
  for (const [k, b] of list) (idx[k] = [at, b.length]), (at += b.length);
  const head = Buffer.from(JSON.stringify(idx));
  const len = Buffer.alloc(4);
  len.writeUInt32LE(head.length);
  const file = Buffer.concat([len, head, ...list.map((x) => x[1])]);
  // The fingerprint makes phones fetch a bundle again when it has changed.
  const id = `${name}.${createHash("sha256").update(file).digest("hex").slice(0, 8)}`;
  if (!existsSync(`${out}/${id}.bin`)) writeFileSync(`${out}/${id}.bin`, file);
  index[id] = list.map((x) => x[0]).join(" ");
  bytes += file.length;
  n += list.length;
}
for (const f of readdirSync(out)) if (f.endsWith(".bin") && !index[f.slice(0, -4)]) rmSync(`${out}/${f}`);
writeFileSync(`${out}/index.json`, JSON.stringify(index));
console.log(`${n} clips in ${groups.size} bundles, ${(bytes / 1e6).toFixed(1)} MB`);
