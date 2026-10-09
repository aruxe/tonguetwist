import { createServerFn } from "@tanstack/react-start";
import { assertUnlocked } from "./gate.server";

export interface TwisterText {
  author: string;
  text: string;
}

/** Picks a random tongue twister from the tongue_twisters table. */
export const getRandomTongueTwister = createServerFn({ method: "POST" })
  .inputValidator((input: { excludeText?: string | undefined } | undefined) => input ?? {})
  .handler(async ({ data }): Promise<TwisterText> => {
    await assertUnlocked();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: rows, error } = await supabaseAdmin.from("tongue_twisters").select("text");
    if (error) throw new Error(error.message);
    const pool = (rows ?? []).filter((r) => r.text && r.text !== data.excludeText);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!pick?.text) throw new Error("Could not load a tongue twister.");
    return { author: "Tongue twister", text: pick.text };
  });
