// Boutique ou lanceur d'origine de chaque jeu (Steam, Epic, GOG, Amazon…), pour le logo dans le coin
// des jaquettes, et état « installé » réel des jeux ajoutés par Unifideck (Steam croit toujours
// qu'un raccourci est installé).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { t } from "./i18n";
import { callable } from "@decky/api";
import { every } from "./playing";
import { CONSOLE_LOGOS } from "./consoleLogos";
import { PLATFORMS, PlatformId } from "./platformLogos";
import {
  siBattledotnet, siEa, siEpicgames, siGamejolt, siGogdotcom, siHumblebundle, siItchdotio, siLegacygames,
  siLutris, siNvidia, siRockstargames, siSteam, siUbisoft, siAmazongames,
  siNintendo,
} from "simple-icons";

const w = window as any;
const SHORTCUT_TYPE = 1073741824;

export type StoreId =
  | "steam" | "epic" | "gog" | "amazon" | "ubisoft" | "ea" | "battlenet" | "itch" | "rockstar" | "humble"
  | "legacy" | "gamejolt" | "xbox" | "geforcenow" | "lutris" | "emu"
  // Jeux émulés : la console (d'après le dossier roms/<console> d'EmuDeck, sinon d'après l'émulateur),
  // avec le logo de sa marque quand il existe, ou un dessin Kumo.
  | ConsoleId;
export type ConsoleId = PlatformId
  | "nes" | "snes" | "n64" | "virtualboy" | "gb" | "gbc" | "gba" | "gc" | "wii" | "wiiu" | "switch" | "nds" | "n3ds" | "nintendo"
  | "psx" | "ps2" | "ps3" | "ps4" | "psp" | "psvita" | "xboxog" | "xbox360"
  | "megadrive" | "mastersystem" | "gamegear" | "megacd" | "sega32x" | "saturn" | "dreamcast"
  | "neogeo" | "ngp" | "wonderswan" | "pcengine" | "threedo" | "colecovision" | "intellivision" | "vectrex"
  | "atari" | "lynx" | "jaguar" | "atarist" | "commodore" | "amstradcpc" | "msx" | "zxspectrum" | "amiga" | "apple" | "android"
  | "arcade" | "capcom" | "segaarcade" | "dos" | "scummvm" | "retroarch";

// inner : logo SVG complet, en couleurs (consoles), à la place du tracé d'une seule couleur.
// wide : le logo dépasse un peu du carré 24×24 pour remplir le rond.
export interface StoreInfo { label: string; path: string; fg: string; bg?: string; viewBox?: string; evenodd?: boolean; inner?: string; wide?: boolean }

// Logos des boutiques : Simple Icons (CC0) ; Xbox dessiné pour Kumo.
const XBOX = "M12 2.2a9.8 9.8 0 0 0-6.3 2.3c1.7-.6 4.3 1 6.3 2.6 2-1.6 4.6-3.2 6.3-2.6A9.8 9.8 0 0 0 12 2.2zM4.6 5.6A9.8 9.8 0 0 0 5 18.6c-.8-2.6 2.3-6.8 4.6-9.3C7.2 6.9 5.6 5.5 4.6 5.6zm14.8 0c-1 0-2.6 1.3-5 3.7 2.3 2.5 5.4 6.7 4.6 9.3a9.8 9.8 0 0 0 .4-13zM12 11.3c-2.6 2.5-5.6 6.4-5.1 8.3a9.8 9.8 0 0 0 10.2 0c.5-1.9-2.5-5.8-5.1-8.3z";
// Super Nintendo : la manette (glyphe blanc du filtre Consoles de la bibliothèque).
export const SNES = "M6.5 7h11a5 5 0 0 1 0 10h-11a5 5 0 0 1 0-10zM6 9.6v1.6H4.4v1.6H6v1.6h1.6v-1.6h1.6v-1.6H7.6V9.6zm11.5-.4a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm-2.2 2.2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm4.4 0a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm-2.2 2.2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z";

// Console : son logo en couleurs (fichier consoleLogos.ts, fait d'après la maquette validée).
const logo = (label: string, id: string): StoreInfo => ({ label, path: "", fg: "#2A1F3D", inner: CONSOLE_LOGOS[id].inner, wide: CONSOLE_LOGOS[id].wide });

