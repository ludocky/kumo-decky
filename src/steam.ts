// Accès aux fonctions internes du client Steam.
// Tout est protégé : si une fonction n'existe pas (autre version de Steam, mode bureau…),
// la tuile concernée bascule sur le panneau de Steam au lieu de planter.
import { findModuleExport, Menu, MenuItem, QuickAccessTab, showContextMenu } from "@decky/ui";
import { createElement } from "react";
import { locale, t } from "./i18n";

/* eslint-disable @typescript-eslint/no-explicit-any */
const w = window as any;
const SC = () => w.SteamClient;

export const mainWindow = () => w.SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance;
export const menuStore = () => mainWindow()?.MenuStore;
// Recherche de Steam (celle du bandeau), clavier compris : son champ prend la main, puis reçoit le clic qui l'ouvre.
export function openSearch() {
  const doc: Document | undefined = mainWindow()?.BrowserWindow?.document;
  const field = doc?.querySelector<HTMLInputElement>("[data-kumo-hdr=search] input");
  field?.focus();
  field?.click();
}

function safe<T>(fn: () => T, fallback: T): T {
  try {
    const v = fn();
    return v === undefined ? fallback : v;
  } catch {
    return fallback;
  }
}

// ---------- Réglages système (luminosité, mode nuit, mode avion) ----------
let systemSettingsStore: any = null;
const isSystemSettingsClass = (e: any) =>
  typeof e === "function" && typeof e.Get === "function" && Function.prototype.toString.call(e).includes("SetNightModeEnabled");

// Steam d'avant le 16/12/2026 : modules webpack. Steam d'après (Decky 4) : DFL.moduleScopes.
function findInModuleScopes(test: (v: any) => boolean): any {
  const scopes: Map<unknown, Record<string, unknown>> | undefined = w.DFL?.moduleScopes;
  if (!scopes) return null;
  for (const [, scope] of scopes) {
    for (const key in scope) {
      let v: any;
      try { v = scope[key]; } catch { continue; }
      try { if (test(v)) return v; } catch { /* valeur exotique */ }
    }
  }
  return null;
}

// Recherche ratée (Steam a changé ses noms internes) : pas de nouveau balayage des modules avant 30 s
// (elle recommençait à chaque appel, environ 6 fois par seconde avec le panneau ouvert).
let systemSettingsRetryAt = 0;
function systemSettings(): any {
  if (systemSettingsStore) return systemSettingsStore;
  if (Date.now() < systemSettingsRetryAt) return null;
  systemSettingsRetryAt = Date.now() + 30000;
  const cls =
    safe(() => findModuleExport(isSystemSettingsClass), null as any) ??
    safe(() => findInModuleScopes(isSystemSettingsClass), null as any);
  systemSettingsStore = safe(() => cls?.Get(), null);
  return systemSettingsStore;
}

export const brightness = {
  // Écran intégré : oui ; TV ou écran externe : souvent non (Steam ne peut pas régler son rétroéclairage).
  available: (): boolean => safe(() => systemSettings()?.msgSettings?.is_display_brightness_available !== false, true),
  get: (): number | null => safe(() => systemSettings()?.DisplayBrightness?.Value ?? null, null),
  set: (v: number) => safe(() => SC().System.Display.SetBrightness(Math.min(1, Math.max(0, v))), undefined),
};

// Filtre doux de Kumo : teinte ambrée légère, équivalente à un écran vers 3 800–4 000 K (plage
// conseillée le soir : 3 200–3 800 K), sans virer au jaune ni à l'orange marqué.
// Valeurs de Steam par défaut : force 0,5, teinte 25°, saturation 0,95 (nettement plus orangé).
export const NIGHT_SOFT = { strength: 0.35, hue: 30, sat: 0.6 };
export const nightMode = {
  available: () => typeof systemSettings()?.SetNightModeEnabled === "function",
  // Le mode nuit de Steam ne s'applique que si l'écran gère les couleurs (écran du Deck oui, beaucoup de TV non).
  native: (): boolean => safe(() => systemSettings()?.msgSettings?.is_display_colormanagement_available !== false, true),
  get: (): boolean => safe(() => !!systemSettings()?.msgSettings?.display_nightmode_enabled, false),
  set: (on: boolean) => safe(() => {
    const st = systemSettings();
    if (on) {
      st?.SetNightModeTintStrength?.(NIGHT_SOFT.strength);
      st?.SetNightModeMaxHue?.(NIGHT_SOFT.hue);
      st?.SetNightModeMaxSat?.(NIGHT_SOFT.sat);
    }
    st?.SetNightModeEnabled(on);
  }, undefined),
};

