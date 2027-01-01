// Pages de Kumo : accueil, bibliothèque et fiche d'un jeu (à la place de celles de Steam),
// plus deux pages de collections. La page d'origine reste accessible (« Vue Steam »).
import { every, playing } from "./playing";
import { decorateMenus, menuCss, undecorateMenus } from "./menus";
import { routerHook } from "@decky/api";
import { stopLaunchWatch } from "./library";
import { startStores, stopStores } from "./stores";
import { mainWindow, me, openSearch } from "./steam";
import { PAGE_CSS } from "./styles";
import { ArtworkPage, ROUTE_ARTWORK } from "./ui/Artwork";
import { RetroAccountPage, ROUTE_RA } from "./ui/Retro";
import { MusicPage, ROUTE_MUSIC } from "./ui/Music";
import { NoticePage, ROUTE_NOTICE } from "./ui/Notices";
import { stopMusic } from "./music";
import { getGlyphStyle, glyphHtml } from "./ui/glyphs";
import { iconSvg, IconId, PAD_COLORS } from "./ui/iconset";
import { Safe, safeRoute } from "./ui/Safe";
import { t } from "./i18n";
import { themeDoc, unthemeDoc } from "./ui/theme";
import { compactDoc, COMPACT_CSS, uncompactDoc } from "./compact";
import { PORTABLE_CSS } from "./ui/Portable";
import { CINE_CSS } from "./ui/cineCss";
import { JUKE_CSS } from "./ui/Jukebox";
import { stopHover } from "./ui/controls";
import { CollectionPage, CollectionsPage, GamePage, HomePage, KumoBand, LibraryPage, ROUTE_COLLECTION, ROUTE_COLLECTIONS } from "./ui/Pages";

/* eslint-disable @typescript-eslint/no-explicit-any */

const STYLE_ID = "kumo-page-style";
const FULL_CSS = PAGE_CSS + menuCss() + COMPACT_CSS + PORTABLE_CSS + CINE_CSS + JUKE_CSS;
const patches: [string, any][] = [];
let styleTimer: (() => void) | undefined;

// Empreinte du CSS (calculée une fois) : une feuille d'une version précédente de même longueur est bien remplacée.
const cssHash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return `${s.length}:${(h >>> 0).toString(36)}`; };
let FULL_HASH = "";
function injectStyle() {
  FULL_HASH ||= cssHash(FULL_CSS);
  const doc: Document | undefined = mainWindow()?.BrowserWindow?.document;
  if (!doc) return;
  themeDoc(doc);
  compactDoc(doc);
  const old = doc.getElementById(STYLE_ID);
  watchMenus(doc);
  if (old && old.dataset.kumoLen === FULL_HASH) return; // déjà là (empreinte calculée une fois)
  old?.remove();
  const st = doc.createElement("style");
  st.id = STYLE_ID;
  st.dataset.kumoLen = FULL_HASH;
  st.textContent = FULL_CSS;
  doc.head.appendChild(st);
}

// Menus de Steam (Marche/arrêt, Options d'un jeu…) : icônes et en-tête ajoutés à l'ouverture.
let menuObs: MutationObserver | null = null;
let menuDoc: Document | null = null;
function watchMenus(doc: Document) {
  if (menuDoc === doc && menuObs) return;
  menuObs?.disconnect();
  menuDoc = doc;
  let queued = false;
  const run = () => { queued = false; try { decorateMenus(doc); } catch { /* menu en train de se fermer */ } };
  menuObs = new (doc.defaultView as any).MutationObserver(() => { scheduleHeader(); if (!queued) { queued = true; doc.defaultView?.requestAnimationFrame(run); } });
  menuObs!.observe(doc.body, { childList: true, subtree: true });
}

const patchFn = (render: (original: any) => any) => (props: any) => ({ ...props, children: render(props.children) });
const PATCH_SRC = String(patchFn(() => null)); // texte de la fonction, identique pour toutes les versions de Kumo
function patch(path: string, render: (original: any) => any) {
  const f: any = patchFn(render);
  f.__kumoPatch = true;
  const p = routerHook.addPatch(path, f);
  patches.push([path, p]);
}
// Patches de pages laissés par une ancienne instance de Kumo (démarrage interrompu, rechargement raté) : Decky les
// garde et chaque page Kumo s'empilait sur la précédente (la Vue Steam d'une fiche montrait une ancienne fiche Kumo).
// Ils sont retirés avant d'ajouter les nôtres ; ceux des autres plugins (Unifideck, TabMaster…) ne sont pas touchés.
function purgeStalePatches() {
  try {
    const rp: Map<string, Set<any>> | undefined = (window as any).DeckyPluginLoader?.routerHook?.routerState?._routePatches;
    if (!rp || typeof rp.forEach !== "function") return;
    const mine = new Set(patches.map(([, p]) => p));
    const stale: [string, any][] = [];
    rp.forEach((set, path) => set.forEach((f) => { if (!mine.has(f) && (f?.__kumoPatch || String(f) === PATCH_SRC)) stale.push([path, f]); }));
    for (const [path, f] of stale) routerHook.removePatch(path, f);
    if (stale.length) console.info(`[Kumo] ${stale.length} patch(s) de page d'une ancienne instance retiré(s)`);
  } catch { /* état interne de Decky différent : rien à nettoyer */ }
}

