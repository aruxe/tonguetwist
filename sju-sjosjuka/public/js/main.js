import { boatSvg } from "./boats.js";
import { FLAGS, botProgress, makeBots } from "./bots.js";
import { follow, parseTwister, tokens } from "./match.js";
import { connect } from "./net.js";
import { askForMic, hasSpeech, hush, listen, say } from "./speech.js";
import { TWISTERS } from "./twisters.js";

const $ = (id) => document.getElementById(id);
const PENALTY = 2000;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- small helpers ---------- */

const store = {
  get(k) {
    try {
      return localStorage.getItem(`sjo-${k}`);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(`sjo-${k}`, v);
    } catch {
      // private mode: settings just last for the visit
    }
  },
};
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
const secs = (ms) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
const show = (id, on) => ($(id).hidden = !on);

/* ---------- who is playing ---------- */

const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
  b.toString(16).padStart(2, "0"),
).join("");
const me = {
  flag: FLAGS.includes(store.get("flag"))
    ? store.get("flag")
    : FLAGS[Math.floor(Math.random() * FLAGS.length)],
  name: store.get("name") ?? "",
  lang: store.get("lang") === "en" ? "en" : "sv",
};

/* ---------- state ---------- */

let net = null; // connection to the room, null on the start page and in solo races
let room = null; // last room message
let wanted = null; // {open, code} we asked for
let mic = false; // the browser can listen; otherwise the player types
let race = null; // the race on screen
let waitTimer = null;

/* ---------- start page ---------- */

for (const flag of FLAGS) {
  const label = el("label", "moored");
  label.innerHTML = `<input type="radio" name="flag" value="${flag}"><span class="bob">${boatSvg(flag)}</span>`;
  label.append(el("span", "moored-name", flag));
  const input = label.querySelector("input");
  input.checked = flag === me.flag;
  input.addEventListener("change", () => {
    me.flag = flag;
    store.set("flag", flag);
    $("name").placeholder = flag;
  });
  $("harbour").append(label);
}
$("name").value = me.name;
$("name").placeholder = me.flag;
$("name").addEventListener("input", (e) => {
  me.name = e.target.value.trim();
  store.set("name", me.name);
});
for (const input of document.querySelectorAll("[name=lang]")) {
  input.checked = input.value === me.lang;
  input.addEventListener("change", () => {
    me.lang = input.value;
    store.set("lang", me.lang);
  });
}

const invited = new URLSearchParams(location.search).get("rum");
if (invited && /^[a-z0-9]{6}$/.test(invited)) {
  wanted = { open: false, code: invited };
  show("invited", true);
  show("lang-pick", false);
  $("go").textContent = "Gå ombord";
  $("friends").textContent = "Segla mot andra i stället";
}
if (!hasSpeech) show("no-speech", true);

$("go").addEventListener("click", () => board(wanted ?? { open: true }));
$("friends").addEventListener("click", () => board(wanted ? { open: true } : { open: false }));

async function board(where) {
  for (const b of [$("go"), $("friends")]) b.disabled = true;
  $("start-status").textContent = hasSpeech ? "Väntar på att du släpper fram mikrofonen…" : "";
  mic = await askForMic(me.lang);
  $("start-status").textContent = "";
  for (const b of [$("go"), $("friends")]) b.disabled = false;
  enter(where);
}

function enter(where) {
  leaveRoom();
  wanted = where;
  document.body.dataset.view = "sea";
  show("home", false);
  show("sea", true);
  scrollTo(0, 0);
  renderWaiting();
  net = connect(
    () => ({
      key,
      name: me.name,
      flag: me.flag,
      lang: me.lang,
      open: wanted.open,
      code: wanted.code,
    }),
    {
      onMessage: receive,
      onDown(tries) {
        if (race && !race.over) return;
        if (wanted.open && tries >= 2) return solo();
        setStatus("Tappade kontakten med hamnen. Försöker igen…");
      },
    },
  );
  // A public race never leaves anyone stuck on the quay.
  if (where.open) waitTimer = setTimeout(() => !room && solo(), 6000);
}

function leaveRoom() {
  clearTimeout(waitTimer);
  clearInterval(countTimer);
  race?.stop();
  race = null;
  net?.close();
  net = room = null;
  hush();
}

function goHome() {
  leaveRoom();
  history.replaceState(null, "", "/");
  wanted = null;
  show("invited", false);
  show("lang-pick", true);
  $("go").textContent = "Segla nu";
  $("friends").textContent = "Bjud in vänner";
  document.body.dataset.view = "home";
  show("sea", false);
  show("home", true);
  scrollTo(0, 0);
}
$("leave").addEventListener("click", goHome);

/* ---------- room ---------- */