export const airplaneMode = {
  get: (): boolean => safe(() => !!systemSettings()?.AirplaneModeEnabled?.Value, false),
  set: (on: boolean) => safe(() => SC().System.SetAirplaneMode(on), undefined),
};

// ---------- Son ----------
export interface OutputDevice { id: number; volume: number; name: string }
export async function getOutputDevice(): Promise<OutputDevice | null> {
  try {
    const d = await SC().System.Audio.GetDevices();
    const id = d.overrideOutputDeviceId >= 0 ? d.overrideOutputDeviceId : d.activeOutputDeviceId;
    const dev = d.vecDevices.find((x: any) => x.id === id);
    return dev ? { id, volume: dev.flOutputVolume, name: dev.sName } : null;
  } catch {
    return null;
  }
}
export const setOutputVolume = (id: number, v: number) =>
  safe(() => SC().System.Audio.SetDeviceVolume(id, 1 /* sortie */, Math.min(1.5, Math.max(0, v))), undefined);

// ---------- Réseau ----------
export const wifi = {
  get: (): boolean => safe(() => !!w.SystemNetworkStore?.isWifiEnabled, false),
  set: (on: boolean) => safe(() => w.SystemNetworkStore?.SetWifiEnabled(on), undefined),
  name: (): string | null =>
    safe(() => {
      const ap = w.SystemNetworkStore?.wirelessNetworkDevice?.wireless?.vecAPs?.find((a: any) => a.bConnected ?? a.eConnectionState === 3);
      return ap?.sSSID ?? ap?.strSSID ?? null;
    }, null),
};

// ---------- Ne pas déranger ----------
export const doNotDisturb = {
  get: (): boolean => safe(() => !!w.g_FriendsUIApp?.FriendStore?.GetUserDoNotDisturb(), false),
  set: (on: boolean) => safe(() => w.g_FriendsUIApp?.FriendStore?.SetUserDoNotDisturb(on), undefined),
};

// ---------- Batterie ----------
// plugged : secteur branché ; charging : la batterie charge vraiment ; full : Steam la dit pleine
// (eBatteryState 1 = sur batterie, 2 = en charge, 3 = pleine, y compris à la limite de charge choisie).
export interface Battery { level: number; charging: boolean; plugged: boolean; full: boolean; secondsLeft: number; present: boolean }
export const battery = (): Battery =>
  safe(
    () => {
      const b = w.SystemPowerStore.batteryState;
      const plugged = b.eACState === 2;
      const st = Number(b.eBatteryState) || 0;
      return { level: b.flLevel, plugged, charging: plugged && (st === 2 || st === 0), full: plugged && st === 3,
        secondsLeft: b.nSecondsRemaining, present: b.bHasBattery };
    },
    { level: 0, charging: false, plugged: false, full: false, secondsLeft: 0, present: false }
  );

// ---------- Profil ----------
export interface Me { name: string; avatar: string | null; steamid: string | null }
export const me = (): Me =>
  safe(
    () => {
      const p = w.g_FriendsUIApp.FriendStore.self.persona;
      return { name: p.m_strPlayerName, avatar: p.avatar_url_medium ?? null, steamid: w.App?.m_CurrentUser?.strSteamID ?? null };
    },
    { name: t("Joueur"), avatar: null, steamid: null }
  );

// ---------- Jeu en cours ----------
// Fenêtres « overlay » de Steam (une par jeu lancé) : en jeu, le bouton Steam y ouvre aussi la colonne du jeu
// (Reprendre, Manette, Notes…) et une page, qui se superposent au panneau Kumo.
export const overlayDocs = (excludeDoc?: Document | null): Document[] =>
  safe(() => {
    const mainDoc = mainWindow()?.BrowserWindow?.document;
    const seen = new Set<Document>();
    for (const x of (w.SteamUIStore?.WindowStore?.SteamUIWindows ?? []) as any[]) {
      const isOverlay =
        x?.WindowType === 1 ||
        x?.IsOverlayWindow?.() ||
        x?.IsVRGamepadUIOverlayWindow?.() ||
        /overlay/i.test(String(x?.m_strName ?? x?.BrowserWindow?.name ?? ""));
      const d = x?.BrowserWindow?.document as Document | undefined;
      if (isOverlay && d && d !== mainDoc && d !== excludeDoc) seen.add(d);
    }
    return Array.from(seen);
  }, [] as Document[]);
