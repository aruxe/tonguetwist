import { createServerFn } from "@tanstack/react-start";
import { assertUnlocked } from "./gate.server";

export interface TwisterText {
  author: string;
  text: string;
}

/** Only twisters at least this many characters long are ever picked. */
const MIN_CHARS = 69;

/** Picks a random tongue twister from the tongue_twisters table. */
export const getRandomTongueTwister = createServerFn({ method: "POST" })
  .inputValidator((input: { excludeText?: string | undefined } | undefined) => input ?? {})
  .handler(async ({ data }): Promise<TwisterText> => {
    await assertUnlocked();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: rows, error } = await supabaseAdmin
      .from("tongue_twisters")
      .select("text, problematic")
      .gte("char_count", MIN_CHARS);
    if (error) throw new Error(error.message);
    const pool = (rows ?? []).filter((r) => r.text && r.text !== data.excludeText);
    const clean = pool.filter((r) => !r.problematic);
    // Fall back to every twister if all have been reported as problematic.
    const usable = clean.length > 0 ? clean : pool;
    const pick = usable[Math.floor(Math.random() * usable.length)];
    if (!pick?.text) throw new Error("Could not load a tongue twister.");
    return { author: "Tongue twister", text: pick.text };
  });

/** Marks a tongue twister as problematic so it stops being picked. */
export const reportProblematicTwister = createServerFn({ method: "POST" })
  .inputValidator((input: { text: string } | undefined) => {
    if (!input?.text) throw new Error("Missing text.");
    return input;
  })
  .handler(async ({ data }) => {
    await assertUnlocked();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("tongue_twisters")
      .update({ problematic: true })
      .eq("text", data.text);
    if (error) throw new Error(error.message);
  });
