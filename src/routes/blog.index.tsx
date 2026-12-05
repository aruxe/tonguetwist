import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { BlogLayout } from "@/components/BlogLayout";
import { Button } from "@/components/ui/button";
import { articulationPost, classroomPost, tongueTwistersPost } from "@/lib/blog-posts";

const POSTS = [
  { ...classroomPost, to: "/blog/classroom-tongue-twisters" },
  { ...tongueTwistersPost, to: "/blog/tongue-twisters" },
  { ...articulationPost, slug: "articulation-practice", imageAlt: "A speaker practising in front of a mirror with an open book nearby", to: "/blog/articulation-practice" },
] as const;

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Blog — SpeakRacer" },
      { name: "description", content: "Ideas and exercises for clear speech, articulation and confident speaking from SpeakRacer." },
      { property: "og:title", content: "Blog — SpeakRacer" },
      { property: "og:description", content: "Ideas and exercises for clear speech, articulation and confident speaking from SpeakRacer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://vxar.lovable.app/blog" }],
  }),
  component: Blog,
});

function Blog() {
  return (
    <BlogLayout>
      <h1 className="font-display text-4xl font-bold text-game-ink">Blog</h1>
      <p className="mt-3 text-lg text-muted-foreground">A little practice. A more confident voice.</p>
      {POSTS.map((post) => (
        <article key={post.to} className="mb-8 mt-8 overflow-hidden rounded-lg border border-border bg-card">
          <Link to={post.to} aria-label={post.title} className="block">
            <img src={post.image} alt={post.imageAlt} width={1200} height={800} loading="lazy" className="aspect-[3/2] w-full object-cover" />
          </Link>
          <div className="p-5 sm:p-7">
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm font-bold text-muted-foreground"><span className="text-primary">{post.category}</span><time dateTime={post.dateTime}>{post.date}</time></p>
            <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-game-ink sm:text-3xl"><Link to={post.to} className="hover:underline">{post.title}</Link></h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">{post.description}</p>
            <Button asChild variant="game" className="mt-6 gap-2"><Link to={post.to}>Read article<ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        </article>
      ))}
    </BlogLayout>
  );
}
