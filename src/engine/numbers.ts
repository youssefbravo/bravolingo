const SMALL = [
  "null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn",
  "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn"
];
const TENS = ["", "", "zwanzig", "dreißig", "vierzig", "fünfzig", "sechzig", "siebzig", "achtzig", "neunzig"];

/** 0 to 999,999 in German. `inner`: before hundert, tausend or und, eins is ein. */
export function numberWord(n: number, inner = false): string {
  if (n === 1 && inner) return "ein";
  if (n < 20) return SMALL[n];
  if (n < 100) return (n % 10 ? `${numberWord(n % 10, true)}und` : "") + TENS[Math.floor(n / 10)];
  const [unit, name] = n < 1000 ? [100, "hundert"] : [1000, "tausend"];
  return numberWord(Math.floor(n / unit), true) + name + (n % unit ? numberWord(n % unit) : "");
}
export const NUMBER_WORDS = Array.from({ length: 101 }, (_, i) => numberWord(i));
