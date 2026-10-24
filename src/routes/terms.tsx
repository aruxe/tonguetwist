import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, type LegalSection } from "@/components/LegalPage";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — SpeakRacer" },
      {
        name: "description",
        content:
          "The rules for playing SpeakRacer: the shared password, using your own voice, bot races, reporting tongue twisters, and what the game doesn't guarantee.",
      },
      { property: "og:title", content: "Terms of Service — SpeakRacer" },
      {
        property: "og:description",
        content:
          "The rules for playing SpeakRacer: the shared password, using your own voice, bot races, reporting tongue twisters, and what the game doesn't guarantee.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://vxar.lovable.app/terms" }],
  }),
  component: Terms,
});

const SECTIONS: LegalSection[] = [
  {
    heading: "What you're playing",
    body: [
      "SpeakRacer is a tongue twister race you play by speaking out loud. A twister appears, live speech-to-text listens for your words in order, and the first tongue to the finish line wins.",
    ],
    bullets: [
      "There is no account to make and no name to choose — you race as a guest.",
      "Public races prioritize other visitors. If you're waiting alone, simulated bots join gradually. You can also invite friends to a private room.",
      "A race holds between two and six racers.",
    ],
  },
  {
    heading: "The password",
    body: [
      "The game sits behind a password that the person who invited you shares with you. Please don't post it publicly or pass it on to people who weren't invited — it's the only thing keeping the lobby private.",
      "The password can be changed or withdrawn at any time, and races can be closed without warning.",
    ],
  },
  {
    heading: "Use your own voice",
    body: ["A few simple rules about what goes into the microphone:"],
    bullets: [
      "Speak for yourself — use your own live voice.",
      "Don't play back recordings, other people's voices, or anything you don't have the right to use.",
      "Nothing unlawful, threatening, hateful or harassing — the microphone is a race lane, not a soapbox.",
      "You're responsible for whatever the microphone picks up, including background noise and other people talking nearby.",
    ],
  },
  {
    heading: "Racing bots",
    body: [
      "Bots are simulated opponents, not real people. They join public matchmaking when nobody else is waiting, and are replaced if a real visitor joins before the match is formed. Their names and speeds are invented, and they keep racing after you finish. Private friend rooms never add bots.",
    ],
  },
  {
    heading: "Reporting a tongue twister",
    body: [
      "If a twister is awkward, unworkable or simply wrong, press Report under it and confirm. It is then marked as problematic and never picked for a race again.",
      "A report can't be undone from inside the game, so only press it for twisters that genuinely shouldn't be raced.",
    ],
  },
  {
    heading: "No guarantees",
    body: [
      "SpeakRacer is an experimental party game, offered as it is. Speech-to-text mishears people, especially over a laptop microphone in a noisy room, so a word you are sure you said may not fill in.",
      "Words per minute, accuracy and finish order are for fun. They aren't a measured skill, a certification, or anything to argue with your friends about for more than a minute.",
      "The game can be interrupted, changed, or stopped at any time, and there's no uptime promise behind it.",
    ],
  },
  {
    heading: "The twister library",
    body: [
      "Tongue twisters can be added, edited or removed at any time. Reporting one only affects that one twister; the rest of the library keeps turning up.",
    ],
  },
  {
    heading: "These terms changing",
    body: [
      "These rules may be updated as the game grows. The date at the top of this page shows which version you're reading, and playing after an update means you're happy with it.",
    ],
  },
  {
    heading: "No support desk",
    body: [
      "There's no help inbox behind SpeakRacer. If someone sent you the password, they're the person to ask. For a bad tongue twister, the Report button under it is the fastest route.",
    ],
  },
];

function Terms() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of Service"
      updated="24 October 2026"
      intro="These are the rules for playing SpeakRacer. They're written in plain language on purpose, and the short version is: bring your own voice, don't spoil the race for anyone else, and expect the game to be rough around the edges."
      sections={SECTIONS}
    />
  );
}
