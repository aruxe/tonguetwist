import { createServerFn } from "@tanstack/react-start";
import { assertUnlocked } from "./gate.server";

export interface RemoteText {
  author: string;
  text: string;
}

const TOTAL = 790;

type ApiData = {
  author?: string | null;
  contributor?: string | null;
  language?: string | null;
  length?: number | null;
  max_skill?: number | null;
  min_skill?: number | null;
  text?: string | null;
  tid?: number | null;
  title?: string | null;
  type?: string | null;
};

/**
 * Until all 790 TypeRacer texts are cached, each call fetches the next uncached id (in order 1–790),
 * saves it to typeracer_texts, and returns it. Once all are cached, picks a random row from the table.
 */
export const getRandomTypeRacerText = createServerFn({ method: "POST" })
  .inputValidator((input: { excludeText?: string | undefined } | undefined) => input ?? {})
  .handler(async ({ data }): Promise<RemoteText> => {
    await assertUnlocked();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: rows, error } = await supabaseAdmin.from("typeracer_texts").select("tid");
    if (error) throw new Error(error.message);
    const saved = new Set((rows ?? []).map((r) => r.tid));

    if (saved.size < TOTAL) {
      const auth = process.env["TYPERACER_AUTH"];
      if (!auth) throw new Error("TypeRacer access is not configured.");
      for (let id = 1; id <= TOTAL; id++) {
        if (saved.has(id)) continue;
        let d: ApiData | undefined;
        let ok = false;
        try {
          const res = await fetch(`https://data.typeracer.com/api/v1/texts/${id}`, {
            headers: { Authorization: `Basic ${auth}` },
          });
          if (res.status >= 500 || res.status === 429) break; // transient — retry on a later call
          if (res.ok) {
            const json = (await res.json()) as { success?: boolean; data?: ApiData };
            d = json.data;
            ok = !!json.success && !!d?.text?.trim();
          }
        } catch {
          break;
        }
        await supabaseAdmin.from("typeracer_texts").upsert({
          tid: id,
          author: d?.author ?? null,
          contributor: d?.contributor ?? null,
          language: d?.language ?? null,
          length: d?.length ?? null,
          max_skill: d?.max_skill ?? null,
          min_skill: d?.min_skill ?? null,
          text: d?.text?.trim() ?? null,
          title: d?.title ?? null,
          type: d?.type ?? null,
          fetched_ok: ok,
        });
        if (ok && d?.text && d.text.trim() !== data.excludeText) {
          return { author: d.author || d.title || "Unknown", text: d.text.trim() };
        }
      }
    }

    // Serve from the table
    const { data: texts, error: e2 } = await supabaseAdmin
      .from("typeracer_texts")
      .select("author,title,text")
      .eq("fetched_ok", true);
    if (e2) throw new Error(e2.message);
    const pool = (texts ?? []).filter((t) => t.text && t.text !== data.excludeText);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!pick?.text) throw new Error("Could not load a TypeRacer text.");
    return { author: pick.author || pick.title || "Unknown", text: pick.text };
  });
