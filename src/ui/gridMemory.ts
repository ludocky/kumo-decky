// Place dans une liste de jeux (bibliothèque, collection) : en revenant sur la page (après une fiche,
// les illustrations, la musique…), la manette retrouve le jeu qu'elle avait quitté, au lieu du début.
// Une seule place est gardée : changer d'onglet ou de tri repart donc du haut, comme avant.
let mem: { key: string; appid: number } | null = null;
export const gridRecall = (key: string): number | null => (mem?.key === key ? mem.appid : null);
export const gridRemember = (key: string, appid: number) => { mem = { key, appid }; };

// Jaquettes à afficher d'emblée pour que le jeu retrouvé soit dans la liste, avec un peu de suite.
export const gridFirst = (games: { appid: number }[], appid: number | null, first: number, extra: number): number => {
  const i = appid == null ? -1 : games.findIndex((g) => g.appid === appid);
  return i < 0 ? first : Math.max(first, i + extra);
};

// Liste changée (L2/R2, tri, filtre) : si la manette est restée sur une jaquette encore affichée, c'est toujours ce
// jeu que Y doit lancer (Steam n'annonce pas de nouvelle sélection). Sinon, plus de jeu visé.
export const keptSelection = (box: HTMLElement | null, appid: number | null, shown: { appid: number }[]): number | null => {
  const active = box?.ownerDocument.activeElement;
  return appid != null && !!box && !!active && box !== active && box.contains(active) && shown.some((g) => g.appid === appid) ? appid : null;
};

import { isHovering } from "./controls";

// Au retour, Steam pose la manette où il veut (souvent la première jaquette) : on la remet sur le jeu
// retrouvé, quelques fois le temps que la page s'installe, tant que l'utilisateur n'a pas bougé.
export function refocusRecalled(box: HTMLElement | null, moved: () => boolean): () => void {
  const ids = [120, 400, 800, 1400].map((ms) => setTimeout(() => {
    if (!box || moved() || isHovering()) return;
    if ((window as any).FocusNavController?.NavigationSourceSupportsFocus?.Value === false) return;
    const target = box.querySelector<HTMLElement>("[data-kumo-autofocus]");
    const active = box.ownerDocument.activeElement;
    if (target && active !== target) target.focus();
  }, ms));
  return () => ids.forEach(clearTimeout);
}
