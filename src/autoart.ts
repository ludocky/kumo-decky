// Illustrations automatiques : pour les jeux hors Steam sans jaquette, fond ou logo, Kumo prend la première
// image de SteamGridDB (avec la clé de l'utilisateur) et la pose par la fonction officielle de Steam.
// Seuls les emplacements vides sont remplis : une image choisie (par l'utilisateur, Unifideck…) n'est
// jamais remplacée. Un jeu introuvable sur SteamGridDB n'est pas recherché à nouveau avant 7 jours.
import { callable, toaster } from "@decky/api";
import { tn } from "./i18n";
import { playing } from "./playing";
import { applyArt } from "./ui/Artwork";

/* eslint-disable @typescript-eslint/no-explicit-any */
const w = window as any;
const SHORTCUT = 1073741824;
const RETRY_MS = 7 * 24 * 3600 * 1000;

const hasKey = callable<[], boolean>("sgdb_has_key");
const findGames = callable<[appid: number, name: string, steam: boolean], { games?: { id: number; name: string }[]; error?: string }>("sgdb_find");
const getAssets = callable<[gameId: number, kind: string, page: number], { items?: { url: string }[]; error?: string }>("sgdb_assets");

let aborted = false; // arrêt demandé (réglage coupé, Kumo déchargé)
type Kind = "capsule" | "hero" | "logo";
const TYPE: Record<Kind, number> = { capsule: 0, hero: 1, logo: 2 };

// Réglage (gardé dans le navigateur de Steam ; désactivé par défaut).
const KEY_ON = "kumo:auto-art";
const KEY_TRIED = "kumo:auto-art-tried";
export const autoArtOn = (): boolean => { try { return localStorage.getItem(KEY_ON) === "1"; } catch { return false; } };
export const setAutoArtOn = (v: boolean) => {
  try { localStorage.setItem(KEY_ON, v ? "1" : "0"); } catch { /* sans stockage */ }
  if (!v) { aborted = true; return; } // coupé en route : la recherche s'arrête au jeu suivant
  if (state.running) aborted = false; else runAutoArt(false); // remis aussitôt : elle continue
};
const tried = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(KEY_TRIED) || "{}"); } catch { return {}; } };
const markTried = (appid: number) => { try { const m = tried(); m[appid] = Date.now(); localStorage.setItem(KEY_TRIED, JSON.stringify(m)); } catch { /* sans stockage */ } };

// Jeux hors Steam et emplacements vides.
const urls = (fn: string, o: any): number => { try { return (w.appStore[fn](o) ?? []).length; } catch { return 1; } };
export function missingArt(): { appid: number; name: string; kinds: Kind[] }[] {
  const out: { appid: number; name: string; kinds: Kind[] }[] = [];
  for (const o of (w.appStore?.allApps ?? []) as any[]) {
    if (o?.app_type !== SHORTCUT) continue;
    const kinds: Kind[] = [];
    if (!urls("GetCustomVerticalCapsuleURLs", o)) kinds.push("capsule");
    if (!urls("GetCustomHeroImageURLs", o)) kinds.push("hero");
    if (!urls("GetCustomLogoImageURLs", o)) kinds.push("logo");
    if (kinds.length) out.push({ appid: o.appid, name: String(o.display_name ?? ""), kinds });
  }
  return out;
}
export const missingCounts = () => {
  const m = missingArt();
  return { capsule: m.filter((x) => x.kinds.includes("capsule")).length, hero: m.filter((x) => x.kinds.includes("hero")).length, logo: m.filter((x) => x.kinds.includes("logo")).length };
};

