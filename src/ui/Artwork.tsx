// Illustrations d'un jeu (jaquette, fond, logo, bannière, icône des jeux hors Steam) sans autre plugin : images de SteamGridDB
// (avec la clé gratuite de l'utilisateur) ou fichier du Deck, posées par la fonction officielle de Steam.
// Elles sont gardées par Steam lui-même : elles restent même si Kumo est désinstallé.
import { callable, openFilePicker } from "@decky/api";
import { Focusable, TextField } from "@decky/ui";
import { FC, useEffect, useRef, useState } from "react";
import { siRetroarch } from "simple-icons";
import { isFr, t, tn } from "../i18n";
import * as L from "../library";
import * as S from "../steam";
import { emuInfo, romFile, romStem } from "../stores";
import { Glyph } from "./glyphs";
import { Img, useGameIcon } from "./Img";
import * as I from "./icons";
import { backText, Page, Press, TopBar } from "./Pages";
import { KIcon } from "./iconset";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const ROUTE_ARTWORK = "/kumo/illustrations/:appid";

type Kind = "capsule" | "hero" | "logo" | "header" | "icon";
// Emplacements de Steam (ELibraryAssetType) : 0 jaquette, 1 fond, 2 logo, 3 bannière.
// L'icône n'en est pas un : Steam ne la change que pour un raccourci, depuis un fichier (ICON).
const ICON = -1;
const ALL_KINDS: { k: Kind; label: string; type: number }[] = [
  { k: "capsule", label: t("Jaquette"), type: 0 },
  { k: "hero", label: t("Fond"), type: 1 },
  { k: "logo", label: t("Logo"), type: 2 },
  { k: "header", label: t("Bannière"), type: 3 },
  { k: "icon", label: t("Icône"), type: ICON },
];
// Phrases entières par emplacement (accords et traduction plus simples).
const APPLYING: Record<Kind, string> = { capsule: t("Pose de la jaquette…"), hero: t("Pose du fond…"), logo: t("Pose du logo…"), header: t("Pose de la bannière…"), icon: t("Pose de l'icône…") };
const TOAST_MS = 3500; // durée d'affichage d'une notification (l'animation CSS dure autant)
const DONE: Record<Kind, string> = { capsule: t("C'est fait : la jaquette est changée."), hero: t("C'est fait : le fond est changé."), logo: t("C'est fait : le logo est changé."), header: t("C'est fait : la bannière est changée."), icon: t("C'est fait : l'icône est changée.") };
const RESET: Record<Kind, string> = { capsule: t("Jaquette d'origine remise."), hero: t("Fond d'origine remis."), logo: t("Logo d'origine remis."), header: t("Bannière d'origine remise."), icon: t("Icône d'origine remise.") };

interface SGame { id: number; name: string; year: number | null }
interface Asset { id: number; url: string; thumb: string; w: number; h: number; style: string; author: string }

const hasKey = callable<[], boolean>("sgdb_has_key");
const setKey = callable<[key: string], string>("sgdb_set_key");
const findGames = callable<[appid: number, name: string, steam: boolean], { games?: SGame[]; error?: string }>("sgdb_find");
const getAssets = callable<[gameId: number, kind: string, page: number], { items?: Asset[]; error?: string }>("sgdb_assets");
const imageB64 = callable<[src: string], { data?: string; ext?: string; error?: string }>("image_b64");
const iconSave = callable<[appid: number, src: string, account: string], { path?: string; error?: string }>("icon_save");
const iconOriginal = callable<[appid: number], { path?: string; none?: boolean }>("icon_original");
// Vignettes libres de RetroArch (jeux émulés), en plus de SteamGridDB.
interface RItem { id: string; url: string; thumb: string; dir: string; tags: string[] }
const retroAssets = callable<[console: string, rom: string, name: string, kind: string], { items?: RItem[]; title?: string; versions?: number; error?: string }>("retro_assets");
const RETRO_CONSOLES = new Set(["nes", "snes", "n64", "virtualboy", "gb", "gbc", "gba", "gc", "wii", "wiiu", "nds", "n3ds", "psx", "ps2", "ps3", "ps4",
  "psp", "psvita", "xboxog", "xbox360", "megadrive", "mastersystem", "gamegear", "megacd", "sega32x", "saturn", "dreamcast", "neogeo", "ngp",
  "wonderswan", "pcengine", "threedo", "colecovision", "intellivision", "vectrex", "atari", "lynx", "jaguar", "atarist", "commodore", "amstradcpc",
  "msx", "zxspectrum", "amiga", "arcade", "capcom", "segaarcade", "dos", "scummvm"]);
