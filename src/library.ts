import { dec, locale, minutesText, pctSign, t } from "./i18n";
import { duckMusic, stopMusic } from "./music";
import { shortcutMinutes } from "./playtime";
import { resumeGame } from "./steam";
import { Choice, installOther, Outcome } from "./unifideck";
import { EMU_STORES, installedOverride, installedUnknown, refreshStores, shortcutsReady, storeOf } from "./stores";
// Jeux et collections de la bibliothèque Steam, pour l'accueil et les collections de Kumo.
/* eslint-disable @typescript-eslint/no-explicit-any */
const w = window as any;

export interface Game {
  appid: number;
  gameid: string;
  name: string;
  minutes: number;
  lastPlayed: number; // secondes (horodatage Unix), 0 si jamais
  installed: boolean;
  raw: any;
}

export interface Collection { id: string; name: string; count: number }

const toGame = (o: any): Game => ({
  appid: o.appid,
  gameid: String(o.m_gameid ?? o.appid),
  name: o.display_name,
  minutes: Math.max(o.minutes_playtime_forever ?? 0, shortcutMinutes(o.appid)),
  lastPlayed: o.rt_last_time_played ?? 0,
  installed: installedOverride(o.appid) ?? !!(o.installed ?? o.per_client_data?.some?.((c: any) => c.installed)),
  raw: o,
});

function safe<T>(fn: () => T, fallback: T): T {
  try { return fn() ?? fallback; } catch { return fallback; }
}

// Outils de Steam lancés en même temps qu'un jeu (Proton, Steam Linux Runtime…), pilotes, configurations, plugins :
// la liste « récents » de Steam les contient, mais ce ne sont pas des jeux (l'accueil de Steam les masque aussi).
const NOT_GAMES = new Set([4, 128, 256, 4096]); // EAppType : Tool, Driver, Config, Plugin
export const isPlayable = (o: any) => !NOT_GAMES.has(Number(o?.app_type));
export const recentGames = (n = 12): Game[] =>
  safe(() => (w.collectionStore.recentAppsCollection.allApps as any[]).filter(isPlayable).slice(0, n).map(toGame), []);

// Collections de l'utilisateur (Favoris, Installés, les siennes…), dans l'ordre de Steam.
export const collections = (): Collection[] =>
  safe(
    () =>
      (w.collectionStore.userCollections as any[])
        .map((c) => ({ id: c.id, name: c.displayName, count: (c.allApps ?? c.visibleApps ?? []).length }))
        .filter((c) => c.count > 0),
    []
  );

// Jaquettes de l'éventail d'une collection : ses derniers jeux joués, avec quelques images d'avance.
export const collectionCovers = (id: string): string[] =>
  safe(() => {
    const out: string[] = [];
    for (const o of [...w.collectionStore.GetCollection(id).allApps].sort((a: any, b: any) => (b.rt_last_time_played ?? 0) - (a.rt_last_time_played ?? 0))) {
      const u = verticalImage(toGame(o));
      if (u) out.push(u);
      if (out.length >= 6) break;
    }
    return out;
  }, []);

export type Sort = "recent" | "alpha" | "installed";
// « installed » trie (jeux installés d'abord, puis de A à Z) : il filtrait, et doublait l'étagère « Installés ».
const bySort = (sort: Sort) => (a: Game, b: Game) =>
  sort === "recent" ? b.lastPlayed - a.lastPlayed
    : (sort === "installed" ? Number(b.installed) - Number(a.installed) : 0) || a.name.localeCompare(b.name, locale);
export function collectionGames(id: string, sort: Sort): { name: string; games: Game[] } {
  return safe(() => {
    const c = w.collectionStore.GetCollection(id);
    let games: Game[] = (c.visibleApps ?? c.allApps ?? []).map(toGame);
    games.sort(bySort(sort));
    return { name: c.displayName, games };
  }, { name: "Collection", games: [] });
}

// Images : d'abord les images personnalisées (SteamGridDB…), puis celles de Steam.
export const verticalImage = (g: Game): string | null =>
  safe(() => w.appStore.GetCustomVerticalCapsuleURLs(g.raw)?.[0] ?? w.appStore.GetVerticalCapsuleURLForApp(g.raw) ?? null, null);
export const heroImage = (g: Game): string | null =>
  safe(
    () =>
      w.appStore.GetCustomHeroImageURLs(g.raw)?.[0] ??
      w.appStore.GetCustomLandcapeImageURLs(g.raw)?.[0] ??
      `https://shared.steamstatic.com/store_item_assets/steam/apps/${g.appid}/library_hero.jpg`,
    null
  );
export const headerImage = (g: Game): string | null =>
  safe(
    () =>
      w.appStore.GetCustomLandcapeImageURLs(g.raw)?.[0] ??
      w.appStore.GetHeaderURLForApp?.(g.raw) ??
      (g.raw.app_type === 1073741824 ? null : `https://shared.steamstatic.com/store_item_assets/steam/apps/${g.appid}/header.jpg`),
    null
  );
export const iconImage = (g: Game): string | null =>
  safe(
    () =>
      w.appStore.GetIconURLForApp?.(g.raw) ??
      (g.raw.icon_data ? `data:image/${g.raw.icon_data_format || "png"};base64,${g.raw.icon_data}` : null),
    null
  );
