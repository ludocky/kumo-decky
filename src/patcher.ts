// Branche Kumo à la place du contenu du menu Steam (bouton Steam).
//
// Le menu Steam est une vue à part (« MainMenu ») dont l'arbre de navigation manette s'appelle
// « MainNavMenuContainer ». Dans cet arbre, un composant reçoit les props { loggedIn, menuOpen } :
// on remplace sa fonction de rendu (sur la fibre React) par une enveloppe qui appelle toujours
// l'original – pour garder ses hooks dans le même ordre – puis rend Kumo, avec le menu d'origine
// fourni en paramètre pour la rubrique « Steam ».
// La vue fait 240 px de large : on agrandit son conteneur dans la fenêtre principale.
import { every } from "./playing";
import { getGamepadNavigationTrees } from "@decky/ui";
import { cloneElement, createElement } from "react";
import { mainWindow, menuStore } from "./steam";
import { KUMO_CSS, PANEL_WIDTH } from "./styles";
import { Panel } from "./ui/Panel";
import { Safe } from "./ui/Safe";
import { themeDoc, unthemeDoc } from "./ui/theme";
import { compactDoc, COMPACT_CSS, uncompactDoc } from "./compact";
import { stopHover } from "./ui/controls";

/* eslint-disable @typescript-eslint/no-explicit-any */

const NAV_TREE = "MainNavMenuContainer";
const STYLE_ID = "kumo-style";

interface Patched { fiber: any; original: any; wrapper: any }
let patched: Patched | null = null;
let widened: HTMLElement | null = null;
let timer: (() => void) | undefined;
// Remplaçant muet de la navigation du menu Steam quand il n'est pas affiché (toute méthode ne fait rien).
const NAV_STUB: any = new Proxy({}, { get: () => () => undefined });
// La référence garde ce que React y range, mais rend le remplaçant tant qu'elle est vide,
// quel que soit le moment où Steam la lit (rendu, montage, démontage de l'onglet Steam).
const guarded = new WeakSet<object>();
function guardNavRef(ref: any) {
  if (guarded.has(ref)) return;
  let real = ref.current;
  try {
    Object.defineProperty(ref, "current", {
      configurable: true, enumerable: true,
      get: () => real ?? NAV_STUB,
      set: (v) => { real = v; },
    });
    guarded.add(ref);
  } catch { if (!ref.current) ref.current = NAV_STUB; }
}

const fiberOf = (el: Element | null): any => {
  if (!el) return null;
  const key = Object.keys(el).find((k) => k.startsWith("__reactFiber"));
  return key ? (el as any)[key] : null;
};

// Parcours en largeur de l'arbre React (enfants et frères), avec une limite de sécurité.
function findFiberDown(start: any, test: (f: any) => boolean, max = 4000): any {
  const queue = [start];
  let n = 0;
  while (queue.length && n++ < max) {
    const f = queue.shift();
    if (!f) continue;
    try {
      if (test(f)) return f;
    } catch { /* fibre exotique : on passe */ }
    if (f.child) queue.push(f.child);
    if (f.sibling && f !== start) queue.push(f.sibling);
  }
  return null;
}

function menuTree(): any {
  try {
    return getGamepadNavigationTrees().find((t: any) => t?.m_ID === NAV_TREE) ?? null;
  } catch {
    return null;
  }
}

const isMenuContent = (f: any) =>
  typeof f.type === "function" && f.memoizedProps && "loggedIn" in f.memoizedProps && "menuOpen" in f.memoizedProps;

const PANEL_CSS = KUMO_CSS + COMPACT_CSS;
// Empreinte du CSS (calculée une fois) : une feuille d'une version précédente de même longueur est bien remplacée.
const cssHash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return `${s.length}:${(h >>> 0).toString(36)}`; };
let PANEL_HASH = "";
function injectStyle(doc: Document) {
  PANEL_HASH ||= cssHash(PANEL_CSS);
  const old = doc.getElementById(STYLE_ID) as HTMLElement | null;
  if (old && old.dataset.kumoLen === PANEL_HASH) return;
  old?.remove(); // feuille d'une version précédente
  const st = doc.createElement("style");
  st.dataset.kumoLen = PANEL_HASH;
  st.id = STYLE_ID;
  st.textContent = PANEL_CSS;
  doc.head.appendChild(st);
}

