import { Focusable } from "@decky/ui";
import { FC, ReactNode, useRef, useState } from "react";
import { Glyph } from "./glyphs";
import { iconSvg } from "./iconset";
import { pct, t } from "../i18n";
import { menuStore } from "../steam";

/* eslint-disable @typescript-eslint/no-explicit-any */

// Un clic souris déclenche parfois onClick ET onActivate : on ne garde qu'un seul appel.
export function useOnce(fn?: () => void) {
  const last = useRef(0);
  return () => {
    const now = Date.now();
    if (now - last.current < 250) return;
    last.current = now;
    fn?.();
  };
}

// Survol à la souris : purement visuel. Le bouton survolé prend l'aspect « sélectionné » (classe
// gpfocus) sans déplacer la sélection de la manette, qui s'efface le temps du survol. Aucun
// changement de focus : pas de course avec la navigation de Steam quand la souris va vite.
// La souris partie, plus rien n'est coloré ; la sélection revient à la première direction.
// Sert aux pages (Press) et au panneau (boutons, tuiles, rubriques) : Steam ne donne pas la classe gpfocus
// à la souris, le survol n'aurait sinon aucun aspect.
let hovered: HTMLElement | null = null;
// Pied de page (maquette Y-A) : pendant le survol d'un bouton de la vitrine, la légende du centre laisse
// la place à une pastille blanche « souris + nom de l'action » (le nom donné au bouton pour les lecteurs d'écran).
const MOUSE_SVG = iconSvg("souris");
// À la manette, une manette à la place de la souris.
const PAD_SVG = iconSvg("manette");
const hoverText = (el: HTMLElement) => {
  const lab = el.getAttribute("aria-label")?.trim();
  if (lab) return lab;
  const txt = el.innerText?.trim().replace(/\s+/g, " ") ?? "";
  return txt && txt.length <= 40 ? txt : "";
};
const showHint = (el: HTMLElement, pad = false) => {
  const doc = el.ownerDocument;
  // Seulement sur les boutons du dernier jeu joué (vitrine de l'accueil) ; ailleurs, la légende des pastilles reste.
  const foot = el.closest(".kp-hero") ? doc.querySelector<HTMLElement>("[data-kumo-hdr=foot]") : null;
  const text = foot ? hoverText(el) : "";
  if (!foot || !text) { hideHint(doc); return; }
  let pill = foot.querySelector<HTMLElement>(":scope > .kp-hoverhint");
  if (!pill) {
    pill = doc.createElement("div");
    pill.className = "kp-hoverhint";
    pill.setAttribute("aria-hidden", "true");
    pill.innerHTML = "<i></i><span></span>";
    foot.appendChild(pill);
  }
  const src = pad ? "pad" : "mouse";
  if (pill.dataset.src !== src) { pill.dataset.src = src; pill.querySelector("i")!.innerHTML = pad ? PAD_SVG : MOUSE_SVG; }
  pill.querySelector("span")!.textContent = text;
  foot.dataset.kumoHint = "";
};
const hideHint = (doc?: Document) => { doc?.querySelector<HTMLElement>("[data-kumo-hint]")?.removeAttribute("data-kumo-hint"); };
// Source de navigation de Steam : gpfocus n'est posé que pour la manette ou le clavier.
const navSource = () => (window as any).FocusNavController?.NavigationSourceSupportsFocus;
// Zoom CSS du Portable (panneau) : ce Chromium donne la boîte avant réduction, la souris est dans l'espace de l'écran.
export const zoomOf = (el: Element) => {
  const html = el.ownerDocument.documentElement;
  return html.hasAttribute("data-kumo-compact") && !("currentCSSZoom" in Element.prototype)
    ? parseFloat(getComputedStyle(html).getPropertyValue("--kumo-z")) || 1 : 1;
};
const pointIn = (el: HTMLElement, x: number, y: number) => {
  const r = el.getBoundingClientRect(), z = zoomOf(el);
  return x / z >= r.left && x / z <= r.right && y / z >= r.top && y / z <= r.bottom;
};
// Survol simple : on ne touche jamais à la sélection de Steam. L'éteindre ou la surveiller faisait clignoter et
// grossir/rétrécir « Jouer » : Steam la redessine chaque fois que la source bascule entre manette et souris.
let moveWatch: (() => void) | null = null; // après une fausse sortie : la vraie position au mouvement suivant
let hoverMo: MutationObserver | null = null;
const unhover = () => {
  hoverMo?.disconnect(); hoverMo = null;
  moveWatch?.(); moveWatch = null;
  const el = hovered;
  hovered = null;
  if (el) { hideHint(el.ownerDocument); el.classList.remove("gpfocus"); }
};
// Volet de Steam (amis, menu…) refermé d'un clic à côté : Steam redonne sa sélection au dernier bouton utilisé, et son
// contour blanc restait affiché à la souris. On l'éteint une fois ; le premier bouton de la manette le rallume.
let muteOff: (() => void) | null = null;
const muteReturn = (doc: Document) => {
  muteOff?.();
  const el = doc.activeElement as HTMLElement | null;
  if (!el?.closest(".kp-page")) return;
  let muted = false;
  const mo = new (doc.defaultView as any).MutationObserver(() => {
    if (hovered !== el && el.classList.contains("gpfocus")) { muted = true; el.classList.remove("gpfocus"); }
  });
  mo.observe(el, { attributes: true, attributeFilter: ["class"] });
  const timer = setTimeout(() => mo.disconnect(), 1000);
  const onPad = () => { muteOff?.(); if (muted && doc.activeElement === el) el.classList.add("gpfocus"); };
  doc.addEventListener("vgp_onbuttondown", onPad, true);
  muteOff = () => { muteOff = null; mo.disconnect(); clearTimeout(timer); doc.removeEventListener("vgp_onbuttondown", onPad, true); };
};
function hookDoc(doc: Document) {
  // Un seul écouteur par document, même après plusieurs rechargements du plugin (l'ancien est retiré).
  if ((doc as any).__kumoHoverMod === hookDoc) return;
  (doc as any).__kumoHoverOff?.();
  // La manette (ou un clic ailleurs) reprend la main : l'aspect « survolé » s'en va. Pas quand la souris est la
  // source : Steam remet alors son focus sur le dernier élément, ce n'est pas un geste de l'utilisateur.
  const onIn = (ev: Event) => { if (hovered && ev.target !== hovered && navSource()?.Value !== false) unhover(); };
  const onDown = () => { if (menuStore()?.m_eOpenSideMenu) muteReturn(doc); };
  doc.addEventListener("focusin", onIn, true);
  doc.addEventListener("mousedown", onDown, true);
  (doc as any).__kumoHoverMod = hookDoc;
  (doc as any).__kumoHoverOff = () => { doc.removeEventListener("focusin", onIn, true); doc.removeEventListener("mousedown", onDown, true); delete (doc as any).__kumoHoverMod; };
}
// À l'arrêt du plugin : écouteurs retirés.
export function stopHover(doc?: Document | null) {
  unhover();
  muteOff?.();
  (doc as any)?.__kumoHoverOff?.();
}
export const isHovering = () => { if (hovered && !hovered.isConnected) unhover(); return !!hovered; };
// Diagnostic (lecture seule) : état du survol simulé.
(window as any).__kumoHoverState = () => ({ hovered: hovered?.getAttribute("aria-label") ?? hovered?.className ?? null, gp: !!hovered?.classList.contains("gpfocus"), src: navSource()?.Value });
// Survol : seulement pour une vraie souris (un toucher envoie un mouseover de compatibilité sans mouseleave).
// Les éléments sélectionnés grandissent depuis le bas (styles) : le curseur ne sort plus de dessous.
export const hoverIn = (e: any) => {
  const el: HTMLElement | undefined = e.currentTarget;
  if (!el || e.nativeEvent?.sourceCapabilities?.firesTouchEvents) return;
  const doc = el.ownerDocument;
  hookDoc(doc);
  if (hovered === el) { moveWatch?.(); moveWatch = null; return; }
  unhover();
  // On ne touche plus du tout à la sélection de Steam : l'éteindre la faisait clignoter et grossir/rétrécir à chaque
  // jaquette survolée (Steam la redessine). À la souris, Steam n'en affiche pas ; à la manette, elle reste visible.
  hovered = el;
  el.classList.add("gpfocus");
  showHint(el);
  // Un clic qui change la classe (Favori, musique…) fait réécrire className par React : l'aspect survolé revient
  // et le nom de l'action est relu. Seulement sur l'élément survolé (jamais sur la sélection de Steam).
  hoverMo = new (doc.defaultView as any).MutationObserver(() => {
    if (hovered !== el) return;
    if (!el.classList.contains("gpfocus")) el.classList.add("gpfocus");
    showHint(el);
  });
  hoverMo!.observe(el, { attributes: true, attributeFilter: ["class", "aria-label"] });
};
export const hoverOut = (e: any) => {
  const el: HTMLElement | undefined = e.currentTarget;
  if (!el || hovered !== el) return;
  // En mode manette, Steam envoie à chaque mouvement une fausse sortie (aucune destination — React la remplace par
  // la fenêtre — et position 0, 0) alors que le curseur est toujours dessus : on attend le prochain mouvement.
  const rt = e.relatedTarget;
  if ((!rt || rt.window === rt) && e.clientX === 0 && e.clientY === 0) {
    if (!moveWatch) {
      const doc = el.ownerDocument;
      const onMove = (ev: MouseEvent) => { if (hovered !== el) { stop(); return; } if (!pointIn(el, ev.clientX, ev.clientY)) unhover(); };
      const stop = () => { doc.removeEventListener("mousemove", onMove, true); if (moveWatch === stop) moveWatch = null; };
      doc.addEventListener("mousemove", onMove, true);
      moveWatch = stop;
    }
    return;
  }
  unhover();
};
// Manette : la sélection posée sur un bouton du dernier jeu joué montre aussi son action dans le pied de page.
// Le focus du DOM peut aussi venir d'un clic, sans la classe gpfocus : on attend une image pour la lire.
export const padFocus = (e: any) => {
  const el: HTMLElement | undefined = e.currentTarget;
  if (!el || !el.closest(".kp-hero")) return;
  el.ownerDocument.defaultView?.requestAnimationFrame(() => {
    if (hovered === el || el.ownerDocument.activeElement !== el || !el.classList.contains("gpfocus")) return;
    showHint(el, true);
  });
};
export const padBlur = (e: any) => { const el: HTMLElement | undefined = e.currentTarget; if (el && !hovered) hideHint(el.ownerDocument); };

