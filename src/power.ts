// Autonomie par jeu : chaque minute d'une partie sur batterie, Kumo note la puissance consommée
// (le calcul et le stockage sont dans le backend). L'accueil en tire le temps de jeu restant.
import { callable } from "@decky/api";
import { useEffect, useState } from "react";
import * as S from "./steam";

export interface PowerEstimate { battery: boolean; samples?: number; watts?: number; minutes?: number }
const sample = callable<[appid: number], { ok: boolean }>("power_sample");
const estimate = callable<[appid: number], PowerEstimate>("power_estimate");

let timer: ReturnType<typeof setInterval> | null = null;
export function startPower() {
  if (timer) return;
  timer = setInterval(() => {
    const b = S.battery();
    if (!b.present || b.charging) return;
    const g = S.runningGame();
    if (g) sample(g.appid).catch(() => { /* backend occupé : la minute suivante comptera */ });
  }, 60_000);
}
export function stopPower() {
  if (timer) clearInterval(timer);
  timer = null;
}

// Estimation pour un jeu, relue chaque minute (la charge baisse, la moyenne bouge).
export function usePowerEstimate(appid: number | undefined): PowerEstimate | null {
  const [e, setE] = useState<PowerEstimate | null>(null);
  useEffect(() => {
    setE(null);
    if (!appid) return;
    let live = true;
    const load = () => estimate(appid).then((r) => { if (live) setE(r); }).catch(() => { /* rien à afficher */ });
    load();
    const id = setInterval(load, 60_000);
    return () => { live = false; clearInterval(id); };
  }, [appid]);
  return e;
}
