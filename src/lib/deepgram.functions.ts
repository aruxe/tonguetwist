import { createServerFn } from "@tanstack/react-start";

/**
 * Mints a short-lived Deepgram token so the browser can open a streaming
 * WebSocket directly against Deepgram without exposing the master API key.
 */
export const getDeepgramToken = createServerFn({ method: "POST" }).handler(
  async () => {
    const apiKey = process.env["DEEPGRAM_API_KEY"];
    if (!apiKey) {
      throw new Error(
        "Deepgram is not configured yet. Add your DEEPGRAM_API_KEY in the project secrets.",
      );
    }

    const res = await fetch("https://api.deepgram.com/v1/auth/grant", {
      method: "POST",
      headers: {
        Authorization: `Token ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ttl_seconds: 900 }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Deepgram token request failed (${res.status}): ${body}`);
    }

    const data = (await res.json()) as { access_token: string };
    return { token: data.access_token };
  },
);
