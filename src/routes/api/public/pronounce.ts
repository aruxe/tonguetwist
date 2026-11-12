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
        if (Number(request.headers.get("Content-Length") ?? 0) > 1024) {
          return Response.json({ error: "Invalid word" }, { status: 400 });
        }
        let text: unknown;
        try {
          const body = await request.text();
          if (body.length > 1024) throw new Error("Body too large");
          const data: unknown = JSON.parse(body);
          text = data && typeof data === "object" && "text" in data ? data.text : null;
        } catch {
          return Response.json({ error: "Invalid word" }, { status: 400 });
        }
        if (typeof text !== "string" || text.length > 100 || !/^[\p{L}\p{N}]+(?:['’‘.\-‐‑–][\p{L}\p{N}]+)*$/u.test(text)) {
          return Response.json({ error: "Invalid word" }, { status: 400 });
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
            signal: AbortSignal.timeout(15000),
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