// Icône d'un jeu hors Steam, lue dans le dossier des images personnalisées (voir useGameIcon, ui/Img.tsx). Steam ne donne l'icône qu'après une demande, et
// parfois jamais (près de la moitié sur une grosse bibliothèque, ou juste après un changement) : on va alors la
// chercher dans son dossier d'images personnalisées, qu'il sert sous /customimages. L'extension n'est pas connue.
let iconRev = Date.now();
export const iconChanged = () => { iconRev = Date.now(); }; // icône modifiée par Kumo : ne pas ressortir l'ancienne du cache
export const ownIcons = (g: Game): string[] =>
  g.raw?.app_type === 1073741824 ? ["png", "jpg", "ico"].map((x) => `/customimages/${g.appid}_icon.${x}?v=${iconRev}`) : [];

// ---------- Lancement d'un jeu ----------
// Dès l'appui sur « Jouer », Kumo affiche un écran de lancement jusqu'à ce que la fenêtre du jeu passe
// au premier plan (Steam le signale), ou jusqu'à l'échec, l'abandon (B) ou la fermeture du jeu.
// Steam dit « démarré » dès que le programme est lancé : un jeu qui compile ses shaders, passe par un
// lanceur ou un émulateur peut mettre longtemps à s'afficher, l'écran reste donc jusque-là.
// waiting : lancement en cours, Kumo attend la fenêtre du jeu (la page peut être redessinée entre-temps).
// started : heure de l'appui sur Jouer (compteur « depuis 0:42 ») ; done : étapes déjà passées ;
// music : la musique de la fiche joue en sourdine pendant l'attente.
export interface Launch { game: Game; step: string; failed: boolean; waiting?: boolean; started: number; done: string[]; music: boolean }
let launch: Launch | null = null;
const launchListeners = new Set<() => void>();
const emitLaunch = () => launchListeners.forEach((f) => f());
export const currentLaunch = () => launch;
export const onLaunchChange = (f: () => void) => { launchListeners.add(f); return () => { launchListeners.delete(f); }; };
export const hideLaunch = () => { if (launch?.music) stopMusic(800); launch = null; emitLaunch(); };

const STEPS: Record<string, string> = {
  None: t("Préparation…"), Completed: t("Le jeu s'ouvre…"), Failed: t("Le lancement a échoué"),
  CheckingAvailability: t("Vérification de la disponibilité…"), SyncingCloud: t("Synchronisation des sauvegardes…"),
  ProcessingInstallScript: t("Installation des composants…"), RunningInstallScript: t("Installation des composants…"),
  DownloadingDepots: t("Téléchargement…"), ShowLaunchOption: t("Choix du mode de lancement…"), ShowEula: t("Conditions d'utilisation…"),
  ShowCDKey: t("Clé du jeu…"), WaitingAppLock: t("Attente de Steam…"), CreatingProcess: t("Démarrage du jeu…"),
  WaitingGameWindow: t("Ouverture de la fenêtre du jeu…"), SynchronizingControllerConfig: t("Préparation de la manette…"),
  GatheringInfo: t("Préparation…"), VerifyingFiles: t("Vérification des fichiers…"), DelayLaunch: t("Démarrage du jeu…"),
};
let launchSub: any = null;
let focusSub: any = null;
// Numéro que Steam donne au premier plan quand c'est une fenêtre qu'il ne connaît pas.
const OUTSIDE_STEAM = 413080;
let lifeSub: any = null;
let endSub: any = null;
let launchAction: number | null = null; // numéro que Steam donne au lancement en cours
let launchReady = false; // Steam a fini de lancer le jeu : il ne reste qu'à attendre sa fenêtre
let launchTimer: number | undefined;
let runWatch: number | undefined;
// Derniers signaux de Steam pendant un lancement (pour comprendre un écran qui ne part pas) : window.__kumoLaunchLog.
const launchLog: string[] = [];
w.__kumoLaunchLog = launchLog;
const note = (s: string) => { launchLog.push(`${new Date().toLocaleTimeString()} ${s}`); if (launchLog.length > 60) launchLog.shift(); };
// Ce jeu-là ? (numéro du jeu ou identifiant 64 bits, les raccourcis hors Steam comptent en non signé)
const sameGame = (g: Game, id: unknown): boolean =>
  id != null && id !== 0 && (String(id) === g.gameid || (Number(id) >>> 0) === (Number(g.appid) >>> 0));
// Le jeu tourne-t-il ? (Steam range parfois les raccourcis hors Steam sous un autre numéro)
const runningNow = (g: Game): boolean =>
  safe(() => (w.SteamUIStore.RunningApps as any[]).some((a) => sameGame(g, a.appid) || sameGame(g, a.gameid)), false);
