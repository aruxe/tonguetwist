import { createServerFn } from "@tanstack/react-start";
import { assertUnlocked } from "./gate.server";

export interface RemoteText {
  author: string;
  text: string;
}

/** Fetches a random text (id 1–790) from the TypeRacer API. Retries a few times on missing ids. */
export const getRandomTypeRacerText = createServerFn({ method: "POST" })
  .inputValidator((input: { excludeText?: string | undefined } | undefined) => input ?? {})
  .handler(async ({ data }): Promise<RemoteText> => {
    await assertUnlocked();
    const auth = process.env["TYPERACER_AUTH"];
    if (!auth) throw new Error("TypeRacer access is not configured.");
    for (let attempt = 0; attempt < 5; attempt++) {
      const id = Math.floor(Math.random() * 790) + 1;
      try {
        const res = await fetch(`https://data.typeracer.com/api/v1/texts/${id}`, {
          headers: { Authorization: `Basic ${auth}` },
        });
        if (!res.ok) continue;
        const json = (await res.json()) as {
          success?: boolean;
          data?: { author?: string | null; title?: string | null; text?: string };
        };
        const text = json.data?.text?.trim();
        if (!json.success || !text || text === data.excludeText) continue;
        const author = json.data?.author || json.data?.title || "Unknown";
        return { author, text };
      } catch {
        /* try another id */
      }
    }
    throw new Error("Could not fetch a TypeRacer text.");
  });
