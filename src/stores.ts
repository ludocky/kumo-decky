// Boutique ou lanceur d'origine de chaque jeu (Steam, Epic, GOG, Amazon…), pour le logo dans le coin
// des jaquettes, et état « installé » réel des jeux ajoutés par Unifideck (Steam croit toujours
// qu'un raccourci est installé).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { t } from "./i18n";
import { callable } from "@decky/api";
import { every } from "./playing";
import {
  siBattledotnet, siEa, siEpicgames, siGamejolt, siGogdotcom, siHumblebundle, siItchdotio, siLegacygames,
  siLutris, siNvidia, siRockstargames, siSteam, siUbisoft, siAmazongames,
  siRetroarch, siNintendo, siNintendo3ds, siNintendods, siNintendogamecube, siNintendoswitch, siWii, siWiiu,
  siPlaystation, siPlaystation2, siPlaystation3, siPlaystation4, siPlaystationvita, siSega, siAtari, siCommodore,
} from "simple-icons";

const w = window as any;
const SHORTCUT_TYPE = 1073741824;

export type StoreId =
  | "steam" | "epic" | "gog" | "amazon" | "ubisoft" | "ea" | "battlenet" | "itch" | "rockstar" | "humble"
  | "legacy" | "gamejolt" | "xbox" | "geforcenow" | "lutris" | "emu"
  // Jeux émulés : la console (d'après le dossier roms/<console> d'EmuDeck, sinon d'après l'émulateur),
  // avec le logo de sa marque quand il existe, ou un dessin Kumo.
  | ConsoleId;
export type ConsoleId =
  | "nes" | "snes" | "n64" | "gb" | "gba" | "gc" | "wii" | "wiiu" | "switch" | "nds" | "n3ds" | "nintendo"
  | "psx" | "ps2" | "ps3" | "ps4" | "psp" | "psvita" | "xboxog" | "xbox360" | "megadrive" | "saturn" | "dreamcast"
  | "neogeo" | "pcengine" | "atari" | "commodore" | "arcade" | "dos" | "retroarch";

// inner : dessin SVG complet (lettres…) à la place du tracé, en currentColor.
export interface StoreInfo { label: string; path: string; fg: string; bg?: string; viewBox?: string; evenodd?: boolean; inner?: string }

