// Musique des jeux : sur la fiche d'un jeu, Kumo joue le morceau choisi pour lui (fondu à l'arrivée
// et au départ), et se tait dès qu'un jeu se lance. Les fichiers sont gardés par le backend de Kumo.
import { callable } from "@decky/api";
import { mainWindow } from "./steam";

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface MusicState { enabled: boolean | null; volume: number; tracks: Record<string, { title: string; volume: number; offset: number; video?: string }>; themedeck: number }

export const musicState = callable<[], MusicState>("music_state");
export const musicSettings = callable<[enabled: boolean, volume: number], boolean>("music_settings");
export interface LibraryTrack { appid: number; title: string; named?: boolean; volume: number; offset: number; file: string; seconds: number }
export const musicLibrary = callable<[], LibraryTrack[]>("music_library");
const musicAudio = callable<[appid: number], { data: string; mime: string; volume: number; offset: number } | null>("music_audio");
export const musicSetFile = callable<[appid: number, path: string], string>("music_set_file");
export const musicSetVolume = callable<[appid: number, volume: number], boolean>("music_set_volume");
const musicRename = callable<[appid: number, name: string], string>("music_rename");
export const musicRemove = callable<[appid: number], boolean>("music_remove");
export const musicImportThemeDeck = callable<[], number>("music_import_themedeck");
export interface YtItem { id: string; title: string; channel: string; duration: number; thumb: string }
export const ytStatus = callable<[], { ready: boolean; tool: string; js: boolean }>("yt_status");
export const ytInstall = callable<[], string>("yt_install");
export type YtSound = { url?: string; data?: string; mime?: string; error?: string }; // « data » : début du morceau seulement
export const ytSearch = callable<[query: string, limit: number], { items?: YtItem[]; error?: string }>("yt_search");
export const ytStream = callable<[video: string], YtSound>("yt_stream");
export const ytDownload = callable<[appid: number, video: string], { title?: string; error?: string }>("yt_download");

let audio: HTMLAudioElement | null = null;
let current: number | null = null;
let fadeTimer: number | undefined;
let state: MusicState | null = null;
const urls = new Map<number, { url: string; volume: number; offset: number; win: any }>(); // derniers morceaux décodés
let token = 0;
let owner = 0; // jeton de la dernière lecture lancée sur l'élément audio
let ducked = false; // en sourdine pendant l'écran de lancement de Kumo
let level = 0; // volume visé par la lecture en cours

// Tant que ThemeDeck est installé, il joue déjà sa musique : Kumo attend qu'on l'active.
const enabled = () => {
  const on = state?.enabled;
  if (on === true || on === false) return on;
  return !(window as any).DeckyPluginLoader?.plugins?.some?.((p: any) => p.name === "ThemeDeck");
};
export const gameRunning = () => {
  try { return ((window as any).SteamUIStore?.RunningApps?.length ?? 0) > 0; } catch { return false; }
};

export async function refreshMusic() {
  try { state = await musicState(); } catch { state = null; }
  if (state && !readSeen()) markTracksSeen(); // première fois : tout ce qui est déjà là est connu
  trackListeners.forEach((l) => l());
  return state;
}

// Morceaux ajoutés depuis la dernière ouverture du jukebox (bulle rouge de sa tuile, accueil TV). On retient le titre
// vu pour chaque jeu : une musique remplacée compte aussi. Rien n'est oublié quand un fichier manque (NAS endormi) :
// il reviendrait sinon comme « nouveau ».
// Steam garde l'accueil en mémoire derrière les autres pages : la tuile est prévenue à chaque liste relue.
const trackListeners = new Set<() => void>();
export const onTracks = (l: () => void) => { trackListeners.add(l); return () => { trackListeners.delete(l); }; };
const SEEN_KEY = "kumo:juke-seen";
const readSeen = (): Record<string, string> | null => {
  try { const o = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "null"); return o && typeof o === "object" ? o : null; } catch { return null; }
};
export function markTracksSeen() {
  if (!state) return;
  const seen = { ...readSeen() };
  for (const [id, x] of Object.entries(state.tracks)) seen[id] = x.title;
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch { /* stockage plein : la bulle restera */ }
  trackListeners.forEach((l) => l());
}
// Renommer un morceau déjà vu n'en fait pas un nouveau morceau (la bulle du jukebox compare les titres).
export async function renameTrack(appid: number, name: string): Promise<string> {
  const id = String(appid), old = state?.tracks?.[id]?.title, title = await musicRename(appid, name);
  const seen = readSeen();
  if (title && seen && old !== undefined && seen[id] === old) {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify({ ...seen, [id]: title })); } catch { /* stockage plein */ }
  }
  return title;
}
export function newTrackIds(): number[] {
  const seen = readSeen();
  return seen && state ? Object.entries(state.tracks).filter(([id, x]) => seen[id] !== x.title).map(([id]) => Number(id)) : [];
}

