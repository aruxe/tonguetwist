import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ArrowRight, Lock, Mic } from "lucide-react";
import { unlockSite } from "@/lib/gate.functions";
import { saveGateToken } from "@/lib/gate-token";
import { Button } from "@/components/ui/button";
import tongueBackdrop from "@/assets/tongue-backdrop.png";
import { SiteFooter } from "@/components/SiteFooter";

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
    const res = await unlock({ data: { password } });
    setBusy(false);
    if (res.ok) {
      saveGateToken(res.token);
      const room = sessionStorage.getItem("speakracer-room") ?? undefined;
      sessionStorage.removeItem("speakracer-room");
      await router.navigate({ to: "/", search: room ? { room } : {} });
    }
    else setError(true);
  }

  return (
    <div className="unlock-arena relative isolate flex min-h-screen flex-col items-center justify-center gap-8 overflow-hidden bg-background px-6 py-12">
      <img src={tongueBackdrop} alt="Glossy red tongues tangled together on a light blue background" width={1536} height={1024} className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div className="brand-wordmark text-center"><span>Speak</span><span>Racer</span></div>
      <form onSubmit={onSubmit} className="game-panel w-full max-w-sm bg-card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-4 border-card bg-primary text-primary-foreground"><Mic className="h-7 w-7" /></div>
        <h1 className="mt-3 font-display text-4xl font-bold">
          Hello
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Enter the password to continue.</p>
        <input
          name="password"
          type="password"
          autoFocus
          autoComplete="current-password"
          aria-label="Password"
          placeholder="Password"
          className="mt-6 w-full rounded-xl border-2 border-border bg-secondary px-4 py-3 text-foreground outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
        />
        {error && <p className="mt-3 text-sm text-destructive">Incorrect password</p>}
        <Button
          type="submit"
          variant="game"
          disabled={busy}
          className="mt-4 h-14 w-full text-lg font-extrabold"
        >
          {busy ? "Checking…" : "Enter"}<ArrowRight className="h-5 w-5" />
        </Button>
        <div className="mt-6 flex items-center justify-center gap-2 text-xs font-bold uppercase text-muted-foreground"><Lock className="h-3 w-3" /> Private lobby</div>
      </form>

      <SiteFooter />
    </div>
  );
}