// ---------- Échec de lancement (maquette BH) ----------
// Carte affichée sur la fiche du jeu : « closed », il s'est fermé en moins d'une minute sans avoir montré sa fenêtre ;
// « open », Steam refuse de le lancer car il le croit encore ouvert (AppError_16). Les autres erreurs (place,
// mise à jour…) gardent seulement la fenêtre de Steam. Aucune cause n'est inventée : Steam n'en donne pas.
export interface LaunchFail { game: Game; kind: "closed" | "open"; secs: number; busy?: boolean }
const QUICK_MS = 60000;
let fail: LaunchFail | null = null;
// Lancement suivi jusqu'à sa fenêtre, même si l'écran d'attente a été masqué avec B.
// up : début du jeu, sans compter la veille du Deck ; 0 tant que Steam ne l'a pas démarré.
let track: { game: Game; up: number } | null = null;
let errSub: any = null;
let failTimer: number | undefined;
export const failOf = (appid: number): LaunchFail | null => (fail?.game.appid === appid ? fail : null);
export const dismissFail = () => { if (!fail) return; fail = null; emitLaunch(); };
const setFail = (f: LaunchFail) => { note(`échec ${f.kind} ${f.secs} s`); track = null; fail = f; emitLaunch(); };
// « Quitter » choisi dans le menu de Steam : Steam ne dit pas ensuite que l'arrêt était voulu (ses états passent de
// « en cours » à « prêt », comme pour un plantage). La demande est donc notée au passage, puis transmise telle quelle.
let quitHooks: { name: string; was: any; now: any }[] = [];
function watchQuit() {
  const apps = w.SteamClient?.Apps;
  if (quitHooks.length || !apps) return;
  for (const name of ["TerminateApp", "CancelLaunch"]) {
    const was = apps[name];
    if (typeof was !== "function") continue;
    const now = function (this: any, ...a: any[]) {
      if (track && sameGame(track.game, a[0])) track = null;
      return was.apply(this, a);
    };
    try { apps[name] = now; quitHooks.push({ name, was, now }); } catch { /* non modifiable : rien de changé */ }
  }
}
// Ce jeu démarre ou s'arrête (signal de Steam).
function trackLife(id: unknown, on: boolean) {
  const k = track;
  if (!k || !sameGame(k.game, id)) return;
  if (failTimer) { window.clearTimeout(failTimer); failTimer = undefined; }
  if (on) { if (!k.up) k.up = performance.now(); return; }
  if (!k.up) return;
  const ms = performance.now() - k.up;
  if (ms >= QUICK_MS || isClosing(k.game)) { track = null; return; }
  // Court délai : un lanceur peut passer la main au vrai jeu, et le signal de la fenêtre arriver en retard.
  failTimer = window.setTimeout(() => {
    failTimer = undefined;
    if (track !== k || runningNow(k.game)) return;
    setFail({ game: k.game, kind: "closed", secs: Math.max(1, Math.round(ms / 1000)) });
  }, 1500);
}
// « Fermer et relancer » : fermeture normale, forcée après 10 s, puis lancement dès que Steam l'a noté fermé.
// Carte ignorée ou fiche quittée entre-temps : plus de relance.
export function closeAndPlay(g: Game) {
  const f = failOf(g.appid);
  if (!f || f.busy) return;
  const mine: LaunchFail = { ...f, busy: true };
  fail = mine; emitLaunch();
  safe(() => w.SteamClient.Apps.TerminateApp(g.gameid, false), undefined);
  let n = 0;
  const live = () => runningNow(g) || isClosing(g) || LIVE_STATUS.has(safe(() => w.appStore.GetAppOverviewByAppID(g.appid).local_per_client_data.display_status, 0));
  const step = () => {
    if (fail !== mine) return;
    n++;
    if (n >= 3) clearGhost(g.appid);
    if (n >= 3 && !live()) { fail = null; playGame(g); return; }
    if (n === 10) safe(() => w.SteamClient.Apps.TerminateApp(g.gameid, true), undefined);
    if (n >= 20) { fail = { ...mine, busy: false }; emitLaunch(); return; } // toujours là : la carte redevient utilisable
    window.setTimeout(step, 1000);
  };
  window.setTimeout(step, 1000);
}
// Réglage de test : la carte sans lancer de jeu (window.__kumoFailTest(appid, "closed" ou "open") ; sans argument, retirée).
w.__kumoFailTest = (appid?: number, kind: LaunchFail["kind"] = "closed") => {
  const g = appid ? gameById(appid) : null;
  fail = g ? { game: g, kind, secs: 6 } : null;
  emitLaunch();
};
function endLaunch(why = "") {
  if (why) note(`fin : ${why}`);
  if (runWatch) { clearInterval(runWatch); runWatch = undefined; }
  hideLaunch();
}
function watchLaunch() {
  watchQuit();
  if (!launchSub) launchSub = safe(() => w.SteamClient.Apps.RegisterForGameActionTaskChange(
    (action: number, appid: string, _type: string, task: string) => {
      if (launch) note(`étape ${task} (${appid})`);
      if (!launch || !sameGame(launch.game, appid)) return;
      launchAction = action;
      if (task === "Completed") launchReady = true;
      const step = STEPS[task] ?? launch.step;
      const done = step !== launch.step && !launch.done.includes(launch.step) ? [...launch.done, launch.step] : launch.done;
      launch = { ...launch, step, done, failed: task === "Failed", waiting: launch.waiting || task === "Completed" };
      emitLaunch();
      if (task === "Failed") setTimeout(() => { if (launch?.failed) endLaunch("échec"); }, 4000);
    }), null);
  // Lancement terminé sans que le jeu ait été lancé (« Annuler » dans une fenêtre de Steam) : l'écran d'attente se
  // retire, au lieu de rester 5 minutes. Le délai laisse au jeu le temps d'apparaître dans la liste de Steam.
  if (!endSub) endSub = safe(() => w.SteamClient.Apps.RegisterForGameActionEnd((action: number) => {
    if (launch) note(`fin de l'action ${action}`);
    if (!launch || launch.failed || launchReady || launchAction === null || action !== launchAction) return;
    const g = launch.game;
    window.setTimeout(() => { if (launch?.game === g && !launchReady && !runningNow(g)) endLaunch("annulé"); }, 3000);
  }), null);
  // Steam refuse le lancement : numéro de l'action, jeu, « LaunchApp », motif, détail.
  if (!errSub) errSub = safe(() => w.SteamClient.Apps.RegisterForGameActionShowError((_a: number, appid: string, _n: string, err: string) => {
    if (launch || track) note(`erreur ${err} (${appid})`);
    const g = track?.game;
    if (!g || !sameGame(g, appid)) return;
    track = null;
    if (err !== "AppError_16") return;
    setFail({ game: g, kind: "open", secs: 0 });
    if (launch?.game === g) endLaunch("déjà ouvert");
  }), null);
  // La fenêtre du jeu passe au premier plan : le jeu est vraiment là.
  // Pour un émulateur (Dolphin en flatpak…) lancé hors du mode Jeu, Steam ne reconnaît pas sa fenêtre :
  // il signale seulement « une fenêtre hors Steam » (413080). Si le jeu tourne déjà, c'est la sienne.
  if (!focusSub) focusSub = safe(() => w.SteamClient.System.UI.RegisterForFocusChangeEvents((e: any) => {
    const id = e?.focusedApp?.appid;
    if (launch) note(`premier plan ${id}`);
    if (track && (sameGame(track.game, id) || (Number(id) === OUTSIDE_STEAM && runningNow(track.game)))) track = null; // fenêtre vue : ce n'est plus un échec
    if (!launch || launch.failed) return;
    if (sameGame(launch.game, id)) endLaunch("fenêtre du jeu");
    else if (Number(id) === OUTSIDE_STEAM && runningNow(launch.game)) endLaunch("fenêtre hors Steam");
  }), null);
  // Le jeu se ferme (même avant de s'être affiché) : l'écran n'a plus lieu d'être.
  if (!lifeSub) lifeSub = safe(() => w.SteamClient.GameSessions.RegisterForAppLifetimeNotifications((n: any) => {
    if (launch) note(`jeu ${n?.unAppID} ${n?.bRunning ? "lancé" : "fermé"}`);
    trackLife(n?.unAppID, !!n?.bRunning);
    if (launch && !n?.bRunning && sameGame(launch.game, n?.unAppID)) endLaunch("jeu fermé");
  }), null);
}
// Secours, sans attendre les signaux de Steam : dès que le jeu a été vu en marche puis ne tourne plus,
// l'écran se retire.
function watchRunning(g: Game) {
  if (runWatch) clearInterval(runWatch);
  let seen = false;
  const id: number = window.setInterval(() => {
    // Écran déjà retiré, ou autre jeu lancé entre-temps : cette surveillance s'arrête, sans toucher à l'écran.
    if (launch?.game !== g) { clearInterval(id); if (runWatch === id) runWatch = undefined; return; }
    const on = runningNow(g);
    if (on && !seen) note("en marche");
    if (on) seen = true;
    else if (seen) endLaunch("ne tourne plus");
  }, 2000);
  runWatch = id;
}
// ---------- Téléchargement (maquettes BI1, puis BI2) ----------
// Jeu en cours d'installation ou de mise à jour sur ce Deck. Steam le dit parfois déjà « installé », mais le lancer
// ouvrait l'écran d'attente pour rien.
//  - pct : 0 à 99, compté sur le jeu seulement. Steam passe des shaders au milieu, chacun de 0 à 100 % ;
//  - il ne recule jamais (sauf nouvelle installation) ;
//  - sortir de la file ne veut pas dire installé (coupure de réseau, pause) : l'état du jeu décide ;
//  - jeu Epic, GOG… : Unifideck ajoute ses lignes dans la liste de Steam (en pause : hors file ; taille parfois inconnue).
export interface Dl { pct: number; paused: boolean; phase: "prep" | "wait" | "run" | "pause" | "end"; update: boolean; total?: number; left?: number; full?: boolean } // total : octets du jeu ; full : tout est reçu ; left : minutes restantes
const NOT_READY = new Set([3, 7, 22, 23, 24, 25, 38]); // installation commencée, pas finie
const topPct = new Map<number, { pct: number; at: number; asked?: boolean; update?: boolean; total?: number }>();
let asked: { appid: number; until: number } | null = null; // demande acceptée par Unifideck, pas encore dans la liste
let fakeDl: { appid: number; dl: Dl } | null = null;
export function downloadOf(appid: number): Dl | null {
  return safe(() => {
    if (fakeDl?.appid === appid) return fakeDl.dl;
    const ds = w.downloadsStore;
    const it = ds?.GetDownloadItem ? ds.GetDownloadItem(appid, "0") : ((ds?.QueuedTransfers ?? []) as any[]).find((x) => x?.appid === appid);
    const o = w.appStore?.GetAppOverviewByAppID?.(appid), me = o?.local_per_client_data, st = me?.display_status;
    const steam = o?.app_type !== SHORTCUT_TYPE;
    const old = topPct.get(appid), now = Date.now();
    const queued = !!it && !it.completed && !it.deferred_time && (it.queue_index !== -1 || (!steam && !!it.paused));
    // État 11 : Steam laisse jouer, même si une ligne attend encore (shaders).
    if (queued && asked?.appid === appid) asked = null;
    if (!steam && !queued && asked?.appid === appid && now < asked.until) return { pct: 0, paused: false, phase: "prep", update: false };
    if (steam ? st === 11 || (!queued && !NOT_READY.has(st)) : !queued) {
      // Jeu d'Unifideck terminé : sa liste est relue tout de suite, sans repasser par « Installer ».
      if (!steam && old && it?.completed && now - old.at < 20000 && !installedOverride(appid)) {
        if (!old.asked) { old.asked = true; refreshStores(); }
        return { pct: 99, paused: false, phase: "end", update: false };
      }
      topPct.delete(appid);
      return null;
    }
    const ov = ds?.LocalDownloadOverview ?? {};
    const mine = ov.update_appid === appid;
    // Jeu Steam en train d'arriver : sa ligne de la liste n'est plus tenue à jour (0 octet sur 0 jusqu'à la fin), l'avancement
    // est dans le résumé. Pendant les shaders et le Workshop, le résumé parle d'eux : on garde la ligne.
    const live = steam && mine && !ov.update_is_shader && !ov.update_is_workshop ? ov : null;
    const game = it?.update_type_info?.[0], line = game?.progress?.[2], part = live?.progress?.[2];
    const load = Number(part?.bytes_total) > 0 ? part : line;
    const total = Number(load?.bytes_total) || old?.total || 0;
    const known = Number(load?.bytes_total) > 0;
    const raw = it?.completed || (known && game?.completed) ? 100
      : known ? (100 * (Number(load.bytes_in_progress) || 0)) / total
      : !steam ? Number(game?.overall_percent_complete) || 0
      : live ? Number(live.overall_percent_complete) || 0
      : game?.has_update ? 0 // le jeu lui-même n'a pas commencé : shaders d'abord
      : Number((mine ? ov.overall_percent_complete : it?.overall_percent_complete) ?? me?.status_percentage) || 0;
    let pct = Math.max(0, Math.min(99, Math.floor(raw)));
    if (old && now - old.at < 60000) pct = Math.max(pct, old.pct);
    // Unifideck dit le jeu « installé » dès le téléchargement fini : une installation ne devient pas une mise à jour en route.
    const update = !steam && old ? !!old.update : Number(it?.buildid) > 0 || (steam ? !it && !!o?.installed : !!installedOverride(appid));
    topPct.set(appid, { pct, at: now, update, total });
    // Mise en place finale. Unifideck prépare le jeu pendant une minute ou deux une fois tout reçu, sans pause possible.
    const end = !!it?.completed || (!queued && st === 3) || (!steam && queued && known && raw >= 100);
    // Hors de la file et pas fini : mis de côté par Steam, « Reprendre » le relance.
    const paused = !end && (queued ? !!(it.paused || (steam && ov.paused)) : true);
    const wait = !end && !paused && it.queue_index > 0 && (steam ? !!ov.update_appid && !mine : pct < 1);
    const phase = end ? "end" : paused ? "pause" : wait ? "wait" : pct < 1 ? "prep" : "run";
    // Temps restant : Steam ne le donne que pour le jeu qu'il télécharge en ce moment.
    const sec = phase === "run" && mine ? Number(ov.overall_estimated_time_remaining_sec) || 0 : 0;
    return { pct, paused, phase, update, total, left: sec > 0 ? Math.ceil(sec / 60) : 0, full: raw >= 100 };
  }, null);
}
// Texte du bouton principal pendant un téléchargement.
export const downloadText = (d: Dl) =>
  d.phase === "pause" ? t("Pause · {p} %", { p: d.pct }) : d.phase === "wait" ? t("En attente · {p} %", { p: d.pct })
  : d.phase === "prep" ? t("Préparation…") : d.update ? t("Mise à jour · {p} %", { p: d.pct }) : t("Installation · {p} %", { p: d.pct });
