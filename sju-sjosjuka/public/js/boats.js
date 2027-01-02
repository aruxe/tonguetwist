// Each boat flies an international signal flag as its sail.
const C = {
  red: "#d5322b",
  yellow: "#ffc81f",
  blue: "#0b4ea2",
  white: "#ffffff",
  black: "#14202e",
};
const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C[c]}"/>`;

// Patterns cover a 40x40 square at 0,0.
const PATTERNS = {
  Echo: r(0, 0, 40, 20, "blue") + r(0, 20, 40, 20, "red"),
  Hotel: r(0, 0, 20, 40, "white") + r(20, 0, 20, 40, "red"),
  Kilo: r(0, 0, 20, 40, "yellow") + r(20, 0, 20, 40, "blue"),
  Lima:
    r(0, 0, 20, 20, "yellow") +
    r(20, 0, 20, 20, "black") +
    r(0, 20, 20, 20, "black") +
    r(20, 20, 20, 20, "yellow"),
  November: Array.from({ length: 16 }, (_, i) =>
    r((i % 4) * 10, (i >> 2) * 10, 10, 10, (i + (i >> 2)) % 2 ? "white" : "blue"),
  ).join(""),
  Oscar: r(0, 0, 40, 40, "yellow") + `<path d="M0 0H40V40Z" fill="${C.red}"/>`,
  Uniform:
    r(0, 0, 20, 20, "red") +
    r(20, 0, 20, 20, "white") +
    r(0, 20, 20, 20, "white") +
    r(20, 20, 20, 20, "red"),
};

export function boatSvg(flag) {
  return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <path d="M15 3v46" stroke="#14202e" stroke-width="3" stroke-linecap="round"/>
  <g transform="translate(17 5)">${PATTERNS[flag] ?? PATTERNS.Kilo}<path d="M0 0H40V40H0Z" fill="none" stroke="#14202e" stroke-width="2"/></g>
  <path d="M4 48H60C57 57 51 62 43 62H19C11 62 6 56 4 48Z" fill="#14202e"/>
  <path d="M8 52.500H57" stroke="#fff" stroke-width="2"/>
</svg>`;
}