// Jeu ajouté à la main, sans boutique : pingouin de Linux, dessin Kumo (à remplir en « evenodd » : yeux et ventre découpés).
export const TUX = "M12 1.6c-2.9 0-4.8 2.1-4.8 5v2.1c0 1.3-.6 2.3-1.5 3.7-1.2 1.9-2 3.7-2 5.6 0 .8.5 1.3 1.1 1.3.4 0 .8-.2 1.1-.5.9 1.6 3.1 2.6 6.1 2.6s5.2-1 6.1-2.6c.3.3.7.5 1.1.5.6 0 1.1-.5 1.1-1.3 0-1.9-.8-3.7-2-5.6-.9-1.4-1.5-2.4-1.5-3.7V6.6c0-2.9-1.9-5-4.8-5zM8.3 15.6a3.7 4.3 0 1 0 7.4 0a3.7 4.3 0 1 0 -7.4 0zM9.2 6.2a1 1 0 1 0 2 0a1 1 0 1 0 -2 0zM12.8 6.2a1 1 0 1 0 2 0a1 1 0 1 0 -2 0zM10.2 8.3h3.6L12 10.3zM5.5 22.6c0-1 1.5-1.7 3.1-1.7s2.6.7 2.6 1.7zM12.8 22.6c0-1 1-1.7 2.6-1.7s3.1.7 3.1 1.7z";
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
  emu: logo(t("Émulation"), "emu"),
  nes: logo("NES", "nes"),
  snes: logo("Super Nintendo", "snes"),
  n64: logo("Nintendo 64", "n64"),
  virtualboy: logo("Virtual Boy", "virtualboy"),
  gb: logo("Game Boy", "gb"),
  gbc: logo("Game Boy Color", "gbc"),
  gba: logo("Game Boy Advance", "gba"),
  gc: logo("GameCube", "gc"),
  wii: logo("Wii", "wii"),
  wiiu: logo("Wii U", "wiiu"),
  switch: logo("Switch", "switch"),
  nds: logo("DS", "nds"),
  n3ds: logo("3DS", "n3ds"),
  nintendo: { label: "Nintendo", path: siNintendo.path, fg: "#E60012" },
  psx: logo("PlayStation", "psx"),
  ps2: logo("PlayStation 2", "ps2"),
  ps3: logo("PlayStation 3", "ps3"),
  ps4: logo("PlayStation 4", "ps4"),
  psp: logo("PSP", "psp"),
  psvita: logo("PS Vita", "psvita"),
  xboxog: logo("Xbox", "xboxog"),
  xbox360: logo("Xbox 360", "xbox360"),
  megadrive: logo("Mega Drive", "megadrive"),
  mastersystem: logo("Master System", "mastersystem"),
  gamegear: logo("Game Gear", "gamegear"),
  megacd: logo("Mega-CD", "megacd"),
  sega32x: logo("32X", "sega32x"),
  saturn: logo("Saturn", "saturn"),
  dreamcast: logo("Dreamcast", "dreamcast"),
  neogeo: logo("Neo Geo", "neogeo"),
  ngp: logo("Neo Geo Pocket", "ngp"),
  wonderswan: logo("WonderSwan", "wonderswan"),
  pcengine: logo("PC Engine", "pcengine"),
  threedo: logo("3DO", "threedo"),
  colecovision: logo("ColecoVision", "colecovision"),
  intellivision: logo("Intellivision", "intellivision"),
  vectrex: logo("Vectrex", "vectrex"),
  atari: logo("Atari", "atari"),
  lynx: logo("Lynx", "lynx"),
  jaguar: logo("Jaguar", "jaguar"),
  atarist: logo("Atari ST", "atarist"),
  commodore: logo("Commodore", "commodore"),
  amstradcpc: logo("Amstrad CPC", "amstradcpc"),
  msx: logo("MSX", "msx"),
  zxspectrum: logo("ZX Spectrum", "zxspectrum"),
  amiga: logo("Amiga", "amiga"),
  apple: logo("Apple", "apple"),
  android: logo("Android", "android"),
  arcade: logo(t("Arcade"), "arcade"),
  capcom: logo("Capcom", "capcom"),
  segaarcade: logo("Sega Arcade", "segaarcade"),
  dos: logo("DOS", "dos"),
  scummvm: logo("ScummVM", "scummvm"),
  retroarch: logo("RetroArch", "retroarch"),
  ...(Object.fromEntries(Object.entries(PLATFORMS).map(([id, p]) => [id, { label: p.label, path: "", fg: "#2A1F3D", inner: p.inner, wide: true }])) as Record<PlatformId, StoreInfo>),
};
STORES.vpinball.label = t("Flipper");

// Préfixes « boutique:identifiant » (Unifideck, Junk Store…) et lanceurs Heroic.
const PREFIX: Record<string, StoreId> = {
  steam: "steam", epic: "epic", legendary: "epic", egs: "epic", gog: "gog", amazon: "amazon", nile: "amazon",
  prime: "amazon", ubisoft: "ubisoft", uplay: "ubisoft", ea: "ea", origin: "ea", battlenet: "battlenet",
  "battle.net": "battlenet", blizzard: "battlenet", itch: "itch", itchio: "itch", rockstar: "rockstar",
  humble: "humble", legacy: "legacy", microsoft: "xbox", xbox: "xbox", gamepass: "xbox", msstore: "xbox",
};

