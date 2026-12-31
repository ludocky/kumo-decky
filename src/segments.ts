// Texte en afficheur à 14 segments (même esprit que l'horloge, qui n'a que des chiffres) : deux tracés SVG, allumé et éteint.
// Majuscules sans accents, comme un vrai afficheur. Un caractère impossible à dessiner (japonais…) : null, l'écriture normale reste.
const W = 10, H = 16, STEP = 13.6;
const SEG: Record<string, string> = {
  a: "M1.900 1H8.100", b: "M9 1.900V7.100", c: "M9 8.900V14.100", d: "M1.900 15H8.100", e: "M1 8.900V14.100", f: "M1 1.900V7.100",
  g: "M1.900 8H4.300", G: "M5.700 8H8.100", h: "M2.400 2.700L4.300 6.900", i: "M5 2.600V6.700", j: "M7.600 2.700L5.700 6.900", k: "M4.300 9.100L2.400 13.300", l: "M5 9.300V13.400", m: "M5.700 9.100L7.600 13.300",
};
const ALL = Object.values(SEG).join("");
const MAP: Record<string, string> = {
  A: "abcefgG", B: "abcdGil", C: "adef", D: "abcdil", E: "adefgG", F: "aefgG", G: "acdefG", H: "bcefgG", I: "adil", J: "bcde", K: "efgjm", L: "def",
  M: "bcefhj", N: "bcefhm", O: "abcdef", P: "abefgG", Q: "abcdefm", R: "abefgGm", S: "acdfgG", T: "ail", U: "bcdef", V: "efjk", W: "bcefkm", X: "hjkm", Y: "hjl", Z: "adjk",
  "0": "abcdefjk", "1": "bcj", "2": "abdegG", "3": "abcdG", "4": "bcfgG", "5": "acdfgG", "6": "acdefgG", "7": "abc", "8": "abcdefgG", "9": "abcdfgG",
  " ": "", "-": "gG", "+": "gGil", "/": "jk", "\\": "hm", "*": "gGhijklm", "(": "jm", ")": "hk", "[": "adef", "]": "abcd", "<": "jm", ">": "hk",
  "'": "j", "\"": "fi", "=": "dgG", "_": "d", "|": "il", "&": "adeghim", "#": "bcdgGil", "%": "cfjk", "$": "acdfgGil", "?": "abGl", "@": "abdefGi", "^": "km",
};
// Ponctuation étroite : des points, sans segments éteints.
const DOTS: Record<string, string> = { ".": "M2 15h.01", ":": "M2 5h.01M2 11.500h.01", ",": "M2.400 14.200L1.400 16.400", ";": "M2 5h.01M2.400 11L1.400 13.200", "!": "M2 1.500V10M2 15h.01" };
const SAME: Record<string, string> = { "’": "'", "‘": "'", "`": "'", "´": "'", "“": "\"", "”": "\"", "«": "\"", "»": "\"", "–": "-", "—": "-", "~": "-", "·": "-", "•": "-", "…": "...", "œ": "OE", "Œ": "OE", "æ": "AE", "Æ": "AE", "ß": "SS", "ø": "O", "Ø": "O", "×": "X", "{": "(", "}": ")", "™": "", "®": "", "©": "" };

const at = (d: string, x: number) => d.replace(/([ML])([\d.]+)|H([\d.]+)/g, (_, c, v, h) => (c ? `${c}${+(x + +v).toFixed(1)}` : `H${+(x + +h).toFixed(1)}`));

export function segments(text: string): { on: string; off: string; width: number; height: number } | null {
  const s = [...text].map((c) => SAME[c] ?? c).join("").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toUpperCase();
  let on = "", off = "", x = 0;
  for (const c of s) {
    if (c in DOTS) { on += at(DOTS[c], x); x += 6; continue; }
    if (!(c in MAP)) return null;
    for (const k of MAP[c]) on += at(SEG[k], x);
    off += at(ALL, x);
    x += STEP;
  }
  return s ? { on, off, width: +(x - STEP + W).toFixed(1), height: H + 1 } : null;
}
