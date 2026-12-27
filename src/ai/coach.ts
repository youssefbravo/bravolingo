/* The talk partner and teacher: Claude, called straight from the phone with
   the learner's own key. */
import type Anthropic from "@anthropic-ai/sdk";
import type { Lektion } from "../content/types";
import { getKeys } from "./keys";

type Msg = Anthropic.Beta.BetaMessageParam;
type Reply = Anthropic.Beta.BetaMessage;

/* ---------- topics ---------- */

export interface Topic { id: string; pic: string; title: string; who: string; scene: string; goal: string }

export const FREE_TOPICS: Topic[] = [
  { id: "t-day", pic: "☕", title: "How was your day?", who: "a friendly flatmate", scene: "You sit in the kitchen after work and chat about today", goal: "Tell three things you did today and ask one question back" },
  { id: "t-weekend", pic: "🎡", title: "Plans for the weekend", who: "a friend", scene: "You text about what to do on Saturday", goal: "Agree on what, when and where" },
  { id: "t-doctor", pic: "🩺", title: "At the doctor", who: "a doctor", scene: "You are in the doctor's room and don't feel well", goal: "Say what hurts, since when, and ask what to do" },
  { id: "t-flat", pic: "🏠", title: "Looking at a flat", who: "a landlord", scene: "You are viewing a flat in Berlin", goal: "Ask about rent, size and moving in, and say who you are" },
  { id: "t-job", pic: "💼", title: "Job interview", who: "a boss", scene: "You are in an interview for a job you want", goal: "Introduce yourself, say what you can do and ask one question" },
  { id: "t-party", pic: "🎉", title: "Meeting new people", who: "a guest at a party", scene: "You are at a birthday party and know nobody", goal: "Get to know the other person and find one thing you both like" },
  { id: "t-office", pic: "🗂️", title: "At the office for papers", who: "an official at the Bürgeramt", scene: "You have an appointment to register your address", goal: "Say what you need and answer the questions" },
  { id: "t-free", pic: "💬", title: "Talk about anything", who: "a patient friend", scene: "You are having a coffee together, any topic is fine", goal: "Keep the conversation going for ten sentences" }
];

/* ---------- shapes ---------- */

export interface Turn {
  reply: string;
  reply_en: string;
  verdict: "start" | "perfect" | "okay" | "wrong";
  better: string;
  why: string;
  ideas: { de: string; en: string }[];
  goal_reached: boolean;
}
export interface Report {
  verdict: "great" | "good" | "again";
  headline: string;
  summary: string;
  good: string[];
  fixes: { said: string; better: string; why: string }[];
  words: { de: string; en: string }[];
}
const str = { type: "string" };
const obj = (properties: Record<string, unknown>) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const list = (items: unknown) => ({ type: "array", items });
// "reply" comes first so it can be shown and spoken while the rest is still being written.
const TURN = obj({
  reply: str, reply_en: str, verdict: { type: "string", enum: ["start", "perfect", "okay", "wrong"] },
  better: str, why: str, ideas: list(obj({ de: str, en: str })), goal_reached: { type: "boolean" }
});
const REPORT = obj({
  verdict: { type: "string", enum: ["great", "good", "again"] }, headline: str, summary: str,
  good: list(str), fixes: list(obj({ said: str, better: str, why: str })), words: list(obj({ de: str, en: str }))
});

const LEVEL: Record<string, string> = {
  "A1.1": "A1, first half. Present tense, very common words, sentences of at most 7 words, one short question at a time.",
  "A1.2": "A1, second half. Short sentences of at most 9 words, common words, simple past with haben and sein is fine.",
  A2: "A2. Everyday words, sentences up to 12 words, weil and dass are fine.",
  B1: "B1. Normal everyday German at a calm pace, two or three sentences.",
  B2: "B2. Natural German as between adults, with opinions, idioms and particles."
};

export function talkPrompt(t: Topic, unit: Lektion): string {
  return `You are the conversation partner and German teacher in Bravolingo, an app for one learner in Berlin whose explanations language is English.

You play: ${t.who}. Scene: ${t.scene}. The learner's goal: ${t.goal}.
Learner's level: ${LEVEL[unit.level]} They are now studying "${unit.grammar.title}", so give them natural chances to use it.

Each turn, fill the fields:
- reply: what your character says, in natural spoken German at that level. React to what the learner said, then move the scene forward, usually with one question. Never correct the learner inside the reply.
- reply_en: a natural English translation of reply.
- verdict: judge the learner's last message. "perfect" when a German would say it like that, "okay" when it is understandable with a small mistake, "wrong" when it is hard to understand, breaks an important rule or is not German. "start" only for your opening line.
- better: the sentence as a German would say it. Keep the learner's meaning. Empty when verdict is "perfect" or "start". If they wrote English, give the German for it.
- why: one or two short sentences in simple English naming the rule behind the most important mistake. No grammar jargon without a plain explanation. Empty when better is empty.
- ideas: two different short answers the learner could give next, at their level, with English.
- goal_reached: true once the learner has done what the goal asks.

The learner's text usually comes from speech recognition. Ignore missing punctuation, capital letters and ß or umlaut spelling. You only see text, so never judge pronunciation. Be honest: don't call something perfect when it has a mistake, and don't invent mistakes.`;
}

/* ---------- calling Claude ---------- */

export class CoachError extends Error {}

let sdk: Promise<typeof import("@anthropic-ai/sdk")> | null = null;
const load = () => (sdk ??= import("@anthropic-ai/sdk").catch((e: unknown) => {
  sdk = null;
  throw e;
}));

