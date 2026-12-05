import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { lektionen } from "../src/content";
import { ALL_KINDS, type Exercise } from "../src/engine/exercises";
import { buildEchtDrill, buildSpeakDrill, buildStation, STATIONS } from "../src/engine/session";
import { ExerciseView } from "../src/ui/lesson/Exercises";
import { LessonScreen } from "../src/ui/lesson/LessonScreen";
import App from "../src/ui/App";

function everyExercise(): Exercise[] {
  return lektionen.flatMap((l) => [
    ...STATIONS.flatMap((s) => buildStation(l, s.kind, 11)),
    ...buildSpeakDrill(l, 1)
  ]).concat(buildEchtDrill(lektionen, 2));
}

describe("every exercise type renders", () => {
  const all = everyExercise();
  const byKind = new Map<string, Exercise>();
  for (const e of all) if (!byKind.has(e.kind)) byKind.set(e.kind, e);

  it("the built sessions contain all 11 kinds", () => {
    expect([...byKind.keys()].sort()).toEqual([...ALL_KINDS].sort());
  });

  for (const kind of ALL_KINDS) {
    it(`renders ${kind}`, () => {
      const ex = byKind.get(kind)!;
      const { container } = render(
        <ExerciseView ex={ex} value="" setValue={() => {}} result={null} onAuto={() => {}} onWrongTap={() => {}} />
      );
      // something to interact with: a button, a field, or both
      expect(container.querySelector("button, input, textarea")).not.toBeNull();
    });
  }

  it("renders every built exercise without crashing", () => {
    for (const ex of all) {
      const { unmount } = render(
        <ExerciseView ex={ex} value="" setValue={() => {}} result={null} onAuto={() => {}} onWrongTap={() => {}} />
      );
      unmount();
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
    fireEvent.click(screen.getByText("Prüfen"));
    expect(screen.getByText("Richtig!")).toBeTruthy();
    fireEvent.click(screen.getByText("Weiter"));
    expect(screen.getByText("Perfekt!")).toBeTruthy();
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
    fireEvent.click(screen.getByText("Prüfen"));
    expect(screen.getByText("Nicht ganz.")).toBeTruthy();
    expect(screen.getByText(gap.why)).toBeTruthy();
    fireEvent.click(screen.getByText("Weiter"));
    // same question again
    expect(screen.getByText("Fill the gap")).toBeTruthy();
  });
});

describe("app shell", () => {
  it("renders the map and all tabs", () => {
    render(<App />);
    expect(screen.getByText(/Lektion 1 · Hallo! Wer bist du\?/)).toBeTruthy();
    expect(screen.getAllByText(/Coming soon/).length).toBe(9);
    expect(screen.getByText("B2")).toBeTruthy();
  });
  it("switches tabs", () => {
    render(<App />);
    const nav = screen.getByRole("navigation");
    fireEvent.click(nav.querySelectorAll("button")[1]);
    expect(screen.getByRole("heading", { name: "Sprechen" })).toBeTruthy();
    fireEvent.click(nav.querySelectorAll("button")[2]);
    expect(screen.getByRole("heading", { name: "Echt Deutsch" })).toBeTruthy();
    fireEvent.click(nav.querySelectorAll("button")[3]);
    expect(screen.getByRole("heading", { name: "Grammatik" })).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Settings"));
    expect(screen.getByRole("heading", { name: "Settings" })).toBeTruthy();
  });
});
