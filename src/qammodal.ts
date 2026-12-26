// Aperçu d'une image du chat (volet de droite) : Steam l'ouvre en plein volet, mais le clavier reste à la fenêtre
// principale. Échap y faisait « retour » dans la page derrière le voile, et l'aperçu restait ouvert. Tant qu'un aperçu
// est ouvert dans le volet, Échap (et Retour arrière) le ferment, sans toucher à la page derrière.
import { getGamepadNavigationTrees } from "@decky/ui";
import { t } from "./i18n";
import { every } from "./playing";
import { mainWindow } from "./steam";
import { GLYPH_CSS, glyphHtml } from "./ui/glyphs";

/* eslint-disable @typescript-eslint/no-explicit-any */
function qamDoc(): Document | undefined {
  try {
    const tree = getGamepadNavigationTrees().find((t: any) => /^QuickAccess/.test(t?.m_ID ?? ""));
    return tree?.m_Root?.m_element?.ownerDocument;
  } catch { return undefined; }
}

// La fenêtre ouverte dans le volet (aperçu d'image…) et sa fonction de fermeture, lue dans React.
function openModal(): (() => void) | null {
  const d = qamDoc();
  const el = d?.querySelector<HTMLElement>(".FullModalOverlay .ModalOverlayContent.active > div");
  if (!el || !el.getBoundingClientRect().width) return null;
  const key = Object.keys(el).find((k) => k.startsWith("__reactFiber"));
  let f: any = key ? (el as any)[key] : null;
  for (let i = 0; i < 12 && f; i++, f = f.return) {
    const p = f.memoizedProps;
    if (typeof p?.closeModal === "function") return () => p.closeModal();
    if (typeof p?.onCancel === "function") return () => p.onCancel();
  }
  return null;
}

// Habillage (maquette W-A) : la carte grise de Steam devient une carte Kumo avec un titre et « Fermer B » en haut,
// sur un voile violet nuit. Seulement quand « Habiller le volet de droite » est actif (ses couleurs --kq-*).
const APX_ID = "kumo-apx-style";
const APX_CSS = `${GLYPH_CSS}
.FullModalOverlay:has([data-kumo-apx]) .ModalOverlayBackground{background:rgba(18,12,40,.78)!important;backdrop-filter:blur(8px)!important}
html:not([data-kumo-theme=dark]) .FullModalOverlay:has([data-kumo-apx]) .ModalOverlayBackground{background:rgba(239,234,255,.78)!important}
[data-kumo-apx]{display:flex!important;flex-direction:column;gap:14px;box-sizing:border-box;padding:16px 18px 18px!important;border-radius:28px!important;
  background:var(--kq-card,#fff)!important;border:4px solid var(--kq-border,#fff)!important;box-shadow:0 20px 54px rgba(0,0,0,.45)!important;overflow:hidden}
/* Maquette W-A : la carte se serre autour de l'image (Steam lui donnait tout l'écran, l'image flottait au milieu d'un grand vide)
   et l'en-tête prend toute la largeur (« Image » à gauche, « Fermer » à droite). */
[data-kumo-apx]{margin:auto!important;width:auto!important;height:auto!important;max-width:100%!important;max-height:100%!important}
[data-kumo-apx]>img{display:block;flex:0 1 auto!important;width:auto!important;height:auto!important;max-width:100%!important;max-height:calc(100vh - 150px)!important;align-self:center;object-fit:contain;border-radius:18px}
.kumo-apx-head{flex:none;align-self:stretch;display:flex;align-items:center;gap:10px;min-width:0}
.kumo-apx-ic{flex:none;width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#8F6BFF,#4B2FD6);display:flex;align-items:center;justify-content:center}
.kumo-apx-t{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:18px;color:var(--kq-ink,#2A1F3D)}
.kumo-apx-sub{font-family:"Kumo Nunito",sans-serif;font-weight:700;font-size:12.5px;color:var(--kq-muted,#625B78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kumo-apx-close{margin-left:auto;flex:none;display:flex;align-items:center;gap:6px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;color:var(--kq-muted,#625B78);cursor:pointer}
.kumo-apx-close .kg{width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;line-height:1}
`;
const IC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>';
const themed = () => { try { return localStorage.getItem("kumo:qam") !== "0"; } catch { return true; } };