const OVERLAY_STYLE = "kumo-overlay-hide";
const hiddenOverlayDocs = new Set<Document>();
// Panneau Kumo ouvert en jeu : le contenu de l'overlay est caché, puis rendu à la fermeture du panneau.
export function hideOverlay(on: boolean, excludeDoc?: Document | null) {
  const docs = on ? overlayDocs(excludeDoc) : Array.from(new Set([...overlayDocs(excludeDoc), ...hiddenOverlayDocs]));
  for (const d of docs) {
    try {
      if (on) {
        if (!d.getElementById(OVERLAY_STYLE)) {
          const st = d.createElement("style");
          st.id = OVERLAY_STYLE;
          st.textContent = "html[data-kumo-panel] body *{visibility:hidden!important}";
          d.head.appendChild(st);
        }
        d.documentElement.setAttribute("data-kumo-panel", "");
        hiddenOverlayDocs.add(d);
      } else {
        d.documentElement.removeAttribute("data-kumo-panel");
        hiddenOverlayDocs.delete(d);
      }
    } catch { hiddenOverlayDocs.delete(d); }
  }
}

// playedMs : temps depuis le lancement, sans la veille du Deck (performance.now() s'arrête en veille).
export interface RunningGame { appid: number; name: string; playedMs: number }
const firstSeen = new Map<number, number>();
export function runningGame(): RunningGame | null {
  const app = safe(() => mainWindow()?.MainRunningApp ?? w.SteamUIStore?.MainRunningApp, null as any);
  if (!app?.appid) { firstSeen.clear(); return null; }
  const appid = Number(app.appid);
  const active = new Set<number>(safe(() => (w.SteamUIStore?.RunningApps ?? []).map((a: any) => Number(a.appid)), [appid]));
  active.add(appid);
  for (const id of firstSeen.keys()) if (!active.has(id)) firstSeen.delete(id);
  if (!firstSeen.has(appid)) firstSeen.set(appid, performance.now());
  return { appid, name: app.display_name ?? appName(appid), playedMs: performance.now() - firstSeen.get(appid)! };
}
// Steam attend l'identifiant de jeu complet (64 bits) : pour un raccourci hors Steam, ce n'est pas l'appid.
const longId = (appid: number): string => {
  const run = (w.SteamUIStore?.RunningApps ?? []).find((a: any) => Number(a.appid) >>> 0 === appid >>> 0);
  return String(run?.m_gameid ?? w.appStore?.GetAppOverviewByAppID(appid)?.m_gameid ?? appid);
};
// Comme Steam : un jeu encore en train de se lancer (état 1) s'annule, un jeu ouvert se ferme.
export const quitGame = (appid: number) => safe(() => {
  const starting = w.appStore?.GetAppOverviewByAppID(appid)?.local_per_client_data?.display_status === 1;
  if (starting && SC().Apps.CancelLaunch) SC().Apps.CancelLaunch(longId(appid));
  else SC().Apps.TerminateApp(longId(appid), false);
}, undefined);
// Mode Jeu : Steam l'écrit dans l'adresse de sa fenêtre (absent en Big Picture depuis le bureau).
const inGamescope = () => safe(() => /[?&]IN_GAMESCOPE=(true|1)\b/.test(mainWindow().BrowserWindow.location.href), false);
// Retour à un jeu ouvert, avec les gestes du bouton « Reprendre » de Steam.
export const resumeGame = (appid: number) => {
  if (inGamescope()) safe(() => mainWindow().NavigateToRunningApp(), undefined);
  safe(() => w.SteamUIStore.SetRunningApp(appid), undefined);
  safe(() => w.SteamUIStore.WindowStore.GetOverlayInstances(appid).forEach((o: any) => o.NavigateToRunningApp()), undefined);
  safe(() => SC().Apps.RaiseWindowForGame(longId(appid)), undefined);
};
export const appName = (appid: number): string =>
  safe(() => w.appStore?.GetAppOverviewByAppID(appid)?.display_name, null as any) ?? `Jeu ${appid}`;
