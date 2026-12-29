// Rechargement de Kumo (mise à jour, réinstallation, plugin réactivé) : rien de laid pendant que Decky remplace
// le plugin, et Kumo se remet d'aplomb tout seul ensuite.
// - Au départ (ancienne version) : un voile aux couleurs de Kumo couvre l'écran. Sans lui, les éléments de Kumo
//   restaient quelques secondes affichés sans leurs styles (textes énormes sur fond noir).
// - À l'arrivée (nouvelle version) : la fenêtre d'installation de Decky ouvre le volet de droite sur l'onglet Decky
//   juste après l'installation ; Kumo ferme les volets et fait ignorer les ouvertures quelques secondes.
//   La page affichée est rouverte (accueil, ou fiche d'un jeu en repassant par l'accueil) : elle repart avec le
//   nouveau code, musique comprise. Puis le voile s'efface. La page Kumo du volet Decky est elle aussi rafraîchie.
import { FONT_CSS } from "./fonts.generated";
import { t } from "./i18n";
import { mainWindow, menuStore, runningGame } from "./steam";

/* eslint-disable @typescript-eslint/no-explicit-any */
const VEIL_ID = "kumo-veil";
const KEY = "kumo:reload-at";
const VEIL_MAX = 15000; // installation ratée : le voile part de lui-même
const GUARD_MS = 5000; // volets fermés et demandes d'ouverture ignorées, le temps que Decky finisse l'installation
const BOOT_MS = 120000; // Kumo chargé plus tard que ça après le démarrage de Steam : c'est un rechargement

const doc = (): Document | undefined => mainWindow()?.BrowserWindow?.document;

const MARK = `<svg width="84" height="84" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="kumo-veil-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4F7BFF"/><stop offset="1" stop-color="#8A5CFF"/></linearGradient></defs><rect x="4" y="4" width="112" height="112" rx="34" fill="url(#kumo-veil-g)"/><g fill="#FFFFFF"><circle cx="42" cy="66" r="17"/><circle cx="60" cy="52" r="22"/><circle cx="79" cy="66" r="16"/><rect x="34" y="62" width="54" height="20" rx="10"/></g><circle cx="52" cy="63" r="4.5" fill="#2A1F3D"/><circle cx="70" cy="63" r="4.5" fill="#2A1F3D"/></svg>`;

// Ancienne version, au moment de s'arrêter : à appeler avant de retirer les styles et le thème.
export function showReloadVeil() {
  try { localStorage.setItem(KEY, String(Date.now())); } catch { /* stockage indisponible */ }
  holdMenusUntilBack(); // à chaque départ : Decky recharge parfois Kumo deux fois de suite
  const d = doc();
  if (!d?.body) return;
  const prev = d.getElementById(VEIL_ID);
  if (prev && !prev.dataset.out) return; // déjà là (second rechargement)
  prev?.remove();
  const light = d.documentElement.dataset.kumoTheme === "light";
  const v = d.createElement("div");
  v.id = VEIL_ID;
  // Styles en ligne : la feuille de Kumo est retirée juste après.
  v.setAttribute("style", [
    "position:fixed", "inset:0", "z-index:2147483000", "display:flex", "flex-direction:column", "align-items:center",
    "justify-content:center", "gap:20px", "opacity:1", "transition:opacity .3s ease",
    `background:${light ? "linear-gradient(160deg,#F7F4FF,#E9E2FF)" : "linear-gradient(160deg,#1C1640,#120E26)"}`,
  ].join(";"));
  v.innerHTML = `<style>${FONT_CSS}
@keyframes kumo-veil-b{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
#${VEIL_ID} .kv-m{display:flex;animation:kumo-veil-b 1.6s ease-in-out infinite;filter:drop-shadow(0 12px 28px rgba(108,76,241,.45))}
#${VEIL_ID} .kv-t{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:22px;letter-spacing:.01em;color:${light ? "#2A1F3D" : "#EEEAFB"}}
@media (prefers-reduced-motion: reduce){#${VEIL_ID} .kv-m{animation:none}}</style>
<span class="kv-m">${MARK}</span><span class="kv-t"></span>`;
  (v.querySelector(".kv-t") as HTMLElement).textContent = t("Un instant…");
  d.body.appendChild(v);
  window.setTimeout(() => { if (v.isConnected) hideReloadVeil(); }, VEIL_MAX);
  watchGone(v);
}

// Kumo désactivé ou désinstallé : aucune nouvelle version ne viendra, le voile et la retenue des volets partent tout
// de suite. Decky note les plugins désactivés juste après leur arrêt ; désinstallé, Kumo manque dans sa liste.
export function kumoGone(state: any, listed: string[] | null): boolean {
  const names = (l: any): string[] => (Array.isArray(l) ? l.map((x) => (typeof x === "string" ? x : String(x?.name ?? ""))) : []);
  return names(state?.disabledPlugins).includes("Kumo") || (!!listed && !listed.includes("Kumo"));
}
function watchGone(v: HTMLElement) {
  const w = window as any;
  const t0 = Date.now();
  let missing = 0;
  const look = async () => {
    if (!v.isConnected || v.dataset.out) return;
    let listed: string[] | null = null;
    // Pendant une mise à jour, Kumo manque un court instant : la liste n'est lue qu'après 4 s, et deux fois de suite.
    if (Date.now() - t0 > 4000) {
      try { const l = await w.DeckyBackend.call("loader/get_plugins"); if (Array.isArray(l)) listed = l.map((x: any) => String(x?.name ?? "")); } catch { /* Decky occupé */ }
    }
    const st = (() => { try { return w.DeckyPluginLoader?.deckyState?.publicState?.(); } catch { return null; } })();
    const disabled = kumoGone(st, null);
    missing = !disabled && kumoGone(st, listed) ? missing + 1 : 0;
    if (disabled || missing >= 2) { try { w[HOLD]?.(); } catch { /* rien */ } hideReloadVeil(); return; }
    window.setTimeout(look, listed ? 1500 : 300);
  };
  window.setTimeout(look, 300);
}

