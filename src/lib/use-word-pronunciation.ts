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

  const pronounce = async (word: string, index: number) => {
    if (!active) return;
    const spokenWord = word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    if (!spokenWord) return;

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
        body: JSON.stringify({ text: spokenWord }),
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
      toast.error("Couldn’t play that word. Please try again.");
    }
  };

  return { pronounce, selectedIndex, loading };
}