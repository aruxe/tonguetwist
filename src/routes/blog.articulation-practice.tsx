import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { BlogLayout } from "@/components/BlogLayout";
import { Button } from "@/components/ui/button";
import { articulationPost as post } from "@/lib/blog-posts";

export const Route = createFileRoute("/blog/articulation-practice")({
  head: () => ({
    meta: [
      { title: `${post.title} — SpeakRacer Blog` },
      { name: "description", content: post.description },
      { property: "og:title", content: post.title },
      { property: "og:description", content: post.description },
      { property: "og:type", content: "article" },
      { property: "article:published_time", content: post.dateTime },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://vxar.lovable.app/blog/articulation-practice" }],
  }),
  component: ArticulationArticle,
});

function ArticulationArticle() {
  return (
    <BlogLayout article>
      <article>
        <header>
          <p className="text-sm font-extrabold text-primary">{post.category}</p>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-game-ink sm:text-4xl">{post.title}</h1>
          <p className="mt-4 text-sm text-muted-foreground">By SpeakRacer · <time dateTime={post.dateTime}>{post.date}</time></p>
          <p className="mt-6 text-lg leading-relaxed">{post.intro}</p>
          <img src={post.image} alt="A speaker practising in front of a mirror with an open book nearby" width={1200} height={800} className="my-8 aspect-[3/2] w-full rounded-lg object-cover" />
        </header>
        {post.sections.map((section) => (
          <section key={section.title} className="mb-8">
            <h2 className="mb-4 font-display text-2xl font-bold text-game-ink">{section.title}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph} className="mt-4 text-base leading-8">{paragraph}</p>)}
          </section>
        ))}
        <div className="mb-8 border-t border-border pt-6">
          <Button asChild variant="game" className="gap-2"><Link to="/">Try a tongue twister<ArrowRight className="h-4 w-4" /></Link></Button>
        </div>
      </article>
    </BlogLayout>
  );
}