// ScreenScraper (jeux émulés) : identifiants développeur fournis avec Kumo, compte de l'utilisateur dans le menu Decky.
interface SItem { id: string; ref: string; type: string; region: string }
interface SQuota { today?: number; max?: number }
const ssAssets = callable<[console: string, rom: string, name: string, kind: string], { items?: SItem[]; title?: string; error?: string; quota?: SQuota }>("ss_assets");
const ssState = callable<[], { dev: boolean; user: string; quota: SQuota }>("ss_state");
// Vignettes ScreenScraper : demandées au backend une par une (le compte n'a souvent qu'un fil), gardées en mémoire.
// L'interface ne reçoit que l'image : jamais l'adresse, qui contient les identifiants.
const ssMedia = callable<[ref: string, full: boolean], { uri?: string; w?: number; h?: number; error?: string }>("ss_media");
const ssThumbs = new Map<string, { uri: string; w: number; h: number }>();
let ssQueue: Promise<unknown> = Promise.resolve();
// wanted : la vignette est encore affichée (sinon elle n'est pas demandée, en changeant d'onglet par exemple).
function ssThumb(ref: string, full: boolean, wanted: () => boolean): Promise<{ uri: string; w: number; h: number } | null> {
  const k = (full ? "f|" : "t|") + ref;
  const hit = ssThumbs.get(k);
  if (hit) return Promise.resolve(hit);
  const job = ssQueue.then(() => (wanted() ? ssMedia(ref, full) : null)).then((r) => {
    if (!r?.uri) return null;
    const v = { uri: r.uri, w: r.w ?? 0, h: r.h ?? 0 };
    if (ssThumbs.size > 120) ssThumbs.delete(ssThumbs.keys().next().value as string);
    ssThumbs.set(k, v);
    return v;
  }).catch(() => null);
  ssQueue = job;
  return job;
}
const SsImg: FC<{ a: SItem; full: boolean; onReady: (v: { uri: string; w: number; h: number }) => void }> = ({ a, full, onReady }) => {
  const [v, setV] = useState(() => ssThumbs.get((full ? "f|" : "t|") + a.ref) ?? null);
  useEffect(() => {
    let live = true;
    ssThumb(a.ref, full, () => live).then((x) => { if (live && x) { setV(x); onReady(x); } });
    return () => { live = false; };
  }, [a.ref, full]);
  return v ? <img src={v.uri} alt="" /> : <span className="kp-art-wait" />;
};
const SS_CONSOLES = new Set([...RETRO_CONSOLES, "switch"]);
const SS_TYPE: Record<string, string> = { "box-2D": t("Jaquette"), fanart: t("Fond HD"), ss: t("Capture en jeu"), sstitle: t("Écran titre"),
  wheel: t("Logo"), "wheel-hd": t("Logo HD"), screenmarquee: t("Bannière") };
const SS_REGIONS: Record<string, string> = { fr: t("France"), eu: t("Europe"), wor: t("Monde"), us: t("États-Unis"), jp: t("Japon"), de: t("Allemagne"),
  es: t("Espagne"), it: t("Italie"), uk: t("Royaume-Uni"), kr: t("Corée"), au: t("Australie"), br: t("Brésil"), cn: t("Chine"), nl: t("Pays-Bas"), se: t("Suède"), asi: t("Asie") };
