// Boutique ou lanceur d'origine de chaque jeu (Steam, Epic, GOG, Amazon…), pour le logo dans le coin
// des jaquettes, et état « installé » réel des jeux ajoutés par Unifideck (Steam croit toujours
// qu'un raccourci est installé).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { t } from "./i18n";
import { callable } from "@decky/api";
import {
  siBattledotnet, siEa, siEpicgames, siGamejolt, siGogdotcom, siHumblebundle, siItchdotio, siLegacygames,
  siLutris, siNvidia, siRockstargames, siSteam, siUbisoft, siAmazongames,
  siRetroarch, siNintendo, siNintendo3ds, siNintendods, siNintendogamecube, siNintendoswitch, siWiiu,
  siPlaystation, siPlaystation2, siPlaystation3, siPlaystation4, siPlaystationportable, siPlaystationvita, siSega,
} from "simple-icons";

const w = window as any;
const SHORTCUT_TYPE = 1073741824;

export type StoreId =
  | "steam" | "epic" | "gog" | "amazon" | "ubisoft" | "ea" | "battlenet" | "itch" | "rockstar" | "humble"
  | "legacy" | "gamejolt" | "xbox" | "geforcenow" | "lutris" | "emu"
  // Émulateurs : leur logo s'il existe (RetroArch), sinon celui de la console qu'ils émulent,
  // ou un dessin Kumo (borne d'arcade, disquette, cartouche).
  | "retroarch" | "dolphin" | "cemu" | "switchemu" | "pcsx2" | "rpcs3" | "shadps4" | "ppsspp" | "vita3k" | "psx"
  | "citra" | "melonds" | "flycast" | "xemu" | "nintendoemu" | "arcade" | "dos";

export interface StoreInfo { label: string; path: string; fg: string; bg?: string; viewBox?: string; evenodd?: boolean }

