import { botState } from "@/lib/bot-pace";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useAccount } from "@/components/AccountProvider";
import { AccountMenu } from "@/components/AccountMenu";
import { saveRaceResult } from "@/lib/account.functions";
import { SubmitTwisterCard } from "@/components/SubmitTwisterCard";
import { VoteTwisterCard } from "@/components/VoteTwisterCard";
import { Flag, Link2, Mic, RotateCcw, Square, Trophy, AudioLines, Users, Play, LoaderCircle } from "lucide-react";
import { type Quote } from "@/lib/quotes";
import { getRandomTongueTwister, reportProblematicTwister } from "@/lib/twisters.functions";
import { useSpeechRace } from "@/lib/use-speech-race";
import { useWordPronunciation } from "@/lib/use-word-pronunciation";
import { useMatchmaking, MIN_PLAYERS, MAX_PLAYERS } from "@/lib/use-matchmaking";
import {
  buildTranscriptDisplay,
  computeAccuracy,
  computeWpm,
} from "@/lib/speech-race";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { RaceTrack, type Lane } from "@/components/RaceTrack";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import tongueBackdrop from "@/assets/tongue-backdrop.png";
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
  // The live race experience stays client-rendered.
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { room?: string } => {
    const r = s["room"];
    return typeof r === "string" && /^[a-z0-9]{4,12}$/.test(r) ? { room: r } : {};
  },
  errorComponent: ({ reset }) => (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground">
      <p>Something went wrong loading SpeakRacer.</p>
      <Button onClick={() => { reset(); window.location.reload(); }} className="rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground">Try again</Button>
    </div>
  ),
  head: () => ({
    meta: [
      { title: "SpeakRacer — Tongue twister races" },
      {
        name: "description",
        content:
          "Speak tongue twisters in live races with friends and online players. Say the words, fill the track, beat everyone to the finish.",
      },
      { property: "og:title", content: "SpeakRacer — Tongue twister races" },
      {
        property: "og:description",
        content:
          "Speak tongue twisters in live races with friends and online players. Say the words, fill the track, beat everyone to the finish.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [quote, setQuote] = useState<Quote>({ text: "Enter a race to get your tongue twister", author: "Tongue twister" });
  const source = "twisters" as const;
  const [reportedText, setReportedText] = useState<string | null>(null);
  const [confirmReport, setConfirmReport] = useState(false);
  const race = useSpeechRace(quote.text);
  const [now, setNow] = useState(() => Date.now());
  const [myFinishMs, setMyFinishMs] = useState<number | null>(null);
  const { user, displayName } = useAccount();
  const mm = useMatchmaking(user ? displayName : undefined);
  const saveResult = useServerFn(saveRaceResult);
  const queryClient = useQueryClient();
  const raceOwner = useRef<string | null>(null);
  const savedRaces = useRef(new Set<string>());
  const [saveFailed, setSaveFailed] = useState(false);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const { room } = Route.useSearch();
  const navigate = Route.useNavigate();
  const inviteLink = (code: string) => `${window.location.origin}/?room=${code}`;
  const inviteFriends = async () => {
    race.stop();
    const code = Math.random().toString(36).slice(2, 8);
    void navigate({ search: { room: code }, replace: true });
    mm.findRace(code);
    try { await navigator.clipboard.writeText(inviteLink(code)); toast.success("Invite link copied — send it to your friends!"); }
    catch { toast.message("Share this link: " + inviteLink(code)); }
  };
  const copyInvite = async () => {
    if (!mm.roomCode) return;
    try { await navigator.clipboard.writeText(inviteLink(mm.roomCode)); toast.success("Invite link copied!"); }
    catch { toast.message("Share this link: " + inviteLink(mm.roomCode)); }
  };

  // A match was found: load its twister and count down to the shared start.
  useEffect(() => {
    if (!mm.match) return;
    raceOwner.current = user?.id ?? null;
    setSaveFailed(false);
    setMyFinishMs(null);
    setNow(Date.now());
    setQuote({ text: mm.match.text, author: mm.match.author });
    const secs = Math.round((mm.match.startAt - Date.now()) / 1000);
    race.start(mm.match.text, secs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mm.match?.roomId]);

  // Bot clock keeps running after you finish so bots always complete the race.
  useEffect(() => {
    if (!mm.match?.players.some((p) => p.botWpm !== undefined) || !(race.phase === "racing" || race.phase === "finished" || race.phase === "connecting")) return;
    const t = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(t);
  }, [mm.match, race.phase]);

  useEffect(() => {
    if (mm.error) toast.error(mm.error);
  }, [mm.error]);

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
  const connecting = race.phase === "connecting";
  const finished = race.phase === "finished";
  const searching = mm.searching;
  const pronunciation = useWordPronunciation(finished && !searching, quote.text);

  // Only ever show a tongue twister that belongs to the race in hand — never
  // the previous one while waiting for players or loading a new race.
  const showTwister =
    !searching &&
    mm.match !== null &&
    (race.phase === "connecting" ||
      race.phase === "racing" ||
      race.phase === "finished");

  // The text is picked the moment a search starts, so it can be read while
  // the other racers are still arriving.
  const pending = mm.match ? null : mm.pendingText;

  // Share my progress with the other racers.
  useEffect(() => {
    if (!mm.match) return;
    mm.sendProgress({
      correct: correctCount,
      wpm,
      finishMs: finished ? (myFinishMs ?? Date.now() - mm.match.startAt) : null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [correctCount, finished, mm.match?.roomId]);

  useEffect(() => {
    if (mm.match && finished && myFinishMs === null) setMyFinishMs(Date.now() - mm.match.startAt);
  }, [finished, mm.match, myFinishMs]);

  const total = race.words.length || 1;
  useEffect(() => {
    const match = mm.match;
    if (!finished || !match || myFinishMs === null || !user || raceOwner.current !== user.id) return;
    const key = `${user.id}:${match.roomId}`;
    if (savedRaces.current.has(key)) return;
    savedRaces.current.add(key);
    const placement = 1 + match.players.filter(p => {
      if (p.id === mm.myId) return false;
      const finish = p.botWpm !== undefined ? botState(p.id, p.botWpm, total, myFinishMs).finishMs : mm.progress[p.id]?.finishMs;
      return finish != null && finish < myFinishMs;
    }).length;
    void saveResult({ data: { race_key: match.roomId, twister_text: match.text, word_count: total, elapsed_ms: Math.max(1, Math.round(race.elapsedMs)), wpm, accuracy, placement, player_count: match.players.length } }).then(() => {
      setSaveFailed(false);
      void queryClient.invalidateQueries({ queryKey: ['account'] });
      void queryClient.invalidateQueries({ queryKey: ['race-history'] });
    }).catch(() => { savedRaces.current.delete(key); setSaveFailed(true); });
    // Save once per completed race; retry only on an explicit request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, myFinishMs, mm.match?.roomId, user?.id, saveAttempt]);
  const lanes: Lane[] = (searching ? mm.waitingPlayers : mm.match?.players ?? [])
    .map((p) => {
      const pr = mm.progress[p.id];
      if (!searching && p.botWpm !== undefined && mm.match) {
        const elapsed = Math.max(0, now - mm.match.startAt);
        const b = botState(p.id, p.botWpm, total, elapsed);
        return {
          id: p.id, name: p.name, pct: (b.done / total) * 100,
          wpm: b.wpm, you: false,
          finishMs: b.finishMs,
        };
      }
      return {
        id: p.id,
        name: p.id === mm.myId ? "You" : p.name,
        pct: searching ? 0 : Math.min(100, ((pr?.correct ?? 0) / total) * 100),
        wpm: searching ? 0 : pr?.wpm ?? 0,
        you: p.id === mm.myId,
        finishMs: searching ? null : pr?.finishMs ?? null,
      };
    })
    .sort((a, b) => Number(b.you) - Number(a.you));

  const startRace = () => {
    race.stop();
    mm.findRace(mm.roomCode ?? room ?? null);
  };
  const leavePrivate = () => {
    mm.cancel();
    void navigate({ search: {}, replace: true });
  };

  const reportTwister = async () => {
    if (racing || connecting || reportedText === quote.text) return;
    try {
      await reportProblematicTwister({ data: { text: quote.text } });
      setReportedText(quote.text);
    } catch {
      // Reporting failed silently.
    }
  };

  return (
    <div className="game-shell min-h-screen bg-background">
      <div className="arena-banner"><img src={tongueBackdrop} alt="" width={1536} height={1024} /></div>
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
          <div className="flex flex-wrap items-center gap-2">
            <AccountMenu />
            <Button asChild variant="gameOutline" className="h-10 px-4 text-sm">
              <Link to="/about">About</Link>
            </Button>
          </div>
          {racing && (
            <div className="flex items-center gap-2 h-10 rounded-xl border border-border bg-card px-4 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-live animate-pulse-live" />
              <span className="font-race text-sm text-live">LIVE</span>
            </div>
          )}
        </header>


        {/* Race track */}
        <RaceTrack
          lanes={lanes}
          waiting={
            searching
              ? `Waiting for at least ${MIN_PLAYERS} racers (up to ${MAX_PLAYERS})…`
              : "Press “Enter a race” to join other online racers."
          }
        >
          {showTwister ? (
            <div className="border-t-2 border-border mt-5 pt-5">
              <p className="race-text text-lg leading-relaxed sm:text-xl">
                {race.words.map((w, i) => (
                  <span key={i}>
                    {finished ? (
                      <Button
                        variant="raceWord"
                        onClick={() => void pronunciation.pronounce(w.word, i)}
                        aria-label={`Pronounce ${w.word}`}
                        aria-busy={pronunciation.selectedIndex === i && pronunciation.loading}
                        aria-pressed={pronunciation.selectedIndex === i}
                        title={pronunciation.selectedIndex === i ? (pronunciation.loading ? "Loading pronunciation…" : "Playing pronunciation") : `Pronounce ${w.word}`}
                        className={cn(
                          "text-correct",
                          pronunciation.selectedIndex === i && "bg-accent text-accent-foreground",
                        )}
                      >
                        {w.word}
                      </Button>
                    ) : <span
                      className={cn(
                        "transition-colors duration-150",
                        w.status === "correct" && "text-correct",
                        w.status === "pending" && "text-foreground",
                        w.status === "current" &&
                          "rounded bg-accent text-foreground",
                      )}
                    >
                      {w.word}
                    </span>}
                    {w.sep}
                  </span>
                ))}
              </p>
              {finished && (
                <div className="mt-4">
                  <Button
                    variant="gameOutline"
                    onClick={() => pronunciation.selectedIndex === -1 ? pronunciation.stop() : void pronunciation.playTwister()}
                    aria-label={pronunciation.selectedIndex === -1 ? "Stop tongue twister playback" : "Play entire tongue twister"}
                    title={pronunciation.selectedIndex === -1 ? "Stop tongue twister playback" : "Play entire tongue twister"}
                    aria-busy={pronunciation.selectedIndex === -1 && pronunciation.loading}
                  >
                    {pronunciation.selectedIndex === -1
                      ? pronunciation.loading ? <LoaderCircle className="motion-safe:animate-spin" /> : <Square />
                      : <Play />}
                    Listen to whole sentence
                  </Button>
                </div>
              )}
            </div>
          ) : pending ? (
            <div className="border-t-2 border-border mt-5 pt-5">
              <p className="race-text text-lg leading-relaxed text-muted-foreground sm:text-xl">
                {pending.text}
              </p>
            </div>
          ) : null}
        </RaceTrack>



        {/* Utterance */}
        {racing && (
          <section className="game-panel bg-card p-5">
            <div className="race-label text-game-ink">
              <AudioLines className="h-5 w-5 text-primary" /> Utterance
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
            {saveFailed && <div className="mt-3 text-sm text-destructive"><p>Your race statistics could not be saved.</p><Button variant="gameOutline" onClick={() => { setSaveFailed(false); setSaveAttempt(n => n + 1); }}>Retry saving</Button></div>}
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
          ) : searching ? (
            <>
              <div className="inline-flex items-center gap-3 rounded-xl bg-primary px-8 py-4 text-primary-foreground">
                <Users className="h-5 w-5 animate-pulse" />
                <span className="text-base font-semibold">
                  {mm.roomCode ? "Private room" : "Waiting for players"}
                  <span className="race-dots" aria-hidden="true">
                    <span className="race-dot">.</span>
                    <span className="race-dot">.</span>
                    <span className="race-dot">.</span>
                  </span>
                </span>

              </div>
              {mm.roomCode && (
                <Button variant="gameOutline" onClick={copyInvite} className="h-14 gap-2 px-6">
                  <Link2 className="h-4 w-4" />
                  Copy invite link
                </Button>
              )}
              {mm.roomCode && mm.isHost && (
                <Button variant="game" onClick={mm.startPrivate} disabled={mm.waitingCount < MIN_PLAYERS} className="h-14 px-6 disabled:opacity-60">
                  Start race
                </Button>
              )}
              <Button
                variant="gameOutline"
                onClick={mm.roomCode ? leavePrivate : mm.cancel}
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
              {connecting ? "Connecting…" : room ? (finished ? "Race friends again" : "Join friends' race") : finished ? "Find another race" : "Enter a race"}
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
          {!racing && !searching && room ? (
            <Button variant="gameOutline" onClick={leavePrivate} className="h-16 px-8 text-lg">
              Leave private room
            </Button>
          ) : null}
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

        {/* Text info + report */}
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
        {finished && (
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
        )}

        {/* Invite friends */}
        {!racing && !searching && !connecting && !room && (
          <section className="game-panel bg-card p-6 text-center sm:p-8">
            <Users className="mx-auto h-8 w-8 text-primary" />
            <h2 className="mt-3 font-display text-2xl font-bold text-game-ink">
              Race your friends
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground sm:text-base">
              Open a private room and send the invite link to your friends — up
              to five tongues on the track.
            </p>
            <Button variant="game" onClick={inviteFriends} className="mt-5 h-14 gap-2 px-8 text-lg">
              <Link2 className="h-5 w-5" />
              Invite friends
            </Button>
          </section>
        )}
        <SubmitTwisterCard />
        <VoteTwisterCard />
      </div>

      <SiteFooter />
    </div>
  );
}
