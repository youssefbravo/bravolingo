import { describe, expect, it } from "vitest";
import { lektionen } from "../src/content";
import { grade } from "../src/engine/check";
import type { Exercise } from "../src/engine/exercises";
import {
  accuracy, answer, buildSpeakDrill, buildStation, isDone, orderHint, startSession, STATIONS
} from "../src/engine/session";

/** The answer a perfect learner would give. */
function perfect(ex: Exercise): string {
  switch (ex.kind) {
    case "match": return "ok";
    case "echtCard": case "wordCard": return "";
    case "choice": case "listenPick": case "gap": case "echtPick":
    case "article": case "dictation": case "cloze": return ex.answer;
    case "listenNumber": return String(ex.n);
    case "tiles": case "type": case "order": return ex.answer;
    case "speak": return ex.de;
  }
}

describe("buildStation", () => {
  for (const l of lektionen) {
    for (const st of STATIONS) {
      it(`${l.id} ${st.name}: about 10 exercises, all solvable`, () => {
        const exs = buildStation(l, st.kind, 42);
        const expected = st.kind === "test" ? [12, 12] : st.kind === "echt" ? [5, 14] : [9, 12];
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
    for (const l of lektionen) for (const st of STATIONS) for (let seed = 1; seed < 6; seed++) {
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
        for (const w of ex.answer.replace(/[.,!?]/g, "").split(/\s+/)) {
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

  it("L2 words station has number listening, L1 does not", () => {
    expect(buildStation(lektionen[1], "words", 1).some((e) => e.kind === "listenNumber")).toBe(true);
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