// Les deux lignes du bouton (maquette BI2). La quantité reçue suit le pourcentage : elle ne recule pas non plus.
export function downloadLines(d: Dl): [string, string] {
  const total = d.total ?? 0;
  const size = (b: number) => (total <= 0 ? "" : sizeText(b >= 1e11 ? Math.round(b / 1e9) * 1e9 : b)); // dès 100 Go : sans décimale, la ligne tient
  const all = size(total), got = size((total * d.pct) / 100);
  const unit = all.split(/\s/).pop() ?? "";
  const amount = all ? t("{a} sur {b}", { a: got.endsWith(unit) ? got.slice(0, -unit.length).trim() : got, b: all }) : "";
  const p = pctSign(d.pct), join = (...x: string[]) => x.filter(Boolean).join(" · ");
  if (d.phase === "prep") return [t("Préparation…"), t("avant le jeu")];
  if (d.phase === "pause") return [t("En pause"), join(p, amount)];
  if (d.phase === "wait") return [t("En attente"), join(p, amount)];
  if (d.phase === "end") return [p, t("Mise en place…")];
  if (d.full) return [p, t("Mise en place…")];
  return [d.update ? t("Mise à jour · {p} %", { p: d.pct }) : p, join(amount, d.left ? minutesText(d.left) : "")];
}
// Réglage de test : un avancement affiché sans rien télécharger (window.__kumoDlTest(appid, 48, "run") ; sans argument, retiré).
w.__kumoDlTest = (appid?: number, pct = 48, phase: Dl["phase"] = "run", update = false, total = 7.79e9, left = 1) => {
  fakeDl = appid ? { appid, dl: { pct, phase, paused: phase === "pause", update, total, left } } : null;
};

