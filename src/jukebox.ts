// Jukebox : écoute à la suite des musiques de jeux déjà téléchargées (fenêtre : ui/Jukebox.tsx).
// Decky sert les fichiers de Kumo sur le Deck lui-même : lecture immédiate, sans charger le morceau en mémoire.
// Si cette adresse ne répond pas (autre version de Decky), on repasse par le backend, comme sur la fiche d'un jeu.
import { gameById, Game, isPlayable } from "./library";
import { gameRunning, lendMusic, load, markTracksSeen, musicLibrary, newTrackIds, refreshMusic, takeMusicBack } from "./music";
import { mainWindow, navigate } from "./steam";
import { cleanTitle, emuInfo } from "./stores";
import { stopVideos } from "./videos";

export interface JukeItem { appid: number; g: Game; name: string; title: string; volume: number; offset: number; url: string; seconds: number }

const APPLICATION = 2; // type Steam : logiciel (outils et Proton sont écartés par isPlayable)
const BASE = "http://127.0.0.1:1337/plugins/Kumo/data/music/";
const VOL_KEY = "kumo:juke-vol";

const plain = (s: string) => s.normalize("NFD").replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase();
// Titre sans le nom du jeu (déjà écrit au-dessus) ni les mentions de la vidéo d'origine : « Clair Obscur - Expedition 33 -
// Main Menu Theme » devient « Main Menu Theme ». S'il ne reste rien d'utile, le titre d'origine est gardé.
export function trackTitle(raw: string, game: string): string {
  const g = plain(game);
  const parts = raw.split(/\s+-\s+/).map((p) => p.trim()).filter((p) => {
    const q = plain(p); // morceau de titre qui ne dit que le nom du jeu (« Celeste », « Celeste OST »)
    return q && !(q.length > 2 && g.includes(q)) && !/^(ost|(original)?(game)?soundtrack|music)$/.test(g ? q.replace(g, "") : q);
  });
  let s = parts.join(" - ");
  // Nom du jeu collé au début ou à la fin du titre.
  const words = s.split(/\s+/);
  for (let i = words.length - 1; i > 0; i--) if (plain(words.slice(0, i).join("")) === g) { s = words.slice(i).join(" "); break; }
  s = s.replace(/^(?:the\s+)?(?:OST|Original Soundtrack)\s+(?:-\s+|(?=\S+\s+\S))/i, "").replace(/\s+(?:4K|FLAC|UHD|\d+\s?FPS|Official (?:Music )?Video)(?=\s|$)/gi, "").replace(/^[\s\-:]+|[\s\-:]+$/g, "");
  return plain(s).length > 2 ? s : raw;
}

export const shuffled = <T,>(list: T[]): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// État lu par la fenêtre ; l'avancement est à part (progress), pour ne redessiner que la barre.
export interface JukeState { list: JukeItem[] | null; now: JukeItem | null; playing: boolean; shuffle: boolean; repeat: boolean; volume: number; failed: boolean }
const savedVolume = () => { try { const v = parseFloat(localStorage.getItem(VOL_KEY) ?? ""); return v >= 0 && v <= 1 ? v : 0.7; } catch { return 0.7; } };
const fresh = (): JukeState => ({ list: null, now: null, playing: false, shuffle: true, repeat: false, volume: savedVolume(), failed: false });
let st: JukeState = fresh();
const listeners = new Set<() => void>();
const set = (p: Partial<JukeState>) => { st = { ...st, ...p }; listeners.forEach((l) => l()); };
export const jukeState = () => st;
export const onJuke = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

let audio: HTMLAudioElement | null = null;
let turn = 0;    // morceau demandé en dernier : les réponses des précédents sont ignorées
let misses = 0;  // morceaux illisibles à la suite
let fading: { a: HTMLAudioElement; id: number; done: () => void } | null = null;
let offVisible: (() => void) | null = null;

export const progress = () => {
  const d = audio && isFinite(audio.duration) && audio.duration > 0 ? audio.duration : st.now?.seconds ?? 0;
  return { at: audio && st.now ? Math.min(audio.currentTime || 0, d || Infinity) : 0, total: d };
};
export const onProgress = (l: () => void) => {
  const a = audio;
  const names = ["timeupdate", "seeked", "loadedmetadata"];
  names.forEach((n) => a?.addEventListener(n, l));
  return () => names.forEach((n) => a?.removeEventListener(n, l));
};

