import { beforeEach, describe, expect, it, vi } from "vitest";

/** A bundle as scripts/voice/pack.mjs writes it. */
function bundle(clips: Record<string, string>) {
  let at = 0;
  const idx: Record<string, [number, number]> = {};
  for (const [k, v] of Object.entries(clips)) (idx[k] = [at, v.length]), (at += v.length);
  const head = new TextEncoder().encode(JSON.stringify(idx)), body = new TextEncoder().encode(Object.values(clips).join(""));
  const out = new Uint8Array(4 + head.length + body.length);
  new DataView(out.buffer).setUint32(0, head.length, true);
  out.set(head, 4), out.set(body, 4 + head.length);
  return out.buffer;
}

describe("recorded voice", () => {
  beforeEach(() => vi.resetModules());

  it("finds a clip, forgets outdated bundles and stays quiet about unknown texts", async () => {
    const { clip, clipKey, hasClip, loadVoice } = await import("../src/audio/voice");
    const a = clipKey("der Weg"), b = clipKey("die Kirche");
    const stored = new Map<string, Response>([["https://x/audio/u-l13.old00000.bin", new Response("")]]);
    const cache = {
      keys: async () => [...stored.keys()].map((url) => ({ url })),
      delete: async (r: { url: string }) => stored.delete(r.url),
      match: async (u: string) => stored.get(u)?.clone(),
      put: async (u: string, r: Response) => void stored.set(u, r)
    };
    vi.stubGlobal("caches", { open: async () => cache });
    vi.stubGlobal("fetch", vi.fn(async (u: string) =>
      u.endsWith("index.json") ? new Response(JSON.stringify({ "u-l13.new00000": `${a} ${b}` })) : new Response(bundle({ [a]: "WEG", [b]: "KIRCHE" }))));
    await loadVoice();
    expect(hasClip(" der  Weg ")).toBe(true);
    expect(clipKey("Das gehört ihr. (sie, she)")).toBe(clipKey("Das gehört ihr."));
    expect(clipKey("Es ist halb drei. = 2:30 Uhr")).toBe(clipKey("Es ist halb drei."));
    expect(hasClip("das Schiff")).toBe(false);
    expect(await clip("das Schiff")).toBeNull();
    expect((await clip("die Kirche"))!.size).toBe(6);
    expect([...stored.keys()].some((k) => k.includes("old00000"))).toBe(false);
    expect([...stored.keys()].some((k) => k.includes("new00000"))).toBe(true);

    // Next start without internet: index and used bundles come from the phone.
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    const again = await import("../src/audio/voice");
    expect((await again.clip("der Weg"))!.size).toBe(3);
    vi.unstubAllGlobals();
  });
});
