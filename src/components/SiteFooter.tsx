import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

const LINKS = [
  { to: "/about", label: "About" },
  { to: "/blog", label: "Blog" },
  { to: "/terms", label: "Terms of Service" },
  { to: "/privacy", label: "Privacy Policy" },
] as const;

export function SiteFooter() {
  const year = new Date().getFullYear();
  const footerRef = useRef<HTMLElement>(null);
  const [footerHeight, setFooterHeight] = useState(0);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    const updateHeight = () => setFooterHeight(footer.getBoundingClientRect().height);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  return (
    <>
    <div aria-hidden="true" className="mt-auto w-full shrink-0" style={{ height: footerHeight }} />
    <footer ref={footerRef} className="fixed inset-x-0 bottom-0 z-40 w-full border-t-4 border-card bg-game-yellow pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 px-4 py-7 sm:flex-row sm:justify-between sm:px-8">
        <div className="text-center sm:text-left">
          <div className="font-display text-xl font-bold text-game-ink">SpeakRacer</div>
          <p className="mt-1 text-xs font-bold text-game-ink/70">
            Your voice. Your race. Your crown.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-2">
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="rounded-xl border-2 border-card bg-card px-4 py-2 text-sm font-extrabold text-game-ink transition-transform hover:-translate-y-0.5"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="text-xs font-bold text-game-ink/70">© {year} SpeakRacer</p>
      </div>
    </footer>
    </>
  );
}
