import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, type LegalSection } from "@/components/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — SpeakRacer" },
      {
        name: "description",
        content:
          "How SpeakRacer handles voice audio, optional accounts, display names, and private saved race statistics.",
      },
      { property: "og:title", content: "Privacy Policy — SpeakRacer" },
      {
        property: "og:description",
        content:
          "How SpeakRacer handles voice audio, optional accounts, display names, and private saved race statistics.",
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
      "You can play SpeakRacer as a guest or create an optional account. Accounts store an email address, a display name, and statistics from races completed while signed in. SpeakRacer does not store your voice audio or transcript.",
    ],
  },
  {
    heading: "What is never collected",
    bullets: [
      "No payment details — the game is free to play.",
      "No advertising or social tracking scripts, and no advertising cookies.",
      "Your account information is not sold or shared for marketing.",
    ],
  },
  {
    heading: "Your voice",
    body: [
      "The microphone is only live while you are in a race, plus a short permission check when the page opens.",
      "Your audio is streamed straight to the speech-to-text service over an encrypted connection, which sends back the words it hears so the game can fill them in.",
      "SpeakRacer does not store your audio or your transcript. Signed-in users' completed race statistics are saved separately.",
      "To hear you better, the listener is told which tongue twister you are reading, so those words go along as hints. They are the game's own words, not anything about you.",
      "The speech-to-text service is run by another company, which has its own privacy policy covering how long it keeps anything on its side.",
    ],
  },
  {
    heading: "During a race",
    body: [
      "The other racers in your race can see:",
      "Live progress travels through a relay between the browsers in your race. The relay sees progress numbers and your display name or guest label, not your email. Completed race statistics are saved privately for signed-in users.",
    ],
    bullets: [
      "Your display name if signed in, or a guest label if playing without an account.",
      "How many words you have got right, your words per minute, and when you cross the line.",
      "Which lane your tongue is in, updating as you speak.",
    ],
  },
  {
    heading: "What is stored",
    bullets: [
      "The tongue twister library: the text, who it is credited to, and a flag for problematic.",
      "Pressing Report on a twister only flips that flag; it adds nothing about you.",
      "For accounts: your email and sign-in information, display name, and completed race history including the tongue twister, WPM, accuracy, duration, placement, and completion date.",
      "Your race history and averages are visible only to your account. Race statistics are recorded from the time you create an account and race while signed in; earlier guest races are not recovered.",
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
      "People in your race see your progress and display name or guest label for the length of that race.",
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
      "SpeakRacer is not aimed at children. If a child plays, it should be with a grown-up who is fine with the microphone being used.",
    ],
  },
  {
    heading: "Your choices",
    bullets: [
      "Stop racing at any time — the microphone goes off when the race does.",
      "Turn the microphone off for this site in your browser settings.",
      "Clear this site's data to remove the random guest ID your browser made up.",
      "Edit your display name, change your password, or delete your account from your profile. Account deletion removes your profile and saved race history permanently.",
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
      updated="13 November 2026"
      intro="Your voice is turned into race progress without SpeakRacer storing audio or transcripts. Optional accounts keep your display name and private race statistics."
      sections={SECTIONS}
    />
  );
}