function receive(msg) {
  if (msg.t === "no") {
    const why = msg.why === "full" ? "Det rummet är fullt." : "Det är trångt i hamnen just nu.";
    goHome();
    $("start-status").textContent = `${why} Försök igen om en stund.`;
    return;
  }
  if (msg.t === "boat") return race?.id === msg.race && race.move(msg);
  if (msg.t !== "room") return;

  clearTimeout(waitTimer);
  // A reconnect can land in a fresh room; never let that interrupt a race under way.
  if (race && !race.over && (msg.phase === "waiting" || msg.race?.id !== race.id)) return;
  room = msg;
  wanted.code = msg.code;
  if (!msg.open) {
    me.lang = msg.lang;
    history.replaceState(null, "", `/?rum=${msg.code}`);
  }
  const sailing = msg.race?.boats.some((b) => b.id === msg.you);
  if (msg.phase === "race" && sailing && race?.id !== msg.race.id) {
    startRace({
      id: msg.race.id,
      lang: msg.lang,
      text: TWISTERS[msg.lang][msg.race.text],
      goIn: msg.race.goIn,
      you: msg.you,
      boats: msg.race.boats,
      bots: msg.race.bots,
    });
  } else if (race) {
    for (const b of msg.race?.boats ?? []) if (race.id === msg.race.id) race.move(b);
    if (msg.phase === "done") race.close();
  } else renderWaiting();
  renderControls();
}

function solo() {
  clearTimeout(waitTimer);
  net?.close();
  net = room = null;
  const id = Math.random().toString(36).slice(2);
  startRace({
    id,
    lang: me.lang,
    text: TWISTERS[me.lang][Math.floor(Math.random() * TWISTERS[me.lang].length)],
    goIn: 4000,
    you: "me",
    boats: [{ id: "me", name: me.name || me.flag, flag: me.flag, n: 0, ms: null }],
    bots: 3,
  });
  setStatus("Hamnen svarar inte, så du seglar mot datorbåtar.");
}

let countTimer = null;
function renderWaiting() {
  const players = room?.players ?? [{ id: "me", name: me.name || me.flag, flag: me.flag }];
  const you = room?.you ?? "me";
  drawLanes(
    players.map((p) => ({ ...p, n: 0, ms: null })),
    you,
    1,
  );
  show("type-row", false);
  show("heard", false);
  $("results").replaceChildren();
  $("count").textContent = "";
  clearInterval(countTimer);
  const line = $("twister");
  line.className = "twister waiting";
  if (!room) line.textContent = "Kastar loss…";
  else if (room.phase === "race") line.textContent = "Ett heat pågår. Du är med i nästa.";
  else if (room.open) {
    const at = Date.now() + (room.startsIn ?? 0);
    const tick = () => {
      const left = Math.max(0, Math.ceil((at - Date.now()) / 1000));
      line.textContent = left
        ? `Väntar in fler båtar. Start om ${left}…`
        : "Gör klart vid startlinjen.";
    };
    tick();
    countTimer = setInterval(tick, 250);
  } else if (players.length < 2) line.textContent = "Skicka länken till dem du vill segla mot.";
  else if (room.host === you) line.textContent = "Besättningen är här. Starta när ni är redo.";
  else line.textContent = "Ombord! Väntar på att den som bjöd in startar.";
  setStatus("");
  renderControls();
}

function renderControls() {
  const friends = room && !room.open;
  const idle = !race || race.over;
  show("share", Boolean(friends && idle));
  const canStart = friends && room.host === room.you && room.phase !== "race";
  show("start", Boolean(canStart && idle));
  $("start").disabled = (room?.players.length ?? 0) < 2;
  $("start").textContent = race ? "Starta nästa heat" : "Starta";
  show("again", Boolean(race?.over && !friends));
  show("hear", Boolean(race?.over && window.speechSynthesis));
  show("skip", Boolean(race && !race.over && race.running && race.sailing));
}
$("start").addEventListener("click", () => net?.send({ t: "start" }));
$("again").addEventListener("click", () => enter({ open: true }));
$("hear").addEventListener("click", () => race && say(race.text, race.lang));
$("skip").addEventListener("click", () => {
  race?.skip();
  if (!mic) $("typed").focus();
});
$("share").addEventListener("click", async () => {
  const url = `${location.origin}/?rum=${room.code}`;
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title: "Sju sjösjuka", text: "Kappsegla mot mig med tungan", url });
      return;
    }
    await navigator.clipboard.writeText(url);
    setStatus("Länken är kopierad.");
  } catch (e) {
    if (e.name !== "AbortError") setStatus(`Dela den här länken: ${url}`);
  }
});
const setStatus = (text) => ($("status").textContent = text);

/* ---------- the course ---------- */

