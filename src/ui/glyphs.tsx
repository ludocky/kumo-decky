// Icônes des boutons de la manette : Xbox par défaut, au choix Steam Deck, PlayStation ou Nintendo.
// Le choix est gardé dans le stockage local et toutes les vues se mettent à jour ensemble.
import { t } from "../i18n";
import { FC, useEffect, useState } from "react";
import { iconSvg, IconId, KIcon, PAD_COLORS } from "./iconset";

export type GlyphStyle = "xbox" | "steam" | "playstation" | "nintendo";
export type GlyphButton = "confirm" | "cancel" | "top" | "left" | "lb" | "rb" | "lt" | "rt" | "menu";

export const GLYPH_STYLES: { data: GlyphStyle; label: string }[] = [
  { data: "steam", label: "Steam Deck" },
  { data: "xbox", label: "Xbox" },
  { data: "playstation", label: "PlayStation" },
  { data: "nintendo", label: "Nintendo" },
];

const KEY = "kumo:glyphs";
const listeners = new Set<(s: GlyphStyle) => void>();
let current: GlyphStyle = (() => {
  try {
    const v = localStorage.getItem(KEY);
    return GLYPH_STYLES.some((g) => g.data === v) ? (v as GlyphStyle) : "xbox";
  } catch { return "xbox"; }
})();

export const getGlyphStyle = () => current;
export function setGlyphStyle(s: GlyphStyle) {
  current = s;
  try { localStorage.setItem(KEY, s); } catch { /* stockage indisponible */ }
  listeners.forEach((l) => l(s));
}
export function useGlyphStyle(): GlyphStyle {
  const [s, set] = useState(current);
  useEffect(() => { listeners.add(set); set(current); return () => { listeners.delete(set); }; }, []);
  return s;
}

// Boutons par position : « confirm » = bouton du bas, « cancel » = bouton de droite, « top » = bouton du haut,
// « left » = bouton de gauche.
const LABELS: Record<GlyphStyle, Record<GlyphButton, string>> = {
  xbox: { confirm: "A", cancel: "B", top: "Y", left: "X", lb: "LB", rb: "RB", lt: "LT", rt: "RT", menu: "☰" },
  steam: { confirm: "A", cancel: "B", top: "Y", left: "X", lb: "L1", rb: "R1", lt: "L2", rt: "R2", menu: "☰" },
  playstation: { confirm: "✕", cancel: "○", top: "△", left: "□", lb: "L1", rb: "R1", lt: "L2", rt: "R2", menu: "☰" },
  nintendo: { confirm: "B", cancel: "A", top: "X", left: "Y", lb: "L", rb: "R", lt: "ZL", rt: "ZR", menu: "+" },
};
export const glyphLabel = (b: GlyphButton, s: GlyphStyle = current) => LABELS[s][b];

// Dessins du jeu d'icônes Kumo (iconset.tsx) : boutons ronds sombres à symbole de couleur, gâchettes hautes
// (LB/RB, L1/R1, L/R) en bumper, gâchettes basses (LT/RT, L2/R2, ZL/ZR) en arche. Couleurs : table PAD_COLORS.
// Les lettres restent en HTML (police Fredoka) ; les symboles PlayStation sont des SVG en currentColor.
const isBump = (b: GlyphButton) => b === "lb" || b === "rb" || b === "lt" || b === "rt";
type PadKey = { couleur: string; libelle?: string; symbole?: IconId };
const PAD_OF: Record<GlyphStyle, keyof typeof PAD_COLORS> = { xbox: "xbox", steam: "steamdeck", playstation: "playstation", nintendo: "nintendo" };
const POS: Record<GlyphButton, string> = { confirm: "south", cancel: "east", top: "north", left: "west", lb: "lb", rb: "rb", lt: "lt", rt: "rt", menu: "start" };
const padKey = (s: GlyphStyle, b: GlyphButton): PadKey | undefined =>
  (PAD_COLORS[PAD_OF[s]] as unknown as Record<string, PadKey>)[POS[b]];
