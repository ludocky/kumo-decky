// Vidéos de l'écran de la borne (jukebox en TV) : ce qui est prêt, à télécharger ou absent pour chaque jeu, et la liste
// d'attente des téléchargements. Un seul à la fois ; tout s'arrête quand le jukebox se ferme ou qu'un jeu se lance.
import { callable } from "@decky/api";
import type { JukeItem } from "./jukebox";
import { emuInfo, romFile } from "./stores";

// new : pas encore cherchée ; found : trouvée, à télécharger ; ready : lisible ; none : ce jeu n'en a pas.
export interface Vid { state: "new" | "found" | "ready" | "none"; src: "es" | "ss" | "steam"; size: number; file?: string }
interface Answer extends Partial<Vid> { error?: string }
interface Asked { appid: number; name: string; console: string; rom: string }

const library = callable<[games: Asked[]], { items: Record<string, Vid>; used: number; ss: boolean; nas: boolean }>("video_library");
const search = callable<[game: Asked], Answer>("video_find");
const fetchOne = callable<[game: Asked], Answer>("video_get");
const progress = callable<[], { appid: number; got: number; size: number }>("video_progress");
const halt = callable<[], boolean>("video_stop");
const wipe = callable<[], boolean>("video_clear");

const BASE = "http://127.0.0.1:1337/plugins/Kumo/data/videos/";
const KEY = "kumo:juke-video";
export const GUESS = { ss: 3.4e6, steam: 1.6e6, es: 0 }; // poids moyen d'une vidéo pas encore cherchée

export interface VidState {
  items: Record<number, Vid>; used: number; ss: boolean; nas: boolean; known: boolean; on: boolean; error: string;
  cur: { it: JukeItem; got: number; size: number } | null; run: { done: number; total: number } | null; waiting: number[];
}
const isOn = () => { try { return localStorage.getItem(KEY) !== "0"; } catch { return true; } };
const fresh = (): VidState => ({ items: {}, used: 0, ss: false, nas: false, known: false, on: isOn(), error: "", cur: null, run: null, waiting: [] });
let st = fresh();
const listeners = new Set<() => void>();
const set = (p: Partial<VidState>) => { st = { ...st, ...p }; listeners.forEach((l) => l()); };
export const vidState = () => st;
export const onVideos = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

const asked = (it: JukeItem): Asked => {
  const emu = emuInfo(it.g.raw);
  return { appid: it.appid, name: it.g.name, console: emu?.id ?? "", rom: emu ? romFile(it.appid) : "" };
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

let session = 0;
let queue: JukeItem[] = [];
let busy = false;
let stops = 0; // arrêts demandés : une attente en cours s'interrompt
const SS_PAUSE = 62; // secondes : le moteur laisse ScreenScraper tranquille 60 s après une panne
const tried = new Set<number>(); // recherches déjà faites pendant cette ouverture

const put = (appid: number, r: Answer) => {
  if (!r.state || !r.src) return;
  const was = st.items[appid], v: Vid = { state: r.state, src: r.src, size: r.size ?? 0, file: r.file };
  set({ items: { ...st.items, [appid]: v }, used: st.used + (v.state === "ready" && v.src !== "es" && was?.state !== "ready" ? v.size : 0) });
};

export async function openVideos(list: JukeItem[]) {
  const my = ++session;
  queue = []; tried.clear();
  st = fresh(); set({});
  const r = await library(list.map(asked)).catch(() => null);
  if (r && my === session) set({ items: r.items, used: r.used, ss: r.ss, nas: r.nas, known: true });
}
export function stopVideos() {
  queue = []; stops++;
  if (st.cur) halt().catch(() => false);
  if (st.run || st.waiting.length) set({ run: null, waiting: [] });
}
export function closeVideos() { stopVideos(); session++; }

export const videoUrl = (appid: number): string | null => {
  const v = st.items[appid];
  return st.on && v?.state === "ready" && v.file ? BASE + encodeURIComponent(v.file) : null;
};
// Un jeu émulé sans compte ScreenScraper : rien à proposer.
export const canGet = (v?: Vid): boolean => !!v && (v.state === "new" || v.state === "found") && (v.src !== "ss" || st.ss);

export function setVideosOn(on: boolean) {
  try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* stockage indisponible */ }
  set({ on });
}

// Jeu affiché : on cherche sa vidéo pour annoncer son poids (rien n'est téléchargé).
export async function findVideo(it: JukeItem) {
  const my = session;
  if (st.items[it.appid]?.state !== "new" || !canGet(st.items[it.appid]) || tried.has(it.appid)) return;
  tried.add(it.appid);
  const r = await search(asked(it)).catch((): Answer => ({ error: "net" }));
  if (my === session && st.items[it.appid]?.state === "new") put(it.appid, r);
}
export const searched = (appid: number) => tried.has(appid);

