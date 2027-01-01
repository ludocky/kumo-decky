// Notices des jeux (TV) : ce qui est prêt, à télécharger ou absent, et la liste d'attente des téléchargements. Un seul à la
// fois. « Tout télécharger » continue fenêtre fermée ; il se met en pause pendant un jeu et reprend au même endroit.
import { callable } from "@decky/api";
import { isFr } from "./i18n";
import type { Game } from "./library";
import { gameRunning } from "./music";
import { emuInfo, romFile } from "./stores";

// new : pas encore cherchée ; found : chez ScreenScraper, à télécharger ; ready : sur le Deck ; none : aucune.
export interface Note {
  state: "new" | "found" | "ready" | "none"; size: number; src: "ss" | "file"; skip: boolean;
  list?: { region: string; size: number }[]; ss?: boolean; region?: string; pages?: number; page?: number; title?: string;
}
interface Answer extends Partial<Note> { error?: string }
interface Asked { appid: number; name: string; console: string; rom: string }

const info = callable<[game: Asked, lang: string, ask: boolean], Answer>("manual_info");
const library = callable<[games: Asked[], lang: string], { items: Record<string, Note>; used: number; hand: number; ss: boolean }>("manual_library");
const fetchOne = callable<[game: Asked, lang: string, region: string], Answer>("manual_get");
const progress = callable<[], { appid: number; got: number; size: number }>("manual_progress");
const halt = callable<[], boolean>("manual_stop");
const setFile = callable<[game: Asked, lang: string, path: string], Answer>("manual_set_file");
const drop = callable<[game: Asked, lang: string], Answer>("manual_remove");
const wipe = callable<[], boolean>("manual_clear");
export const openPdf = callable<[appid: number], { pages: number[]; page: number; error?: string }>("manual_open");
export const drawPage = callable<[appid: number, n: number, height: number], string>("manual_page");
const closePdf = callable<[appid: number, page: number], boolean>("manual_close");

export const PAGES = "http://127.0.0.1:1337/plugins/Kumo/data/manuals/pages/";
const LANG = isFr ? "fr" : "en";
export const GUESS = 3.7e6; // poids moyen d'un jeu pas encore cherché (trois sur quatre ont une notice de 5 Mo)

interface Want { g: Game; region: string; auto: boolean }
export interface NoteState {
  items: Record<number, Note>; errors: Record<number, string>; used: number; hand: number; ss: boolean; known: boolean; error: string;
  cur: (Want & { got: number; size: number }) | null; run: { done: number; total: number } | null; waiting: number[]; paused: boolean;
}
let st: NoteState = { items: {}, errors: {}, used: 0, hand: 0, ss: false, known: false, error: "", cur: null, run: null, waiting: [], paused: false };
const listeners = new Set<() => void>();
const set = (p: Partial<NoteState>) => { st = { ...st, ...p }; listeners.forEach((l) => l()); };
export const noteState = () => st;
export const onNotes = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

