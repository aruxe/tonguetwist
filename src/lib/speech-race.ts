/** Word-level matching logic for the speech race. */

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
  status: "pending" | "current" | "correct" | "wrong";
}

export function buildWords(text: string): WordState[] {
  const display = text.split(/\s+/).filter(Boolean);
  const norms = tokenize(text);
  return display.map((word, i) => ({
    word,
    norm: norms[i] ?? "",
    status: i === 0 ? "current" : "pending",
  }));
}

/** Levenshtein-based fuzzy equality tolerant of STT mishearings. */
export function wordsMatch(a: string, b: string): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  // Strict: only tolerate a single-letter spelling variant on long words
  // (e.g. "colour"/"color"), and the first letter must match.
  if (Math.min(a.length, b.length) < 7) return false;
  if (a[0] !== b[0]) return false;
  return levenshtein(a, b) <= 1;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  let prev: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur: number[] = [i];
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(
        (prev[j] ?? 0) + 1,
        (cur[j - 1] ?? 0) + 1,
        (prev[j - 1] ?? 0) + cost,
      );
    }
    prev = cur;
  }
  return prev[n] ?? 0;
}

export interface MatchResult {
  /** index of the next word to speak */
  cursor: number;
  correct: number;
  wrong: number;
  done: boolean;
}

/**
 * Advance the race given all recognized words so far (final + interim).
 * Matching is sequential: each recognized word tries to match the current
 * target word; on match the cursor advances.
 */
export function matchProgress(
  targetNorms: string[],
  spokenWords: string[],
): MatchResult {
  let cursor = 0;
  let correct = 0;
  let wrong = 0;

  for (const spoken of spokenWords) {
    const target = targetNorms[cursor];
    if (target === undefined) break;
    if (wordsMatch(spoken, target)) {
      cursor++;
      correct++;
    } else {
      // Allow skipping one word ahead in case STT merged/split something.
      const next = targetNorms[cursor + 1];
      if (next !== undefined && wordsMatch(spoken, next)) {
        wrong++; // skipped word counts as a miss
        cursor += 2;
        correct++;
      } else {
        wrong++;
      }
    }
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
  for (const spoken of spokenWords) {
    const target = targetNorms[cursor];
    if (target === undefined) break;
    const next = targetNorms[cursor + 1];
    if (wordsMatch(spoken, target)) {
      accepted.push(spoken);
      cursor++;
      pending = null;
    } else if (next !== undefined && wordsMatch(spoken, next)) {
      accepted.push(spoken);
      cursor += 2;
      pending = null;
    } else {
      pending = spoken;
    }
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
