// Rareté des succès Steam : pourcentage mondial de joueurs qui ont chaque succès. Steam ne le donne (flAchieved)
// qu'après l'ouverture de sa propre page de succès et renvoie 0 sinon ; Kumo le demande à l'API publique de Steam
// par le backend (gardé 7 jours sur le Deck, et en mémoire pour la session).
import { callable } from "@decky/api";

/* eslint-disable @typescript-eslint/no-explicit-any */
const get = callable<[appid: number], Record<string, number>>("ach_rarity");
const mem = new Map<number, Promise<Record<string, number>>>();

export function achRarity(appid: number): Promise<Record<string, number>> {
  let p = mem.get(appid);
  if (!p) {
    p = get(appid).then((r) => r ?? {}).catch(() => ({}));
    mem.set(appid, p);
    // Réponse vide (hors ligne, jeu sans succès publics) : redemandée la prochaine fois.
    p.then((r) => { if (!Object.keys(r).length) mem.delete(appid); });
  }
  return p;
}

// Pourcentage d'un succès : celui de l'API publique, sinon celui de Steam s'il est connu ; null si inconnu
// (la rareté est alors masquée plutôt qu'affichée à 0 %).
export function achPct(r: Record<string, number>, x: any): number | null {
  const v = r[String(x?.strID ?? "")];
  if (typeof v === "number" && isFinite(v)) return v;
  const f = Number(x?.flAchieved);
  return f > 0 ? f : null;
}