// Symbole SVG de la touche (PlayStation : croix, rond, triangle, carré), sinon rien (libellé texte).
const symOf = (s: GlyphStyle, b: GlyphButton): IconId | undefined => (isBump(b) ? undefined : padKey(s, b)?.symbole);
const SYM_PX = 16; // 62 % du rond de 26 px, comme le prévoit touche-face
const cls0 = (s: GlyphStyle, b: GlyphButton) => `kg kg-${s} kg-${b} ${isBump(b) ? "kg-bump" : "kg-face"}`;

export const Glyph: FC<{ b: GlyphButton; cls?: string; onClick?: () => void; title?: string }> = ({ b, cls = "kp-gl", onClick, title }) => {
  const s = useGlyphStyle();
  const sym = symOf(s, b);
  const txt = LABELS[s][b];
  return (
    <span className={`${cls} ${cls0(s, b)}`} onClick={onClick} title={title} aria-label={txt === "✕" ? t("Croix") : txt === "○" ? t("Rond") : txt === "△" ? t("Triangle") : txt === "□" ? t("Carré") : txt}>
      {sym ? <KIcon n={sym} size={SYM_PX} /> : txt}
    </span>
  );
};

// Même bouton en HTML simple, pour une fenêtre de Steam où React de Kumo n'est pas monté (aperçu d'image du volet).
export function glyphHtml(b: GlyphButton): string {
  const s = current;
  const sym = symOf(s, b);
  return `<span class="${cls0(s, b)}">${sym ? iconSvg(sym, SYM_PX) : LABELS[s][b]}</span>`;
}

// Touche d'une manette précise, qu'elle soit choisie ou non (choix de la manette).
export const KeyCap: FC<{ s: GlyphStyle; b: GlyphButton; cls?: string }> = ({ s, b, cls = "" }) => {
  const sym = symOf(s, b);
  return <span className={`${cls} ${cls0(s, b)}`}>{sym ? <KIcon n={sym} size={SYM_PX} /> : LABELS[s][b]}</span>;
};

// Aperçu d'une manette (A, B, RB) pour le choix dans les réglages.
export const GlyphPreview: FC<{ s: GlyphStyle }> = ({ s }) => (
  <span className="kg-preview" data-s={s}>
    {(["confirm", "cancel", "rb"] as GlyphButton[]).map((b) => <KeyCap key={b} s={s} b={b} cls="kumo-gl" />)}
  </span>
);

// Couleurs propres à chaque manette (symboles de couleur sur bouton sombre) : table unique PAD_COLORS.
const COLOR_CSS = (Object.keys(PAD_OF) as GlyphStyle[])
  .map((s) => (Object.keys(POS) as GlyphButton[]).map((b) => `.kg-${s}.kg-${b}{color:${padKey(s, b)?.couleur ?? "#fff"}!important}`).join(""))
  .join("\n");
export const GLYPH_CSS = `
.kg svg{display:block}
.kg.kg-face{border-radius:50%!important;padding:0!important;min-width:0!important;width:26px;background:#14101F!important;font-weight:700}
${COLOR_CSS}
.kg.kg-bump{min-width:36px;height:24px;padding:0 7px;font-size:12px;letter-spacing:.02em;font-weight:700;
  border-radius:14px 14px 5px 5px / 11px 11px 5px 5px!important;background:#14101F!important}
.kg.kg-bump.kg-lt,.kg.kg-bump.kg-rt{border-radius:50% 50% 3px 3px / 48% 48% 3px 3px!important}
.kumo-hint .kg{min-width:15px;height:15px;width:auto;padding:0 4px;font-size:9px;vertical-align:-3px;margin:0 2px}
.kumo-hint .kg.kg-face{width:15px;padding:0}
.kumo-hint .kg svg{width:10px;height:10px}
.kg-preview{display:inline-flex;align-items:center;gap:4px}
.kg-preview .kg.kg-face{width:24px;height:24px}
.kg-preview .kg svg{width:15px;height:15px}
.kg-preview .kg.kg-bump{height:22px;min-width:32px;font-size:11px}
`;