export const Btn: FC<{ children: ReactNode; onPress?: () => void; className?: string; label?: string; onBlur?: () => void }> = ({ children, onPress, className = "", label, onBlur }) => {
  const run = useOnce(onPress);
  return (
    <Focusable className={`kumo-btn ${className}`} aria-label={label} onActivate={run} onClick={run} onBlur={onBlur} onMouseEnter={hoverIn} onMouseLeave={hoverOut} noFocusRing>
      {children}
    </Focusable>
  );
};

export const SwitchTile: FC<{
  color: string; light?: boolean; icon: ReactNode; title: string; on: boolean; sub: string; onToggle: () => void;
}> = ({ color, light, icon, title, on, sub, onToggle }) => {
  const run = useOnce(onToggle);
  return (
    <Focusable className={`kumo-tile kumo-${color} ${light ? "kumo-light" : ""}`} onActivate={run} onClick={run} onMouseEnter={hoverIn} onMouseLeave={hoverOut} noFocusRing
      role="switch" aria-checked={on} aria-label={title}>
      <div className="kumo-th">{icon}{title}</div>
      <div className="kumo-row">
        <span className={`kumo-sw ${on ? "kumo-on" : ""}`} />
        <span className="kumo-ts">{sub}</span>
      </div>
    </Focusable>
  );
};

