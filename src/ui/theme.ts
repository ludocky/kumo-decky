// Apparence de Kumo : « Clair » (par défaut) ou « Sombre ». Le choix est gardé dans le stockage local
// et posé sur chaque fenêtre où Kumo s'affiche (attribut data-kumo-theme sur <html>).
import { useEffect, useState } from "react";

export type Theme = "light" | "dark";
const KEY = "kumo:theme";
const listeners = new Set<(t: Theme) => void>();
const docs = new Set<Document>();
let current: Theme = (() => {
  try { return localStorage.getItem(KEY) === "dark" ? "dark" : "light"; } catch { return "light"; }
})();

// Filtre chaud de Kumo : pour les écrans où le mode nuit de Steam ne marche pas (TV sans gestion
// des couleurs). Un voile ambré léger posé sur l'interface (pas sur les jeux).
const NIGHT_KEY = "kumo:night";
let night = (() => { try { return localStorage.getItem(NIGHT_KEY) === "1"; } catch { return false; } })();
export const NIGHT_CSS = `html[data-kumo-night]::after{content:"";position:fixed;inset:0;pointer-events:none;z-index:2147483647;background:rgb(255,222,190);mix-blend-mode:multiply}`;
// Volets (panneau Kumo, volet de droite) : le voile épouse la forme du volet (coins arrondis), au lieu de
// couvrir toute la fenêtre — sinon les coins vides et la colonne d'un pixel au bord se teintent de beige.
export const nightOn = (root: string) => `html[data-kumo-night]::after{display:none}
html[data-kumo-night] ${root}::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:2147483647;background:rgb(255,222,190);mix-blend-mode:multiply}`;

export type KumoStyle = "classic" | "cinema";
const STYLE_KEY = "kumo:style";
const styleListeners = new Set<(s: KumoStyle) => void>();
let currentStyle: KumoStyle = (() => {
  try { return localStorage.getItem(STYLE_KEY) === "cinema" ? "cinema" : "classic"; } catch { return "classic"; }
})();

const effectiveTheme = (): Theme => (currentStyle === "cinema" ? "dark" : current);

const paint = (d: Document) => {
  try {
    d.documentElement.setAttribute("data-kumo-theme", effectiveTheme());
    d.documentElement.setAttribute("data-kumo-style", currentStyle);
    d.documentElement.toggleAttribute("data-kumo-night", night);
  } catch { /* fenêtre fermée */ }
};
export const getKumoStyle = (): KumoStyle => currentStyle;
export function setKumoStyle(s: KumoStyle) {
  currentStyle = s;
  try { localStorage.setItem(STYLE_KEY, s); } catch { /* stockage indisponible */ }
  docs.forEach((d) => (d.defaultView ? paint(d) : docs.delete(d)));
  styleListeners.forEach((l) => l(s));
  listeners.forEach((l) => l(effectiveTheme()));
}
export function useKumoStyle(): KumoStyle {
  const [s, set] = useState(currentStyle);
  useEffect(() => { styleListeners.add(set); set(currentStyle); return () => { styleListeners.delete(set); }; }, []);
  return s;
}
export const getKumoNight = () => night;
export function setKumoNight(on: boolean) {
  night = on;
  try { localStorage.setItem(NIGHT_KEY, on ? "1" : "0"); } catch { /* stockage indisponible */ }
  docs.forEach((d) => (d.defaultView ? paint(d) : docs.delete(d)));
  listeners.forEach((l) => l(effectiveTheme()));
}

export function setTheme(t: Theme) {
  current = t;
  try { localStorage.setItem(KEY, t); } catch { /* stockage indisponible */ }
  // Passer explicitement sur « Clair » revient au style Classique (Cinéma est toujours sombre).
  if (t === "light" && currentStyle === "cinema") {
    currentStyle = "classic";
    try { localStorage.setItem(STYLE_KEY, "classic"); } catch { /* stockage indisponible */ }
    styleListeners.forEach((l) => l("classic"));
  }
  docs.forEach((d) => (d.defaultView ? paint(d) : docs.delete(d)));
  listeners.forEach((l) => l(effectiveTheme()));
}
// Fenêtre où Kumo dessine : elle suit l'apparence choisie.
export function themeDoc(d: Document | null | undefined) {
  if (!d) return;
  docs.add(d);
  if (d.documentElement.getAttribute("data-kumo-theme") !== effectiveTheme() || d.documentElement.getAttribute("data-kumo-style") !== currentStyle || d.documentElement.hasAttribute("data-kumo-night") !== night) paint(d);
}
export function unthemeDoc(d: Document | null | undefined) {
  if (!d) return;
  docs.delete(d);
  d.documentElement.removeAttribute("data-kumo-theme");
  d.documentElement.removeAttribute("data-kumo-style");
  d.documentElement.removeAttribute("data-kumo-night");
}
export function useTheme(): Theme {
  const [t, set] = useState(effectiveTheme);
  useEffect(() => { listeners.add(set); set(effectiveTheme()); return () => { listeners.delete(set); }; }, []);
  return t;
}

// Légende des icônes des jaquettes dans la barre du bas (activée par défaut, désactivable dans Decky).
const LEGEND_KEY = "kumo:legend";
const legendListeners = new Set<(on: boolean) => void>();
let legendVisible = (() => { try { return localStorage.getItem(LEGEND_KEY) !== "0"; } catch { return true; } })();
export const legendOn = () => legendVisible;
export function setLegendOn(on: boolean) {
  legendVisible = on;
  try { localStorage.setItem(LEGEND_KEY, on ? "1" : "0"); } catch { /* stockage indisponible */ }
  legendListeners.forEach((l) => l(on));
}
export function useLegendOn(): boolean {
  const [on, set] = useState(legendVisible);
  useEffect(() => { legendListeners.add(set); set(legendVisible); return () => { legendListeners.delete(set); }; }, []);
  return on;
}
// Réglages de test : changer d'apparence sans passer par le menu.
(window as any).__kumoTheme = (t: Theme) => setTheme(t === "dark" ? "dark" : "light");
(window as any).__kumoStyle = (s: KumoStyle) => setKumoStyle(s === "cinema" ? "cinema" : "classic");
