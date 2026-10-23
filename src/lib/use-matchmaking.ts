import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { getRandomTongueTwister } from "./twisters.functions";

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const MATCH_COUNTDOWN_MS = 5000;

export interface MatchPlayer { id: string; name: string }
export interface Match {
  roomId: string;
  text: string;
  author: string;
  startAt: number;
  players: MatchPlayer[];
}
export interface PlayerProgress {
  correct: number;
  wpm: number;
  finishMs: number | null;
}

type LobbyMeta = { joinedAt: number; waiting: boolean };

/**
 * Auto-matchmaking over realtime presence: every waiting visitor sits in one
 * shared lobby. The longest-waiting player acts as host — once 2+ are waiting
 * it picks up to 6 of them, chooses a twister and broadcasts the match.
 */
export function useMatchmaking() {
  const myId = useRef(
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2),
  ).current;
  const [searching, setSearching] = useState(false);
  const [waitingCount, setWaitingCount] = useState(0);
  const [match, setMatch] = useState<Match | null>(null);
  const [progress, setProgress] = useState<Record<string, PlayerProgress>>({});

  const lobbyRef = useRef<RealtimeChannel | null>(null);
  const roomRef = useRef<RealtimeChannel | null>(null);
  const matchRef = useRef<Match | null>(null);
  const hostingRef = useRef(false);
  const joinedAtRef = useRef(0);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);
  const waitingRef = useRef<{ id: string }[]>([]);

  const leaveLobby = useCallback(() => {
    if (lobbyRef.current) {
      void supabase.removeChannel(lobbyRef.current);
      lobbyRef.current = null;
    }
    setWaitingCount(0);
  }, []);

  const leaveRoom = useCallback(() => {
    if (roomRef.current) {
      void supabase.removeChannel(roomRef.current);
      roomRef.current = null;
    }
  }, []);

  const joinRoom = useCallback((m: Match) => {
    leaveRoom();
    const ch = supabase.channel(`speakracer-room-${m.roomId}`, {
      config: { broadcast: { self: false } },
    });
    ch.on("broadcast", { event: "progress" }, ({ payload }) => {
      const p = payload as PlayerProgress & { id: string };
      setProgress((prev) => {
        const old = prev[p.id];
        // Never let a late packet un-finish a player.
        if (old?.finishMs != null && p.finishMs == null) return prev;
        return { ...prev, [p.id]: { correct: p.correct, wpm: p.wpm, finishMs: p.finishMs } };
      });
    }).subscribe();
    roomRef.current = ch;
  }, [leaveRoom]);

  const acceptMatch = useCallback((m: Match) => {
    if (matchRef.current?.roomId === m.roomId) return;
    if (!m.players.some((p) => p.id === myId)) return;
    matchRef.current = m;
    setProgress({});
    setMatch(m);
    setSearching(false);
    leaveLobby();
    joinRoom(m);
  }, [myId, leaveLobby, joinRoom]);

  const hostMatch = useCallback(async (ch: RealtimeChannel, chosen: { id: string }[]) => {
    if (hostingRef.current) return;
    hostingRef.current = true;
    try {
      const twister = await getRandomTongueTwister({ data: {} });
      const m: Match = {
        roomId: `${myId}-${Date.now()}`,
        text: twister.text,
        author: twister.author,
        startAt: Date.now() + MATCH_COUNTDOWN_MS,
        players: chosen.map((p, i) => ({ id: p.id, name: `Guest ${i + 1}` })),
      };
      await ch.send({ type: "broadcast", event: "match", payload: m });
      acceptMatch(m);
    } finally {
      window.setTimeout(() => { hostingRef.current = false; }, 3000);
    }
  }, [myId, acceptMatch]);

  /** Private rooms (invite code) wait for the host to press start; public lobby auto-starts. */
  const findRace = useCallback((code: string | null = null) => {
    setRoomCode(code);
    setIsHost(false);
    leaveRoom();
    leaveLobby();
    matchRef.current = null;
    setMatch(null);
    setProgress({});
    setSearching(true);
    hostingRef.current = false;
    joinedAtRef.current = Date.now();

    const ch = supabase.channel(code ? `speakracer-private-${code}` : "speakracer-lobby", {
      config: { presence: { key: myId }, broadcast: { self: true } },
    });

    ch.on("broadcast", { event: "match" }, ({ payload }) => acceptMatch(payload as Match));

    ch.on("presence", { event: "sync" }, () => {
      const state = ch.presenceState<LobbyMeta>();
      const waiting = Object.entries(state)
        .map(([id, metas]) => ({ id, joinedAt: metas[0]?.joinedAt ?? 0, waiting: !!metas[0]?.waiting }))
        .filter((p) => p.waiting)
        .sort((a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id));
      setWaitingCount(waiting.length);
      waitingRef.current = waiting;
      const host = waiting[0]?.id === myId;
      setIsHost(host);
      if (code || waiting.length < MIN_PLAYERS || !host) return;
      void hostMatch(ch, waiting.slice(0, MAX_PLAYERS));
    });

    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        void ch.track({ joinedAt: joinedAtRef.current, waiting: true } satisfies LobbyMeta);
      }
    });
    lobbyRef.current = ch;
  }, [myId, acceptMatch, hostMatch, leaveLobby, leaveRoom]);

  const startPrivate = useCallback(() => {
    const ch = lobbyRef.current;
    if (!ch || waitingRef.current.length < MIN_PLAYERS) return;
    void hostMatch(ch, waitingRef.current.slice(0, MAX_PLAYERS));
  }, [hostMatch]);

  const cancel = useCallback(() => {
    leaveLobby();
    setSearching(false);
  }, [leaveLobby]);

  const sendProgress = useCallback((p: PlayerProgress) => {
    setProgress((prev) => ({ ...prev, [myId]: p }));
    void roomRef.current?.send({ type: "broadcast", event: "progress", payload: { id: myId, ...p } });
  }, [myId]);

  useEffect(() => () => { leaveLobby(); leaveRoom(); }, [leaveLobby, leaveRoom]);

  return { myId, searching, waitingCount, match, progress, findRace, cancel, sendProgress, roomCode, isHost, startPrivate };
}