// Tuile qui ouvre un panneau de Steam (quand Kumo ne peut pas piloter le réglage lui-même).
export const LinkTile: FC<{ color: string; light?: boolean; icon: ReactNode; title: string; sub: string; onPress: () => void; arrow?: ReactNode }> = ({
  color, light, icon, title, sub, onPress, arrow,
}) => {
  const run = useOnce(onPress);
  return (
    <Focusable className={`kumo-tile kumo-${color} ${light ? "kumo-light" : ""}`} onActivate={run} onClick={run} onMouseEnter={hoverIn} onMouseLeave={hoverOut} noFocusRing>
      <div className="kumo-th">{icon}{title}<span className="kumo-right">{arrow}</span></div>
      <span className="kumo-ts">{sub}</span>
    </Focusable>
  );
};

// Curseur : à la manette, A active le réglage (gauche / droite changent la valeur),
// A ou B le valide. Sans réglage actif, gauche / droite passent à la tuile voisine.
// max > 1 (volume poussé jusqu'à 150 %) : la barre couvre 0 → max, avec un repère à 100 %
// et la part au-delà de 100 % en rouge.
export const SliderTile: FC<{
  color: string; light?: boolean; icon: ReactNode; title: string; value: number | null; step?: number; max?: number; onChange: (v: number) => void;
}> = ({ color, light, icon, title, value, step = 0.05, max = 1, onChange }) => {
  const v = value ?? 0;
  const [editing, setEditingState] = useState(false);
  const editRef = useRef(false);
  const setEditing = (on: boolean) => { editRef.current = on; setEditingState(on); };
  const set = (x: number) => onChange(Math.round(Math.min(max, Math.max(0, x)) * 100) / 100);
  const fromPointer = (e: any) => {
    e?.stopPropagation?.();
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    // Portable : le panneau est réduit par zoom CSS et ce Chromium (sans currentCSSZoom) donne la boîte avant
    // réduction ; la souris, elle, est dans l'espace de l'écran (vérifié : boîte × 0,666 = position réelle).
    set(((e.clientX / zoomOf(el) - r.left) / r.width) * max);
  };
  const onTrackDown = (e: any) => {
    e.currentTarget?.setPointerCapture?.(e.pointerId);
    fromPointer(e);
  };
  const onTrackMove = (e: any) => {
    if (e.buttons === 1 || e.pointerType === "touch") fromPointer(e);
  };
  const toggle = useOnce(() => setEditing(!editRef.current));
  const props: any = {
    onActivate: toggle,
    onCancel: () => { if (!editRef.current) return false; setEditing(false); return true; },
    onGamepadBlur: () => setEditing(false),
    onMoveLeft: () => { if (!editRef.current) return false; set(v - step); return true; },
    onMoveRight: () => { if (!editRef.current) return false; set(v + step); return true; },
    onMoveUp: () => editRef.current,
    onMoveDown: () => editRef.current,
    onOKActionDescription: editRef.current ? t("Valider") : t("Régler"),
    onCancelActionDescription: editRef.current ? t("Valider") : undefined,
  };
  return (
    <Focusable className={`kumo-tile kumo-${color} ${light ? "kumo-light" : ""} ${editing ? "kumo-editing" : ""}`} onMouseEnter={hoverIn} onMouseLeave={hoverOut} noFocusRing role="slider"
      aria-label={title} aria-valuemin={0} aria-valuemax={Math.round(max * 100)} aria-valuenow={Math.round(v * 100)} {...props}>
      <div className="kumo-th">{icon}{title}<span className="kumo-right kumo-ts">{value === null ? "—" : pct(v)}</span></div>
      <div className="kumo-track" onClick={fromPointer} onPointerDown={onTrackDown} onPointerMove={onTrackMove}>
        <div className="kumo-fill" style={{ width: `${(Math.min(v, max) / max) * 100}%` }} />
        {max > 1 && v > 1 && <div className="kumo-over" style={{ left: `${100 / max}%`, width: `${((Math.min(v, max) - 1) / max) * 100}%` }} />}
        {max > 1 && <div className="kumo-mark" style={{ left: `${100 / max}%` }} aria-hidden="true" />}
        <div className="kumo-knob" style={{ left: `${(Math.min(v, max) / max) * 100}%` }} />
      </div>
      <div className="kumo-hint">{editing ? <>{t("◀ ▶ régler ·")}<Glyph b="confirm" cls="kumo-gl" />{t("valider")}</> : <><Glyph b="confirm" cls="kumo-gl" />{t("pour régler")}</>}</div>
    </Focusable>
  );
};