// Lanceurs reconnus dans l'exécutable ou les options (NonSteamLaunchers, raccourcis faits à la main…).
const RULES: [RegExp, StoreId][] = [
  [/epicgameslauncher|com\.epicgames\.launcher|\/legendary(?=["'\s]|$)|\blegendary launch\b/i, "epic"],
  [/galaxyclient|goggalaxy|gog galaxy|gogdl|minigalaxy/i, "gog"],
  [/amazon games|amazon-games:|\/nile(?=["'\s]|$)|\bnile launch\b/i, "amazon"],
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
// « true » : un nom qui est aussi un mot courant (Little Nightmares, Eden Crafters, Ecco the Dolphin…). Il n'est cherché
// que dans le nom des programmes du raccourci, jamais dans les dossiers ni dans le nom du jeu.
const EMULATORS: [RegExp, ConsoleId, string, true?][] = [
  [/retroarch|libretro/i, "retroarch", "RetroArch"],
  [/primehack/i, "wii", "PrimeHack"],
  [/\bdolphin/i, "gc", "Dolphin", true],
  [/cemu/i, "wiiu", "Cemu"],
  [/ryujinx/i, "switch", "Ryujinx"], [/\bcitron(?![a-z])/i, "switch", "Citron", true], [/\beden(?![a-z])/i, "switch", "Eden", true], [/lichii/i, "switch", "Lichii"],
  [/kenji-?nx/i, "switch", "Kenji-NX"], [/\byuzu(?![a-z])/i, "switch", "Yuzu", true], [/sudachi|suyu/i, "switch", "Yuzu"],
  [/pcsx2/i, "ps2", "PCSX2"],
  [/rpcs3/i, "ps3", "RPCS3"],
  [/shadps4|\/CUSA\d{5}\//i, "ps4", "shadPS4"], // CUSA00000 : numéro des jeux PS4
  [/ppsspp/i, "psp", "PPSSPP"],
  [/vita3k/i, "psvita", "Vita3K"],
  [/duckstation/i, "psx", "DuckStation"], [/swanstation|mednafen|pcsx-?rearmed/i, "psx", "PlayStation"],
  [/azahar/i, "n3ds", "Azahar"], [/lime3ds/i, "n3ds", "Lime3DS"], [/\bcitra(?![a-z])/i, "n3ds", "Citra", true],
  [/melonds/i, "nds", "melonDS"], [/desmume/i, "nds", "DeSmuME"],
  [/flycast/i, "dreamcast", "Flycast"], [/redream/i, "dreamcast", "Redream"],
  [/xenia/i, "xbox360", "Xenia"], [/xemu/i, "xboxog", "xemu"],
  [/mgba/i, "gba", "mGBA"], [/snes9x|bsnes/i, "snes", "Snes9x"], [/nestopia|mesen/i, "nes", "Mesen"], [/mupen|simple64/i, "n64", "Mupen64"], [/\bares(?![a-z])/i, "nintendo", "ares", true],
  [/teknoparrot/i, "arcade", "TeknoParrot"], [/\bmame\b/i, "arcade", "MAME"], [/fbneo|finalburn/i, "arcade", "FinalBurn Neo"], [/\bsupermodel(?![a-z])/i, "segaarcade", "Supermodel", true],
  [/model-?2-?emulator|emulator_multicpu/i, "segaarcade", "Model 2 Emulator"],
  [/dosbox/i, "dos", "DOSBox"], [/scummvm/i, "scummvm", "ScummVM"],
  [/\bruffle\b/i, "flash", "Ruffle", true], [/\bpico-?8(?![a-z0-9])/i, "pico8", "PICO-8", true],
];
// Dossier de jeux d'émulation (…/roms/<console>/…, noms d'EmuDeck et ES-DE) : il dit la console, avant l'émulateur.
const ROM_DIRS: [RegExp, ConsoleId][] = [
  [/^(nes|famicom|fds)$/, "nes"], [/^(snes|sfc|snesna|sneshd|satellaview|sufami)$/, "snes"], [/^(n64|n64dd)$/, "n64"], [/^virtualboy$/, "virtualboy"],
  [/^s?gb$/, "gb"], [/^gbc$/, "gbc"], [/^gba$/, "gba"],
  [/^(gc|gamecube|ngc)$/, "gc"], [/^(wii|primehacks)$/, "wii"], [/^wiiu$/, "wiiu"], [/^switch2?$/, "switch"], [/^nds$/, "nds"], [/^(n3ds|3ds)$/, "n3ds"],
  [/^(pokemini|nintendo)$/, "nintendo"],
  [/^(psx|ps1|playstation)$/, "psx"], [/^ps2$/, "ps2"], [/^ps3$/, "ps3"], [/^ps4$/, "ps4"], [/^psp$/, "psp"], [/^psvita$/, "psvita"],
  [/^xbox$/, "xboxog"], [/^(xbox360|xbla)$/, "xbox360"],
  [/^(genesis|genesiswide|megadrive|megadrivejp)$/, "megadrive"], [/^(mastersystem|sg-1000|sg1000|multivision)$/, "mastersystem"], [/^gamegear$/, "gamegear"],
  [/^(megacd|megacdjp|segacd)$/, "megacd"], [/^sega32x\w*$/, "sega32x"], [/^saturn\w*$/, "saturn"], [/^(dreamcast|dc)$/, "dreamcast"],
  [/^(neogeo|neogeocd|neogeocdjp)$/, "neogeo"], [/^(ngp|ngpc)$/, "ngp"], [/^(wonderswan|wonderswancolor)$/, "wonderswan"],
  [/^(pcengine|pcenginecd|tg16|tg-cd|supergrafx)$/, "pcengine"], [/^3do$/, "threedo"], [/^(colecovision|coleco|adam)$/, "colecovision"],
  [/^intellivision$/, "intellivision"], [/^vectrex$/, "vectrex"],
  [/^(atarilynx|lynx)$/, "lynx"], [/^(atarijaguar\w*|jaguar\w*)$/, "jaguar"], [/^atarist$/, "atarist"], [/^atari\w*$/, "atari"],
  [/^(c64|c128|vic20|c16|plus4|pet)$/, "commodore"], [/^(amiga\w*|cdtv)$/, "amiga"], [/^(amstradcpc|gx4000)$/, "amstradcpc"],
  [/^(msx\w*)$/, "msx"], [/^(zxspectrum|zx81|zxnext)$/, "zxspectrum"], [/^(apple2\w*|macintosh|mac)$/, "apple"], [/^android$/, "android"],
  [/^(cps[123]?)$/, "capcom"], [/^(naomi2?|naomigd|stv|systemsp|model2|model3|atomiswave|chihiro|triforce|lindbergh)$/, "segaarcade"],
  [/^(arcade|consolearcade|pcarcade|mame|mame-\w+|mess|fba|fbneo|teknoparrot|daphne|namco22|namco2x6|type-x)$/, "arcade"], [/^(dos|pc)$/, "dos"], [/^scummvm$/, "scummvm"],
  [/^pico-?8$/, "pico8"], [/^doom$/, "doom"], [/^(cdimono1|cdi|cd-i|philips-cdi)$/, "cdi"], [/^x68000$/, "x68000"], [/^x1$/, "x1"],
  [/^pc-?98$/, "pc98"], [/^pc-?88$/, "pc88"], [/^fmtowns$/, "fmtowns"], [/^pc-?fx$/, "pcfx"], [/^(odyssey2|videopac)$/, "odyssey2"],
  [/^(gameandwatch|lcdgames)$/, "gameandwatch"], [/^channelf$/, "channelf"], [/^(bbcmicro|electron)$/, "bbcmicro"], [/^trs-?80$/, "trs80"], [/^coco$/, "coco"],
  [/^ti99$/, "ti99"], [/^(dragon32|tanodragon)$/, "dragon32"], [/^oric$/, "oric"], [/^(to8|moto)$/, "thomson"], [/^samcoupe$/, "samcoupe"], [/^vsmile$/, "vsmile"],
  [/^flash$/, "flash"], [/^j2me$/, "j2me"], [/^(ngage|symbian)$/, "ngage"], [/^ports$/, "ports"], [/^arduboy$/, "arduboy"], [/^uzebox$/, "uzebox"],
  [/^megaduck$/, "megaduck"], [/^supervision$/, "supervision"], [/^gamecom$/, "gamecom"], [/^astrocde$/, "astrocde"], [/^arcadia$/, "arcadia"],
  [/^crvision$/, "crvision"], [/^pv1000$/, "pv1000"], [/^spectravideo$/, "spectravideo"], [/^palm$/, "palm"], [/^tic80$/, "tic80"], [/^wasm4$/, "wasm4"],
  [/^(lutro|chailove)$/, "love"], [/^openbor$/, "openbor"], [/^mugen$/, "mugen"], [/^easyrpg$/, "easyrpg"], [/^ags$/, "ags"], [/^solarus$/, "solarus"],
  [/^cavestory$/, "cavestory"], [/^quake$/, "quake"], [/^zmachine$/, "zmachine"], [/^laserdisc$/, "laserdisc"], [/^windows(3x|9x)?$/, "windows"], [/^vpinball$/, "vpinball"],
  // Trop rares pour un logo à elles : celui de RetroArch, avec leur vrai nom (DIR_NAMES).
  [/^(gamate|gmaster|supracan|scv|sv8000|vircon32|lowresnx|stratagus|fm7|archimedes)$/, "retroarch"],
];
// Nom complet de quelques machines rangées sous la même icône.
const DIR_NAMES: Record<string, string> = {
  famicom: "Famicom", fds: "Famicom Disk System", sneshd: "Super Nintendo", switch2: "Nintendo Switch 2", sg1000: "SG-1000", "sg-1000": "SG-1000",
  segacd: "Sega CD", ngpc: "Neo Geo Pocket Color", wonderswancolor: "WonderSwan Color", naomi: "NAOMI", naomi2: "NAOMI 2",
  model2: "Sega Model 2", model3: "Sega Model 3", atomiswave: "Atomiswave", chihiro: "Chihiro", triforce: "Triforce", lindbergh: "Lindbergh",
  cps1: "CP System", cps2: "CP System II", cps3: "CP System III",
  atari2600: "Atari 2600", atari5200: "Atari 5200", atari7800: "Atari 7800", atari800: "Atari 800", atarijaguarcd: "Atari Jaguar CD",
  c64: "Commodore 64", c128: "Commodore 128", vic20: "VIC-20", amiga600: "Amiga 600", amiga1200: "Amiga 1200", amigacd32: "Amiga CD32",
  cdtv: "CDTV", msx2: "MSX2", apple2: "Apple II", apple2gs: "Apple IIGS", macintosh: "Macintosh", zx81: "ZX81", pokemini: "Pokémon Mini",
  pcenginecd: "PC Engine CD", tg16: "TurboGrafx-16", supergrafx: "SuperGrafx", neogeocd: "Neo Geo CD",
  sgb: "Super Game Boy", genesiswide: "Mega Drive 16/9", multivision: "Multivision", adam: "Coleco Adam", gx4000: "GX4000", zxnext: "ZX Spectrum Next",
  naomigd: "NAOMI GD-ROM", stv: "ST-V", systemsp: "System SP", mess: "MESS", fba: "FinalBurn Alpha", namco22: "Namco System 22", namco2x6: "Namco System 246",
  "type-x": "Taito Type X", primehacks: "PrimeHack", xbla: "Xbox Live Arcade", videopac: "Videopac", electron: "Acorn Electron", tanodragon: "Tano Dragon",
  to8: "Thomson TO8", symbian: "Symbian", lutro: "Lutro", chailove: "ChaiLove", windows3x: "Windows 3.x", windows9x: "Windows 9x",
  gamate: "Gamate", gmaster: "Game Master", supracan: "Super A'can", scv: "Super Cassette Vision", sv8000: "Super Vision 8000", vircon32: "Vircon32",
  lowresnx: "LowRes NX", stratagus: "Stratagus", fm7: "FM-7", archimedes: "Acorn Archimedes",
};
// Secours quand le dossier ne dit rien (jeux rangés hors d'un dossier roms/, dossier renommé) :
// le cœur RetroArch du raccourci, puis l'extension du fichier du jeu. Seules les extensions propres à une
// machine comptent (.iso, .chd, .bin, .zip… servent à plusieurs consoles : là, c'est l'émulateur qui décide).
const CORES: [RegExp, ConsoleId][] = [
  [/^(snes9x\w*|bsnes\w*|mesen[-_]s)$/, "snes"], [/^(nestopia|fceumm|mesen|quicknes)$/, "nes"], [/^(mupen64plus\w*|parallel_n64)$/, "n64"],
  [/^(gambatte|sameboy|gearboy|tgbdual)$/, "gb"], [/^(mgba|vba_next|vbam|gpsp|meteor)$/, "gba"], [/^(melonds\w*|desmume\w*)$/, "nds"], [/^citra\w*$/, "n3ds"],
  [/^(swanstation|duckstation|pcsx_rearmed|mednafen_psx\w*|beetle_psx\w*)$/, "psx"], [/^ppsspp$/, "psp"], [/^dolphin$/, "gc"],
  [/^(genesis_plus_gx\w*|picodrive|blastem)$/, "megadrive"], [/^(mednafen_saturn|yabause|yabasanshiro|kronos|beetle_saturn)$/, "saturn"],
  [/^flycast\w*$/, "dreamcast"], [/^(mednafen_pce\w*|mednafen_supergrafx|beetle_pce\w*)$/, "pcengine"], [/^(mednafen_ngp|race)$/, "ngp"],
  [/^mednafen_wswan$/, "wonderswan"], [/^mednafen_vb$/, "virtualboy"], [/^(handy|mednafen_lynx)$/, "lynx"], [/^virtualjaguar$/, "jaguar"],
  [/^(stella\w*|atari800|prosystem|a5200)$/, "atari"], [/^hatari$/, "atarist"], [/^(bluemsx|fmsx)$/, "msx"], [/^fuse$/, "zxspectrum"],
  [/^(cap32|crocods)$/, "amstradcpc"], [/^(puae\w*|uae4arm)$/, "amiga"], [/^vice_\w+$/, "commodore"], [/^(dosbox\w*)$/, "dos"],
  [/^scummvm$/, "scummvm"], [/^(opera|4do)$/, "threedo"], [/^gearcoleco$/, "colecovision"], [/^freeintv$/, "intellivision"], [/^vecx$/, "vectrex"],
  [/^(mame\w*|fbneo|fbalpha\w*)$/, "arcade"],
  [/^(retro8|fake08)$/, "pico8"], [/^prboom$/, "doom"], [/^(same_cdi|cdi2015)$/, "cdi"], [/^px68k$/, "x68000"], [/^x1$/, "x1"], [/^(np2kai|nekop2)$/, "pc98"],
  [/^quasi88$/, "pc88"], [/^mednafen_pcfx$/, "pcfx"], [/^o2em$/, "odyssey2"], [/^gw$/, "gameandwatch"], [/^freechaf$/, "channelf"], [/^theodore$/, "thomson"],
  [/^(freej2me|squirreljme)$/, "j2me"], [/^(ardens|arduous)$/, "arduboy"], [/^uzem$/, "uzebox"], [/^sameduck$/, "megaduck"], [/^potator$/, "supervision"],
  [/^tic80$/, "tic80"], [/^wasm4$/, "wasm4"], [/^(lutro|chailove)$/, "love"], [/^easyrpg$/, "easyrpg"], [/^nxengine$/, "cavestory"], [/^(tyrquake|vitaquake\w*)$/, "quake"], [/^mu$/, "palm"],
];
const EXTS: Record<string, ConsoleId> = {
  nes: "nes", fds: "nes", unf: "nes", sfc: "snes", smc: "snes", n64: "n64", z64: "n64", v64: "n64", gb: "gb", gbc: "gbc", gba: "gba",
  nds: "nds", "3ds": "n3ds", cia: "n3ds", cci: "n3ds", vb: "virtualboy", vboy: "virtualboy", wbfs: "wii", gcm: "gc", gcz: "gc",
  nsp: "switch", xci: "switch", nsz: "switch", pbp: "psp", vpk: "psvita", xex: "xbox360",
  md: "megadrive", gen: "megadrive", smd: "megadrive", sms: "mastersystem", gg: "gamegear", "32x": "sega32x", gdi: "dreamcast", cdi: "dreamcast",
  pce: "pcengine", sgx: "pcengine", ngp: "ngp", ngc: "ngp", ws: "wonderswan", wsc: "wonderswan", lnx: "lynx", j64: "jaguar", jag: "jaguar",
  a26: "atari", a52: "atari", a78: "atari", st: "atarist", stx: "atarist", msa: "atarist", mx1: "msx", mx2: "msx", tzx: "zxspectrum",
  z80: "zxspectrum", sna: "zxspectrum", cdt: "amstradcpc", adf: "amiga", d64: "commodore", t64: "commodore", prg: "commodore",
  col: "colecovision", int: "intellivision", vec: "vectrex",
  p8: "pico8", swf: "flash", d88: "pc88", hdi: "pc98", xdf: "x68000", tic: "tic80", wasm: "wasm4", uze: "uzebox", chf: "channelf",
};
const coreOf = (all: string): ConsoleId | undefined => {
  const core = /([a-z0-9_+-]+)_libretro/i.exec(all)?.[1]?.toLowerCase();
  return core ? CORES.find(([re]) => re.test(core))?.[1] : undefined;
};
const extOf = (all: string): ConsoleId | undefined => {
  let hit: ConsoleId | undefined;
  for (const m of all.matchAll(/[^\s"'/]\.([a-z0-9]{1,4})(?=["'\s]|$)/gi)) hit = EXTS[m[1].toLowerCase()] ?? hit;
  return hit;
};
// Programmes nommés par un raccourci : lanceurs (.sh, .AppImage, .exe…), commandes et identifiants Flatpak, sans leur dossier.
const PROGRAM = /\.(sh|appimage|exe|py|x86_64)$/i;
const words = (all: string): string[] => Array.from(all.matchAll(/"([^"]+)"|'([^']+)'|([^\s"']+)/g), (m) => m[1] ?? m[2] ?? m[3]);
const programs = (all: string): string[] => words(all)
  .filter((x) => PROGRAM.test(x) || /^[a-z]+(\.[\w-]+){2,}$/i.test(x) || (!/\/roms\//i.test(x) && /(^|\/)[\w-]+$/.test(x) && /\/|-(emu|qt|cmd|linux)/i.test(x)))
  .map((x) => x.slice(x.lastIndexOf("/") + 1));
// Un jeu est donné au programme : un fichier qui n'est pas lui-même un programme. Sans cela, « Eden.exe » ou
// « dolphin » (le gestionnaire de fichiers du Deck) n'est pas un émulateur.
const givesRom = (all: string): boolean => /\/roms\//i.test(all) || words(all).some((x) => /\/[^/]*\.[a-z0-9]{2,4}$/i.test(x) && !PROGRAM.test(x));
const findEmu = (all: string) => {
  const progs = programs(all);
  return EMULATORS.find(([re, , , common]) => (common ? progs.some((p) => re.test(p) && (!/^\w+$|\.exe$/i.test(p) || givesRom(all))) : re.test(all)));
};
const FRONTENDS = /\bes-de\b|emulationstation|retrodeck|emudeck|pegasus-fe|steam-rom-manager/i;
const GENERIC_EMU = /\/emulation\/|emudeck|retrodeck|\bes-de\b|emulationstation|\/roms\//i;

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
  // Jeu émulé : le dossier roms/<console> d'abord (un jeu Wii lancé par Dolphin est un jeu Wii), puis l'émulateur.
  const emu = findEmu(all);
  const dir = /\/roms\/([^/"]+)\//i.exec(all)?.[1]?.toLowerCase();
  const fromDir = dir ? ROM_DIRS.find(([re]) => re.test(dir))?.[1] : undefined;
  // Boutiques : pas pour une ROM, dont le titre peut contenir leur nom (« Legendary Starfy », « Rockstar Games Presents… »).
  if (!fromDir && !(emu && givesRom(all))) for (const [re, id] of RULES) if (re.test(all)) return { store: id };
  // Dossiers d'EmuDeck sans jeux (services en streaming, Remote Play, applications) : pas des jeux émulés.
  if (dir && /^(cloud|remoteplay|generic-applications|desktop|ports-apps)$/.test(dir)) return { store: null };
  // Lanceurs d'émulation (ES-DE, RetroDECK…) : icône d'émulation, mais pas de console.
  if (!dir && !emu && FRONTENDS.test(all)) return { store: "emu", frontend: true };
  // Sans dossier connu : extension du fichier, puis cœur RetroArch, puis l'émulateur (seulement pour un jeu émulé).
  const isEmu = !!emu || GENERIC_EMU.test(all) || /_libretro/i.test(all);
  // « .wad » : un jeu Wii pour Dolphin seulement, sinon c'est un niveau de Doom.
  const wad = /\.wad(?=["'\s]|$)/i.test(all) ? (emu?.[2] === "Dolphin" ? "wii" : "doom") : undefined;
  const guess = !fromDir && isEmu ? wad ?? extOf(all) ?? coreOf(all) : undefined;
  const store: StoreId | null = fromDir ?? guess ?? emu?.[1] ?? (GENERIC_EMU.test(all) ? "emu" : null);
  return { store, emulator: emu?.[2], folder: dir };
}

// Boutique du jeu (overview Steam) ; null si inconnue (jeu local, application…).
// Boutiques « émulateur » : le jeu est une ROM (pas de note ProtonDB, pas de fiche Steam).
// Fabricant et année de sortie d'une console, sous son nom sur la fiche (« Microsoft · 2005 »).
const ORIGIN: Partial<Record<StoreId, string>> = {
  nes: "Nintendo · 1983", snes: "Nintendo · 1990", n64: "Nintendo · 1996", virtualboy: "Nintendo · 1995", gb: "Nintendo · 1989",
  gbc: "Nintendo · 1998", gba: "Nintendo · 2001", gc: "Nintendo · 2001", wii: "Nintendo · 2006", wiiu: "Nintendo · 2012",
  switch: "Nintendo · 2017", nds: "Nintendo · 2004", n3ds: "Nintendo · 2011", nintendo: "Nintendo",
  psx: "Sony · 1994", ps2: "Sony · 2000", ps3: "Sony · 2006", ps4: "Sony · 2013", psp: "Sony · 2004", psvita: "Sony · 2011",
  xboxog: "Microsoft · 2001", xbox360: "Microsoft · 2005",
  megadrive: "Sega · 1988", mastersystem: "Sega · 1985", gamegear: "Sega · 1990", megacd: "Sega · 1991", sega32x: "Sega · 1994",
  saturn: "Sega · 1994", dreamcast: "Sega · 1998", neogeo: "SNK · 1990", ngp: "SNK · 1998", wonderswan: "Bandai · 1999",
  pcengine: "NEC · 1987", threedo: "Panasonic · 1993", colecovision: "Coleco · 1982", intellivision: "Mattel · 1979", vectrex: "GCE · 1982",
  atari: "Atari · 1977", lynx: "Atari · 1989", jaguar: "Atari · 1993", atarist: "Atari · 1985", commodore: "Commodore · 1982",
  amstradcpc: "Amstrad · 1984", msx: "ASCII · 1983", zxspectrum: "Sinclair · 1982", amiga: "Commodore · 1985",
  capcom: "Capcom", segaarcade: "Sega",
};
export const consoleOrigin = (id: StoreId): string => ORIGIN[id] ?? (PLATFORMS as Record<string, { origin?: string }>)[id]?.origin ?? "";

export const EMU_STORES = new Set<StoreId>(["emu", "nes", "snes", "n64", "virtualboy", "gb", "gbc", "gba", "gc", "wii", "wiiu", "switch", "nds",
  "n3ds", "nintendo", "psx", "ps2", "ps3", "ps4", "psp", "psvita", "xboxog", "xbox360", "megadrive", "mastersystem", "gamegear", "megacd",
  "sega32x", "saturn", "dreamcast", "neogeo", "ngp", "wonderswan", "pcengine", "threedo", "colecovision", "intellivision", "vectrex", "atari",
  "lynx", "jaguar", "atarist", "commodore", "amstradcpc", "msx", "zxspectrum", "amiga", "apple", "android", "arcade", "capcom", "segaarcade",
  "dos", "scummvm", "retroarch", ...(Object.keys(PLATFORMS) as PlatformId[])]);

// Machines qui ont des images chez RetroArch (LIBRETRO de main.py) et chez ScreenScraper (SS_SYSTEMS) : mêmes listes, un test y veille.
export const RETRO_CONSOLES = new Set<string>([
  "nes", "snes", "n64", "virtualboy", "gb", "gbc", "gba", "gc", "wii", "wiiu", "nds", "n3ds", "psx", "ps2", "ps3", "ps4", "psp", "psvita",
  "xboxog", "xbox360", "megadrive", "mastersystem", "gamegear", "megacd", "sega32x", "saturn", "dreamcast", "neogeo", "ngp", "wonderswan",
  "pcengine", "threedo", "colecovision", "intellivision", "vectrex", "atari", "lynx", "jaguar", "atarist", "commodore", "amstradcpc",
  "msx", "zxspectrum", "amiga", "arcade", "capcom", "segaarcade", "dos", "scummvm", "doom", "cdi", "x68000", "x1", "pc98", "pc88",
  "fmtowns", "pcfx", "odyssey2", "gameandwatch", "channelf", "thomson", "vsmile", "arduboy", "supervision", "gamecom", "arcadia",
  "crvision", "pv1000", "spectravideo", "tic80", "wasm4", "love", "easyrpg", "cavestory", "quake"]);
export const SS_CONSOLES = new Set<string>([...RETRO_CONSOLES,
  "switch", "pico8", "bbcmicro", "trs80", "coco", "ti99", "dragon32", "oric", "samcoupe", "j2me", "ngage", "uzebox", "megaduck",
  "astrocde", "palm", "openbor", "solarus", "windows", "vpinball"]);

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

// Nom du fichier du jeu émulé, lu dans son raccourci : « SSX 3 (Europe) (En,Fr,De,Es).rvz » (romStem : sans l'extension).
export function romFile(appid: number): string {
  const sc = shortcuts[String(appid)];
  if (!sc) return "";
  const all = `${sc[0]} ${sc[1]}`;
  // Seulement ce qui suit le dossier des jeux : le lanceur (xenia.sh…) n'est pas le fichier du jeu.
  const at = all.search(/\/roms\/|\/games\//i);
  if (at < 0) return "";
  let hit = "";
  for (const m of all.slice(at).matchAll(/\/([^/"]+\.[a-z0-9]{2,4})(?=["'\s]|$)/gi)) hit = m[1];
  // Jeu PS3 en dossier (…/roms/ps3/<Nom du jeu>/PS3_GAME/USRDIR/EBOOT.BIN) : le nom du dossier, pas « EBOOT.BIN ».
  if (/^eboot\.bin$/i.test(hit)) {
    const dir = all.slice(at).match(/^\/(?:roms|games)\/[^/]+\/([^/"]+)\//i);
    return dir ? dir[1] : "";
  }
  return hit;
}
// Titre lisible d'un nom de fichier No-Intro / Redump (même règle que _title_from_rom du backend) :
// « Ico & Shadow of the Colossus Collection, The (USA, Brazil) (En,Fr,Es) » → « The Ico & Shadow of the Colossus Collection ».
const ARTICLES = "The|A|An|Les|Le|La|L'|Die|Der|Das|El|Los|Las|Il|Lo";
export function cleanTitle(name: string): string {
  let t = (name || "").replace(/\s*[([][^)\]]*[)\]]/g, "").replace(/^[\s-]+|[\s-]+$/g, "");
  t = t.replace(new RegExp(`^(.+?),\\s*(${ARTICLES})(\\s*(?:-|:|–).*)?$`, "i"), (_m, a, art, rest) => `${art} ${a}${rest ?? ""}`);
  return t.replace(/\s+/g, " ").trim() || name;
}
export const romStem = (appid: number): string => romFile(appid).replace(/\.[a-z0-9]{2,4}$/i, "");

// État installé corrigé : seul Unifideck sait si ses jeux sont réellement installés (Steam les croit tous installés).
// Sa dernière liste est gardée sur le Deck : elle sert tant qu'il ne répond pas (démarrage, panne, plugin désactivé).
const byUnifideck = (appid: number): boolean => /unifideck/i.test(shortcuts[String(appid)]?.[0] ?? "");
export const installedUnknown = (appid: number): boolean => !unifi.has(appid) && byUnifideck(appid);
let unifiKnown = false; // Unifideck a répondu, ou il n'est plus là : un raccourci à lui hors de sa liste n'est pas installé
export function installedOverride(appid: number): boolean | undefined {
  return unifi.get(appid)?.installed ?? (unifiKnown && byUnifideck(appid) ? false : undefined);
}
const UNIFI_KEY = "kumo:unifideck";
const keepUnifi = () => { try { localStorage.setItem(UNIFI_KEY, JSON.stringify(Array.from(unifi, ([id, g]) => [id, g.store, g.installed ? 1 : 0]))); } catch { /* stockage indisponible */ } };
const lastUnifi = () => {
  if (unifi.size) return;
  try { for (const [id, store, on] of JSON.parse(localStorage.getItem(UNIFI_KEY) || "[]")) unifi.set(Number(id), { store: String(store), installed: !!on }); } catch { /* liste illisible */ }
};

const shortcutSources = callable<[account: string], Record<string, [string, string]>>("shortcut_sources");
// Numéro de compte (32 bits) de l'utilisateur connecté : son dossier userdata.
const accountId = (): string => {
  try { return String(BigInt(w.App?.m_CurrentUser?.strSteamID ?? "0") - 76561197960265728n); } catch { return ""; }
};

let empties = 0; // réponses vides de suite
let emptyOk = false; // Unifideck n'a vraiment aucun jeu : on ne redemande plus en boucle
let soon: number | undefined;
const again = () => { window.clearTimeout(soon); soon = window.setTimeout(refresh, 8000); };
let misses = 0; // Unifideck absent ou muet de suite : redemandé vite trois fois, puis toutes les deux minutes
const retry = (): boolean => { if (misses >= 3) return false; misses++; again(); return true; };
async function loadUnifideck() {
  if (!w.DeckyPluginLoader?.plugins?.some?.((p: any) => p.name === "Unifideck")) {
    // Decky charge les plugins en même temps : Unifideck peut arriver après Kumo.
    if (Object.keys(shortcuts).some((id) => byUnifideck(Number(id))) && !retry()) unifiKnown = true;
    return;
  }
  // Unifideck bloqué : abandonné après 5 s (la fiche des jeux hors Steam attendait sa réponse sans fin).
  let late: number | undefined;
  const r = await Promise.race([
    w.DeckyBackend?.call?.("loader/call_plugin_method", "Unifideck", "get_all_unifideck_games"),
    new Promise<never>((_, no) => { late = window.setTimeout(() => no(new Error("Unifideck muet")), 5000); }),
  ]).finally(() => window.clearTimeout(late));
  const list: any[] | null = r?.success && Array.isArray(r.data) ? r.data : Array.isArray(r) ? r : null;
  // Réponse vide ou illisible (Unifideck démarre encore) : on garde ce qu'on sait, et on redemande vite. Sans cela,
  // ses jeux non installés passaient pour installés pendant deux minutes. Vide plusieurs fois de suite : c'est vrai.
  if (!list?.length) {
    if (!emptyOk && empties < 3) { empties++; again(); return; }
    emptyOk = true;
    if (!list) return;
  } else emptyOk = false;
  empties = misses = 0;
  unifi.clear();
  for (const g of list) if (g && Number.isInteger(Number(g.app_id ?? NaN))) unifi.set(Number(g.app_id) >>> 0, { store: String(g.store ?? ""), installed: !!g.installed });
  unifiKnown = true;
  keepUnifi();
}

let lastSig = "";
let shortcutsLoaded = false;
export const shortcutsReady = (): boolean => shortcutsLoaded;
async function refresh() {
  // Backend occupé ou en redémarrage : on garde les boutiques déjà connues (les icônes disparaissaient 2 minutes).
  try { const id = accountId(); shortcuts = (await shortcutSources(id && id !== "0" && !id.startsWith("-") ? id : "")) ?? shortcuts; } catch { /* on garde l'ancienne liste */ }
  try { await loadUnifideck(); } catch { retry(); /* Unifideck muet ou d'une autre version */ }
  const first = !shortcutsLoaded;
  shortcutsLoaded = true;
  // Rien n'a changé : on ne fait pas redessiner les jaquettes (sauf fin du 1er chargement).
  const sig = `${unifiKnown}` + JSON.stringify(shortcuts) + JSON.stringify(Array.from(unifi.entries()));
  if (!first && sig === lastSig) return;
  lastSig = sig;
  sources.clear();
  listeners.forEach((f) => f());
}

export const refreshStores = () => { refresh(); };
let timer: (() => void) | undefined;
export function startStores() {
  stopStores();
  lastUnifi();
  refresh();
  // Installations et nouveaux raccourcis : on relit de temps en temps.
  // Pas pendant un jeu : rien de neuf à afficher tant que la partie dure.
  timer = every(120000, refresh);
}
export function stopStores() {
  timer?.();
  timer = undefined;
  window.clearTimeout(soon);
}