// Logos : Simple Icons (CC0) ; Xbox et émulation dessinés pour Kumo.
const XBOX = "M12 2.2a9.8 9.8 0 0 0-6.3 2.3c1.7-.6 4.3 1 6.3 2.6 2-1.6 4.6-3.2 6.3-2.6A9.8 9.8 0 0 0 12 2.2zM4.6 5.6A9.8 9.8 0 0 0 5 18.6c-.8-2.6 2.3-6.8 4.6-9.3C7.2 6.9 5.6 5.5 4.6 5.6zm14.8 0c-1 0-2.6 1.3-5 3.7 2.3 2.5 5.4 6.7 4.6 9.3a9.8 9.8 0 0 0 .4-13zM12 11.3c-2.6 2.5-5.6 6.4-5.1 8.3a9.8 9.8 0 0 0 10.2 0c.5-1.9-2.5-5.8-5.1-8.3z";
// Borne d'arcade (manche à balai et deux boutons), disquette, cartouche de jeu.
const ARCADE = "M12 2a3.2 3.2 0 1 1 0 6.4A3.2 3.2 0 0 1 12 2zM10.9 8.4h2.2V14h-2.2zM4.5 14h15a2 2 0 0 1 2 2v3.5a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V16a2 2 0 0 1 2-2zm12.5 2.6a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3zm-3.4 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3z";
const FLOPPY = "M5 3h12l3.5 3.5V19a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2.5 0v5.5h8V3zm5 1.2v3.1h1.8V4.2zM7 13v8h10v-8z";
const CARTRIDGE = "M6 2h12a2 2 0 0 1 2 2v14.5l-1.5 1.5V22h-13v-2L4 18.5V4a2 2 0 0 1 2-2zm2 3v7h8V5zm0 12.5V20h1.4v-2.5zm3.3 0V20h1.4v-2.5zm3.3 0V20H16v-2.5z";
// Manettes et consoles dessinées pour Kumo (pas de logo libre pour ces machines).
const NES = "M2 8h20a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zm3 2.3v1.6H3.4v1.6H5v1.6h1.6v-1.6h1.6v-1.6H6.6v-1.6zm12.2 1.9a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm3.3 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z";
export const SNES = "M6.5 7h11a5 5 0 0 1 0 10h-11a5 5 0 0 1 0-10zM6 9.6v1.6H4.4v1.6H6v1.6h1.6v-1.6h1.6v-1.6H7.6V9.6zm11.5-.4a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm-2.2 2.2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm4.4 0a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm-2.2 2.2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z";
const N64 = "M4 7h16a2.5 2.5 0 0 1 2.4 3.2l-2.6 9a1.6 1.6 0 0 1-3 .1L15 14h-1.4l-.6 7a1 1 0 0 1-2 0l-.6-7H9l-1.8 5.3a1.6 1.6 0 0 1-3-.1l-2.6-9A2.5 2.5 0 0 1 4 7zm2 2.4v1.4H4.6v1.4H6v1.4h1.4v-1.4h1.4v-1.4H7.4V9.4zm11.6.2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z";
const GB = "M6 2h12a2 2 0 0 1 2 2v14.5A3.5 3.5 0 0 1 16.5 22H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1.5 2.5v7h9v-7zm.7 10.4v1.4H6.8v1.4h1.4v1.4h1.4v-1.4H11v-1.4H9.6v-1.4zm8.3.3a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm-2.3 1.6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z";
const GBA = "M5 6h14c2.5 0 4 1.6 4 3.5v5c0 1.9-1.5 3.5-4 3.5H5c-2.5 0-4-1.6-4-3.5v-5C1 7.6 2.5 6 5 6zm3 2.3v7.4h8V8.3zm-3.4 2v1.3H3.3v1.4h1.3v1.3H6v-1.3h1.3v-1.4H6v-1.3zm14 .2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm-1.8 2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z";
// Neo Geo : disque plein, « NEO » au-dessus de « GEO » en lettres découpées (dessin Kumo d'après le logo).
const NEOGEO = '<mask id="kp-neogeo-m"><rect width="24" height="24" fill="#fff"/>' +
  '<text x="12" y="11.3" text-anchor="middle" font-family="Kumo Fredoka, Fredoka, sans-serif" font-weight="700" font-size="7.6" letter-spacing="-0.2" fill="#000">NEO</text>' +
  '<text x="12" y="18.7" text-anchor="middle" font-family="Kumo Fredoka, Fredoka, sans-serif" font-weight="700" font-size="7.6" letter-spacing="-0.2" fill="#000">GEO</text></mask>' +
  '<circle cx="12" cy="12" r="11.2" fill="currentColor" mask="url(#kp-neogeo-m)"/>';
// PSP : le logo en lignes brisées, en traits épais pour rester lisible dans un rond (dessin Kumo).
const PSP = '<path d="M2 9.3H8.1V11.8H2.1V14.7M8.3 14.4H11.5V9.3H14.8M15.8 9.3H21.9V11.8H15.9V14.7" fill="none" stroke="currentColor" stroke-width="1.35"/>';
const HUCARD = "M4 5h16a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 4 5zm2 3v8h7V8zm9 1v1.4h4V9zm0 2.8v1.4h4v-1.4zm0 2.8V16h4v-1.4z";