function fadeTo(target: number, ms: number, done?: () => void) {
  if (!audio) return done?.();
  if (fadeTimer) { window.clearInterval(fadeTimer); fadeTimer = undefined; }
  const a = audio;
  if (ms <= 0) { a.volume = Math.max(0, Math.min(1, target)); done?.(); return; }
  const start = a.volume, t0 = Date.now();
  fadeTimer = window.setInterval(() => {
    const k = Math.min(1, (Date.now() - t0) / ms);
    a.volume = Math.max(0, Math.min(1, start + (target - start) * k));
    if (k >= 1) { window.clearInterval(fadeTimer); fadeTimer = undefined; done?.(); }
  }, 40);
}

// Décodage par le navigateur (pas de boucle qui fige l'interface sur un gros fichier).
async function toBlob(data: string, mime: string) {
  const buf = await (await fetch(`data:${mime};base64,${data}`)).arrayBuffer();
  const win: any = mainWindow()?.BrowserWindow ?? window;
  return { url: win.URL.createObjectURL(new win.Blob([buf], { type: mime })) as string, win };
}

export async function load(appid: number) {
  const hit = urls.get(appid);
  if (hit) return hit;
  const r = await musicAudio(appid);
  if (!r?.data) return null;
  const { url, win } = await toBlob(r.data, r.mime);
  const v = { url, volume: r.volume, offset: r.offset, win };
  urls.set(appid, v);
  // On garde les 4 derniers morceaux en mémoire.
  while (urls.size > 4) { const [k, o] = urls.entries().next().value!; try { o.win.URL.revokeObjectURL(o.url); } catch { /* rien */ } urls.delete(k); }
  return v;
}

// Une page « réserve » la musique qu'elle lance : en partant, elle ne la coupe que si personne d'autre ne l'a
// demandée depuis. Steam ferme parfois l'ancienne page juste après avoir ouvert la nouvelle (navigation rapide) :
// sans cela, la musique de la nouvelle page était coupée aussitôt lancée.
export interface MusicClaim { id: number }
export const newClaim = (): MusicClaim => ({ id: -1 });
export function releaseMusic(claim: MusicClaim, ms = 600) {
  if (claim.id === token) stopMusic(ms);
}

// Jukebox ouvert : lui seul joue. Les pages restées derrière sa fenêtre ne lancent rien ; la dernière musique
// demandée (ou celle qui jouait) reprend à sa fermeture, si sa page est toujours là et que rien ne l'a arrêtée.
let guest: ((ms: number) => void) | null = null;
let waiting: { appid: number; claim?: MusicClaim; id: number } | null = null;
let asked: { appid: number; claim?: MusicClaim; id: number } | null = null; // dernière demande d'une page, même encore en chargement
const STEP = 60; // un fondu avance par pas de 40 ms : il finit un peu après l'heure prévue
let quietAt = 0; // le jukebox baisse encore : la musique d'une page attend cette heure-là pour démarrer
/** Rend le temps (ms) que met la musique de la page à se taire. */
export function lendMusic(stop: (ms: number) => void): number {
  const a = asked && asked.id === token && !ducked ? asked : null;
  const ms = audio && !audio.paused ? 300 + STEP : 0;
  stopMusic(300);
  guest = stop;
  waiting = asked = a && { ...a, id: token };
  if (a?.claim) a.claim.id = token;
  return ms;
}
/** « ms » : fondu du jukebox en cours. « replay » : faux si l'on quitte la page (sa musique ne doit pas repartir une seconde). */
export function takeMusicBack(ms = 0, replay = true) {
  const w = waiting;
  guest = waiting = null;
  quietAt = ms > 0 ? Date.now() + ms + STEP : 0;
  if (replay && w && w.id === token) playFor(w.appid, false, w.claim);
}

