// Illustrations d'un jeu (jaquette, fond, logo, bannière) sans autre plugin : images de SteamGridDB
// (avec la clé gratuite de l'utilisateur) ou fichier du Deck, posées par la fonction officielle de Steam.
// Elles sont gardées par Steam lui-même : elles restent même si Kumo est désinstallé.
import { callable, openFilePicker } from "@decky/api";
import { Focusable, TextField } from "@decky/ui";
import { FC, useEffect, useState } from "react";
import * as L from "../library";
import * as S from "../steam";
import * as I from "./icons";
import { Page, Press, TopBar } from "./Pages";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const ROUTE_ARTWORK = "/kumo/illustrations/:appid";

type Kind = "capsule" | "hero" | "logo" | "header";
// Emplacements de Steam (ELibraryAssetType) : 0 jaquette, 1 fond, 2 logo, 3 bannière.
const KINDS: { k: Kind; label: string; type: number }[] = [
  { k: "capsule", label: "Jaquette", type: 0 },
  { k: "hero", label: "Fond", type: 1 },
  { k: "logo", label: "Logo", type: 2 },
  { k: "header", label: "Bannière", type: 3 },
];
const NAMES: Record<Kind, string> = { capsule: "la jaquette", hero: "le fond", logo: "le logo", header: "la bannière" };

interface SGame { id: number; name: string; year: number | null }
interface Asset { id: number; url: string; thumb: string; w: number; h: number; style: string; author: string }

const hasKey = callable<[], boolean>("sgdb_has_key");
const setKey = callable<[key: string], string>("sgdb_set_key");
const findGames = callable<[appid: number, name: string, steam: boolean], { games?: SGame[]; error?: string }>("sgdb_find");
const getAssets = callable<[gameId: number, kind: string, page: number], { items?: Asset[]; error?: string }>("sgdb_assets");
const imageB64 = callable<[src: string], { data?: string; ext?: string; error?: string }>("image_b64");

const SHORTCUT = 1073741824;
const appidFromPath = (): number | null => {
  const m = /\/kumo\/illustrations\/(\d+)/.exec(window.location.pathname);
  return m ? Number(m[1]) : null;
};

async function apply(appid: number, type: number, src: string): Promise<boolean> {
  const img = await imageB64(src);
  if (!img?.data) return false;
  try {
    await (window as any).SteamClient.Apps.SetCustomArtworkForApp(appid, img.data, img.ext, type);
    return true;
  } catch (e) { console.error("[Kumo] illustration", e); return false; }
}
async function reset(appid: number, type: number) {
  try { await (window as any).SteamClient.Apps.ClearCustomArtworkForApp(appid, type); return true; } catch { return false; }
}

