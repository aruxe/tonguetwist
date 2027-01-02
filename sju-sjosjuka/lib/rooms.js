// Rooms live in the memory of one function instance. Nothing is stored.
import { TWISTERS } from "../public/js/twisters.js";
import { FLAGS } from "../public/js/bots.js";

export const MAX_PLAYERS = 6;
const FLEET = 4; // public races are topped up with computer boats to this size
const MAX_ROOMS = 500;

const DEFAULTS = { lobbyMs: 6000, countdownMs: 4000, raceMs: 120000, graceMs: 8000 };

const code = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31],
  ).join("");

export function createHub(options = {}) {
  const t = { ...DEFAULTS, ...options };
  const rooms = new Map();
  const lobbies = {}; // lang -> public room still waiting
  let lastId = 0;

  const online = (room) => [...room.players.values()].filter((p) => p.send);

  function view(room) {
    const race = room.race;
    return {
      t: "room",
      code: room.code,
      open: room.open,
      lang: room.lang,
      phase: room.phase,
      host: online(room)[0]?.id ?? null,
      startsIn: room.startsAt ? Math.max(0, room.startsAt - Date.now()) : null,
      players: online(room).map(({ id, name, flag }) => ({ id, name, flag })),
      race: race && {
        id: race.id,
        text: race.text,
        bots: race.bots,
        goIn: race.goAt - Date.now(),
        boats: race.boats.map(({ id, name, flag, n, ms, typed }) => ({
          id,
          name,
          flag,
          n,
          ms,
          typed,
        })),
      },
    };
  }

  const tell = (room, msg, except) => {
    for (const p of online(room)) if (p !== except) p.send(msg);
  };
  const announce = (room) => {
    const v = view(room);
    for (const p of online(room)) p.send({ ...v, you: p.id });
  };

  function open(room) {
    rooms.set(room.code, room);
    return room;
  }
  const newRoom = (id, lang, isOpen) =>
    open({
      code: id,
      lang,
      open: isOpen,
      phase: "waiting",
      players: new Map(),
      race: null,
      startsAt: null,
      timer: null,
      lastText: -1,
    });

  function start(room) {
    clearTimeout(room.timer);
    if (lobbies[room.lang] === room) delete lobbies[room.lang];
    const list = TWISTERS[room.lang];
    let text = Math.floor(Math.random() * list.length);
    if (text === room.lastText) text = (text + 1) % list.length;
    room.lastText = text;
    const boats = online(room).map(({ id, name, flag }) => ({
      id,
      name,
      flag,
      n: 0,
      ms: null,
      typed: false,
    }));
    room.startsAt = null;
    room.phase = "race";
    room.race = {
      id: code(),
      text,
      boats,
      bots: room.open ? Math.max(0, FLEET - boats.length) : 0,
      goAt: Date.now() + t.countdownMs,
    };
    room.timer = setTimeout(() => finish(room), t.countdownMs + t.raceMs);
    announce(room);
  }

  function finish(room) {
    clearTimeout(room.timer);
    room.phase = "done";
    announce(room);
  }

  function checkFinished(room) {
    if (room.phase !== "race") return;
    const here = new Set(online(room).map((p) => p.id));
    if (room.race.boats.every((b) => b.ms !== null || !here.has(b.id))) finish(room);
  }

  function remove(room, player) {
    clearTimeout(player.grace);
    room.players.delete(player.key);
    if (room.players.size === 0) {
      clearTimeout(room.timer);
      rooms.delete(room.code);
      if (lobbies[room.lang] === room) delete lobbies[room.lang];
      return;
    }
    announce(room);
    checkFinished(room);
  }

  function findRoom(m, lang) {
    if (m.open) {
      // A player who reconnects asks for the public race they were in.
      const known = rooms.get(m.code);
      if (known?.players.has(m.key)) return known;
      const lobby = lobbies[lang];
      if (lobby && lobby.players.size < MAX_PLAYERS) return lobby;
      if (rooms.size >= MAX_ROOMS) return null;
      const room = newRoom(`o-${code()}`, lang, true);
      room.startsAt = Date.now() + t.lobbyMs;
      room.timer = setTimeout(() => start(room), t.lobbyMs);
      return (lobbies[lang] = room);
    }
    const wanted = typeof m.code === "string" && /^[a-z0-9]{6}$/.test(m.code) ? m.code : code();
    const room = rooms.get(wanted);
    if (room) return room;
    return rooms.size >= MAX_ROOMS ? null : newRoom(wanted, lang, false);
  }

  return {
    rooms,
    connect(send) {
      let room = null;
      let me = null;

      const leave = (now) => {
        if (!me || me.send !== send) return;
        const [r, p] = [room, me];
        room = me = null;
        p.send = null;
        if (now || (r.open && r.phase === "waiting")) return remove(r, p);
        p.grace = setTimeout(() => remove(r, p), t.graceMs);
        announce(r);
        checkFinished(r);
      };

      const join = (m) => {
        if (typeof m.key !== "string" || m.key.length < 16 || m.key.length > 64) return;
        leave(true);
        const lang = Object.hasOwn(TWISTERS, m.lang) ? m.lang : "sv";
        const r = findRoom(m, lang);
        if (!r) return send({ t: "no", why: "busy" });
        let p = r.players.get(m.key);
        if (!p) {
          if (r.players.size >= MAX_PLAYERS) return send({ t: "no", why: "full" });
          p = { key: m.key, id: `p${++lastId}` };
          r.players.set(m.key, p);
        }
        clearTimeout(p.grace);
        p.flag = FLAGS.includes(m.flag) ? m.flag : FLAGS[0];
        p.name =
          (typeof m.name === "string" ? m.name : "")
            .replace(/[\p{C}]/gu, "")
            .trim()
            .slice(0, 16) || p.flag;
        p.send = send;
        room = r;
        me = p;
        if (r.open && r.phase === "waiting" && online(r).length >= MAX_PLAYERS) start(r);
        else announce(r);
      };

      const progress = (m) => {
        const race = room.race;
        const boat = race?.boats.find((b) => b.id === me.id);
        if (!boat || m.race !== race.id || boat.ms !== null || room.phase !== "race") return;
        const total = TWISTERS[room.lang][race.text].split(/\s+/).length;
        if (!Number.isInteger(m.n) || m.n < boat.n || m.n > total) return;
        boat.n = m.n;
        boat.typed = m.typed === true;
        if (m.n === total && Number.isFinite(m.ms) && m.ms > 0) boat.ms = Math.round(m.ms);
        tell(room, { t: "boat", race: race.id, ...boat }, me);
        checkFinished(room);
      };

      return {
        message(raw) {
          let m;
          try {
            m = JSON.parse(raw);
          } catch {
            return;
          }
          if (!m || typeof m !== "object") return;
          if (m.t === "join") return join(m);
          if (!me) return;
          if (m.t === "progress") return progress(m);
          if (m.t === "leave") return leave(true);
          const host = online(room)[0] === me;
          if (m.t === "start" && host && !room.open && room.phase !== "race") {
            if (online(room).length >= 2) start(room);
          }
        },
        close: () => leave(false),
      };
    },
  };
}
