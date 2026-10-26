// Deterministic, per-bot varying pace: each word gets its own duration from a
// seeded random walk (speed-ups, slow-downs, occasional stumbles).
const cache = new Map<string, number[]>();

function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** Cumulative ms at which each word is completed. */
function schedule(id: string, baseWpm: number, total: number): number[] {
  const key = `${id}:${baseWpm}:${total}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const rnd = seeded(key);
  const out: number[] = [];
  let factor = 0.8 + rnd() * 0.4;
  let t = 0;
  for (let i = 0; i < total; i++) {
    factor += (rnd() - 0.5) * 0.35 + (1 - factor) * 0.15;
    factor = Math.min(1.5, Math.max(0.55, factor));
    let ms = 60000 / (baseWpm * factor);
    if (rnd() < 0.08) ms += 400 + rnd() * 1200; // stumble
    t += ms;
    out.push(t);
  }
  cache.set(key, out);
  return out;
}

export function botState(id: string, baseWpm: number, total: number, elapsed: number) {
  const s = schedule(id, baseWpm, total);
  let done = 0;
  while (done < total && (s[done] ?? Infinity) <= elapsed) done++;
  // Live WPM over the last ~5 seconds of words.
  const windowStart = Math.max(0, elapsed - 5000);
  let recent = 0;
  for (let i = 0; i < done; i++) if ((s[i] ?? 0) > windowStart) recent++;
  const span = Math.min(elapsed, 5000);
  const finishMs = done >= total ? (s[total - 1] ?? 0) : null;
  const wpm = finishMs !== null
    ? Math.round((total / finishMs) * 60000)
    : span > 1000 ? Math.round((recent / span) * 60000) : 0;
  return { done, wpm, finishMs };
}
