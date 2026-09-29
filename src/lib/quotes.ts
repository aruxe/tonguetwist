import quotesData from "./quotes.json";
// Tongue twisters set aside while testing the TypeRacer API source.
// import tongueTwistersData from "./tongue-twisters.json";

export interface Quote {
  author: string;
  text: string;
}

export const QUOTES = [...(quotesData as Quote[])];

export function pickRandomQuote(exclude?: Quote): Quote {
  for (let i = 0; i < 10; i++) {
    const q = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    if (q && (!exclude || q.text !== exclude.text)) return q;
  }
  return QUOTES[0] ?? { author: "Unknown", text: "Red lorry, yellow lorry." };
}
