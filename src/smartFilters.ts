// Filtres malins de la Bibliothèque (Jamais lancés, Coop / Multi, Courts < 5 h) :
// 100 % locaux et instantanés (données Steam + caches life.json / about.json déjà sur le Deck).
import { callable } from "@decky/api";
import { useEffect, useState } from "react";
import { t } from "./i18n";
import * as L from "./library";

export type SmartFilter = "unplayed" | "coop" | "short";
export interface SmartMeta { life: Record<string, number>; about: Record<string, { coop?: number }> }

const lifeKnown = callable<[], Record<string, number>>("life_known");
const aboutKnown = callable<[], Record<string, { coop?: number }>>("about_known");

const COOP_CATS = new Set([9, 24, 37, 38, 39, 44, 48]);
let mem: SmartMeta = { life: {}, about: {} };
let lastLoad = 0;

export function useSmartMeta(): SmartMeta {
  const [m, setM] = useState<SmartMeta>(mem);
  useEffect(() => {
    if (Date.now() - lastLoad < 15000 && (Object.keys(mem.life).length || Object.keys(mem.about).length)) return;
    let on = true;
    lastLoad = Date.now();
    Promise.all([lifeKnown().catch(() => mem.life), aboutKnown().catch(() => mem.about)]).then(([life, about]) => {
      mem = { life: life ?? {}, about: about ?? {} };
      if (on) setM(mem);
    });
    return () => { on = false; };
  }, []);
  return m;
}

const uid = (g: L.Game) => String(g.appid >>> 0);
export const isUnplayed = (g: L.Game) => g.minutes === 0 && g.lastPlayed === 0;
export const isCoop = (g: L.Game, m: SmartMeta) => {
  const cats: number[] | undefined = g.raw?.store_category;
  if (Array.isArray(cats) && cats.some((c) => COOP_CATS.has(c))) return true;
  return !!m.about[uid(g)]?.coop;
};
export const isShort = (g: L.Game, m: SmartMeta) => {
  const h = m.life[uid(g)] ?? 0;
  return h > 0 && h <= 5;
};

import type { IconId } from "./ui/iconset";

export const SMART_DEFS: { k: SmartFilter; label: string; icon: IconId }[] = [
  { k: "unplayed", label: t("Jamais lancés"), icon: "nouveau" },
  { k: "coop", label: t("Coop / Multi"), icon: "amis" },
  { k: "short", label: t("Courts (< 5 h)"), icon: "duree" },
];

export function matchSmart(g: L.Game, f: SmartFilter, m: SmartMeta): boolean {
  if (f === "unplayed") return isUnplayed(g);
  if (f === "coop") return isCoop(g, m);
  return isShort(g, m);
}

export function smartCounts(games: L.Game[], m: SmartMeta): Record<SmartFilter, number> {
  let unplayed = 0, coop = 0, short = 0;
  for (const g of games) {
    if (isUnplayed(g)) unplayed++;
    if (isCoop(g, m)) coop++;
    if (isShort(g, m)) short++;
  }
  return { unplayed, coop, short };
}

export function applySmart(games: L.Game[], f: SmartFilter | null, m: SmartMeta): L.Game[] {
  return f ? games.filter((g) => matchSmart(g, f, m)) : games;
}
