import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/SiteFooter";

export function BlogLayout({ children, article = false }: { children: ReactNode; article?: boolean }) {
  return (
    <div className="game-shell flex min-h-screen flex-col bg-background">
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-8">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-6 border-b border-border pb-6">
          <Link to="/" aria-label="SpeakRacer home" className="brand-wordmark">
            <span>Speak</span><span>Racer</span>
          </Link>
          <Button asChild variant="gameOutline" className="h-12 gap-2 px-5">
            {article ? (
              <Link to="/blog"><ArrowLeft className="h-4 w-4" />Back to blog</Link>
            ) : (
              <Link to="/"><ArrowLeft className="h-4 w-4" />Back to racing</Link>
            )}
          </Button>
        </header>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}