// Arrivée sur la fiche d'un jeu.
export async function playFor(appid: number, force = false, claim?: MusicClaim) {
  const my = ++token;
  if (claim) claim.id = my;
  asked = { appid, claim, id: my };
  if (guest) { waiting = asked; return; }
  await refreshMusic(); // réglages à jour (changés depuis la page Musique ou un autre écran)
  if (my !== token) return;
  if (!force && (!enabled() || gameRunning())) return;
  if (!state?.tracks?.[String(appid)]) { stopMusic(); return; }
  if (current === appid && audio && !audio.paused) return;
  const t = await load(appid);
  const calm = quietAt - Date.now();
  if (calm > 0) await new Promise((r) => setTimeout(r, calm));
  if (!t || my !== token || (!force && gameRunning())) return;
  const doc: Document | undefined = mainWindow()?.BrowserWindow?.document;
  if (!audio || audio.ownerDocument !== doc) {
    audio = (doc ?? document).createElement("audio");
    audio.loop = true;
  }
  watchVisible(doc);
  const a = audio;
  const target = Math.max(0, Math.min(1, (state?.volume ?? 0.6) * (t.volume ?? 1)));
  const go = () => {
    if (my !== token || (!force && gameRunning())) return;
    a.src = t.url;
    a.currentTime = t.offset || 0;
    a.volume = 0;
    current = appid;
    owner = my; ducked = false; level = target; held = 0;
    // Lecture démarrée après un arrêt (retour rapide avec B) : pas de fondu d'arrivée, la musique reste coupée.
    a.play().then(() => { if (my === token && (force || !gameRunning())) { fadeTo(target, 900); notifyPlay(); } else if (owner === my) a.pause(); }).catch(() => { /* lecture refusée */ });
  };
  if (!a.paused) fadeTo(0, 300, go); else go();
}

// Big Picture réduit dans la barre des tâches du bureau : la musique se met en pause, et reprend au retour.
// Pendant un lancement ou un jeu, rien ici : l'écran de lancement et stopForGame() s'en occupent.
let held = 0; // jeton de la lecture mise en pause
let unwatch: (() => void) | null = null;
let watched: Document | undefined;
function watchVisible(doc?: Document) {
  if (!doc || watched === doc || typeof doc.addEventListener !== "function") return;
  unwatch?.();
  const onVis = () => {
    const a = audio;
    if (!a) return;
    if (doc.hidden) {
      if (a.paused || ducked || gameRunning()) return;
      held = token;
      fadeTo(0, 300, () => { if (doc.hidden && held) a.pause(); });
    } else if (held) {
      const mine = held === token;
      held = 0;
      if (!mine || gameRunning()) return; // autre page, musique arrêtée ou jeu lancé entre-temps
      a.play().then(() => { fadeTo(level, 600); notifyPlay(); }).catch(() => { /* lecture refusée */ });
    }
  };
  doc.addEventListener("visibilitychange", onVis);
  watched = doc;
  unwatch = () => { doc.removeEventListener("visibilitychange", onVis); watched = undefined; unwatch = null; };
}
export const stopMusicWatch = () => unwatch?.();

const playListeners = new Set<() => void>();
export const onMusicChange = (l: () => void) => { playListeners.add(l); return () => { playListeners.delete(l); }; };
const notifyPlay = () => playListeners.forEach((l) => l());

// Écoute d'un extrait (adresse directe), avant de choisir un morceau. Le ticket se prend avant de demander l'adresse :
// page quittée, jeu lancé ou autre écoute entre-temps, il n'est plus valable et rien ne démarre.
export const previewTicket = () => ++token;
export const ticketValid = (my: number) => my === token;
let clip: { url: string; win: any } | null = null; // dernier début de morceau reçu, rendu au suivant
export async function previewYt(r: YtSound, my: number): Promise<boolean> {
  if (!r.data) return !!r.url && previewUrl(r.url, my);
  const old = clip, c = clip = await toBlob(r.data, r.mime ?? "audio/mp4");
  const ok = await previewUrl(c.url, my);
  if (old) old.win.URL.revokeObjectURL(old.url);
  return ok;
}
// Rend vrai une fois le son réellement parti : une adresse refusée par YouTube affichait « pause » sans rien jouer.
export async function previewUrl(url: string, my: number): Promise<boolean> {
  if (my !== token || guest || gameRunning()) return false;
  const doc: Document | undefined = mainWindow()?.BrowserWindow?.document;
  if (!audio || audio.ownerDocument !== doc) { audio = (doc ?? document).createElement("audio"); audio.loop = true; }
  watchVisible(doc);
  const a = audio;
  const target = Math.max(0.05, state?.volume ?? 0.6);
  const go = (end: (ok: boolean) => void) => {
    if (my !== token) return end(false);
    // Réseau muet : on abandonne, sinon le bouton attendrait sans fin et le son pourrait partir bien plus tard.
    const late = window.setTimeout(() => { if (owner === my) { a.removeAttribute("src"); a.load(); } end(false); }, 15000);
    const done = (ok: boolean) => { window.clearTimeout(late); end(ok); };
    a.src = url; a.currentTime = 0; a.volume = 0; current = -1;
    owner = my; ducked = false; level = target; held = 0;
    a.play().then(() => { if (my === token) { fadeTo(target, 600); notifyPlay(); done(true); } else { if (owner === my) a.pause(); done(false); } })
      .catch(() => { if (my === token) notifyPlay(); done(false); });
  };
  if (!a.paused) { fadeTo(0, 200); await new Promise((r) => window.setTimeout(r, 240)); }
  return new Promise(go);
}

