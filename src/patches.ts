// Notes de mise à jour récentes (actualités Steam) des jeux installés.
// La pastille « Nouveau patch » reste 7 jours, et disparaît dès que la fiche du jeu a été ouverte.
// L'encadré « Nouveautés » de la fiche reste jusqu'à « Masquer » (ou la fin des 7 jours).
import { callable } from "@decky/api";
import { useEffect, useState } from "react";

export interface Patch { gid: string; title: string; date: number; url: string; lines: string[] }
const news = callable<[appid: number], Patch | null>("patch_news");

const DAYS = 7;
const known = new Map<number, Patch | null>();
const waiting = new Set<number>();
const queue: number[] = [];
let running = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());
export const onPatchChange = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

// Réglage du menu Decky : pastille et encadré activés par défaut.
const ON_KEY = "kumo:patches";
export const patchesOn = () => { try { return localStorage.getItem(ON_KEY) !== "0"; } catch { return true; } };
export function setPatchesOn(on: boolean) {
  try { localStorage.setItem(ON_KEY, on ? "1" : "0"); } catch { /* stockage indisponible */ }
  emit();
}

const readMap = (k: string): Record<string, string> => { try { return JSON.parse(localStorage.getItem(k) || "{}"); } catch { return {}; } };
const writeMap = (k: string, appid: number, gid: string) => {
  const m = readMap(k);
  m[appid] = gid;
  // On ne garde que les 300 derniers jeux.
  const keys = Object.keys(m);
  if (keys.length > 300) keys.slice(0, keys.length - 300).forEach((x) => delete m[x]);
  try { localStorage.setItem(k, JSON.stringify(m)); } catch { /* stockage indisponible */ }
  emit();
};
const SEEN = "kumo:patch-seen";
const HIDDEN = "kumo:patch-hidden";

// Trois demandes à la fois au plus : la bibliothèque affiche beaucoup de jaquettes d'un coup.
function pump() {
  while (running < 3 && queue.length) {
    const appid = queue.shift()!;
    running++;
    news(appid)
      .then((p) => { known.set(appid, p ?? null); emit(); })
      .catch(() => { /* réseau : on réessaiera à la prochaine visite */ })
      .finally(() => { running--; waiting.delete(appid); pump(); });
  }
}
export function loadPatch(appid: number) {
  if (known.has(appid) || waiting.has(appid) || !patchesOn()) return;
  waiting.add(appid);
  queue.push(appid);
  pump();
}

const fresh = (p: Patch | null | undefined): p is Patch => !!p && Date.now() / 1000 - p.date < DAYS * 86400;
export const patchOf = (appid: number): Patch | null => {
  const p = known.get(appid);
  return patchesOn() && fresh(p) ? p : null;
};
export const showBadge = (appid: number) => { const p = patchOf(appid); return !!p && readMap(SEEN)[appid] !== p.gid; };
export const showCard = (appid: number) => { const p = patchOf(appid); return !!p && readMap(HIDDEN)[appid] !== p.gid; };
export const markSeen = (appid: number) => { const p = patchOf(appid); if (p && readMap(SEEN)[appid] !== p.gid) writeMap(SEEN, appid, p.gid); };
export const hidePatch = (appid: number) => { const p = patchOf(appid); if (p) writeMap(HIDDEN, appid, p.gid); };

// Redessine le composant quand une note arrive ou qu'une pastille change.
export function usePatches() {
  const [, bump] = useState(0);
  useEffect(() => onPatchChange(() => bump((n) => n + 1)), []);
}
