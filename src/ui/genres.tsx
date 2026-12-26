// Icônes de genres (maquette Q) : une par genre principal de ScreenScraper et pour les genres de Steam.
// Dessins Kumo (traits arrondis), une couleur par genre.
import { FC, ReactNode } from "react";

const GENRES: Record<string, [string, ReactNode]> = {
  action: ["#E8407F", <><path d="M13 2L5 13h6l-1 9 8-11h-6z"/></>],
  aventure: ["#1F8A4A", <><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></>],
  plateforme: ["#E8A11A", <><rect x="3" y="15" width="7" height="5" rx="1"/><rect x="14" y="10" width="7" height="5" rx="1"/><path d="M6 12c1-4 4-6 8-5"/><path d="M12 5l2 2-2 2"/></>],
  course: ["#E8401F", <><path d="M5 21V4"/><path d="M5 4h13l-2 4 2 4H5"/><path d="M9 4v8M13 4v8M5 8h13"/></>],
  sport: ["#1FA85A", <><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/><path d="M12 3v4M21 10l-5 0M17.5 19l-3-4.5M6.5 19l3-4.5M3 10h5"/></>],
  combat: ["#C2185B", <><path d="M7 11V8a2 2 0 0 1 4 0v3"/><path d="M11 10V7a2 2 0 0 1 4 0v4"/><path d="M15 11V9a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7h-1a6 6 0 0 1-6-6v-2a2 2 0 0 1 2-2h3"/></>],
  beatemall: ["#D84315", <><path d="M4 14l4-8 5 3 4-4 3 3-4 4 3 5-8 4z"/><path d="M9 13l3 1"/></>],
  tir: ["#5B3FD6", <><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></>],
  shmup: ["#3A63F0", <><path d="M12 2l3 7v6l3 3h-12l3-3V9z"/><path d="M10 21h4M12 9v3"/></>],
  lightgun: ["#6A4FD8", <><path d="M3 9h14l3-2v6l-3-1h-4l-2 6H7l1-6H3z"/><path d="M13 12v2"/></>],
  rpg: ["#8F3FD6", <><path d="M14.5 3.5L20 3l-.5 5.5L9 19l-4-4z"/><path d="M6 14l4 4M4 20l2.5-2.5"/></>],
  strategie: ["#0B6E8E", <><path d="M8 21h8M9 21v-3h6v3"/><path d="M9 18l-1-6 4-7 4 7-1 6"/><path d="M10 9h4"/></>],
  simulation: ["#00897B", <><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></>],
  reflexion: ["#F2A900", <><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5.9 1.2.9 2.1h5.2c0-.9.3-1.6.9-2.1A6 6 0 0 0 12 3z"/></>],
  puzzle: ["#7B5CFF", <><path d="M4 8h3.5a2 2 0 1 1 4 0H15v3.5a2 2 0 1 1 0 4V19h-3.5a2 2 0 1 0-4 0H4v-3.5a2 2 0 1 0 0-4z"/></>],
  musique: ["#E8407F", <><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></>],
  party: ["#FF7A00", <><path d="M3 21l5-13 8 8z"/><path d="M14 4l1 2M19 9l2-1M17 3l-1 3M20 13l-2-.5"/></>],
  quiz: ["#3A63F0", <><path d="M4 5h16v11H9l-5 4z"/><path d="M10 9a2 2 0 1 1 3 1.7c-.6.4-1 .8-1 1.6M12 14v.2"/></>],
  cartes: ["#C62828", <><rect x="3" y="6" width="10" height="14" rx="1.5" transform="rotate(-10 8 13)"/><rect x="11" y="4" width="10" height="14" rx="1.5" transform="rotate(8 16 11)"/></>],
  societe: ["#6D4C41", <><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></>],
  casino: ["#2E7D32", <><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></>],
  flipper: ["#AD1457", <><circle cx="12" cy="6" r="3"/><path d="M4 20l7-3M20 20l-7-3"/><path d="M12 9v4"/></>],
  chasse: ["#558B2F", <><path d="M12 3v9a4 4 0 1 1-4-4"/><path d="M12 3l3 2"/></>],
  animaux: ["#8D6E63", <><circle cx="7" cy="8" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="17" cy="8" r="2"/><path d="M8 17c0-3 1.8-5 4-5s4 2 4 5c0 2-2 3-4 2.5C10 20 8 19 8 17z"/></>],
  educatif: ["#1565C0", <><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/><path d="M22 9v6"/></>],
  casual: ["#00ACC1", <><circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.5 2.4 2.2 4 2.2s3-.7 4-2.2"/><path d="M9 9.5v.5M15 9.5v.5"/></>],
  mmo: ["#3949AB", <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></>],
  compil: ["#546E7A", <><rect x="5" y="3" width="14" height="4" rx="1"/><rect x="4" y="9" width="16" height="5" rx="1"/><rect x="3" y="16" width="18" height="5" rx="1"/></>],
  adulte: ["#B71C1C", <><circle cx="12" cy="12" r="9"/><text x="12" y="15.5" textAnchor="middle" fontFamily="'Kumo Fredoka',sans-serif" fontWeight="700" fontSize="9" fill="currentColor" stroke="none">18+</text></>],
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

export const GenreIcon: FC<{ k?: string; size?: number }> = ({ k, size = 17 }) => {
  const g = k ? GENRES[k] : undefined;
  if (!g) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ color: g[0] }} fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {g[1]}
    </svg>
  );
};
