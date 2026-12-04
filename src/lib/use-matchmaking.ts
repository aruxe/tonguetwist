import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { getRandomTongueTwister } from "./twisters.functions";

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 5;
export const MATCH_COUNTDOWN_MS = 5000;

export interface MatchPlayer { id: string; name: string; botWpm?: number }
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

type LobbyMeta = {
  joinedAt: number;
  waiting: boolean;
  name?: string | undefined;
  /** The host's pre-picked twister, shared with everyone waiting. */
  text?: string | undefined;
};

/** Longest twister a host publishes in its presence payload. */
const MAX_LOBBY_TEXT = 500;

/**
 * Auto-matchmaking over realtime presence: every waiting visitor sits in one
 * shared lobby. The longest-waiting player acts as host — once 2+ are waiting
 * it picks up to MAX_PLAYERS of them, chooses a twister and broadcasts the match.
 */
export function useMatchmaking(displayName?: string) {
  const nameRef = useRef(displayName);
  nameRef.current = displayName;
  const myId = useRef(
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2),
  ).current;
  const [searching, setSearching] = useState(false);
  const [waitingCount, setWaitingCount] = useState(0);
  const [match, setMatch] = useState<Match | null>(null);
  const [waitingPlayers, setWaitingPlayers] = useState<MatchPlayer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const generationRef = useRef(0);
  const botTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const botsRef = useRef<MatchPlayer[]>([]);
  const stopBotArrivals = useCallback(() => {
    if (botTimerRef.current !== null) clearTimeout(botTimerRef.current);
    botTimerRef.current = null;
    botsRef.current = [];
  }, []);
  const [progress, setProgress] = useState<Record<string, PlayerProgress>>({});

  const lobbyRef = useRef<RealtimeChannel | null>(null);
  const roomRef = useRef<RealtimeChannel | null>(null);
  const matchRef = useRef<Match | null>(null);
  const hostingRef = useRef(false);
  const joinedAtRef = useRef(0);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);
  const waitingRef = useRef<{ id: string; name?: string | undefined }[]>([]);
  const pendingRef = useRef<{ text: string; author: string } | null>(null);
  const fetchingRef = useRef(false);
  const [pendingText, setPendingText] = useState<{ text: string; author: string } | null>(null);

  const leaveLobby = useCallback(() => {
    generationRef.current += 1;
    stopBotArrivals();
    waitingRef.current = [];
    setWaitingPlayers([]);
    pendingRef.current = null;
    fetchingRef.current = false;
    setPendingText(null);
    if (lobbyRef.current) {
      void supabase.removeChannel(lobbyRef.current);
      lobbyRef.current = null;
    }
    setWaitingCount(0);
  }, [stopBotArrivals]);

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

  /**
   * The host picks the twister as soon as it starts waiting and publishes it in
   * its presence, so every waiting racer reads the same text before the match.
   */
  const loadPending = useCallback(async (ch: RealtimeChannel) => {
    if (fetchingRef.current || pendingRef.current || lobbyRef.current !== ch) return;
    fetchingRef.current = true;
    const generation = generationRef.current;
    try {
      const twister = await getRandomTongueTwister({ data: {} });
      if (generation !== generationRef.current || lobbyRef.current !== ch) return;
      pendingRef.current = twister;
      setPendingText(twister);
      if (twister.text.length <= MAX_LOBBY_TEXT) {
        void ch.track({
          joinedAt: joinedAtRef.current,
          waiting: true,
          name: nameRef.current,
          text: twister.text,
        } satisfies LobbyMeta);
      }
    } catch {
      // hostMatch falls back to picking a twister itself.
    } finally {
      if (generation === generationRef.current) fetchingRef.current = false;
    }
  }, []);

  const acceptMatch = useCallback((m: Match) => {
    if (matchRef.current?.roomId === m.roomId) return;
    if (!m.players.some((p) => p.id === myId)) return;
    matchRef.current = m;
    setProgress({});
    setMatch(m);
    setSearching(false);
    leaveLobby();
    if (!m.players.some((p) => p.botWpm !== undefined)) joinRoom(m);
  }, [myId, leaveLobby, joinRoom]);

  const hostMatch = useCallback(async (ch: RealtimeChannel, chosen: MatchPlayer[]) => {
    if (hostingRef.current || lobbyRef.current !== ch) return;
    hostingRef.current = true;
    const generation = generationRef.current;
    const simulated = chosen.some((p) => p.botWpm !== undefined);
    try {
      const twister = pendingRef.current ?? await getRandomTongueTwister({ data: {} });
      if (generation !== generationRef.current || lobbyRef.current !== ch) return;
      // A real visitor arriving even while the text loads replaces every bot.
      const real = waitingRef.current.slice(0, MAX_PLAYERS);
      if (real[0]?.id !== myId) return;
      const players: MatchPlayer[] = real.length >= MIN_PLAYERS
        ? real.map((p, i) => ({ id: p.id, name: p.name || `Guest ${i + 1}` }))
        : simulated && real.length === 1 ? chosen : [];
      if (players.length < MIN_PLAYERS) return;
      const m: Match = {
        roomId: `${myId}-${Date.now()}`,
        text: twister.text,
        author: twister.author,
        startAt: Date.now() + MATCH_COUNTDOWN_MS,
        players,
      };
      if (!players.some((p) => p.botWpm !== undefined)) {
        await ch.send({ type: "broadcast", event: "match", payload: m });
      }
      if (generation === generationRef.current && lobbyRef.current === ch) acceptMatch(m);
    } catch {
      if (generation === generationRef.current) {
        setError("Could not find a race. Please try again.");
        setSearching(false);
        leaveLobby();
      }
    } finally {
      if (generation === generationRef.current) hostingRef.current = false;
    }
  }, [myId, acceptMatch, leaveLobby]);

  const scheduleBots = useCallback((ch: RealtimeChannel) => {
    if (botTimerRef.current !== null) return;
    const generation = generationRef.current;
    const target = MIN_PLAYERS + Math.floor(Math.random() * (MAX_PLAYERS - MIN_PLAYERS + 1));
    const arrive = () => {
      if (generation !== generationRef.current || lobbyRef.current !== ch) return;
      if (waitingRef.current.length !== 1 || waitingRef.current[0]?.id !== myId) {
        stopBotArrivals();
        return;
      }
      const i = botsRef.current.length;
      botsRef.current = [...botsRef.current, {
        id: `bot-${myId}-${i}`,
        name: `Guest ${i + 2}`,
        botWpm: 20 + Math.floor(Math.random() * 46),
      }];
      const players = [{ id: myId, name: "You" }, ...botsRef.current];
      setWaitingPlayers(players);
      setWaitingCount(players.length);
      if (players.length < target) {
        botTimerRef.current = setTimeout(arrive, 800 + Math.random() * 1800);
      } else {
        // Leave a final opportunity for people to join before committing to bots.
        botTimerRef.current = setTimeout(() => {
          if (generation === generationRef.current && lobbyRef.current === ch) void hostMatch(ch, players);
        }, 2000);
      }
    };
    // Wait for presence to synchronize and give real racers first priority.
    botTimerRef.current = setTimeout(arrive, 4000 + Math.random() * 2000);
  }, [myId, hostMatch, stopBotArrivals]);

  /** Private rooms (invite code) wait for the host to press start; public lobby auto-starts. */
  const findRace = useCallback((code: string | null = null) => {
    setError(null);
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

    ch.on("broadcast", { event: "match" }, ({ payload }) => {
      if (lobbyRef.current === ch) acceptMatch(payload as Match);
    });

    ch.on("presence", { event: "sync" }, () => {
      if (lobbyRef.current !== ch) return;
      const state = ch.presenceState<LobbyMeta>();
      const waiting = Object.entries(state)
        .map(([id, metas]) => ({ id, name: typeof metas[0]?.name === 'string' ? metas[0].name.slice(0, 40) : undefined, joinedAt: metas[0]?.joinedAt ?? 0, waiting: !!metas[0]?.waiting, text: typeof metas[0]?.text === 'string' ? metas[0].text : undefined }))
        .filter((p) => p.waiting)
        .sort((a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id));
      waitingRef.current = waiting;
      if (code || waiting.length !== 1 || waiting[0]?.id !== myId) stopBotArrivals();
      const visible = [
        ...waiting.map((p, i) => ({ id: p.id, name: p.id === myId ? "You" : p.name || `Guest ${i + 1}` })),
        ...botsRef.current,
      ];
      setWaitingPlayers(visible);
      setWaitingCount(visible.length);
      // The host publishes its pre-picked twister in presence, so everyone
      // waiting reads the same text before the match is formed.
      const hostText = waiting[0]?.text;
      setPendingText((prev) =>
        prev?.text === hostText
          ? prev
          : hostText
            ? { text: hostText, author: "Tongue twister" }
            : null,
      );
      const host = waiting[0]?.id === myId;
      setIsHost(host);
      if (host && !pendingRef.current) void loadPending(ch);
      if (code || !host) return;
      if (waiting.length < MIN_PLAYERS) { scheduleBots(ch); return; }
      void hostMatch(ch, waiting.slice(0, MAX_PLAYERS).map((p, i) => ({ id: p.id, name: `Guest ${i + 1}` })));
    });

    lobbyRef.current = ch;
    ch.subscribe((status) => {
      if (lobbyRef.current !== ch) return;
      if (status === "SUBSCRIBED") {
        void ch.track({ joinedAt: joinedAtRef.current, waiting: true, name: nameRef.current } satisfies LobbyMeta);
      }
    });
  }, [myId, acceptMatch, hostMatch, leaveLobby, leaveRoom, loadPending, scheduleBots, stopBotArrivals]);

  const startPrivate = useCallback(() => {
    const ch = lobbyRef.current;
    if (!ch || waitingRef.current[0]?.id !== myId || waitingRef.current.length < MIN_PLAYERS) return;
    void hostMatch(ch, waitingRef.current.slice(0, MAX_PLAYERS).map((p, i) => ({ id: p.id, name: `Guest ${i + 1}` })));
  }, [hostMatch, myId]);

  const cancel = useCallback(() => {
    leaveLobby();
    leaveRoom();
    matchRef.current = null;
    setMatch(null);
    setSearching(false);
  }, [leaveLobby, leaveRoom]);

  const sendProgress = useCallback((p: PlayerProgress) => {
    setProgress((prev) => ({ ...prev, [myId]: p }));
    void roomRef.current?.send({ type: "broadcast", event: "progress", payload: { id: myId, ...p } });
  }, [myId]);

  useEffect(() => () => { leaveLobby(); leaveRoom(); }, [leaveLobby, leaveRoom]);

  return { myId, searching, waitingCount, waitingPlayers, error, match, progress, findRace, cancel, sendProgress, roomCode, isHost, startPrivate, pendingText };
}