/** The value of a string field in JSON that is still being written. */
export function partial(json: string, field: string): { text: string; done: boolean } | null {
  const m = new RegExp(`"${field}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)("?)`, "s").exec(json);
  if (!m) return null;
  try {
    return { text: JSON.parse(`"${m[1].replace(/\\(u[\da-f]{0,3})?$/i, "")}"`) as string, done: m[2] === '"' };
  } catch {
    return null;
  }
}

async function call(o: { system: string; messages: Msg[]; schema?: object; onText?: (all: string) => void; signal?: AbortSignal; max?: number }): Promise<{ msg: Reply; text: string }> {
  const { claude, model } = getKeys();
  if (!claude) throw new CoachError("Add your Claude key in Settings first.");
  let lib: typeof import("@anthropic-ai/sdk");
  try {
    lib = await load();
  } catch {
    throw new CoachError("No connection. The talk partner needs the internet.");
  }
  const A = lib.default;
  const client = new A({ apiKey: claude, dangerouslyAllowBrowser: true });
  const haiku = model.startsWith("claude-haiku");
  try {
    for (let tries = 0; ; tries++) {
      const stream = client.beta.messages.stream({
        model, max_tokens: o.max ?? 4000, system: o.system, messages: o.messages,
        cache_control: { type: "ephemeral" },
        output_config: { effort: "low", ...(o.schema ? { format: { type: "json_schema" as const, schema: o.schema as Record<string, unknown> } } : {}) },
        // If the model declines a harmless request, a second model answers instead.
        ...(haiku ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const })
      }, { signal: o.signal });
      if (o.onText) stream.on("text", (_d: string, all: string) => o.onText!(all));
      const msg = await stream.finalMessage();
      const stop = msg.stop_reason as string;
      if (stop === "schema_enforcement_failed" && tries < 1) continue;
      if (stop === "refusal") throw new CoachError("The coach can't answer that one. Try saying something else.");
      if (stop === "max_tokens" || stop === "schema_enforcement_failed") throw new CoachError("The answer got cut off. Please try again.");
      return { msg, text: msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("") };
    }
  } catch (e) {
    if (e instanceof CoachError || o.signal?.aborted) throw e;
    if (e instanceof A.AuthenticationError) throw new CoachError("Claude didn't accept the key. Check it in Settings.");
    if (e instanceof A.RateLimitError) throw new CoachError("Too many messages at once. Wait a moment and try again.");
    if (e instanceof A.APIConnectionError) throw new CoachError("No connection. The talk partner needs the internet.");
    if (e instanceof A.APIError) throw new CoachError(/credit/i.test(e.message) ? "Your Claude account has no credit left. Add some in the Claude Console." : `Claude has a problem right now${e.status ? ` (${e.status})` : ""}. Try again in a minute.`);
    throw new CoachError("Something went wrong. Please try again.");
  }
}

function read<T>(text: string): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new CoachError("The answer got cut off. Please try again.");
  }
}

/** One talk. The history only ever grows, and Claude's answers go back unchanged. */
export class Talk {
  private history: Msg[] = [];
  private system: string;
  constructor(readonly topic: Topic, unit: Lektion) {
    this.system = talkPrompt(topic, unit);
  }

  async say(text: string | null, onReply?: (r: { text: string; done: boolean }) => void, signal?: AbortSignal): Promise<Turn> {
    const user: Msg = { role: "user", content: text ?? "(The learner has just arrived. Open the scene with your first line.)" };
    const { msg, text: out } = await call({
      system: this.system, messages: [...this.history, user], schema: TURN, signal,
      onText: (all) => {
        const r = partial(all, "reply");
        if (r) onReply?.(r);
      }
    });
    const turn = read<Turn>(out);
    this.history.push(user, { role: "assistant", content: msg.content as Anthropic.Beta.BetaContentBlockParam[] });
    return turn;
  }

  async report(signal?: AbortSignal): Promise<Report> {
    const { text } = await call({
      system: this.system, signal, schema: REPORT,
      messages: [...this.history, {
        role: "user",
        content: `The conversation is over. Now speak as the teacher and judge the learner's German in this talk, in simple, warm and honest English.
verdict: "great" when they reached the goal with few mistakes, "good" when it worked but had mistakes, "again" when they should repeat this topic.
headline: at most 6 words. summary: two sentences saying whether they are okay at this level and what to work on next.
good: up to 3 specific things they did well, quoting their German. fixes: up to 4 of their most important mistakes with their own words in "said". words: up to 6 useful German words or phrases from this topic to keep, nouns with article.`
      }]
    });
    return read<Report>(text);
  }
}

/** A plain-English explanation of one thing on the screen. */
export async function explain(about: string, chat: { q: string; a: string }[], q: string, onText: (t: string) => void, signal?: AbortSignal): Promise<string> {
  const messages: Msg[] = [
    ...chat.flatMap((c): Msg[] => [{ role: "user", content: c.q }, { role: "assistant", content: c.a }]),
    { role: "user", content: q }
  ];
  const { text } = await call({
    system: `You are Bravo, a friendly German teacher for a beginner who speaks English. Explain in very simple English, as if talking to a friend. At most 90 words. Start with the point. Use one everyday comparison if it helps, then two short German examples with English. Put German words in *stars*. No headings, no lists, no other formatting.

What the learner is looking at:
${about}`,
    messages, onText, signal, max: 2000
  });
  return text;
}
