// ============= Full file contents =============

/** Word-level matching logic for the speech race. */
import { toWords } from "number-to-words";

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export interface WordState {
  word: string; // original display word
  norm: string; // normalized for matching
  sep: string; // separator rendered after this word ("" inside hyphenated words)
  status: "pending" | "current" | "correct" | "wrong";
}

/**
 * One WordState per matchable token, so display stays aligned with
 * tokenize(text). Hyphenated words ("well-known") become "well-" + "known".
 */
export function buildWords(text: string): WordState[] {
  const out: WordState[] = [];
  const chunks = text.split(/\s+/).filter(Boolean);
  let prefix = "";
  for (const chunk of chunks) {
    const pieces = chunk.split(/(?<=[^a-z0-9'\s])(?=[a-z0-9'])/i);
    for (const piece of pieces) {
      const toks = tokenize(piece);
      if (toks.length === 0) {
        const last = out[out.length - 1];
        if (last && last.sep === "" ) last.word += piece;
        else prefix += piece;
        continue;
      }
      out.push({ word: prefix + piece, norm: toks.join(" "), sep: "", status: "pending" });
      prefix = "";
    }
    const last = out[out.length - 1];
    if (last) last.sep = " ";
  }
  const last = out[out.length - 1];
  if (last) last.sep = "";
  if (out[0]) out[0].status = "current";
  return out;
}

/**
 * Spellings that stand for the same word once spoken. Keys and values are
 * already stripped of spaces, apostrophes and digits, and are compared in
 * both directions, so "mr" in the text is filled by "mister" and vice versa.
 */
const WORD_ALIASES: Record<string, string> = {
  cause: "because",
  dr: "doctor",
  mr: "mister",
};

/**
 * Strict equality — no fuzzy matching — except that spacing and apostrophes
 * are ignored ("timelines" matches "time lines", "guy's" matches "guys"),
 * a trailing "ing" also matches "in" ("blowing" matches "blowin'"), and
 * written-out abbreviations match their spoken form ("mister" matches "mr").
 */
export function wordsMatch(a: string, b: string): boolean {
  const strip = (s: string) => {
    const t = s
      // digits become words, so "20" matches "twenty"
      .replace(/\d+/g, (d) =>
        d.length <= 15 ? toWords(Number(d)) : d,
      )
      .replace(/[^a-z0-9]+/g, "")
      .replace(/ing$/, "in");
    return WORD_ALIASES[t] ?? t;
  };
  return a === b || strip(a) === strip(b);
}

/** Max tokens to join when testing split/merged word equivalences. */
const MAX_JOIN = 6;

export interface MatchResult {
  /** index of the next word to speak */
  cursor: number;
  correct: number;
  wrong: number;
  done: boolean;
}

/**
 * Advance the race given all recognized words so far (final + interim).
 * Matching is strictly sequential: each recognized word must exactly match
 * the current target word, in order, or it counts as wrong.
 */
export function matchProgress(
  targetNorms: string[],
  spokenWords: string[],
): MatchResult {
  let cursor = 0;
  let correct = 0;
  let wrong = 0;

  for (let i = 0; i < spokenWords.length; i++) {
    const spoken = spokenWords[i]!;
    const target = targetNorms[cursor];
    if (target === undefined) break;

    if (wordsMatch(spoken, target)) {
      cursor++;
      correct++;
      continue;
    }

    // One spoken word covering several target tokens ("timelines" = "time lines").
    let consumed = 0;
    for (let k = 2; k <= MAX_JOIN && cursor + k <= targetNorms.length; k++) {
      if (wordsMatch(spoken, targetNorms.slice(cursor, cursor + k).join(" "))) {
        consumed = k;
        break;
      }
    }
    if (consumed > 0) {
      cursor += consumed;
      correct += consumed;
      continue;
    }

    // Several spoken words covering one target token ("time" + "lines" = "timelines").
    let spokenUsed = 0;
    for (let j = 2; j <= MAX_JOIN && i + j <= spokenWords.length; j++) {
      if (wordsMatch(spokenWords.slice(i, i + j).join(" "), target)) {
        spokenUsed = j;
        break;
      }
    }
    if (spokenUsed > 0) {
      i += spokenUsed - 1;
      cursor++;
      correct++;
      continue;
    }

    wrong++;
  }

  return { cursor, correct, wrong, done: cursor >= targetNorms.length };
}

/**
 * Transcript for display: accepted words build the sentence; a wrong word
 * occupies a single "pending" slot that gets replaced by the next attempt.
 */
export function buildTranscriptDisplay(
  targetNorms: string[],
  spokenWords: string[],
): { accepted: string[]; pending: string | null } {
  const accepted: string[] = [];
  let pending: string | null = null;
  let cursor = 0;
  for (let i = 0; i < spokenWords.length; i++) {
    const spoken = spokenWords[i]!;
    const target = targetNorms[cursor];
    if (target === undefined) break;

    if (wordsMatch(spoken, target)) {
      accepted.push(spoken);
      cursor++;
      pending = null;
      continue;
    }

    let consumed = 0;
    for (let k = 2; k <= MAX_JOIN && cursor + k <= targetNorms.length; k++) {
      if (wordsMatch(spoken, targetNorms.slice(cursor, cursor + k).join(" "))) {
        consumed = k;
        break;
      }
    }
    if (consumed > 0) {
      accepted.push(...targetNorms.slice(cursor, cursor + consumed));
      cursor += consumed;
      pending = null;
      continue;
    }

    let spokenUsed = 0;
    for (let j = 2; j <= MAX_JOIN && i + j <= spokenWords.length; j++) {
      if (wordsMatch(spokenWords.slice(i, i + j).join(" "), target)) {
        spokenUsed = j;
        break;
      }
    }
    if (spokenUsed > 0) {
      accepted.push(target);
      i += spokenUsed - 1;
      cursor++;
      pending = null;
      continue;
    }

    pending = spoken;
  }
  return { accepted, pending };
}

export function computeWpm(correctWords: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  return Math.round(correctWords / (elapsedMs / 60000));
}

export function computeAccuracy(correct: number, wrong: number): number {
  const total = correct + wrong;
  if (total === 0) return 100;
  return Math.round((correct / total) * 100);
}
