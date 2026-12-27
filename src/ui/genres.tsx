// Icônes de genres : une par genre principal de ScreenScraper et pour les genres de Steam.
// Dessins « genre-<clé> » du jeu « Arcade néon » (iconset.tsx), une couleur par genre.
import { FC } from "react";
import { IconId, iconSvg } from "./iconset";
import { genreArtSvg } from "./genreArt";

const GENRES: Record<string, string> = {
  action: "#E8407F",
  aventure: "#1F8A4A",
  plateforme: "#E8A11A",
  course: "#E8401F",
  sport: "#1FA85A",
  combat: "#C2185B",
  beatemall: "#D84315",
  tir: "#5B3FD6",
  shmup: "#3A63F0",
  lightgun: "#6A4FD8",
  rpg: "#8F3FD6",
  strategie: "#0B6E8E",
  simulation: "#00897B",
  reflexion: "#F2A900",
  puzzle: "#7B5CFF",
  musique: "#E8407F",
  party: "#FF7A00",
  quiz: "#3A63F0",
  cartes: "#C62828",
  societe: "#6D4C41",
  casino: "#2E7D32",
  flipper: "#AD1457",
  chasse: "#558B2F",
  animaux: "#8D6E63",
  educatif: "#1565C0",
  casual: "#00ACC1",
  mmo: "#3949AB",
  compil: "#546E7A",
  adulte: "#B71C1C",
};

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

// Icône en couleur « Autocollant » (maquette AC2) ; à défaut, le dessin « Arcade néon » teinté du genre.
export const GenreIcon: FC<{ k?: string; size?: number }> = ({ k, size = 22 }) => {
  const art = k ? genreArtSvg(k, size) : null;
  if (art) return <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: art }} />;
  const c = k ? GENRES[k] : undefined;
  if (!c) return null;
  return <span style={{ display: "contents", color: c }} dangerouslySetInnerHTML={{ __html: iconSvg(`genre-${k}` as IconId, size) }} />;
};
