import quotesData from "./quotes.json";
import tongueTwistersData from "./tongue-twisters.json";

export interface Quote {
  author: string;
  text: string;
}

export type TextSource = "typeracer" | "quotes" | "twisters";

export const TEXT_SOURCES: { id: TextSource; label: string }[] = [
  { id: "typeracer", label: "TypeRacer texts" },
  { id: "quotes", label: "Quotes" },
  { id: "twisters", label: "Tongue twisters" },
];

export const QUOTES = [...(quotesData as Quote[])];

export const TONGUE_TWISTERS: Quote[] = (tongueTwistersData as string[]).map(
  (text) => ({ author: "Tongue twister", text }),
);

export function pickRandomQuote(exclude?: Quote): Quote {
  return pickFrom(QUOTES, exclude);
}

export function pickFrom(pool: Quote[], exclude?: Quote): Quote {
  for (let i = 0; i < 10; i++) {
    const q = pool[Math.floor(Math.random() * pool.length)];
    if (q && (!exclude || q.text !== exclude.text)) return q;
  }
  return pool[0] ?? { author: "Unknown", text: "Red lorry, yellow lorry." };
}
