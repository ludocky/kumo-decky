// Illustrations d'un jeu (jaquette, fond, logo, bannière, icône des jeux hors Steam) sans autre plugin : images de SteamGridDB
// (avec la clé gratuite de l'utilisateur) ou fichier du Deck, posées par la fonction officielle de Steam.
// Elles sont gardées par Steam lui-même : elles restent même si Kumo est désinstallé.
import { callable, openFilePicker } from "@decky/api";
import { Focusable, TextField } from "@decky/ui";
import { FC, useEffect, useRef, useState } from "react";
import { t } from "../i18n";
import * as L from "../library";
import * as S from "../steam";
import { Glyph } from "./glyphs";
import * as I from "./icons";
import { Page, Press, TopBar } from "./Pages";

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
    try { await (window as any).SteamClient.Apps.SetShortcutIcon(appid, r.path); return true; } catch (e) { console.error("[Kumo] icône", e); return false; }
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
    try { await (window as any).SteamClient.Apps.SetShortcutIcon(appid, r?.path ?? ""); return true; } catch { return false; }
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
  const [status, setStatus] = useState<{ t: string; ok?: boolean; wait?: boolean } | null>(null);
  const [applied, setApplied] = useState<Record<string, number>>({});
  const [preview, setPreview] = useState<Partial<Record<Kind, string>>>({});
  const [curBroken, setCurBroken] = useState(false);
  // L'icône ne se change que pour un jeu hors Steam (raccourci).
  const KINDS = g?.raw?.app_type === SHORTCUT ? ALL_KINDS : ALL_KINDS.filter((x) => x.k !== "icon");
  const activeKind = KINDS.find((x) => x.k === kind) ?? KINDS[0];
  const type = activeKind.type;
  const curSrc = !g ? null
    : preview[kind] ?? (kind === "capsule" ? L.verticalImage(g) : kind === "hero" ? L.heroImage(g) : kind === "logo" ? L.logoImage(g) : kind === "header" ? L.headerImage(g) : L.iconImage(g));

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
    findGames(g.appid, search ?? g.name, search === null && g.raw?.app_type !== SHORTCUT).then((r) => {
      if (!live) return;
      const list = r?.games ?? [];
      setGames(list);
      setGame(list[0] ?? null);
      if (r?.error === "net") setStatus({ t: t("SteamGridDB ne répond pas. Vérifie la connexion.") });
    }).catch(() => live && setStatus({ t: t("SteamGridDB ne répond pas. Vérifie la connexion.") }));
    return () => { live = false; };
  }, [g?.appid, key, search]);
  useEffect(() => {
    setAssets(null); setPage(0); setMore(false);
    if (!game) return;
    let live = true;
    getAssets(game.id, kind, 0).then((r) => { if (live) { setAssets(r?.items ?? []); setMore((r?.items?.length ?? 0) >= 50); } })
      .catch(() => live && setAssets([]));
    return () => { live = false; };
  }, [game?.id, kind]);

  if (!g) return <Page underHeader><TopBar /><div className="kp-empty">{t("Jeu introuvable.")}</div></Page>;

  // Voir plus : la suite s'ajoute à la grille et la manette se pose sur la première nouvelle image
  // (le bouton changeait de place ou disparaissait, et la sélection était perdue).
  const loadMore = () => {
    if (!game) return;
    const p = page + 1;
    const from = assets?.length ?? 0;
    getAssets(game.id, kind, p).then((r) => {
      const n = r?.items?.length ?? 0;
      setAssets((a) => [...(a ?? []), ...(r?.items ?? [])]); setPage(p); setMore(n >= 50);
      if (n) focusAt.current = from;
    });
  };
  const choose = async (src: string, id?: number, thumb?: string) => {
    setStatus({ t: APPLYING[kind], wait: true });
    const ok = await applyArt(g.appid, type, src);
    setStatus(ok ? { t: DONE[kind], ok: true } : { t: t("Impossible de poser cette image.") });
    if (ok) {
      if (id !== undefined) setApplied((a) => ({ ...a, [kind]: id }));
      if (thumb || /^https?:\/\//i.test(src)) setPreview((p) => ({ ...p, [kind]: thumb || src }));
    }
  };
  const fromFile = async () => {
    try {
      const r = await openFilePicker(0 as any, "/home/deck", true, true, undefined, ["png", "jpg", "jpeg"]);
      if (r?.realpath || r?.path) await choose(r.realpath || r.path);
    } catch { /* fenêtre fermée */ }
  };
  const onButtonDown = (evt: any) => {
    const b = evt?.detail?.button;
    if (b !== 5 && b !== 6) return; // L1 / R1 : emplacement précédent / suivant
    const i = KINDS.findIndex((x) => x.k === kind) + (b === 6 ? 1 : -1);
    setKind(KINDS[(i + KINDS.length) % KINDS.length].k);
  };

  return (
    <Page underHeader className="kp-art">
      <TopBar />
      <div className="kp-art-head">
        <h1 className="kp-pill kp-art-pill">{t("Illustrations")}</h1>
        <span className="kp-art-game">{g.name}</span>
      </div>
      <Focusable className="kp-art-tools" flow-children="row" noFocusRing onButtonDown={onButtonDown}>
        <Press className="kp-tab" onPress={() => S.navigate(`/library/app/${g.appid}`)} label={t("Retour au jeu")}>{t("‹ Retour")}</Press>
        {KINDS.map((x) => (
          <Press key={x.k} className={`kp-tab ${kind === x.k ? "kp-on" : ""}`} onPress={() => setKind(x.k)} autoFocus={x.k === "capsule"}>{x.label}</Press>
        ))}
        <span className="kp-art-gap" />
        <Press className="kp-tab" onPress={fromFile}><I.IcDisk size={18} />{t("Depuis un fichier")}</Press>
        <Press className="kp-tab kp-soft" onPress={async () => {
          const ok = await reset(g.appid, type);
          setStatus(ok ? { t: RESET[kind], ok: true } : { t: t("Rien à remettre.") });
          setApplied((a) => { const n = { ...a }; delete n[kind]; return n; });
          setPreview((p) => { const n = { ...p }; delete n[kind]; return n; });
        }}>{t("Revenir à l'original")}</Press>
      </Focusable>

      <div className="kp-card kp-art-cur">
        <span className={`kp-art-cur-box kp-art-cur-${kind}`}>
          {curSrc && !curBroken ? <img src={curSrc} alt="" onError={() => setCurBroken(true)} /> : <span className="kp-art-cur-none">—</span>}
        </span>
        <div className="kp-art-cur-info">
          <span className="kp-art-cur-lab">{t("Illustration actuelle")} · {activeKind.label}</span>
          <span className={`kp-muted ${applied[kind] || preview[kind] ? "kp-art-ok" : ""}`}>
            {applied[kind] || preview[kind] ? t("Modifiée dans cette session") : curSrc && !curBroken ? t("Image actuellement affichée par Steam") : t("Aucune image actuelle")}
          </span>
        </div>
        <span className="kp-art-cur-hint"><Glyph b="lb" /><Glyph b="rb" />{t("Changer d'onglet")}</span>
      </div>

      {key === false && <KeyCard onDone={() => setKeyState(true)} />}

      {key && (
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

      {key && game && (
        <Focusable ref={gridRef} className={`kp-art-grid kp-art-${kind}`} flow-children="grid" noFocusRing onButtonDown={onButtonDown}>
          {assets === null && <div className="kp-empty">{t("Recherche des images…")}</div>}
          {assets?.length === 0 && <div className="kp-empty">{t("Aucune image de ce type pour ce jeu.")}</div>}
          {assets?.map((a) => (
            <Press key={a.id} className={`kp-art-item ${applied[kind] === a.id ? "kp-art-on" : ""}`} onPress={() => choose(a.url, a.id, a.thumb)} label={t("Image de {who}", { who: a.author || "SteamGridDB" })}>
              <span className="kp-art-img"><img src={a.thumb} alt="" loading="lazy" /></span>
              <span className="kp-art-by">{a.author || " "}</span>
            </Press>
          ))}
          {more && <Press className="kp-tab kp-art-more" onPress={loadMore}>{t("Voir plus")}</Press>}
        </Focusable>
      )}
      {key && !game && games.length === 0 && <div className="kp-empty">{t("Ce jeu n'est pas trouvé sur SteamGridDB. Essaie « Chercher un autre jeu ».")}</div>}

      {status && <div key={status.t} className={`kp-sel kp-art-status ${status.ok ? "kp-art-ok" : ""} ${status.wait ? "" : "kp-art-toast"}`} role="status">{status.t}</div>}
    </Page>
  );
};
