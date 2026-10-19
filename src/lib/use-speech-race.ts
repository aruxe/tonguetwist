import { useCallback, useEffect, useRef, useState } from "react";
import { getDeepgramToken } from "./deepgram.functions";
import stopwordsRaw from "./stopwords.txt?raw";
import {
  buildWords,
  matchProgress,
  tokenize,
  type WordState,
} from "./speech-race";

const STOPWORDS = new Set(
  stopwordsRaw
    .split(/\r?\n/)
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean),
);

/**
 * Unique excerpt keyterms minus stopwords, capped at Deepgram's 100-keyterm
 * limit. Hyphenated words are passed whole ("thistle-sifter"), never split.
 */
function buildKeyterms(text: string): string[] {
  const seen = new Set<string>();
  for (const chunk of text.toLowerCase().split(/\s+/).filter(Boolean)) {
    // Strip punctuation but keep internal hyphens and apostrophes.
    const term = chunk.replace(/^[^a-z0-9'-]+|[^a-z0-9'-]+$/g, "");
    if (!term || !/[a-z0-9]/.test(term)) continue;
    if (!STOPWORDS.has(term)) seen.add(term);
    if (seen.size >= 100) break;
  }
  return [...seen];
}

export type RacePhase = "idle" | "connecting" | "racing" | "finished" | "error";

interface DeepgramResult {
  type: string;
  is_final?: boolean;
  channel?: {
    alternatives?: Array<{ transcript?: string }>;
  };
}