// Vidéo illisible (NAS endormi, format inconnu) : l'image revient ; celle d'ES-DE peut être remplacée par un téléchargement.
export function brokenVideo(it: JukeItem) {
  const v = st.items[it.appid];
  if (v?.state !== "ready") return;
  tried.delete(it.appid);
  set({ items: { ...st.items, [it.appid]: v.src === "es" ? { state: "new", src: "ss", size: 0 } : { ...v, state: "none" } } });
}

const SOURCE_DOWN = ["quota", "quotako", "nouser", "nodev", "login", "closed", "soft"]; // ScreenScraper refuse : inutile d'insister

async function work() {
  if (busy) return;
  busy = true;
  const my = session;
  let fails = 0, waited = false;
  while (queue.length && my === session) {
    const it = queue.shift()!, stop = stops;
    set({ cur: { it, got: 0, size: st.items[it.appid]?.size ?? 0 }, waiting: st.waiting.filter((x) => x !== it.appid) });
    const id = setInterval(() => {
      progress().then((p) => { if (my === session && p.appid === it.appid && st.cur?.it.appid === it.appid) set({ cur: { it, got: p.got, size: p.size } }); }).catch(() => undefined);
    }, 400);
    let r: Answer = { error: "busy" };
    // « busy » : un téléchargement abandonné finit de s'arrêter.
    for (let i = 0; i < 25 && r.error === "busy" && my === session; i++) { if (i) await wait(400); r = await fetchOne(asked(it)).catch((): Answer => ({ error: "net" })); }
    clearInterval(id);
    if (my !== session) break;
    const e = r.error, ss = st.items[it.appid]?.src === "ss";
    if (!e) { fails = 0; if (ss) waited = false; put(it.appid, r); }
    else if (e === "stop" || (e === "late" && st.run)) { /* arrêté par l'utilisateur, ou jeu trop long à chercher : au suivant */ }
    else if (e === "place") { queue = []; set({ error: e }); }
    else if (SOURCE_DOWN.includes(e)) { queue = queue.filter((x) => st.items[x.appid]?.src !== "ss"); set({ error: e }); }
    else if (ss && st.run) {
      // ScreenScraper en panne pendant « Tout télécharger » : on attend la fin de sa pause et on réessaie une fois.
      // Toujours muet : ses jeux sont laissés de côté, ceux de Steam continuent.
      if (waited) { queue = queue.filter((x) => st.items[x.appid]?.src !== "ss"); set({ error: "ss" }); }
      else {
        waited = true;
        for (let i = 0; i < SS_PAUSE && my === session && stop === stops; i++) await wait(1000);
        if (my !== session) break;
        if (stop === stops) queue.unshift(it);
      }
    }
    else { set({ error: "net" }); if (++fails >= 4) queue = []; }
    set({ cur: null, run: st.run && queue.length ? { ...st.run, done: st.run.total - queue.length } : null, waiting: queue.length ? st.waiting : [] });
  }
  busy = false;
  if (my !== session) { set({ cur: null }); if (queue.length) work(); }
}

export function getVideo(it: JukeItem) {
  if (!canGet(st.items[it.appid]) || st.cur?.it.appid === it.appid) return;
  queue = [it, ...queue.filter((x) => x.appid !== it.appid)];
  set({ error: "", waiting: [...st.waiting.filter((x) => x !== it.appid), it.appid] });
  work();
}
export function getAllVideos(list: JukeItem[]) {
  queue = list.filter((x) => canGet(st.items[x.appid]) && st.cur?.it.appid !== x.appid);
  if (!queue.length) return;
  set({ error: "", run: { done: 0, total: queue.length + (st.cur ? 1 : 0) }, waiting: [] });
  work();
}
export async function clearVideos(list: JukeItem[]) {
  stopVideos();
  const my = session;
  const ok = await wipe().catch(() => false);
  const r = await library(list.map(asked)).catch(() => null);
  if (r && my === session) set({ items: r.items, used: r.used, error: ok ? "" : "effacer" });
}

// Résumé pour la fenêtre : prêtes (« have » : par source), à télécharger par source (nombre et poids), sans vidéo.
export function videoCount(s: VidState = st) {
  const c = { ready: 0, have: { steam: 0, ss: 0, es: 0 }, none: 0, todo: 0, size: 0, ss: { n: 0, size: 0 }, steam: { n: 0, size: 0 } };
  for (const v of Object.values(s.items)) {
    if (v.state === "ready") { c.ready++; c.have[v.src]++; }
    else if (v.state === "none" || v.src === "es") c.none++;
    else {
      const o = c[v.src];
      o.n++; o.size += v.size || GUESS[v.src];
      if (v.src !== "ss" || s.ss) { c.todo++; c.size += v.size || GUESS[v.src]; }
    }
  }
  return c;
}
