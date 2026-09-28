// ============= Full file contents =============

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

/** Strict equality — no fuzzy matching, no tolerance. */
export function wordsMatch(a: string, b: string): boolean {
  return a === b;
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

  for (const spoken of spokenWords) {
    const target = targetNorms[cursor];
    if (target === undefined) break;
    if (wordsMatch(spoken, target)) {
      cursor++;
      correct++;
    } else {
      wrong++;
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
    if (wordsMatch(spoken, target)) {
      accepted.push(spoken);
      cursor++;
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
