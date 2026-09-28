import quotesData from "./quotes.json";

export interface Quote {
  author: string;
  text: string;
}

export const QUOTES = quotesData as Quote[];

export function pickRandomQuote(exclude?: Quote): Quote {
  for (let i = 0; i < 10; i++) {
    const q = QUOTES[Math.floor(Math.random() * QUOTES.length)]!;
    if (!exclude || q.text !== exclude.text) return q;
  }
  return QUOTES[0]!;
}