// Le conteneur de la vue du menu dans la fenêtre principale : une div dont le composant parent
// reçoit { browser, visible } et dont un ancêtre proche porte le nom « MainMenuBrowserView ».
let widenRetryAt = 0;
function widenMenuView(z: number) {
  const px = `${Math.round(PANEL_WIDTH * z)}px`;
  if (widened?.isConnected) { if (widened.style.width !== px) widened.style.width = px; return; }
  const doc: Document | undefined = mainWindow()?.BrowserWindow?.document;
  if (!doc) return;
  // Conteneur introuvable (Steam a changé ses noms internes) : on ne reparcourt toutes les div que toutes les 30 s.
  if (Date.now() < widenRetryAt) return;
  widenRetryAt = Date.now() + 30000;
  for (const el of Array.from(doc.querySelectorAll("div"))) {
    const f = fiberOf(el);
    const p = f?.return;
    if (!p?.memoizedProps || !("browser" in p.memoizedProps) || !("visible" in p.memoizedProps)) continue;
    let a = p, isMain = false;
    for (let i = 0; i < 6 && a; i++, a = a.return) {
      if (typeof a.type === "function" && Function.prototype.toString.call(a.type).includes("MainMenuBrowserView")) { isMain = true; break; }
    }
    if (!isMain) continue;
    el.style.width = px;
    widened = el;
    widenRetryAt = 0;
    return;
  }
}

// Fenêtre du menu plus étroite que le panneau : Steam la redimensionne en retard (changement de résolution ou
// d'échelle de la TV, journal du 27/12 : fenêtre de 241 px pour un panneau de 640). Le panneau se réduit pour
// tenir en entier au lieu d'être coupé (variable --kumo-fit), et la largeur de la vue est relancée pour que
// Steam recalcule tout de suite sa fenêtre.
let fitZ = 1;
let nudgedAt = 0;
function fitPanel(doc: Document) {
  const win = doc.defaultView;
  if (!win) return;
  const need = PANEL_WIDTH * fitZ;
  const w = win.innerWidth;
  const fit = w > 40 && w < need - 2 ? Math.max(0.3, Math.round((w / need) * 1000) / 1000) : 1;
  const html = doc.documentElement;
  if (fit < 1) {
    if (html.style.getPropertyValue("--kumo-fit") !== String(fit)) html.style.setProperty("--kumo-fit", String(fit));
    const menuOpen = (() => { try { return menuStore()?.m_eOpenSideMenu === 1; } catch { return false; } })();
    if (menuOpen && widened?.isConnected && Date.now() - nudgedAt > 1500) {
      nudgedAt = Date.now();
      const px = widened.style.width;
      widened.style.width = `${parseFloat(px) + 1}px`;
      win.requestAnimationFrame(() => { if (widened) widened.style.width = px; });
    }
  } else if (html.style.getPropertyValue("--kumo-fit")) html.style.removeProperty("--kumo-fit");
}
function watchPanelFit(doc: Document, z: number) {
  fitZ = z;
  const win = doc.defaultView as any;
  if (!win) return;
  if (!win.__kumoPanelFit) {
    win.__kumoPanelFit = () => fitPanel(doc);
    win.addEventListener("resize", win.__kumoPanelFit);
  }
  fitPanel(doc);
}
function unwatchPanelFit(doc: Document | undefined) {
  const win = doc?.defaultView as any;
  if (win?.__kumoPanelFit) { win.removeEventListener("resize", win.__kumoPanelFit); delete win.__kumoPanelFit; }
  doc?.documentElement.style.removeProperty("--kumo-fit");
}

