import test from "node:test";
import assert from "node:assert/strict";
import { follow, joinResults, parseTwister, tokens } from "../public/js/match.js";
import { TWISTERS } from "../public/js/twisters.js";

const run = (text, heard, lang = "sv") =>
  follow(parseTwister(text, lang), 0, tokens(heard, lang), lang);

test("every twister is completed by its own words", () => {
  for (const [lang, list] of Object.entries(TWISTERS)) {
    for (const text of list) {
      const words = parseTwister(text, lang);
      assert.ok(
        words.every((w) => w.plain),
        text,
      );
      const { marks } = follow(words, 0, tokens(text, lang), lang);
      assert.deepEqual(
        marks,
        words.map(() => "ok"),
        text,
      );
    }
  }
});

test("accepts digits, split compounds and similar spellings", () => {
  const text = TWISTERS.sv[0];
  const { marks } = run(text, "7 sjö sjuka sjömän skötes av 7 sköna sjuk sköterskor");
  assert.deepEqual(marks, Array(8).fill("ok"));
});

test("a dropped word is a miss, not a dead end", () => {
  assert.deepEqual(run("Packa pappas kappsäck.", "packa kappsäck").marks, ["ok", "miss", "ok"]);
});

test("unrelated speech does not move the boat", () => {
  const { marks, stumbles } = run("Packa pappas kappsäck.", "hej vad heter du");
  assert.equal(marks.length, 0);
  assert.equal(stumbles, 4);
});

test("repeated Android results are collapsed", () => {
  assert.equal(
    joinResults(["Packa", "packa pappas", "packa pappas kappsäck"]),
    "packa pappas kappsäck",
  );
  assert.equal(joinResults(["flyg fula", " fluga flyg"]), "flyg fula fluga flyg");
});
