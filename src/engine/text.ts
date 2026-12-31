/* Text helpers shared by the checker and the session builder. */

const PUNCT = /[.,!?;:"„“”«»…()\[\]¿¡–—/]/g;

/** lowercase, no punctuation, single spaces. Apostrophes are dropped (what's → whats). */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘`´']/g, "")
    .replace(PUNCT, " ")
    .replace(/(^|\s)-+|-+(\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** ä→a, ö→o, ü→u, ß→ss (for "watch the umlauts") */
export function foldUmlauts(s: string): string {
  return s.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
}

export function words(s: string): string[] {
  const n = normalize(s);
  return n ? n.split(" ") : [];
}

/** Split a sentence into tiles, keeping the original spelling, dropping punctuation. */
export function tilesOf(s: string): string[] {
  return s
    .replace(/[.,!?;:"„“”…()]/g, " ")
    .replace(/\s[–—-]\s/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/** Deterministic RNG (mulberry32) so sessions can be tested. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample<T>(arr: T[], n: number, rand: () => number): T[] {
  return shuffle(arr, rand).slice(0, n);
}

/** The single sentences of a longer talk; a dash marks the other speaker. */
export const talkLines = (s: string) => s.split(/(?<=[.!?]) (?=[–„\p{Lu}])/u).map((x) => x.replace(/^– /, ""));