// Départ de la fiche, lancement d'un jeu…
export function stopMusic(ms = 600) {
  token++;
  current = null;
  ducked = false;
  notifyPlay();
  if (!audio || audio.paused) return;
  if (guest && fadeTimer) return; // le jukebox attend la fin de ce fondu : une page qui se ferme en retard ne le rallonge pas
  const a = audio;
  fadeTo(0, ms, () => { a.pause(); });
}

// Lancement d'un jeu : la musique de la fiche continue en sourdine jusqu'à ce que le jeu s'affiche.
export function duckMusic(factor = 0.3, ms = 900): boolean {
  if (!audio || audio.paused) return false;
  fadeTo(audio.volume * factor, ms);
  ducked = true;
  return true;
}

// Un jeu démarre (signal de Steam), quel que soit le bouton utilisé (Kumo, Steam, un autre plugin) : la musique
// s'arrête. Lancé par Kumo, elle reste en sourdine jusqu'à la fin de l'écran de lancement, 20 s au plus.
export function stopForGame() {
  guest?.(800); // jukebox
  if (!ducked) { stopMusic(800); return; } // annule aussi tout playFor() en cours de chargement (token++)
  if (!audio || audio.paused) { token++; ducked = false; return; }
  const my = token;
  window.setTimeout(() => { if (my === token && ducked && audio && !audio.paused) stopMusic(800); }, 20000);
}

export const isPreviewing = () => current === -1 && !!audio && !audio.paused;
export const isPlaying = (appid: number) => current === appid && !!audio && !audio.paused;
export const trackOf = (appid: number) => state?.tracks?.[String(appid)] ?? null;
export const trackIds = () => Object.keys(state?.tracks ?? {}).map(Number);

// Musique sur l'Accueil (celle du dernier jeu joué) : réglage du volet Decky, activé par défaut.
const HOME_KEY = "kumo:home-music";
let homeOn = (() => { try { return localStorage.getItem(HOME_KEY) !== "0"; } catch { return true; } })();
export const homeMusicOn = () => homeOn;
// L'Accueil écoute ce réglage : coupé depuis le volet Decky, la musique s'arrête et le bouton passe en « coupé » ;
// remis, elle repart et le bouton redevient vert.
const homeListeners = new Set<(on: boolean) => void>();
export const onHomeMusic = (l: (on: boolean) => void) => { homeListeners.add(l); return () => { homeListeners.delete(l); }; };
export function setHomeMusicOn(on: boolean) {
  homeOn = on;
  homeMuted = false;
  try { localStorage.setItem(HOME_KEY, on ? "1" : "0"); } catch { /* stockage indisponible */ }
  homeListeners.forEach((l) => l(on));
}
// Coupée avec le bouton de la vitrine : elle le reste jusqu'au redémarrage de Kumo.
let homeMuted = false;
export const homeMusicMuted = () => homeMuted;
export const setHomeMusicMuted = (m: boolean) => { homeMuted = m; };
export function forgetMusic(appid: number) {
  const o = urls.get(appid);
  if (o) { try { o.win.URL.revokeObjectURL(o.url); } catch { /* rien */ } urls.delete(appid); }
}
export function setLiveVolume(v: number) {
  if (audio && !audio.paused) { if (fadeTimer) { window.clearInterval(fadeTimer); fadeTimer = undefined; } level = Math.max(0, Math.min(1, v)); audio.volume = level; }
}
// Accès de test (comme __kumoTheme) : bascule le réglage comme l'interrupteur du volet Decky.
(window as any).__kumoHomeMusic = (on: boolean) => setHomeMusicOn(!!on);
// Accès de test : ce qui joue en ce moment (numéro du jeu, ou rien).
(window as any).__kumoMusicNow = () => (audio && !audio.paused ? current : null);
