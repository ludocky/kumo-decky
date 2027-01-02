// Temps de jeu des jeux hors Steam (Epic, GOG, émulation, jeux ajoutés à la main). Steam le compte, mais sa liste de jeux
// dit 0 : il faut le lui demander jeu par jeu. Unifideck recopie ce temps, mais une seule fois, à son démarrage.
// « Ces deux semaines » n'est pas repris : pour ces jeux, Steam y met le temps total.

/* eslint-disable @typescript-eslint/no-explicit-any */
const w = window as any;
const SHORTCUT_TYPE = 1073741824;
const minutes = new Map<number, number>();
export const shortcutMinutes = (appid: number): number => minutes.get(appid) ?? 0;

async function read(ids: number[]) {
  const apps = w.SteamClient?.Apps;
  if (!apps?.GetPlaytime) return;
  for (let i = 0; i < ids.length; i += 50) {
    await Promise.all(ids.slice(i, i + 50).map(async (id) => {
      try { const m = Number((await apps.GetPlaytime(id))?.nPlaytimeForever) || 0; if (m > 0) minutes.set(id, m); } catch { /* jeu ignoré */ }
    }));
  }
}
const timers = new Set<number>();
const later = (f: () => void, ms: number) => { const id = window.setTimeout(() => { timers.delete(id); f(); }, ms); timers.add(id); };
// Au démarrage : tous les jeux hors Steam (liste parfois pas encore prête : redemandée).
export function startPlaytimes(tries = 6) {
  let ids: number[] = [];
  try { ids = Array.from(w.appStore.allApps as any[]).filter((o) => o?.app_type === SHORTCUT_TYPE).map((o) => Number(o.appid)); } catch { /* pas prêt */ }
  if (ids.length) read(ids);
  else if (tries > 0) later(() => startPlaytimes(tries - 1), 5000);
}
// Fin d'une partie : Steam écrit le nouveau temps peu après.
export function playtimeAfter(appid: number) {
  let type: unknown;
  try { type = w.appStore.GetAppOverviewByAppID(appid)?.app_type; } catch { /* inconnu */ }
  if (type !== SHORTCUT_TYPE) return;
  for (const ms of [1500, 15000]) later(() => read([appid]), ms);
}
export function stopPlaytimes() { timers.forEach((id) => window.clearTimeout(id)); timers.clear(); }