const SS_ERR: Record<string, string> = {
  login: t("Ton compte ScreenScraper est refusé : vérifie-le dans le menu Decky de Kumo."),
  nouser: t("Connecte ton compte ScreenScraper dans le menu Decky de Kumo pour voir ses images."),
  quota: t("Quota du jour atteint sur ScreenScraper. Réessaie demain."), quotako: t("Quota du jour atteint sur ScreenScraper. Réessaie demain."),
  closed: t("ScreenScraper est fermé pour le moment, réessaie plus tard."), threads: t("ScreenScraper est occupé, réessaie dans un instant."),
};
const nf = (n: number) => n.toLocaleString(isFr ? "fr-FR" : "en-US");
type Src = "sgdb" | "retro" | "ss";
const RETRO_TYPE: Record<string, string> = { Named_Boxarts: t("Jaquette"), Named_Titles: t("Écran titre"), Named_Snaps: t("Capture en jeu"), Named_Logos: t("Logo") };
const REGIONS: Record<string, string> = {
  Europe: t("Europe"), USA: t("États-Unis"), Japan: t("Japon"), France: t("France"), Germany: t("Allemagne"), Spain: t("Espagne"), Italy: t("Italie"),
  World: t("Monde"), Korea: t("Corée"), Asia: t("Asie"), Australia: t("Australie"), UK: t("Royaume-Uni"), Netherlands: t("Pays-Bas"), Brazil: t("Brésil"),
  China: t("Chine"), Taiwan: t("Taïwan"), Canada: t("Canada"), Sweden: t("Suède"), Scandinavia: t("Scandinavie"),
};
const STAGES: Record<string, string> = { beta: t("bêta"), proto: t("prototype"), demo: t("démo"), sample: t("démo"), kiosk: t("borne de démo"), debug: t("version de test") };
// « Jaquette · Europe · disque 2 » d'après les étiquettes du nom No-Intro / Redump.
const retroLabel = (it: RItem) => {
  const parts: string[] = [];
  for (const tag of it.tags) {
    if (REGIONS[tag]) parts.push(REGIONS[tag]);
    else if (/^Disc (\d+)$/i.test(tag)) parts.push(t("disque {n}", { n: tag.slice(5) }));
    else if (/^Bonus Disc$/i.test(tag)) parts.push(t("disque bonus"));
    else if (/^Rev \w+$/i.test(tag)) parts.push(t("rév. {n}", { n: tag.slice(4) }));
    else if (/^v\d/.test(tag)) parts.push(tag);
    else if (STAGES[tag.toLowerCase()]) parts.push(STAGES[tag.toLowerCase()]);
  }
  return [RETRO_TYPE[it.dir] ?? "", ...parts].filter(Boolean).join(" · ");
};
const IcGrid: FC<{ s: number }> = ({ s }) => {
  const q = s / 2 - 1.5;
  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} aria-hidden="true">
      <rect width={q} height={q} rx={2} fill="#fff" /><rect x={s - q} width={q} height={q} rx={2} fill="#fff" opacity={0.7} />
      <rect y={s - q} width={q} height={q} rx={2} fill="#fff" opacity={0.7} /><rect x={s - q} y={s - q} width={q} height={q} rx={2} fill="#fff" />
    </svg>
  );
};
const IcRetro: FC<{ s: number }> = ({ s }) => <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d={siRetroarch.path} /></svg>;
// Numéro de compte (32 bits) de l'utilisateur connecté : son dossier userdata.
const accountId = (): string => {
  try { return String(BigInt((window as any).App?.m_CurrentUser?.strSteamID ?? "0") - 76561197960265728n); } catch { return ""; }
};

const SHORTCUT = 1073741824;
const appidFromPath = (): number | null => {
  const m = /\/kumo\/illustrations\/(\d+)/.exec(window.location.pathname);
  return m ? Number(m[1]) : null;
};

export async function applyArt(appid: number, type: number, src: string): Promise<boolean> {
  if (type === ICON) {
    const r = await iconSave(appid, src, accountId());
    if (!r?.path) return false;
    try { await (window as any).SteamClient.Apps.SetShortcutIcon(appid, r.path); L.iconChanged(); return true; } catch (e) { console.error("[Kumo] icône", e); return false; }
  }
  const img = await imageB64(src);
  if (!img?.data) return false;
  try {
    await (window as any).SteamClient.Apps.SetCustomArtworkForApp(appid, img.data, img.ext, type);
    return true;
  } catch (e) { console.error("[Kumo] illustration", e); return false; }
}
async function reset(appid: number, type: number) {
  if (type === ICON) {
    const r = await iconOriginal(appid);
    if (r?.none) return false;
    try { await (window as any).SteamClient.Apps.SetShortcutIcon(appid, r?.path ?? ""); L.iconChanged(); return true; } catch { return false; }
  }
  try { await (window as any).SteamClient.Apps.ClearCustomArtworkForApp(appid, type); return true; } catch { return false; }
}

// Clé SteamGridDB absente : explication et champ pour la coller.
const KeyCard: FC<{ onDone: () => void }> = ({ onDone }) => {
  const [v, setV] = useState("");
  const [msg, setMsg] = useState("");
  return (
    <div className="kp-card kp-art-key">
      <h2 className="kp-art-h">{t("Clé SteamGridDB")}</h2>
      <p className="kp-muted">{t("Pour chercher des images, il faut une clé gratuite et personnelle : crée un compte sur steamgriddb.com, puis Préférences → API → « Générer une clé ». Colle-la ici une seule fois.")}</p>
      <Focusable className="kp-art-keyrow" flow-children="row" noFocusRing>
        <div className="kp-art-field"><TextField value={v} onChange={(e) => setV(e.target.value)} bIsPassword placeholder={t("Ta clé SteamGridDB")} /></div>
        <Press className="kp-tab kp-big kp-green" onPress={async () => { setMsg(t("Vérification…")); const err = await setKey(v); setMsg(err ? t(err) : ""); if (!err) onDone(); }}>{t("Enregistrer")}</Press>
      </Focusable>
      {msg && <span className="kp-muted">{msg}</span>}
      <p className="kp-muted">{t("Sans clé, tu peux quand même choisir une image du Deck avec « Depuis un fichier ».")}</p>
    </div>
  );
};

