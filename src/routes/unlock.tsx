import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Lock } from "lucide-react";
import { unlockSite } from "@/lib/gate.functions";

export const Route = createFileRoute("/unlock")({
  head: () => ({
    meta: [
      { title: "Enter password — SpeakRacer" },
      { name: "description", content: "SpeakRacer is private. Enter the password to start racing with your voice." },
      { property: "og:title", content: "Enter password — SpeakRacer" },
      { property: "og:description", content: "SpeakRacer is private. Enter the password to start racing with your voice." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Unlock,
});

function Unlock() {
  const router = useRouter();
  const unlock = useServerFn(unlockSite);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const password = new FormData(e.currentTarget).get("password") as string;
    const { ok } = await unlock({ data: { password } });
    setBusy(false);
    if (ok) await router.navigate({ to: "/" });
    else setError(true);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center">
        <Lock className="mx-auto h-8 w-8 text-primary" />
        <h1 className="mt-3 text-2xl font-bold">
          Speak<span className="text-primary">Racer</span>
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Enter the password to continue.</p>
        <input
          name="password"
          type="password"
          autoFocus
          autoComplete="current-password"
          aria-label="Password"
          className="mt-6 w-full rounded-full border border-border bg-background px-4 py-3 text-foreground outline-none focus:border-primary"
        />
        {error && <p className="mt-3 text-sm text-destructive">Incorrect password</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-4 w-full rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground disabled:opacity-60"
        >
          {busy ? "Checking…" : "Enter"}
        </button>
      </form>
    </div>
  );
}
