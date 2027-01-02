// Résumé après la partie : Kumo note le début et la fin de chaque partie (signal de Steam), puis, au retour
// sur ses pages, montre ce qui s'est passé : durée, succès débloqués pendant la partie, captures prises.
// Rien pour une partie de moins d'une minute, ni si le retour arrive plus de 3 minutes après la fin.
import { gameById, Game, watchGhost } from "./library";
import { achPct, achRarity } from "./rarity";
import { stopForGame } from "./music";
import { playtimeAfter, startPlaytimes, stopPlaytimes } from "./playtime";

/* eslint-disable @typescript-eslint/no-explicit-any */
const w = window as any;
const MIN_MS = 60000;
const KEEP_MS = 3 * 60000;

// start / end : heures réelles (succès et captures de la partie) ; played : durée jouée, sans la veille du Deck.
export interface Ended { appid: number; start: number; end: number; played: number; minutesBefore: number }
const running = new Map<number, { start: number; awake: number; minutesBefore: number }>();
// Cette horloge s'arrête quand le Deck est en veille, contrairement à l'heure.
const awake = () => performance.now();
let ended: Ended | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());
export const onSessionEnd = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const endedSession = (): Ended | null => (ended && Date.now() - ended.end < KEEP_MS ? ended : null);
export const dismissSession = () => { ended = null; emit(); };
export const sessionGame = (e: Ended): Game | null => gameById(e.appid);

let sub: any = null;
export function startSessions() {
  if (sub) return;
  startPlaytimes();
  try {
    sub = w.SteamClient.GameSessions.RegisterForAppLifetimeNotifications((n: any) => {
      const appid = Number(n?.unAppID) >>> 0;
      if (!appid) return;
      if (n.bRunning) {
        try { stopForGame(); } catch { /* musique indisponible */ }
        running.set(appid, { start: Date.now(), awake: awake(), minutesBefore: gameById(appid)?.minutes ?? 0 });
        return;
      }
      // Fin du jeu : si Big Picture garde une fenêtre fantôme, on la retire dès que Steam note le jeu fini.
      watchGhost(appid);
      playtimeAfter(appid);
      const s = running.get(appid);
      running.delete(appid);
      const played = s ? awake() - s.awake : 0;
      if (!s || played < MIN_MS) return;
      ended = { appid, start: s.start, end: Date.now(), played, minutesBefore: s.minutesBefore };
      emit();
    });
  } catch { sub = null; }
  // Réglage de test : un résumé sans jouer (window.__kumoSessionTest(appid, minutes)).
  w.__kumoSessionTest = (appid: number, minutes = 72) => {
    const end = Date.now();
    ended = { appid, start: end - minutes * 60000, end, played: minutes * 60000, minutesBefore: Math.max(0, (gameById(appid)?.minutes ?? 0) - minutes) };
    emit();
  };
}
export function stopSessions() {
  stopPlaytimes();
  try { sub?.unregister?.(); } catch { /* déjà parti */ }
  sub = null;
}

// Succès débloqués entre le début et la fin de la partie (jeux Steam), du plus rare au plus courant.
export interface NewAch { name: string; img: string; pct: number | null }
export async function sessionAchievements(e: Ended): Promise<{ list: NewAch[]; done: number; total: number } | null> {
  try {
    const [r, rar]: [any, Record<string, number>] = await Promise.all([
      w.SteamClient?.Apps?.GetMyAchievementsForApp?.(String(e.appid)), achRarity(e.appid)]);
    const j = typeof r === "string" ? JSON.parse(r) : r;
    const all: any[] = j?.data?.rgAchievements ?? [];
    if (!all.length) return null;
    const from = Math.floor(e.start / 1000) - 5;
    const to = Math.ceil(e.end / 1000) + 60;
    const list = all.filter((x) => x.bAchieved && x.rtUnlocked >= from && x.rtUnlocked <= to)
      .map((x) => ({ name: String(x.strName ?? ""), img: String(x.strImage ?? ""), pct: achPct(rar, x) }))
      .sort((a, b) => (a.pct ?? 1000) - (b.pct ?? 1000));
    return { list, done: all.filter((x) => x.bAchieved).length, total: all.length };
  } catch { return null; }
}