// Pause générale oubliée, sans rien dans la file : levée quand on installe, sinon le jeu restait « En pause » d'entrée.
// S'il y a d'autres téléchargements en pause, c'est voulu : rien n'est relancé à leur place.
export const pausedForNothing = () => safe(() => {
  const ds = w.downloadsStore;
  return !!ds.LocalDownloadOverview?.paused && !((ds.m_DownloadItems?.get?.("0") ?? ds.QueuedTransfers ?? []) as any[]).some((x) => !x.completed);
}, false);
const liftPause = () => safe(() => w.SteamClient.Downloads.EnableAllDownloads(true, "0"), undefined);
// Jeu d'une autre boutique : demandé à Unifideck. « false » : la page de Steam prend le relais tout de suite.
export function installByUnifideck(g: Game, menu: (title: string, list: Choice[], pick: (id: string) => void) => void, done: (o: Outcome) => void): boolean {
  if (g.raw?.app_type !== SHORTCUT_TYPE) return false;
  const lift = pausedForNothing();
  return installOther(g.appid, menu, (gb) => t("{s} libres", { s: sizeText((gb >= 100 ? Math.round(gb) : gb) * 1e9) }), (o) => {
    if (o === "ok") { asked = { appid: g.appid, until: Date.now() + 15000 }; if (lift) liftPause(); }
    done(o);
  });
}
// Installer sans quitter la fiche. Un seul disque et assez de place : il n'y a rien à choisir, la fenêtre de Steam est
// validée dès qu'elle est prête, sans être montrée. Sinon (plusieurs disques, place, licence, clé…) elle s'affiche.
// Rend « false » si ce jeu ne s'installe pas ainsi (gratuit à ajouter, autre boutique) : la page de Steam prend le relais.
// Jeu « non pris en charge » par le Steam Deck : la fenêtre reste, elle porte l'avertissement de Steam.
let instEnd: (() => void) | null = null, instId = 0;
export const installIsPlain = (e: any, disks: number): boolean =>
  disks === 1 && Number(e?.nDiskSpaceRequired) < Number(e?.nDiskSpaceAvailable) && e?.iUnmountedFolder === -1 && !e?.strPeerContentServer;
