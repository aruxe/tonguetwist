import { useEffect, useMemo, useState } from "react";
import { Car, Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RacePhase } from "@/lib/use-speech-race";

interface Bot {
  name: string;
  wpm: number;
  color: string;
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
    // Snap to whole words so bots jump car-by-car like the player.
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
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
        <span>Race track</span>
        {place !== null && (
          <span className="font-race text-sm normal-case text-primary">
            You placed {place}
            {["st", "nd", "rd"][place - 1] ?? "th"} of {lanes.length}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-2">
        {lanes.map((l) => (
          <div key={l.name} className="flex items-center gap-3">
            <div className="w-28 shrink-0 truncate text-sm">
              <span className={cn("font-semibold", l.you && "text-primary")}>{l.name}</span>
              <span className="ml-1 font-race text-xs text-muted-foreground">
                {l.wpm}
              </span>
            </div>
            <div className="relative h-10 flex-1 rounded-md bg-secondary">
              <div className="absolute inset-x-3 top-1/2 border-t-2 border-dashed border-border" />
              <div className="absolute inset-y-0 left-3 right-10">
                <div
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-200 ease-linear"
                  style={{ left: `${l.pct}%` }}
                >
                  <Car className={cn("h-7 w-7", l.color, l.pct >= 100 && "animate-bounce")} />
                </div>
              </div>
              <div className="absolute inset-y-0 right-0 flex w-8 items-center justify-center rounded-r-md border-l-2 border-dashed border-foreground/40">
                <Flag className="h-4 w-4 text-foreground" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
