import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Flag, Mic, RotateCcw, Shuffle, Square, Trophy, AudioLines, Crown } from "lucide-react";
import { requireSiteUnlocked } from "@/lib/gate.functions";
import { pickFrom, QUOTES, TEXT_SOURCES, type Quote, type TextSource } from "@/lib/quotes";
import { getRandomTypeRacerText } from "@/lib/typeracer.functions";
import {
  getRandomTongueTwister,
  reportProblematicTwister,
} from "@/lib/twisters.functions";
import { useSpeechRace } from "@/lib/use-speech-race";
import {
  buildTranscriptDisplay,
  computeAccuracy,
  computeWpm,
} from "@/lib/speech-race";
import { cn } from "@/lib/utils";
import { RaceTrack } from "@/components/RaceTrack";
import { Button } from "@/components/ui/button";
import tongueBackdrop from "@/assets/glansiga-tungor.png.asset.json";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/")({
  // Client-side loader so the stored unlock token can be sent (iframe previews may block cookies).
  ssr: false,
  loader: () => requireSiteUnlocked(),
  errorComponent: ({ reset }) => (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground">
      <p>Something went wrong loading SpeakRacer.</p>
      <Button onClick={() => { reset(); window.location.reload(); }} className="rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground">Try again</Button>
    </div>
  ),
  head: () => ({
    meta: [
      { title: "SpeakRacer — TypeRacer for your voice" },
      {
        name: "description",
        content:
          "Race against the clock by speaking famous quotes aloud. Live speech-to-text tracks your words per minute and accuracy, with a new random quote every race.",
      },
      { property: "og:title", content: "SpeakRacer — TypeRacer for your voice" },
      {
        property: "og:description",
        content:
          "Race against the clock by speaking famous quotes aloud. Live speech-to-text tracks your words per minute and accuracy, with a new random quote every race.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [quote, setQuote] = useState<Quote>(() => QUOTES[0] ?? { text: "Ready to race", author: "SpeakRacer" });
  const [source, setSource] = useState<TextSource>("typeracer");
  const [loadingText, setLoadingText] = useState(false);
  const [reportedText, setReportedText] = useState<string | null>(null);
  const [confirmReport, setConfirmReport] = useState(false);
  const race = useSpeechRace(quote.text);
  const fetchNext = async (current?: Quote): Promise<Quote> => {
    if (source === "quotes") return pickFrom(QUOTES, current);
    setLoadingText(true);
    try {
      return source === "twisters"
        ? await getRandomTongueTwister({ data: { excludeText: current?.text } })
        : await getRandomTypeRacerText({ data: { excludeText: current?.text } });
    } catch {
      return pickFrom(QUOTES, current);
    } finally {
      setLoadingText(false);
    }
  };

  const changeSource = (next: TextSource) => {
    if (next === source || racing || connecting) return;
    race.stop();
    setSource(next);
    if (next === "quotes") {
      setQuote(pickFrom(QUOTES));
    } else {
      setLoadingText(true);
      const load =
        next === "twisters"
          ? getRandomTongueTwister({ data: {} })
          : getRandomTypeRacerText({ data: {} });
      load
        .then(setQuote)
        .catch(() => setQuote(pickFrom(QUOTES)))
        .finally(() => setLoadingText(false));
    }
  };

  useEffect(() => {
    fetchNext().then(setQuote);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const correctCount = race.words.filter((w) => w.status === "correct").length;
  const wpm = computeWpm(correctCount, race.elapsedMs);
  const wrongCount = race.spokenSoFar.length - correctCount;
  const accuracy = computeAccuracy(correctCount, Math.max(0, wrongCount));
  const progress = Math.round((correctCount / race.words.length) * 100);
  const seconds = (race.elapsedMs / 1000).toFixed(1);
  const hears = buildTranscriptDisplay(
    race.words.map((w) => w.norm),
    race.spokenSoFar,
  );

  const racing = race.phase === "racing";
  const connecting = race.phase === "connecting" || loadingText;
  const finished = race.phase === "finished";

  const startRace = async () => {
    if (finished) {
      const next = await fetchNext(quote);
      setQuote(next);
      race.start(next.text);
    } else {
      race.start(quote.text);
    }
  };

  const shuffle = async () => {
    if (racing || connecting) return;
    race.stop();
    setQuote(await fetchNext(quote));
  };

  const reportTwister = async () => {
    if (racing || connecting || reportedText === quote.text) return;
    race.stop();
    try {
      await reportProblematicTwister({ data: { text: quote.text } });
      setReportedText(quote.text);
      setQuote(await fetchNext(quote));
    } catch {
      // Reporting failed silently — keep the current twister.
    }
  };

  return (
    <div className="game-shell min-h-screen bg-background">
      <div className="arena-banner"><img src={tongueBackdrop.url} alt="" width={1536} height={1024} /></div>
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 sm:px-8">
        {/* Header */}
        <header className="flex min-h-32 flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="brand-wordmark">
              <span>Speak</span><span>Racer</span>
            </h1>
            <p className="mt-3 text-sm font-extrabold text-game-ink">
              Your voice. Your race. Your crown.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border-2 border-card bg-game-yellow px-4 py-2 font-extrabold text-game-ink"><Crown className="h-5 w-5" /> {racing ? "RACE ON!" : finished ? "FINISH LINE!" : "READY TO RACE?"}</div>
          {racing && (
            <div className="flex items-center gap-2 h-10 rounded-xl border border-border bg-card px-4 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-live animate-pulse-live" />
              <span className="font-race text-sm text-live">LIVE</span>
            </div>
          )}
        </header>


        {/* Race track */}
        <RaceTrack
          phase={race.phase}
          elapsedMs={race.elapsedMs}
          correctCount={correctCount}
          totalWords={race.words.length}
          wpm={wpm}
        />

        {/* The text to speak */}
        <section className="game-panel bg-card p-5 sm:p-8">
          <div className="race-label mb-5 text-primary"><Mic className="h-5 w-5" /> Speak to the finish</div>
          <p className="race-text text-xl leading-relaxed sm:text-2xl">
            {race.words.map((w, i) => (
              <span key={i}>
                <span
                  className={cn(
                    "transition-colors duration-150",
                    w.status === "correct" && "text-correct",
                    w.status === "pending" && "text-foreground",
                    w.status === "current" &&
                      "rounded bg-accent text-foreground animate-caret",
                  )}
                >
                  {w.word}
                </span>
                {w.sep}
              </span>
            ))}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm text-muted-foreground">
            <span>— {quote.author}</span>
          </div>
        </section>

        {/* Deepgram hears */}
        {racing && (
          <section className="game-panel bg-card p-5">
            <div className="race-label text-game-ink">
              <AudioLines className="h-5 w-5 text-primary" /> Deepgram hears
            </div>
            <p className="font-race mt-3 leading-relaxed">
              {hears.accepted
                .slice(-12)
                .map((w, i) => (
                  <span key={i} className="font-semibold">
                    {w}{" "}
                  </span>
                ))}
              {hears.pending && (
                <span className="italic text-muted-foreground">
                  {hears.pending}{" "}
                </span>
              )}
              {race.interim && <span>{race.interim} </span>}
            </p>
          </section>
        )}

        {/* Error */}
        {race.error && (
          <section className="rounded-xl border border-destructive bg-card p-4 text-sm text-destructive">
            {race.error}
          </section>
        )}

        {/* Results */}
        {finished && (
          <section className="game-panel border-primary bg-game-yellow p-8 text-center">
            <Trophy className="mx-auto h-10 w-10 text-primary" />
            <h2 className="mt-3 text-2xl font-bold">Finished!</h2>
            <p className="mt-2 text-muted-foreground">
              You spoke {race.words.length} words in {seconds}s at{" "}
              <span className="font-bold text-primary">{wpm} WPM</span> with{" "}
              <span className="font-bold text-primary">{accuracy}%</span>{" "}
              accuracy.
            </p>
          </section>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 py-2">
          {race.countdown !== null ? (
            <>
              <div className="inline-flex items-center gap-3 rounded-xl bg-primary px-8 py-4 text-primary-foreground">
                <span className="animate-pulse font-race text-3xl font-bold leading-none">
                  {race.countdown}
                </span>
                <span className="text-base font-semibold">Get ready…</span>
              </div>
              <Button
                variant="gameOutline"
                onClick={race.stop}
                className="inline-flex items-center gap-2 h-14 rounded-xl border border-border bg-card px-6 py-4 font-semibold text-foreground transition-colors hover:bg-accent"
              >
                <Square className="h-4 w-4" />
                Cancel
              </Button>
            </>
          ) : !racing ? (
            <Button
              variant="game"
              onClick={startRace}
              disabled={connecting}
              className="h-16 gap-3 px-10 text-lg disabled:opacity-60"
            >
              <Mic className="h-5 w-5" />
              {connecting ? "Connecting…" : finished ? "Race again" : "Start racing"}
            </Button>
          ) : (
            <Button
              variant="destructive"
              onClick={race.stop}
              className="inline-flex items-center gap-2 h-16 rounded-xl bg-destructive px-8 py-4 text-lg font-bold text-destructive-foreground transition-transform hover:scale-105"
            >
              <Square className="h-5 w-5" />
              Stop
            </Button>
          )}
          {(finished || race.phase === "error") && (
            <Button
              variant="gameOutline"
              onClick={() => race.stop()}
              className="inline-flex items-center gap-2 h-14 rounded-xl border border-border bg-card px-6 py-4 font-semibold text-foreground hover:bg-accent"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          )}
        </div>

        {/* Quote info + shuffle */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-y-2 border-border py-5">
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Text
            </div>
            <div className="mt-1 truncate text-sm font-semibold">
              {quote.author}
            </div>
            <div className="text-xs text-muted-foreground">
              {race.words.length} words · a new random text every race
            </div>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className="source-picker flex min-w-0 flex-wrap">
              {TEXT_SOURCES.map((s) => (
                <Button
                  variant="ghost"
                  aria-pressed={source === s.id}
                  key={s.id}
                  onClick={() => changeSource(s.id)}
                  disabled={racing || connecting}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                    source === s.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                    (racing || connecting) && "opacity-50",
                  )}
                >
                  {s.label}
                </Button>
              ))}
            </div>
            <Button
              variant="gameOutline"
              onClick={shuffle}
              disabled={racing || connecting}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 h-10 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent",
                (racing || connecting) && "opacity-50",
              )}
            >
              <Shuffle className="h-4 w-4" />
              Shuffle
            </Button>
            {source === "twisters" && (
              <>
                <Button
                  variant="gameOutline"
                  onClick={() => setConfirmReport(true)}
                  disabled={racing || connecting || reportedText === quote.text}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 h-10 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent",
                    (racing || connecting || reportedText === quote.text) && "opacity-50",
                  )}
                >
                  <Flag className="h-4 w-4" />
                  {reportedText === quote.text ? "Reported" : "Report"}
                </Button>
                <AlertDialog
                  open={confirmReport}
                  onOpenChange={(open) => !racing && setConfirmReport(open)}
                >
                  <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Report this tongue twister?</AlertDialogTitle>
                      <AlertDialogDescription>
                        It will be marked as problematic and won't be picked for
                        racing again.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep racing it</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => {
                          setConfirmReport(false);
                          void reportTwister();
                        }}
                      >
                        Report it
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            )}
          </div>
        </section>

        {/* Stats bar */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "WPM", value: String(wpm) },
            { label: "Accuracy", value: `${accuracy}%` },
            { label: "Time", value: `${seconds}s` },
            { label: "Progress", value: `${progress}%` },
          ].map((s) => (
            <div
              key={s.label}
              className="stat-tile p-4 text-center"
            >
              <div className="font-display text-3xl font-bold text-game-ink">
                {s.value}
              </div>
              <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
                {s.label}
              </div>
            </div>
          ))}
        </section>
      </div>


    </div>
  );
}
