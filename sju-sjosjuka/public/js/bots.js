// Computer boats follow a schedule seeded by the race id, so every player in a
// race sees the same boats without the server sending their moves.
export const FLAGS = ["Echo", "Hotel", "Kilo", "Lima", "November", "Oscar", "Uniform"];

function random(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export function makeBots(raceId, count, taken, wordCount) {
  const rnd = random(raceId);
  const free = FLAGS.filter((f) => !taken.includes(f));
  return Array.from({ length: Math.min(count, free.length) }, (_, i) => {
    const flag = free.splice(Math.floor(rnd() * free.length), 1)[0];
    const perWord = 60000 / (55 + rnd() * 65);
    const times = [];
    let t = 700 + rnd() * 500;
    for (let w = 0; w < wordCount; w++) {
      t += perWord * (0.6 + rnd() * 0.8) + (rnd() < 0.1 ? 900 : 0);
      times.push(t);
    }
    return { id: `bot${i}`, name: flag, flag, bot: true, times };
  });
}

export function botProgress(bot, elapsed) {
  const n = bot.times.filter((t) => t <= elapsed).length;
  return { n, ms: n === bot.times.length ? Math.round(bot.times.at(-1)) : null };
}
