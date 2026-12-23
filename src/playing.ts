// Pendant un jeu, les pages de Kumo sont cachées derrière lui : ses vérifications régulières (en-tête,
// styles, pages qui se redessinent) n'ont rien à faire et coûtent un peu de batterie. Elles se mettent
// en veille, et reprennent dès le retour dans Steam.
import { useEffect, useState } from "react";
import { runningGame } from "./steam";

/* eslint-disable @typescript-eslint/no-explicit-any */
// __kumoPlaying : réglage de test (mesure de l'activité de Kumo comme si un jeu tournait).
export const playing = (): boolean => !!runningGame() || (window as any).__kumoPlaying === true;

// Vérification pendant un jeu : rien (0) ou un délai plus long. Le retour dans Steam est repéré
// toutes les 2 secondes, et la tâche tourne aussitôt.
const WATCH_MS = 2000;
export function every(ms: number, fn: () => void, inGameMs = 0): () => void {
  let id: number | undefined;
  let stopped = false;
  let last = 0;
  const run = () => { last = Date.now(); try { fn(); } catch { /* réessai au prochain tour */ } };
  const tick = () => {
    if (stopped) return;
    const p = playing();
    if (!p) run();
    else if (inGameMs && Date.now() - last >= inGameMs) run();
    id = window.setTimeout(tick, p ? Math.min(WATCH_MS, inGameMs || WATCH_MS) : ms);
  };
  id = window.setTimeout(tick, ms);
  return () => { stopped = true; window.clearTimeout(id); };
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