// Clé SteamGridDB absente : explication et champ pour la coller.
const KeyCard: FC<{ onDone: () => void }> = ({ onDone }) => {
  const [v, setV] = useState("");
  const [msg, setMsg] = useState("");
  return (
    <div className="kp-card kp-art-key">
      <h2 className="kp-art-h">Clé SteamGridDB</h2>
      <p className="kp-muted">Pour chercher des images, il faut une clé gratuite et personnelle : crée un compte sur steamgriddb.com,
        puis Préférences → API → « Générer une clé ». Colle-la ici une seule fois.</p>
      <Focusable className="kp-art-keyrow" flow-children="row" noFocusRing>
        <div className="kp-art-field"><TextField value={v} onChange={(e) => setV(e.target.value)} bIsPassword placeholder="Ta clé SteamGridDB" /></div>
        <Press className="kp-tab kp-big kp-green" onPress={async () => { setMsg("Vérification…"); const err = await setKey(v); setMsg(err); if (!err) onDone(); }}>Enregistrer</Press>
      </Focusable>
      {msg && <span className="kp-muted">{msg}</span>}
      <p className="kp-muted">Sans clé, tu peux quand même choisir une image du Deck avec « Depuis un fichier ».</p>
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
  const [status, setStatus] = useState<{ t: string; ok?: boolean } | null>(null);
  const [applied, setApplied] = useState<Record<string, number>>({});
  const type = KINDS.find((x) => x.k === kind)!.type;

  useEffect(() => { hasKey().then(setKeyState).catch(() => setKeyState(false)); }, []);
  // Jeu correspondant sur SteamGridDB : par numéro Steam, sinon par nom.
  useEffect(() => {
    if (!g || !key) return;
    let live = true; // une réponse arrivée après un autre choix est ignorée
    findGames(g.appid, search ?? g.name, search === null && g.raw?.app_type !== SHORTCUT).then((r) => {
      if (!live) return;
      const list = r?.games ?? [];
      setGames(list);
      setGame(list[0] ?? null);
      if (r?.error === "net") setStatus({ t: "SteamGridDB ne répond pas. Vérifie la connexion." });
    }).catch(() => live && setStatus({ t: "SteamGridDB ne répond pas. Vérifie la connexion." }));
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

  if (!g) return <Page underHeader><TopBar /><div className="kp-empty">Jeu introuvable.</div></Page>;

  const loadMore = () => {
    if (!game) return;
    const p = page + 1;
    getAssets(game.id, kind, p).then((r) => { setAssets((a) => [...(a ?? []), ...(r?.items ?? [])]); setPage(p); setMore((r?.items?.length ?? 0) >= 50); });
  };
  const choose = async (src: string, id?: number) => {
    setStatus({ t: `Pose de ${NAMES[kind]}…` });
    const ok = await apply(g.appid, type, src);
    setStatus(ok ? { t: `C'est fait : ${NAMES[kind]} est changé${kind === "capsule" || kind === "header" ? "e" : ""}.`, ok: true } : { t: "Impossible de poser cette image." });
    if (ok && id !== undefined) setApplied((a) => ({ ...a, [kind]: id }));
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
        <h1 className="kp-pill kp-art-pill">Illustrations</h1>
        <span className="kp-art-game">{g.name}</span>
      </div>
      <Focusable className="kp-art-tools" flow-children="row" noFocusRing onButtonDown={onButtonDown}>
        <Press className="kp-tab" onPress={() => S.navigate(`/library/app/${g.appid}`)} label="Retour au jeu">‹ Retour</Press>
        {KINDS.map((x) => (
          <Press key={x.k} className={`kp-tab ${kind === x.k ? "kp-on" : ""}`} onPress={() => setKind(x.k)} autoFocus={x.k === "capsule"}>{x.label}</Press>
        ))}
        <span className="kp-art-gap" />
        <Press className="kp-tab" onPress={fromFile}><I.IcDisk size={18} />Depuis un fichier</Press>
        <Press className="kp-tab kp-soft" onPress={async () => { const ok = await reset(g.appid, type); setStatus(ok ? { t: `${KINDS.find((x) => x.k === kind)!.label} d'origine remis${kind === "capsule" || kind === "header" ? "e" : ""}.`, ok: true } : { t: "Rien à remettre." }); setApplied((a) => { const n = { ...a }; delete n[kind]; return n; }); }}>Revenir à l'original</Press>
      </Focusable>

      {key === false && <KeyCard onDone={() => setKeyState(true)} />}

      {key && (
        <Focusable className="kp-art-match" flow-children="row" noFocusRing>
          <span className="kp-muted">SteamGridDB :</span>
          {games.slice(0, 4).map((x) => (
            <Press key={x.id} className={`kp-tab ${game?.id === x.id ? "kp-on" : ""}`} onPress={() => setGame(x)}>{x.name}{x.year ? ` (${x.year})` : ""}</Press>
          ))}
          <div className="kp-art-field kp-art-search">
            <TextField placeholder="Chercher un autre jeu…" onBlur={(e) => { const t = e.currentTarget.value.trim(); if (t) setSearch(t); }}
              onKeyDown={(e) => { if (e.key === "Enter") { const t = (e.currentTarget as HTMLInputElement).value.trim(); if (t) setSearch(t); } }} />
          </div>
        </Focusable>
      )}

      {key && game && (
        <Focusable className={`kp-art-grid kp-art-${kind}`} flow-children="grid" noFocusRing onButtonDown={onButtonDown}>
          {assets === null && <div className="kp-empty">Recherche des images…</div>}
          {assets?.length === 0 && <div className="kp-empty">Aucune image de ce type pour ce jeu.</div>}
          {assets?.map((a) => (
            <Press key={a.id} className={`kp-art-item ${applied[kind] === a.id ? "kp-art-on" : ""}`} onPress={() => choose(a.url, a.id)} label={`Image de ${a.author || "SteamGridDB"}`}>
              <span className="kp-art-img"><img src={a.thumb} alt="" loading="lazy" /></span>
              <span className="kp-art-by">{a.author || " "}</span>
            </Press>
          ))}
          {more && <Press className="kp-tab kp-art-more" onPress={loadMore}>Voir plus</Press>}
        </Focusable>
      )}
      {key && !game && games.length === 0 && <div className="kp-empty">Ce jeu n'est pas trouvé sur SteamGridDB. Essaie « Chercher un autre jeu ».</div>}

      {status && <div className={`kp-sel kp-art-status ${status.ok ? "kp-art-ok" : ""}`}>{status.t}</div>}
    </Page>
  );
};