let obs: MutationObserver | null = null;
let obsDoc: Document | null = null;
let qamWin: Window | null = null;
let queued = false;
function decorate() {
  queued = false;
  const d = obsDoc;
  if (!d || !themed()) return;
  // La carte de l'aperçu : un bloc qui ne contient qu'une image, dans la fenêtre ouverte du volet.
  const card = Array.from(d.querySelectorAll<HTMLElement>(".FullModalOverlay .ModalOverlayContent.active > div > div"))
    .find((c) => c.children.length === 1 && c.firstElementChild?.tagName === "IMG");
  if (!card || card.dataset.kumoApx) return;
  let st = d.getElementById(APX_ID) as HTMLStyleElement | null;
  if (!st) { st = d.createElement("style"); st.id = APX_ID; d.head.appendChild(st); }
  if (st.textContent !== APX_CSS) st.textContent = APX_CSS;
  card.dataset.kumoApx = "1";
  const head = d.createElement("div");
  head.className = "kumo-apx-head";
  head.innerHTML = `<span class="kumo-apx-ic">${IC}</span><span class="kumo-apx-t"></span><span class="kumo-apx-sub"></span>`
    + `<span class="kumo-apx-close"><span class="kumo-apx-cl"></span>${glyphHtml("cancel")}</span>`;
  head.querySelector(".kumo-apx-t")!.textContent = t("Image");
  head.querySelector(".kumo-apx-sub")!.textContent = t("envoyée dans la discussion");
  head.querySelector(".kumo-apx-cl")!.textContent = t("Fermer");
  head.querySelector(".kumo-apx-close")!.addEventListener("click", (e) => { e.stopPropagation(); openModal()?.(); });
  card.insertBefore(head, card.firstChild);
}
function watch() {
  const d = qamDoc();
  if (!d || d === obsDoc) return;
  obs?.disconnect();
  qamWin?.removeEventListener("keydown", onKey, true);
  queued = false;
  obsDoc = d;
  qamWin = d.defaultView ?? null;
  qamWin?.addEventListener("keydown", onKey, true);
  obs = new MutationObserver(() => { if (!queued) { queued = true; (d.defaultView ?? window).requestAnimationFrame(decorate); } });
  obs.observe(d.body, { childList: true, subtree: true });
}
let stopWatch: (() => void) | null = null;
let retryTimer: number | undefined;

let win: Window | null = null;
const onKey = (e: KeyboardEvent) => {
  if (e.key !== "Escape" && e.key !== "Backspace") return;
  const t = e.target as HTMLElement | null;
  if (e.key === "Backspace" && t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
  const close = openModal();
  if (!close) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  try { close(); } catch (err) { console.error("[Kumo] aperçu", err); }
};

export function startQamModal() {
  stopQamModal();
  const w: Window | undefined = mainWindow()?.BrowserWindow ?? undefined;
  if (!w) { retryTimer = window.setTimeout(startQamModal, 3000); return; }
  win = w;
  w.addEventListener("keydown", onKey, true);
  // Le volet peut être recréé : on se rattache toutes les 5 s si besoin.
  watch();
  stopWatch = every(5000, () => { try { watch(); } catch { /* volet pas prêt */ } }, 5000);
}
export function stopQamModal() {
  window.clearTimeout(retryTimer); retryTimer = undefined;
  win?.removeEventListener("keydown", onKey, true);
  win = null;
  qamWin?.removeEventListener("keydown", onKey, true);
  qamWin = null;
  stopWatch?.(); stopWatch = null;
  obs?.disconnect(); obs = null;
  queued = false;
  try {
    obsDoc?.querySelectorAll(".kumo-apx-head").forEach((el) => el.remove());
    obsDoc?.querySelectorAll("[data-kumo-apx]").forEach((el) => el.removeAttribute("data-kumo-apx"));
    obsDoc?.getElementById(APX_ID)?.remove();
  } catch { /* fenêtre fermée */ }
  obsDoc = null;
}
// Réglage de test : ferme l'aperçu ouvert (window.__kumoCloseQamModal()).
(window as any).__kumoCloseQamModal = () => { const c = openModal(); c?.(); return !!c; };