const lanes = new Map();
function drawLanes(boats, you, total) {
  const old = new Set(lanes.keys());
  for (const b of boats) {
    old.delete(b.id);
    let lane = lanes.get(b.id);
    if (!lane) {
      const row = el("li", "lane");
      const name = el("span", "lane-name");
      const time = el("span", "lane-time");
      const track = el("div", "track");
      const boat = el("span", "boat");
      track.append(boat);
      row.append(name, track, time);
      lane = { row, name, time, boat };
      lanes.set(b.id, lane);
    }
    $("lanes").append(lane.row);
    lane.row.classList.toggle("you", b.id === you);
    if (lane.flag !== b.flag) lane.boat.innerHTML = boatSvg((lane.flag = b.flag));
    lane.name.textContent = b.id === you ? `${b.name} (du)` : b.name;
    if (b.bot) lane.name.append(el("small", "", "dator"));
    if (b.typed) lane.name.append(el("small", "", "skriver"));
    moveLane(b, total);
  }
  for (const id of old) {
    lanes.get(id).row.remove();
    lanes.delete(id);
  }
}
function moveLane(b, total) {
  const lane = lanes.get(b.id);
  if (!lane) return;
  lane.boat.style.setProperty("--at", b.n / total);
  lane.time.textContent = b.ms ? secs(b.ms) : "";
  lane.row.classList.toggle("home", Boolean(b.ms));
}
function rock(id) {
  const boat = lanes.get(id)?.boat;
  if (!boat || calm.matches) return;
  boat.classList.remove("rock");
  void boat.offsetWidth;
  boat.classList.add("rock");
}

/* ---------- a race ---------- */

