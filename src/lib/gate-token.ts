import { createMiddleware } from "@tanstack/react-start";

const KEY = "site-gate-token";

export function saveGateToken(token: string) {
  try { localStorage.setItem(KEY, token); } catch { /* storage blocked */ }
}

// Sends the stored unlock token with every server function call (fallback when iframe cookies are blocked).
export const attachGateToken = createMiddleware({ type: "function" }).client(async ({ next }) => {
  let token: string | null = null;
  try { token = typeof window !== "undefined" ? localStorage.getItem(KEY) : null; } catch { token = null; }
  return next(token ? { headers: { "x-site-gate": token } } : undefined);
});
