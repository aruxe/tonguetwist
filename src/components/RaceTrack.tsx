import { useEffect, useMemo, useRef, useState } from "react";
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

  // Bots run on their own clock from the moment the race goes live and keep
  // running after the player crosses the line — every bot finishes the race.
  const [botMs, setBotMs] = useState(0);
  const botMsRef = useRef(0);
  botMsRef.current = botMs;
  const t0Ref = useRef<number | null>(null);
  const playerFinishMsRef = useRef<number | null>(null);
  const prevPhaseRef = useRef<RacePhase | null>(null);

  useEffect(() => {
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = phase;
    if (phase === "racing") {
      if (prev !== "racing") {
        t0Ref.current = Date.now();
        playerFinishMsRef.current = null;
        setBotMs(0);
      }
    } else if (phase !== "finished") {
      t0Ref.current = null;
      playerFinishMsRef.current = null;
      setBotMs(0);
    } else if (prev === "racing" && playerFinishMsRef.current === null) {
      playerFinishMsRef.current = botMsRef.current;
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== "racing" && phase !== "finished") return;
    const id = window.setInterval(() => {
      if (t0Ref.current !== null) setBotMs(Date.now() - t0Ref.current);
    }, 200);
    return () => {
      window.clearInterval(id);
      if (t0Ref.current !== null) setBotMs(Date.now() - t0Ref.current);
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

  // Your placement is locked in the moment you cross the line — bots that
  // finish after you don't push you back a place.
  const place = useMemo(() => {
    if (!finished) return null;
    const yourMs = playerFinishMsRef.current ?? botMs;
    return 1 + botState.filter((b) => b.finishMs < yourMs).length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, botMs, bots]);
  void elapsedMs;

  // The first tongue to cross the line sets the bar; every racer that crosses
  // later wears the twisted tongue. Your crossing time is frozen at your
  // finish, so bots trailing in behind you never demote you.
  const firstCrossMs = useMemo(() => {
    let m: number | null = finished ? playerFinishMsRef.current : null;
    for (const b of botState) {
      if (b.finishMs <= botMs && (m === null || b.finishMs < m)) m = b.finishMs;
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, botMs, bots]);

  const lanes = [
    {
      name: "You",
      pct: playerPct,
      color: "text-primary border-primary",
      wpm,
      you: true,
      beaten:
        finished &&
        playerFinishMsRef.current !== null &&
        firstCrossMs !== null &&
        playerFinishMsRef.current > firstCrossMs,
    },
    ...botState.map((b) => ({
      name: b.name,
      pct: b.pct,
      color: b.color,
      wpm: b.wpm,
      you: false,
      beaten:
        b.finishMs <= botMs && firstCrossMs !== null && b.finishMs > firstCrossMs,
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
            <div className={cn("track-lane relative h-16 min-w-0 flex-1", l.you && "track-lane-player")}>
              <div className="absolute inset-x-3 top-1/2 border-t-2 border-dashed border-border" />
              <div className="absolute inset-y-0 left-3 right-0">
                <div
                  className="absolute top-1/2 z-20 -translate-y-1/2 transition-[left] duration-200 ease-linear"
                  style={{ left: `calc(${l.pct}% - ${l.pct * 0.64}px)` }}
                >
                  <img
                    src={l.beaten ? twistedTongue.url : racerTongue}
                    alt=""
                    width={l.beaten ? 1508 : 1376}
                    height={l.beaten ? 702 : 768}
                    className="racer-piece w-16"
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
