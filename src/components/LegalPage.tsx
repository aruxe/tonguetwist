import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/SiteFooter";
import tongueBackdrop from "@/assets/tongue-backdrop.png";

export type LegalSection = {
  heading: string;
  body?: string[];
  bullets?: string[];
};

/** Shared layout for the plain-language legal pages (Terms, Privacy). */
export function LegalPage({
  eyebrow,
  title,
  updated,
  intro,
  sections,
}: {
  eyebrow: string;
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <div className="game-shell flex min-h-screen flex-col bg-background">
      <div className="arena-banner">
        <img src={tongueBackdrop} alt="" width={1536} height={1024} />
      </div>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-8">
        <header className="flex min-h-32 flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="brand-wordmark">
              <span>Speak</span>
              <span>Racer</span>
            </h1>
            <p className="mt-3 text-sm font-extrabold text-game-ink">{eyebrow}</p>
          </div>
          <Button asChild variant="gameOutline" className="h-12 gap-2 px-5">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Back to racing
            </Link>
          </Button>
        </header>

        <section className="game-panel bg-card p-5 sm:p-8">
          <h2 className="font-display text-3xl font-bold text-game-ink">{title}</h2>
          <p className="mt-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Last updated {updated}
          </p>
          <p className="mt-4 text-base leading-relaxed sm:text-lg">{intro}</p>
        </section>

        {sections.map((s) => (
          <section key={s.heading} className="game-panel bg-card p-5 sm:p-8">
            <h2 className="font-display text-xl font-bold text-game-ink">{s.heading}</h2>
            {s.body?.map((p, i) => (
              <p key={i} className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {p}
              </p>
            ))}
            {s.bullets && (
              <ul className="mt-4 flex flex-col gap-2">
                {s.bullets.map((b) => (
                  <li
                    key={b}
                    className="flex gap-3 text-sm leading-relaxed text-muted-foreground sm:text-base"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      <SiteFooter />
    </div>
  );
}
