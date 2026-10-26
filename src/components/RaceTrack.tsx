import type { ReactNode } from "react";
import { Flag } from "lucide-react";
import racerTongue from "@/assets/racer-tongue.png";
import twistedTongue from "@/assets/twisted-tongue.png.asset.json";
import { cn } from "@/lib/utils";

export interface Lane {
  id: string;
  name: string;
  pct: number;
  wpm: number;
  you: boolean;
  /** Ms after race start when this racer crossed the line, or null. */
  finishMs: number | null;
}

const LANE_COLORS = ["text-bot-1", "text-bot-2", "text-bot-3"];

export function RaceTrack({
  lanes,
  waiting,
  children,
}: {
  lanes: Lane[];
  waiting?: string;
  children?: ReactNode;
}) {
  const finishes = lanes.map((l) => l.finishMs).filter((m): m is number => m !== null);
  const firstCross = finishes.length ? Math.min(...finishes) : null;
  const me = lanes.find((l) => l.you);
  const place =
    me?.finishMs != null ? 1 + finishes.filter((m) => m < me.finishMs!).length : null;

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
      {lanes.length === 0 ? (
        <p className="py-6 text-center font-semibold text-muted-foreground">{waiting}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {lanes.map((l, i) => {
            const beaten = l.finishMs !== null && firstCross !== null && l.finishMs > firstCross;
            const winner = l.finishMs !== null && firstCross !== null && l.finishMs === firstCross;
            return (
              <div key={l.id} className="flex items-center gap-2 sm:gap-4">
                <div className="w-20 shrink-0 text-sm sm:w-32">
                  <div className="truncate">
                    <span className={cn("font-semibold", l.you ? "text-primary" : LANE_COLORS[i % LANE_COLORS.length])}>
                      {l.name}{l.you && " (you)"}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-muted-foreground">{l.wpm} WPM</span>
                </div>
                <div className={cn("track-lane relative h-16 min-w-0 flex-1", l.you && "track-lane-player", winner && "track-lane-winner")}>
                  <div className="absolute inset-x-3 top-1/2 border-t-2 border-dashed border-border" />
                  <div className="absolute inset-y-0 left-3 right-0">
                    <div
                      className="absolute top-1/2 z-20 -translate-y-1/2 transition-[left] duration-200 ease-linear"
                      style={{ left: `calc(${l.pct}% - ${l.pct * 0.64}px)` }}
                    >
                      <img
                        src={beaten ? twistedTongue.url : racerTongue}
                        alt=""
                        width={beaten ? 1508 : 1376}
                        height={beaten ? 828 : 768}
                        className="racer-piece w-16"
                      />
                    </div>
                  </div>
                  <div className="track-finish absolute inset-y-0 right-0 z-0 w-4 rounded-r-lg" />
                </div>
              </div>
            );
          })}
        </div>
      )}
      {children}
    </section>
  );
}
