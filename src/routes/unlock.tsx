import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/unlock")({
  beforeLoad: () => { throw redirect({ to: "/", statusCode: 301 }); },
  head: () => ({
    meta: [
      { title: "Start racing — SpeakRacer" },
      { name: "description", content: "Go straight to SpeakRacer and race tongue twisters with your voice." },
      { property: "og:title", content: "Start racing — SpeakRacer" },
      { property: "og:description", content: "Go straight to SpeakRacer and race tongue twisters with your voice." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
