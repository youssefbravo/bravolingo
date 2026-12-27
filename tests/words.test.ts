import { beforeAll, describe, expect, it } from "vitest";
import { allForms, BANK_LEVELS, loadBank, lookup, type Bank, type BankLevel } from "../src/content/bank";
import { addKnownForms, grade } from "../src/engine/check";
import type { Exercise } from "../src/engine/exercises";
import { wordsBefore } from "../src/engine/course";
import {
  buildReview, buildRound, canMark, commit, currentRound, dueIds, isDue, markKnown, nextWords, place, type Round, type WordStates
} from "../src/engine/words";

let b: Bank;
beforeAll(async () => {
  b = await loadBank();
  addKnownForms(allForms(b));
});

const perfect = (ex: Exercise) => (ex.kind === "speak" ? ex.de : "answer" in ex ? String(ex.answer) : "");

describe("every word works in every round", () => {
  for (const lv of BANK_LEVELS) it(lv, { timeout: 60000 }, () => {
    for (const r of [1, 2, 3] as Round[]) {
      const words = b.level[lv as BankLevel];
      for (let i = 0; i < words.length; i += 8) {
        const part = words.slice(i, i + 8);
        const s = buildRound(b, part, r, {}, i + r);
        for (const w of part) if (!s.exercises.some((e) => e.word === w.id && e.kind !== "wordCard")) throw new Error(`${w.id} has no exercise in round ${r}`);
        if (new Set(s.exercises.map((e) => e.key)).size !== s.exercises.length) throw new Error(`duplicate key near ${part[0].id}`);
        for (const e of s.exercises) {
          if (!grade(e, perfect(e)).ok) throw new Error(`${e.key} rejects its own answer`);
          if ("options" in e && (new Set(e.options).size !== e.options.length || !e.options.includes(e.answer) || e.options.length < 3)) throw new Error(`${e.key}: bad options ${e.options}`);
          if (e.kind === "cloze" && e.text.replace("___", e.answer) !== e.full) throw new Error(`${e.key}: gap doesn't rebuild the sentence`);
        }
      }
    }
  });
});

describe("memory rules", () => {
  it("right answers space out, a wrong one comes back tomorrow", () => {
    let s = commit(undefined, true, 1, 100);
    expect(s.slice(0, 3)).toEqual([1, 1, 101]);
    s = commit(s, true, null, 101);
    expect(s[2]).toBe(104);
    s = commit(s, true, null, 102); // early practice doesn't push it further
    expect(s[2]).toBe(104);
    s = commit(s, false, null, 104);
    expect(s[2]).toBe(105);
    expect(s[3]).toBe(1);
  });
  it("memorized: only after the first round, one check after 30 days", () => {
    expect(canMark(undefined)).toBe(false);
    const s = commit(undefined, true, 1, 100);
    expect(canMark(s)).toBe(true);
    const k = markKnown(s, 100);
    expect(isDue(k, 129)).toBe(false);
    expect(isDue(k, 130)).toBe(true);
    expect(isDue(commit(k, true, null, 130), 9999)).toBe(false);
    expect(commit(k, false, null, 130)[4]).toBe(0);
  });
  it("goes through everything three times, in order", () => {
    const words = b.level.a1.slice(0, 40);
    const ws: WordStates = {};
    const seen: Record<number, string[]> = { 1: [], 2: [], 3: [] };
    let r: Round | null;
    while ((r = currentRound(words, ws))) for (const w of nextWords(words, ws, r, 8)) {
      seen[r].push(w.id);
      ws[w.id] = commit(ws[w.id], true, r, 5);
    }
    for (const n of [1, 2, 3]) expect(seen[n]).toEqual(words.map((w) => w.id));
  });
  it("placement brings old words back in small portions", () => {
    const old = wordsBefore(b, "L13");
    const ws = place({}, old, 100);
    expect(old.length).toBeGreaterThan(500);
    expect(dueIds(ws, 100).length).toBe(25);
    expect(dueIds(ws, 101).length).toBe(50);
  });
  it("the same word gets a different exercise next time", () => {
    const ws: WordStates = { Tisch: [2, 3, 0, 0, 0, 0] };
    let prev = "";
    for (let i = 1; i < 30; i++) {
      const s = buildReview(b, ["Tisch"], ws, [], i);
      expect(s.exercises[0].kind).not.toBe(prev);
      prev = s.exercises[0].kind;
      ws.Tisch[5] = s.last.Tisch;
    }
  });
});

describe("look up any word", () => {
  const first = (t: string, s = "") => lookup(b, t, s).words[0]?.de;
  it("knows plurals, conjugations, participles and split verbs", () => {
    expect(first("Tische")).toBe("Tisch");
    expect(first("gegangen")).toBe("gehen");
    expect(first("ist")).toBe("sein");
    expect(first("fährt", "Der Zug fährt um acht ab.")).toBe("abfahren");
    expect(first("fährt", "Er fährt nach Berlin.")).toBe("fahren");
    expect(first("schöne")).toBe("schön");
  });
  it("splits compounds it doesn't know", () => {
    expect(lookup(b, "Apfelsuppe").parts?.map((w) => w.de)).toEqual(["Apfel", "Suppe"]);
  });
});
