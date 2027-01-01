import { describe, expect, it } from "vitest";
import { lektionen } from "../src/content";
import { grade } from "../src/engine/check";
import type { Exercise } from "../src/engine/exercises";
import {
  accuracy, answer, buildSpeakDrill, buildStation, isDone, orderHint, startSession, stationsOf, wordPacks
} from "../src/engine/session";

/** The answer a perfect learner would give. */
function perfect(ex: Exercise): string {
  switch (ex.kind) {
    case "match": return "ok";
    case "echtCard": case "wordCard": case "story": case "talk": return "";
    case "question": case "choice": case "listenPick": case "gap": case "echtPick":
    case "article": case "dictation": case "cloze": return ex.answer;
    case "listenNumber": return String(ex.n);
    case "tiles": case "type": case "order": return ex.answer;
    case "speak": return ex.de;
    case "answer": return ex.model;
  }
}

describe("buildStation", () => {
  for (const l of lektionen) {
    for (const st of stationsOf(l)) {
      it(`${l.id} ${st.name}: a good length, all solvable`, () => {
        const exs = buildStation(l, st.kind, 42);
        const expected = { test: [12, 26], echt: [5, 18], answer: [7, 14], dialog: [5, 12], read: [5, 12] }[st.kind as string] ?? [9, 26];
        expect(exs.length).toBeGreaterThanOrEqual(expected[0]);
        expect(exs.length).toBeLessThanOrEqual(expected[1]);
        for (const ex of exs) {
          expect(grade(ex, perfect(ex)).ok, `${ex.key} should accept its own answer`).toBe(true);
        }
      });
    }
  }

  it("is deterministic for a seed", () => {
    expect(buildStation(lektionen[0], "test", 7)).toEqual(buildStation(lektionen[0], "test", 7));
  });

  it("options always contain the answer, without duplicates", () => {
    for (const l of lektionen) for (const st of stationsOf(l)) for (let seed = 1; seed < 6; seed++) {
      for (const ex of buildStation(l, st.kind, seed)) {
        if ("options" in ex) {
          expect(ex.options).toContain(ex.answer);
          expect(new Set(ex.options).size).toBe(ex.options.length);
        }
      }
    }
  });

  it("tile exercises contain every answer tile; distractors are extra", () => {
    for (const l of lektionen) for (let seed = 1; seed < 6; seed++) {
      for (const ex of buildStation(l, "sentences", seed)) {
        if (ex.kind !== "tiles") continue;
        const pool = [...ex.tiles];
        for (const w of ex.answer.replace(/[.,!?]/g, "").replace(/ – /g, " ").split(/\s+/)) {
          const i = pool.indexOf(w);
          expect(i, `${w} in ${ex.key}`).toBeGreaterThanOrEqual(0);
          pool.splice(i, 1);
        }
        expect(pool.length).toBeGreaterThan(0);
      }
    }
  });

  it("word order exercises have no distractors", () => {
    const exs = buildStation(lektionen[0], "grammar", 3).filter((e) => e.kind === "order");
    expect(exs.length).toBe(3);
    for (const ex of exs) if (ex.kind === "order") expect(ex.tiles.slice().sort()).toEqual(ex.answer.replace(/[.,!?]/g, "").split(" ").sort());
  });

  it("every word, gap and question of a lesson gets its turn", () => {
    for (const l of lektionen) {
      expect(wordPacks(l).flat().sort((a, b) => a - b)).toEqual(l.vocab.map((_, i) => i));
      const met = new Set(stationsOf(l).filter((s) => s.kind.startsWith("words")).flatMap((s) => buildStation(l, s.kind, 3)).flatMap((e) => (e.kind === "match" ? e.pairs.map((p) => p[0]) : [])));
      for (const v of l.vocab) expect(met.has(v[0]), `${l.id}: ${v[0]}`).toBe(true);
    }
  });

  it("L2 words station has number listening, L1 does not", () => {
    expect(buildStation(lektionen[1], stationsOf(lektionen[1]).filter((s) => s.kind.startsWith("words")).at(-1)!.kind, 1).some((e) => e.kind === "listenNumber")).toBe(true);
    expect(buildStation(lektionen[0], "words", 1).some((e) => e.kind === "listenNumber")).toBe(false);
  });

  it("speak drill covers every sentence", () => {
    expect(buildSpeakDrill(lektionen[0], 1).length).toBe(lektionen[0].sentences.length);
  });
});

describe("orderHint", () => {
  it("knows W-questions, yes/no questions and statements", () => {
    expect(orderHint("Woher kommst du?")).toMatch(/W-word/);
    expect(orderHint("Hast du Geschwister?")).toMatch(/verb comes first/);
    expect(orderHint("Ich komme aus Deutschland.")).toMatch(/position 2/);
  });
});

describe("session runtime", () => {
  const exs = buildStation(lektionen[0], "grammar", 5);

  it("finishes after every exercise is right", () => {
    let st = startSession(exs);
    while (!isDone(st)) st = answer(st, true);
    expect(st.answered).toBe(exs.length);
    expect(accuracy(st)).toBe(1);
    expect(st.mistakes).toBe(0);
  });

  it("repeats wrong answers at the end and counts first tries only", () => {
    let st = startSession(exs);
    const firstKey = st.queue[0].key;
    st = answer(st, false);
    expect(st.queue[st.queue.length - 1].key).toBe(firstKey);
    expect(st.queue.length).toBe(exs.length);
    while (!isDone(st)) st = answer(st, true);
    expect(st.answered).toBe(exs.length + 1);
    expect(st.mistakes).toBe(1);
    expect(accuracy(st)).toBeCloseTo((exs.length - 1) / exs.length);
  });

  it("skipping (Can't speak now) removes without penalty", () => {
    let st = startSession(buildSpeakDrill(lektionen[0], 1));
    st = answer(st, false, true);
    expect(st.mistakes).toBe(0);
    expect(st.queue.length).toBe(lektionen[0].sentences.length - 1);
  });

  it("Echt cards are not scored", () => {
    const echt = buildStation(lektionen[0], "echt", 1);
    const st = startSession(echt);
    expect(st.total).toBe(echt.filter((e) => e.kind !== "echtCard").length);
  });
});

describe("no lesson repeats itself", () => {
  const twice = (a: string[]) => a.filter((x, i) => a.indexOf(x) !== i);
  for (const l of lektionen)
    it(l.id, () => {
      expect(twice(l.gaps.map((g) => g.text))).toEqual([]);
      expect(twice(l.sentences.map((s) => s.de))).toEqual([]);
      expect(twice(l.vocab.map((v) => v[0]))).toEqual([]);
      for (const g of l.gaps) expect(twice(g.options)).toEqual([]);
    });
});
