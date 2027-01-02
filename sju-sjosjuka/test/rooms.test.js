import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { createHub } from "../lib/rooms.js";
import { TWISTERS } from "../public/js/twisters.js";

const fast = { lobbyMs: 30, countdownMs: 10, raceMs: 200, graceMs: 30 };

function player(hub, key) {
  const inbox = [];
  const c = hub.connect((m) => inbox.push(m));
  return {
    say: (m) => c.message(JSON.stringify(m)),
    join: (more = {}) =>
      c.message(
        JSON.stringify({ t: "join", key: key.padEnd(16, "x"), lang: "sv", flag: "Kilo", ...more }),
      ),
    close: c.close,
    room: () => inbox.findLast((m) => m.t === "room"),
    inbox,
  };
}
const total = (room) => TWISTERS[room.lang][room.race.text].split(/\s+/).length;

test("friends share a room, race and finish", () => {
  const hub = createHub(fast);
  const a = player(hub, "a");
  const b = player(hub, "b");
  a.join();
  const { code } = a.room();
  a.say({ t: "start" });
  assert.equal(a.room().phase, "waiting", "cannot start alone");
  b.join({ code, name: "Bo" });
  assert.deepEqual(
    a.room().players.map((p) => p.name),
    ["Kilo", "Bo"],
  );
  b.say({ t: "start" });
  assert.equal(a.room().phase, "waiting", "only the host starts");
  a.say({ t: "start" });
  const { race } = b.room();
  const n = total(b.room());
  a.say({ t: "progress", race: race.id, n, ms: 4000 });
  assert.equal(b.inbox.findLast((m) => m.t === "boat").ms, 4000);
  b.say({ t: "progress", race: race.id, n: n + 1, ms: 1 });
  assert.equal(a.room().phase, "race", "impossible progress is ignored");
  b.say({ t: "progress", race: race.id, n, ms: 5000 });
  assert.equal(a.room().phase, "done");
  a.say({ t: "start" });
  assert.equal(a.room().phase, "race", "rematch");
  a.say({ t: "leave" });
  b.say({ t: "leave" });
  assert.equal(hub.rooms.size, 0);
});

test("public lobby starts by itself and tops up with computer boats", async () => {
  const hub = createHub(fast);
  const a = player(hub, "a");
  const b = player(hub, "b");
  const c = player(hub, "c");
  a.join({ open: true });
  b.join({ open: true });
  c.join({ open: true, lang: "en" });
  assert.equal(a.room().code, b.room().code);
  assert.notEqual(a.room().code, c.room().code);
  await wait(50);
  assert.equal(a.room().phase, "race");
  assert.equal(a.room().race.bots, 2);
  for (const p of [a, b, c]) p.say({ t: "leave" });
  assert.equal(hub.rooms.size, 0);
});

test("a short disconnect keeps the seat, a long one frees it", async () => {
  const hub = createHub(fast);
  const a = player(hub, "a");
  const b = player(hub, "b");
  a.join();
  const { code, you } = a.room();
  b.join({ code });
  a.close();
  const again = player(hub, "a");
  again.join({ code });
  assert.equal(again.room().you, you);
  again.close();
  await wait(50);
  assert.equal(b.room().players.length, 1);
  assert.equal(b.room().host, b.room().you);
  b.close();
  await wait(50);
  assert.equal(hub.rooms.size, 0);
});