export function installGame(appid: number): boolean {
  const inst = w.SteamClient?.Installs;
  const o = safe(() => w.appStore.GetAppOverviewByAppID(appid), null as any);
  // Jeu Epic, GOG… : Steam le dit aussi « à installer », mais sa commande ne fait rien pour lui.
  if (o?.app_type === SHORTCUT_TYPE || o?.local_per_client_data?.display_status !== 9 || !inst?.OpenInstallWizard) return false;
  if (instEnd && instId === appid) return true; // déjà demandé
  instEnd?.();
  instId = appid;
  const lift = pausedForNothing();
  const doc: Document | undefined = safe(() => w.SteamUIStore.WindowStore.GamepadUIMainWindowInstance.BrowserWindow.document, undefined);
  let sub: any = null, veil: HTMLElement | null = null, asked = false;
  const timers = new Set<number>();
  const later = (f: () => void, ms: number) => { const id = window.setTimeout(() => { timers.delete(id); f(); }, ms); timers.add(id); };
  const show = () => { veil?.remove(); veil = null; };
  const end = () => { show(); timers.forEach((id) => window.clearTimeout(id)); safe(() => sub?.unregister?.(), undefined); if (instEnd === end) instEnd = null; };
  instEnd = end;
  const open = () => safe(() => !!Array.from(doc?.querySelectorAll(".ModalOverlayContent.active") ?? []).some((m) => m.textContent?.trim()), false);
  const go = (n: number) => {
    if (asked) return;
    // La fenêtre doit être là avant la réponse : sinon Steam l'affiche après coup, et elle reste.
    if (open()) { asked = true; safe(() => inst.ContinueInstall(), undefined); if (lift) liftPause(); later(end, 3000); }
    else if (n > 0) later(() => go(n - 1), 50);
    else end();
  };
  later(end, 6000);
  (async () => {
    let disks = 0;
    try { disks = (((await w.SteamClient.InstallFolder.GetInstallFolders()) ?? []) as any[]).filter((f) => f?.bIsMounted !== false).length; } catch { /* inconnu : la fenêtre s'affiche */ }
    if (instEnd !== end) return;
    const plain = disks === 1 && o.steam_deck_compat_category !== 1;
    sub = safe(() => inst.RegisterForShowInstallWizard((e: any) => {
      if (!(e?.rgApps ?? []).some((x: any) => x?.nAppID === appid)) return;
      const s = e.eInstallState;
      if (s === 7 && !asked) { if (plain && installIsPlain(e, disks)) go(40); else end(); }
      else if (s === 4 || s === 8 || s === 15) end(); // clé, licence, échec : à voir
      else if (s === 14 || s === 16) later(end, 500);
    }), null);
    if (sub && plain && doc && !open()) {
      veil = doc.createElement("style");
      veil.textContent = ".FullModalOverlay:has(.InstallRequestDialog){opacity:0!important}";
      doc.head.appendChild(veil);
    }
    safe(() => inst.OpenInstallWizard([appid], "0"), undefined);
  })();
  return true;
}
// Annuler : efface ce qui est déjà téléchargé (Steam n'a pas d'autre moyen). À appeler après confirmation ; sans effet
// si le jeu a fini de s'installer pendant la question. Jeu Epic, GOG… : Unifideck s'en charge et pose sa question.
export function cancelInstall(g: Game) {
  const d = downloadOf(g.appid);
  if (!d || d.update || fakeDl) return;
  safe(() => {
    if (g.raw?.app_type === SHORTCUT_TYPE) w.SteamClient.Downloads.RemoveFromDownloadList(g.appid, "0");
    else if (w.appStore.GetAppOverviewByAppID(g.appid)?.local_per_client_data?.display_status !== 11) w.SteamClient.Installs.OpenUninstallWizard([g.appid], "0", true);
  }, undefined);
}
export const stopInstallWatch = () => { instEnd?.(); fakeDl = null; asked = null; };
export const openDownloads = () => safe(() => w.SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance?.Navigate?.("/library/downloads"), undefined);

