/* Guided grammar lessons (compiled by `npm run lessons`). */
import type { Pair } from "./types";
import { deep } from "./deep";
import raw from "./lessons.json";

export interface GuideQuestion { q: string; options: string[]; why: string }
export interface GuideStep { h: string; text: string; ex: Pair[]; q: GuideQuestion }
export interface Guide { title: string; steps: GuideStep[]; rules: string[]; trick: string }

export const guides: Record<string, Guide> = Object.fromEntries(Object.entries(raw as unknown as Record<string, Guide>).map(([id, g]) => {
  const d = deep[id];
  return [id, d ? { ...g, steps: [...g.steps, ...d.steps], rules: [...g.rules, ...d.rules] } : g];
}));
/** The recorded explanation of a step. */
export const narrationKey = (unit: string, step: number) => `lesson ${unit} ${step}`;
/** Example text without marks, arrows or notes, ready to be spoken. */
export const spoken = (de: string) => de.replace(/\*/g, "").replace(/\s*\(.*?\)/g, "").replace(/\s*[→+=]\s*/g, ", ").replace(/\.\.\./g, "").replace(/\s+/g, " ").trim();
