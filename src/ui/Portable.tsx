// Style « Portable » (maquette B, grande vitrine) : accueil et bibliothèque dessinés pour le petit écran du
// Deck en mode Jeu (~854×533 px), à la place de la réduction des pages. Rubriques dans le bandeau, grande
// vitrine du jeu à reprendre, grosses jaquettes ; A lance le jeu, Y ouvre sa fiche, ≡ ses options.
import { useSigTick } from "../playing";
import { Focusable } from "@decky/ui";
import { FC, memo, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import * as L from "../library";
import * as S from "../steam";
import { useLogoTone } from "../logotone";
import { usePowerEstimate } from "../power";
import { emuInfo, installedOverride, onSourcesChange, STORES, StoreId } from "../stores";
import { minutesText, t, tn } from "../i18n";
import { SMART_DEFS, SmartFilter, applySmart, smartCounts, useSmartMeta } from "../smartFilters";
import * as I from "./icons";
import { iconSvg, KIcon } from "./iconset";
import { Glyph } from "./glyphs";
import { openDice } from "./Dice";
import { openStats } from "./Stats";
import { JukeIcon, openJukeboxWindow } from "./Jukebox";
import { stepHome, collIcon, Marks, openCollection, MusicButton, NoRecent, openGame, Page, Press, ROUTE_COLLECTIONS, splitName, TAB_ROUTES, useAimDiag, useHomeMusic, wheelX } from "./Pages";
import { gridFirst, gridRecall, gridRemember, keptSelection, refocusRecalled, useGridStep } from "./gridMemory";

const SHORTCUT_TYPE = 1073741824;
const isInst = (g: L.Game) => installedOverride(g.appid) ?? g.installed;
export const verified = (g: L.Game) =>
  g.raw?.app_type !== SHORTCUT_TYPE && ((Number(g.raw?.steam_hw_compat_category_packed) || 0) & 3) === 3;
// « Vérifié Steam Deck » (compat-verifie du jeu d'icônes) ; la couleur donnée passe par l'attribut color du SVG.
const Check: FC<{ size: number; color: string }> = ({ size, color }) => (
  <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: iconSvg("compat-verifie-signe", size, color === "currentColor" ? "" : `color="${color}"`) }} />
);
export const PCheck = Check;
// Identifiants d'un logo (dégradés, découpes) rendus uniques par jaquette : sinon deux logos dans la même page se
// partageaient le premier dégradé trouvé. Le logo reste un SVG dans la page (pas une image) : les logos larges
// débordent un peu du rond, et les règles des jaquettes (qui visent leurs <img>) ne le déplacent pas.
let logoSeq = 0;
const ownIds = (svg: string): string => {
  if (!svg.includes('id="')) return svg;
  const n = ++logoSeq;
  return svg.replace(/id="([^"]+)"/g, `id="$1-k${n}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-k${n})`).replace(/href="#([^"]+)"/g, `href="#$1-k${n}"`);
};
// Console d'un jeu émulé, ou boutique d'un jeu hors Steam : un rond blanc avec son logo en couleurs
// (les plus larges débordent un peu du carré ; fond de la marque pour les logos clairs, Game Jolt…).
export const ConsoleMark: FC<{ id: StoreId; size: number; glyph?: number; cls?: string }> = ({ id, size, glyph, cls = "" }) => {
  const st = STORES[id];
  const g = glyph ?? Math.round(size * 0.6);
  const inner = useMemo(() => (st.inner ? ownIds(st.inner) : ""), [st.inner]);
  return (
    <span className={`kp-pcmark ${cls}`} style={{ width: size, height: size, background: st.bg }} role="img" aria-label={st.label}>
      <svg aria-hidden="true" width={g} height={g} viewBox={st.viewBox ?? "0 0 24 24"} style={{ color: st.fg, overflow: st.wide ? "visible" : undefined }}>
        {inner ? <g dangerouslySetInnerHTML={{ __html: inner }} /> : <path d={st.path} fill={st.fg} fillRule={st.evenodd ? "evenodd" : undefined} />}
      </svg>
    </span>
  );
};
// Redessine quand Kumo a fini de lire les raccourcis (boutiques, consoles).
export function useSources(): number {
  const [v, bump] = useState(0);
  useEffect(() => onSourcesChange(() => bump((n) => n + 1)), []);
  return v;
}

// Tant qu'une page Portable est affichée, la fenêtre le sait (heure de Steam visible, barre recalée).
// Compteur partagé : passer d'une page Portable à une autre ne retire plus l'attribut pendant la transition.
let portableRefs = 0;
function usePortableDoc(ref: { current: HTMLElement | null }) {
  useEffect(() => {
    const html = ref.current?.ownerDocument?.documentElement;
    if (!html) return;
    portableRefs++;
    html.setAttribute("data-kumo-portable", "");
    return () => {
      portableRefs = Math.max(0, portableRefs - 1);
      if (portableRefs === 0) html.removeAttribute("data-kumo-portable");
    };
  }, []);
}

// Bandeau : rubriques à gauche, alignées sur le bord des tuiles ; les icônes de Steam (loupe, batterie, profil…) se posent à droite.
type Sec = "accueil" | "bibliotheque" | "collections";
export const PBand: FC<{ on?: Sec; bumpers?: boolean }> = ({ on, bumpers = true }) => {
  const ref = useRef<HTMLDivElement>(null);
  usePortableDoc(ref);
  return (
    <div className="kp-band kp-pband" ref={ref}>
      <Focusable className="kp-ptabs" flow-children="row" noFocusRing>
        {bumpers && <Glyph b="lb" cls="kp-gl kp-pnav-bump" />}
        <Press className={`kp-ptab ${on === "accueil" ? "kp-on" : ""}`} onPress={() => S.navigateTab("/library/home", TAB_ROUTES)}>{t("Accueil")}</Press>
        <Press className={`kp-ptab ${on === "bibliotheque" ? "kp-on" : ""}`} onPress={() => S.navigateTab("/library", TAB_ROUTES)}>{t("Bibliothèque")}</Press>
        <Press className={`kp-ptab ${on === "collections" ? "kp-on" : ""}`} onPress={() => S.navigateTab(ROUTE_COLLECTIONS, TAB_ROUTES)}>{t("Collections")}</Press>
        {bumpers && <Glyph b="rb" cls="kp-gl kp-pnav-bump" />}
        <Press className="kp-ptab" onPress={() => S.navigate("/steamweb")}>{t("Magasin")}</Press>
      </Focusable>
    </div>
  );
};

// Jaquette Portable : A lance le jeu ; dans la grille, le jeu choisi montre son nom et sa compatibilité Deck.
// A ouvre la fiche du jeu (Y le lance, géré par la page), comme en TV. info : marques de la Bibliothèque ;
// marks : bande noire des badges (Accueil), la même qu'en TV.
const PCoverInner: FC<{ g: L.Game; info?: boolean; marks?: boolean; autoFocus?: boolean; onFocus?: () => void }> = ({ g, info, marks, autoFocus, onFocus }) => {
  const [broken, setBroken] = useState(false);
  useSources(); // logo de console et « installé » : connus un peu après le démarrage
  const src = L.verticalImage(g);
  const emu = info ? emuInfo(g.raw) : null;
  const inst = isInst(g);
  return (
    <Press className={`kp-pcover${inst ? "" : " kp-pcover-uninst"}`} label={g.name} onPress={() => openGame(g.appid)} okLabel={t("Fiche du jeu")} onFocus={onFocus} autoFocus={autoFocus}
      onMenu={(e) => S.openKumoGameMenu(g.appid, e?.currentTarget)}>
      {src && !broken ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} /> : <span className="kp-pcover-name">{g.name}</span>}
      {info && verified(g) && <span className="kp-pdeck" role="img" aria-label={t("Vérifié Steam Deck")}><Check size={13} color="#fff" /></span>}
      {emu && <ConsoleMark id={emu.id} size={26} glyph={16} cls="kp-pdeck kp-pcmark-cover" />}
      {info && (
        <span className="kp-pcap">
          <b>{g.name}</b>
          <span>{emu ? [emu.console, emu.emulator].filter(Boolean).join(" · ") : <>{L.playtimeText(g)}{inst ? ` · ${t("Installé")}` : ""}</>}</span>
        </span>
      )}
      {marks && <Marks g={g} />}
    </Press>
  );
};
const PCover = memo(
  PCoverInner,
  (a, b) => a.g.appid === b.g.appid && a.g.installed === b.g.installed && a.g.name === b.g.name && a.g.minutes === b.g.minutes && a.autoFocus === b.autoFocus && a.info === b.info && a.marks === b.marks,
);

// Vitrine : le jeu à reprendre en grand, image coupée en biais, logo et boutons à droite.
const hm = minutesText;
const Vitrine: FC<{ g: L.Game }> = ({ g }) => {
  const music = useHomeMusic(g);
  useSigTick(3000, () => JSON.stringify(L.downloadOf(g.appid)));
  const inst = isInst(g);
  const dl = inst ? L.downloadOf(g.appid) : null;
  useSigTick(30000, () => { const b = S.battery(); return `${Math.round(b.level * 100)}:${b.charging}:${b.plugged}`; });
  const [heroBroken, setHeroBroken] = useState(false);
  const [logoBroken, setLogoBroken] = useState(false);
  useEffect(() => { setHeroBroken(false); setLogoBroken(false); }, [g.appid]);
  const bat = S.battery();
  const est = usePowerEstimate(bat.present && !bat.plugged ? g.appid : undefined);
  const gameMin = bat.present && !bat.plugged && est?.minutes ? est.minutes : 0;
  const hero = L.heroImage(g);
  const aimed = useAimDiag(0.434, hero); // forme 100 % en haut, 72 % en bas
  const logo = L.logoImage(g);
  const tone = useLogoTone(logo && !logoBroken ? logo : null);
  const menuRef = useRef<HTMLSpanElement>(null);
  const menu = () => S.openKumoGameMenu(g.appid, menuRef.current?.parentElement ?? undefined);
  return (
    <div className="kp-pvit">
      <div className="kp-pvit-pic">
        {hero && !heroBroken ? <img src={hero} alt="" ref={aimed.ref} onLoad={aimed.onLoad} onError={() => setHeroBroken(true)} /> : <div aria-hidden="true" />}
      </div>
      <Marks g={g} top />
      {gameMin > 0 && (
        <span className="kp-pvit-bat" aria-label={t("Autonomie estimée")}><I.IcBolt size={12} />≈ {hm(gameMin)}</span>
      )}
      <Focusable className="kp-pvit-info" flow-children="column" noFocusRing>
        {logo && !logoBroken
          ? <img className={`kp-pvit-logo${tone ? ` kp-logo-${tone}` : ""}`} src={logo} alt={g.name} onError={() => setLogoBroken(true)} />
          : <h1 className="kp-pvit-title">{g.name}</h1>}
        <Focusable className="kp-pvit-act" flow-children="row" noFocusRing>
          {/* Jeu récent désinstallé depuis : « Installer » ouvre sa fiche (comme la fiche et le Dé). */}
          <Press className="kp-pplay" onPress={() => (dl ? L.openDownloads() : inst ? L.playGame(g) : openGame(g.appid))} onMenu={menu} autoFocus><Glyph b="confirm" />{dl ? L.downloadText(dl) : inst ? t("Jouer") : t("Installer")}</Press>
          <Press className="kp-pmini" label={t("Fiche du jeu")} okLabel={t("Fiche du jeu")} onPress={() => openGame(g.appid)} onMenu={menu}><I.IcSheet size={20} /></Press>
          <Press className="kp-pmini" label={t("Options du jeu")} okLabel={t("Options du jeu")} onPress={menu} onMenu={menu}><span ref={menuRef} style={{ display: "contents" }}><I.IcGear size={20} /></span></Press>
          {music.track && <MusicButton className="kp-pmini" on={music.on} toggle={music.toggle} />}
        </Focusable>
      </Focusable>
    </div>
  );
};

// À droite de la vitrine : trois tuiles, à elles trois de sa hauteur, à la largeur d'une jaquette.
// navEntryPreferPosition 3 : en venant de la gauche ou de la droite, la manette arrive sur la tuile à sa hauteur.
const Trio: FC = () => (
  <Focusable className="kp-ptrio" flow-children="column" noFocusRing navEntryPreferPosition={3}>
    <Press className="kp-ptile kp-ptile-dice" label={t("Je joue à quoi ?")} okLabel={t("Je joue à quoi ?")} onPress={openDice}><i><I.IcDice size={18} /></i><span>{t("Au hasard")}</span></Press>
    <Press className="kp-ptile kp-ptile-stats" label={t("Mes stats")} okLabel={t("Mes stats")} onPress={openStats}><i><I.IcStats size={18} /></i><span>{t("Mes stats")}</span></Press>
    <Press className="kp-ptile kp-ptile-juke" label={t("Jukebox")} okLabel={t("Jukebox")} onPress={openJukeboxWindow}><i><JukeIcon size={18} /></i><span>{t("Jukebox")}</span></Press>
  </Focusable>
);

export const PortableHome: FC = () => {
  useSigTick(5000, () => L.recentGames(14).map((g) => `${g.appid}:${isInst(g)}`).join(","));
  const recent = L.recentGames(14);
  const last = recent[0];
  const rest = recent.slice(1);
  const sel = useRef<number | null>(null);
  // Jeu visé par Y installé ou non : l'aide dit « Installer » quand Y ouvrira la fiche.
  const [yInst, setYInst] = useState(true);
  const aim = (id: number | null) => { sel.current = id; const x = L.gameById(id ?? last?.appid ?? 0); setYInst(!x || isInst(x)); };
  // Y lance le jeu sélectionné dans la rangée (ou celui de la vitrine) ; pas installé, sa fiche s'ouvre.
  const jouer = () => { const id = sel.current ?? last?.appid; const x = id ? L.gameById(id) : null; if (x && isInst(x)) L.playGame(x); else if (id) openGame(id); };
  return (
    <Page section="accueil" fixed className="kp-portable kp-phome" top={last ? { label: yInst ? t("Jouer") : t("Installer"), run: jouer } : undefined}
      left={{ run: S.openSearch }} triggers={stepHome}>
      <PBand on="accueil" />
      {/* Retour sur la vitrine : Y vise de nouveau son jeu, pas la dernière jaquette survolée. */}
      {last ? <div style={{ display: "contents" }} onFocus={() => aim(null)}><Focusable className="kp-ptop" flow-children="row" noFocusRing><Vitrine g={last} /><Trio /></Focusable></div>
        : <Focusable className="kp-ptop" flow-children="row" noFocusRing><NoRecent /><Trio /></Focusable>}
      {rest.length > 0 && <div className="kp-psep" role="separator" />}
      {rest.length > 0 && (
        <Focusable className="kp-row kp-prow" flow-children="row" noFocusRing onFocusCapture={() => undefined} onWheel={wheelX}>
          {rest.map((g) => <PCover key={g.appid} g={g} marks onFocus={() => aim(g.appid)} />)}
        </Focusable>
      )}
    </Page>
  );
};

// Bibliothèque : filtres en boutons ronds de couleur (et le nombre de jeux dessous), grille de 4 grandes jaquettes.
const SORT_NEXT: Record<L.Sort, L.Sort> = { alpha: "recent", recent: "installed", installed: "alpha" };
const SORT_LABEL: Record<L.Sort, string> = { alpha: "A → Z", recent: t("Récents"), installed: t("Installés d'abord") };
const SORT_SHORT: Record<L.Sort, string> = { alpha: "A–Z", recent: t("Réc."), installed: t("Inst.") };
const FILTERS: { k: L.Shelf; cls: string; label: string; icon: ReactNode }[] = [
  { k: "all", cls: "kp-pf-yellow", label: t("Tous les jeux"), icon: (
    <KIcon n="filtre-tous" size={26} />
  ) },
  { k: "installed", cls: "kp-pf-green", label: t("Installés"), icon: (
    <KIcon n="filtre-installes" size={28} />
  ) },
  { k: "nonsteam", cls: "kp-pf-cyan", label: t("Hors Steam"), icon: (
    <KIcon n="filtre-hors-steam" size={28} />
  ) },
  { k: "favorite", cls: "kp-pf-pink", label: t("Favoris"), icon: (
    <KIcon n="favori-plein" size={26} />
  ) },
  { k: "consoles", cls: "kp-pf-violet", label: t("Consoles"), icon: (
    <KIcon n="filtre-consoles" size={28} />
  ) },
];
const SortIcon = () => <KIcon n="tri" size={26} />;

const SteamIcon = () => <KIcon n="vue-steam" size={18} />;

// Filtre Consoles : une pastille par machine (de la plus fournie à la moins fournie), avec son nombre de jeux.
let lastConsole: StoreId | null = null;
let lastPortableSmart: SmartFilter | null = null;
export const PortableLibrary: FC<{ games: L.Game[]; shelf: L.Shelf; setShelf: (s: L.Shelf) => void; sort: L.Sort; setSort: (s: L.Sort) => void; onSteam?: () => void }> = ({ games: all, shelf, setShelf, sort, setSort, onSteam }) => {
  useSources();
  const sm = useSmartMeta();
  const groups = useMemo(() => {
    if (shelf !== "consoles") return [];
    const m = new Map<StoreId, number>();
    for (const g of all) { const e = emuInfo(g.raw); if (e) m.set(e.id, (m.get(e.id) ?? 0) + 1); }
    return [...m.entries()].sort((x, y) => STORES[x[0]].label.localeCompare(STORES[y[0]].label, "fr", { sensitivity: "base" }));
  }, [all, shelf]);
  const [cons, setConsState] = useState<StoreId | null>(lastConsole);
  const setCons = (c: StoreId | null) => { lastConsole = c; setConsState(c); };
  const [smart, setSmartState] = useState<SmartFilter | null>(lastPortableSmart);
  const setSmart = (f: SmartFilter | null) => { lastPortableSmart = f; setSmartState(f); };
  const pick = groups.find(([id]) => id === cons)?.[0] ?? null; // rien de choisi : « Toutes », comme en TV
  const scounts = useMemo(() => (shelf !== "consoles" ? smartCounts(all, sm) : null), [all, shelf, sm]);
  const smartChips = useMemo(() => (scounts ? SMART_DEFS.filter((d) => scounts[d.k] > 0 || smart === d.k) : []), [scounts, smart]);
  const activeSmart = shelf !== "consoles" && smart && smartChips.some((d) => d.k === smart) ? smart : null;
  const games = useMemo(
    () => (shelf === "consoles"
      ? (pick ? all.filter((g) => emuInfo(g.raw)?.id === pick) : all)
      : applySmart(all, activeSmart, sm)),
    [all, shelf, pick, activeSmart, sm],
  );
  // Retour sur la page : le jeu quitté est retrouvé (voir gridMemory).
  const memKey = `plib:${shelf}:${pick ?? activeSmart ?? ""}:${sort}`;
  // Les jaquettes gardent la fonction du premier dessin : la clé est lue dans une référence (après « A → Z » puis
  // « Récents », le jeu quitté était noté sous l'ancienne clé et le retour ramenait en haut).
  const memKeyRef = useRef(memKey);
  memKeyRef.current = memKey;
  const [recalled] = useState(() => gridRecall(memKey));
  // À l'ouverture, un peu plus que l'écran (8 jaquettes visibles) ; 40 de plus quand la sélection approche de la fin.
  const [limit, setLimit] = useState(() => gridFirst(games, recalled, 24, 16));
  const limitRef = useRef(limit);
  limitRef.current = limit;
  const listSeen = useRef(`${sort}|${shelf}|${pick}|${activeSmart}`);
  const retarget = () => {
    const first = games.slice(0, 24);
    sel.current = keptSelection(scrollRef.current, sel.current, first);
    const x = first.find((y) => y.appid === sel.current) ?? first[0];
    setYInst(!x || isInst(x));
  };
  useEffect(() => {
    const k = `${sort}|${shelf}|${pick}|${activeSmart}`;
    // Autre étagère, console, filtre ou tri : Y ne garde le jeu d'avant que si la manette est encore dessus.
    if (listSeen.current !== k) { listSeen.current = k; setLimit(24); retarget(); }
  }, [sort, shelf, pick, activeSmart]);
  const shown = useMemo(() => games.slice(0, limit), [games, limit]);
  const shownIdx = useMemo(() => new Map(shown.map((y, idx) => [y.appid, idx])), [shown]);
  const sel = useRef<number | null>(recalled);
  const [yInst, setYInst] = useState(true);
  const landed = useRef(false); // la manette est arrivée sur le jeu retrouvé
  // Place de la jaquette lue au moment du focus (les jaquettes gardent la fonction du premier dessin).
  const shownIdxRef = useRef(shownIdx);
  shownIdxRef.current = shownIdx;
  const total = useRef(games.length);
  total.current = games.length;
  const onCoverFocus = (appid: number) => {
    sel.current = appid;
    const x = L.gameById(appid);
    setYInst(!!x && isInst(x));
    if (appid === recalled) landed.current = true;
    gridRemember(memKeyRef.current, appid);
    const i = shownIdxRef.current.get(appid) ?? -1;
    const l = limitRef.current;
    if (i > l - 16 && l < total.current) setLimit(l + 40);
  };
  const start = recalled != null && shownIdx.has(recalled) ? recalled : shown[0]?.appid;
  // Défilement sans déplacer la sélection (joystick droit, écran tactile) : la suite arrive aussi près du bas.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const l = limitRef.current;
      if (l < total.current && el.scrollTop + el.clientHeight > el.scrollHeight - 600) setLimit(l + 40);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [shown.length === 0]);
  useEffect(() => (recalled != null ? refocusRecalled(scrollRef.current, () => landed.current && sel.current !== recalled) : undefined), []);
  // Y lance le jeu sélectionné ; pas encore installé, sa fiche s'ouvre (bouton Installer).
  const jouer = () => {
    const id = sel.current != null && games.some((x) => x.appid === sel.current) ? sel.current : shown[0]?.appid;
    const x = id ? L.gameById(id) : null; if (x && isInst(x)) L.playGame(x); else if (id) openGame(id);
  };
  const holdGrid = useGridStep(scrollRef, memKey, ".kp-pfilter-shelf.kp-on");
  const stepShelf = (dir: -1 | 1, evt?: any) => {
    holdGrid(evt);
    const i = (FILTERS.findIndex((f) => f.k === shelf) + dir + FILTERS.length) % FILTERS.length;
    setShelf(FILTERS[i].k);
    const doc: Document | undefined = evt?.target?.ownerDocument;
    const tabs = Array.from(doc?.querySelectorAll<HTMLElement>(".kp-prail .kp-pfilter-shelf") ?? []);
    if (doc && tabs.includes(doc.activeElement as HTMLElement)) tabs[i]?.focus();
  };
  return (
    <Page underHeader fixed section="bibliotheque" className="kp-portable kp-plibpage" triggers={stepShelf}
      top={shown.length ? { label: yInst ? t("Jouer") : t("Installer"), run: jouer } : undefined}
      left={onSteam ? { label: t("Vue Steam"), run: onSteam } : undefined}>
      <PBand on="bibliotheque" />
      <Focusable className="kp-plib" flow-children="row" noFocusRing>
        <Focusable className="kp-prail" flow-children="column" noFocusRing>
          <Glyph b="lt" cls="kp-gl kp-trig kp-ptrig" onClick={() => stepShelf(-1)} />
          {FILTERS.map((f) => (
            <Press key={f.k} className={`kp-pfilter kp-pfilter-shelf kp-ptip ${f.cls} ${shelf === f.k ? "kp-on" : ""}`} label={f.label} onPress={() => setShelf(f.k)}>
              {f.icon}
              <span className="kp-ptip-txt" aria-hidden="true">{f.label}</span>
            </Press>
          ))}
          <Glyph b="rt" cls="kp-gl kp-trig kp-ptrig" onClick={() => stepShelf(1)} />
          <Press className="kp-pfilter kp-ptip kp-pf-orange" label={t("Trier : {s}", { s: SORT_LABEL[sort] })} onPress={() => setSort(SORT_NEXT[sort])}>
            <SortIcon />
            <span className="kp-psort-tag" aria-hidden="true">{SORT_SHORT[sort]}</span>
            <span className="kp-ptip-txt" aria-hidden="true">{t("Trier : {s}", { s: SORT_LABEL[sort] })}</span>
          </Press>
          <span className="kp-pcount"><b>{games.length}</b><span>{tn(games.length, "jeu", "jeux")}</span></span>
          {onSteam && (
            <Press className="kp-psteam kp-ptip" label={t("Vue Steam")} onPress={onSteam}>
              <SteamIcon />
              <span className="kp-ptip-txt" aria-hidden="true">{t("Vue Steam")}</span>
            </Press>
          )}
        </Focusable>
        <div className="kp-plibmain">
        {shelf === "consoles" && groups.length > 0 && (
          <Focusable className="kp-pchips" flow-children="row" noFocusRing onWheel={wheelX}>
            {groups.length > 1 && (
              <Press className={`kp-pchip ${!pick ? "kp-on" : ""}`} onPress={() => setCons(null)}>
                {t("Toutes")}<i>{all.length}</i>
              </Press>
            )}
            {groups.map(([id, n]) => (
              <Press key={id} className={`kp-pchip ${id === pick || groups.length === 1 ? "kp-on" : ""}`} label={STORES[id].label} onPress={() => setCons(id)}>
                <ConsoleMark id={id} size={26} glyph={16} />{STORES[id].label}<i>{n}</i>
              </Press>
            ))}
          </Focusable>
        )}
        {shelf !== "consoles" && smartChips.length > 0 && (
          <Focusable className="kp-pchips" flow-children="row" noFocusRing onWheel={wheelX}>
            <Press className={`kp-pchip ${!activeSmart ? "kp-on" : ""}`} onPress={() => setSmart(null)}>
              {t("Tous")}<i>{all.length}</i>
            </Press>
            {smartChips.map((d) => (
              <Press key={d.k} className={`kp-pchip ${activeSmart === d.k ? "kp-on" : ""}`} onPress={() => setSmart(activeSmart === d.k ? null : d.k)}>
                <KIcon n={d.icon} size={15} />{d.label}<i>{scounts![d.k]}</i>
              </Press>
            ))}
          </Focusable>
        )}
        {shown.length === 0 ? <div className="kp-card kp-empty" style={{ flex: 1 }}>{t("Aucun jeu ici")}</div> : (
          <Focusable ref={scrollRef} className="kp-grid-scroll kp-pgrid-scroll" flow-children="column" noFocusRing>
            <Focusable className="kp-pgrid" flow-children="grid" noFocusRing>
              {shown.map((x) => (
                <PCover key={x.appid} g={x} info autoFocus={x.appid === start} onFocus={() => onCoverFocus(x.appid)} />
              ))}
            </Focusable>
          </Focusable>
        )}
        </div>
      </Focusable>
    </Page>
  );
};

// Collections (maquette C) : 6 grandes tuiles de couleur par écran, 3 jaquettes de la collection en éventail,
// repère de page en bas ; la grille avance d'un écran entier quand la sélection passe à la rangée suivante.
const PCOLL = [
  { bg: "#FFC531", ink: "#3A2600" }, { bg: "#8B5CF6", ink: "#fff" }, { bg: "#34C3EE", ink: "#08303D" },
  { bg: "#3FD07A", ink: "#14301F" }, { bg: "#E8407F", ink: "#fff" }, { bg: "#FF9A4A", ink: "#3D1A00" },
];
const PER_PAGE = 6;
// Trois jaquettes de jeux de la collection, tirées au hasard, en évitant celles déjà montrées par les autres tuiles
// (sauf si la collection n'a pas assez d'autres jeux).
const coversPicked = new Map<string, number[]>();
const collCovers = (id: string): string[] => {
  const apps: any[] = (window as any).collectionStore?.GetCollection?.(id)?.allApps ?? [];
  const taken = new Set([...coversPicked].filter(([k]) => k !== id).flatMap(([, a]) => a));
  const out: string[] = [];
  const ids: number[] = [];
  const seen = new Set<number>();
  for (const avoid of [true, false]) {
    for (let k = 0; k < 40 && out.length < 3 && seen.size < apps.length; k++) {
      const a = apps[Math.floor(Math.random() * apps.length)];
      if (!a || seen.has(a.appid) || (avoid && taken.has(a.appid))) continue;
      seen.add(a.appid);
      const g = L.gameById(a.appid);
      const u = g && L.verticalImage(g);
      if (u) { out.push(u); ids.push(a.appid); }
    }
  }
  coversPicked.set(id, ids);
  return out;
};
const hideImg = (e: any) => { e.currentTarget.style.display = "none"; };
const PCollTile: FC<{ c: L.Collection; i: number; autoFocus?: boolean; onFocus: () => void }> = ({ c, i, autoFocus, onFocus }) => {
  const col = PCOLL[i % PCOLL.length];
  const { tag, label } = splitName(c.name);
  const covers = useMemo(() => collCovers(c.id), [c.id]);
  return (
    <Press className="kp-pcoll" style={{ backgroundColor: col.bg, color: col.ink }} label={c.name} onPress={() => openCollection(c.id)} onFocus={onFocus} autoFocus={autoFocus}>
      <span className="kp-pcoll-ic">{collIcon(c.id)}</span>
      <span className="kp-pcoll-fan" aria-hidden="true">
        {covers.map((u, k) => <img key={k} className={`f${covers.length === 1 ? 1 : k}`} src={u} alt="" loading="lazy" decoding="async" onError={hideImg} />)}
      </span>
      <span className="kp-pcoll-txt">
        <b>{label}</b>
        <span>{tn(c.count, "{n} jeu", "{n} jeux")}{tag && <i>{tag}</i>}</span>
      </span>
    </Press>
  );
};
export const PortableCollections: FC = () => {
  const colls = L.collections();
  const [page, setPage] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const pages = Math.ceil(colls.length / PER_PAGE);
  // Un écran = deux rangées : la grille se cale sur l'écran de la tuile choisie (Steam fait défiler au plus juste).
  const show = (i: number) => {
    const p = Math.floor(i / PER_PAGE);
    setPage(p);
    const el = box.current;
    const tile = el?.querySelector<HTMLElement>(".kp-pcoll");
    if (!el || !tile) return;
    const top = p * 2 * (tile.offsetHeight + 14);
    el.ownerDocument.defaultView?.setTimeout(() => el.scrollTo({ top, behavior: "smooth" }), 0);
  };
  const stepPage = (dir: -1 | 1) => {
    if (pages <= 1) return;
    const p = (page + dir + pages) % pages;
    const idx = p * PER_PAGE;
    show(idx);
    box.current?.querySelectorAll<HTMLElement>(".kp-pcoll")[idx]?.focus();
  };
  return (
    <Page underHeader fixed section="collections" className="kp-portable kp-pcollpage" triggers={pages > 1 ? stepPage : undefined}>
      <PBand on="collections" />
      {colls.length === 0 ? <div className="kp-card kp-empty" style={{ margin: "12px 24px 0" }}>{t("Aucune collection")}</div> : (
        <Focusable className="kp-pcolls-box" flow-children="column" noFocusRing ref={box}>
          <Focusable className="kp-pcolls" flow-children="grid" noFocusRing>
            {colls.map((c, i) => <PCollTile key={c.id} c={c} i={i} autoFocus={i === 0} onFocus={() => show(i)} />)}
          </Focusable>
        </Focusable>
      )}
      {pages > 1 && (
        <div className="kp-pdots">
          <Glyph b="lt" cls="kp-gl kp-trig kp-ptrig" onClick={() => stepPage(-1)} />
          {Array.from({ length: pages }, (_, k) => (
            <i key={k} className={k === page ? "kp-on" : ""} role="button" aria-label={`Page ${k + 1}`}
              onClick={() => { show(k * PER_PAGE); box.current?.querySelectorAll<HTMLElement>(".kp-pcoll")[k * PER_PAGE]?.focus(); }} />
          ))}
          <Glyph b="rt" cls="kp-gl kp-trig kp-ptrig" onClick={() => stepPage(1)} />
        </div>
      )}
    </Page>
  );
};

// Vue native d'une collection en mode Portable : même bandeau et grille 4 colonnes que PortableLibrary.
export const PortableCollection: FC<{ id: string; name: string; games: L.Game[]; sort: L.Sort; setSort: (s: L.Sort) => void }> = ({ id, name, games, sort, setSort }) => {
  const memKey = `pcoll:${id}:${sort}`;
  const memKeyRef = useRef(memKey);
  memKeyRef.current = memKey;
  const [recalled] = useState(() => gridRecall(memKey));
  const [limit, setLimit] = useState(() => gridFirst(games, recalled, 24, 16));
  const limitRef = useRef(limit);
  limitRef.current = limit;
  const listSeen = useRef(`${id}|${sort}`);
  const retarget = () => {
    const first = games.slice(0, 24);
    sel.current = keptSelection(scrollRef.current, sel.current, first);
    const x = first.find((y) => y.appid === sel.current) ?? first[0];
    setYInst(!x || isInst(x));
  };
  useEffect(() => {
    const k = `${id}|${sort}`;
    if (listSeen.current !== k) { listSeen.current = k; setLimit(24); retarget(); }
  }, [id, sort]);
  const shown = useMemo(() => games.slice(0, limit), [games, limit]);
  const shownIdx = useMemo(() => new Map(shown.map((y, idx) => [y.appid, idx])), [shown]);
  const shownIdxRef = useRef(shownIdx);
  shownIdxRef.current = shownIdx;
  const total = useRef(games.length);
  total.current = games.length;
  const sel = useRef<number | null>(recalled);
  const [yInst, setYInst] = useState(true);
  const landed = useRef(false);
  const onCoverFocus = (appid: number) => {
    sel.current = appid;
    const x = L.gameById(appid);
    setYInst(!!x && isInst(x));
    if (appid === recalled) landed.current = true;
    gridRemember(memKeyRef.current, appid);
    const i = shownIdxRef.current.get(appid) ?? -1;
    const l = limitRef.current;
    if (i > l - 16 && l < total.current) setLimit(l + 40);
  };
  const start = recalled != null && shownIdx.has(recalled) ? recalled : shown[0]?.appid;
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const l = limitRef.current;
      if (l < total.current && el.scrollTop + el.clientHeight > el.scrollHeight - 600) setLimit(l + 40);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [shown.length === 0]);
  useEffect(() => (recalled != null ? refocusRecalled(scrollRef.current, () => landed.current && sel.current !== recalled) : undefined), []);
  const jouer = () => {
    const gid = sel.current != null && games.some((x) => x.appid === sel.current) ? sel.current : shown[0]?.appid;
    const x = gid ? L.gameById(gid) : null; if (x && isInst(x)) L.playGame(x); else if (gid) openGame(gid);
  };
  const holdGrid = useGridStep(scrollRef, memKey);
  const stepSort = (dir: -1 | 1, evt?: any) => {
    holdGrid(evt);
    const order: L.Sort[] = ["alpha", "recent", "installed"];
    setSort(order[(order.indexOf(sort) + dir + order.length) % order.length]);
  };
  return (
    <Page underHeader fixed section="collections" className="kp-portable kp-pcollview" triggers={stepSort}
      top={shown.length ? { label: yInst ? t("Jouer") : t("Installer"), run: jouer } : undefined}>
      <PBand on="collections" />
      <Focusable className="kp-pcoll-bar" flow-children="row" noFocusRing>
        <Press className="kp-pchip" onPress={() => S.backTo(ROUTE_COLLECTIONS)} label={t("Retour aux collections")}>
          <KIcon n="retour" size={16} />{t("Collections")}
        </Press>
        <span className="kp-pcoll-head">{collIcon(id)}<b>{name}</b><i>{tn(games.length, "{n} jeu", "{n} jeux")}</i></span>
        <span style={{ flex: 1 }} />
        <Press className="kp-pchip" label={t("Trier : {s}", { s: SORT_LABEL[sort] })} onPress={() => setSort(SORT_NEXT[sort])}>
          <KIcon n="tri" size={16} />{SORT_LABEL[sort]}
        </Press>
      </Focusable>
      {shown.length === 0 ? <div className="kp-card kp-empty" style={{ margin: "12px 24px 0" }}>{t("Aucun jeu ici")}</div> : (
        <Focusable ref={scrollRef} className="kp-grid-scroll kp-pgrid-scroll kp-pcoll-grid" flow-children="column" noFocusRing>
          <Focusable className="kp-pgrid" flow-children="grid" noFocusRing>
            {shown.map((x) => (
              <PCover key={x.appid} g={x} info autoFocus={x.appid === start} onFocus={() => onCoverFocus(x.appid)} />
            ))}
          </Focusable>
        </Focusable>
      )}
    </Page>
  );
};

export const PORTABLE_CSS = `
/* Pages Portable : dessinées pour le petit écran, donc jamais réduites. */
html[data-kumo-compact] .kp-page.kp-portable{zoom:1}
.kp-page.kp-portable{--pv-card:#fff;--pv-edge:#fff;padding:0 0 44px!important;gap:0!important;scroll-padding:0}
html[data-kumo-theme=dark] .kp-page.kp-portable{--pv-card:#231D3D;--pv-edge:#2D2650}
html[data-kumo-portable] [data-kumo-hdr=time]{visibility:visible!important}
html[data-kumo-portable] [data-kumo-hdr=bar]{transform:translateY(2px)}
html[data-kumo-portable] [data-kumo-hdr=search]:is([data-kumo-open],:focus-within){padding-left:396px!important}
html[data-kumo-portable] [data-kumo-hdr=search]:is([data-kumo-open],:focus-within) > [data-kumo-hdr=searchbg]{left:380px!important}
.kp-page.kp-portable>.kp-pband{position:relative;top:0;margin:0;height:44px;padding:0 18px;gap:8px;border-radius:0 0 18px 18px}
/* Pages communes à la TV (Musique, Illustrations…), réduites en Portable : le bandeau y garde sa vraie taille. */
html[data-kumo-compact] .kp-page:not(.kp-portable)>.kp-pband{zoom:calc(1 / var(--kumo-z));top:calc(-70px * var(--kumo-z));margin:calc(-70px * var(--kumo-z)) calc(-32px * var(--kumo-z)) 0;height:44px;padding:0 18px;gap:8px;border-radius:0 0 18px 18px}
.kp-ptabs{display:flex;align-items:center;gap:8px;margin-left:6px;position:relative;z-index:1} /* 24 px : bord des tuiles */
/* Avec LB / RB, les rubriques sont resserrées : « Magasin » passait sous la loupe de Steam. */
/* Cloche de notifications affichée : la loupe de Steam recule, les rubriques se resserrent encore (repéré par pages.tsx).
   2 (cloche et conversation vocale) : LB / RB laissent leur place. */
html[data-kumo-tight] .kp-ptabs:has(>.kp-pnav-bump){gap:3px}
html[data-kumo-tight] .kp-ptabs:has(>.kp-pnav-bump)>.kp-ptab{padding:0 5px;font-size:13px}
html[data-kumo-tight] .kp-ptabs:has(>.kp-pnav-bump)>.kp-ptab.kp-on{padding:0 8px}
html[data-kumo-tight="2"] .kp-pnav-bump.kg.kg-bump{display:none}
.kp-pnav-bump.kg.kg-bump{min-width:26px;height:20px;padding:0 5px;font-size:10px;background:rgba(20,14,45,.55)!important;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.35)!important;flex:none}
.kp-ptab{height:28px;padding:0 10px;border-radius:999px;color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13.5px;display:flex;align-items:center;white-space:nowrap;transition:background .15s,transform .15s}
.kp-ptab.kp-on{background:#fff;color:#2A1F3D;padding:0 12px}
.kp-ptab.gpfocus{background:rgba(255,255,255,.28);box-shadow:0 0 0 2px #fff;transform:scale(1.06)}
.kp-ptab.kp-on.gpfocus{background:#fff;color:#4B2FD6;box-shadow:0 0 0 2.5px #fff,0 0 0 5px rgba(20,14,45,.45)} /* anneau blanc + sombre : le violet se perdait sur le dégradé du bandeau */
/* Vitrine */
.kp-ptop{display:flex;gap:12px;height:196px;margin:12px 24px 0;flex:none}
.kp-pvit{flex:1 1 0;min-width:0;height:196px;position:relative;border-radius:22px;border:4px solid var(--pv-edge);overflow:hidden;background:var(--pv-card);box-sizing:border-box}
.kp-pvit-pic{position:absolute;left:0;top:0;bottom:0;width:58%;clip-path:polygon(0 0,100% 0,72% 100%,0 100%)}
.kp-pvit-pic>*{display:block;width:100%;height:100%;object-fit:cover;object-position:64% 50%;background:linear-gradient(150deg,#3B2A7A,#E36C8E 65%,#FFB37A)}
.kp-pvit-bat{position:absolute;z-index:2;right:12px;top:10px;display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:var(--lav);color:var(--violet);
  font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:12px;line-height:16px}
html[data-kumo-theme=dark] .kp-pvit-bat{background:#33295F;color:#C9B8FF}
.kp-pvit-info{position:absolute;right:0;top:0;bottom:0;width:48%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;z-index:1}
.kp-pvit-logo{display:block;max-width:88%;max-height:96px;width:auto;height:auto;object-fit:contain}
html:not([data-kumo-theme=dark]) .kp-pvit-logo.kp-logo-light{filter:drop-shadow(0 0 1px rgba(42,31,61,.95)) drop-shadow(0 0 1px rgba(42,31,61,.95)) drop-shadow(0 3px 8px rgba(42,31,61,.35))}
html[data-kumo-theme=dark] .kp-pvit-logo.kp-logo-dark{filter:drop-shadow(0 0 1px rgba(238,234,251,.9)) drop-shadow(0 0 1px rgba(238,234,251,.9)) drop-shadow(0 3px 8px rgba(0,0,0,.4))}
.kp-pvit-title{margin:0;padding:0 14px;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:27px;line-height:31px;text-align:center;color:var(--ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kp-pvit-act{display:flex;align-items:center;gap:9px;padding:6px;margin:-6px}
.kp-pplay{height:42px;max-width:168px;box-sizing:border-box;padding:0 18px 0 8px;border-radius:999px;background:#3FD07A;color:#14301F;display:flex;align-items:center;gap:8px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:17px;overflow:hidden;text-overflow:ellipsis;transition:transform .15s,box-shadow .15s}
.kp-pmini{width:40px;height:40px;box-sizing:border-box;border-radius:50%;border:2px solid color-mix(in srgb,var(--ink) 25%,transparent);color:var(--ink);display:flex;align-items:center;justify-content:center;transition:transform .15s,box-shadow .15s}
.kp-pmini.kp-on-music{background:#3FD07A;border-color:var(--pv-edge);color:#14301F}
:is(.kp-pplay,.kp-pmini).gpfocus{box-shadow:0 0 0 4px var(--k-focus-ring),0 8px 18px rgba(123,92,255,.45);transform:scale(1.05)}
.kp-pmini.gpfocus{background:var(--k-focus-bg);border-color:var(--k-focus-bg);color:#fff}
.kp-pmini.kp-on-music.gpfocus{background:#3FD07A;border-color:#fff;color:#14301F}
/* Au hasard, Mes stats, Jukebox */
.kp-ptop .kp-norecent{flex:1 1 0;min-width:0;box-sizing:border-box;justify-content:center}
.kp-ptrio{flex:none;width:calc((100vw - 108px) / 6);display:flex;flex-direction:column;gap:12px}
.kp-ptile{flex:1 1 0;min-height:0;box-sizing:border-box;border:3px solid var(--pv-edge);border-radius:18px;display:flex;align-items:center;gap:8px;padding:0 6px 0 8px;color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;line-height:16px;transition:transform .15s,box-shadow .15s,border-color .15s}
.kp-ptile>i{flex:none;width:28px;height:28px;border-radius:8px;background:#fff;display:flex;align-items:center;justify-content:center;transform:rotate(-10deg);box-shadow:0 3px 8px rgba(20,10,50,.3)}
.kp-ptile>span{min-width:0}
.kp-ptile-dice{background:linear-gradient(135deg,#4F7BFF,#8A5CFF)}.kp-ptile-dice>i{color:#6C4CF1}
.kp-ptile-stats{background:linear-gradient(135deg,#1FA85A,#0EA5C6)}.kp-ptile-stats>i{color:#0E8A72}
.kp-ptile-juke{background:linear-gradient(135deg,#FF5FA2,#FF8A3D);color:#2A0F1E}.kp-ptile-juke>i{color:#D6256F}
.kp-ptile.gpfocus{border-color:#fff;box-shadow:0 0 0 4px var(--k-focus-ring),0 8px 18px rgba(123,92,255,.45);transform:scale(1.03)}
/* Séparateur (au milieu, entre les deux rangées) et rangée des jeux récents */
.kp-psep{position:relative;top:3.5px;margin:12px 24px 0;height:1px;flex:none;background:color-mix(in srgb,var(--ink) 14%,transparent)}
.kp-page .kp-prow{display:flex;flex:1 1 0;min-height:0;align-items:center;gap:12px;padding:12px 24px 12px!important;margin:0!important;overflow-x:auto;scrollbar-width:none}
.kp-prow::-webkit-scrollbar{display:none}
.kp-prow>.kp-pcover{flex:none;width:calc((100vw - 108px) / 6);max-height:100%;border-radius:16px}
/* Jaquettes */
.kp-pcover{position:relative;display:block;aspect-ratio:2/3;border-radius:20px;border:3px solid var(--pv-edge);overflow:hidden;box-sizing:border-box;background:linear-gradient(150deg,#3B2A7A,#E36C8E 65%,#FFB37A);transition:transform .15s,box-shadow .15s,border-color .15s}
.kp-pcover>img{display:block;width:100%;height:100%;object-fit:cover}
/* Bande des badges, plus étroite qu'en TV : « PLATINE » tient avec les deux autres. */
.kp-pcover .kp-strip{padding:0 7px;gap:5px}
.kp-pcover .kp-pdbtag{letter-spacing:.03em}
.kp-pcover-name{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px;text-align:center;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;color:#fff}
.kp-pcover.gpfocus{border-color:#fff;box-shadow:0 0 0 1px #fff,0 0 0 4.5px var(--k-focus-ring),0 6px 14px rgba(123,92,255,.45);will-change:transform} /* bordure fixe : pas de saut de mise en page */
.kp-pcover::after{content:"";position:absolute;top:-10%;bottom:-10%;left:0;width:60%;z-index:3;pointer-events:none;opacity:0;backface-visibility:hidden;
  background:linear-gradient(105deg,transparent 0%,rgba(255,255,255,.12) 32%,rgba(255,255,255,.42) 50%,rgba(255,255,255,.12) 68%,transparent 100%);transform:translate3d(-110%,0,0)}
.kp-pcover.gpfocus::after{animation:kp-shine .95s cubic-bezier(.4,0,.2,1) .1s 1 both}
.kp-pdeck{position:absolute;z-index:2;left:8px;top:8px;width:22px;height:22px;border-radius:50%;background:#17A352;display:none;align-items:center;justify-content:center}
.kp-pcap{position:absolute;z-index:2;left:0;right:0;bottom:0;padding:8px 10px 9px;background:rgba(12,9,24,.9);display:none;flex-direction:column;gap:2px}
.kp-pcap b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:14.5px;line-height:18px;color:#fff;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kp-pcap>span{font-size:11.5px;line-height:14px;color:#B8B0D4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-pcover.gpfocus :is(.kp-pdeck,.kp-pcap){display:flex}
/* Bibliothèque */
.kp-plib{display:flex;gap:16px;padding:10px 24px 0 16px;flex:1 1 0;min-height:0}
.kp-prail{width:64px;flex:none;display:flex;flex-direction:column;align-items:center;gap:5px;padding-top:0;position:relative;z-index:5}
.kp-ptrig.kg.kg-bump{min-width:26px;height:18px;padding:0 5px;font-size:9.5px}
.kp-pfilter{width:39px;height:39px;flex:none;box-sizing:border-box;border-radius:50%;border:3px solid var(--pv-edge);color:#fff;display:flex;align-items:center;justify-content:center;transition:transform .15s,box-shadow .15s}
.kp-pfilter svg{width:22px;height:22px}
.kp-pfilter.kp-on{border-color:#fff;box-shadow:0 0 0 3px var(--k-focus-ring)}
.kp-pfilter.gpfocus{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--k-focus-ring),0 8px 18px rgba(123,92,255,.45);transform:scale(1.08)} /* double anneau : se distingue du filtre choisi (kp-on) */
.kp-psteam{width:36px;height:36px;margin-top:auto;margin-bottom:4px;flex:none;box-sizing:border-box;border-radius:50%;background:var(--pv-card);border:2px solid var(--pv-edge);color:var(--muted);
  display:flex;align-items:center;justify-content:center;transition:transform .15s,box-shadow .15s,background .15s,color .15s}
.kp-psteam.gpfocus{background:var(--k-focus-bg);border-color:#fff;color:#fff;box-shadow:0 0 0 3px var(--k-focus-ring),0 8px 16px rgba(123,92,255,.45);transform:scale(1.08)}
.kp-psteam .kp-ptip-txt{left:48px}
.kp-psort-tag{position:absolute;bottom:-7px;left:50%;transform:translateX(-50%);padding:1px 6px;border-radius:999px;background:#14101F;color:#fff;
  font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:10px;line-height:12px;white-space:nowrap;box-shadow:0 0 0 1.5px var(--pv-edge)}
.kp-pf-yellow{background:#FFC531;color:#3A2600}.kp-pf-green{background:#3FD07A;color:#14301F}.kp-pf-cyan{background:#34C3EE;color:#08303D}.kp-pf-pink{background:#E8407F}.kp-pf-orange{background:#FF9A4A;color:#3A1A00}
.kp-pcount{display:flex;flex-direction:column;align-items:center;margin-top:8px}
.kp-pcount b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:18px;line-height:22px;color:var(--ink);font-variant-numeric:tabular-nums}
.kp-pcount span{font-size:11.5px;line-height:15px;color:var(--muted)}
.kp-page .kp-pgrid-scroll{flex:1 1 0;min-width:0;overflow-y:auto;scrollbar-width:none;padding:8px 8px 20px;margin:-8px -8px 0}
.kp-pgrid-scroll::-webkit-scrollbar{display:none}
.kp-pgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
/* Collections */
.kp-page .kp-pcolls-box{flex:none;height:410px;overflow:hidden;padding:8px 16px;margin:4px 8px 0}
.kp-pcolls{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.kp-pcoll{position:relative;height:190px;border-radius:22px;border:3px solid var(--pv-edge);box-sizing:border-box;overflow:hidden;
  background-image:radial-gradient(rgba(255,255,255,.2) 1.6px,transparent 1.8px);background-size:14px 14px;transition:transform .15s,box-shadow .15s,border-color .15s}
.kp-pcoll.gpfocus{border-color:#fff;box-shadow:0 0 0 1px #fff,0 0 0 4.5px var(--k-focus-ring),0 6px 14px rgba(123,92,255,.45);will-change:transform}
.kp-pcoll-ic{position:absolute;left:14px;top:14px;display:flex}
.kp-pcoll-ic svg{width:24px;height:24px}
.kp-pcoll-fan img{position:absolute;width:66px;height:99px;border-radius:10px;border:2px solid rgba(255,255,255,.85);object-fit:cover;box-sizing:border-box;box-shadow:0 6px 14px rgba(20,16,31,.35);transition:transform .2s}
.kp-pcoll-fan .f0{right:118px;top:24px;transform:rotate(-12deg)}
.kp-pcoll-fan .f1{right:72px;top:14px;z-index:1}
.kp-pcoll-fan .f2{right:26px;top:24px;transform:rotate(12deg)}
.kp-pcoll.gpfocus .kp-pcoll-fan .f0{transform:rotate(-16deg) translateX(-4px)}
.kp-pcoll.gpfocus .kp-pcoll-fan .f2{transform:rotate(16deg) translateX(4px)}
.kp-pcoll-txt{position:absolute;left:16px;right:16px;bottom:14px;display:flex;flex-direction:column;gap:2px}
.kp-pcoll-txt b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:19px;line-height:23px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-pcoll-txt>span{font-size:12.5px;line-height:16px;display:flex;align-items:center;gap:6px;color:color-mix(in srgb,currentColor 85%,transparent)}
.kp-pcoll-txt i{font-style:normal;font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:rgba(255,255,255,.62);color:#2A1F3D}
.kp-pdots{display:flex;justify-content:center;align-items:center;gap:4px;padding-top:2px}
.kp-page .kp-pdots i{box-sizing:content-box;width:8px;height:8px;padding:8px 4px;background-clip:content-box;border-radius:8px/12px;background-color:color-mix(in srgb,var(--ink) 30%,transparent);cursor:pointer;transition:width .2s}
.kp-page .kp-pdots i.kp-on{width:22px;background-color:var(--ink)}
.kp-pcoll-bar{display:flex;align-items:center;gap:10px;padding:10px 24px 0;flex:none;min-width:0}
.kp-pcoll-head{display:inline-flex;align-items:center;gap:8px;min-width:0;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:17px;color:var(--ink)}
.kp-pcoll-head svg{width:20px;height:20px;flex:none;color:var(--violet)}
.kp-pcoll-head b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-pcoll-head i{font-style:normal;font-size:12.5px;font-weight:600;color:var(--muted);flex:none}
.kp-page.kp-fixed>.kp-grid-scroll.kp-pcoll-grid{padding:12px 24px 20px;margin:0}
/* Fiche du jeu */
.kp-pf-violet{background:#8B5CF6}
.kp-ptip{position:relative}
.kp-ptip-txt{pointer-events:none;display:none;position:absolute;left:56px;top:50%;transform:translateY(-50%);z-index:6;white-space:nowrap;padding:5px 11px;border-radius:999px;background:#14101F;color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;box-shadow:0 6px 14px rgba(0,0,0,.3)}
html[data-kumo-theme=dark] .kp-ptip-txt{background:#2D2650;box-shadow:0 0 0 1.5px #4B3C8A,0 6px 14px rgba(0,0,0,.5)}
.kp-ptip.gpfocus .kp-ptip-txt{display:block}
/* Consoles des jeux émulés */
.kp-pcmark{flex:none;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-sizing:border-box}
.kp-pcover .kp-pcmark-cover{width:26px;height:26px;background:#fff;left:7px;top:7px;display:none}
.kp-pcover.gpfocus .kp-pcmark-cover{display:flex}
.kp-plibmain{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:12px;min-height:0}
.kp-pchips{display:flex;gap:8px;flex:none;overflow-x:auto;scrollbar-width:none;padding:6px 8px;margin:-6px -8px}
.kp-pchips::-webkit-scrollbar{display:none}
.kp-pchip{height:36px;flex:none;padding:0 12px;border-radius:999px;background:var(--pv-card);border:2px solid var(--pv-edge);box-sizing:border-box;display:flex;align-items:center;gap:7px;
  font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13.5px;color:var(--ink);white-space:nowrap;transition:transform .15s,box-shadow .15s}
.kp-pchip:has(.kp-pcmark){padding-left:5px}
.kp-pchip i{font-style:normal;font-size:11.5px;opacity:.68}.kp-pchip.gpfocus i{opacity:.9}
.kp-pchip .kp-pcmark{box-shadow:0 0 0 1.5px color-mix(in srgb,var(--ink) 15%,transparent)}
.kp-pchip.kp-on{background:#fff;border-color:#fff;color:#2A1F3D}
html[data-kumo-theme=dark] .kp-pchip.kp-on:not(.gpfocus) .kp-pcmark{box-shadow:0 0 0 1.5px rgba(42,31,61,.2)}
/* Clair : la puce choisie était aussi blanche que les autres ; elle est remplie à l'encre, comme les pastilles de la TV. */
html:not([data-kumo-theme=dark]) .kp-pchip.kp-on:not(.gpfocus){background:#2A1F3D;border-color:#2A1F3D;color:#fff}
html:not([data-kumo-theme=dark]) .kp-pchip.kp-on:not(.gpfocus) .kp-pcmark{box-shadow:0 0 0 1.5px rgba(255,255,255,.35)}
.kp-pchip.gpfocus{background:var(--k-focus-bg);border-color:#fff;color:#fff;box-shadow:0 0 0 3px var(--k-focus-ring),0 6px 14px rgba(123,92,255,.4);transform:scale(1.05)}
/* Conformité Portable (audit 0.4.34–0.4.35) */
.kp-pmini{flex:none}
.kp-pplay{white-space:nowrap;flex:none}
.kp-pvit:has(.kp-pvit-bat) .kp-pvit-info{top:28px;gap:10px}
.kp-pvit:has(.kp-pvit-bat) .kp-pvit-logo{max-height:82px}
.kp-pvit-act .kp-pplay{max-width:160px;margin-right:4px} /* place de l'anneau de sélection */
/* Accueil : la recherche de Steam s'ouvre depuis la barre du bas (touche X ou doigt), sa loupe quitte le bandeau. */
html[data-kumo-find] [data-kumo-hdr=search]:not([data-kumo-open]):not(:focus-within)>svg{visibility:hidden!important}
html[data-kumo-find] [data-kumo-hdr=search]:not([data-kumo-open]):not(:focus-within) input{pointer-events:none!important}
[data-kumo-hdr=footgap]{position:relative;container-type:inline-size} /* place fixe côté Menu : les touches de droite changent avec la sélection */
.kp-find{position:absolute;left:13px;top:0;transform:translateY(-50%);width:min(220px,calc(100% - 26px));height:28px;box-sizing:border-box;border-radius:999px;background:rgba(20,14,45,.3);display:flex;align-items:center;gap:8px;padding:0 12px 0 5px;color:#fff;cursor:pointer}
.kp-find .kg.kg-face{flex:none;width:20px;height:20px;font-size:12px;line-height:1;display:flex;align-items:center;justify-content:center}
.kp-find>span[data-l]{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;font-size:13.5px;line-height:18px;color:rgba(255,255,255,.88)}
.kp-find>span[data-l=s]{display:none}
.kp-find>svg{flex:none}
@container (max-width:209px){.kp-find>span[data-l=l]{display:none}.kp-find>span[data-l=s]{display:block}}
@container (max-width:169px){.kp-find{width:auto}.kp-find>span[data-l=s]{display:none}}
/* Page de résultats : le champ s'arrête juste après l'heure (on n'y lisait que quelques lettres). */
html[data-kumo-compact][data-kumo-search] [data-kumo-hdr=search]:is([data-kumo-open],:focus-within){padding-left:424px!important}
html[data-kumo-compact][data-kumo-search] [data-kumo-hdr=search]:is([data-kumo-open],:focus-within)>div{left:402px!important}
.kp-pcover-uninst>img{filter:saturate(.35) brightness(.72)}
html[data-kumo-portable] [data-kumo-hdr=bar] > [data-kumo-hdr=me]::before{max-width:96px}
html[data-kumo-portable] [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friendsui-container>div{height:30px;padding:0 10px 0 5px;gap:5px}
html[data-kumo-portable] [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend,
html[data-kumo-portable] [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend [class*=avatarHolder],
html[data-kumo-portable] [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend img.avatar{width:22px!important;height:22px!important}
html[data-kumo-portable] [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend+.friend{margin-left:-8px!important}
html[data-kumo-portable] [data-kumo-hdr=bar] > [data-kumo-hdr=voice] svg{width:16px!important;height:16px!important}
.kp-pgrid-scroll{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 16px),transparent);mask-image:linear-gradient(to bottom,#000 calc(100% - 16px),transparent)}
`;
