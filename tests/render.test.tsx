import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { lektionen } from "../src/content";
import { unitName } from "../src/content/names";
import { guides } from "../src/content/lessons";
import { GuideView } from "../src/ui/lesson/GuideView";
import { ALL_KINDS, type Exercise } from "../src/engine/exercises";
import { buildEchtDrill, buildSpeakDrill, buildStation, stationsOf } from "../src/engine/session";
import { ExerciseView } from "../src/ui/lesson/Exercises";
import { LessonScreen } from "../src/ui/lesson/LessonScreen";
import App from "../src/ui/App";
import { loadBank, type Bank } from "../src/content/bank";
import { buildReview, buildRound, type WordStates } from "../src/engine/words";
import { getProgress, resetProgress, setProgress } from "../src/state/store";

function everyExercise(): Exercise[] {
  return lektionen.flatMap((l) => [
    ...stationsOf(l).flatMap((s) => buildStation(l, s.kind, 11)),
    ...buildSpeakDrill(l, 1)
  ]).concat(buildEchtDrill(lektionen, 2));
}

let bank: Bank;
beforeAll(async () => {
  bank = await loadBank();
});
const draw = (ex: Exercise) => render(<ExerciseView ex={ex} value="" setValue={() => {}} result={null} onAuto={() => {}} onWrongTap={() => {}} />);

describe("every exercise type renders", () => {
  it("all kinds are built and have something to tap or type", () => {
    const byKind = new Map<string, Exercise>();
    const words = bank.level.a1.slice(100, 170);
    for (const e of [...everyExercise(), ...([1, 2, 3] as const).flatMap((r) => buildRound(bank, words, r, {}, 4).exercises)]) if (!byKind.has(e.kind)) byKind.set(e.kind, e);
    expect([...byKind.keys()].sort()).toEqual([...ALL_KINDS].sort());
    for (const ex of byKind.values()) {
      const { container, unmount } = draw(ex);
      expect(container.querySelector("button, input, textarea"), ex.kind).not.toBeNull();
      unmount();
    }
  });
  it("the first and last unit of each level render completely", () => {
    for (const id of ["L1", "L4", "L24", "A2.1", "A2.14", "B1.1", "B1.14", "B2.1", "B2.10"]) {
      const l = lektionen.find((x) => x.id === id)!;
      for (const s of stationsOf(l)) for (const ex of buildStation(l, s.kind, 11)) draw(ex).unmount();
    }
  });
});

describe("lesson flow", () => {
  it("check → feedback → end screen", () => {
    const gap = buildStation(lektionen[0], "grammar", 1).find((e) => e.kind === "gap")!;
    if (gap.kind !== "gap") throw new Error();
    render(
      <LessonScreen
        spec={{ title: "Test", kind: "station", exercises: [gap] }}
        onClose={() => {}}
        onFinish={() => ({ xp: 15, streak: 1 })}
      />
    );
    fireEvent.click(screen.getByRole("radio", { name: new RegExp(`^\\d${gap.answer}$`) }));
    fireEvent.click(screen.getByText("Check"));
    expect(screen.getByText("Correct!")).toBeTruthy();
    fireEvent.click(screen.getByText("Continue"));
    expect(screen.getByText("Perfect!")).toBeTruthy();
    expect(screen.getByText("+15")).toBeTruthy();
  });

  it("a wrong answer comes back at the end", () => {
    const gap = buildStation(lektionen[0], "grammar", 1).find((e) => e.kind === "gap")!;
    if (gap.kind !== "gap") throw new Error();
    const wrong = gap.options.find((o) => o !== gap.answer)!;
    render(
      <LessonScreen spec={{ title: "Test", kind: "practice", exercises: [gap] }} onClose={() => {}} onFinish={() => ({ xp: 10, streak: 1 })} />
    );
    fireEvent.click(screen.getByRole("radio", { name: new RegExp(`^\\d${wrong}$`) }));
    fireEvent.click(screen.getByText("Check"));
    expect(screen.getByText("Not quite.")).toBeTruthy();
    expect(screen.getByText(gap.why)).toBeTruthy();
    fireEvent.click(screen.getByText("Continue"));
    // same question again
    expect(screen.getByText("Fill the gap")).toBeTruthy();
  });
});

describe("guided grammar", () => {
  it("every lesson can be walked from the first idea to the rules", () => {
    for (const [unit, guide] of Object.entries(guides)) {
      let done = false;
      const { unmount } = render(<GuideView unit={unit} guide={guide} onProgress={() => {}} onDone={() => (done = true)} />);
      for (const s of guide.steps) {
        expect(screen.getByRole("heading").textContent).toBe(s.h);
        fireEvent.click(screen.getByText("Got it"));
        fireEvent.click(screen.getAllByRole("radio").find((r) => r.textContent!.slice(1) === s.q.options[0])!);
        expect(screen.getByText("Right!")).toBeTruthy();
        fireEvent.click(screen.getByText("Continue"));
      }
      for (const b of screen.getAllByRole("listitem")) fireEvent.click(b.querySelector("button")!);
      fireEvent.click(screen.getByText(/Let's practise/));
      expect(done, unit).toBe(true);
      unmount();
    }
  });
});

describe("word session", () => {
  beforeEach(() => resetProgress());

  it("meets words, commits them, and offers 'I memorized this' only from the second time on", () => {
    const w = bank.byId.get("Tisch")!;
    const states: WordStates = {};
    const s1 = buildRound(bank, [w], 1, states, 3);
    const { unmount } = render(<LessonScreen spec={{ title: "R1", kind: "words", exercises: s1.exercises, words: s1 }} onClose={() => {}} onFinish={() => ({ xp: 10, streak: 1 })} />);
    expect(screen.getByText("New word")).toBeTruthy();
    expect(screen.queryByText(/I memorized this/)).toBeNull();
    unmount();

    setProgress((p) => ({ ...p, words: { Tisch: [1, 1, 0, 0, 0, 0] } }));
    const s2 = buildReview(bank, ["Tisch"], getProgress().words, [], 3);
    render(<LessonScreen spec={{ title: "Review", kind: "words", exercises: s2.exercises, words: s2 }} onClose={() => {}} onFinish={() => ({ xp: 10, streak: 1 })} />);
    fireEvent.click(screen.getByText(/I memorized this/));
    expect(getProgress().words.Tisch[4]).toBe(1);
    expect(screen.getByText("Perfect!")).toBeTruthy();
  });
});

describe("app shell", () => {
  beforeEach(() => resetProgress());

  it("asks where you are, then shows the plan and all tabs", async () => {
    render(<App />);
    fireEvent.click(screen.getByText("I finished A1.1"));
    expect(await screen.findByText("Your plan today")).toBeTruthy();
    expect(getProgress().settings.startAt).toBe("L13");
    expect(Object.keys(getProgress().words).length).toBeGreaterThan(500);
    const tabs = screen.getByRole("navigation").querySelectorAll("button");
    expect(tabs.length).toBe(5);
    fireEvent.click(tabs[1]);
    expect(screen.getByText(unitName(lektionen[12]).en)).toBeTruthy();
    fireEvent.click(tabs[2]);
    expect(screen.getByRole("heading", { name: "Words" })).toBeTruthy();
    fireEvent.click(tabs[3]);
    expect(screen.getByRole("heading", { name: "Talk" })).toBeTruthy();
    fireEvent.click(tabs[4]);
    expect(screen.getByRole("heading", { name: "Grammar" })).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Settings"));
    expect(screen.getByRole("heading", { name: "Settings" })).toBeTruthy();
  });
});
