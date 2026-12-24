// Langue des résumés « À propos » (boutique Steam, ScreenScraper, Wikipédia), réglée dans le menu Decky.
// Vide = la langue de Kumo (celle de Steam).
import { callable } from "@decky/api";
import { useEffect, useState } from "react";
import { isFr } from "./i18n";

export const ABOUT_LANGS: [string, string][] = [["fr", "Français"], ["en", "English"], ["de", "Deutsch"], ["es", "Español"],
  ["it", "Italiano"], ["pt", "Português"], ["nl", "Nederlands"], ["ja", "日本語"]];
export const LANG_NAME: Record<string, string> = Object.fromEntries(ABOUT_LANGS);
export const STEAM_L: Record<string, string> = { fr: "french", en: "english", de: "german", es: "spanish", it: "italian", pt: "portuguese", nl: "dutch", ja: "japanese" };

const getLang = callable<[], string>("about_lang_get");
const putLang = callable<[lang: string], string>("about_lang_set");
let chosen = "";
let loaded = false;
const listeners = new Set<(l: string) => void>();

export const aboutLang = (): string => chosen || (isFr ? "fr" : "en");
// Cascade envoyée au backend : la langue choisie, (l'anglais,) puis celle de Steam.
export const langChain = (l: string): string => `${l}|${isFr ? "fr" : "en"}`;
export async function loadAboutLang() {
  try { chosen = (await getLang()) || ""; } catch { chosen = ""; }
  loaded = true;
  listeners.forEach((l) => l(aboutLang()));
}
export async function setAboutLang(l: string) {
  try { chosen = (await putLang(l)) || ""; } catch { /* réglage non gardé */ }
  listeners.forEach((f) => f(aboutLang()));
}
// Langue des résumés, et nouveau rendu quand elle change.
export function useAboutLang(): string {
  const [l, setL] = useState(aboutLang());
  useEffect(() => {
    listeners.add(setL);
    if (!loaded) void loadAboutLang();
    return () => { listeners.delete(setL); };
  }, []);
  return l;
}
