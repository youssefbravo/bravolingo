/* The recorded German voice. Recordings are grouped in small bundles
   (public/audio/*.bin: length, index as JSON, then the mp3s). index.json says
   which bundle holds a text. A bundle is stored on the phone once it's used;
   its name changes with its content, so an old copy is never mistaken for a new one. */
const BASE = `${import.meta.env.BASE_URL}audio/`;
const STORE = "bravolingo-audio";

/** What is spoken: without hints like "(du)" and "= 2:30 Uhr" after the sentence. */
export const speakable = (text: string) => text.replace(/\s=\s.*$/, "").replace(/\s\([^)]*\)(?=\s|$)/g, "").trim();

/** 48-bit key of a text (two FNV-1a passes), same as scripts/voice/pack.mjs. */
export function clipKey(text: string): string {
  const s = speakable(text).normalize("NFC").replace(/\s+/g, " ").trim();
  let a = 2166136261, b = 5381;
  for (let i = 0; i < s.length; i++) {
    a = Math.imul(a ^ s.charCodeAt(i), 16777619);
    b = Math.imul(b, 33) ^ s.charCodeAt(i);
  }
  return (a >>> 0).toString(36) + "." + ((b >>> 0) & 0xffff).toString(36);
}

let where: Map<string, string> | null = null;
let loading: Promise<void> | null = null;
const bundles = new Map<string, Promise<Map<string, Blob>>>();

/** The newest index, or the stored one when offline. */
async function readIndex(): Promise<Record<string, string>> {
  const url = `${BASE}index.json`;
  const cache = "caches" in globalThis ? await caches.open(STORE).catch(() => null) : null;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(String(r.status));
    await cache?.put(url, r.clone()).catch(() => {});
    return await r.json();
  } catch (e) {
    const old = await cache?.match(url);
    if (!old) throw e;
    return old.json();
  }
}

export function loadVoice(): Promise<void> {
  return (loading ??= readIndex()
    .then((j: Record<string, string>) => {
      where = new Map();
      for (const [name, keys] of Object.entries(j)) for (const k of keys.split(" ")) if (!where.has(k)) where.set(k, name);
      void dropOld(new Set(["index.json", ...Object.keys(j).map((n) => `${n}.bin`)]));
    })
    .catch(() => {
      loading = null; // offline or not there yet: the phone's voice takes over
    }));
}

async function dropOld(current: Set<string>) {
  if (!("caches" in globalThis)) return;
  const cache = await caches.open(STORE).catch(() => null);
  for (const r of (await cache?.keys().catch(() => [])) ?? []) if (!current.has(r.url.split("/").pop()!)) await cache!.delete(r);
}

async function bytes(name: string): Promise<ArrayBuffer> {
  const url = `${BASE}${name}.bin`;
  const cache = "caches" in globalThis ? await caches.open(STORE).catch(() => null) : null;
  const hit = await cache?.match(url);
  if (hit) return hit.arrayBuffer();
  const r = await fetch(url);
  if (!r.ok) throw new Error(String(r.status));
  await cache?.put(url, r.clone()).catch(() => {});
  return r.arrayBuffer();
}

function bundle(name: string): Promise<Map<string, Blob>> {
  let b = bundles.get(name);
  if (!b) {
    b = bytes(name).then((buf) => {
      const n = new DataView(buf).getUint32(0, true);
      const idx = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Record<string, [number, number]>;
      const at = 4 + n;
      return new Map(Object.entries(idx).map(([k, [o, l]]) => [k, new Blob([buf.slice(at + o, at + o + l)], { type: "audio/mpeg" })]));
    });
    bundles.set(name, b);
    b.catch(() => bundles.delete(name));
    if (bundles.size > 24) bundles.delete(bundles.keys().next().value!);
  }
  return b;
}

export const hasClip = (text: string) => !!where?.has(clipKey(text));
export const clipCount = () => where?.size ?? 0;

export async function clip(text: string): Promise<Blob | null> {
  if (!where) await loadVoice();
  const k = clipKey(text);
  const name = where?.get(k);
  if (!name) return null;
  try {
    return (await bundle(name)).get(k) ?? null;
  } catch {
    return null;
  }
}

/** Fetch what a lesson will need, so the first tap answers at once. */
export async function prefetch(texts: string[]) {
  if (!where) await loadVoice();
  const names = new Set(texts.map((t) => where?.get(clipKey(t))).filter((n): n is string => !!n));
  await Promise.allSettled([...names].slice(0, 20).map(bundle));
}