export const appIcon = (appid: number): string | null =>
  safe(() => {
    const o = w.appStore?.GetAppOverviewByAppID(appid);
    if (!o) return null;
    if (o.icon_hash) return `/assets/${appid}/${o.icon_hash}.jpg`;
    // Jeu hors Steam : icône du raccourci (gardée par Steam), sinon sa jaquette personnalisée.
    if (o.icon_data) return `data:image/${o.icon_data_format || "png"};base64,${o.icon_data}`;
    const url = safe(() => w.appStore.GetIconURLForApp?.(o), null as any);
    if (typeof url === "string" && url) return url;
    return safe(() => w.appStore.GetCustomVerticalCapsuleURLs?.(o)?.[0], null as any) || null;
  }, null);

// ---------- Téléchargements ----------
export interface Download { appid: number; name: string; paused: boolean; done: number; total: number; active: boolean }
export interface DownloadState { current: Download | null; queue: Download[]; speed: number; secondsLeft: number; paused: boolean }
const HERE = "0"; // ce Deck (et pas un autre ordinateur choisi dans la page Téléchargements de Steam)
export function downloads(): DownloadState {
  return safe<DownloadState>(
    () => {
      const ds = w.downloadsStore;
      const ov = ds.LocalDownloadOverview ?? {};
      // Octets reçus et attendus, tous contenus réunis (jeu, Workshop, shaders), comme la page de Steam.
      const sum = (it: any, k: string) => ((it.update_type_info ?? []) as any[]).reduce((n, x) => n + (Number(x?.progress?.[2]?.[k]) || 0), 0);
      const toItem = (it: any): Download => ({
        appid: it.appid,
        name: appName(it.appid),
        paused: !!it.paused,
        active: !!it.active,
        done: sum(it, "bytes_in_progress"),
        total: sum(it, "bytes_total"),
      });
      const queued: Download[] = ((ds.m_DownloadItems?.get?.(HERE) ?? ds.QueuedTransfers ?? []) as any[])
        .filter((x) => x.queue_index !== -1 && !x.deferred_time).sort((x, y) => x.queue_index - y.queue_index).map(toItem);
      const current = queued.find((q) => q.appid === ov.update_appid) ?? queued[0] ?? null;
      return {
        current,
        queue: queued.filter((q) => q !== current),
        speed: Number(ov.update_network_bytes_per_second ?? 0),
        secondsLeft: Math.max(0, Number(ov.overall_estimated_time_remaining_sec ?? 0)),
        paused: !!ov.paused || !!current?.paused,
      };
    },
    { current: null, queue: [], speed: 0, secondsLeft: 0, paused: false }
  );
}
// Pause : comme le bouton de Steam, qui arrête les téléchargements (PauseAppUpdate sort le jeu de la file).
// Jeu Epic, GOG… : Unifideck gère sa propre ligne.
export const pauseDownload = (appid: number) => safe(() => {
  if (w.appStore.GetAppOverviewByAppID(appid)?.app_type === 1073741824) SC().Downloads.PauseAppUpdate(appid, HERE);
  else SC().Downloads.EnableAllDownloads(false, HERE);
}, undefined);
export const resumeDownload = (appid: number) => safe(() => {
  SC().Downloads.ResumeAppUpdate(appid, HERE);
  // Pause générale de Steam : levée aussi (sans effet s'il n'y en a pas).
  if (w.appStore.GetAppOverviewByAppID(appid)?.app_type !== 1073741824) SC().Downloads.EnableAllDownloads(true, HERE);
}, undefined);
export const moveDownloadFirst = (appid: number) => safe(() => SC().Downloads.SetQueueIndex(appid, 0, HERE), undefined);

