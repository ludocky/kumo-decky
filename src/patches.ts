// Notes de mise à jour récentes (actualités Steam) des jeux installés.
// La pastille « Nouveau patch » reste 7 jours, et disparaît dès que la fiche du jeu a été ouverte.
// L'encadré « Nouveautés » de la fiche reste jusqu'à « Masquer » (ou la fin des 7 jours).
import { callable } from "@decky/api";
import { useEffect, useState } from "react";

export interface Patch { gid: string; title: string; date: number; url: string; lines: string[] }
const news = callable<[appid: number], Patch | null>("patch_news");

const DAYS = 7;
const known = new Map<number, Patch | null>();
// Steam reste parfois ouvert (ou en veille) des jours : chaque jeu est redemandé au bout de 6 h.
const AGAIN_MS = 6 * 3600 * 1000;
const askedAt = new Map<number, number>();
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

// Patchs déjà vus ou masqués : { jeu: "patch@jour" }. Un patch de plus de 7 jours ne s'affiche plus : son souvenir ne sert
// que ce temps-là. (Une limite à 300 jeux oubliait toujours les plus anciens de Steam : leur pastille revenait.)
const readMap = (k: string): Record<string, string> => { try { return JSON.parse(localStorage.getItem(k) || "{}") ?? {}; } catch { return {}; } };
const today = () => Math.floor(Date.now() / 86400000);
const noted = (k: string, appid: number) => String(readMap(k)[appid] ?? "").split("@")[0];
const writeMap = (k: string, appid: number, gid: string) => {
  const m = readMap(k);
  m[appid] = `${gid}@${today()}`;
  for (const x of Object.keys(m)) {
    const day = Number(String(m[x]).split("@")[1]);
    if (!day) m[x] = `${m[x]}@${today()}`; // noté par une version d'avant, sans date
    else if (today() - day > DAYS + 1) delete m[x];
  }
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
      .then((p) => { known.set(appid, p ?? null); askedAt.set(appid, Date.now()); emit(); })
      .catch(() => { /* réseau : on réessaiera à la prochaine visite */ })
      .finally(() => { running--; waiting.delete(appid); pump(); });
  }
}
export function loadPatch(appid: number) {
  if (waiting.has(appid) || !patchesOn()) return;
  if (known.has(appid) && Date.now() - (askedAt.get(appid) ?? 0) < AGAIN_MS) return;
  waiting.add(appid);
  queue.push(appid);
  pump();
}

const fresh = (p: Patch | null | undefined): p is Patch => !!p && Date.now() / 1000 - p.date < DAYS * 86400;
export const patchOf = (appid: number): Patch | null => {
  const p = known.get(appid);
  return patchesOn() && fresh(p) ? p : null;
};
export const showBadge = (appid: number) => { const p = patchOf(appid); return !!p && noted(SEEN, appid) !== p.gid; };
export const showCard = (appid: number) => { const p = patchOf(appid); return !!p && noted(HIDDEN, appid) !== p.gid; };
export const markSeen = (appid: number) => { const p = patchOf(appid); if (p && noted(SEEN, appid) !== p.gid) writeMap(SEEN, appid, p.gid); };
export const hidePatch = (appid: number) => { const p = patchOf(appid); if (p) writeMap(HIDDEN, appid, p.gid); };

// Redessine le composant quand une note arrive ou qu'une pastille change.
export function usePatches() {
  const [, bump] = useState(0);
  useEffect(() => onPatchChange(() => bump((n) => n + 1)), []);
}