export const ArtworkPage: FC = () => {
  const appid = appidFromPath();
  const g = appid ? L.gameById(appid) : null;
  const [kind, setKind] = useState<Kind>("capsule");
  const [key, setKeyState] = useState<boolean | null>(null);
  const [games, setGames] = useState<SGame[]>([]);
  const [game, setGame] = useState<SGame | null>(null);
  const [search, setSearch] = useState<string | null>(null);
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [assetsKo, setAssetsKo] = useState(false); // SteamGridDB n'a pas répondu pour les images…
  const [findKo, setFindKo] = useState(false); // … ou pour la recherche du jeu
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const focusAt = useRef<number | null>(null);
  useEffect(() => {
    const i = focusAt.current;
    if (i === null) return;
    focusAt.current = null;
    const el = gridRef.current?.querySelectorAll<HTMLElement>(".kp-art-item")[i];
    // Deux essais : Steam replace parfois la sélection juste après l'ajout des images.
    if (el) { window.setTimeout(() => el.focus(), 30); window.setTimeout(() => { if (el.ownerDocument.activeElement !== el) el.focus(); }, 250); }
  }, [assets]);
  const [found, setFound] = useState(false); // recherche SteamGridDB terminée
  const emu = g ? emuInfo(g.raw) : null;
  const retroOk = !!emu && RETRO_CONSOLES.has(emu.id);
  const [retro, setRetro] = useState<{ items: RItem[]; title: string; versions: number; error?: string } | null>(null);
  const [rsearch, setRsearch] = useState<string | null>(null);
  const [picked, setPicked] = useState<Src | null>(null); // source choisie à la main (sinon : choix automatique)
  const [retroSize, setRetroSize] = useState("");
  const [ssDev, setSsDev] = useState(false);
  const ssOk = !!emu && ssDev && SS_CONSOLES.has(emu.id);
  const [ss, setSs] = useState<{ items: SItem[]; title: string; error?: string; quota?: SQuota } | null>(null);
  const [ssSize, setSsSize] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ t: string; ok?: boolean; wait?: boolean } | null>(null);
  const [applied, setApplied] = useState<Record<string, number | string>>({});
  const [preview, setPreview] = useState<Partial<Record<Kind, string>>>({});
  const [curBroken, setCurBroken] = useState(false);
  const [icon, iconKo] = useGameIcon(g);
  const [arm, setArm] = useState<Kind | null>(null);
  // « Revenir à l'original » efface l'image choisie : un second appui le confirme (4 s).
  useEffect(() => { if (!arm) return; const id = window.setTimeout(() => setArm(null), 4000); return () => window.clearTimeout(id); }, [arm]);
  // L'icône ne se change que pour un jeu hors Steam (raccourci).
  const KINDS = g?.raw?.app_type === SHORTCUT ? ALL_KINDS : ALL_KINDS.filter((x) => x.k !== "icon");
  const activeKind = KINDS.find((x) => x.k === kind) ?? KINDS[0];
  const type = activeKind.type;
  const curSrc = !g ? null
    : preview[kind] ?? (kind === "capsule" ? L.verticalImage(g) : kind === "hero" ? L.heroImage(g) : kind === "logo" ? L.logoImage(g) : kind === "header" ? L.headerImage(g) : icon);

  useEffect(() => { setCurBroken(false); }, [g?.appid, kind, curSrc]);
  useEffect(() => { hasKey().then(setKeyState).catch(() => setKeyState(false)); }, []);
  // Message en notification : il s'efface tout seul (sauf « en cours… ») et quand on change d'onglet.
  useEffect(() => {
    if (!status || status.wait) return;
    const id = setTimeout(() => setStatus(null), TOAST_MS);
    return () => clearTimeout(id);
  }, [status]);
  useEffect(() => setStatus((s) => (s?.wait ? s : null)), [kind]);
  // Jeu correspondant sur SteamGridDB : par numéro Steam, sinon par nom.
  useEffect(() => {
    if (!g || !key) return;
    let live = true; // une réponse arrivée après un autre choix est ignorée
    setFound(false); setFindKo(false);
    findGames(g.appid, search ?? g.name, search === null && g.raw?.app_type !== SHORTCUT).then((r) => {
      if (!live) return;
      const list = r?.games ?? [];
      setGames(list);
      setGame(list[0] ?? null);
      setFound(true);
      setFindKo(!r || r.error === "net"); // panne : ce n'est pas « jeu introuvable »
    }).catch(() => { if (live) { setGames([]); setGame(null); setFound(true); setFindKo(true); } });
    return () => { live = false; };
  }, [g?.appid, key, search]);
  useEffect(() => {
    setAssets(null); setAssetsKo(false); setPage(0); setMore(false);
    if (!game) return;
    let live = true;
    getAssets(game.id, kind, 0).then((r) => {
      if (!live) return;
      setAssets(r?.items ?? []); setMore((r?.items?.length ?? 0) >= 50);
      setAssetsKo(!r || !!r.error); // panne : ce n'est pas « aucune image »
    }).catch(() => { if (live) { setAssets([]); setAssetsKo(true); } });
    return () => { live = false; };
  }, [game?.id, kind]);

  // Autre jeu : source et recherche RetroArch repartent de zéro.
  useEffect(() => { setPicked(null); setRsearch(null); }, [g?.appid]);
  useEffect(() => { ssState().then((r) => setSsDev(!!r?.dev)).catch(() => setSsDev(false)); }, []);
  // Images ScreenScraper : une seule requête par jeu (gardée 90 jours par Kumo), puis le tri par emplacement.
  useEffect(() => {
    setSs(null); setSsSize({});
    if (!g || !emu || !ssOk) return;
    let live = true;
    ssAssets(emu.id, romFile(g.appid), g.name, kind)
      .then((r) => { if (live) setSs({ items: r?.items ?? [], title: r?.title ?? "", error: r?.error, quota: r?.quota }); })
      .catch(() => live && setSs({ items: [], title: "", error: "net" }));
    return () => { live = false; };
  }, [g?.appid, kind, ssOk]);
  // Vignettes RetroArch du jeu émulé, pour l'onglet affiché (par nom de fichier, puis par titre).
  useEffect(() => {
    setRetro(null); setRetroSize("");
    if (!g || !emu || !retroOk) return;
    let live = true;
    retroAssets(emu.id, rsearch === null ? romStem(g.appid) : "", rsearch ?? g.name, kind)
      .then((r) => { if (live) setRetro({ items: r?.items ?? [], title: r?.title ?? "", versions: r?.versions ?? 0, error: r?.error }); })
      .catch(() => live && setRetro({ items: [], title: "", versions: 0, error: "net" }));
    return () => { live = false; };
  }, [g?.appid, kind, rsearch, retroOk]);

  const focusKindTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => { if (focusKindTimer.current) window.clearTimeout(focusKindTimer.current); }, []);
  // Grille affichée (jeu et onglet) : la suite demandée pour une autre grille est ignorée à son arrivée.
  const gridOf = useRef("");
  gridOf.current = `${game?.id ?? 0}|${kind}`;
  const moreBusy = useRef("");

  if (!g) return <Page underHeader><TopBar /><div className="kp-empty">{t("Jeu introuvable.")}</div></Page>;

  // Source affichée : celle choisie à la main, sinon RetroArch quand SteamGridDB n'a rien pour cet onglet.
  const sgdbEmpty = key === false || (key === true && found && !game) || (!!game && assets !== null && assets.length === 0);
  // SteamGridDB vide : ScreenScraper (meilleures images) s'il en a, sinon RetroArch.
  const auto: Src = !sgdbEmpty ? "sgdb" : (ss?.items.length ?? 0) > 0 ? "ss" : (retro?.items.length ?? 0) > 0 ? "retro" : "sgdb";
  const src: Src = !retroOk && !ssOk ? "sgdb" : (picked === "retro" && !retroOk) || (picked === "ss" && !ssOk) ? auto : picked ?? auto;
  const ssLabel = (a: SItem) => [SS_TYPE[a.type] ?? a.type, a.type === "box-2D" ? SS_REGIONS[a.region] : ssSize[a.id]].filter(Boolean).join(" · ");
  const wide = kind === "hero" || kind === "header";

  // Voir plus : la suite s'ajoute à la grille et la manette se pose sur la première nouvelle image
  // (le bouton changeait de place ou disparaissait, et la sélection était perdue).
  const loadMore = () => {
    if (!game) return;
    const p = page + 1;
    const grid = gridOf.current;
    if (moreBusy.current === grid) return; // une suite à la fois
    moreBusy.current = grid;
    const failed = () => setStatus({ t: t("SteamGridDB ne répond pas. Vérifie la connexion.") });
    getAssets(game.id, kind, p).then((r) => {
      if (gridOf.current !== grid) return; // autre jeu ou autre onglet entre-temps
      if (r?.error) { failed(); return; }
      const have = new Set((assets ?? []).map((a) => a.id));
      const fresh = (r?.items ?? []).filter((a) => !have.has(a.id));
      if (fresh.length) focusAt.current = assets?.length ?? 0;
      setAssets([...(assets ?? []), ...fresh]); setPage(p); setMore((r?.items?.length ?? 0) >= 50);
    }).catch(() => { if (gridOf.current === grid) failed(); })
      .finally(() => { if (moreBusy.current === grid) moreBusy.current = ""; });
  };
  const choose = async (url: string, id?: number | string, thumb?: string) => {
    setStatus({ t: APPLYING[kind], wait: true });
    const ok = await applyArt(g.appid, type, url);
    setStatus(ok ? { t: DONE[kind], ok: true } : { t: t("Impossible de poser cette image.") });
    if (ok) {
      if (id !== undefined) setApplied((a) => ({ ...a, [kind]: id }));
      if (thumb || /^https?:\/\//i.test(url)) setPreview((p) => ({ ...p, [kind]: thumb || url }));
    }
  };
  const fromFile = async () => {
    try {
      const r = await openFilePicker(0 as any, "/home/deck", true, true, undefined, ["png", "jpg", "jpeg"]);
      if (r?.realpath || r?.path) await choose(r.realpath || r.path);
    } catch { /* fenêtre fermée */ }
  };
  const availSrcs: Src[] = ["sgdb", ...(retroOk ? ["retro" as Src] : []), ...(ssOk ? ["ss" as Src] : [])];
  const stepSrc = (dir: -1 | 1, evt?: any) => {
    if (availSrcs.length <= 1) return;
    const i = (availSrcs.indexOf(src) + dir + availSrcs.length) % availSrcs.length;
    setPicked(availSrcs[i]);
    const doc: Document | undefined = evt?.target?.ownerDocument;
    const tabs = Array.from(doc?.querySelectorAll<HTMLElement>(".kp-art-match .kp-art-src") ?? []);
    if (doc && tabs.includes(doc.activeElement as HTMLElement)) tabs[i]?.focus();
  };
  const onButtonDown = (evt: any) => {
    const b = evt?.detail?.button;
    if (b !== 5 && b !== 6) return; // L1 / R1 : emplacement précédent / suivant
    const i = (KINDS.findIndex((x) => x.k === kind) + (b === 6 ? 1 : -1) + KINDS.length) % KINDS.length;
    setKind(KINDS[i].k);
    // La sélection de la manette suit l'onglet quand elle est dans la rangée : un seul onglet en surbrillance.
    const doc: Document | undefined = evt?.target?.ownerDocument;
    const tabs = Array.from(doc?.querySelectorAll<HTMLElement>(".kp-art-tools .kp-art-kind") ?? []);
    if (doc && tabs.includes(doc.activeElement as HTMLElement)) tabs[i]?.focus();
  };

  const pickKind = (k: Kind, delay = 0) => {
    if (focusKindTimer.current) window.clearTimeout(focusKindTimer.current);
    if (!delay) { setKind(k); return; }
    focusKindTimer.current = window.setTimeout(() => setKind(k), delay);
  };

  return (
    <Page underHeader className="kp-art" triggers={availSrcs.length > 1 ? stepSrc : undefined}>
      <TopBar />
      <div className="kp-art-head">
        <h1 className="kp-pill kp-art-pill">{t("Illustrations")}</h1>
        <span className="kp-art-game">{g.name}</span>
      </div>
      <Focusable className="kp-art-tools" flow-children="row" noFocusRing onButtonDown={onButtonDown}>
        <Press className="kp-tab" onPress={() => S.backTo(`/library/app/${g.appid}`)} label={t("Retour au jeu")}><KIcon n="retour" size={18} />{backText(t("‹ Retour"))}</Press>
        {KINDS.map((x) => (
          // Croix sur un onglet = cet onglet affiché (débouncé 150 ms pour ne pas lancer d'appels en traversant les onglets).
          <Press key={x.k} className={`kp-tab kp-art-kind ${kind === x.k ? "kp-on" : ""}`} onPress={() => pickKind(x.k)} onFocus={() => pickKind(x.k, 150)} preferred={kind === x.k} autoFocus={x.k === "capsule"}>{x.label}</Press>
        ))}
        <span className="kp-art-gap" />
        <Press className="kp-tab" onPress={fromFile}><I.IcDisk size={18} />{t("Depuis un fichier")}</Press>
        <Press className="kp-tab kp-soft" onPress={async () => {
          if (arm !== kind) { setArm(kind); return; }
          setArm(null);
          const ok = await reset(g.appid, type);
          setStatus(ok ? { t: RESET[kind], ok: true } : { t: t("Rien à remettre.") });
          setApplied((a) => { const n = { ...a }; delete n[kind]; return n; });
          setPreview((p) => { const n = { ...p }; delete n[kind]; return n; });
        }}>{arm === kind ? t("Confirmer ?") : t("Revenir à l'original")}</Press>
      </Focusable>

      <div className="kp-card kp-art-cur">
        <span className={`kp-art-cur-box kp-art-cur-${kind}`}>
          {curSrc && !curBroken ? <img src={curSrc} alt="" onError={() => { if (curSrc === icon) iconKo(); setCurBroken(true); }} /> : <span className="kp-art-cur-none">—</span>}
        </span>
        <div className="kp-art-cur-info">
          <span className="kp-art-cur-lab">{t("Illustration actuelle")} · {activeKind.label}</span>
          <span className={`kp-muted ${applied[kind] || preview[kind] ? "kp-art-ok" : ""}`}>
            {applied[kind] || preview[kind] ? t("Modifiée dans cette session") : curSrc && !curBroken ? t("Image actuellement affichée par Steam") : t("Aucune image actuelle")}
          </span>
        </div>
        <span className="kp-art-cur-hint">{t("Changer d'onglet")}<Glyph b="lb" /><Glyph b="rb" /></span>
      </div>

      {(retroOk || ssOk) && (
        <Focusable className="kp-art-match" flow-children="row" noFocusRing onButtonDown={onButtonDown}>
          <Glyph b="lt" cls="kp-gl kp-trig" onClick={() => stepSrc(-1)} />
          <Press className={`kp-tab kp-art-src ${src === "sgdb" ? "kp-on" : ""}`} onPress={() => setPicked("sgdb")} label={t("Images de SteamGridDB")}>
            <span className="kp-art-src-ic kp-art-src-sg"><IcGrid s={13} /></span>SteamGridDB
            {key && assets ? <i>{assets.length}{more ? "+" : ""}</i> : null}
          </Press>
          {retroOk && (
            <Press className={`kp-tab kp-art-src ${src === "retro" ? "kp-on" : ""}`} onPress={() => setPicked("retro")} label={t("Vignettes de RetroArch")}>
              <span className="kp-art-src-ic kp-art-src-ra"><IcRetro s={16} /></span>RetroArch
              {retro ? <i>{retro.items.length}</i> : null}
            </Press>
          )}
          {ssOk && (
            <Press className={`kp-tab kp-art-src ${src === "ss" ? "kp-on" : ""}`} onPress={() => setPicked("ss")} label={t("Images de ScreenScraper")}>
              <span className="kp-art-src-ic kp-art-src-ss"><b>SS</b></span>ScreenScraper
              {ss && !ss.error ? <i>{ss.items.length}</i> : null}
            </Press>
          )}
          <Glyph b="rt" cls="kp-gl kp-trig" onClick={() => stepSrc(1)} />
          <span className="kp-art-sep" />
          {src === "sgdb" && key && games.slice(0, 4).map((x) => (
            <Press key={x.id} className={`kp-tab ${game?.id === x.id ? "kp-on" : ""}`} onPress={() => setGame(x)}>{x.name}{x.year ? ` (${x.year})` : ""}</Press>
          ))}
          {src === "retro" && retro?.title && (
            <span className="kp-art-found">{retro.title} · {tn(retro.versions, "{n} version", "{n} versions")}</span>
          )}
          {src === "retro" && wide && retroSize && <span className="kp-art-warn">{t("{s} : un peu flou en grand fond", { s: retroSize })}</span>}
          {src === "ss" && ss?.title && <span className="kp-art-found">{ss.title}</span>}
          {src === "ss" && !!ss?.quota?.max && (
            <span className="kp-art-quota">{t("Quota du jour : {n} / {m}", { n: nf(ss.quota.today ?? 0), m: nf(ss.quota.max) })}</span>
          )}
          {(src === "retro" || (src === "sgdb" && key)) && (
            <div className="kp-art-field kp-art-search">
              <TextField placeholder={t("Chercher un autre jeu…")} onBlur={(e) => { const v = e.currentTarget.value.trim(); if (v) (src === "retro" ? setRsearch : setSearch)(v); }}
                onKeyDown={(e) => { if (e.key === "Enter") { const v = (e.currentTarget as HTMLInputElement).value.trim(); if (v) (src === "retro" ? setRsearch : setSearch)(v); } }} />
            </div>
          )}
        </Focusable>
      )}

      {src === "retro" && (
        <Focusable className={`kp-art-grid kp-art-${kind} ${wide ? "kp-art-r43" : ""}`} flow-children="grid" noFocusRing onButtonDown={onButtonDown}>
          {retro === null && <div className="kp-empty">{t("Recherche des images…")}</div>}
          {retro?.error === "net" && <div className="kp-empty">{t("RetroArch (GitHub) ne répond pas. Vérifie la connexion.")}</div>}
          {retro && !retro.error && retro.items.length === 0 && <div className="kp-empty">{t("Aucune image de ce type pour ce jeu dans RetroArch.")}</div>}
          {retro?.items.map((a, i) => (
            <Press key={a.id} className={`kp-art-item ${applied[kind] === a.id ? "kp-art-on" : ""}`} onPress={() => choose(a.url, a.id, a.thumb)} label={retroLabel(a)}>
              <span className="kp-art-img"><Img src={a.thumb} alt="" loading="lazy"
                onLoad={i === 0 && wide ? (e) => { const im = e.currentTarget; setRetroSize(`${im.naturalWidth} × ${im.naturalHeight}`); } : undefined} /></span>
              <span className="kp-art-by">{retroLabel(a)}</span>
            </Press>
          ))}
        </Focusable>
      )}

      {src === "ss" && (
        <Focusable className={`kp-art-grid kp-art-${kind} ${wide ? "kp-art-r169" : ""}`} flow-children="grid" noFocusRing onButtonDown={onButtonDown}>
          {ss === null && <div className="kp-empty">{t("Recherche des images…")}</div>}
          {ss?.error && <div className="kp-empty">{SS_ERR[ss.error] ?? t("ScreenScraper ne répond pas. Vérifie la connexion.")}</div>}
          {ss && !ss.error && ss.items.length === 0 && <div className="kp-empty">{t("Aucune image de ce type pour ce jeu sur ScreenScraper.")}</div>}
          {ss?.items.map((a) => (
            <Press key={a.id} className={`kp-art-item ${applied[kind] === a.id ? "kp-art-on" : ""}`} onPress={() => choose(a.ref, a.id, ssThumbs.get((wide ? "f|" : "t|") + a.ref)?.uri)} label={ssLabel(a)}>
              <span className="kp-art-img"><SsImg a={a} full={wide}
                onReady={wide ? (x) => { if (x.w && x.h) setSsSize((m) => ({ ...m, [a.id]: `${x.w} × ${x.h}` })); } : () => undefined} /></span>
              <span className="kp-art-by">{ssLabel(a)}</span>
            </Press>
          ))}
        </Focusable>
      )}

      {src === "sgdb" && key === false && <KeyCard onDone={() => setKeyState(true)} />}

      {src === "sgdb" && key && !retroOk && !ssOk && (
        <Focusable className="kp-art-match" flow-children="row" noFocusRing>
          <span className="kp-muted">{t("SteamGridDB :")}</span>
          {games.slice(0, 4).map((x) => (
            <Press key={x.id} className={`kp-tab ${game?.id === x.id ? "kp-on" : ""}`} onPress={() => setGame(x)}>{x.name}{x.year ? ` (${x.year})` : ""}</Press>
          ))}
          <div className="kp-art-field kp-art-search">
            <TextField placeholder={t("Chercher un autre jeu…")} onBlur={(e) => { const t = e.currentTarget.value.trim(); if (t) setSearch(t); }}
              onKeyDown={(e) => { if (e.key === "Enter") { const t = (e.currentTarget as HTMLInputElement).value.trim(); if (t) setSearch(t); } }} />
          </div>
        </Focusable>
      )}

      {src === "sgdb" && key && game && (
        <Focusable ref={gridRef} className={`kp-art-grid kp-art-${kind}`} flow-children="grid" noFocusRing onButtonDown={onButtonDown}>
          {assets === null && <div className="kp-empty">{t("Recherche des images…")}</div>}
          {assets?.length === 0 && <div className="kp-empty">{assetsKo ? t("SteamGridDB ne répond pas. Vérifie la connexion.") : t("Aucune image de ce type pour ce jeu.")}</div>}
          {assets?.map((a) => (
            <Press key={a.id} className={`kp-art-item ${applied[kind] === a.id ? "kp-art-on" : ""}`} onPress={() => choose(a.url, a.id, a.thumb)} label={t("Image de {who}", { who: a.author || "SteamGridDB" })}>
              <span className="kp-art-img"><Img src={a.thumb} alt="" loading="lazy" /></span>
              <span className="kp-art-by">{a.author || " "}</span>
            </Press>
          ))}
          {more && <Press className="kp-tab kp-art-more" onPress={loadMore}>{t("Voir plus")}</Press>}
        </Focusable>
      )}
      {src === "sgdb" && key && found && !game && games.length === 0 && <div className="kp-empty">{findKo ? t("SteamGridDB ne répond pas. Vérifie la connexion.") : t("Ce jeu n'est pas trouvé sur SteamGridDB. Essaie « Chercher un autre jeu ».")}</div>}

      {status && <div key={status.t} className={`kp-sel kp-art-status ${status.ok ? "kp-art-ok" : ""} ${status.wait ? "" : "kp-art-toast"}`} role="status">{status.t}</div>}
    </Page>
  );
};