// Entre le départ de l'ancienne version et l'arrivée de la nouvelle, Decky ouvre le volet : les volets restent
// fermés jusqu'à ce que la nouvelle version prenne le relais (10 s au plus si aucune ne revient).
const HOLD = "__kumoMenuHold";
function holdMenusUntilBack() {
  const m: any = menuStore();
  const w = window as any;
  if (!m || typeof m.SetSuppressMenus !== "function" || w[HOLD]) return;
  const release = m.SetSuppressMenus();
  let done = false;
  const free = () => { if (done) return; done = true; delete w[HOLD]; try { if (typeof release === "function") release(); } catch { /* rien */ } };
  w[HOLD] = free;
  window.setTimeout(free, 10000);
}

export function hideReloadVeil() {
  const v = doc()?.getElementById(VEIL_ID);
  if (!v || v.dataset.out) return;
  v.dataset.out = "1";
  v.style.opacity = "0";
  window.setTimeout(() => v.remove(), 350);
}

// Decky ouvre le volet sur son onglet 250 ms après la fin de l'installation. Steam sait ignorer les demandes
// d'ouverture des volets (SetSuppressMenus, qui ferme aussi un volet ouvert) : on s'en sert quelques secondes.
let unguard: (() => void) | null = null;
function suppressMenus(ms: number) {
  const m: any = menuStore();
  if (!m || unguard || typeof m.SetSuppressMenus !== "function") return false;
  const release = m.SetSuppressMenus();
  const timer = window.setTimeout(() => unguard?.(), ms);
  unguard = () => {
    window.clearTimeout(timer);
    unguard = null;
    try { if (typeof release === "function") release(); } catch { /* rien */ }
  };
  return true;
}

let timers: number[] = [];
// Nouvelle version, au démarrage du plugin.
export function settleAfterReload() {
  try { settle(); } catch (e) { console.error("[Kumo] remise d'aplomb", e); hideReloadVeil(); }
}
function settle() {
  let recent = false;
  try { recent = Date.now() - Number(localStorage.getItem(KEY) || 0) < 120000; localStorage.removeItem(KEY); } catch { /* rien */ }
  // Venue d'une version sans voile : Kumo arrive bien après le démarrage de Steam, c'est aussi un rechargement.
  if (!recent && performance.now() < BOOT_MS) return;
  let held = false;
  try { held = suppressMenus(GUARD_MS); } catch (e) { console.error("[Kumo] volets", e); }
  if (!held) { try { menuStore()?.CloseSideMenus(); } catch { /* rien */ } }
  try { (window as any)[HOLD]?.(); } catch { /* rien */ } // la retenue posée par l'ancienne version passe le relais
  let wait = 700;
  if (!runningGame()) {
    const w = mainWindow();
    const here: string = w?.m_history?.location?.pathname ?? "";
    const game = /^\/library\/app\/\d+$/.test(here) ? here : "";
    // Une page déjà affichée n'est pas remontée par le nouveau code (la musique d'une fiche ne repartait pas) :
    // on passe par l'accueil, puis on revient sur la fiche.
    // Pages remplacées (pas ajoutées) : l'historique reste celui d'avant, B ramène au même endroit.
    try { w?.Navigate("/library/home", true); } catch { /* rien */ }
    if (game) { timers.push(window.setTimeout(() => { try { w?.Navigate(game, true); } catch { /* rien */ } }, 450)); wait = 1300; }
  }
  timers.push(window.setTimeout(hideReloadVeil, wait));
  // Decky garde la page de plugin ouverte dans le volet : après une mise à jour, elle pointait encore vers l'ancien
  // Kumo (anciens réglages affichés tant qu'on ne ressortait pas de Kumo). On la fait pointer vers la nouvelle
  // version, une fois que Decky l'a enregistrée (et après un éventuel second chargement).
  for (const ms of [1200, 3500, 7000]) timers.push(window.setTimeout(refreshDeckyPage, ms));
}

function refreshDeckyPage() {
  try {
    const L: any = (window as any).DeckyPluginLoader;
    const ds = L?.deckyState;
    const active = ds?.publicState?.()?.activePlugin;
    const cur = L?.plugins?.find?.((p: any) => p.name === "Kumo");
    if (active?.name === "Kumo" && cur && active !== cur && typeof ds.setActivePlugin === "function") ds.setActivePlugin("Kumo");
  } catch { /* état interne de Decky différent : rien à faire */ }
}

export function stopReload() {
  timers.forEach((x) => window.clearTimeout(x));
  timers = [];
  unguard?.();
}