function patchOnce() {
  const tree = menuTree();
  const rootEl: HTMLElement | undefined = tree?.m_Root?.m_element;
  if (!rootEl) return;
  injectStyle(rootEl.ownerDocument);
  themeDoc(rootEl.ownerDocument);
  // Petit écran (mode Jeu sur le Deck) : le panneau suit la réduction des pages, d'après la fenêtre principale.
  const mainW: number | undefined = mainWindow()?.BrowserWindow?.innerWidth;
  const z = compactDoc(rootEl.ownerDocument, mainW || rootEl.ownerDocument.defaultView?.screen?.width || undefined);
  widenMenuView(z);
  watchPanelFit(rootEl.ownerDocument, z);

  const fiber = findFiberDown(fiberOf(rootEl), isMenuContent);
  if (!fiber) return;
  if (patched && patched.fiber === fiber && fiber.type === patched.wrapper) return;

  // Un autre Kumo (version précédente restée accrochée après une mise à jour ou une réinstallation) peut déjà
  // envelopper le menu : on remonte jusqu'au menu de Steam d'origine, sinon son panneau s'affichait, écrasé,
  // dans l'onglet « Le menu de Steam » de celui-ci.
  let original = patched && fiber.type === patched.wrapper ? patched.original : fiber.type;
  while (original?.__kumoOriginal) original = original.__kumoOriginal;
  const wrapper: any = function KumoMainMenu(props: any) {
    let steamMenu: any = original(props);
    // Anciennes versions sans __kumoOriginal : leur rendu (Safe « panneau ») garde le vrai menu en fallback.
    for (let i = 0; i < 5 && steamMenu?.props?.where === "panneau" && steamMenu.props.fallback; i++) steamMenu = steamMenu.props.fallback;
    if (!props.loggedIn) return steamMenu;
    // Steam rend la manette à son menu (navRef.current.TakeFocus()) quand un jeu tourne ou se ferme.
    // Son menu n'est monté que dans l'onglet Steam de Kumo : sinon la référence est vide et tout plante.
    const navRef = (steamMenu as any)?.props?.navRef;
    if (navRef && typeof navRef === "object") guardNavRef(navRef);
    // Si le panneau Kumo plante, le menu Steam d'origine reste utilisable.
    // Dans l'onglet de Kumo, le menu de Steam ne boucle plus : Haut sur sa première ligne bouclait sur
    // Marche/arrêt au lieu de remonter vers la carte du jeu en cours (Reprendre, Manette, Quitter).
    const inPanel = steamMenu?.props?.onMoveUp || steamMenu?.props?.onMoveDown
      ? cloneElement(steamMenu, { onMoveUp: undefined, onMoveDown: undefined }) : steamMenu;
    return createElement(Safe, { where: "panneau", fallback: steamMenu }, createElement(Panel, { open: !!props.menuOpen, steamMenu: inPanel }));
  };
  wrapper.__kumoOriginal = original;
  fiber.type = wrapper;
  if (fiber.alternate) fiber.alternate.type = wrapper;
  patched = { fiber, original, wrapper };
  console.log("[Kumo] menu Steam remplacé");
}

export function startPatcher() {
  stopPatcher();
  patchOnce();
  // La vue peut être recréée (changement de compte, redémarrage de l'interface) : on vérifie régulièrement.
  // Le menu s'ouvre aussi en jeu : vérification espacée (10 s) pendant une partie.
  timer = every(1500, () => {
    try { patchOnce(); } catch (e) { console.error("[Kumo]", e); }
  }, 10000);
}

export function stopPatcher() {
  timer?.();
  timer = undefined;
  if (patched) {
    const { fiber, original, wrapper } = patched;
    if (fiber.type === wrapper) fiber.type = original;
    if (fiber.alternate?.type === wrapper) fiber.alternate.type = original;
    patched = null;
  }
  if (widened) {
    widened.style.width = "";
    widened = null;
  }
  const md = menuTree()?.m_Root?.m_element?.ownerDocument;
  try { stopHover(md); } catch { /* fenêtre déjà fermée */ }
  md?.getElementById(STYLE_ID)?.remove();
  unthemeDoc(md);
  uncompactDoc(md);
  unwatchPanelFit(md);
}