// ---------- Amis ----------
export interface Friend { accountid: number; name: string; state: number; game: string | null; avatar: string | null }
export function friends(): Friend[] {
  return safe(() => {
    const all: any[] = w.g_FriendsUIApp?.FriendStore?.allFriends ?? w.friendStore?.allFriends ?? [];
    return all
      .map((f) => {
        const p = f.persona ?? f.m_persona;
        const appid = p?.m_unGamePlayedAppID;
        return {
          accountid: f.accountid ?? f.m_unAccountID,
          name: f.display_name ?? f.m_strNickname ?? p?.m_strPlayerName ?? "?",
          state: p?.m_ePersonaState ?? 0,
          game: appid ? (p?.m_strGameExtraInfo || friendGameName(appid)) : null,
          avatar: p?.avatar_url_medium ?? null,
        } as Friend;
      })
      .filter((f) => f.state !== 0)
      .sort((a, b) => Number(!!b.game) - Number(!!a.game) || a.name.localeCompare(b.name, locale));
  }, []);
}
// Nom d'un jeu qu'on ne possède pas forcément (celui d'un ami) : magasin d'infos de Steam,
// avec une demande de chargement si le nom n'est pas encore connu.
function friendGameName(appid: number): string {
  const info = safe(() => w.appInfoStore?.GetAppInfo(appid), null as any);
  if (info?.name) return info.name;
  safe(() => w.appInfoStore?.EnsureAppInfoForAppIDs?.([appid]), undefined);
  const mine = safe(() => w.appStore?.GetAppOverviewByAppID(appid)?.display_name, null as any);
  return mine ?? t("un jeu");
}
export const friendsCount = (): number =>
  safe(() => (w.g_FriendsUIApp?.FriendStore?.allFriends ?? w.friendStore?.allFriends ?? []).length, 0);
// Discussion dans le volet de droite, en grand, comme Steam le fait lui-même. Sans volet, Steam ouvre sa fenêtre à part.
export const openChat = (accountid: number) =>
  safe(() => {
    const info = mainWindow()?.params?.browserInfo;
    const ui = w.g_FriendsUIApp.UIStore;
    if (!info || !menuStore()?.OpenQuickAccessMenu || !ui.SetQAMFriendsChatExpanded) {
      ui.ShowFriendChatDialog(info ?? mainWindow(), accountid);
      return;
    }
    menuStore().OpenQuickAccessMenu(QuickAccessTab.Friends);
    ui.SetQAMFriendsChatExpanded(true);
    w.parent.postMessage({ message: "FriendChatOpen", pid: info.m_unPID, accountID: accountid }, w.location.origin);
  }, undefined);

// ---------- Menus de Steam ----------
export const closeMenus = () => safe(() => menuStore()?.CloseSideMenus(), undefined);
export const openQuickAccess = (tab: QuickAccessTab) =>
  safe(() => {
    menuStore()?.CloseSideMenus();
    menuStore()?.OpenQuickAccessMenu(tab);
  }, undefined);
export const openPowerMenu = () => safe(() => w.SteamUIStore.OpenPowerMenu(), undefined);
// Steam ne pilote le Bluetooth qu'en mode Jeu (en Big Picture depuis le bureau, c'est le bureau qui s'en charge).
export const bluetoothAvailable = (): boolean => safe(() => !!w.SteamClient?.System?.Bluetooth, false);
// Site externe (RetroAchievements…) dans le navigateur de Big Picture.
export const openExternal = (url: string) =>
  safe(() => {
    menuStore()?.CloseSideMenus();
    w.DFL?.Navigation?.NavigateToExternalWeb?.(url);
  }, undefined);
// Page du site Steam (actualités…), avec la session Steam, dans le navigateur de Big Picture.
export const openSteamWeb = (url: string) =>
  safe(() => {
    menuStore()?.CloseSideMenus();
    w.DFL?.Navigation?.NavigateToSteamWeb?.(url);
  }, undefined);
// Page d'un jeu sur la boutique Steam, dans le navigateur de Big Picture.
export const openStorePage = (appid: number) =>
  safe(() => {
    menuStore()?.CloseSideMenus();
    w.DFL?.Navigation?.NavigateToSteamWeb?.(`https://store.steampowered.com/app/${appid}/`);
  }, undefined);
const pathNow = (): string => safe(() => mainWindow()?.m_history?.location?.pathname, "") ?? "";
let came: { from: string; to: string } | null = null; // dernière page ouverte par Kumo, et celle d'où l'on venait
export const navigate = (route: string) =>
  safe(() => {
    menuStore()?.CloseSideMenus();
    came = { from: pathNow(), to: route };
    mainWindow()?.Navigate(route);
  }, undefined);
// Bouton « ‹ Retour » : revient vraiment en arrière quand la page d'avant est la bonne ; sinon la page est remplacée.
// Avant, il ajoutait une page de plus et B ramenait dans celle qu'on venait de quitter.
export const backTo = (route: string) =>
  safe(() => {
    menuStore()?.CloseSideMenus();
    const w = mainWindow(), c = came;
    came = null;
    if (c && c.from === route && c.to === pathNow()) w?.NavigateBack(); else w?.Navigate(route, true);
  }, undefined);

