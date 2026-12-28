// Données de « Mes stats » (maquette AD2) : succès Steam de tous les jeux lancés et date d'ajout des jeux.
// - Succès : Steam les donne jeu par jeu ; on lit seulement les jeux déjà lancés (un jeu jamais lancé n'a aucun succès)
//   et on garde le résultat sur le Deck. À l'ouverture suivante, seuls les jeux relancés depuis sont relus.
// - Ajouts : Steam connaît la date d'achat de ses jeux, pas celle des jeux hors Steam (Epic, GOG, émulés…) :
//   Kumo note le jour où il voit chacun pour la première fois. Ceux déjà là au premier passage restent sans date.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { locale } from "./i18n";

const w = window as any;

export interface RecentAch { appid: number; id: string; name: string; desc: string; img: string; when: number }
// ok : lecture réussie. Sans lui, un total de 0 vient peut-être d'une lecture ratée (avant la 0.4.58) : relu une fois.
interface AppAch { lp: number; done: number; total: number; recent: RecentAch[]; ok?: 1 }
export interface AchSummary { done: number; total: number; byApp: Record<string, [number, number]>; recent: RecentAch[] }

// Les noms des succès sont dans la langue de Steam : une liste par langue (relue si la langue change).
const KEY = `kumo:achstats:${locale}`;
const PER_APP = 5; // derniers succès gardés par jeu (on n'en montre que 5 en tout)
const PARALLEL = 4;

function loadCache(): Record<string, AppAch> {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}") ?? {}; } catch { return {}; }
}
function saveCache(c: Record<string, AppAch>) {
  try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* stockage plein : relu la prochaine fois */ }
}

async function readApp(appid: number, lp: number): Promise<AppAch> {
  let r = await w.SteamClient?.Apps?.GetMyAchievementsForApp?.(String(appid));
  if (typeof r === "string") r = JSON.parse(r);
  if (r?.result !== 1 || !Array.isArray(r?.data?.rgAchievements)) throw new Error("succès illisibles"); // hors ligne : ce n'est pas « 0 succès »
  const list: any[] = r.data.rgAchievements;
  const done = list.filter((x) => x.bAchieved);
  const recent = [...done].sort((a, b) => (b.rtUnlocked ?? 0) - (a.rtUnlocked ?? 0)).slice(0, PER_APP).map((x) => ({
    appid, id: String(x.strID ?? ""), name: String(x.strName ?? ""), desc: String(x.strDescription ?? ""), img: String(x.strImage ?? ""), when: Number(x.rtUnlocked ?? 0),
  }));
  return { lp, done: done.length, total: list.length, recent, ok: 1 };
}

function summarize(c: Record<string, AppAch>): AchSummary {
  let done = 0, total = 0;
  const byApp: Record<string, [number, number]> = {};
  const all: RecentAch[] = [];
  for (const [id, a] of Object.entries(c)) {
    done += a.done; total += a.total;
    if (a.total) byApp[id] = [a.done, a.total];
    all.push(...a.recent);
  }
  all.sort((a, b) => b.when - a.when);
  // 2 succès par jeu au plus (maquette AD2) : une session de jeu en débloque souvent beaucoup d'un coup.
  const per = new Map<number, number>();
  const recent = all.filter((a) => { const n = (per.get(a.appid) ?? 0) + 1; per.set(a.appid, n); return n <= 2; }).slice(0, PER_APP);
  return { done, total, byApp, recent };
}

// Jeux Steam déjà lancés, avec leur dernière partie (sert à savoir lesquels relire).
function playedSteamApps(): { appid: number; lp: number }[] {
  try {
    return (w.appStore.allApps as any[])
      .filter((o) => o?.app_type === 1 && o.visible_in_game_list && (o.rt_last_time_played ?? 0) > 0)
      .map((o) => ({ appid: Number(o.appid), lp: Number(o.rt_last_time_played) }));
  } catch { return []; }
}

export const cachedAchievements = (): AchSummary | null => {
  const c = loadCache();
  return Object.keys(c).length ? summarize(c) : null;
};

let running: Promise<AchSummary> | null = null;
// Relit les jeux relancés depuis la dernière fois (tous au premier passage) ; onStep reçoit le résumé au fil de l'eau.
export function refreshAchievements(onStep?: (s: AchSummary) => void): Promise<AchSummary> {
  if (running) return running;
  running = (async () => {
    const c = loadCache();
    const apps = playedSteamApps();
    const keep = new Set(apps.map((a) => String(a.appid)));
    for (const id of Object.keys(c)) if (!keep.has(id)) delete c[id]; // jeu retiré ou masqué
    const todo = apps.filter((a) => { const e = c[String(a.appid)]; return e?.lp !== a.lp || (!e.total && !e.ok); })
      .sort((a, b) => b.lp - a.lp); // les derniers joués d'abord : les derniers succès sont justes dès le début
    let i = 0, n = 0;
    const worker = async () => {
      while (i < todo.length) {
        const a = todo[i++];
        try { c[String(a.appid)] = await readApp(a.appid, a.lp); } catch { /* jeu illisible : réessayé la prochaine fois */ }
        if (++n % 20 === 0) { saveCache(c); onStep?.(summarize(c)); }
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    saveCache(c);
    return summarize(c);
  })().finally(() => { running = null; });
  return running;
}

// ---------- Date d'ajout ----------
const SEEN = "kumo:firstseen";
// Note la date de première apparition des jeux hors Steam (0 = déjà là la première fois, date inconnue).
export function noteFirstSeen(): Record<string, number> {
  let seen: Record<string, number> = {};
  try { seen = JSON.parse(localStorage.getItem(SEEN) || "{}") ?? {}; } catch { /* rien */ }
  const now = Math.floor(Date.now() / 1000);
  // Premier passage : tout ce qui apparaît dans les 10 minutes est réputé déjà là (bibliothèque encore en chargement).
  const first = !seen._t || now - seen._t < 600;
  let changed = false;
  try {
    const apps = w.appStore.allApps as any[];
    if (!apps?.length) return seen;
    if (!seen._t) { seen._t = now; changed = true; }
    for (const o of apps) {
      if (o?.app_type !== 1073741824) continue;
      const id = String(Number(o.appid) >>> 0);
      if (!(id in seen)) { seen[id] = first ? 0 : now; changed = true; }
    }
  } catch { return seen; }
  if (changed) { try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch { /* rien */ } }
  return seen;
}

// Date d'ajout d'un jeu (secondes), 0 si inconnue.
export const addedAt = (o: any, seen: Record<string, number>): number =>
  o?.app_type === 1073741824 ? seen[String(Number(o.appid) >>> 0)] ?? 0 : Number(o?.rt_purchased_time ?? 0);
