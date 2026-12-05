/* Article colors: der blue, die pink, das green (plural die gets its own). */
export type Gender = "der" | "die" | "das" | "pl";

/** Gender of a noun phrase that starts with a lowercase article ("die Mutter").
    Sentences ("Das ist Maria") start uppercase and are left alone. */
export function genderOf(de: string, en?: string): Gender | null {
  const m = /^(der|die|das) \S/.exec(de);
  if (!m) return null;
  const art = m[1] as Gender;
  if (art === "die") {
    if (/\(plural\)/i.test(de)) return "pl";
    if (en && /^the [a-z]+s$/i.test(en.trim()) && !/(ss|is|us)$/i.test(en.trim())) return "pl";
  }
  return art;
}