function startRace({ id, lang, text, goIn, you, boats, bots }) {
  clearInterval(countTimer);
  race?.stop();
  hush();
  const words = parseTwister(text, lang);
  const total = words.length;
  const goAt = Date.now() + goIn;
  const crew = boats.map((b) => ({ ...b }));
  crew.push(
    ...makeBots(
      id,
      bots,
      crew.map((b) => b.flag),
      total,
    ).map((b) => ({ ...b, n: 0, ms: null })),
  );
  const mine = crew.find((b) => b.id === you);

  let marks = []; // settled words, "ok" or "miss"
  let live = []; // marks from the speech session in progress
  let session = null;
  let latest = "";
  let stumbled = 0;
  let heardCount = 0; // words in the current transcript
  let base = 0; // how many of them are already settled
  let stopListening = () => {};
  const timers = [];

  const r = (race = {
    id,
    text,
    lang,
    over: false,
    running: false,
    sailing: true,
    move(b) {
      const boat = crew.find((c) => c.id === b.id);
      if (!boat || boat === mine) return;
      const typed = b.typed && !boat.typed;
      Object.assign(boat, { n: b.n, ms: b.ms, typed: b.typed });
      if (typed) drawLanes(crew, you, total);
      else moveLane(boat, total);
      if (r.over) results();
    },
    stop() {
      stopListening();
      timers.forEach(clearInterval);
      r.running = false;
    },
    close() {
      if (!r.over) end();
    },
    skip() {
      if (!r.running || !r.sailing) return;
      settle([...marks, ...live, "miss"]);
      rock(you);
      $("typed").value = "";
    },
  });

  /* drawing */
  const line = $("twister");
  line.className = "twister";
  line.lang = lang;
  line.replaceChildren(...words.flatMap((w) => [el("span", "word", w.show), " "]));
  const spans = [...line.querySelectorAll(".word")];
  const paint = () => {
    const all = [...marks, ...live];
    spans.forEach((s, i) => {
      s.className = `word ${all[i] ?? (i === all.length && r.running && r.sailing ? "now" : "")}`;
    });
  };
  drawLanes(crew, you, total);
  $("results").replaceChildren();
  $("heard").textContent = "";
  show("heard", mic);
  show("type-row", !mic);
  $("typed").value = "";
  $("typed").lang = lang;
  setStatus("");
  renderControls();

  /* progress */
  const settle = (next) => {
    marks = next;
    live = [];
    base = heardCount; // what was already said has had its effect
    stumbled = 0;
    advance();
  };
  const advance = () => {
    const n = marks.length + live.length;
    const moved = n > mine.n;
    mine.n = Math.max(mine.n, n);
    if (n === total && r.sailing) {
      const missed = [...marks, ...live].filter((m) => m === "miss").length;
      mine.ms = Date.now() - goAt + missed * PENALTY;
      mine.missed = missed;
      r.sailing = false;
      stopListening();
      show("heard", false);
      show("type-row", false);
      saveBest();
    }
    if (moved) {
      if (!mic && !mine.typed) {
        mine.typed = true;
        drawLanes(crew, you, total);
      }
      moveLane(mine, total);
      net?.send({ t: "progress", race: id, n: mine.n, ms: mine.ms, typed: !mic });
    }
    paint();
    if (!r.sailing) {
      setStatus("I mål! Väntar in de andra…");
      renderControls();
      checkEnd();
    }
  };
  const hear = (transcript, from) => {
    latest = transcript;
    if (!r.running || !r.sailing) return;
    const all = tokens(transcript, lang);
    if (from !== session) {
      marks = [...marks, ...live];
      live = [];
      session = from;
      base = stumbled = 0;
    }
    heardCount = all.length;
    $("heard").textContent = all.slice(-8).join(" ");
    const got = follow(words, marks.length, all.slice(base), lang);
    if (got.stumbles > stumbled) rock(you);
    stumbled = got.stumbles;
    // Engines revise themselves; the boat never sails backwards.
    if (got.marks.length > live.length) {
      live = got.marks;
      advance();
    }
  };
  const fallBack = () => {
    mic = false;
    marks = [...marks, ...live];
    live = [];
    show("heard", false);
    if (!r.sailing) return;
    show("type-row", true);
    setStatus("Mikrofonen gick inte att använda. Skriv ramsan i stället.");
    $("typed").focus();
  };

  $("typed").oninput = (e) => {
    if (!r.running || !r.sailing || mic) return;
    const last = marks.length === total - 1;
    if (!/\s$/.test(e.target.value) && !last) return;
    const given = tokens(e.target.value, lang).join("");
    if (!given) return;
    if (given === words[marks.length].plain) {
      e.target.value = "";
      settle([...marks, "ok"]);
    } else if (/\s$/.test(e.target.value)) {
      e.target.value = e.target.value.trimEnd();
      rock(you);
    }
  };

  /* clock */
  const count = $("count");
  const tick = () => {
    const now = Date.now();
    const left = goAt - now;
    if (left > 0) {
      count.textContent = Math.ceil(left / 1000);
      // Engines need a moment to wake, so start just before the gun.
      if (mic && left < 1000 && stopListening === idle) {
        stopListening = listen(lang, { onText: hear, onFail: fallBack });
      }
      return;
    }
    if (!r.running && !r.over) {
      r.running = true;
      count.textContent = "Segla!";
      timers.push(setTimeout(() => (count.textContent = ""), 900));
      if (mic && latest) hear(latest, 1);
      if (!mic) $("typed").focus({ preventScroll: true });
      paint();
      renderControls();
    }
    for (const b of crew) {
      if (!b.bot || b.ms) continue;
      Object.assign(b, botProgress(b, -left));
      moveLane(b, total);
    }
    checkEnd();
    if (-left > 120000 && !r.over) end();
  };
  const idle = stopListening;
  timers.push(setInterval(tick, 100));
  tick();

  /* finish */
  const checkEnd = () => {
    if (!r.over && !r.sailing && crew.every((b) => b.ms || (!b.bot && !isHere(b)))) end();
  };
  const isHere = (b) => b === mine || !room || room.players.some((p) => p.id === b.id);
  function saveBest() {
    const k = `best-${lang}-${TWISTERS[lang].indexOf(text)}`;
    const before = Number(store.get(k)) || null;
    mine.best = !before || mine.ms < before;
    mine.before = before;
    if (mine.best) store.set(k, mine.ms);
  }
  function end() {
    r.stop();
    r.over = true;
    r.sailing = false;
    paint();
    show("heard", false);
    show("type-row", false);
    count.textContent = "";
    results();
    renderControls();
  }
  function results() {
    const order = [...crew].sort((a, b) => (a.ms ?? 1e9 - a.n) - (b.ms ?? 1e9 - b.n));
    const place = order.indexOf(mine) + 1;
    const box = $("results");
    if (!mine.ms) {
      box.replaceChildren(el("h2", "", "Du nådde inte fram den här gången"));
    } else {
      const ord =
        place === 1
          ? "Först i mål"
          : `${["Tvåa", "Trea", "Fyra", "Femma", "Sexa"][place - 2]} i mål`;
      const clean = mine.missed
        ? `${mine.missed} ${mine.missed === 1 ? "överhoppat ord gav" : "överhoppade ord gav"} ${(mine.missed * PENALTY) / 1000} sekunders tillägg.`
        : "Inte ett ord tappat.";
      const best = mine.before
        ? mine.best
          ? ` Nytt personbästa, förut ${secs(mine.before)}.`
          : ` Ditt bästa på ramsan är ${secs(mine.before)}.`
        : "";
      box.replaceChildren(el("h2", "", `${ord}, ${secs(mine.ms)}`), el("p", "", clean + best));
    }
    setStatus("");
  }
}
