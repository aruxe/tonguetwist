import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/pronounce")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // This public game endpoint accepts only requests from its own site.
        const origin = request.headers.get("Origin");
        if (!origin || origin !== new URL(request.url).origin) {
          return Response.json({ error: "Forbidden" }, { status: 403 });
        }
        if (Number(request.headers.get("Content-Length") ?? 0) > 16000) {
          return Response.json({ error: "Invalid text" }, { status: 400 });
        }
        let text: unknown;
        let mode: unknown;
        try {
          const body = await request.text();
          if (body.length > 16000) throw new Error("Body too large");
          const data: unknown = JSON.parse(body);
          text = data && typeof data === "object" && "text" in data ? data.text : null;
          mode = data && typeof data === "object" && "mode" in data ? data.mode : "word";
        } catch {
          return Response.json({ error: "Invalid text" }, { status: 400 });
        }
        if (typeof text !== "string" || (mode !== "word" && mode !== "twister")) {
          return Response.json({ error: "Invalid text" }, { status: 400 });
        }
        const valid = mode === "twister"
          ? text.length <= 2000 && /[\p{L}\p{N}]/u.test(text) && !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(text)
          : text.length <= 100 && /^[\p{L}\p{N}]+(?:['’‘.\-‐‑–][\p{L}\p{N}]+)*$/u.test(text);
        if (!valid) {
          return Response.json({ error: "Invalid text" }, { status: 400 });
        }

        const apiKey = process.env["DEEPGRAM_API_KEY"];
        if (!apiKey) {
          return Response.json({ error: "Pronunciation unavailable" }, { status: 503 });
        }
        try {
          const response = await fetch("https://api.deepgram.com/v1/speak?model=aura-2-thalia-en", {
            method: "POST",
            headers: {
              Authorization: `Token ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ text }),
            signal: AbortSignal.timeout(30000),
          });
          if (!response.ok) {
            console.error("Deepgram pronunciation failed", response.status);
            return Response.json({ error: "Pronunciation unavailable" }, { status: 502 });
          }
          return new Response(response.body, {
            headers: {
              "Content-Type": response.headers.get("Content-Type") ?? "audio/wav",
              "Cache-Control": "no-store",
              "X-Content-Type-Options": "nosniff",
            },
          });
        } catch {
          return Response.json({ error: "Pronunciation unavailable" }, { status: 502 });
        }
      },
    },
  },
});