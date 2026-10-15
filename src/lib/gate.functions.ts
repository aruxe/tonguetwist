import { createServerFn } from "@tanstack/react-start";
import { redirect } from "@tanstack/react-router";
import { createGateToken, getGateSession, isUnlocked, passwordMatches } from "./gate.server";

export const requireSiteUnlocked = createServerFn({ method: "GET" }).handler(async () => {
  if (!(await isUnlocked())) throw redirect({ to: "/unlock" });
  return { ok: true as const };
});

export const unlockSite = createServerFn({ method: "POST" })
  .inputValidator((data: { password: string }) => ({ password: String(data?.password ?? "").slice(0, 200) }))
  .handler(async ({ data }) => {
    const expected = process.env["SITE_PASSWORD"];
    if (!expected) throw new Error("SITE_PASSWORD is not set");
    if (!passwordMatches(data.password, expected)) return { ok: false as const };
    const session = await getGateSession();
    await session.update({ unlocked: true });
    return { ok: true as const, token: createGateToken() };
  });
