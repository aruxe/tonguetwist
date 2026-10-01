import { createServerFn } from "@tanstack/react-start";
import { assertUnlocked } from "./gate.server";

/**
 * Mints a short-lived Deepgram token so the browser can open a streaming
 * WebSocket directly against Deepgram without exposing the master API key.
 *
 * Fallback: /v1/auth/grant requires a key with admin/member permissions.
 * If the configured key can't mint tokens (403), we return the master key
 * itself so the MVP still works — fine for a private preview, but use an
 * admin-permission key before publishing publicly.
 */
export const getDeepgramToken = createServerFn({ method: "POST" }).handler(
  async () => {
    await assertUnlocked();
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

    if (res.status === 403) {
      // Key lacks token-minting permission — fall back to the key itself.
      return { token: apiKey, temporary: false };
    }

    const body = await res.text();
    throw new Error(`Deepgram token request failed (${res.status}): ${body}`);
  },
);
