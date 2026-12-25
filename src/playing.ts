// Pendant un jeu, les pages de Kumo sont cachées derrière lui : ses vérifications régulières (en-tête,
// styles, pages qui se redessinent) n'ont rien à faire et coûtent un peu de batterie. Elles se mettent
// en veille, et reprennent dès le retour dans Steam.
import { useEffect, useRef, useState } from "react";
import { runningGame } from "./steam";

/* eslint-disable @typescript-eslint/no-explicit-any */
// __kumoPlaying : réglage de test (mesure de l'activité de Kumo comme si un jeu tournait).
// Réponse gardée une seconde : toutes les vérifications de Kumo la demandent, Steam n'est interrogé qu'une fois.
let cache = { at: 0, v: false };
export const playing = (): boolean => {
  const now = Date.now();
  if (now - cache.at > 1000) cache = { at: now, v: !!runningGame() || (window as any).__kumoPlaying === true };
  return cache.v;
};

// Vérification pendant un jeu : rien (0) ou un délai plus long. Le retour dans Steam est repéré
// toutes les 2 secondes, et la tâche tourne aussitôt.
const WATCH_MS = 2000;

// Jeton « propriétaire » : après une mise à jour ou une réinstallation rapide, une ancienne instance de Kumo peut
// rester accrochée. La dernière démarrée réclame le jeton ; les tâches régulières des autres s'arrêtent d'elles-mêmes
// (elles se disputaient le menu toutes les 1,5 s : panneau remonté, sélection perdue).
const ME = `${Date.now()}-${Math.random()}`;
export const claimOwner = () => { (window as any).__kumoOwner = ME; };
export const releaseOwner = () => { if ((window as any).__kumoOwner === ME) delete (window as any).__kumoOwner; };
export const isOwner = (): boolean => { const o = (window as any).__kumoOwner; return !o || o === ME; };

export function every(ms: number, fn: () => void, inGameMs = 0): () => void {
  let id: number | undefined;
  let stopped = false;
  let last = 0;
  const run = () => { last = Date.now(); try { fn(); } catch { /* réessai au prochain tour */ } };
  const tick = () => {
    if (stopped) return;
    if (!isOwner()) { stopped = true; return; } // une instance plus récente de Kumo a pris la main
    const p = playing();
    if (!p) run();
    else if (inGameMs && Date.now() - last >= inGameMs) run();
    id = window.setTimeout(tick, p ? Math.min(WATCH_MS, inGameMs || WATCH_MS) : ms);
  };
  id = window.setTimeout(tick, ms);
  return () => { stopped = true; window.clearTimeout(id); };
}

// Page relue régulièrement, mais redessinée seulement si sa « signature » (ce qu'elle affiche) a changé.
export function useSigTick(ms: number, sig: () => string): void {
  const [, set] = useState(0);
  const last = useRef<string | null>(null);
  const fn = useRef(sig);
  fn.current = sig;
  useEffect(() => {
    const check = () => { let s = ""; try { s = fn.current(); } catch { /* données pas prêtes */ } if (s !== last.current) { last.current = s; set((x) => x + 1); } };
    last.current = (() => { try { return fn.current(); } catch { return ""; } })();
    return every(ms, check);
  }, [ms]);
}

// Page qui se redessine régulièrement (horloge, infos du jeu) : pas pendant un jeu.
export function useTick(ms: number): number {
  const [n, set] = useState(0);
  useEffect(() => {
    const stop = every(ms, () => set((x) => x + 1));
    return stop;
  }, [ms]);
  return n;
}