export function playGame(g: Game) {
  if (isClosing(g)) return; // la partie précédente finit de se fermer
  if (launch && !launch.failed && launch.game.appid === g.appid) return; // déjà en cours de lancement
  // Jeu déjà ouvert : on y retourne, pas d'écran de lancement (sauf jeu fantôme, retiré d'abord).
  clearGhost(g.appid);
  if (isRunning(g)) { stopMusic(300); resumeGame(g.appid); return; }
  // En cours de téléchargement : la page Téléchargements de Steam, pas l'écran de lancement.
  if (downloadOf(g.appid)) { openDownloads(); return; }
  watchLaunch();
  launchAction = null; launchReady = false;
  if (failTimer) { window.clearTimeout(failTimer); failTimer = undefined; }
  fail = null;
  track = { game: g, up: 0 };
  // La musique de la fiche baisse et continue jusqu'à ce que le jeu s'affiche.
  const music = duckMusic();
  launch = { game: g, step: t("Préparation…"), failed: false, waiting: true, started: Date.now(), done: [], music };
  note(`lancement ${g.appid} ${g.gameid} ${g.name}`);
  emitLaunch();
  watchRunning(g);
  if (launchTimer) clearTimeout(launchTimer);
  // Filet de sécurité : jeu toujours invisible après 5 min, on rend la main.
  launchTimer = window.setTimeout(() => { if (launch?.game === g) endLaunch("5 minutes"); }, 300000);
  safe(() => w.SteamClient.Apps.RunGame(g.gameid, "", -1, 100), undefined);
  // Un autre jeu est resté ouvert : celui-ci passe devant, comme avec le bouton de Steam (sans effet s'il est seul).
  safe(() => w.SteamUIStore.SetRunningApp(g.appid), undefined);
}
// Réglage de test : affiche l'écran de lancement d'un jeu sans le démarrer (window.__kumoLaunchTest(appid), sans
// argument pour le retirer). Comme window.__kumoPlaying, il ne sert qu'à vérifier l'écran.
w.__kumoLaunchTest = (appid?: number, music = false) => {
  const g = appid ? gameById(appid) : null;
  launch = g ? { game: g, step: STEPS.Completed, failed: false, waiting: true, started: Date.now() - 42000,
    done: [t("Préparation…"), t("Démarrage du jeu…")], music } : null;
  emitLaunch();
};
export const isRunning = (g: Game): boolean => runningNow(g);
// Fermeture en cours (état 36 de Steam) : ni « Jouer » ni « Quitter » n'ont de sens.
export const isClosing = (g: Game): boolean =>
  safe(() => w.appStore.GetAppOverviewByAppID(g.appid).local_per_client_data.display_status === 36, false);
// Jeu fantôme : hors du mode Jeu, Big Picture garde parfois la fenêtre d'un raccourci (Dolphin en flatpak…)
// dans sa liste après la fin du jeu. Il le croit alors encore ouvert : son écran de fermeture (logo qui
// tourne, « forcer la fermeture ») reste affiché, et le lancement suivant ne fait que montrer cet écran.
// Steam, lui, sait que le jeu est fini (état ni « en cours » ni « en lancement ») : on retire cette fenêtre.
const LIVE_STATUS = new Set([1, 4]); // états que Steam compte comme « en cours » (ScopeRunningApps)
// « none » : Big Picture ne le croit pas ouvert ; « live » : Steam le dit encore en cours ; « cleared » : retiré.
export function clearGhost(appid: number): "none" | "live" | "cleared" {
  return safe(() => {
    const ui = w.SteamUIStore;
    if (!(ui.RunningApps as any[]).some((a) => (Number(a.appid) >>> 0) === (appid >>> 0))) return "none";
    const st = w.appStore.GetAppOverviewByAppID(appid)?.local_per_client_data?.display_status;
    if (st == null || LIVE_STATUS.has(st)) return "live";
    ui.WindowStore.RemoveRunningAppWindowIDs(appid);
    ui.ScopeRunningApps();
    note(`fantôme retiré ${appid}`);
    return "cleared";
  }, "none" as const);
}
// À la fin d'un jeu : Steam met quelques secondes à le noter fini ; on regarde chaque seconde, 20 s au plus.
const ghostTimers = new Set<number>();
export function watchGhost(appid: number) {
  let n = 0;
  let id: number;
  const tick = () => {
    ghostTimers.delete(id);
    if (clearGhost(appid) === "live" && ++n < 20) { id = window.setTimeout(tick, 1000); ghostTimers.add(id); }
  };
  id = window.setTimeout(tick, 1000);
  ghostTimers.add(id);
}
export function stopLaunchWatch() {
  stopInstallWatch();
  safe(() => launchSub?.unregister?.(), undefined); launchSub = null;
  safe(() => focusSub?.unregister?.(), undefined); focusSub = null;
  safe(() => endSub?.unregister?.(), undefined); endSub = null;
  safe(() => errSub?.unregister?.(), undefined); errSub = null;
  if (failTimer) { window.clearTimeout(failTimer); failTimer = undefined; }
  track = null; fail = null;
  // Remis comme avant, sauf si un autre plugin s'est branché par-dessus.
  for (const h of quitHooks) if (w.SteamClient?.Apps?.[h.name] === h.now) w.SteamClient.Apps[h.name] = h.was;
  quitHooks = [];
  safe(() => lifeSub?.unregister?.(), undefined); lifeSub = null;
  if (runWatch) { clearInterval(runWatch); runWatch = undefined; }
  if (launchTimer) { clearTimeout(launchTimer); launchTimer = undefined; }
  ghostTimers.forEach((id) => window.clearTimeout(id));
  ghostTimers.clear();
  launch = null;
}

