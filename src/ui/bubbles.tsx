// Icônes « bulles pleines » de Kumo : une forme blanche pleine sur une pastille ronde de couleur,
// les détails creusés dans la couleur. Grille de 24 ; chaque icône = une forme fermée + des détails.
// Capsule : une info compacte (pastille, valeur en couleur, libellé) à la place des grosses tuiles.
import { FC } from "react";
import { IconId, iconSvg } from "./iconset";

export type BubbleColor = "good" | "mid" | "bad" | "yellow" | "cyan" | "purple" | "orange" | "ink";

const ICONS = {
  avis: ["M7.5 10.2H4.6a1.2 1.2 0 0 0-1.2 1.2v7.4a1.2 1.2 0 0 0 1.2 1.2h2.9zM7.5 10.2l3.4-6a1.7 1.7 0 0 1 3.1 1.2l-.7 3.8h4.9a2 2 0 0 1 2 2.4l-1.3 6.6a2 2 0 0 1-2 1.8H7.5z", ""],
  presse: ["M12 2.8a6.2 6.2 0 1 1 0 12.4 6.2 6.2 0 0 1 0-12.4zM8.7 14.3 7.2 21l4.8-2.5 4.8 2.5-1.5-6.7z", "M12 6.6l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z"],
  histoire: ["M5 4.6A1.6 1.6 0 0 1 6.6 3H19v14.6H6.6A1.6 1.6 0 0 0 5 19.2zM5 19.2A1.8 1.8 0 0 0 6.8 21H19v-3.4", "M9 7.5h6M9 11h4"],
  extras: ["M11 2.8l2.1 6.1 6.1 2.1-6.1 2.1L11 19.2l-2.1-6.1L2.8 11l6.1-2.1z", "M19 15.5v5M16.5 18h5"],
  cent: ["M3.4 8.2l4.6 3.9 4-6.3 4 6.3 4.6-3.9-1.9 11.3H5.3z", "M8 16h8"],
  duree: ["M6.5 3h11v2.4c0 2.7-2.6 4.4-4.1 6.6 1.5 2.2 4.1 3.9 4.1 6.6V21h-11v-2.4c0-2.7 2.6-4.4 4.1-6.6-1.5-2.2-4.1-3.9-4.1-6.6z", "M9.5 18.2h5"],
  info: ["M12 2.6a9.4 9.4 0 1 1 0 18.8 9.4 9.4 0 0 1 0-18.8z", "M12 11v5.4M12 7.7v.3"],
  manette: ["M7.6 6.8h8.8a4.6 4.6 0 0 1 4.5 5.5l-.9 4.7a2.4 2.4 0 0 1-4.2 1.1L14 16h-4l-1.8 2.1A2.4 2.4 0 0 1 4 17l-.9-4.7a4.6 4.6 0 0 1 4.5-5.5z", "M7.8 10v3.6M6 11.8h3.6M15.6 10.6h.01M17.6 12.8h.01"],
  calendrier: ["M5.2 5h13.6A1.7 1.7 0 0 1 20.5 6.7v12.1a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7V6.7A1.7 1.7 0 0 1 5.2 5z", "M3.5 9.8h17M8 3v4M16 3v4M8 14h2.5"],
  disque: ["M4.5 6c0-1.7 3.4-3 7.5-3s7.5 1.3 7.5 3v12c0 1.7-3.4 3-7.5 3s-7.5-1.3-7.5-3z", "M4.5 6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"],
  verifie: ["M12 2.6a9.4 9.4 0 1 1 0 18.8 9.4 9.4 0 0 1 0-18.8z", "M8 12.3l2.7 2.7 5.4-5.6"],
  trophee: ["M7 3.5h10v5.2a5 5 0 0 1-10 0zM10.4 13.4h3.2v3.8h-3.2zM7.5 17.2h9V21h-9z", "M7 5.5H4.5v1.6A3 3 0 0 0 7.2 10M17 5.5h2.5v1.6A3 3 0 0 1 16.8 10"],
} as const;
export type BubbleIcon = keyof typeof ICONS;