// Barre du haut de Steam au-dessus des pages Kumo : son champ de recherche voilé de blanc devient
// transparent (on voit le bandeau violet) et son heure est masquée (l'horloge Kumo est au centre).
let headerTimer: (() => void) | undefined;
// L'en-tête est revu quand la page change (nouvelle route, éléments ajoutés ou retirés), au plus 4 fois
// par seconde, au lieu de toutes les 0,7 s. Une vérification de secours passe encore toutes les 3 s.
let hdrQueued = false;
let hdrTimer: number | undefined;
let routeTimers: number[] = [];
let hdrLast = 0;
let hdrUnlisten: (() => void) | undefined;
// Changement de page : Steam recrée ses barres pendant la transition. Si la recherche tombait au milieu, l'attente
// de 5 s laissait le pied de page gris (style Steam) : on efface cette attente et on repasse après la transition.
function clearRouteTimers() {
  for (const id of routeTimers) window.clearTimeout(id);
  routeTimers = [];
}
function afterRoute() {
  clearRouteTimers();
  hdrRetryAt = 0; footRetryAt = 0;
  scheduleHeader();
  for (const ms of [600, 1300]) routeTimers.push(window.setTimeout(() => { hdrRetryAt = 0; footRetryAt = 0; scheduleHeader(); }, ms));
}
function scheduleHeader() {
  if (hdrQueued) return;
  hdrQueued = true;
  hdrTimer = window.setTimeout(() => {
    hdrQueued = false;
    hdrTimer = undefined;
    if (playing()) return;
    hdrLast = Date.now();
    try { tuneHeader(); } catch { /* fenêtre en cours de changement */ }
  }, Math.max(16, 250 - (Date.now() - hdrLast)));
}
let hdrRetryAt = 0, footRetryAt = 0; // barres introuvables : prochain essai (5 s)
let hadSearchResults = false;
// Portable : la cloche de notifications (et une conversation vocale) pousse la loupe de Steam sur « Magasin ». Largeur
// normale des rubriques mesurée une fois par texte, puis comparée à la place de la loupe : resserrées si elles se touchent.
let tabsKey = "", tabsRight = 0;
function tuneTabs(doc: Document) {
  const html = doc.documentElement;
  const tabs = html.hasAttribute("data-kumo-portable") ? doc.querySelector<HTMLElement>(".kp-ptabs:has(>.kp-pnav-bump)") : null;
  const search = doc.querySelector<HTMLElement>("[data-kumo-hdr=search]");
  if (!tabs || !search) { html.removeAttribute("data-kumo-tight"); return; }
  if (search.contains(doc.activeElement)) return; // recherche ouverte : la loupe n'est plus à sa place
  const loupe = Array.from(search.querySelectorAll("svg")).pop()?.getBoundingClientRect().left ?? 0;
  if (!loupe) return;
  const key = `${tabs.textContent}|${tabs.querySelector(".kp-on")?.textContent ?? ""}`;
  if (key !== tabsKey) {
    html.removeAttribute("data-kumo-tight");
    tabsKey = key;
    tabsRight = tabs.lastElementChild!.getBoundingClientRect().right;
  }
  // Accueil : pas de loupe en haut, la place va jusqu'à l'icône suivante.
  const over = tabsRight + 6 - loupe - (html.hasAttribute("data-kumo-find") ? 24 : 0);
  const want = over <= 0 ? null : over <= 44 ? "1" : "2";
  if (html.getAttribute("data-kumo-tight") !== want) want ? html.setAttribute("data-kumo-tight", want) : html.removeAttribute("data-kumo-tight");
}
// Accueil Portable : « Rechercher un jeu » dans la barre du bas, au milieu de la place que Steam laisse entre Menu et
// les touches de droite. Posé dans cet espace vide (un bloc sans contenu) : il suit sa largeur sans rien mesurer.
function tuneFind(doc: Document) {
  const html = doc.documentElement;
  const foot = doc.querySelector(".kp-phome") ? doc.querySelector<HTMLElement>("[data-kumo-hdr=foot]") : null;
  const gap = foot && (Array.from(foot.querySelectorAll<HTMLElement>(":scope > div, :scope > div > div"))).find((c) => c.dataset.kumoHdr === "footgap" || !c.childNodes.length);
  if (!gap || !doc.querySelector("[data-kumo-hdr=search] input")) { clearFind(doc); return; }
  gap.dataset.kumoHdr = "footgap";
  let el = gap.querySelector<HTMLElement>(".kp-find");
  if (!el) {
    el = doc.createElement("div");
    el.className = "kp-find";
    el.addEventListener("click", openSearch);
    gap.appendChild(el);
  }
  if (el.dataset.g !== getGlyphStyle()) {
    el.dataset.g = getGlyphStyle();
    el.innerHTML = `${glyphHtml("left")}<span data-l="l">${t("Rechercher un jeu")}</span><span data-l="s">${t("Rechercher")}</span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20.5 20.5"/></svg>`;
  }
  html.setAttribute("data-kumo-find", "");
}
function clearFind(doc: Document) {
  doc.documentElement.removeAttribute("data-kumo-find");
  doc.querySelectorAll(".kp-find").forEach((e) => e.remove());
}
const badgeSeen = new WeakSet<Element>();
const searchBgSeen = new WeakSet<Element>();
function tuneHeader() {
  const win: Window | undefined = mainWindow()?.BrowserWindow;
  const doc = win?.document;
  if (!doc) return;
  const onKumo = !!doc.querySelector(".kp-band,.kp-nr"); // .kp-nr : lecteur de notices, plein écran
  themeDoc(doc);
  // Manette choisie dans Kumo : sert aussi à redessiner les touches LB/RB des pages de Steam.
  if (doc.documentElement.dataset.kumoGlyph !== getGlyphStyle()) doc.documentElement.dataset.kumoGlyph = getGlyphStyle();
  // Résultats de recherche Steam : une page Steam à part, habillée aux couleurs de Kumo.
  const onSearch = /\/search(\/|$)/.test(window.location?.pathname ?? "");
  doc.documentElement.toggleAttribute("data-kumo-onpage", onKumo);
  doc.documentElement.toggleAttribute("data-kumo-search", onSearch);
  if (!onKumo && !onSearch) { if (hadSearchResults) { clearSearchResults(doc); hadSearchResults = false; } restoreHeader(doc); return; }
  if (onSearch) hadSearchResults = true;
  else if (hadSearchResults) { clearSearchResults(doc); hadSearchResults = false; }
  const W = win!.innerWidth;
  // Repérage de la barre du haut : une seule fois (elementFromPoint force un recalcul de la page).
  const known = doc.querySelector<HTMLElement>("[data-kumo-hdr=bar]");
  // Barre introuvable : nouvel essai dans 5 s au plus tôt (elle était remesurée à chaque changement de page).
  const hdrTry = !known?.isConnected && Date.now() >= hdrRetryAt;
  if (hdrTry) hdrRetryAt = Date.now() + 5000;
  if (hdrTry) for (const x of [W * 0.4, W * 0.92]) {
    let e = doc.elementFromPoint(x, 20) as HTMLElement | null;
    for (let i = 0; e && i < 6; i++, e = e.parentElement) {
      if (e.closest(".kp-page")) break;
      const r = e.getBoundingClientRect();
      if (r.top > 30 || r.height > 70) break;
      const bg = win!.getComputedStyle(e).backgroundColor;
      if (r.width > W * 0.4 && /rgba\(255, 255, 255, 0\.[1-9]/.test(bg)) { e.dataset.kumoHdr = "search"; break; }
      // Barre Steam elle-même : son voile sombre (::before) apparaît sur certaines pages et cache le bandeau.
      if (r.width > W * 0.9 && r.height < 70 && win!.getComputedStyle(e).position === "absolute" &&
        win!.getComputedStyle(e, "::before").content !== "none") { e.dataset.kumoHdr = "bar"; hdrRetryAt = 0; break; }
    }
  }
  // Barre d'aide du bas de Steam (touches) : habillée comme le bandeau du haut.
  const H = win!.innerHeight;
  if (!doc.querySelector("[data-kumo-hdr=foot]") && Date.now() >= footRetryAt) {
    footRetryAt = Date.now() + 5000;
    let f = doc.elementFromPoint(W / 2, H - 6) as HTMLElement | null;
    for (let i = 0; f && i < 5; i++, f = f.parentElement) {
      const r = f.getBoundingClientRect();
      if (r.width > W * 0.9 && r.height < 70 && Math.abs(r.bottom - H) < 3 && win!.getComputedStyle(f).position === "absolute") { f.dataset.kumoHdr = "foot"; footRetryAt = 0; break; }
      if (r.height > 70) break;
    }
  }
  // Pastilles de messages non lus dans le bandeau (jaunes chez Steam) : rouges chez Kumo.
  // Chaque élément n'est examiné qu'une fois (lire sa couleur force un recalcul) : une nouvelle pastille
  // arrive comme un nouvel élément.
  barEl0(doc)?.querySelectorAll<HTMLElement>("div,span").forEach((e) => {
    if (badgeSeen.has(e)) return;
    badgeSeen.add(e);
    if (/^rgba?\(255, 21[0-9], (9[0-9]|0)/.test(win!.getComputedStyle(e).backgroundColor)) e.setAttribute("data-kumo-badge", "");
  });
  // Touches de la barre d'aide du bas : redessinées selon la manette choisie dans Kumo.
  doc.querySelectorAll<HTMLImageElement>("[data-kumo-hdr=foot] img").forEach((img) => restyleGlyph(img));
  // Au clavier, Steam remplace l'image par une touche (F1, Entrée…) : on la laisse telle quelle.
  doc.querySelectorAll<HTMLElement>("[data-kumo-gsig]").forEach((b) => {
    if (b.querySelector(":scope > img")) return;
    delete b.dataset.kumoG; delete b.dataset.kumoGsig;
  });
  // Pseudo à côté de l'avatar ; s'il est trop long, il défile d'un bord à l'autre.
  const barEl = doc.querySelector<HTMLElement>("[data-kumo-hdr=bar]");
  // Pendant une conversation vocale, Steam ajoute un bloc avec l'avatar de l'ami qui parle (.friendsui-container .friend) :
  // c'est le bloc « voice » (pastille verte, maquette V-A) ; ton profil est le dernier élément avec un avatar hors de ce bloc
  // (avant, le premier avatar trouvé était celui de l'ami, et ton pseudo s'affichait à côté).
  const kids = barEl ? (Array.from(barEl.children) as HTMLElement[]) : [];
  const isVoice = (c: HTMLElement) => !!c.querySelector(".friendsui-container .friend");
  const av = [...kids].reverse().find((c) => c.querySelector("img.avatar") && !isVoice(c));
  for (const c of kids) {
    const role = c === av ? "me" : isVoice(c) ? "voice" : "";
    if ((c.dataset.kumoHdr === "me" || c.dataset.kumoHdr === "voice") && c.dataset.kumoHdr !== role) delete c.dataset.kumoHdr;
    if (role && c.dataset.kumoHdr !== role) c.dataset.kumoHdr = role;
  }
  if (av) {
    const name = me().name || "";
    const max = doc.documentElement.hasAttribute("data-kumo-portable") ? 96 : 150;
    const key = `${max}:${name}`;
    if (av.dataset.kumoHdr !== "me") av.dataset.kumoHdr = "me";
    if (av.dataset.kumoNameKey !== key) {
      av.dataset.kumoName = name;
      av.dataset.kumoNameKey = key;
      const cv = doc.createElement("canvas").getContext("2d");
      if (cv) cv.font = '600 15px "Kumo Fredoka", sans-serif';
      const w = cv ? cv.measureText(name).width : name.length * 8;
      av.toggleAttribute("data-kumo-long", w > max);
      av.style.setProperty("--kumo-shift", `${Math.ceil(w - max + 6)}px`);
    }
  }
  tuneFind(doc);
  tuneTabs(doc);
  // Conteneur de la recherche Steam : le parent du champ de saisie de la barre du haut.
  const bar = doc.querySelector<HTMLElement>("[data-kumo-hdr=bar]");
  const field = bar?.querySelector<HTMLElement>("input")?.parentElement;
  if (field && !field.closest(".kp-page") && !field.dataset.kumoHdr) field.dataset.kumoHdr = "search";
  // Recherche ouverte : Steam ajoute un fond blanc sur toute la largeur ; on le marque pour en faire
  // une pastille dans le bandeau, entre le logo et l'horloge.
  doc.querySelectorAll<HTMLElement>("[data-kumo-hdr=search] > div").forEach((d) => {
    if (d.dataset.kumoHdr === "searchbg" || searchBgSeen.has(d)) return;
    searchBgSeen.add(d);
    const cs = win!.getComputedStyle(d);
    // Fond du champ (blanc quand il a la main, gris sinon) : bloc absolu presque aussi large que la barre.
    const wide = d.getBoundingClientRect().width > (d.parentElement?.getBoundingClientRect().width ?? 0) * 0.8;
    if (cs.position === "absolute" && wide && cs.backgroundColor !== "rgba(0, 0, 0, 0)") d.dataset.kumoHdr = "searchbg";
  });
  // Recherche ouverte : le CSS suit le champ lui-même (:focus-within, sans délai). Sur la page de
  // résultats, la pastille reste ouverte même quand la manette est sur les résultats.
  doc.querySelector<HTMLElement>("[data-kumo-hdr=search]")?.toggleAttribute("data-kumo-open", onSearch);
  if (onSearch) tuneSearchResults(doc, win!);
  if (!onKumo || !bar || bar.querySelector("[data-kumo-hdr=time]")) return;
  // Heure de Steam (remplacée par l'horloge Kumo) : cherchée dans la barre seulement, une fois.
  for (const el of Array.from(bar.querySelectorAll<HTMLElement>("*"))) {
    if (el.children.length) continue;
    if (!/^\d{1,2}:\d{2}( ?[AP]M)?$/i.test((el.textContent ?? "").trim())) continue;
    let box: HTMLElement = el;
    while (box.parentElement && box.parentElement !== bar) box = box.parentElement;
    box.dataset.kumoHdr = "time";
    break;
  }
}
// Résultats de la recherche Steam : un calque sombre posé sur la page Kumo. On marque son fond,
// ses onglets (Tout, Bibliothèque, Magasin…) et ses cartes pour les habiller aux couleurs de Kumo.
function tuneSearchResults(doc: Document, win: Window) {
  const W = win.innerWidth, H = win.innerHeight;
  let root = doc.querySelector<HTMLElement>("[data-kumo-sr=root]");
  if (!root || !root.isConnected) {
    root = null;
    for (const el of Array.from(doc.querySelectorAll<HTMLElement>("body div"))) {
      const r = el.getBoundingClientRect();
      if (r.width < W * 0.95 || r.height < H * 0.95) continue;
      if (!/radial-gradient/.test(win.getComputedStyle(el).backgroundImage)) continue;
      root = el;
    }
    if (!root) return;
    root.dataset.kumoSr = "root";
  }
  // Onglets : au moins 3 éléments frères dont le texte finit par un nombre (« Tout11 »).
  const tabs = Array.from(root.querySelectorAll<HTMLElement>(".Focusable")).filter((e) => /\D\s*\d+$/.test((e.textContent ?? "").trim()) && e.getBoundingClientRect().height < 60);
  const byParent = new Map<HTMLElement, HTMLElement[]>();
  tabs.forEach((t) => { const p = t.parentElement!; byParent.set(p, [...(byParent.get(p) ?? []), t]); });
  for (const [p, list] of byParent) {
    if (list.length < 3) continue;
    p.dataset.kumoSr = "tabs";
    // Contenu de la page (onglets + résultats) : décalé sous le bandeau.
    let body: HTMLElement | null = p;
    while (body && body.parentElement !== root) body = body.parentElement;
    if (body && !body.dataset.kumoSr) body.dataset.kumoSr = "body";
    // Touches pour changer d'onglet (LB/RB, F6/F7) : de part et d'autre de la rangée d'onglets.
    let a: HTMLElement | null = p;
    for (let i = 0; a && i < 5; i++, a = a.parentElement) {
      const row = a.parentElement;
      if (!row || row.children.length < 3) continue;
      const first = row.firstElementChild as HTMLElement, last = row.lastElementChild as HTMLElement;
      if (first === a || last === a || first.contains(p) || last.contains(p)) continue;
      if (first.getBoundingClientRect().width > 90 || last.getBoundingClientRect().width > 90) continue;
      if (first.dataset.kumoSr !== "lb") first.dataset.kumoSr = "lb";
      if (last.dataset.kumoSr !== "rb") last.dataset.kumoSr = "rb";
      // À la manette, Steam montre une image (ou un sigle) au lieu de la touche du clavier (F6/F7).
      for (const h of [first, last]) h.toggleAttribute("data-kumo-pad", !/^F\d{1,2}$/.test((h.textContent ?? "").trim()));
      break;
    }
    // L'onglet actif porte une classe que les autres n'ont pas.
    const count = new Map<string, number>();
    list.forEach((t) => t.classList.forEach((c) => count.set(c, (count.get(c) ?? 0) + 1)));
    list.forEach((t) => {
      const on = Array.from(t.classList).some((c) => count.get(c) === 1 && !/gpfocus/.test(c));
      const v = on ? "tab-on" : "tab";
      if (t.dataset.kumoSr !== v) t.dataset.kumoSr = v;
    });
  }
  // Cartes de résultats (jeux, contacts, « En voir + ») : élément focalisable de la grille, sans autre
  // élément focalisable dedans (une carte de contact est emboîtée dans une autre).
  root.querySelectorAll<HTMLElement>(".Focusable").forEach((e) => {
    if (e.dataset.kumoSr || e.closest("[data-kumo-sr=tabs]")) return;
    const r = e.getBoundingClientRect();
    if (!(r.height > 40 && r.height < 320 && r.width > 80 && r.width < W * 0.5) || e.querySelector(".Focusable")) return;
    e.dataset.kumoSr = "card";
    // Carte emboîtée (contacts) : la boîte autour porte le nom, à habiller comme le reste.
    const box = e.parentElement;
    if (box?.classList.contains("Focusable") && !box.dataset.kumoSr) box.setAttribute("data-kumo-cardbox", "");
  });
  // Visuel de chaque carte (image, vidéo de profil, ou la carte elle-même) : c'est lui qui porte
  // l'arrondi, le liseré et l'ombre, pour que tout ait le même rayon.
  root.querySelectorAll<HTMLElement>("[data-kumo-sr=card]").forEach((card) => {
    if (card.querySelector("[data-kumo-media]") || card.hasAttribute("data-kumo-media")) return;
    let big: HTMLElement | null = null, area = 0;
    card.querySelectorAll<HTMLElement>("img,video").forEach((m) => {
      const q = m.getBoundingClientRect();
      if (q.width * q.height > area) { area = q.width * q.height; big = m; }
    });
    if (!big || area < 2000) { card.setAttribute("data-kumo-media", ""); return; }
    const mr = (big as HTMLElement).getBoundingClientRect();
    let top: HTMLElement = big;
    for (let a = (big as HTMLElement).parentElement; a && a !== card; a = a.parentElement) {
      const q = a.getBoundingClientRect();
      if (Math.abs(q.width - mr.width) < 6 && Math.abs(q.height - mr.height) < 6) top = a;
    }
    top.setAttribute("data-kumo-media", "");
  });
}

const barEl0 = (doc: Document) => doc.querySelector<HTMLElement>("[data-kumo-hdr=bar]");

// Touches de Steam (images /steaminputglyphs/…) → dessin Kumo de la manette choisie.
type Btn = "south" | "east" | "west" | "north" | "guide" | "start" | "select" | "lb" | "rb";
// Touches PlayStation (images ps_button_x, _circle, _square, _triangle, en gris ou en couleur) : d'après la table
// de Steam, la croix est en bas, le rond à droite, le carré à gauche, le triangle en haut. À tester avant les
// lettres Xbox : « ps_button_x » est la croix (en bas), pas le X de Xbox (à gauche).
const PS_FACE: [RegExp, Btn][] = [[/ps_(color_)?(outlined_)?button_x\b/, "south"], [/ps_(color_)?(outlined_)?button_circle/, "east"],
  [/ps_(color_)?(outlined_)?button_square/, "west"], [/ps_(color_)?(outlined_)?button_triangle/, "north"]];
const glyphOf = (src: string): Btn | null => {
  const f = src.toLowerCase().split("/").pop() ?? "";
  const ps = PS_FACE.find(([re]) => re.test(f));
  if (ps) return ps[1];
  if (/buttons?_s\b|_a\b|button_a/.test(f)) return "south";
  if (/buttons?_e\b|_b\b|button_b/.test(f)) return "east";
  if (/buttons?_w\b|button_x/.test(f)) return "west";
  if (/buttons?_n\b|button_y/.test(f)) return "north";
  if (/logo|guide|home|steam_button|ps_button|button_ps/.test(f)) return "guide";
  if (/start|menu|options|plus/.test(f)) return "start";
  if (/select|view|share|minus|create/.test(f)) return "select";
  if (/(^|_)(lb|l1|bumper_l|lbumper|left_bumper)/.test(f)) return "lb";
  if (/(^|_)(rb|r1|bumper_r|rbumper|right_bumper)/.test(f)) return "rb";
  return null;
};
const svgUri = (path: string, w = 24) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${w}'><path fill='white' d='${path}'/></svg>`)}")`;
const HOME = "M12 3 2.5 11h2.7v9h5.3v-6h3v6h5.3v-9h2.7z";
const PS_LOGO = "M8.98 2.9v16.82l3.7 1.18V6.79c0-.66.29-1.1.76-.95.62.17.74.78.74 1.44v5.64c2.3 1.12 4.12 0 4.12-2.96 0-3.03-1.06-4.38-4.19-5.46-1.23-.42-3.52-1.12-5.13-1.6zM13.4 18.4l5.95-2.13c.67-.24.77-.58.22-.76-.54-.18-1.53-.13-2.2.11l-3.97 1.4v-2.24l.23-.08s1.15-.4 2.76-.58c1.61-.18 3.59.02 5.14.62 1.75.55 1.94 1.37 1.5 1.93-.45.56-1.54.96-1.54.96l-8.09 2.91zM2.06 18.18c-1.8-.5-2.1-1.56-1.28-2.17.76-.56 2.05-.98 2.05-.98l5.32-1.89v2.15l-3.83 1.37c-.68.24-.78.58-.23.76.55.18 1.54.13 2.21-.11l1.85-.67v1.93l-.37.06c-1.85.31-3.82.18-5.72-.45z";
const STEAM = "M12 2a10 10 0 0 0-9.96 9.19l5.36 2.2a2.8 2.8 0 0 1 1.6-.5h.16l2.38-3.46v-.05a3.77 3.77 0 1 1 3.77 3.77h-.09l-3.4 2.43v.13a2.83 2.83 0 0 1-5.6.56L2.4 14.7A10 10 0 1 0 12 2zM8.28 17.17l-1.23-.5a2.13 2.13 0 1 0 1.17-2.93l1.27.53a1.57 1.57 0 1 1-1.21 2.9zm9.18-7.8a2.51 2.51 0 1 0-2.51 2.51 2.51 2.51 0 0 0 2.51-2.51zm-4.39 0a1.89 1.89 0 1 1 1.89 1.89 1.89 1.89 0 0 1-1.89-1.89z";
// Lettres et couleurs : table unique PAD_COLORS (iconset.tsx). Symboles (PlayStation, Menu, Vue, + et − de
// Nintendo) : icônes SVG du jeu Kumo, colorées comme la touche et posées en image dans le rond.
type PadKey = { couleur: string; libelle?: string; symbole?: IconId };
const PAD_OF: Record<string, keyof typeof PAD_COLORS> = { xbox: "xbox", playstation: "playstation", nintendo: "nintendo", steam: "steamdeck" };
const padKey = (style: string, b: Btn): PadKey | undefined =>
  (PAD_COLORS[PAD_OF[style] ?? "xbox"] as unknown as Record<string, PadKey | undefined>)[b];
const iconImg = (id: IconId, color: string) => `url("data:image/svg+xml,${encodeURIComponent(iconSvg(id).replace(/currentColor/g, color))}")`;
const GUIDE: Record<string, string> = { xbox: "", playstation: PS_LOGO, nintendo: HOME, steam: STEAM };
function restyleGlyph(img: HTMLImageElement) {
  const box = img.parentElement;
  if (!box) return;
  const b = glyphOf(img.getAttribute("src") ?? "");
  const style = getGlyphStyle();
  const sig = `${style}:${b}:${img.getAttribute("src")}`;
  if (box.dataset.kumoGsig === sig) return;
  box.dataset.kumoGsig = sig;
  if (!b || (b === "guide" && !GUIDE[style])) { delete box.dataset.kumoG; return; } // touche inconnue / logo Xbox : celui de Steam
  box.dataset.kumoG = b;
  if (b === "guide") {
    box.style.setProperty("--kg-t", "\"\"");
    box.style.setProperty("--kg-img", svgUri(GUIDE[style]));
  } else {
    const k = padKey(style, b);
    const c = k?.couleur ?? "#fff";
    box.style.setProperty("--kg-c", c);
    if (k?.symbole) {
      box.style.setProperty("--kg-t", "\"\"");
      box.style.setProperty("--kg-img", iconImg(k.symbole, c));
    } else {
      box.style.setProperty("--kg-t", JSON.stringify(k?.libelle ?? "?"));
      box.style.removeProperty("--kg-img");
    }
  }
}

function clearSearchResults(doc: Document) {
  doc.querySelectorAll<HTMLElement>("[data-kumo-sr]").forEach((e) => delete e.dataset.kumoSr);
  doc.querySelectorAll<HTMLElement>("[data-kumo-media],[data-kumo-pad],[data-kumo-cardbox]").forEach((e) => { e.removeAttribute("data-kumo-media"); e.removeAttribute("data-kumo-pad"); e.removeAttribute("data-kumo-cardbox"); });
}
function restoreHeader(doc: Document) {
  clearFind(doc);
  doc.querySelectorAll<HTMLElement>("[data-kumo-hdr]").forEach((e) => { delete e.dataset.kumoHdr; e.removeAttribute("data-kumo-open"); });
  clearSearchResults(doc);
  doc.documentElement.removeAttribute("data-kumo-onpage");
  doc.documentElement.removeAttribute("data-kumo-search");
  delete doc.documentElement.dataset.kumoGlyph;
}

let focusDoc: Document | undefined;
// Recherche : habillage immédiat quand le champ prend ou perd la main, ou sur la page de résultats.
// (Pas à chaque déplacement de la manette : ce serait un recalcul de page à chaque appui.)
const onFocusIn = (e: Event) => {
  const t = e.target as HTMLElement | null;
  if (t?.tagName !== "INPUT" && !/\/search(\/|$)/.test(window.location?.pathname ?? "")) return;
  requestAnimationFrame(() => { try { tuneHeader(); } catch { /* idem */ } });
};

// Big Picture quitté puis rouvert : Steam crée une autre fenêtre, les écouteurs restaient sur l'ancienne.
let hdrHistory: any = null;
function attachWindow() {
  const win = mainWindow();
  const doc = win?.BrowserWindow?.document as Document | undefined;
  if (!doc) return;
  const h: any = win?.m_history;
  if (h && h !== hdrHistory) {
    try { hdrUnlisten?.(); } catch { /* ancienne fenêtre fermée */ }
    hdrUnlisten = undefined;
    try { const off = h.listen?.(afterRoute); hdrUnlisten = typeof off === "function" ? off : undefined; hdrHistory = h; } catch { /* pas d'historique */ }
  }
  // À l'ouverture de la recherche, on habille tout de suite (sans attendre le minuteur).
  if (doc !== focusDoc) {
    detachFocus();
    focusDoc = doc;
    doc.addEventListener("focusin", onFocusIn, true);
    doc.addEventListener("focusout", onFocusIn, true);
  }
}
function detachFocus() {
  try {
    focusDoc?.removeEventListener("focusin", onFocusIn, true);
    focusDoc?.removeEventListener("focusout", onFocusIn, true);
  } catch { /* fenêtre fermée */ }
  focusDoc = undefined;
}

export function startPages() {
  stopPages();
  purgeStalePatches();
  injectStyle();
  startStores();
  // La fenêtre principale peut être recréée (passage bureau / mode Jeu) : on vérifie le style régulièrement.
  // Pendant un jeu, les pages et l'en-tête sont cachés : ces vérifications se mettent en veille.
  styleTimer = every(3000, () => { attachWindow(); injectStyle(); });
  headerTimer = every(3000, scheduleHeader);
  attachWindow();
  // Chaque page Kumo est protégée : si elle plante, Steam affiche sa page d'origine.
  patch("/library/home", (original) => <Safe where="accueil" fallback={original}><HomePage /></Safe>);
  patch("/library", (original) => <Safe where="bibliothèque" fallback={original}><LibraryPage original={original} /></Safe>);
  patch("/library/app/:appid", (original) => <Safe where="fiche du jeu" fallback={original}><GamePage original={original} /></Safe>);
  // Résultats de recherche Steam : le bandeau Kumo (logo, horloge) reste en haut.
  patch("/search", (original) => <><Safe where="bandeau de recherche"><KumoBand className="kp-sr-band" /></Safe>{original}</>);
  routerHook.addRoute(ROUTE_COLLECTIONS, safeRoute(CollectionsPage, "collections"), { exact: true });
  routerHook.addRoute(ROUTE_COLLECTION, safeRoute(CollectionPage, "collection"), { exact: true });
  routerHook.addRoute(ROUTE_ARTWORK, safeRoute(ArtworkPage, "illustrations"), { exact: true });
  routerHook.addRoute(ROUTE_RA, safeRoute(RetroAccountPage, "retroachievements"), { exact: true });
  routerHook.addRoute(ROUTE_MUSIC, safeRoute(MusicPage, "musique"), { exact: true });
  routerHook.addRoute(ROUTE_NOTICE, safeRoute(NoticePage, "notice"), { exact: true });
}

export function stopPages() {
  try { stopHover(mainWindow()?.BrowserWindow?.document); } catch { /* fenêtre déjà fermée */ }
  clearRouteTimers();
  window.clearTimeout(hdrTimer); hdrTimer = undefined; hdrQueued = false;
  styleTimer?.();
  styleTimer = undefined;
  headerTimer?.();
  headerTimer = undefined;
  try { hdrUnlisten?.(); } catch { /* déjà détaché */ }
  hdrUnlisten = undefined;
  hdrHistory = null;
  detachFocus();
  stopLaunchWatch();
  stopMusic(0);
  stopStores();
  const d = mainWindow()?.BrowserWindow?.document;
  if (d) restoreHeader(d);
  if (patches.length) {
    for (const [path, p] of patches.splice(0)) routerHook.removePatch(path, p);
    routerHook.removeRoute(ROUTE_COLLECTIONS);
    routerHook.removeRoute(ROUTE_COLLECTION);
    routerHook.removeRoute(ROUTE_ARTWORK);
    routerHook.removeRoute(ROUTE_RA);
    routerHook.removeRoute(ROUTE_MUSIC);
    routerHook.removeRoute(ROUTE_NOTICE);
  }
  menuObs?.disconnect(); menuObs = null; menuDoc = null;
  undecorateMenus(mainWindow()?.BrowserWindow?.document);
  mainWindow()?.BrowserWindow?.document?.getElementById(STYLE_ID)?.remove();
  unthemeDoc(mainWindow()?.BrowserWindow?.document);
  uncompactDoc(mainWindow()?.BrowserWindow?.document);
}