export function lastPlayedText(g: Game): string {
  if (!g.lastPlayed) return t("Jamais lancé");
  const s = Date.now() / 1000 - g.lastPlayed;
  if (s < 60) return t("À l'instant");
  if (s < 3600) return t("Il y a {n} min", { n: Math.round(s / 60) });
  if (s < 86400) return t("Il y a {n} h", { n: Math.round(s / 3600) });
  const d = Math.round(s / 86400);
  return d === 1 ? t("Hier") : t("Il y a {n} jours", { n: d });
}
// Jour de la dernière partie : « vendredi 7 novembre » cette année, « 7 novembre 2025 » avant.
export function lastPlayedDay(g: Pick<Game, "lastPlayed">, now = new Date()): string {
  if (!g.lastPlayed) return "";
  const d = new Date(g.lastPlayed * 1000);
  return d.toLocaleDateString(locale, d.getFullYear() === now.getFullYear()
    ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" });
}
export const playtimeText = (g: Game): string =>
  t("{d} au total", { d: minutesText(g.minutes) });

// ---------- Bibliothèque ----------
export type Shelf = "all" | "installed" | "nonsteam" | "favorite" | "consoles";
export const SHORTCUT_TYPE = 1073741824; // raccourcis hors Steam
export function shelfGames(shelf: Shelf, sort: Sort): Game[] {
  return safe(() => {
    const cs = w.collectionStore;
    const src: any[] =
      shelf === "installed" ? cs.GetCollection("local-install")?.allApps ?? cs.localGamesCollection?.allApps :
      shelf === "favorite" ? cs.GetCollection("favorite")?.allApps :
      (cs.myGamesCollection ?? cs.allGamesCollection)?.allApps;
    let games = (src ?? []).map(toGame);
    // Steam ne range ici que ses propres jeux : on ajoute les jeux hors Steam installés (Epic, GOG…), sauf l'émulation, qui a
    // sa rubrique. Tant que les listes de Kumo ne sont pas lues, tous les raccourcis passeraient pour installés : on attend.
    if (shelf === "installed") {
      games = games.filter((g: Game) => g.installed && g.raw.app_type !== SHORTCUT_TYPE);
      if (shortcutsReady()) games.push(...((cs.myGamesCollection ?? cs.allGamesCollection)?.allApps ?? [])
        .filter((o: any) => o.app_type === SHORTCUT_TYPE && !installedUnknown(o.appid) && !EMU_STORES.has(storeOf(o) as any)).map(toGame).filter((g: Game) => g.installed));
    }
    if (shelf === "nonsteam") games = games.filter((g: Game) => g.raw.app_type === SHORTCUT_TYPE);
    if (shelf === "consoles") games = games.filter((g: Game) => g.raw.app_type === SHORTCUT_TYPE && EMU_STORES.has(storeOf(g.raw) as any));
    games.sort(bySort(sort));
    return games;
  }, []);
}

// Cartes des rubriques (bibliothèque en TV) : le nombre de jeux et des jaquettes, les derniers jeux joués d'abord.
// Un même jeu est souvent dans plusieurs rubriques : il ne sert qu'à une carte, la plus petite rubrique choisit en premier.
export interface ShelfInfo { count: number; covers: string[] }
export function shelfInfos(): Record<Shelf, ShelfInfo> {
  const all = shelfGames("all", "recent");
  const lists: [Shelf, Game[]][] = [
    ["favorite", shelfGames("favorite", "recent")],
    ["consoles", all.filter((g) => g.raw.app_type === SHORTCUT_TYPE && EMU_STORES.has(storeOf(g.raw) as any))],
    ["installed", shelfGames("installed", "recent")],
    ["nonsteam", all.filter((g) => g.raw.app_type === SHORTCUT_TYPE)],
    ["all", all],
  ];
  const taken = new Set<number>();
  const out = {} as Record<Shelf, ShelfInfo>;
  for (const [k, games] of lists) {
    const covers: string[] = [];
    // Quelques jaquettes d'avance, au cas où une image ne se charge pas ; seules les trois premières sont réservées.
    for (const g of games) {
      if (covers.length >= 6) break;
      const u = taken.has(g.appid) ? null : verticalImage(g);
      if (!u) continue;
      if (covers.length < 3) taken.add(g.appid);
      covers.push(u);
    }
    out[k] = { count: games.length, covers };
  }
  return out;
}

// ---------- Fiche d'un jeu ----------
export const gameById = (appid: number): Game | null =>
  safe(() => { const o = w.appStore.GetAppOverviewByAppID(appid); return o ? toGame(o) : null; }, null);
export const requestDetails = (appid: number) => safe(() => w.appDetailsStore.RequestAppDetails(appid), undefined);
export const details = (appid: number): any => safe(() => w.appDetailsStore.GetAppDetails(appid), null);
export const logoImage = (g: Game): string | null =>
  safe(
    () => w.appStore.GetCustomLogoImageURLs(g.raw)?.[0] ??
      (g.raw.app_type === SHORTCUT_TYPE ? null : `https://shared.steamstatic.com/store_item_assets/steam/apps/${g.appid}/logo.png`),
    null
  );
export const sizeText = (b: number): string =>
  b >= 1e9 ? t("{n} Go", { n: dec(b / 1e9) }) : t("{n} Mo", { n: Math.max(1, Math.round(b / 1e6)) });
export function deckCompatText(g: Game): string {
  if (g.raw.app_type === SHORTCUT_TYPE) return t("Raccourci hors Steam");
  switch ((g.raw.steam_hw_compat_category_packed ?? 0) & 3) {
    case 3: return t("Vérifié");
    case 2: return t("Jouable");
    case 1: return t("Non pris en charge");
    default: return t("Inconnue");
  }
}
