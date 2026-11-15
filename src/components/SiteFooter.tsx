import { Link } from "@tanstack/react-router";

const LINKS = [
  { to: "/about", label: "About" },
  { to: "/blog", label: "Blog" },
  { to: "/terms", label: "Terms of Service" },
  { to: "/privacy", label: "Privacy Policy" },
] as const;

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto w-full border-t border-border bg-card">
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:grid-cols-[1fr_auto] sm:items-center sm:px-8">
        <div className="text-center sm:text-left">
          <div className="font-display text-lg font-bold text-game-ink">SpeakRacer</div>
          <p className="mt-1 text-xs text-muted-foreground">
            Your voice. Your race. Your crown.
          </p>
        </div>
        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 sm:justify-end"
        >
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-5xl px-4 py-4 text-center text-xs text-muted-foreground sm:px-8 sm:text-left">
          © {year} SpeakRacer. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
