import { useSession, getRequestHeader } from "@tanstack/react-start/server";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type GateSession = { unlocked?: boolean };

const MAX_AGE = 60 * 60 * 24 * 7;
export const GATE_HEADER = "x-site-gate";

export function sessionConfig() {
  return {
    password: process.env["SESSION_SECRET"]!,
    name: "site-gate",
    maxAge: MAX_AGE,
    // sameSite "none" + partitioned so the cookie can survive cross-site iframe previews.
    cookie: { httpOnly: true, secure: true, sameSite: "none" as const, partitioned: true, path: "/" },
  };
}

export function getGateSession() {
  return useSession<GateSession>(sessionConfig());
}

function sign(payload: string) {
  return createHmac("sha256", process.env["SESSION_SECRET"]!).update(payload).digest("hex");
}

// Signed fallback token for browsers that block cookies inside embedded iframes.
export function createGateToken() {
  const exp = String(Date.now() + MAX_AGE * 1000);
  return `${exp}.${sign(`unlocked:${exp}`)}`;
}

function tokenValid(token: string | undefined) {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const a = createHash("sha256").update(sig).digest();
  const b = createHash("sha256").update(sign(`unlocked:${exp}`)).digest();
  return timingSafeEqual(a, b);
}

export async function isUnlocked() {
  if (tokenValid(getRequestHeader(GATE_HEADER))) return true;
  const s = await getGateSession();
  return !!s.data.unlocked;
}

export async function assertUnlocked() {
  if (!(await isUnlocked())) throw new Error("Site is locked.");
}

export function passwordMatches(input: string, expected: string) {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}
