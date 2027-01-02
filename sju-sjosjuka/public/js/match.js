// Turns what the speech engine heard into progress through a tongue twister.
// Browser engines garble tongue twisters, so words are compared by rough sound.

const NUMBERS = {
  sv: "noll en två tre fyra fem sex sju åtta nio tio elva tolv tretton fjorton femton sexton sjutton arton nitton tjugo",
  en: "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty",
};
const numberWord = (n, lang) =>
  n === 33 && lang === "sv" ? "trettiotre" : (NUMBERS[lang].split(" ")[n] ?? String(n));

export function tokens(text, lang) {
  return (
    text
      .toLowerCase()
      .replace(/['’]/g, "")
      .match(/[\p{L}]+|\d+/gu) ?? []
  ).map((t) => (/^\d/.test(t) ? numberWord(Number(t), lang) : t));
}

/** Words as displayed, each with the plain form used for matching. */
export function parseTwister(text, lang) {
  return text.split(/\s+/).map((show) => ({ show, plain: tokens(show, lang).join("") }));
}

const SOUNDS = {
  sv: [
    [/stj|skj|sch|sj|sh|ch|sk(?=[eiyäö])/g, "$"],
    [/tion/g, "$on"],
    [/tj|kj|k(?=[eiyäö])/g, "ç"],
    [/^[dghl]j|^g(?=[eiyäö])/g, "j"],
    [/hv|w/g, "v"],
    [/c(?=[eiy])|z/g, "s"],
    [/[cq]/g, "k"],
    [/x/g, "ks"],
    [/å/g, "o"],
    [/ä/g, "e"],
    [/dt/g, "t"],
  ],
  en: [
    [/tch|ch/g, "ç"],
    [/sh/g, "$"],
    [/ph/g, "f"],
    [/^kn/g, "n"],
    [/^wr/g, "r"],
    [/wh/g, "w"],
    [/gh/g, ""],
    [/c(?=[eiy])|z/g, "s"],
    [/[cq]/g, "k"],
    [/x/g, "ks"],
    [/ee|ea/g, "i"],
    [/(?<=..)e$/g, ""],
  ],
};

export function sound(word, lang) {
  let s = word;
  for (const [from, to] of SOUNDS[lang]) s = s.replace(from, to);
  return s.replace(/(.)\1+/g, "$1");
}

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

export function likeness(a, b, lang) {
  if (a === b) return 1;
  const x = sound(a, lang);
  const y = sound(b, lang);
  return 1 - distance(x, y) / Math.max(x.length, y.length, 1);
}

const SAME = 0.6;
const JOINED = 0.75;
const SKIP = 0.8;

/**
 * Walks `heard` through `words` from `from`.
 * marks: one "ok" or "miss" per word passed. stumbles: heard words that fit nowhere.
 */
export function follow(words, from, heard, lang) {
  const marks = [];
  let stumbles = 0;
  const at = () => from + marks.length;
  for (let j = 0; j < heard.length && at() < words.length; j++) {
    const i = at();
    const like = (h, w) => likeness(h, w, lang);
    if (like(heard[j], words[i].plain) >= SAME) {
      marks.push("ok");
      continue;
    }
    // "sjö sjuka" heard for "sjösjuka"
    const parts = [2, 3].find(
      (k) =>
        j + k <= heard.length && like(heard.slice(j, j + k).join(""), words[i].plain) >= JOINED,
    );
    if (parts) {
      marks.push("ok");
      j += parts - 1;
      continue;
    }
    // "laxask" heard for "lax ask"
    const run = [2, 3].find(
      (k) =>
        i + k <= words.length &&
        like(
          heard[j],
          words
            .slice(i, i + k)
            .map((w) => w.plain)
            .join(""),
        ) >= JOINED,
    );
    if (run) {
      for (let k = 0; k < run; k++) marks.push("ok");
      continue;
    }
    // One dropped word must not strand the boat; it costs a penalty instead.
    const next = words[i + 1]?.plain;
    if (next && next.length >= 3 && like(heard[j], next) >= SKIP) {
      marks.push("miss", "ok");
      continue;
    }
    stumbles++;
  }
  return { marks, stumbles };
}

/**
 * Joins recognition results into one transcript. Chrome on Android repeats the
 * whole phrase in every new result, so a result that extends the last replaces it.
 */
export function joinResults(parts) {
  const out = [];
  for (const raw of parts) {
    const part = raw.trim().toLowerCase();
    if (!part) continue;
    if (out.length && part.startsWith(out.at(-1))) out[out.length - 1] = part;
    else out.push(part);
  }
  return out.join(" ");
}