export const STORES: Record<StoreId, StoreInfo> = {
  steam: { label: "Steam", path: siSteam.path, fg: "#1B2838" },
  epic: { label: "Epic Games", path: siEpicgames.path, fg: "#2A2A2A" },
  gog: { label: "GOG", path: siGogdotcom.path, fg: "#86328A" },
  amazon: { label: "Amazon Games", path: siAmazongames.path, fg: "#E88B00" },
  ubisoft: { label: "Ubisoft", path: siUbisoft.path, fg: "#1F5BFF" },
  ea: { label: "EA", path: siEa.path, fg: "#F33A3A" },
  battlenet: { label: "Battle.net", path: siBattledotnet.path, fg: "#148EFF" },
  itch: { label: "itch.io", path: siItchdotio.path, fg: "#FA5C5C" },
  rockstar: { label: "Rockstar Games", path: siRockstargames.path, fg: "#111", bg: "#FCAF17" },
  humble: { label: "Humble", path: siHumblebundle.path, fg: "#CC2929" },
  legacy: { label: "Legacy Games", path: siLegacygames.path, fg: "#144B9E" },
  gamejolt: { label: "Game Jolt", path: siGamejolt.path, fg: "#CCFF00", bg: "#1A1A1A" },
  xbox: { label: "Xbox", path: XBOX, fg: "#107C10" },
  geforcenow: { label: "GeForce NOW", path: siNvidia.path, fg: "#76B900" },
  lutris: { label: "Lutris", path: siLutris.path, fg: "#E88B00" },
  emu: { label: t("Émulation"), path: CARTRIDGE, fg: "#6C4CF1", evenodd: true },
  nes: { label: "NES", path: NES, fg: "#E60012", evenodd: true },
  snes: { label: "Super Nintendo", path: SNES, fg: "#5A4DB2", evenodd: true },
  n64: { label: "Nintendo 64", path: N64, fg: "#E60012", evenodd: true },
  gb: { label: "Game Boy", path: GB, fg: "#5A6B2E", evenodd: true },
  gba: { label: "Game Boy Advance", path: GBA, fg: "#4A3FB0", evenodd: true },
  gc: { label: "Nintendo GameCube", path: siNintendogamecube.path, fg: "#6A5FBB" },
  wii: { label: "Wii", path: siWii.path, fg: "#34BEED" },
  wiiu: { label: "Wii U", path: siWiiu.path, fg: "#009AC7" },
  switch: { label: "Nintendo Switch", path: siNintendoswitch.path, fg: "#E60012" },
  nds: { label: "Nintendo DS", path: siNintendods.path, fg: "#D12228" },
  n3ds: { label: "Nintendo 3DS", path: siNintendo3ds.path, fg: "#D12228" },
  nintendo: { label: "Nintendo", path: siNintendo.path, fg: "#E60012" },
  psx: { label: "PlayStation", path: siPlaystation.path, fg: "#003791" },
  ps2: { label: "PlayStation 2", path: siPlaystation2.path, fg: "#003791" },
  ps3: { label: "PlayStation 3", path: siPlaystation3.path, fg: "#003791" },
  ps4: { label: "PlayStation 4", path: siPlaystation4.path, fg: "#003791" },
  psp: { label: "PSP", path: "", inner: PSP, fg: "#003791" },
  psvita: { label: "PS Vita", path: siPlaystationvita.path, fg: "#003791" },
  xboxog: { label: "Xbox", path: XBOX, fg: "#107C10" },
  xbox360: { label: "Xbox 360", path: XBOX, fg: "#107C10" },
  megadrive: { label: "Mega Drive", path: siSega.path, fg: "#0089CF" },
  saturn: { label: "Saturn", path: siSega.path, fg: "#0089CF" },
  dreamcast: { label: "Dreamcast", path: siSega.path, fg: "#0089CF" },
  neogeo: { label: "Neo Geo", path: "", inner: NEOGEO, fg: "#1E2A6B" },
  pcengine: { label: "PC Engine", path: HUCARD, fg: "#F08C00", evenodd: true },
  atari: { label: "Atari", path: siAtari.path, fg: "#E4202E" },
  commodore: { label: "Commodore", path: siCommodore.path, fg: "#1E2A4A" },
  arcade: { label: t("Arcade"), path: ARCADE, fg: "#E8407F", evenodd: true },
  dos: { label: "DOS", path: FLOPPY, fg: "#2A1F3D", evenodd: true },
  retroarch: { label: "RetroArch", path: siRetroarch.path, fg: "#2A1F3D" },
};

// Préfixes « boutique:identifiant » (Unifideck, Junk Store…) et lanceurs Heroic.
const PREFIX: Record<string, StoreId> = {
  steam: "steam", epic: "epic", legendary: "epic", egs: "epic", gog: "gog", amazon: "amazon", nile: "amazon",
  prime: "amazon", ubisoft: "ubisoft", uplay: "ubisoft", ea: "ea", origin: "ea", battlenet: "battlenet",
  "battle.net": "battlenet", blizzard: "battlenet", itch: "itch", itchio: "itch", rockstar: "rockstar",
  humble: "humble", legacy: "legacy", microsoft: "xbox", xbox: "xbox", gamepass: "xbox", msstore: "xbox",
};

