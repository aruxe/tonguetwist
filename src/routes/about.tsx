import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Globe2, GraduationCap, Link2, MessageCircle, Mic, ShieldCheck, Sparkles, Trophy, Users } from "lucide-react";
import { requireSiteUnlocked } from "@/lib/gate.functions";
import { MIN_PLAYERS, MAX_PLAYERS } from "@/lib/use-matchmaking";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/about")({
  // Same client-side gate check as the race page, so the stored unlock token works in iframe previews.
  ssr: false,
  loader: () => requireSiteUnlocked(),
  head: () => ({
    meta: [
      { title: "About — SpeakRacer, the world's first tongue twister competition game" },
      {
        name: "description",
        content:
          "SpeakRacer is the world's first tongue twister competition game: race friends and online players by speaking aloud, while practicing English pronunciation, articulation and vocabulary.",
      },
      { property: "og:title", content: "SpeakRacer — the world's first tongue twister competition game" },
      {
        property: "og:description",
        content:
          "SpeakRacer is the world's first tongue twister competition game: race friends and online players by speaking aloud, while practicing English pronunciation, articulation and vocabulary.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://vxar.lovable.app/about" }],
  }),
  component: About,
});

const STEPS = [
  {
    title: "Pick your race",
    body: `Find a race pairs you with other online visitors for a race of ${MIN_PLAYERS}–${MAX_PLAYERS} players. Real people come first; when nobody else is waiting, bots join gradually so you can still practice.`,
  },
  {
    title: "Same words. Same challenge.",
    body: "Everyone gets the same randomly chosen tongue twister. After a short countdown, read it aloud — clearly, quickly and in order.",
  },
  {
    title: "See your speech come to life",
    body: "Correctly recognized words fill in as you speak, moving your tongue along the track. The Utterance panel shows what the speech recognizer hears, so you can compare it with the text.",
  },
  {
    title: "Race to the finish",
    body: "The first to complete the twister wins. Your personal timer starts with your first matched word, and your results show speed, accuracy and time. Come back for another round and challenge your own best effort.",
  },
];

const PRACTICE = [
  {
    icon: BookOpen,
    name: "English, out loud",
    body: "Practice unfamiliar vocabulary and tricky sound combinations in context. Slow down, focus on each sound, then try again with a little more confidence.",
  },
  {
    icon: GraduationCap,
    name: "A classroom challenge",
    body: "Turn pronunciation practice into a friendly competition. Teachers can invite a small group to the same race, then discuss tricky words and try another round together.",
  },
  {
    icon: Mic,
    name: "Before the big moment",
    body: "Warm up your voice before an interview, a presentation or a public speech. A few playful tongue twisters can help you shift your attention to clear, deliberate articulation.",
  },
  {
    icon: MessageCircle,
    name: "Confidence in conversation",
    body: "Make speaking practice something you look forward to. Challenge friends, laugh at the difficult bits and build a regular habit of speaking English aloud.",
  },
];

