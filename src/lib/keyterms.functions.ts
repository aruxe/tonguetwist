import { createServerFn } from "@tanstack/react-start";
import { assertUnlocked } from "./gate.server";

const clean = (value: unknown) => String(value ?? "").trim().slice(0, 100);

export const checkKeyterm = createServerFn({ method: "GET" })
  .inputValidator((data: { term: string }) => ({ term: clean(data?.term) }))
  .handler(async ({ data }) => {
    await assertUnlocked();
    if (!data.term) return { exists: false as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("keyterms")
      .select("id")
      .ilike("term", data.term)
      .limit(1);
    if (error) throw new Error(error.message);
    return { exists: (rows?.length ?? 0) > 0 };
  });

export const reportKeyterm = createServerFn({ method: "POST" })
  .inputValidator((data: { term: string }) => ({ term: clean(data?.term) }))
  .handler(async ({ data }) => {
    await assertUnlocked();
    if (!data.term) return { ok: false as const, reason: "empty" as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error: checkError } = await supabaseAdmin
      .from("keyterms")
      .select("id")
      .ilike("term", data.term)
      .limit(1);
    if (checkError) throw new Error(checkError.message);
    if ((rows?.length ?? 0) > 0) return { ok: false as const, reason: "duplicate" as const };
    const { error } = await supabaseAdmin.from("keyterms").insert({ term: data.term });
    if (error) throw new Error(error.message);
    return { ok: true as const, reason: null };
  });