const level = () => Math.max(0, Math.min(1, st.volume * (st.now?.volume ?? 1)));
// Fondu interrompu : s'il concernait une fenêtre déjà fermée, son morceau s'arrête net au lieu de rester en fond.
const noFade = () => {
  const f = fading;
  if (!f) return;
  window.clearInterval(f.id); fading = null;
  if (f.a !== audio) { f.a.pause(); f.done(); }
};
// Baisse le son puis met en pause (fermeture, jeu lancé, fenêtre réduite).
function fadeOut(ms: number, done: () => void = () => undefined) {
  noFade();
  const a = audio;
  if (!a || a.paused || ms <= 0) { a?.pause(); done(); return; }
  const from = a.volume, t0 = Date.now();
  const id = window.setInterval(() => {
    const k = Math.min(1, (Date.now() - t0) / ms);
    a.volume = from * (1 - k);
    if (k >= 1) { window.clearInterval(id); if (fading?.id === id) fading = null; a.pause(); done(); }
  }, 40);
  fading = { a, id, done };
}

const base = (list: JukeItem[]) => [...list].sort((a, b) => a.name.localeCompare(b.name));
const at = (d: number): JukeItem | null => {
  const l = st.list ?? [];
  if (!l.length) return null;
  const i = st.now ? l.findIndex((x) => x.appid === st.now!.appid) : -1;
  return l[(((i < 0 ? 0 : i + d) % l.length) + l.length) % l.length];
};
// Le morceau d'après (le même si « Répéter » est actif).
export const upNext = (): JukeItem | null => (st.repeat ? st.now : at(1));

function start(a: HTMLAudioElement, my: number, src: string, item: JukeItem, retry: boolean, from: number) {
  const lost = () => {
    if (my !== turn) return;
    if (retry) { viaBackend(a, my, item, from); return; }
    if (++misses >= Math.min(5, st.list?.length ?? 0)) { turn++; set({ playing: false, failed: true }); return; }
    const n = at(1);
    if (n) play(n);
  };
  a.onerror = lost;
  a.src = src;
  if (from) a.currentTime = from;
  a.volume = level();
  a.play().then(() => { if (my === turn) misses = 0; }).catch(() => { /* fichier illisible : onerror s'en charge ; sinon, demande remplacée */ });
}
async function viaBackend(a: HTMLAudioElement, my: number, item: JukeItem, from: number) {
  const r = await load(item.appid).catch(() => null);
  if (my !== turn || a !== audio) return;
  start(a, my, r?.url ?? "data:,", item, false, from);
}

export function play(item: JukeItem, from = item.offset) {
  const a = audio;
  if (!a) return;
  noFade();
  const my = ++turn;
  a.pause();
  set({ now: item, playing: true, failed: false });
  if (item.url) start(a, my, item.url, item, true, from); else viaBackend(a, my, item, from);
}
export function toggle() {
  const a = audio;
  if (!a) return;
  if (!st.now) { const f = at(0); if (f) play(f); return; }
  if (st.failed) { misses = 0; play(st.now); return; }
  if (st.playing) { turn++; noFade(); a.pause(); set({ playing: false }); return; }
  noFade();
  a.volume = level();
  set({ playing: true });
  a.play().catch(() => { if (st.now) play(st.now); }); // source perdue : le morceau repart du début
}
const step = (d: number) => { misses = 0; const n = at(d); if (n) play(n); };
export const next = () => step(1);
export const previous = () => step(-1);

export function setShuffle(on: boolean) {
  const l = st.list ?? [];
  const rest = l.filter((x) => x.appid !== st.now?.appid);
  // Mélangé : le morceau en cours d'abord, puis les autres dans le désordre. Sinon : de A à Z.
  set({ shuffle: on, list: on ? [...(st.now ? [st.now] : []), ...shuffled(rest)] : base(l) });
}
export const setRepeat = (on: boolean) => set({ repeat: on });
export function setVolume(v: number) {
  const volume = Math.round(Math.max(0, Math.min(1, v)) * 20) / 20;
  try { localStorage.setItem(VOL_KEY, String(volume)); } catch { /* stockage indisponible */ }
  set({ volume });
  if (audio && !fading) audio.volume = level();
}
export function seek(to: number) {
  const { total } = progress();
  if (audio && st.now && total > 0) audio.currentTime = Math.max(0, Math.min(total - 0.5, to));
}

// Un jeu se lance : le jukebox se tait et attend qu'on le relance.
const hush = (ms: number) => { turn++; stopVideos(); fadeOut(ms); set({ playing: false }); };

function watchVisible(doc: Document) {
  let held = false;
  const f = () => {
    if (doc.hidden) {
      if (!st.playing) return;
      held = true;
      fadeOut(300);
    } else if (held) {
      held = false;
      if (!audio || !st.playing || gameRunning()) return;
      noFade(); audio.volume = level(); audio.play().catch(() => { /* lecture refusée */ });
    }
  };
  doc.addEventListener("visibilitychange", f);
  return () => doc.removeEventListener("visibilitychange", f);
}

