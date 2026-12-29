// Petit écran : en mode Jeu, Steam agrandit son interface ×1,5 sur l'écran du Deck, et Kumo ne reçoit
// qu'environ 853×533 px au lieu des 1280×800 de sa mise en page. Sous 1100 px de large, on réduit
// les pages et le panneau de Kumo dans la même proportion : ils retrouvent leur mise en page prévue
// (attribut data-kumo-compact et variable --kumo-z sur <html>, lus par les styles).
import { useEffect, useState } from "react";
import { mainWindow } from "./steam";
export const DESIGN_WIDTH = 1280;
const COMPACT_BELOW = 1100;

export const zoomFor = (width: number): number =>
  width > 0 && width < COMPACT_BELOW ? Math.max(0.5, Math.round((width / DESIGN_WIDTH) * 1000) / 1000) : 1;

const watched = new WeakSet<object>();

// Pose (ou retire) le réglage sur une fenêtre. width : largeur de référence (par défaut celle de la fenêtre
// elle-même ; pour le panneau, celle de la fenêtre principale de Steam). Renvoie le facteur appliqué.
export function compactDoc(d: Document | null | undefined, width?: number): number {
  const win = d?.defaultView;
  if (!d || !win) return 1;
  const z = zoomFor(width ?? win.innerWidth);
  const html = d.documentElement;
  if (z < 1) {
    if (html.style.getPropertyValue("--kumo-z") !== String(z)) html.style.setProperty("--kumo-z", String(z));
    if (!html.hasAttribute("data-kumo-compact")) html.setAttribute("data-kumo-compact", "");
  } else if (html.hasAttribute("data-kumo-compact")) {
    html.removeAttribute("data-kumo-compact");
    html.style.removeProperty("--kumo-z");
  }
  if (width === undefined && !watched.has(win)) {
    watched.add(win);
    // Un seul écouteur par fenêtre, même après plusieurs rechargements du plugin (l'ancien est retiré).
    const w = win as any;
    if (w.__kumoCompactResize) win.removeEventListener("resize", w.__kumoCompactResize);
    w.__kumoCompactResize = () => compactDoc(d);
    win.addEventListener("resize", w.__kumoCompactResize);
  }
  return z;
}

export function uncompactDoc(d: Document | null | undefined) {
  if (!d) return;
  const w = d.defaultView as any;
  if (w?.__kumoCompactResize) { w.removeEventListener("resize", w.__kumoCompactResize); delete w.__kumoCompactResize; watched.delete(w); }
  d.documentElement.removeAttribute("data-kumo-compact");
  d.documentElement.style.removeProperty("--kumo-z");
}

export const COMPACT_CSS = `
html[data-kumo-compact] .kp-page{zoom:var(--kumo-z)}
html[data-kumo-compact] .kp-legend{display:none!important}
html[data-kumo-compact] .kp-band:not(.kp-band-nav) .kp-clock{left:36%}
html[data-kumo-compact] .kp-band-nav .kp-band-logo span{display:none}
html[data-kumo-compact] .kp-band-nav .kp-clock{left:54%}
.kumo-root{zoom:var(--kumo-fit,1);height:calc(100vh / var(--kumo-fit,1))}
html[data-kumo-compact] .kumo-root{zoom:calc(var(--kumo-z) * var(--kumo-fit,1));height:calc(100vh / (var(--kumo-z) * var(--kumo-fit,1)))}
html[data-kumo-compact] .kumo-root:not(.kumo-in-game) .kumo-status-row{display:none}
/* Fenêtres de Kumo (tirage au sort, chasse aux succès, captures, à propos, stats, choix de jeu) : même réduction, tailles de l'écran de 1280×800. */
html[data-kumo-compact] :is(.kp-dice,.kp-hunt,.kp-shotv,.kp-aboutm,.kp-pickm){zoom:var(--kumo-z)}
html[data-kumo-compact] .kp-back-kumo{zoom:var(--kumo-z)}
/* 613 et non 653 : la fenêtre touchait presque le pied de page (6 px) ; il reste environ 20 px en haut et en bas. */
html[data-kumo-compact] .kp-dice{width:1000px;height:613px}
html[data-kumo-compact] .kp-dice-band{height:126px}
html[data-kumo-compact] .kp-dice-pane-src .kp-dice-cells{gap:8px 6px}
html[data-kumo-compact] .kp-dice-pane-src .kp-dice-cell{height:40px}
html[data-kumo-compact] .kp-dice-cover:is(.s0,.s4){height:150px}
html[data-kumo-compact] .kp-dice-cover:is(.s1,.s3){height:180px}
html[data-kumo-compact] .kp-dice-cover.s2{height:255px}
html[data-kumo-compact] .kp-hunt{width:1080px;height:620px}
html[data-kumo-compact] .kp-aboutm{width:760px;max-height:560px}
html[data-kumo-compact] .kp-hunt.kp-st{width:1230px;height:680px;zoom:calc(var(--kumo-z) * .9)} /* barres de Steam : environ 615 px de haut utiles */
html[data-kumo-compact] .kp-pickm{width:820px;height:580px}
html[data-kumo-compact] .kp-shotv{width:1280px;height:670px}
html[data-kumo-compact] .kp-shotv-big{height:min(100%,461px)}
`;

// Petit écran en ce moment (fenêtre principale de Steam) : l'accueil et la bibliothèque passent au style Portable.
export const isCompact = (): boolean => zoomFor(mainWindow()?.BrowserWindow?.innerWidth ?? 0) < 1;
export function useCompact(): boolean {
  const [c, set] = useState(isCompact());
  useEffect(() => {
    const win: Window | undefined = mainWindow()?.BrowserWindow;
    const f = () => set(isCompact());
    f();
    win?.addEventListener("resize", f);
    return () => win?.removeEventListener("resize", f);
  }, []);
  return c;
}
