import { describe, expect, it } from "vitest";
import { checkText, grade, scoreSpeech, SPEAK_PASS } from "../src/engine/check";
import { normalize } from "../src/engine/text";
import type { SpeakEx, TilesEx } from "../src/engine/exercises";

describe("normalize", () => {
  it("ignores case, punctuation and apostrophes", () => {
    expect(normalize("Gut, danke. Und dir?")).toBe("gut danke und dir");
    expect(normalize("What's your name?")).toBe("whats your name");
    expect(normalize("Wie geht's?")).toBe("wie gehts");
  });
});

describe("checkText (German)", () => {
  const de = ["Ich heiße Anna."];
  it("accepts exact answers regardless of case and punctuation", () => {
    expect(checkText("ich heiße anna", de, "de").verdict).toBe("correct");
    expect(checkText("Ich heiße Anna!!", de, "de").verdict).toBe("correct");
  });
  it("accepts a/o/u/ss for ä/ö/ü/ß but flags umlauts", () => {
    expect(checkText("Ich heisse Anna", de, "de").verdict).toBe("umlaut");
    expect(checkText("Ich komme aus Osterreich.", ["Ich komme aus Österreich."], "de").verdict).toBe("umlaut");
    expect(checkText("Tschuss", ["Tschüss"], "de").verdict).toBe("umlaut");
  });
  it("accepts a 1-letter typo that is not a real course word", () => {
    expect(checkText("Ich heiße Anan", de, "de").verdict).toBe("wrong"); // two edits (swap) → wrong
    expect(checkText("Ich wohne in Berln", ["Ich wohne in Berlin."], "de").verdict).toBe("typo");
    expect(checkText("Ich kome aus Deutschland", ["Ich komme aus Deutschland."], "de").verdict).toBe("typo");
  });
  it("rejects a typo that is another real word (heißt for heiße)", () => {
    expect(checkText("Ich heißt Anna", de, "de").verdict).toBe("wrong");
    expect(checkText("Du wohne in Berlin", ["Du wohnst in Berlin."], "de").verdict).toBe("wrong");
    expect(checkText("Er sprecht Spanisch", ["Er spricht Spanisch."], "de").verdict).toBe("wrong");
  });
  it("rejects two typos and wrong word counts", () => {
    expect(checkText("Ich kome aus Deutchland", ["Ich komme aus Deutschland."], "de").verdict).toBe("wrong");
    expect(checkText("Ich komme Deutschland", ["Ich komme aus Deutschland."], "de").verdict).toBe("wrong");
    expect(checkText("", de, "de").verdict).toBe("wrong");
  });
});

describe("checkText (English)", () => {
  const acc = ["What is your name?", "What's your name?", "What are you called?"];
  it("accepts every listed translation", () => {
    for (const a of acc) expect(checkText(a, acc, "en").verdict).toBe("correct");
    expect(checkText("whats your name", acc, "en").verdict).toBe("correct");
  });
  it("accepts an unknown-word typo, rejects a real-word swap", () => {
    expect(checkText("What is your nmae", acc, "en").verdict).toBe("wrong"); // swap = 2 edits
    expect(checkText("What is your nam", acc, "en").verdict).toBe("typo");
    expect(checkText("What is my name", acc, "en").verdict).toBe("wrong");
  });
});

describe("grade", () => {
  const tilesEx: TilesEx = {
    kind: "tiles", key: "k", lektion: "L1", to: "en", prompt: "Wie heißt du?", tiles: [],
    answer: "What is your name?", accepted: ["What is your name?", "What's your name?"]
  };
  it("returns the matched alternative as the shown answer", () => {
    const r = grade(tilesEx, "What's your name");
    expect(r.ok).toBe(true);
    expect(r.correct).toBe("What's your name?");
  });
  it("shows the main answer when wrong", () => {
    const r = grade(tilesEx, "Who are you");
    expect(r.ok).toBe(false);
    expect(r.correct).toBe("What is your name?");
  });
  it("grades numbers by digits", () => {
    const ex = { kind: "listenNumber" as const, key: "n", lektion: "L2", n: 17, word: "siebzehn" };
    expect(grade(ex, "17").ok).toBe(true);
    expect(grade(ex, " 17 ").ok).toBe(true);
    expect(grade(ex, "70").ok).toBe(false);
  });
  it("gap answers carry the grammar reason", () => {
    const ex = { kind: "gap" as const, key: "g", lektion: "L1", text: "Ich ___ Anna.", options: ["heiße", "heißt", "heißen"], answer: "heiße", why: "ich → -e", en: "" };
    const r = grade(ex, "heißt");
    expect(r.ok).toBe(false);
    expect(r.why).toBe("ich → -e");
    expect(r.correct).toBe("Ich heiße Anna.");
  });
});

describe("speaking", () => {
  it("marks each word and passes at 75 %", () => {
    const { marks, score } = scoreSpeech("Ich komme aus Deutschland.", "ich komme aus deutschland");
    expect(marks.every((m) => m.ok)).toBe(true);
    expect(score).toBe(1);
  });
  it("tolerates small recognition slips and umlaut loss", () => {
    expect(scoreSpeech("Tschüss, bis morgen!", "tschuss bis morgen").score).toBe(1);
    expect(scoreSpeech("Ich wohne in Berlin.", "ich wohne in berlinn").score).toBe(1);
  });
  it("fails below the threshold", () => {
    const ex: SpeakEx = { kind: "speak", key: "s", lektion: "L1", de: "Ich komme aus Deutschland.", en: "" };
    const r = grade(ex, "ich komme"); // 2/4
    expect(r.score).toBe(0.5);
    expect(r.ok).toBe(false);
    expect(grade(ex, "ich komme aus").ok).toBe(3 / 4 >= SPEAK_PASS);
    expect(r.marks?.map((m) => m.ok)).toEqual([true, true, false, false]);
  });
});
