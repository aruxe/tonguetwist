import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Flag, Link2, Mic, Sparkles, Trophy, Users } from "lucide-react";
import { requireSiteUnlocked } from "@/lib/gate.functions";
import { MIN_PLAYERS, MAX_PLAYERS } from "@/lib/use-matchmaking";
import { Button } from "@/components/ui/button";
import tongueBackdrop from "@/assets/tongue-backdrop.png";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/about")({
  // Same client-side gate check as the race page, so the stored unlock token works in iframe previews.
  ssr: false,
  loader: () => requireSiteUnlocked(),
  head: () => ({
    meta: [
      { title: "About — SpeakRacer" },
      {
        name: "description",
        content:
          "How SpeakRacer works: speak a tongue twister aloud, live speech-to-text fills the words in order, and you race other online players, invited friends, or bots to the finish line.",
      },
      { property: "og:title", content: "About — SpeakRacer" },
      {
        property: "og:description",
        content:
          "How SpeakRacer works: speak a tongue twister aloud, live speech-to-text fills the words in order, and you race other online players, invited friends, or bots to the finish line.",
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
    body: "Press Find a race to join other visitors who are online right now, Invite friends to open a private room, or Race with bots to go straight away.",
  },
  {
    title: "A twister appears",
    body: "Every race gets one fresh tongue twister — a random one, at least 69 characters long, chosen for the whole group so everyone speaks the same words.",
  },
  {
    title: "Countdown, then speak",
    body: "A short countdown lines everyone up, then you read the twister out loud. Your clock starts the moment your first word lands.",
  },
  {
    title: "Words fill in as you go",
    body: "Each word you say correctly fills in on the track and nudges your tongue forward. The first tongue to the checkered stripe wins.",
  },
];

const MODES = [
  {
    icon: Users,
    name: "Find a race",
    body: `You wait in one shared lobby with everyone else who is looking for a race. As soon as ${MIN_PLAYERS} people are waiting, a race starts for up to ${MAX_PLAYERS} of them.`,
  },
  {
    icon: Link2,
    name: "Invite friends",
    body: "Opens a private room and copies a link. Send it round, and whoever opened the room presses Start race when the group is ready.",
  },
  {
    icon: Sparkles,
    name: "Race with bots",
    body: "Two to four bots at random speeds between 20 and 65 words per minute. They keep going after you finish, so the race always plays out.",
  },
];

const HEARING = [
  {
    rule: "Words must come in order",
    body: "You can't skip ahead or fill a later word early — the twister is matched word by word, exactly as written.",
  },
  {
    rule: "Spaces and apostrophes are ignored",
    body: "\"don't\" and \"dont\" are the same word to the listener, so a dropped apostrophe never costs you.",
  },
  {
    rule: "\"-ing\" answers \"-in'\"",
    body: "If the twister writes \"blowin'\" and you say \"blowing\", that counts.",
  },
  {
    rule: "Common shortenings match",
    body: "\"cause\" accepts \"because\", \"mister\" accepts \"mr\", and \"doctor\" accepts \"dr\" — in either direction.",
  },
  {
    rule: "Numbers work either way",
    body: "Written \"20\", spoken \"twenty\" — fine. Several written numbers said as one, like \"seven million\" for \"7000000\", also fill in.",
  },
  {
    rule: "Hyphenated words stay whole",
    body: "\"thistle-sifter\" is one word, not two, and the listener is told to expect it that way.",
  },
];

const SEEING = [
  { label: "WPM", body: "Words you got right per minute." },
  { label: "Accuracy", body: "Correct words against words said wrong." },
  { label: "Time", body: "Seconds from your first word to your last." },
  { label: "Progress", body: "How far along the twister you are." },
];

function About() {
  return (
    <div className="game-shell min-h-screen bg-background">
      <div className="arena-banner">
        <img src={tongueBackdrop} alt="" width={1536} height={1024} />
      </div>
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

        <section className="game-panel bg-card p-5 sm:p-8">
          <div className="race-label mb-3 text-primary">
            <Mic className="h-5 w-5" /> What this is
          </div>
          <p className="text-base leading-relaxed sm:text-lg">
            SpeakRacer is a typing race where the keyboard is your voice. A tongue
            twister appears on screen, you say it out loud, and live speech-to-text
            listens for each word in turn. Get the words right and in order and your
            tongue slides down the track — the fastest mouth in the lane takes it.
          </p>
        </section>

        <section className="game-panel bg-card p-5 sm:p-8">
          <div className="race-label mb-5 text-primary">
            <Trophy className="h-5 w-5" /> How a race works
          </div>
          <ol className="flex flex-col gap-5">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-bold text-primary-foreground">
                  {i + 1}
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold">{s.title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="race-label px-1 text-primary">
            <Users className="h-5 w-5" /> Three ways to race
          </h2>
          {MODES.map((m) => (
            <div key={m.name} className="game-panel bg-card p-5">
              <div className="race-label text-game-ink">
                <m.icon className="h-5 w-5 text-primary" /> {m.name}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{m.body}</p>
            </div>
          ))}
        </section>

        <section className="game-panel bg-card p-5 sm:p-8">
          <div className="race-label mb-5 text-primary">
            <Sparkles className="h-5 w-5" /> What the listener lets slide
          </div>
          <ul className="flex flex-col gap-4">
            {HEARING.map((h) => (
              <li key={h.rule}>
                <h2 className="font-display text-base font-bold">{h.rule}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{h.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="game-panel bg-card p-5 sm:p-8">
          <div className="race-label mb-5 text-primary">
            <Trophy className="h-5 w-5" /> What you're shown
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {SEEING.map((s) => (
              <div key={s.label} className="stat-tile p-4">
                <div className="font-display text-lg font-bold text-game-ink">{s.label}</div>
                <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
            Finish and you'll see your words per minute, accuracy and time. If you
            cross the line but someone else got there first, your tongue shows up
            twisted — you made it, just not fastest.
          </p>
        </section>

        <section className="game-panel bg-card p-5 sm:p-8">
          <div className="race-label mb-3 text-primary">
            <Flag className="h-5 w-5" /> Your voice, and bad twisters
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Your microphone is only live during a race, and the audio goes to the
            speech-to-text service to work out which words you said — races, scores
            and audio aren't stored afterwards. If a tongue twister is awkward,
            unworkable or just plain wrong, press Report under it. After you confirm,
            it's marked as problematic and never picked for a race again.
          </p>
        </section>

        <div className="flex justify-center pb-4">
          <Button asChild variant="game" className="h-16 gap-3 px-10 text-lg">
            <Link to="/">
              <Mic className="h-5 w-5" />
              Find a race
            </Link>
          </Button>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