// Bulles dessinées par le jeu « Arcade néon » (iconset.tsx) : l'icône prend la couleur du papier sur la pastille.
const ARCADE: Partial<Record<BubbleIcon, IconId>> = { verifie: "compat-verifie-signe" };

export const Bubble: FC<{ k: BubbleIcon; c: BubbleColor; size?: number }> = ({ k, c, size }) => {
  const style = size ? { width: size, height: size } : undefined;
  const n = ARCADE[k];
  if (n) return <span className={`kb kb-${c}`} style={style} aria-hidden="true" dangerouslySetInnerHTML={{ __html: iconSvg(n, undefined, 'class="kb-ic"') }} />;
  return (
    <span className={`kb kb-${c}`} style={style} aria-hidden="true">
      <svg viewBox="0 0 24 24"><path className="kb-sh" d={ICONS[k][0]} />{ICONS[k][1] && <path className="kb-dt" d={ICONS[k][1]} />}</svg>
    </span>
  );
};

export const Capsule: FC<{ k: BubbleIcon; c: BubbleColor; value: string; label?: string }> = ({ k, c, value, label }) => (
  <span className={`kp-capsule kc-${c}`}><Bubble k={k} c={c} /><b>{value}</b>{label && <span>{label}</span>}</span>
);

export const BUBBLE_CSS = `
.kb{--c:#6C4CF1;width:24px;height:24px;flex:none;border-radius:50%;background:var(--c);display:inline-flex;align-items:center;justify-content:center}
.kb svg{width:58%;height:58%;overflow:visible}
.kb .kb-sh{fill:#fff;stroke:#fff;stroke-width:1.2;stroke-linejoin:round}
.kb .kb-dt{fill:none;stroke:var(--c);stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}
.kb-good,.kc-good{--c:#1E9A55}.kb-mid,.kc-mid{--c:#C98F00}.kb-bad,.kc-bad{--c:#D23A6B}
.kb-yellow,.kc-yellow{--c:#C98F00}.kb-cyan,.kc-cyan{--c:#0F8FBF}.kb-purple,.kc-purple{--c:#6C4CF1}.kb-orange,.kc-orange{--c:#D9661A}
.kb-ink{--c:var(--ink)}
.kb-ink .kb-sh{fill:var(--kb-paper,#fff);stroke:var(--kb-paper,#fff)}
.kb .kb-ic{color:#fff}
.kb-ink .kb-ic{color:var(--kb-paper,#fff)}
html[data-kumo-theme=dark] :is(.kb-good,.kc-good){--c:#3FBF74}
html[data-kumo-theme=dark] :is(.kb-mid,.kc-mid,.kb-yellow,.kc-yellow){--c:#E0A915}
html[data-kumo-theme=dark] :is(.kb-bad,.kc-bad){--c:#E8407F}
html[data-kumo-theme=dark] :is(.kb-cyan,.kc-cyan){--c:#1FA9D6}
html[data-kumo-theme=dark] :is(.kb-purple,.kc-purple){--c:#8E6BFF}
html[data-kumo-theme=dark] :is(.kb-orange,.kc-orange){--c:#F08A3A}
html[data-kumo-theme=dark] .kb-ink{--kb-paper:#231D3D}
.kp-capsule{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 13px 0 5px;border-radius:999px;white-space:nowrap;min-width:0;
  background:color-mix(in srgb,var(--c) 15%,transparent);color:var(--ink);font-size:13px;font-weight:800}
.kp-capsule b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:15px;color:var(--c)}
html[data-kumo-theme=dark] .kp-capsule b{filter:brightness(1.35)}
.kp-capsule>span:not(.kb){color:var(--muted);font-size:12.5px;overflow:hidden;text-overflow:ellipsis}
`;