// Passage d'un onglet Kumo à un autre (Accueil, Bibliothèque, Collections), par le bandeau ou LB / RB : la page
// d'onglet est remplacée au lieu d'être ajoutée, sinon chaque aller-retour empilait une page et B devait
// toutes les repasser. Depuis une autre page (fiche d'un jeu…), on l'ajoute : B y ramène. Rien si on y est déjà.
export const navigateTab = (route: string, tabs: string[]) =>
  safe(() => {
    menuStore()?.CloseSideMenus();
    const w = mainWindow();
    const here: string = w?.m_history?.location?.pathname ?? "";
    if (here === route) return;
    w?.Navigate(route, tabs.includes(here));
  }, undefined);

// ---------- Menu « actions du jeu » de Steam (touche ≡ sur un jeu) ----------
// C'est le menu du centre où les plugins (SteamGridDB, ThemeDeck…) ajoutent « Modifier les illustrations »,
// la musique, etc. On réutilise le composant de Steam pour garder tous ces ajouts.
let gameMenuComponent: any = null;
const isGameMenu = (v: any) =>
  typeof v === "function" && /\{navigator:\w+,instance:\w+,\.\.\.\w+\}/.test(Function.prototype.toString.call(v));
function gameMenu(): any {
  if (gameMenuComponent) return gameMenuComponent;
  gameMenuComponent =
    safe(() => findModuleExport(isGameMenu), null as any) ?? safe(() => findInModuleScopes(isGameMenu), null as any);
  return gameMenuComponent;
}
export function openGameMenu(appid: number, anchor?: EventTarget | null): boolean {
  const Comp = gameMenu();
  const overview = safe(() => w.appStore?.GetAppOverviewByAppID(appid), null as any);
  if (!Comp || !overview) return false;
  try {
    showContextMenu(
      createElement(Comp, {
        overview, client: "selected", launchSource: 100, bInGamepadUI: true,
        ownerWindow: mainWindow()?.BrowserWindow,
      }),
      (anchor as any) instanceof EventTarget ? (anchor as any) : undefined,
    );
    return true;
  } catch (e) {
    console.error("[Kumo] menu du jeu", e);
    return false;
  }
}

// Petit menu de choix (disque, langue).
export function chooseMenu(title: string, list: { id: string; label: string }[], pick: (id: string) => void, anchor?: EventTarget | null) {
  showContextMenu(createElement(Menu, { label: title, cancelText: t("Annuler") },
    ...list.map((x) => createElement(MenuItem, { key: x.id, onSelected: () => setTimeout(() => pick(x.id), 150) }, x.label))),
    (anchor as any) instanceof EventTarget ? (anchor as any) : undefined);
}
// Menu Options de Kumo : raccourcis des plugins (illustrations, musique) + le menu complet de Steam.
export function openKumoGameMenu(appid: number, anchor?: EventTarget | null, first: { key: string; label: string; run: () => void }[] = []) {
  const name = appName(appid);
  const items: any[] = [];
  for (const x of first) items.push(createElement(MenuItem, { key: x.key, onSelected: () => setTimeout(x.run, 150) }, x.label));
  // Illustrations : gérées par Kumo (plus besoin du plugin SteamGridDB).
  items.push(createElement(MenuItem, { key: "art", onSelected: () => navigate(`/kumo/illustrations/${appid}`) }, t("Modifier les illustrations…")));
  items.push(createElement(MenuItem, { key: "music", onSelected: () => navigate(`/kumo/musique/${appid}`) }, t("Musique du jeu…")));
  if (gameMenu())
    items.push(createElement(MenuItem, { key: "steam", onSelected: () => setTimeout(() => openGameMenu(appid, anchor), 150) }, t("Toutes les options Steam…")));
  items.push(createElement(MenuItem, { key: "props", onSelected: () => navigate(`/app/${appid}/properties`) }, t("Propriétés…")));
  try {
    showContextMenu(createElement(Menu, { label: name, cancelText: t("Annuler") }, ...items),
      (anchor as any) instanceof EventTarget ? (anchor as any) : undefined);
  } catch (e) {
    console.error("[Kumo] menu Options", e);
    openGameMenu(appid, anchor);
  }
}
