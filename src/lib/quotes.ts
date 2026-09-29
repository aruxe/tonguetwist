import quotesData from "./quotes.json";
import tongueTwistersData from "./tongue-twisters.json";

export interface Quote {
  author: string;
  text: string;
}

const tongueTwisters: Quote[] = tongueTwistersData.map((text) => ({
  author: "Tongue twister",
  text,
}));

export const QUOTES = [...(quotesData as Quote[]), ...tongueTwisters];

export function pickRandomQuote(exclude?: Quote): Quote {
  for (let i = 0; i < 10; i++) {
    const q = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    if (q && (!exclude || q.text !== exclude.text)) return q;
  }
  return QUOTES[0] ?? { author: "Tongue twister", text: "Red lorry, yellow lorry." };
}