// Lanceurs reconnus dans l'exécutable ou les options (NonSteamLaunchers, raccourcis faits à la main…).
const RULES: [RegExp, StoreId][] = [
  [/epicgameslauncher|com\.epicgames\.launcher|legendary/i, "epic"],
  [/galaxyclient|goggalaxy|gog galaxy|gogdl|minigalaxy/i, "gog"],
  [/amazon games|amazon-games:|\bnile\b/i, "amazon"],
  [/ubisoftconnect|ubisoft game launcher|uplay|upc\.exe/i, "ubisoft"],
  [/eadesktop|ea desktop|electronic arts|origin2?:\/\/|\borigin\.exe/i, "ea"],
  [/battle\.net|battlenet:|blizzard/i, "battlenet"],
  [/itch\.io|\/itch\b|itch-setup|butler/i, "itch"],
  [/rockstar games|rockstar launcher|rgsc/i, "rockstar"],
  [/humble app|humblebundle/i, "humble"],
  [/legacy games/i, "legacy"],
  [/gamejolt|game jolt/i, "gamejolt"],
  [/geforce ?now|geforcenow|play\.geforcenow/i, "geforcenow"],
  [/xbox\.com\/play|xcloud|ms-xbl|xbox app|gamingservices/i, "xbox"],
  [/lutris:|net\.lutris/i, "lutris"],
];
// Émulateurs : console émulée par défaut (si le jeu n'est pas rangé dans un dossier roms/<console>) et nom
// affiché sur la fiche. Du plus précis au plus général (RetroArch passe avant : ses cœurs portent le nom des consoles).
const EMULATORS: [RegExp, ConsoleId, string][] = [
  [/retroarch|libretro/i, "retroarch", "RetroArch"],
  [/primehack/i, "wii", "PrimeHack"],
  [/dolphin/i, "gc", "Dolphin"],
  [/cemu/i, "wiiu", "Cemu"],
  [/ryujinx/i, "switch", "Ryujinx"], [/citron/i, "switch", "Citron"], [/eden-|\beden\b/i, "switch", "Eden"], [/lichii/i, "switch", "Lichii"],
  [/kenji-?nx/i, "switch", "Kenji-NX"], [/yuzu|sudachi|suyu/i, "switch", "Yuzu"],
  [/pcsx2/i, "ps2", "PCSX2"],
  [/rpcs3/i, "ps3", "RPCS3"],
  [/shadps4|\/CUSA\d{5}\//i, "ps4", "shadPS4"], // CUSA00000 : numéro des jeux PS4
  [/ppsspp/i, "psp", "PPSSPP"],
  [/vita3k/i, "psvita", "Vita3K"],
  [/duckstation/i, "psx", "DuckStation"], [/swanstation|mednafen|pcsx-?rearmed/i, "psx", "PlayStation"],
  [/azahar/i, "n3ds", "Azahar"], [/lime3ds/i, "n3ds", "Lime3DS"], [/citra/i, "n3ds", "Citra"],
  [/melonds/i, "nds", "melonDS"], [/desmume/i, "nds", "DeSmuME"],
  [/flycast/i, "dreamcast", "Flycast"], [/redream/i, "dreamcast", "Redream"],
  [/xenia/i, "xbox360", "Xenia"], [/xemu/i, "xboxog", "xemu"],
  [/mgba/i, "gba", "mGBA"], [/snes9x|bsnes/i, "snes", "Snes9x"], [/nestopia|mesen/i, "nes", "Mesen"], [/mupen|simple64/i, "n64", "Mupen64"], [/ares\b/i, "nintendo", "ares"],
  [/teknoparrot/i, "arcade", "TeknoParrot"], [/\bmame\b/i, "arcade", "MAME"], [/fbneo|finalburn/i, "arcade", "FinalBurn Neo"], [/supermodel/i, "arcade", "Supermodel"],
  [/dosbox/i, "dos", "DOSBox"], [/scummvm/i, "dos", "ScummVM"],
];
// Dossier de jeux d'émulation (…/roms/<console>/…, noms d'EmuDeck et ES-DE) : il dit la console, avant l'émulateur.
const ROM_DIRS: [RegExp, ConsoleId][] = [
  [/^(nes|famicom|fds)$/, "nes"], [/^(snes|sfc|snesna|satellaview|sufami)$/, "snes"], [/^(n64|n64dd)$/, "n64"], [/^(gb|gbc)$/, "gb"], [/^gba$/, "gba"],
  [/^(gc|gamecube|ngc)$/, "gc"], [/^wii$/, "wii"], [/^wiiu$/, "wiiu"], [/^switch2?$/, "switch"], [/^nds$/, "nds"], [/^(n3ds|3ds)$/, "n3ds"],
  [/^(virtualboy|pokemini|nintendo)$/, "nintendo"],
  [/^(psx|ps1|playstation)$/, "psx"], [/^ps2$/, "ps2"], [/^ps3$/, "ps3"], [/^ps4$/, "ps4"], [/^psp$/, "psp"], [/^psvita$/, "psvita"],
  [/^xbox$/, "xboxog"], [/^xbox360$/, "xbox360"],
  [/^(genesis|megadrive|megacd|segacd|sega32x|mastersystem|gamegear|sg-1000)$/, "megadrive"], [/^saturn$/, "saturn"],
  [/^(dreamcast|dc|naomi2?|atomiswave)$/, "dreamcast"], [/^(neogeo|neogeocd|neogeocdjp)$/, "neogeo"],
  [/^(pcengine|pcenginecd|tg16|tg-cd|supergrafx)$/, "pcengine"], [/^(atari\w*|lynx|jaguar)$/, "atari"], [/^(c64|amiga\w*|vic20|c16|cdtv)$/, "commodore"],
  [/^(arcade|mame|fbneo|teknoparrot|model2|model3|cps[123]?|daphne)$/, "arcade"], [/^(dos|pc|scummvm)$/, "dos"],
];
// Nom complet de quelques machines rangées sous la même icône.
const DIR_NAMES: Record<string, string> = {
  famicom: "Famicom", fds: "Famicom Disk System", gbc: "Game Boy Color", mastersystem: "Master System", gamegear: "Game Gear",
  segacd: "Mega-CD", megacd: "Mega-CD", sega32x: "32X", naomi: "NAOMI", naomi2: "NAOMI 2", atomiswave: "Atomiswave", switch2: "Nintendo Switch 2",
  atari2600: "Atari 2600", atari5200: "Atari 5200", atari7800: "Atari 7800", lynx: "Atari Lynx", jaguar: "Atari Jaguar", atarist: "Atari ST",
  c64: "Commodore 64", amiga: "Amiga", amiga1200: "Amiga 1200", amigacd32: "Amiga CD32", virtualboy: "Virtual Boy", pokemini: "Pokémon Mini",
  pcenginecd: "PC Engine CD", tg16: "TurboGrafx-16", supergrafx: "SuperGrafx", neogeocd: "Neo Geo CD", scummvm: "ScummVM",
};
const FRONTENDS = /es-de|emulationstation|retrodeck|emudeck|pegasus-fe|steam-rom-manager/i;
const GENERIC_EMU = /\/emulation\/|emudeck|retrodeck|es-de|emulationstation|\/roms\//i;

interface Source { store: StoreId | null; installed?: boolean; emulator?: string; folder?: string; frontend?: boolean }
const sources = new Map<number, Source>();
let shortcuts: Record<string, [string, string]> = {};
const unifi = new Map<number, { store: string; installed: boolean }>();
const listeners = new Set<() => void>();
export const onSourcesChange = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

function classify(appid: number): Source {
  const u = unifi.get(appid);
  if (u) return { store: PREFIX[u.store.toLowerCase()] ?? null, installed: u.installed };
  const sc = shortcuts[String(appid)];
  if (!sc) return { store: null };
  const [exe, opts] = sc;
  const heroic = /heroic:\/\/launch[^"]*runner=(\w+)/i.exec(opts);
  if (heroic) return { store: PREFIX[heroic[1].toLowerCase()] ?? null };
  const pre = /^\s*([a-z.]+):[^/\s]/i.exec(opts);
  if (pre && PREFIX[pre[1].toLowerCase()] && /launcher|junk|store/i.test(exe)) return { store: PREFIX[pre[1].toLowerCase()] };
  const all = `${exe} ${opts}`;
  for (const [re, id] of RULES) if (re.test(all)) return { store: id };
  // Jeu émulé : le dossier roms/<console> d'abord (un jeu Wii lancé par Dolphin est un jeu Wii), puis l'émulateur.
  const emu = EMULATORS.find(([re]) => re.test(all));
  const dir = /\/roms\/([^/"]+)\//i.exec(all)?.[1]?.toLowerCase();
  // Dossiers d'EmuDeck sans jeux (services en streaming, Remote Play, applications) : pas des jeux émulés.
  if (dir && /^(cloud|remoteplay|generic-applications|android|desktop|ports-apps)$/.test(dir)) return { store: null };
  // Lanceurs d'émulation (ES-DE, RetroDECK…) : icône d'émulation, mais pas de console.
  if (!dir && !emu && FRONTENDS.test(all)) return { store: "emu", frontend: true };
  const fromDir = dir ? ROM_DIRS.find(([re]) => re.test(dir))?.[1] : undefined;
  const store: StoreId | null = fromDir ?? emu?.[1] ?? (GENERIC_EMU.test(all) ? "emu" : null);
  return { store, emulator: emu?.[2], folder: dir };
}

// Boutique du jeu (overview Steam) ; null si inconnue (jeu local, application…).
// Boutiques « émulateur » : le jeu est une ROM (pas de note ProtonDB, pas de fiche Steam).
export const EMU_STORES = new Set<StoreId>(["emu", "nes", "snes", "n64", "gb", "gba", "gc", "wii", "wiiu", "switch", "nds", "n3ds", "nintendo",
  "psx", "ps2", "ps3", "ps4", "psp", "psvita", "xboxog", "xbox360", "megadrive", "saturn", "dreamcast", "neogeo", "pcengine", "atari", "commodore",
  "arcade", "dos", "retroarch"]);

export function storeOf(o: any): StoreId | null {
  if (!o) return null;
  if (o.app_type !== SHORTCUT_TYPE) return "steam";
  let s = sources.get(o.appid);
  if (!s) { s = classify(o.appid); sources.set(o.appid, s); }
  return s.store;
}

// Jeu émulé : sa console (nom complet), l'émulateur et le dossier de ROMs, d'après son raccourci. null sinon.
export interface EmuInfo { id: StoreId; console: string; emulator: string | null; folder: string | null }
export function emuInfo(o: any): EmuInfo | null {
  const id = storeOf(o);
  if (!id || !EMU_STORES.has(id)) return null;
  const s = sources.get(o.appid);
  if (s?.frontend) return null;
  const folder = s?.folder ?? null;
  return { id, console: (folder && DIR_NAMES[folder]) || STORES[id].label, emulator: s?.emulator ?? null, folder };
}

// État installé corrigé : seul Unifideck sait si ses jeux sont réellement installés.
export function installedOverride(appid: number): boolean | undefined {
  return unifi.get(appid)?.installed;
}

const shortcutSources = callable<[account: string], Record<string, [string, string]>>("shortcut_sources");
// Numéro de compte (32 bits) de l'utilisateur connecté : son dossier userdata.
const accountId = (): string => {
  try { return String(BigInt(w.App?.m_CurrentUser?.strSteamID ?? "0") - 76561197960265728n); } catch { return ""; }
};

async function loadUnifideck() {
  if (!w.DeckyPluginLoader?.plugins?.some?.((p: any) => p.name === "Unifideck")) return;
  const r = await w.DeckyBackend?.call?.("loader/call_plugin_method", "Unifideck", "get_all_unifideck_games");
  const list: any[] = r?.success ? r.data : Array.isArray(r) ? r : [];
  unifi.clear();
  for (const g of list) if (g && typeof g.app_id === "number") unifi.set(g.app_id >>> 0, { store: String(g.store ?? ""), installed: !!g.installed });
}

let lastSig = "";
async function refresh() {
  try { const id = accountId(); shortcuts = (await shortcutSources(id && id !== "0" && !id.startsWith("-") ? id : "")) ?? {}; } catch { shortcuts = {}; }
  try { await loadUnifideck(); } catch { /* Unifideck absent ou d'une autre version */ }
  // Rien n'a changé : on ne fait pas redessiner les jaquettes.
  const sig = JSON.stringify(shortcuts) + JSON.stringify(Array.from(unifi.entries()));
  if (sig === lastSig) return;
  lastSig = sig;
  sources.clear();
  listeners.forEach((f) => f());
}

let timer: (() => void) | undefined;
export function startStores() {
  stopStores();
  refresh();
  // Installations et nouveaux raccourcis : on relit de temps en temps.
  // Pas pendant un jeu : rien de neuf à afficher tant que la partie dure.
  timer = every(120000, refresh);
}
export function stopStores() {
  timer?.();
  timer = undefined;
}
