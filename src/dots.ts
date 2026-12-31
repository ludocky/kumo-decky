// Écriture en points, pour l'écran du jukebox en TV (maquette AQ4) : alphabet 5 x 7, accents au-dessus, vrais jambages dessous.
// Chaque lettre : cinq colonnes, bit de poids faible en haut. Un caractère impossible à dessiner (japonais…) : null, l'écriture normale prend le relais.
const HIGH = "0,0,0,0,0|0,0,5F,0,0|0,7,0,7,0|14,7F,14,7F,14|24,2A,7F,2A,12|23,13,8,64,62|36,49,56,20,50|0,5,3,0,0|0,1C,22,41,0|0,41,22,1C,0|2A,1C,7F,1C,2A|8,8,3E,8,8|0,50,30,0,0|0,8,8,8,0|0,60,60,0,0|20,10,8,4,2|3E,41,41,41,3E|0,42,7F,40,0|42,61,51,49,46|21,41,45,4B,31|18,14,12,7F,10|27,45,45,45,39|3C,4A,49,49,30|1,71,9,5,3|36,49,49,49,36|6,49,49,29,1E|0,36,36,0,0|0,56,36,0,0|8,14,22,41,0|14,14,14,14,14|0,41,22,14,8|2,1,51,9,6|32,49,79,41,3E|7E,11,11,11,7E|7F,49,49,49,36|3E,41,41,41,22|7F,41,41,22,1C|7F,49,49,49,41|7F,9,9,9,1|3E,41,49,49,7A|7F,8,8,8,7F|0,41,7F,41,0|20,40,41,3F,1|7F,8,14,22,41|7F,40,40,40,40|7F,2,C,2,7F|7F,4,8,10,7F|3E,41,41,41,3E|7F,9,9,9,6|3E,41,51,21,5E|7F,9,19,29,46|46,49,49,49,31|1,1,7F,1,1|3F,40,40,40,3F|1F,20,40,20,1F|3F,40,38,40,3F|63,14,8,14,63|7,8,70,8,7|61,51,49,45,43|0,7F,41,41,0|2,4,8,10,20|0,41,41,7F,0|4,2,1,2,4|40,40,40,40,40|0,1,2,0,0";
const LOW = "20,54,54,54,78|7F,48,44,44,38|38,44,44,44,20|38,44,44,48,7F|38,54,54,54,18|8,7E,9,1,2|38,144,144,144,FC|7F,8,4,4,78|0,44,7D,40,0|0,100,100,FD,0|7F,10,28,44,0|0,41,7F,40,0|7C,4,18,4,78|7C,8,4,4,78|38,44,44,44,38|1FC,44,44,44,38|38,44,44,44,1FC|7C,8,4,4,8|48,54,54,54,20|4,3F,44,40,20|3C,40,40,20,7C|1C,20,40,20,1C|3C,40,30,40,3C|44,28,10,28,44|3C,140,140,140,FC|44,64,54,4C,44|0,8,36,41,0|0,0,7F,0,0|0,41,36,8,0|8,4,8,10,8";
const FONT = new Map([HIGH, LOW].flatMap((s, k) => s.split("|").map((g, i): [string, number[]] => [String.fromCharCode((k ? 97 : 32) + i), g.split(",").map((x) => parseInt(x, 16))])));
// Accents : points (colonne, rangée) au-dessus d'une capitale ; deux rangées plus bas sur une minuscule.
const MARKS: Record<string, [number, number][]> = {
  "\u0300": [[1, -2], [2, -1]], "\u0301": [[3, -2], [2, -1]], "\u0302": [[2, -2], [1, -1], [3, -1]], "\u0303": [[1, -1], [2, -2], [3, -1], [4, -2]],
  "\u0304": [[1, -1], [2, -1], [3, -1]], "\u0308": [[1, -1], [3, -1]], "\u030a": [[2, -2], [1, -1], [3, -1]], "\u030c": [[1, -2], [3, -2], [2, -1]], "\u0327": [[2, 7]],
};
const SAME: Record<string, string> = { "’": "'", "‘": "'", "´": "'", "“": "\"", "”": "\"", "«": "\"", "»": "\"", "·": "-", "•": "-", "–": "-", "—": "-", "…": "...", "\u00a0": " ", "\u202f": " ", "œ": "oe", "Œ": "OE", "æ": "ae", "Æ": "AE", "ß": "ss", "ø": "o", "Ø": "O", "×": "x", "™": "", "®": "", "©": "" };

export type Dot = [x: number, y: number];
/** Points allumés (rangées 0 à 6, accents négatifs, jambages 7 et 8) et largeur en points. */
export function dots(text: string): { on: Dot[]; w: number } | null {
  const on: Dot[] = [];
  let x = 0, from = 0, cut = 0, small = false;
  for (const c of [...text.replace(/«\s+/g, "«").replace(/\s+»/g, "»")].map((ch) => SAME[ch] ?? ch).join("").normalize("NFD").replace(/\s+/g, " ").trim()) {
    const mark = MARKS[c];
    if (mark) { mark.forEach(([a, b]) => on.push([Math.max(0, from + a - cut), b + (small && b < 0 ? 2 : 0)])); continue; }
    if (c === " ") { x += 3; continue; }
    const g = FONT.get(c);
    if (!g) return null;
    from = x; small = c >= "a" && c <= "z"; cut = g.findIndex(Boolean);
    let last = cut;
    g.forEach((col, i) => { if (col) last = i; for (let y = 0; y < 9; y++) if ((col >> y) & 1) on.push([x + i - cut, y]); });
    x += last - cut + 2;
  }
  return on.length ? { on, w: x - 1 } : null;
}
/** Tracé SVG : un point tous les « p » pixels, « dy » rangées plus bas (place des accents). À dessiner avec des bouts ronds. */
export const dotPath = (on: Dot[], p: number, dy = 0): string => on.map(([x, y]) => `M${((x + 0.5) * p).toFixed(2)} ${((y + dy + 0.5) * p).toFixed(2)}h.01`).join("");
/** Texte coupé par « … » pour tenir dans la place, sans défiler. */
export function fitDots(text: string, max: number): string {
  let cut = text, out = text;
  while (cut && (dots(out)?.w ?? 0) > max) { cut = cut.slice(0, -1).trimEnd(); out = `${cut}…`; }
  return out;
}
/** Icône dessinée en points (« # » allumé, rangées séparées par « / »). */
export const bitmap = (s: string): Dot[] => s.split("/").flatMap((l, y) => [...l].flatMap((c, x): Dot[] => (c === "#" ? [[x, y]] : [])));

export interface Turn { w: number; room: number; gap: number; p: number }
/** Images-clés : une seule ligne trop longue défile à la fois (un tour, point par point, puis retour au début), la suivante attend son tour. */
export function turns(name: string, lines: Turn[], speed = 50): string {
  let at = 0;
  const legs = lines.map((l) => { at += 2; const a = at, run = l.w > l.room; if (run) at += (l.w + l.gap) / speed; return { ...l, a, b: at, run }; });
  const all = at + 4, pc = (s: number) => `${(s / all * 100).toFixed(3)}%`;
  return legs.map(({ w, gap, p, a, b, run }, i) => (run
    ? `@keyframes ${name}${i}{0%,${pc(a)}{left:0;animation-timing-function:steps(${Math.round((w + gap) / p)},end)}${pc(b)}{left:${-(w + gap).toFixed(1)}px;animation-timing-function:step-end}${pc(b + 0.01)},100%{left:0}}.${name}${i}{animation:${name}${i} ${all.toFixed(2)}s infinite}` : "")).join("");
}