// A sur la pochette : la fiche du jeu qui joue s'ouvre, et le retour avec B rouvre le jukebox où on l'avait laissé.
interface Visit { ids: number[]; appid: number; at: number; playing: boolean; shuffle: boolean; repeat: boolean }
let back: Visit | null = null; // à reprendre à la prochaine ouverture
let offVisit: (() => void) | null = null;
export const forgetVisit = () => { offVisit?.(); offVisit = null; };
export function visitGame(reopen: () => void) {
  const it = st.now;
  if (!it) return;
  forgetVisit();
  const keep: Visit = { ids: (st.list ?? []).map((x) => x.appid), appid: it.appid, at: audio?.currentTime ?? 0, playing: st.playing, shuffle: st.shuffle, repeat: st.repeat };
  const h = mainWindow()?.m_history, page = `/library/app/${it.appid}`, left = Date.now() / 1000;
  const here = (): string => h?.location?.pathname ?? "";
  const from = here();
  let last = from;
  closeJukebox(300, false);
  const off = h?.listen?.(() => {
    const was = last;
    last = here();
    if (last !== from) return;
    forgetVisit();
    // Seulement un vrai retour depuis cette fiche ; ni un onglet choisi, ni un jeu lancé entre-temps.
    if (h.action !== "POP" || !`${was}/`.startsWith(`${page}/`) || gameRunning() || Number(it.g.raw?.rt_last_time_played) > left) return;
    lendMusic(hush); // tout de suite : la page retrouvée ne lance pas sa musique avant le jukebox
    const id = setTimeout(() => {
      offVisit = null;
      if (here() !== from || gameRunning()) { takeMusicBack(); return; }
      back = keep;
      reopen();
    }, 250); // la page reprend d'abord sa sélection, qui sinon passerait devant celle du jukebox
    offVisit = () => { clearTimeout(id); takeMusicBack(); };
  });
  offVisit = () => { try { off?.(); } catch { /* déjà détaché */ } };
  navigate(page);
}

// Jeu dont la musique passe dans le jukebox (ni logiciel, ni jeu retiré de la bibliothèque).
const heard = (appid: number): Game | null => {
  const g = gameById(appid);
  return g && isPlayable(g.raw) && Number(g.raw?.app_type) !== APPLICATION ? g : null;
};
/** Nouveaux morceaux depuis la dernière ouverture, parmi ceux que le jukebox jouera. */
export const freshCount = () => newTrackIds().filter(heard).length;

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
let session = 0;
// Ouverture de la fenêtre : les autres musiques se taisent, un premier morceau part (sauf si un jeu est ouvert).
export async function openJukebox() {
  closeJukebox(0);
  forgetVisit();
  const my = ++session, b = back, quiet = Date.now() + lendMusic(hush);
  back = null;
  const doc: Document = mainWindow()?.BrowserWindow?.document ?? document;
  audio = doc.createElement("audio");
  audio.onended = () => { const n = upNext(); if (n) play(n); };
  offVisible = watchVisible(doc);
  st = { ...fresh(), ...(b && { shuffle: b.shuffle, repeat: b.repeat }) }; set({});
  const raw = await musicLibrary().catch(() => []);
  if (my !== session) return;
  refreshMusic().then(() => { if (my === session) markTracksSeen(); }); // ouvert : plus rien de nouveau
  const list: JukeItem[] = [];
  for (const t of raw) {
    const g = heard(t.appid);
    if (!g) continue;
    const name = emuInfo(g.raw) ? cleanTitle(g.name) : g.name;
    list.push({ appid: t.appid, g, name, title: t.named ? t.title : trackTitle(t.title, name), volume: t.volume, offset: t.offset, seconds: t.seconds,
      url: t.file ? BASE + t.file.split("/").map(encodeURIComponent).join("/") : "" });
  }
  if (quiet > Date.now()) { await pause(quiet - Date.now()); if (my !== session) return; } // la musique de la page finit de se taire
  const old = b ? b.ids.flatMap((id) => list.filter((x) => x.appid === id)) : [];
  set({ list: b ? [...old, ...list.filter((x) => !old.includes(x))] : shuffled(list) });
  const same = b && old.find((x) => x.appid === b.appid), first = same || st.list![0];
  if (!first || gameRunning()) return;
  if (!same || b.playing) { play(first, same ? b.at : undefined); return; }
  set({ now: first }); // laissé en pause : il y reste, au même endroit
  if (first.url && audio) { audio.src = first.url; audio.currentTime = b.at; }
}
export function closeJukebox(ms = 500, replay = true) {
  if (!audio) return;
  session++; turn++;
  const a = audio, fade = a.paused ? 0 : ms;
  offVisible?.(); offVisible = null;
  a.onended = a.onerror = null;
  fadeOut(ms, () => { a.removeAttribute("src"); a.load(); });
  audio = null;
  st = { ...st, now: null, playing: false };
  takeMusicBack(fade, replay);
}
