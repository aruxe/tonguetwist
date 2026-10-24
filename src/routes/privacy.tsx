import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, type LegalSection } from "@/components/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — SpeakRacer" },
      {
        name: "description",
        content:
          "How SpeakRacer handles your voice: no account, no name, no email. Your audio is streamed to speech-to-text and never stored, and race progress disappears when the race ends.",
      },
      { property: "og:title", content: "Privacy Policy — SpeakRacer" },
      {
        property: "og:description",
        content:
          "How SpeakRacer handles your voice: no account, no name, no email. Your audio is streamed to speech-to-text and never stored, and race progress disappears when the race ends.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://vxar.lovable.app/privacy" }],
  }),
  component: Privacy,
});

const SECTIONS: LegalSection[] = [
  {
    heading: "The short version",
    body: [
      "SpeakRacer has no sign-up, so there is no name, email address, phone number or birthday to collect. What the game does handle is your voice and your race progress, and both are dealt with in the two sections below.",
    ],
  },
  {
    heading: "What is never collected",
    bullets: [
      "No account details — there is nothing to fill in.",
      "No payment details — the game is free to play.",
      "No advertising or social tracking scripts, and no advertising cookies.",
      "No profile of you, and nothing is sold or shared for marketing.",
    ],
  },
  {
    heading: "Your voice",
    body: [
      "The microphone is only live while you are in a race, plus a short permission check when the page opens.",
      "Your audio is streamed straight to the speech-to-text service over an encrypted connection, which sends back the words it hears so the game can fill them in.",
      "SpeakRacer does not store your audio or your transcript. When the race ends, nothing is kept.",
      "To hear you better, the listener is told which tongue twister you are reading, so those words go along as hints. They are the game's own words, not anything about you.",
      "The speech-to-text service is run by another company, which has its own privacy policy covering how long it keeps anything on its side.",
    ],
  },
  {
    heading: "During a race",
    body: [
      "If you're alone in public matchmaking, simulated bots may join. Their arrivals and race progress are generated in your browser; they are not real visitors and receive no audio or transcript.",
      "The other racers in your race can see:",
      "That progress travels through a live relay between the browsers in your race and is not written to a table — when the race ends or you leave, it is gone. The relay only ever sees these small numbers and the guest label.",
    ],
    bullets: [
      "A guest label — Guest 1, Guest 2, and so on. It is picked by position, not by you.",
      "How many words you have got right, your words per minute, and when you cross the line.",
      "Which lane your tongue is in, updating as you speak.",
    ],
  },
  {
    heading: "What is stored",
    bullets: [
      "The tongue twister library: the text, who it is credited to, and a flag for problematic.",
      "Pressing Report on a twister only flips that flag; it adds nothing about you.",
      "Nothing that points back to you is written to the database at any point.",
    ],
  },
  {
    heading: "How the site remembers you",
    body: [
      "After you enter the password, the browser remembers the unlock for seven days so you don't have to type it again. That's a cookie plus a signed token in your browser's local storage.",
      "The token is signed by the server and says only one thing: this browser has been unlocked. It holds no name, and clearing the site's data in your browser removes it.",
    ],
  },
  {
    heading: "Invite links",
    body: [
      "An invite link contains a room code, which is a random string rather than a name or an address. Anyone you send it to can open that room, so send it to people you mean to race.",
    ],
  },
  {
    heading: "If something breaks",
    body: [
      "When the game crashes, a short technical report — the page it happened on and the error message — may be sent so the problem can be fixed. It contains no audio and no race content.",
    ],
  },
  {
    heading: "Who else can see things",
    bullets: [
      "People in your race see your progress and guest label for the length of that race.",
      "Anyone with your invite link can join that room.",
      "Nobody outside your race can follow what you do.",
    ],
  },
  {
    heading: "Where it runs",
    body: [
      "The game and its database are hosted on Lovable Cloud. The speech-to-text that turns your voice into words is a separate service, Deepgram.",
    ],
  },
  {
    heading: "Children",
    body: [
      "SpeakRacer is not aimed at children and asks for no personal details from anyone. If a child plays, it should be with a grown-up who is fine with the microphone being used.",
    ],
  },
  {
    heading: "Your choices",
    bullets: [
      "Stop racing at any time — the microphone goes off when the race does.",
      "Turn the microphone off for this site in your browser settings.",
      "Clear this site's data to remove the unlock token and the random guest ID your browser made up.",
      "Because no personal record of you is kept, there is nothing to download or delete on request.",
    ],
  },
  {
    heading: "Changes to this policy",
    body: [
      "If how the game handles your voice changes, this page gets a new date at the top. Playing after that means you're happy with the new version.",
    ],
  },
];

function Privacy() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      updated="24 October 2026"
      intro="SpeakRacer listens to your voice, so you should know exactly what happens to it. The honest answer: it is heard, turned into words, and then forgotten. Nothing here is stored about you."
      sections={SECTIONS}
    />
  );
}
