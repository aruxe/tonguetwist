import { useEffect, useMemo, useState } from "react";
import { Flag, Crown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RacePhase } from "@/lib/use-speech-race";

interface Bot {
  name: string;
  wpm: number;
  color: string;
}

// Flat sticker-style tongue, tip pointing along the track.
function Tongue({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
      <g transform="rotate(-90 12 12)">
        <path
          d="M6 5C6 3.6 7 3 8.5 3h7C17 3 18 3.6 18 5v7c0 5-2 8-4 8-1 0-1.4-1.5-2-3-.6 1.5-1 3-2 3-2 0-4-3-4-8V5Z"
          fill="currentColor"
        />
        <path d="M12 6v9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

const BOT_NAMES = ["Chatterbox", "Motormouth", "Babbler", "Rapid Randy", "Gabby"];
const BOT_COLORS = ["text-bot-1", "text-bot-2", "text-bot-3"];

function makeBots(): Bot[] {
  const names = [...BOT_NAMES].sort(() => Math.random() - 0.5);
  const count = 2 + Math.round(Math.random()); // 2–3 bots
  return Array.from({ length: count }, (_, i) => ({
    name: names[i] ?? `Bot ${i + 1}`,
    wpm: Math.round(20 + Math.random() * 45), // 20–65 WPM
    color: BOT_COLORS[i] ?? "text-muted-foreground",
  }));
}

interface Props {
  phase: RacePhase;
  elapsedMs: number;
  correctCount: number;
  totalWords: number;
  wpm: number;
}

export function RaceTrack({ phase, elapsedMs, correctCount, totalWords, wpm }: Props) {
  const [bots, setBots] = useState<Bot[]>([]);

  useEffect(() => {
    if (phase === "connecting" || bots.length === 0) setBots(makeBots());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Bots run on their own clock from the moment the race goes live,
  // independent of when the player starts speaking.
  const [botMs, setBotMs] = useState(0);
  useEffect(() => {
    if (phase !== "racing") {
      if (phase !== "finished") setBotMs(0);
      return;
    }
    const t0 = Date.now();
    setBotMs(0);
    const id = window.setInterval(() => setBotMs(Date.now() - t0), 200);
    return () => {
      window.clearInterval(id);
      setBotMs(Date.now() - t0);
    };
  }, [phase]);

  const minutes = botMs / 60000;
  const playerPct = totalWords ? (correctCount / totalWords) * 100 : 0;
  const finished = phase === "finished";

  const botState = bots.map((b) => {
    // Snap to whole words so bots jump tongue-by-tongue like the player.
    const wordsDone = Math.floor(b.wpm * minutes);
    const pct = Math.min(100, (wordsDone / totalWords) * 100);
    const finishMs = (totalWords / b.wpm) * 60000;
    return { ...b, pct, finishMs };
  });

  const place = useMemo(() => {
    if (!finished) return null;
    return 1 + botState.filter((b) => b.finishMs < botMs).length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, botMs, bots]);
  void elapsedMs;

  const lanes = [
    { name: "You", pct: playerPct, color: "text-primary", wpm, you: true },
    ...botState.map((b) => ({ name: b.name, pct: b.pct, color: b.color, wpm: b.wpm, you: false })),
  ];

  return (
    <section className="game-panel bg-card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
        <span className="race-label text-foreground"><Flag className="h-5 w-5 text-primary" /> The race is on</span>
        {place !== null && (
          <span className="font-race text-sm normal-case text-primary">
            You placed {place}
            {["st", "nd", "rd"][place - 1] ?? "th"} of {lanes.length}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-3">
        {lanes.map((l) => (
          <div key={l.name} className="flex items-center gap-2 sm:gap-4">
            <div className="w-20 shrink-0 text-sm sm:w-32">
              <div className="truncate">
              <span className={cn("font-semibold", l.you && "text-primary")}>{l.name}</span>
              </div>
              <span className="text-xs font-bold text-muted-foreground">
                {l.wpm} WPM
              </span>
            </div>
            <div className={cn("track-lane relative h-14 min-w-0 flex-1", l.you && "track-lane-player")}>
              <div className="absolute inset-x-3 top-1/2 border-t-2 border-dashed border-border" />
              <div className="absolute inset-y-0 left-3 right-10">
                <div
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-200 ease-linear"
                  style={{ left: `${l.pct}%` }}
                >
                  <div className={cn("racer-piece flex h-10 w-10 items-center justify-center rounded-xl border-2 border-card bg-card", l.color, l.pct >= 100 && "animate-bounce")}><Tongue className="h-8 w-8" /></div>
                </div>
              </div>
              <div className="track-finish absolute inset-y-0 right-0 flex w-7 items-center justify-center rounded-r-lg border-l-2 border-card">
                <Crown className="h-5 w-5 fill-game-yellow text-game-ink" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
