// Icônes de genres : une par genre principal de ScreenScraper et pour les genres de Steam.
import { FC } from "react";
import { genreArtSvg } from "./genreArt";

// Genre principal → icône. ScreenScraper : nom anglais du genre principal (« Sports / Skiing » → sport).
const SS_EN: [RegExp, string][] = [
  [/beat.?em|brawler/i, "beatemall"], [/fighting/i, "combat"], [/shoot.?em/i, "shmup"], [/lightgun/i, "lightgun"], [/shooter|fps/i, "tir"],
  [/platform/i, "plateforme"], [/racing|driving/i, "course"], [/sports? with animals/i, "animaux"], [/sport/i, "sport"], [/role|rpg/i, "rpg"],
  [/strategy/i, "strategie"], [/simulation/i, "simulation"], [/thinking/i, "reflexion"], [/puzzle/i, "puzzle"], [/music|danc/i, "musique"],
  [/party/i, "party"], [/quiz/i, "quiz"], [/card/i, "cartes"], [/board/i, "societe"], [/casino/i, "casino"], [/pinball/i, "flipper"],
  [/hunting|fishing/i, "chasse"], [/educat/i, "educatif"], [/casual/i, "casual"], [/compilation/i, "compil"], [/adult/i, "adulte"],
  [/adventure/i, "aventure"], [/action/i, "action"], [/massively|mmo/i, "mmo"],
];
export const genreKeyFromEn = (en?: string): string => {
  const main = (en ?? "").split("/")[0];
  return SS_EN.find(([re]) => re.test(main))?.[1] ?? "";
};
// Genres de la boutique Steam (identifiants) ; Indépendant, Free-to-play, Accès anticipé… ne sont pas des genres.
export const STEAM_GENRE: Record<number, string> = { 1: "action", 2: "strategie", 3: "rpg", 4: "casual", 9: "course", 18: "sport", 25: "aventure", 28: "simulation", 29: "mmo" };

// Icône en couleur « Autocollant » (maquette AC2).
export const GenreIcon: FC<{ k?: string; size?: number }> = ({ k, size = 22 }) => {
  const art = k ? genreArtSvg(k, size) : null;
  return art ? <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: art }} /> : null;
};
