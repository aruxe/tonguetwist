import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Flag, Mic, RotateCcw, Shuffle, Square, Trophy } from "lucide-react";
import { requireSiteUnlocked } from "@/lib/gate.functions";
import { checkKeyterm, reportKeyterm } from "@/lib/keyterms.functions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { pickFrom, QUOTES, TONGUE_TWISTERS, TEXT_SOURCES, type Quote, type TextSource } from "@/lib/quotes";
import { getRandomTypeRacerText } from "@/lib/typeracer.functions";
import { useSpeechRace } from "@/lib/use-speech-race";
import { buildTranscriptDisplay, computeAccuracy, computeWpm, tokenize } from "@/lib/speech-race";
import { cn } from "@/lib/utils";
import { RaceTrack } from "@/components/RaceTrack";

export const Route = createFileRoute("/")({
  loader: () => requireSiteUnlocked(),
  errorComponent: ({ reset }) => (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground">
      <p>Something went wrong loading SpeakRacer.</p>
      <button onClick={() => { reset(); window.location.reload(); }} className="rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground">Try again</button>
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
  const [quote, setQuote] = useState<Quote>(() => QUOTES[0]!);
  const [source, setSource] = useState<TextSource>("typeracer");
  const [loadingText, setLoadingText] = useState(false);
  const race = useSpeechRace(quote.text);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTerm, setReportTerm] = useState("");
  const [reportStatus, setReportStatus] = useState<
    "idle" | "checking" | "sending" | "sent" | "duplicate" | "error"
  >("idle");

  const openReport = () => {
    setReportTerm("");
    setReportStatus("idle");
    setReportOpen(true);
  };

  const submitReport = async () => {
    const term = reportTerm.trim().slice(0, 100);
    if (!term || reportStatus === "checking" || reportStatus === "sending") return;
    setReportStatus("checking");
    try {
      const { exists } = await checkKeyterm({ data: { term } });
      if (exists) {
        setReportStatus("duplicate");
        return;
      }
      setReportStatus("sending");
      const result = await reportKeyterm({ data: { term } });
      setReportStatus(result.ok ? "sent" : result.reason === "duplicate" ? "duplicate" : "error");
    } catch {
      setReportStatus("error");
    }
  };

  const fetchNext = async (current?: Quote): Promise<Quote> => {
    if (source === "quotes") return pickFrom(QUOTES, current);
    if (source === "twisters") return pickFrom(TONGUE_TWISTERS, current);
    setLoadingText(true);
    try {
      return await getRandomTypeRacerText({ data: { excludeText: current?.text } });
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
    setQuote(
      next === "twisters"
        ? pickFrom(TONGUE_TWISTERS)
        : next === "quotes"
          ? pickFrom(QUOTES)
          : quote,
    );
    if (next === "typeracer") {
      setLoadingText(true);
      getRandomTypeRacerText({ data: {} })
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

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex max-w-4xl flex-col gap-10 px-6 py-10">
        {/* Header */}
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Speak<span className="text-primary">Racer</span>
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              TypeRacer, but for your voice. Read the quote aloud — fast and
              clear.
            </p>
          </div>
          {racing && (
            <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-live animate-pulse-live" />
              <span className="font-race text-sm text-live">LIVE</span>
            </div>
          )}
        </header>

        {/* Quote info + shuffle */}
        <section className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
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
          <div className="flex shrink-0 items-center gap-2">
            <div className="flex rounded-full border border-border p-1">
              {TEXT_SOURCES.map((s) => (
                <button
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
                </button>
              ))}
            </div>
            <button
              onClick={shuffle}
              disabled={racing || connecting}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent",
                (racing || connecting) && "opacity-50",
              )}
            >
              <Shuffle className="h-4 w-4" />
              Shuffle
            </button>
          </div>
        </section>

        {/* Stats bar */}
        <section className="grid grid-cols-4 gap-3">
          {[
            { label: "WPM", value: String(wpm) },
            { label: "Accuracy", value: `${accuracy}%` },
            { label: "Time", value: `${seconds}s` },
            { label: "Progress", value: `${progress}%` },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-border bg-card p-4 text-center"
            >
              <div className="font-race text-2xl font-bold text-primary">
                {s.value}
              </div>
              <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
                {s.label}
              </div>
            </div>
          ))}
        </section>

        {/* Race track */}
        <RaceTrack
          phase={race.phase}
          elapsedMs={race.elapsedMs}
          correctCount={correctCount}
          totalWords={race.words.length}
          wpm={wpm}
        />

        {/* The text to speak */}
        <section className="rounded-2xl border border-border bg-card p-8">
          <p className="font-race text-xl leading-relaxed sm:text-2xl">
            {race.words.map((w, i) => (
              <span key={i}>
                <span
                  className={cn(
                    "transition-colors duration-150",
                    w.status === "correct" && "text-correct",
                    w.status === "pending" && "text-muted-foreground",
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
            <button
              onClick={openReport}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-semibold hover:bg-accent"
            >
              <Flag className="h-3 w-3" />
              Report a word
            </button>
          </div>
        </section>

        {/* Live transcript */}
        {(racing || race.interim || race.spokenSoFar.length > 0) && (
          <section className="rounded-xl border border-border bg-card p-4">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Deepgram hears
            </div>
            {(() => {
              const all = race.interim
                ? [...race.spokenSoFar, ...tokenize(race.interim)]
                : race.spokenSoFar;
              const { accepted, pending } = buildTranscriptDisplay(
                race.words.map((w) => w.norm),
                all,
              );
              const shown = accepted.slice(-12).join(" ");
              return (
                <p className="mt-2 font-race text-sm leading-relaxed">
                  <span className="text-muted-foreground">{shown}</span>
                  {shown && pending ? " " : ""}
                  {pending ? (
                    <span className="text-destructive line-through">{pending}</span>
                  ) : null}
                </p>
              );
            })()}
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
          <section className="rounded-2xl border border-primary bg-card p-8 text-center">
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
        <div className="flex items-center justify-center gap-3 pb-8">
          {race.countdown !== null ? (
            <>
              <div className="inline-flex items-center gap-3 rounded-full bg-primary px-8 py-4 text-primary-foreground">
                <span className="animate-pulse font-race text-3xl font-bold leading-none">
                  {race.countdown}
                </span>
                <span className="text-base font-semibold">Get ready…</span>
              </div>
              <button
                onClick={race.stop}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 py-4 font-semibold text-foreground transition-colors hover:bg-accent"
              >
                <Square className="h-4 w-4" />
                Cancel
              </button>
            </>
          ) : !racing ? (
            <button
              onClick={startRace}
              disabled={connecting}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-4 text-lg font-bold text-primary-foreground transition-transform hover:scale-105 disabled:opacity-60"
            >
              <Mic className="h-5 w-5" />
              {connecting ? "Connecting…" : finished ? "Race again" : "Start racing"}
            </button>
          ) : (
            <button
              onClick={race.stop}
              className="inline-flex items-center gap-2 rounded-full bg-destructive px-8 py-4 text-lg font-bold text-destructive-foreground transition-transform hover:scale-105"
            >
              <Square className="h-5 w-5" />
              Stop
            </button>
          )}
          {(finished || race.phase === "error") && (
            <button
              onClick={() => race.stop()}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 py-4 font-semibold text-foreground hover:bg-accent"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          )}
        </div>
      </div>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report a word</DialogTitle>
            <DialogDescription>
              Flag a word that should be reviewed. Each word can only be reported once.
            </DialogDescription>
          </DialogHeader>
          {reportStatus === "sent" ? (
            <p className="text-sm text-correct">
              Reported “{reportTerm.trim()}” — thanks!
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitReport();
              }}
              className="flex flex-col gap-3"
            >
              <Input
                value={reportTerm}
                onChange={(e) => {
                  setReportTerm(e.target.value);
                  setReportStatus("idle");
                }}
                placeholder="Type the word…"
                maxLength={100}
                autoFocus
              />
              {reportStatus === "duplicate" && (
                <p className="text-sm text-destructive">
                  “{reportTerm.trim()}” has already been reported.
                </p>
              )}
              {reportStatus === "error" && (
                <p className="text-sm text-destructive">Something went wrong, try again.</p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    !reportTerm.trim() ||
                    reportStatus === "checking" ||
                    reportStatus === "sending"
                  }
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                >
                  <Flag className="h-3.5 w-3.5" />
                  {reportStatus === "checking"
                    ? "Checking…"
                    : reportStatus === "sending"
                      ? "Sending…"
                      : "Report"}
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