// Progression, suivie par le menu Decky.
export interface AutoArtState { running: boolean; done: number; total: number; added: Record<Kind, number>; nokey?: boolean }
let state: AutoArtState = { running: false, done: 0, total: 0, added: { capsule: 0, hero: 0, logo: 0 } };
const listeners = new Set<() => void>();
export const autoArtState = () => state;
export const onAutoArt = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const emit = (s: Partial<AutoArtState>) => { state = { ...state, ...s }; listeners.forEach((f) => f()); };

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Nom comparable : sans accents, symboles, (région) ni [version], chiffres romains en chiffres.
// SteamGridDB doit avoir exactement ce jeu : un outil ou un nom approchant ne reçoit rien plutôt
// que l'image d'un autre jeu.
const ROMAN: Record<string, string> = { ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10" };
const nameKey = (s: string): string =>
  s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[\(\[][^\)\]]*[\)\]]/g, " ").replace(/[™®©]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").map((x) => ROMAN[x] ?? x).join(" ");

// Un jeu : la première image de chaque emplacement vide ; renvoie les emplacements remplis.
async function fillOne(g: { appid: number; name: string; kinds: Kind[] }): Promise<Kind[]> {
  const got: Kind[] = [];
  // « Essayé » seulement si SteamGridDB a vraiment répondu : sans réseau au démarrage, tous les jeux étaient mis
  // de côté 7 jours.
  let answered = false;
  try {
    const r = await findGames(g.appid, g.name, false);
    answered = !!r && !r.error;
    // Même nom, ou même nom jusqu'au sous-titre (« Cotton Rock 'n' Roll: Superlative Night Dreams »).
    const want = nameKey(g.name);
    const base = (s: string) => nameKey(s.split(":")[0]);
    const id = want ? r?.games?.find((x) => nameKey(x.name) === want || base(x.name) === want || base(g.name) === nameKey(x.name))?.id : undefined;
    if (id) {
      for (const k of g.kinds) {
        if (aborted) return got;
        const a = await getAssets(id, k, 0);
        const src = a?.items?.[0]?.url;
        if (src && (await applyArt(g.appid, TYPE[k], src))) got.push(k);
        await pause(200);
      }
    }
  } catch { answered = false; /* SteamGridDB injoignable : retenté plus tard */ }
  if (!got.length && answered) markTried(g.appid);
  return got;
}
// Réglage de test : un seul jeu (window.__kumoAutoArtOne(appid)).
w.__kumoAutoArtOne = (appid: number) => { const g = missingArt().find((x) => x.appid === appid); return g ? fillOne(g) : Promise.resolve([]); };

// all : « Compléter maintenant » (aussi les jeux introuvables la dernière fois) ; sinon seulement les nouveaux.
export async function runAutoArt(all: boolean): Promise<void> {
  if (state.running) return;
  aborted = false;
  if (!(await hasKey().catch(() => false))) { emit({ nokey: true }); return; }
  if (aborted) return;
  const recent = tried();
  const list = missingArt().filter((x) => all || !(Date.now() - (recent[x.appid] ?? 0) < RETRY_MS));
  emit({ running: true, done: 0, total: list.length, added: { capsule: 0, hero: 0, logo: 0 }, nokey: false });
  const added = { capsule: 0, hero: 0, logo: 0 };
  for (const g of list) {
    // Lancée toute seule, elle attend la fin de la partie (réseau et processeur au jeu) ; demandée à la main, elle continue.
    while (!all && !aborted && playing()) await pause(5000);
    if (aborted) break;
    const got = await fillOne(g);
    if (aborted) break;
    for (const k of got) added[k]++;
    emit({ done: state.done + 1, added: { ...added } });
    await pause(250);
  }
  emit({ running: false });
  if (aborted) return;
  const n = added.capsule + added.hero + added.logo;
  if (n > 0) {
    toaster.toast({
      title: tn(n, "Kumo · {n} illustration ajoutée", "Kumo · {n} illustrations ajoutées"),
      body: [added.capsule && tn(added.capsule, "{n} jaquette", "{n} jaquettes"), added.hero && tn(added.hero, "{n} fond", "{n} fonds"),
        added.logo && tn(added.logo, "{n} logo", "{n} logos")].filter(Boolean).join(", "),
    });
  }
}

// Au démarrage de Steam, si le réglage est actif : les jeux ajoutés depuis la dernière fois.
let startTimer: number | undefined;
export function startAutoArt() {
  aborted = false;
  window.clearTimeout(startTimer);
  startTimer = window.setTimeout(() => { if (!aborted && autoArtOn()) runAutoArt(false); }, 90000);
}
export function stopAutoArt() { aborted = true; window.clearTimeout(startTimer); startTimer = undefined; }