const asked = (g: Game): Asked => {
  const emu = emuInfo(g.raw);
  return { appid: g.appid, name: g.name, console: emu?.id ?? "", rom: emu ? romFile(g.appid) : "" };
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const put = (appid: number, r: Answer) => {
  if (!r.state) return false;
  const { error: _, ...note } = r;
  set({ items: { ...st.items, [appid]: note as Note } });
  return true;
};
const fault = (appid: number, e = "") => set({ errors: { ...st.errors, [appid]: e === "stop" ? "" : e } });

// Fiche ouverte : sa notice est-elle là, ou chez ScreenScraper ? (Une seule demande par jeu, rien n'est téléchargé.)
// La console d'un raccourci n'est connue qu'une fois les raccourcis lus : reposée si elle a changé depuis.
const looking = new Set<number>(), looked = new Map<number, string>();
export async function lookNote(g: Game) {
  const a = asked(g), n = st.items[g.appid];
  if (looking.has(g.appid) || (n?.list && n.state !== "new" && (looked.get(g.appid) ?? a.console) === a.console)) return;
  looking.add(g.appid); looked.set(g.appid, a.console);
  const r = await info(a, LANG, true).catch((): Answer => ({ error: "net" }));
  looking.delete(g.appid);
  put(g.appid, r); fault(g.appid, r.error);
}

export async function openLibrary(games: Game[]) {
  const r = await library(games.map(asked), LANG).catch(() => null);
  if (!r) return;
  // Les détails déjà lus d'une fiche (versions, pages) sont gardés.
  const items = { ...st.items };
  for (const [k, v] of Object.entries(r.items)) items[Number(k)] = { ...items[Number(k)], ...v };
  set({ items, used: r.used, hand: r.hand, ss: r.ss, known: true });
}

const SOURCE_DOWN = ["quota", "quotako", "nouser", "nodev", "login", "closed", "soft"]; // ScreenScraper refuse : inutile d'insister
const PAUSE = 62; // secondes : le moteur laisse ScreenScraper tranquille 60 s après une panne
let queue: Want[] = [];
let busy = false;
let stops = 0;

async function work() {
  if (busy) return;
  busy = true;
  let waited = false;
  while (queue.length) {
    const stop = stops;
    // Un jeu tourne : il garde toute la place. Une notice demandée à la main passe quand même.
    if (queue[0].auto && gameRunning()) {
      if (!st.paused) set({ paused: true });
      await wait(3000);
      continue;
    }
    const want = queue.shift()!, { g, region, auto } = want;
    // Entre-temps, le joueur a ajouté son PDF ou supprimé cette notice : on n'y touche plus.
    if (auto && !canGet(st.items[g.appid])) continue;
    let held = false;
    set({ paused: false, cur: { ...want, got: 0, size: st.items[g.appid]?.size ?? 0 }, waiting: st.waiting.filter((x) => x !== g.appid) });
    const id = setInterval(() => {
      if (auto && !held && gameRunning()) { held = true; halt().catch(() => false); }
      progress().then((p) => { if (p.appid === g.appid && st.cur?.g.appid === g.appid) set({ cur: { ...want, got: p.got, size: p.size } }); }).catch(() => undefined);
    }, 400);
    let r: Answer = { error: "busy" };
    for (let i = 0; i < 25 && r.error === "busy" && stop === stops; i++) { if (i) await wait(400); r = await fetchOne(asked(g), LANG, region).catch((): Answer => ({ error: "net" })); }
    clearInterval(id);
    const e = r.error ?? "";
    put(g.appid, r);
    if (!auto) fault(g.appid, e);
    if (!e) waited = false;
    else if (held && stop === stops) queue.unshift(want);
    else if (e === "stop" || e === "notfound" || e === "late") { /* arrêtée, absente, ou jeu que ScreenScraper met trop de temps à chercher : au suivant */ }
    else if (!auto) { /* l'erreur est affichée sur la notice demandée */ }
    else if (e === "place" || e === "outil" || SOURCE_DOWN.includes(e) || waited) { queue = []; set({ error: SOURCE_DOWN.includes(e) || e === "place" || e === "outil" ? e : "net" }); }
    else {
      // ScreenScraper en panne : on attend la fin de sa pause, puis on réessaie une fois. Le jeu attend en tête de file :
      // arrêté, ou un autre demandé à la main, on n'attend plus.
      waited = true;
      if (stop === stops) queue.unshift(want);
      set({ cur: null });
      for (let i = 0; i < PAUSE && queue[0] === want; i++) await wait(1000);
    }
    const left = queue.filter((x) => x.auto).length;
    set({ cur: null, run: st.run && left ? { ...st.run, done: st.run.total - left } : null });
  }
  busy = false;
  set({ paused: false, waiting: [], run: null });
}

export function getNote(g: Game, region = "") {
  if (st.cur?.g.appid === g.appid) return;
  queue = [{ g, region, auto: false }, ...queue.filter((x) => x.g.appid !== g.appid)];
  set({ errors: { ...st.errors, [g.appid]: "" }, waiting: [...st.waiting.filter((x) => x !== g.appid), g.appid] });
  work();
}
// Une notice que le joueur a supprimée n'est pas remise par « Tout télécharger ».
export const canGet = (n?: Note) => !!n && !n.skip && (n.state === "new" || n.state === "found");
export function getAllNotes(games: Game[]) {
  const auto = games.filter((g) => canGet(st.items[g.appid]) && st.cur?.g.appid !== g.appid).map((g) => ({ g, region: "", auto: true }));
  queue = [...queue.filter((x) => !x.auto), ...auto];
  if (!auto.length) return;
  set({ error: "", run: { done: 0, total: auto.length } });
  work();
}
export function stopNotes() {
  queue = []; stops++;
  if (st.cur) halt().catch(() => false);
  set({ run: null, waiting: [], paused: false });
}
// Version demandée pour un jeu qui attend son tour.
export const wanted = (appid: number) => queue.find((x) => x.g.appid === appid)?.region ?? "";
// Arrêt demandé sur un seul jeu : la suite du téléchargement complet continue.
export function stopNote(appid: number) {
  queue = queue.filter((x) => x.g.appid !== appid);
  set({ waiting: st.waiting.filter((x) => x !== appid) });
  if (st.cur?.g.appid === appid) halt().catch(() => false);
}

export async function addNote(g: Game, path: string) {
  stopNote(g.appid); // sinon le téléchargement complet la remplaçait par celle de ScreenScraper
  const r = await setFile(asked(g), LANG, path).catch((): Answer => ({ error: "net" }));
  put(g.appid, r); fault(g.appid, r.error);
}
export async function removeNote(g: Game) {
  stopNote(g.appid);
  const r = await drop(asked(g), LANG).catch((): Answer => ({ error: "effacer" }));
  put(g.appid, r); fault(g.appid, r.error ? "effacer" : "");
}
export async function clearNotes(games: Game[]) {
  stopNotes();
  const ok = await wipe().catch(() => false);
  // Les versions trouvées restent connues : la fenêtre d'un jeu ouverte derrière garde sa liste.
  const items = { ...st.items };
  if (ok) for (const [k, v] of Object.entries(items)) if (v.state === "ready" && v.src !== "file") items[Number(k)] = { state: v.list?.length ? "found" : "new", src: "ss", size: v.list?.[0]?.size ?? 0, skip: false, list: v.list, ss: v.ss };
  set({ items, error: ok ? "" : "effacer" });
  await openLibrary(games);
}
// Lecteur refermé : la page est retenue pour la prochaine fois.
export function leavePdf(appid: number, page: number) {
  closePdf(appid, page).catch(() => false);
  onPage(appid, page);
}
export function onPage(appid: number, page: number) {
  const n = st.items[appid];
  if (n?.state === "ready" && n.page !== page) set({ items: { ...st.items, [appid]: { ...n, page } } });
}

export function noteCount(games: Game[], s: NoteState = st) {
  const c = { ready: 0, file: 0, none: 0, skip: 0, todo: 0, fresh: 0, size: 0 };
  for (const g of games) {
    const n = s.items[g.appid];
    if (!n || n.state === "none") c.none++;
    else if (n.state === "ready") { c.ready++; if (n.src === "file") c.file++; }
    else if (n.skip) c.skip++;
    else { c.todo++; if (n.state === "new") c.fresh++; c.size += n.size || GUESS; }
  }
  return c;
}

// Pages montrées ensemble : la couverture seule, puis deux par deux ; une page déjà double (en largeur) reste seule.
export function spreads(pages: number[]): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < pages.length; i++) {
    const pair = i > 0 && i + 1 < pages.length && pages[i] <= 1.1 && pages[i + 1] <= 1.1;
    out.push(pair ? [i + 1, i + 2] : [i + 1]);
    if (pair) i++;
  }
  return out;
}
