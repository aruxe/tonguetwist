import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export function useWordPronunciation(active: boolean, text: string) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setSelectedIndex(null);
    setLoading(false);
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
      sourceRef.current?.stop();
      sourceRef.current = null;
      const context = contextRef.current;
      contextRef.current = null;
      if (context && context.state !== "closed") void context.close().catch(() => {});
    };
  }, [active, text]);

  const stop = () => {
    requestRef.current?.abort();
    requestRef.current = null;
    sourceRef.current?.stop();
    sourceRef.current = null;
    setSelectedIndex(null);
    setLoading(false);
  };

  const play = async (spokenText: string, index: number, mode: "word" | "twister") => {
    if (!active) return;
    if (!spokenText.trim()) return;

    requestRef.current?.abort();
    sourceRef.current?.stop();
    sourceRef.current = null;
    const controller = new AbortController();
    requestRef.current = controller;
    setSelectedIndex(index);
    setLoading(true);

    try {
      // Resume during the click so audio remains available on mobile browsers.
      const context = contextRef.current ?? new AudioContext();
      contextRef.current = context;
      await context.resume();
      const response = await fetch("/api/public/pronounce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: spokenText, mode }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Pronunciation unavailable");
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      if (controller.signal.aborted) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      sourceRef.current = source;
      source.onended = () => {
        if (sourceRef.current !== source) return;
        sourceRef.current = null;
        setSelectedIndex(null);
      };
      setLoading(false);
      source.start();
    } catch {
      if (controller.signal.aborted) return;
      setSelectedIndex(null);
      setLoading(false);
      toast.error("Couldn’t play the pronunciation. Please try again.");
    }
  };

  const pronounce = (word: string, index: number) =>
    play(word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""), index, "word");
  const playTwister = () => play(text, -1, "twister");

  return { pronounce, playTwister, stop, selectedIndex, loading };
}