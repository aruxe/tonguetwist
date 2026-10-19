import { useEffect, useMemo, useState } from "react";
import { Flag } from "lucide-react";
import racerTongue from "@/assets/racer-tongue.png";
import twistedTongue from "@/assets/twisted-tongue.png.asset.json";
import { cn } from "@/lib/utils";
import type { RacePhase } from "@/lib/use-speech-race";

interface Bot {
  name: string;
  wpm: number;
  color: string;
}

const BOT_NAMES = ["Chatterbox", "Motormouth", "Babbler", "Rapid Randy", "Gabby"];
const BOT_COLORS = ["text-bot-1 border-bot-1", "text-bot-2 border-bot-2", "text-bot-3 border-bot-3"];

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

  // Who crossed the line, and who beat them. A racer that finished but was
  // beaten by someone else wears the twisted tongue instead of the racing one.
  const rankOf = useMemo(() => {
    if (!finished) return null;
    const crossed = [
      { name: "You", finishMs: botMs },
      ...botState
        .filter((b) => b.finishMs <= botMs)
        .map((b) => ({ name: b.name, finishMs: b.finishMs })),
    ];
    return new Map<string, number>(
      crossed.map((row, i): [string, number] => [
        row.name,
        1 +
          crossed.filter(
            (other, j) =>
              j !== i &&
              (other.finishMs < row.finishMs ||
                (other.finishMs === row.finishMs && j < i)),
          ).length,
      ]),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, botMs, bots]);

  const lanes = [
    {
      name: "You",
      pct: playerPct,
      color: "text-primary border-primary",
      wpm,
      you: true,
      beaten: rankOf !== null && playerPct >= 100 && (rankOf.get("You") ?? 1) > 1,
    },
    ...botState.map((b) => ({
      name: b.name,
      pct: b.pct,
      color: b.color,
      wpm: b.wpm,
      you: false,
      beaten: rankOf !== null && b.finishMs <= botMs && (rankOf.get(b.name) ?? 1) > 1,
    })),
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
              <span className={cn("font-semibold", l.you ? "text-primary" : l.color)}>{l.name}</span>
              </div>
              <span className="text-xs font-bold text-muted-foreground">
                {l.wpm} WPM
              </span>
            </div>
            <div className={cn("track-lane relative h-14 min-w-0 flex-1", l.you && "track-lane-player")}>
              <div className="absolute inset-x-3 top-1/2 border-t-2 border-dashed border-border" />
              <div className="absolute inset-y-0 left-3 right-0">
                <div
                  className="absolute top-1/2 z-20 -translate-y-1/2 transition-[left] duration-200 ease-linear"
                  style={{ left: `calc(${l.pct}% - ${l.pct * 0.36}px)` }}
                >
                  <img
                    src={l.beaten ? twistedTongue.url : racerTongue}
                    alt=""
                    width={l.beaten ? 1508 : 1376}
                    height={l.beaten ? 702 : 768}
                    className="racer-piece w-9"
                  />
                </div>
              </div>
              <div className="track-finish absolute inset-y-0 right-0 z-0 w-4 rounded-r-lg" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
