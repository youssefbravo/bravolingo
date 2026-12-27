import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { FREE_TOPICS, partial } from "../src/ai/coach";
import { setKeys } from "../src/ai/keys";
import { lektionen } from "../src/content";
import { exportJson } from "../src/state/store";
import { TalkScreen } from "../src/ui/talk/TalkScreen";

/** A streamed Messages API answer, sent in small pieces. */
function sse(json: unknown, stop = "end_turn") {
  const text = JSON.stringify(json);
  const ev = (type: string, d: object) => `event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`;
  const parts = text.match(/[\s\S]{1,9}/g)!;
  const body = ev("message_start", { message: { id: "m", type: "message", role: "assistant", model: "x", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } }) +
    ev("content_block_start", { index: 0, content_block: { type: "thinking", thinking: "", signature: "" } }) +
    ev("content_block_delta", { index: 0, delta: { type: "signature_delta", signature: "sig" } }) + ev("content_block_stop", { index: 0 }) +
    ev("content_block_start", { index: 1, content_block: { type: "text", text: "" } }) +
    parts.map((t) => ev("content_block_delta", { index: 1, delta: { type: "text_delta", text: t } })).join("") +
    ev("content_block_stop", { index: 1 }) + ev("message_delta", { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 9 } }) + ev("message_stop", {});
  return new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } });
}
const turn = (reply: string, o = {}) => ({ reply, reply_en: "EN " + reply, verdict: "perfect", better: "", why: "", ideas: [{ de: "Ja, gern.", en: "Yes, gladly." }], goal_reached: false, ...o });

describe("reading an answer while it is written", () => {
  it("shows the reply so far, with quotes and umlauts", () => {
    expect(partial('{"rep', "reply")).toBeNull();
    expect(partial('{"reply": "Schö', "reply")).toEqual({ text: "Schö", done: false });
    expect(partial('{"reply": "Sag \\"Hallo\\"\\u00', "reply")).toEqual({ text: 'Sag "Hallo"', done: false });
    expect(partial('{"reply":"Gut!","reply_en":"Go', "reply")).toEqual({ text: "Gut!", done: true });
  });
});

describe("a talk", () => {
  beforeEach(() => {
    setKeys({ claude: "test-key-only", voice: "none", model: "claude-opus-5-6" });
    // As in newer browsers: this once blanked the whole app.
    Element.prototype.scrollIntoView = vi.fn(() => Promise.resolve()) as unknown as Element["scrollIntoView"];
  });

  it("opens, corrects, sends the history back unchanged and ends with a verdict", async () => {
    const answers = [
      sse(turn("Hallo! Wie war dein Tag?", { verdict: "start" })),
      sse(turn("Schön! Was hast du gemacht?", { verdict: "okay", better: "Ich habe gearbeitet.", why: "The past form goes last." })),
      sse(turn("Toll!")), sse(turn("Bis bald!", { goal_reached: true })),
      sse({ verdict: "good", headline: "You are okay!", summary: "Nice work.", good: ["You asked back."], fixes: [{ said: "Ich habe arbeiten", better: "Ich habe gearbeitet.", why: "Past form." }], words: [{ de: "der Feierabend", en: "end of work" }] })
    ];
    const bodies: { messages: { role: string; content: unknown }[]; output_config: { effort: string }; fallbacks: unknown }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      if (!String(url).includes("api.anthropic.com")) return new Response("", { status: 404 });
      bodies.push(JSON.parse(String(init!.body)));
      return answers.shift()!;
    }));
    const onDone = vi.fn(() => ({ xp: 20 }));
    render(<TalkScreen topic={FREE_TOPICS[0]} unit={lektionen[12]} onClose={() => {}} onDone={onDone} />);
    const box = screen.getByLabelText("Your answer");
    const said = ["Ich habe arbeiten", "Ich habe gekocht.", "Tschüss!"];
    const heard = ["Tag?", "gemacht?", "Toll!", "bald!"];
    await screen.findByText(heard[0], {}, { timeout: 5000 });
    for (const [i, t] of said.entries()) {
      await screen.findAllByText("In English");
      await waitFor(() => expect(screen.getAllByText("In English").length).toBe(i + 1));
      fireEvent.change(box, { target: { value: t } });
      fireEvent.click(screen.getByText("Send"));
      await screen.findByText(heard[i + 1]);
    }
    expect(screen.getByText("Okay, but better:")).toBeTruthy();
    expect(screen.getByText("The past form goes last.")).toBeTruthy();
    await screen.findByText(/You did your job/);
    fireEvent.click(screen.getByText("Finish"));
    expect(await screen.findByText("You are okay!")).toBeTruthy();
    expect(onDone).toHaveBeenCalledOnce();

    expect(bodies.length).toBe(5);
    for (let i = 1; i < bodies.length; i++) {
      const before = bodies[i - 1].messages;
      expect(bodies[i].messages.slice(0, before.length)).toEqual(before);
    }
    expect(bodies[1].messages[1].content).toMatchObject([{ type: "thinking", signature: "sig" }, { type: "text" }]);
    expect(bodies[0].output_config.effort).toBe("low");
    expect(bodies[0].fallbacks).toBe("default");
    vi.unstubAllGlobals();
  });

  it("a rejected key says so and keeps the talk open", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ type: "error", error: { type: "authentication_error", message: "no" } }), { status: 401, headers: { "content-type": "application/json" } })));
    render(<TalkScreen topic={FREE_TOPICS[1]} unit={lektionen[0]} onClose={() => {}} onDone={() => ({ xp: 0 })} />);
    expect(await screen.findByText(/didn't accept the key/)).toBeTruthy();
    expect(screen.getByText("Try again")).toBeTruthy();
    vi.unstubAllGlobals();
  });

  it("the key never ends up in a backup", () => {
    expect(exportJson()).not.toContain("test-key-only");
  });
});
