// Icônes des boutons de la manette : Xbox par défaut, au choix Steam Deck, PlayStation ou Nintendo.
// Le choix est gardé dans le stockage local et toutes les vues se mettent à jour ensemble.
import { FC, useEffect, useState } from "react";

export type GlyphStyle = "xbox" | "steam" | "playstation" | "nintendo";
export type GlyphButton = "confirm" | "cancel" | "top" | "left" | "lb" | "rb" | "lt" | "rt";

export const GLYPH_STYLES: { data: GlyphStyle; label: string }[] = [
  { data: "xbox", label: "Xbox (A, B, LB, RB)" },
  { data: "steam", label: "Steam Deck (A, B, L1, R1)" },
  { data: "playstation", label: "PlayStation (✕, ○, L1, R1)" },
  { data: "nintendo", label: "Nintendo (B, A, L, R)" },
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
  xbox: { confirm: "A", cancel: "B", top: "Y", left: "X", lb: "LB", rb: "RB", lt: "LT", rt: "RT" },
  steam: { confirm: "A", cancel: "B", top: "Y", left: "X", lb: "L1", rb: "R1", lt: "L2", rt: "R2" },
  playstation: { confirm: "✕", cancel: "○", top: "△", left: "□", lb: "L1", rb: "R1", lt: "L2", rt: "R2" },
  nintendo: { confirm: "B", cancel: "A", top: "X", left: "Y", lb: "L", rb: "R", lt: "ZL", rt: "ZR" },
};
export const glyphLabel = (b: GlyphButton, s: GlyphStyle = current) => LABELS[s][b];

// Dessins dans l'esprit des icônes officielles : boutons ronds sombres à symbole de couleur,
// gâchettes hautes (LB/RB, L1/R1, L/R) en forme de bumper.
const PsCross = () => (
  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M2.2 2.2l7.6 7.6M9.8 2.2l-7.6 7.6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
);
const PsCircle = () => (
  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><circle cx="6" cy="6" r="4.1" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
);
const PsTriangle = () => (
  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M6 2.2L10 9.4H2z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
);
const PsSquare = () => (
  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><rect x="2.3" y="2.3" width="7.4" height="7.4" rx=".6" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
);
const isBump = (b: GlyphButton) => b === "lb" || b === "rb" || b === "lt" || b === "rt";

export const Glyph: FC<{ b: GlyphButton; cls?: string; onClick?: () => void; title?: string }> = ({ b, cls = "kp-gl", onClick, title }) => {
  const s = useGlyphStyle();
  const ps = s === "playstation" && !isBump(b);
  const t = LABELS[s][b];
  return (
    <span className={`${cls} kg kg-${s} kg-${b} ${isBump(b) ? "kg-bump" : "kg-face"}`} onClick={onClick} title={title} aria-label={t === "✕" ? "Croix" : t === "○" ? "Rond" : t === "△" ? "Triangle" : t === "□" ? "Carré" : t}>
      {ps ? (b === "confirm" ? <PsCross /> : b === "cancel" ? <PsCircle /> : b === "left" ? <PsSquare /> : <PsTriangle />) : t}
    </span>
  );
};

// Même bouton en HTML simple, pour une fenêtre de Steam où React de Kumo n'est pas monté (aperçu d'image du volet).
const PS_SVG: Partial<Record<GlyphButton, string>> = {
  confirm: '<svg viewBox="0 0 12 12" width="11" height="11"><path d="M2.2 2.2l7.6 7.6M9.8 2.2l-7.6 7.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  cancel: '<svg viewBox="0 0 12 12" width="11" height="11"><circle cx="6" cy="6" r="4.1" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
};
export function glyphHtml(b: GlyphButton): string {
  const s = current;
  const inner = s === "playstation" && PS_SVG[b] ? PS_SVG[b]! : LABELS[s][b];
  return `<span class="kg kg-${s} kg-${b} ${isBump(b) ? "kg-bump" : "kg-face"}">${inner}</span>`;
}

// Aperçu d'une manette (A, B, RB) pour le choix dans les réglages.
export const GlyphPreview: FC<{ s: GlyphStyle }> = ({ s }) => (
  <span className="kg-preview" data-s={s}>
    {(["confirm", "cancel", "rb"] as GlyphButton[]).map((b) => {
      const t = LABELS[s][b];
      const ps = s === "playstation" && (b === "confirm" || b === "cancel");
      return (
        <span key={b} className={`kumo-gl kg kg-${s} kg-${b} ${isBump(b) ? "kg-bump" : "kg-face"}`}>
          {ps ? (b === "confirm" ? <PsCross /> : <PsCircle />) : t}
        </span>
      );
    })}
  </span>
);

// Couleurs propres à chaque manette (symboles de couleur sur bouton sombre, comme les icônes officielles).
export const GLYPH_CSS = `
.kg svg{display:block}
.kg.kg-face{border-radius:50%!important;padding:0!important;min-width:0!important;width:26px;background:#14101F!important;font-weight:700}
.kg-xbox.kg-confirm{color:#5BD18B!important}.kg-xbox.kg-cancel{color:#E85A5E!important}.kg-xbox.kg-top{color:#F5C542!important}.kg-xbox.kg-left{color:#5AA9F5!important}
.kg-playstation.kg-confirm{color:#86AEF5!important}.kg-playstation.kg-cancel{color:#F27A8A!important}.kg-playstation.kg-top{color:#4FD1B5!important}.kg-playstation.kg-left{color:#E58FD0!important}
.kg-nintendo.kg-confirm{color:#F7C948!important}.kg-nintendo.kg-cancel{color:#EE5050!important}.kg-nintendo.kg-top{color:#4C8DF0!important}.kg-nintendo.kg-left{color:#53C67A!important}
.kg-steam.kg-face{color:#fff!important}
.kg.kg-bump{min-width:36px;height:24px;padding:0 7px;font-size:12px;letter-spacing:.02em;font-weight:700;
  border-radius:14px 14px 5px 5px / 11px 11px 5px 5px!important;background:#14101F!important;color:#fff!important}
.kumo-hint .kg{min-width:15px;height:15px;width:auto;padding:0 4px;font-size:9px;vertical-align:-3px;margin:0 2px}
.kumo-hint .kg.kg-face{width:15px;padding:0}
.kumo-hint .kg svg{width:8px;height:8px}
.kg-preview{display:inline-flex;align-items:center;gap:4px}
.kg-preview .kg.kg-face{width:24px;height:24px}
.kg-preview .kg.kg-bump{height:22px;min-width:32px;font-size:11px}
`;
