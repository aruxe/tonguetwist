import { createServerFn } from "@tanstack/react-start";

/**
 * Mints a short-lived Deepgram token so the browser can open a streaming
 * WebSocket directly against Deepgram without exposing the master API key.
 *
 * The configured key must have token-minting permissions. Never expose the
 * master API key, including when the provider refuses to mint a token.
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

    if (res.ok) {
      const data = (await res.json()) as { access_token: string };
      return { token: data.access_token, temporary: true };
    }

    const detail = (await res.text().catch(() => "")).slice(0, 300);
    console.error("Deepgram token grant failed", res.status, detail);

    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `Speech recognition is unavailable (Deepgram ${res.status}): ${detail || "the key was refused"}`,
      );
    }

    throw new Error("Speech recognition is temporarily unavailable. Please try again.");
  },
);