// Logos : Simple Icons (CC0) ; Xbox et émulation dessinés pour Kumo.
const XBOX = "M12 2.2a9.8 9.8 0 0 0-6.3 2.3c1.7-.6 4.3 1 6.3 2.6 2-1.6 4.6-3.2 6.3-2.6A9.8 9.8 0 0 0 12 2.2zM4.6 5.6A9.8 9.8 0 0 0 5 18.6c-.8-2.6 2.3-6.8 4.6-9.3C7.2 6.9 5.6 5.5 4.6 5.6zm14.8 0c-1 0-2.6 1.3-5 3.7 2.3 2.5 5.4 6.7 4.6 9.3a9.8 9.8 0 0 0 .4-13zM12 11.3c-2.6 2.5-5.6 6.4-5.1 8.3a9.8 9.8 0 0 0 10.2 0c.5-1.9-2.5-5.8-5.1-8.3z";
// Borne d'arcade (manche à balai et deux boutons), disquette, cartouche de jeu.
const ARCADE = "M12 2a3.2 3.2 0 1 1 0 6.4A3.2 3.2 0 0 1 12 2zM10.9 8.4h2.2V14h-2.2zM4.5 14h15a2 2 0 0 1 2 2v3.5a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V16a2 2 0 0 1 2-2zm12.5 2.6a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3zm-3.4 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3z";
const FLOPPY = "M5 3h12l3.5 3.5V19a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2.5 0v5.5h8V3zm5 1.2v3.1h1.8V4.2zM7 13v8h10v-8z";
const CARTRIDGE = "M6 2h12a2 2 0 0 1 2 2v14.5l-1.5 1.5V22h-13v-2L4 18.5V4a2 2 0 0 1 2-2zm2 3v7h8V5zm0 12.5V20h1.4v-2.5zm3.3 0V20h1.4v-2.5zm3.3 0V20H16v-2.5z";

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
  retroarch: { label: "RetroArch", path: siRetroarch.path, fg: "#2A1F3D" },
  dolphin: { label: "Dolphin (GameCube, Wii)", path: siNintendogamecube.path, fg: "#6A5FBB" },
  cemu: { label: "Cemu (Wii U)", path: siWiiu.path, fg: "#009AC7" },
  switchemu: { label: t("Émulateur Switch"), path: siNintendoswitch.path, fg: "#E60012" },
  pcsx2: { label: "PCSX2 (PlayStation 2)", path: siPlaystation2.path, fg: "#003791" },
  rpcs3: { label: "RPCS3 (PlayStation 3)", path: siPlaystation3.path, fg: "#003791" },
  shadps4: { label: "shadPS4 (PlayStation 4)", path: siPlaystation4.path, fg: "#003791" },
  ppsspp: { label: "PPSSPP (PSP)", path: siPlaystationportable.path, fg: "#003791" },
  vita3k: { label: "Vita3K (PS Vita)", path: siPlaystationvita.path, fg: "#003791" },
  psx: { label: t("Émulateur PlayStation"), path: siPlaystation.path, fg: "#003791" },
  citra: { label: t("Émulateur 3DS"), path: siNintendo3ds.path, fg: "#D12228" },
  melonds: { label: t("Émulateur DS"), path: siNintendods.path, fg: "#D12228" },
  flycast: { label: t("Émulateur Dreamcast"), path: siSega.path, fg: "#0089CF" },
  xemu: { label: t("Émulateur Xbox"), path: XBOX, fg: "#107C10" },
  nintendoemu: { label: t("Émulateur Nintendo"), path: siNintendo.path, fg: "#E60012" },
  arcade: { label: "Arcade (TeknoParrot, MAME)", path: ARCADE, fg: "#E8407F", evenodd: true },
  dos: { label: "DOS (DOSBox, ScummVM)", path: FLOPPY, fg: "#2A1F3D", evenodd: true },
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
  // Émulateurs, du plus précis au plus général (RetroArch passe avant : ses cœurs portent le nom des consoles).
  [/retroarch|libretro/i, "retroarch"],
  [/dolphin|primehack/i, "dolphin"],
  [/cemu/i, "cemu"],
  [/yuzu|ryujinx|citron|eden-|sudachi|suyu|lichii|kenji-?nx/i, "switchemu"],
  [/pcsx2/i, "pcsx2"],
  [/rpcs3/i, "rpcs3"],
  [/shadps4|\/CUSA\d{5}\//i, "shadps4"], // CUSA00000 : numéro des jeux PS4
  [/ppsspp/i, "ppsspp"],
  [/vita3k/i, "vita3k"],
  [/duckstation|swanstation|mednafen|pcsx-?rearmed/i, "psx"],
  [/citra|lime3ds|azahar/i, "citra"],
  [/melonds|desmume/i, "melonds"],
  [/flycast|redream/i, "flycast"],
  [/xemu|xenia/i, "xemu"],
  [/mgba|snes9x|bsnes|nestopia|mesen|mupen|simple64|ares\b/i, "nintendoemu"],
  [/teknoparrot|\bmame\b|fbneo|finalburn|supermodel/i, "arcade"],
  [/dosbox|scummvm/i, "dos"],
];
// Dossier de jeux d'émulation (…/roms/<console>/…) : la console d'après le nom du dossier.
const ROM_DIRS: [RegExp, StoreId][] = [
  [/^switch2?$/, "switchemu"], [/^ps2$/, "pcsx2"], [/^ps3$/, "rpcs3"], [/^ps4$/, "shadps4"], [/^psp$/, "ppsspp"], [/^psvita$/, "vita3k"],
  [/^(psx|ps1|playstation)$/, "psx"], [/^(gc|gamecube|wii)$/, "dolphin"], [/^wiiu$/, "cemu"], [/^(n3ds|3ds)$/, "citra"], [/^nds$/, "melonds"],
  [/^(dreamcast|dc|naomi)$/, "flycast"], [/^(xbox|xbox360)$/, "xemu"], [/^(nes|snes|sfc|n64|gb|gbc|gba|virtualboy|fds)$/, "nintendoemu"],
  [/^(arcade|mame|fbneo|teknoparrot|model2|model3)$/, "arcade"], [/^(dos|pc|scummvm)$/, "dos"],
];
const GENERIC_EMU = /\/emulation\/|emudeck|retrodeck|es-de|emulationstation|\/roms\//i;

interface Source { store: StoreId | null; installed?: boolean }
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
  const dir = /\/roms\/([^/"]+)\//i.exec(all)?.[1]?.toLowerCase();
  if (dir) for (const [re, id] of ROM_DIRS) if (re.test(dir)) return { store: id };
  if (GENERIC_EMU.test(all)) return { store: "emu" };
  return { store: null };
}

// Boutique du jeu (overview Steam) ; null si inconnue (jeu local, application…).
// Boutiques « émulateur » : le jeu est une ROM (pas de note ProtonDB, pas de fiche Steam).
export const EMU_STORES = new Set<StoreId>(["emu", "retroarch", "dolphin", "cemu", "switchemu", "pcsx2", "rpcs3", "shadps4", "ppsspp", "vita3k", "psx",
  "citra", "melonds", "flycast", "xemu", "nintendoemu", "arcade", "dos"]);

export function storeOf(o: any): StoreId | null {
  if (!o) return null;
  if (o.app_type !== SHORTCUT_TYPE) return "steam";
  let s = sources.get(o.appid);
  if (!s) { s = classify(o.appid); sources.set(o.appid, s); }
  return s.store;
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

let timer: number | undefined;
export function startStores() {
  stopStores();
  refresh();
  // Installations et nouveaux raccourcis : on relit de temps en temps.
  timer = window.setInterval(refresh, 120000);
}
export function stopStores() {
  if (timer) window.clearInterval(timer);
  timer = undefined;
}
