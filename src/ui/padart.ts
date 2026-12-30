// Les quatre manettes façon autocollant Kumo (maquette AL), sans logo de marque : SVG de 300 × 200 en texte.
// Chaque manette n'est dessinée qu'une fois à l'écran : les identifiants des dégradés sont fixes.
import type { GlyphStyle } from "./glyphs";
import { ICON_SVG, IconId, PAD_COLORS } from "./iconset";

type Key = { couleur: string; libelle?: string; symbole?: IconId };
const INK = "#1D1730", BLACK = "#14101F", GREY = "#6B628F";
const flip = (p: string) => `<g transform="translate(300 0) scale(-1 1)">${p}</g>`;
const both = (p: string) => p + flip(p);
const fill = (c: string, p: string) => `<g fill="${c}">${p}</g>`;
const line = (d: string, c: string, w: number, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`;
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const box = (x: number, y: number, w: number, h: number, r: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const turns = (x: number, y: number, p: string) => [0, 90, 180, 270].map((a) => `<g transform="translate(${x} ${y}) rotate(${a})">${p}</g>`).join("");
const grad = (id: string, a: string, b: string) => `<linearGradient id="kpad-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const CLOUD = `<path d="M-15 8a8 8 0 0 1 1-16 11 11 0 0 1 20-3 9 9 0 0 1 10 9 5.500 5.500 0 0 1-1 10z"/>`;

// Joystick, croix, et losange des quatre boutons (lettres, symboles et couleurs de la table PAD_COLORS).
const stick = (x: number, y: number, r: number, base = INK) =>
  dot(x, y, r, base) + dot(x, y, r * 0.72, GREY) + `<circle cx="${x}" cy="${y}" r="${r * 0.46}" fill-opacity=".2"/>`
  + line(`M${x - r * 0.44} ${y - r * 0.36}a${r * 0.58} ${r * 0.58} 0 0 1 ${r * 0.6} ${-r * 0.2}`, "#fff", r * 0.12, 0.5);
const cross = (x: number, y: number, a: number, w: number, c: string) => {
  const s = 2 * w - 6, l = a - w - 3;
  return `<path fill="${c}" d="M${x - w} ${y - a + 3}a3 3 0 0 1 3-3h${s}a3 3 0 0 1 3 3v${l}h${l}a3 3 0 0 1 3 3v${s}a3 3 0 0 1-3 3h${-l}v${l}a3 3 0 0 1-3 3h${-s}a3 3 0 0 1-3-3v${-l}h${-l}a3 3 0 0 1-3-3v${-s}a3 3 0 0 1 3-3h${l}z"/><circle cx="${x}" cy="${y}" r="${w * 0.55}" fill="#fff" fill-opacity=".25"/>`;
};
const face = (pad: keyof typeof PAD_COLORS, cx: number, cy: number, o: number, r: number) =>
  ([["north", 0, -o], ["west", -o, 0], ["east", o, 0], ["south", 0, o]] as const).map(([k, dx, dy]) => {
    const key: Key = PAD_COLORS[pad][k], x = cx + dx, y = cy + dy, z = r * 0.0889;
    return dot(x, y, r, BLACK) + (key.symbole
      ? `<g transform="translate(${x - 12 * z} ${y - 12 * z}) scale(${z})" fill="none" stroke="${key.couleur}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ICON_SVG[key.symbole]}</g>`
      : `<text x="${x}" y="${y + r * 0.47}" font-family="Kumo Fredoka,sans-serif" font-weight="700" text-anchor="middle" font-size="${r * 1.36}" fill="${key.couleur}">${key.libelle}</text>`);
  }).join("");

// Contour blanc d'autocollant et ombre : la silhouette, épaissie.
const wrap = (shape: string, inner: string, defs: string) => {
  const out = `stroke-width="13" stroke-linejoin="round">${shape}</g>`;
  return `<svg viewBox="0 0 300 200" aria-hidden="true"><defs>${defs}</defs><g opacity=".26" fill="#1A0F3D" stroke="#1A0F3D" transform="translate(0 7)" ${out}<g fill="#fff" stroke="#fff" ${out}${inner}</svg>`;
};

const xbox = () => {
  const body = `<path d="M150 42C132 42 122 37 104 36C76 35 58 46 48 68C34 100 21 140 23 163C25 187 48 190 63 173C76 158 85 146 104 146H150z"/>`;
  const low = `<path d="M64 46C63 32 75 23 90 23C103 23 109 29 109 40z"/>`, high = `<path d="M52 62C58 42 78 30 122 33V48z"/>`;
  return wrap(both(low + high + body), fill("#5BD18B", both(low)) + fill("#2E9E60", both(high)) + fill("url(#kpad-x)", both(body))
    + both(line("M46 86C38 106 31 130 30 150", "#fff", 5, 0.22)) + stick(88, 80, 21) + cross(120, 116, 17, 6, INK) + stick(181, 117, 19)
    + face("xbox", 213, 80, 19, 11.5) + dot(150, 62, 12, "#5BD18B") + dot(150, 62, 5.5, "#fff") + both(dot(131, 85, 5, INK)), grad("x", "#5B527F", "#3B3359"));
};
const playstation = () => {
  const body = `<path d="M150 44H108C78 38 58 44 50 66C36 100 18 142 21 167C24 190 47 191 61 173C75 155 82 142 104 142H150z"/>`;
  const low = `<path d="M60 50C59 36 67 28 82 28C96 28 103 33 103 44z"/>`, high = `<path d="M54 60C57 44 70 36 106 40V50z"/>`;
  return wrap(both(low + high + body), fill("#3E6FE0", both(low)) + fill("#6E9BF5", both(high)) + fill("url(#kpad-p)", both(body))
    + fill("#2A2440", both(`<path d="M150.5 92H128C112 92 104 102 98 116C94 126 92 134 90 145C95 142.700 99 142 104 142H150.5z"/>`))
    + both(line("M112 46C113 66 116 78 124 86", "#5AA9F0", 5))
    + fill("#DDE6FB", `<path d="M118 46h64c-1 18-3 28-8 34-3 4-7 5-11 5h-26c-4 0-8-1-11-5-5-6-7-16-8-34z"/>`) + line("M126 52c1 12 3 19 6 23", "#fff", 4)
    + turns(75, 82, fill("#2A2440", `<path d="M-6 -20a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v7.500l-6 6.500-6-6.500z"/>`))
    + face("playstation", 225, 82, 19, 11.5) + stick(119, 118, 19, BLACK) + stick(181, 118, 19, BLACK) + dot(150, 106, 5.5, "#86AEF5")
    + both(box(104, 54, 4.5, 11, 2.25, "#8E97B8")), grad("p", "#FFFFFF", "#CFD9F3"));
};
// Deux Joy-Con de couleur attachés à leur support.
const nintendo = () => {
  const grip = `<path d="M60 58C42 62 32 100 29 138C27 164 36 178 60 178H92V58z"/>`, joy = `<path d="M115 20H89C66 20 53 35 53 58V146C53 169 66 184 89 184H115z"/>`;
  const mid = `<rect x="113" y="22" width="74" height="160" rx="3"/>`, high = `<path d="M47 60C46 30 62 14 90 14H105V22H90C68 22 56 36 55 60z"/>`;
  return wrap(both(grip + high + joy) + mid, fill("url(#kpad-n4)", both(grip)) + both(line("M41 98C37 114 35 130 35 144", "#fff", 4, 0.2))
    + fill("#1279B8", high) + fill("#C2313B", flip(high)) + fill("url(#kpad-n3)", mid) + box(115, 22, 70, 5, 0, GREY)
    + fill("url(#kpad-n1)", joy) + fill("url(#kpad-n2)", flip(joy))
    + both(line("M62 50C65 37 74 29 88 28", "#fff", 4.5, 0.5) + [88, 96, 104, 112].map((y, i) => box(121, y, 4, 4, 1, i < 2 ? "#5BD18B" : GREY)).join(""))
    + stick(84, 68, 16) + turns(84, 116, dot(0, -14, 7.5, INK) + fill("#fff", `<path d="M-3.200 -12.400l3.200-3.800 3.200 3.800z"/>`))
    + face("nintendo", 216, 68, 15.5, 9.4) + stick(216, 117, 16) + line("M97 38h10", INK, 4.5) + line("M193 38h10M198 33v10", INK, 4.5)
    + box(90, 149, 13, 13, 3, INK) + dot(96.5, 155.5, 3.2, "#6AD2F5") + dot(203.5, 155.5, 7.5, INK)
    + fill("#fff", `<path d="M203.500 151l5 4.300h-1.500v3.700h-7v-3.700h-1.500z"/>`),
  grad("n1", "#6AD2F5", "#2B9FE0") + grad("n2", "#FF8086", "#E5484D") + grad("n3", "#352D52", "#211A38") + grad("n4", "#5B527F", "#2E2748"));
};
const steam = () => {
  const body = `<path d="M150 42H46C22 42 10 56 9 84L8 128C8 152 20 166 42 166C58 166 66 160 82 160H150z"/>`;
  const low = `<path d="M22 54C24 37 36 30 56 30H78V46z"/>`, high = `<path d="M18 62C24 44 38 36 62 36H92V50z"/>`;
  return wrap(both(low + high + body), fill("#8A5CFF", both(low)) + fill("#B9A6FF", both(high)) + fill("url(#kpad-d1)", both(body))
    + both(line("M18 90C18 66 26 52 46 51", "#fff", 4.5, 0.22)) + box(84, 52, 132, 98, 9, BLACK) + box(90, 58, 120, 86, 5, "url(#kpad-d2)")
    + dot(193, 75, 8, "#FFD057") + `<g fill="#fff"><g transform="translate(150 104) scale(2)">${CLOUD}</g><g fill-opacity=".45" transform="translate(110 82) scale(.7)">${CLOUD}</g></g>`
    + cross(32, 82, 13, 4.8, BLACK) + stick(64, 82, 13, BLACK) + stick(236, 82, 13, BLACK) + face("steamdeck", 268, 82, 11, 7)
    + both(`<g fill-opacity=".6">${box(34, 106, 36, 36, 8, BLACK)}</g><g fill-opacity=".1">${box(39, 111, 26, 26, 5, "#fff")}</g>` + box(67, 58, 9, 4.5, 2.25, BLACK)),
  grad("d1", "#5B527F", "#3B3359") + grad("d2", "#4F7BFF", "#B98CFF"));
};
const DRAW: Record<GlyphStyle, () => string> = { steam, xbox, playstation, nintendo };
export const padArt = (s: GlyphStyle) => DRAW[s]();