export function useSpeechRace(excerptText: string) {
  const [phase, setPhase] = useState<RacePhase>("idle");
  const [words, setWords] = useState<WordState[]>(() => buildWords(excerptText));
  const [spokenSoFar, setSpokenSoFar] = useState<string[]>([]);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [slipEvent, setSlipEvent] = useState(0);
  const committedWrongRef = useRef(0);

  const wsRef = useRef<WebSocket | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const finalWordsRef = useRef<string[]>([]);
  const targetNormsRef = useRef<string[]>(tokenize(excerptText));
  const connectionReadyRef = useRef(false);
  const countdownDoneRef = useRef(false);
  const raceBegunRef = useRef(false);

  // Ask for the mic as soon as the page loads so the permission prompt
  // appears on entry, not when the race starts. The stream is kept warm
  // and reused for every race.
  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        streamRef.current = stream;
      })
      .catch(() => {
        setError(
          "Microphone access was denied. Allow it in your browser settings and reload.",
        );
      });
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  const cleanup = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (countdownTimerRef.current) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    recorderRef.current?.state !== "inactive" && recorderRef.current?.stop();
    recorderRef.current = null;
    if (wsRef.current) {
      try {
        wsRef.current.send(JSON.stringify({ type: "CloseStream" }));
        wsRef.current.close();
      } catch {
        /* already closed */
      }
      wsRef.current = null;
    }
    setCountdown(null);
    connectionReadyRef.current = false;
    countdownDoneRef.current = false;
    raceBegunRef.current = false;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  // When the quote changes (or the race resets) while not racing,
  // rebuild the displayed words for the new text.
  useEffect(() => {
    if (phase === "idle") {
      setWords(buildWords(excerptText));
      setSpokenSoFar([]);
      setInterim("");
      setElapsedMs(0);
      finalWordsRef.current = [];
    }
  }, [excerptText, phase]);

  const applyProgress = useCallback(
    (spoken: string[], liveInterim: string, isFinal = false) => {
      const all = liveInterim
        ? [...spoken, ...tokenize(liveInterim)]
        : spoken;
      const result = matchProgress(targetNormsRef.current, all);

      // Only committed recognition triggers a slip: interim fragments can
      // still become a correct word as Deepgram revises them.
      if (isFinal) {
        if (result.wrong > committedWrongRef.current) {
          setSlipEvent((event) => event + 1);
        }
        committedWrongRef.current = result.wrong;
      }

      // The clock starts on the first correctly matched word, not at "GO".
      if (result.cursor > 0 && startTimeRef.current === 0) {
        startTimeRef.current = Date.now();
        timerRef.current = window.setInterval(() => {
          setElapsedMs(Date.now() - startTimeRef.current);
        }, 200);
      }

      setWords((prev) =>
        prev.map((w, i) => ({
          ...w,
          status:
            i < result.cursor
              ? "correct"
              : i === result.cursor
                ? "current"
                : "pending",
        })),
      );

      if (result.done) {
        setElapsedMs(Date.now() - startTimeRef.current);
        setPhase("finished");
        cleanup();
      }
      return result;
    },
    [cleanup],
  );

  /** Begin the timed race — only once both the countdown and the connection are ready. */
  const beginRace = useCallback(() => {
    if (
      raceBegunRef.current ||
      !connectionReadyRef.current ||
      !countdownDoneRef.current
    ) {
      return;
    }
    const stream = streamRef.current;
    const ws = wsRef.current;
    if (!stream || !ws) return;
    raceBegunRef.current = true;

    const recorder = new MediaRecorder(stream, {
      mimeType: "audio/webm;codecs=opus",
    });
    recorderRef.current = recorder;
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0 && ws.readyState === WebSocket.OPEN) {
        ws.send(e.data);
      }
    };
    recorder.start(250);

    // startTimeRef stays 0 until the first correct word is recognized
    // (see applyProgress) — the race clock starts on first speech.
    startTimeRef.current = 0;
    setPhase("racing");
  }, []);

  const start = useCallback(async (textOverride?: string) => {
    const text = textOverride ?? excerptText;
    setError(null);
    setWords(buildWords(text));
    setSpokenSoFar([]);
    setInterim("");
    setElapsedMs(0);
    finalWordsRef.current = [];
    targetNormsRef.current = tokenize(text);
    connectionReadyRef.current = false;
    countdownDoneRef.current = false;
    raceBegunRef.current = false;
    setPhase("connecting");
    setSlipEvent(0);
    committedWrongRef.current = 0;

    // 4-second countdown; the mic connection wakes up in parallel. The race
    // timer starts only once BOTH the countdown has run out and the
    // Deepgram connection is live.
    let remaining = 4;
    setCountdown(remaining);
    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        setCountdown(remaining);
        return;
      }
      if (countdownTimerRef.current) {
        window.clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
      setCountdown(null);
      countdownDoneRef.current = true;
      beginRace();
    }, 1000);

    try {
      const { token, temporary } = await getDeepgramToken();

      // Reuse the stream requested on page entry; only re-ask if it ended.
      let stream = streamRef.current;
      if (!stream || !stream.active) {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
      }

      // WebM/Opus is a container — Deepgram auto-detects it. Declaring
      // encoding/sample_rate here makes it treat bytes as raw audio and
      // return empty transcripts.
      const params = new URLSearchParams({
        model: "nova-3",
        interim_results: "true",
      });
      // Boost recognition of the excerpt's own words (minus stopwords).
      for (const term of buildKeyterms(text)) {
        params.append("keyterm", term);
      }
      const ws = new WebSocket(
        `wss://api.deepgram.com/v1/listen?${params}`,
        [temporary ? "bearer" : "token", token],
      );
      wsRef.current = ws;

      ws.onopen = () => {
        connectionReadyRef.current = true;
        beginRace();
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data as string) as DeepgramResult;
        if (msg.type !== "Results") return;
        const transcript = msg.channel?.alternatives?.[0]?.transcript ?? "";
        if (!transcript.trim()) return;

        if (msg.is_final) {
          finalWordsRef.current = [
            ...finalWordsRef.current,
            ...tokenize(transcript),
          ];
          setSpokenSoFar(finalWordsRef.current);
          setInterim("");
          applyProgress(finalWordsRef.current, "", true);
        } else {
          setInterim(transcript);
          applyProgress(finalWordsRef.current, transcript);
        }
      };

      ws.onerror = () => {
        setError("Lost the connection to Deepgram. Try again.");
        setPhase("error");
        cleanup();
      };

      ws.onclose = (e) => {
        setPhase((p) => {
          if (p === "connecting") {
            setError(
              `Deepgram closed the connection (${e.code}). Check your API key.`,
            );
            cleanup();
            return "error";
          }
          return p;
        });
      };
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not start the microphone.",
      );
      setPhase("error");
      cleanup();
    }
  }, [excerptText, applyProgress, cleanup, beginRace]);

  const stop = useCallback(() => {
    cleanup();
    setPhase("idle");
  }, [cleanup]);

  return {
    phase,
    words,
    interim,
    error,
    elapsedMs,
    countdown,
    slipEvent,
    start,
    stop,
    spokenSoFar,
  };
}
