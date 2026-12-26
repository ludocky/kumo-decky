import { Focusable } from "@decky/ui";
import { FC, ReactNode, useRef, useState } from "react";
import { Glyph } from "./glyphs";
import { pct, t } from "../i18n";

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
const MOUSE_SVG = '<svg viewBox="0 0 24 24"><rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/></svg>';
// À la manette, une manette à la place de la souris (même dessin que IcPad).
const PAD_SVG = '<svg viewBox="0 0 24 24"><path d="M7.5 8h9a4 4 0 0 1 3.9 3.2l.8 4.3a2.4 2.4 0 0 1-4.2 2L15.5 16h-7L7 17.5a2.4 2.4 0 0 1-4.2-2l.8-4.3A4 4 0 0 1 7.5 8z"/><path d="M8 10.8v3.4M6.3 12.5h3.4"/></svg>';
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
// Source de navigation de Steam (vérifié dans son code) : gpfocus n'est posé que pour la manette ou le clavier,
// Steam passe à la souris après ~500 px de mouvement et redessine alors tous les éléments (React réécrit leur
// className, ce qui efface un gpfocus ajouté à la main).
const navSource = () => (window as any).FocusNavController?.NavigationSourceSupportsFocus;
let navSub: { Unsubscribe(): void } | undefined;
let stolen: HTMLElement | null = null; // vraie sélection manette dont on a masqué l'aspect pendant le survol
let hoverMo: MutationObserver | null = null;
const hoverDocs: Document[] = []; // documents où le survol est branché (pages, panneau)
const unhover = () => {
  hoverMo?.disconnect(); hoverMo = null;
  const el = hovered;
  hovered = null;
  if (el) { hideHint(el.ownerDocument); el.classList.remove("gpfocus"); }
  // La vraie sélection manette retrouve son aspect (si la manette est la source).
  if (stolen && stolen.isConnected && stolen === stolen.ownerDocument.activeElement && navSource()?.Value) stolen.classList.add("gpfocus");
  stolen = null;
};
function hookDoc(doc: Document) {
  // Un seul écouteur par document, même après plusieurs rechargements du plugin (l'ancien est retiré).
  if ((doc as any).__kumoHoverMod === hookDoc) return;
  (doc as any).__kumoHoverOff?.();
  // La manette (ou un clic ailleurs) reprend la main : l'aspect « survolé » s'en va.
  const onIn = (ev: Event) => { if (hovered && ev.target !== hovered) unhover(); };
  doc.addEventListener("focusin", onIn, true);
  (doc as any).__kumoHoverMod = hookDoc;
  (doc as any).__kumoHoverOff = () => { doc.removeEventListener("focusin", onIn, true); delete (doc as any).__kumoHoverMod; };
  // Changement de source : retour à la manette → plus de survol simulé, la pastille manette revient sur la vitrine ;
  // passage à la souris → la pastille « manette » s'en va (gpfocus retiré par Steam sans blur).
  if (!hoverDocs.includes(doc)) hoverDocs.push(doc);
  navSub ??= navSource()?.Subscribe?.((pad: boolean) => {
    if (pad) unhover();
    for (const d of hoverDocs) {
      if (!d.defaultView) continue;
      const act = d.activeElement as HTMLElement | null;
      if (pad && act?.closest(".kp-hero")) d.defaultView.requestAnimationFrame(() => { if (act.classList.contains("gpfocus")) showHint(act, true); });
      else if (!pad && !hovered && d.querySelector(".kp-hoverhint[data-src=pad]")) hideHint(d);
    }
  });
}
// À l'arrêt du plugin : écouteurs et abonnement retirés.
export function stopHover(doc?: Document | null) {
  unhover();
  navSub?.Unsubscribe(); navSub = undefined;
  for (const d of [...hoverDocs, ...(doc ? [doc] : [])]) (d as any).__kumoHoverOff?.();
  hoverDocs.length = 0;
}
export const isHovering = () => !!hovered;
// Survol simulé : seulement pour une vraie souris (un toucher envoie un mouseover de compatibilité, sans
// mouseleave, et l'élément restait violet). Les éléments sélectionnés grandissent depuis le bas (styles) et
// couvrent toujours leur place : le curseur ne sort plus de dessous, le survol ne clignote plus.
export const hoverIn = (e: any) => {
  const el: HTMLElement | undefined = e.currentTarget;
  if (!el || e.nativeEvent?.sourceCapabilities?.firesTouchEvents) return;
  const doc = el.ownerDocument;
  hookDoc(doc);
  if (hovered !== el) unhover();
  const act = doc.activeElement as HTMLElement | null;
  if (act && act !== el && act.classList.contains("gpfocus")) { act.classList.remove("gpfocus"); stolen = act; }
  hovered = el;
  el.classList.add("gpfocus");
  showHint(el);
  // Un clic qui change la classe (Favori, musique, rubrique…) fait réécrire className par React : on remet
  // l'aspect survolé et on relit le nom de l'action (« Couper » / « Remettre la musique »).
  hoverMo?.disconnect();
  hoverMo = new (doc.defaultView as any).MutationObserver(() => {
    if (hovered !== el) return;
    if (!el.classList.contains("gpfocus")) el.classList.add("gpfocus");
    showHint(el);
  });
  hoverMo!.observe(el, { attributes: true, attributeFilter: ["class", "aria-label"] });
};
export const hoverOut = (e: any) => { if (hovered === e.currentTarget) unhover(); };
// Manette : la sélection posée sur un bouton du dernier jeu joué montre aussi son action dans le pied de page.
// Le focus du DOM peut aussi venir d'un clic, sans la classe gpfocus : on attend une image pour la lire et ne
// garder que la manette (sinon la pastille resterait après un clic à la souris).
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
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    // Portable : le panneau est réduit par zoom CSS et ce Chromium (sans currentCSSZoom) donne la boîte avant
    // réduction ; la souris, elle, est dans l'espace de l'écran (vérifié : boîte × 0,666 = position réelle).
    const html = el.ownerDocument.documentElement;
    const z = html.hasAttribute("data-kumo-compact") && !("currentCSSZoom" in Element.prototype)
      ? parseFloat(getComputedStyle(html).getPropertyValue("--kumo-z")) || 1 : 1;
    set(((e.clientX / z - r.left) / r.width) * max);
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
    actionDescriptionMap: { 0: editRef.current ? t("Valider") : t("Régler") },
  };
  return (
    <Focusable className={`kumo-tile kumo-${color} ${light ? "kumo-light" : ""} ${editing ? "kumo-editing" : ""}`} onMouseEnter={hoverIn} onMouseLeave={hoverOut} noFocusRing role="slider"
      aria-label={title} aria-valuemin={0} aria-valuemax={Math.round(max * 100)} aria-valuenow={Math.round(v * 100)} {...props}>
      <div className="kumo-th">{icon}{title}<span className="kumo-right kumo-ts">{value === null ? "—" : pct(v)}</span></div>
      <div className="kumo-track" onClick={fromPointer}>
        <div className="kumo-fill" style={{ width: `${(Math.min(v, max) / max) * 100}%` }} />
        {max > 1 && v > 1 && <div className="kumo-over" style={{ left: `${100 / max}%`, width: `${((Math.min(v, max) - 1) / max) * 100}%` }} />}
        {max > 1 && <div className="kumo-mark" style={{ left: `${100 / max}%` }} aria-hidden="true" />}
        <div className="kumo-knob" style={{ left: `${(Math.min(v, max) / max) * 100}%` }} />
      </div>
      <div className="kumo-hint">{editing ? <>{t("◀ ▶ régler ·")}<Glyph b="confirm" cls="kumo-gl" />{t("valider")}</> : <><Glyph b="confirm" cls="kumo-gl" />{t("pour régler")}</>}</div>
    </Focusable>
  );
};
