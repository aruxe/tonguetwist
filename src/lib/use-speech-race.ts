import { useCallback, useEffect, useRef, useState } from "react";
import { getDeepgramToken } from "./deepgram.functions";
import {
  buildWords,
  matchProgress,
  tokenize,
  type WordState,
} from "./speech-race";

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

  const wsRef = useRef<WebSocket | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const finalWordsRef = useRef<string[]>([]);
  const targetNormsRef = useRef<string[]>(tokenize(excerptText));

  const cleanup = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    recorderRef.current?.state !== "inactive" && recorderRef.current?.stop();
    recorderRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (wsRef.current) {
      try {
        wsRef.current.send(JSON.stringify({ type: "CloseStream" }));
        wsRef.current.close();
      } catch {
        /* already closed */
      }
      wsRef.current = null;
    }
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
    (spoken: string[], liveInterim: string) => {
      const all = liveInterim
        ? [...spoken, ...tokenize(liveInterim)]
        : spoken;
      const result = matchProgress(targetNormsRef.current, all);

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

  const start = useCallback(async (textOverride?: string) => {
    const text = textOverride ?? excerptText;
    setError(null);
    setWords(buildWords(text));
    setSpokenSoFar([]);
    setInterim("");
    setElapsedMs(0);
    finalWordsRef.current = [];
    targetNormsRef.current = tokenize(text);
    setPhase("connecting");

    try {
      const { token, temporary } = await getDeepgramToken();

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // WebM/Opus is a container — Deepgram auto-detects it. Declaring
      // encoding/sample_rate here makes it treat bytes as raw audio and
      // return empty transcripts.
      const params = new URLSearchParams({
        model: "nova-3",
        interim_results: "true",
      });
      const ws = new WebSocket(
        `wss://api.deepgram.com/v1/listen?${params}`,
        [temporary ? "bearer" : "token", token],
      );
      wsRef.current = ws;

      ws.onopen = () => {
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

        startTimeRef.current = Date.now();
        setPhase("racing");
        timerRef.current = window.setInterval(() => {
          setElapsedMs(Date.now() - startTimeRef.current);
        }, 200);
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
          applyProgress(finalWordsRef.current, "");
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
          if (p === "connecting" || p === "racing") {
            if (p === "connecting") {
              setError(
                `Deepgram closed the connection (${e.code}). Check your API key.`,
              );
              return "error";
            }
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
  }, [excerptText, applyProgress, cleanup]);

  const stop = useCallback(() => {
    cleanup();
    setPhase("idle");
  }, [cleanup]);

  return { phase, words, interim, error, elapsedMs, start, stop, spokenSoFar };
}