function About() {
  return (
    <div className="game-shell min-h-screen bg-background">
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:px-8">
        <header className="flex min-h-32 flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="brand-wordmark">
              <span>Speak</span><span>Racer</span>
            </h1>
            <p className="mt-3 text-sm font-extrabold text-game-ink">About the game</p>
          </div>
          <Button asChild variant="gameOutline" className="h-12 gap-2 px-5">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Back to racing
            </Link>
          </Button>
        </header>

        <section className="pb-8 pt-2">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-primary-foreground shadow-[0_5px_0_0_rgba(0,0,0,0.18)] sm:text-sm">
            <Trophy className="h-4 w-4" />
            Tongue twisters meet competition
          </p>
          <h2 className="font-display text-4xl font-bold leading-[1.05] text-game-ink sm:text-5xl">
            The <span className="text-primary">world’s first</span> tongue
            twister competition game.
          </h2>
          <p className="mt-5 text-base leading-relaxed sm:text-lg">
            Think TypeRacer, but swap the keyboard for your voice. SpeakRacer turns
            tongue twisters into a friendly race: say the words, move your tongue
            down the track and beat your rivals to the finish.
          </p>
        </section>

        <section className="border-t border-border py-6">
          <h2 className="race-label mb-3 text-game-ink"><MessageCircle className="h-5 w-5 text-primary" /> What are tongue twisters?</h2>
          <p className="text-base leading-relaxed sm:text-lg">
            Tongue twisters are playful phrases or sentences that are surprisingly
            hard to pronounce — especially at speed. Similar sounds, repeated
            syllables and tricky combinations make your tongue work harder than
            usual. Think “She sells seashells by the seashore.” Simple words,
            not-so-simple delivery!
          </p>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">They’re fun to stumble over, satisfying to master and a playful way to practice speaking clearly.</p>
        </section>

        <section className="border-t border-border py-6">
          <h2 className="race-label mb-5 text-game-ink"><Trophy className="h-5 w-5 text-primary" /> How it works</h2>
          <ol className="flex flex-col gap-5">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-bold text-primary-foreground">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-border py-6">
          <h2 className="race-label mb-3 text-game-ink"><Globe2 className="h-5 w-5 text-primary" /> A little competition, wherever you are</h2>
          <p className="text-base leading-relaxed">Meet other players online, from wherever they’re joining, or bring your own rivals. With Invite friends, you can share a private room link and compete with friends, classmates or colleagues. The room’s host starts the race when at least two people are ready.</p>
          <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><Link2 className="mt-0.5 h-4 w-4 shrink-0" /> Private rooms are just for your group — no bots invited.</p>
        </section>

        <section className="border-t border-border py-6">
          <h2 className="race-label mb-3 text-game-ink"><ShieldCheck className="h-5 w-5 text-primary" /> Your voice, turned into race progress</h2>
          <p className="text-base leading-relaxed">SpeakRacer uses Deepgram speech-to-text to recognize your words live. During a race, your microphone audio streams to Deepgram over an encrypted WebSocket connection (WSS). The recognized speech is matched against the tongue twister, word by word and in order.</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Recognition isn’t perfect: accents, background noise and microphone quality can affect what it hears. The live feedback is a practice aid, not a professional assessment of your pronunciation.</p>
        </section>

        <section className="border-t border-border py-6">
          <h2 className="race-label mb-3 text-game-ink"><GraduationCap className="h-5 w-5 text-primary" /> Playful practice. A sharper tongue.</h2>
          <p className="mb-6 text-base leading-relaxed">Speed is only part of the challenge. Tongue twisters encourage careful articulation, attention to sounds and repeated practice — all without turning speaking into homework. Aim for clarity first, then see how smoothly you can say it.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {PRACTICE.map((p) => (
              <article key={p.name} className="rounded-lg border border-border bg-card p-5">
                <p.icon className="mb-3 h-6 w-6 text-primary" />
                <h3 className="font-display text-lg font-bold text-game-ink">{p.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-t border-border py-6">
          <h2 className="race-label mb-3 text-game-ink"><BookOpen className="h-5 w-5 text-primary" /> Where the twisters come from</h2>
          <p className="text-base leading-relaxed">Our collection draws on tongue twisters shared across internet webpages, forums and communities such as Reddit and Discord. From familiar classics to lesser-known mouthfuls, the aim is a varied collection that’s fun to say and challenging to race.</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Found one that doesn’t work well? Use Report this tongue twister on the race page. You’ll be asked to confirm before it’s flagged for exclusion from the regular selection.</p>
        </section>

        <section className="border-t border-border py-6">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h2 className="race-label text-game-ink"><Users className="h-5 w-5 text-primary" /> Your next great tongue twister</h2>
            <span className="rounded-md bg-secondary px-2 py-1 text-xs font-extrabold text-secondary-foreground">Coming soon</span>
          </div>
          <p className="text-base leading-relaxed">Have a great tongue twister of your own? We want to give players a way to submit their favorites and let the community vote on which ones deserve a place in races.</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Submissions and voting aren’t available yet — they’re the next chapter we have in mind for a collection shaped by its players.</p>
        </section>

        <div className="flex justify-center pb-4">
          <Button asChild variant="game" className="h-16 gap-3 px-10 text-lg">
            <Link to="/">
              <Sparkles className="h-5 w-5" />
              Ready to race?
            </Link>
          </Button>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
