// Minuteur de veille (tuile Alimentation de l'accueil TV) : 30 min, 1 h ou 2 h, puis le Deck s'endort, même pendant
// un jeu. Une bulle prévient une minute avant. Rien n'est gardé au redémarrage de Steam.
import { toaster } from "@decky/api";
import { t } from "./i18n";

/* eslint-disable @typescript-eslint/no-explicit-any */
export const SLEEP_STEPS = [0, 30, 60, 120];
const TICK = 10_000;
let end = 0, step = 0, last = 0, warned = false;
let timer: number | undefined;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());

export const suspendNow = () => { try { (window as any).SteamClient.System.SuspendPC(); } catch { /* Steam trop ancien */ } };
export const sleepStep = () => step;
/** Minutes restantes (au moins 1), 0 sans minuteur. */
export const sleepLeft = () => (end ? Math.max(1, Math.ceil((end - Date.now()) / 60_000)) : 0);
export const onSleepChange = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

export function setSleep(min: number) {
  window.clearInterval(timer);
  timer = undefined;
  step = min; end = min ? Date.now() + min * 60_000 : 0; warned = false; last = Date.now();
  if (min) timer = window.setInterval(tick, TICK);
  tell();
}
function tick() {
  const now = Date.now(), gap = now - last;
  last = now;
  // Le Deck a dormi entre-temps : il ne doit pas se rendormir au réveil.
  if (gap > 150_000) return setSleep(0);
  if (now >= end) { setSleep(0); suspendNow(); return; }
  if (!warned && end - now <= 60_000) {
    warned = true;
    toaster.toast({ title: t("Kumo · Veille dans une minute"), body: t("Pour annuler : accueil, tuile Alimentation, touche X, Minuteur.") });
  }
  tell();
}
