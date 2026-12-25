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
import { emuInfo, onSourcesChange, SNES, STORES, StoreId } from "../stores";
import { t, tn } from "../i18n";
import * as I from "./icons";
import { Glyph } from "./glyphs";
import { openDice } from "./Dice";
import { collIcon, openCollection, MusicButton, openGame, Page, Press, ROUTE_COLLECTIONS, splitName, TAB_ROUTES, useAimDiag, useHomeMusic, wheelX } from "./Pages";
import { gridFirst, gridRecall, gridRemember, refocusRecalled } from "./gridMemory";

const SHORTCUT_TYPE = 1073741824;
export const verified = (g: L.Game) =>
  g.raw?.app_type !== SHORTCUT_TYPE && ((Number(g.raw?.steam_hw_compat_category_packed) || 0) & 3) === 3;
const Check: FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 12.5l4 4 8-9" /></svg>
);
export const PCheck = Check;
// Logo répété sur la page (jaquettes, puces) : ses dégradés et découpes reçoivent des noms à lui, sinon
// un logo caché (jaquette non sélectionnée) priverait les autres de leurs couleurs.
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
export function useSources() {
  const [, bump] = useState(0);
  useEffect(() => onSourcesChange(() => bump((n) => n + 1)), []);
}

// Tant qu'une page Portable est affichée, la fenêtre le sait (heure de Steam visible, barre recalée).
function usePortableDoc(ref: { current: HTMLElement | null }) {
  useEffect(() => {
    const html = ref.current?.ownerDocument?.documentElement;
    if (!html) return;
    html.setAttribute("data-kumo-portable", "");
    return () => html.removeAttribute("data-kumo-portable");
  }, []);
}

// Bandeau : logo et rubriques à gauche ; les icônes de Steam (loupe, batterie, profil…) se posent à droite.
type Sec = "accueil" | "bibliotheque" | "collections";
export const PBand: FC<{ on: Sec; bumpers?: boolean }> = ({ on, bumpers = true }) => {
  const ref = useRef<HTMLDivElement>(null);
  usePortableDoc(ref);
  return (
    <div className="kp-band kp-pband" ref={ref}>
      <span className="kp-pband-logo" role="img" aria-label="Kumo"><I.KumoMark size={26} /></span>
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
// A ouvre la fiche du jeu (Y le lance, géré par la page), comme en TV. info : marques de la Bibliothèque.
const PCoverInner: FC<{ g: L.Game; info?: boolean; autoFocus?: boolean; onFocus?: () => void }> = ({ g, info, autoFocus, onFocus }) => {
  const [broken, setBroken] = useState(false);
  const src = L.verticalImage(g);
  const emu = info ? emuInfo(g.raw) : null;
  return (
    <Press className="kp-pcover" label={g.name} onPress={() => openGame(g.appid)} okLabel={t("Fiche du jeu")} onFocus={onFocus} autoFocus={autoFocus}
      onMenu={(e) => S.openKumoGameMenu(g.appid, e?.currentTarget)}>
      {src && !broken ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} /> : <span className="kp-pcover-name">{g.name}</span>}
      {info && verified(g) && <span className="kp-pdeck" role="img" aria-label={t("Vérifié Steam Deck")}><Check size={13} color="#fff" /></span>}
      {emu && <ConsoleMark id={emu.id} size={26} glyph={16} cls="kp-pdeck kp-pcmark-cover" />}
      {info && (
        <span className="kp-pcap">
          <b>{g.name}</b>
          <span>{emu ? [emu.console, emu.emulator].filter(Boolean).join(" · ") : <>{L.playtimeText(g)}{g.installed ? ` · ${t("Installé")}` : ""}</>}</span>
        </span>
      )}
    </Press>
  );
};
const PCover = memo(PCoverInner, (a, b) => a.g === b.g && a.autoFocus === b.autoFocus && a.info === b.info);

// Vitrine : le jeu à reprendre en grand, image coupée en biais, logo et boutons à droite.
const hm = (min: number) => {
  const m = Math.round(min);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
};
const Vitrine: FC<{ g: L.Game }> = ({ g }) => {
  const music = useHomeMusic(g);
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
      {verified(g) && <span className="kp-pvit-deck" role="img" aria-label={t("Vérifié Steam Deck")}><Check size={16} color="currentColor" /></span>}
      {gameMin > 0 && (
        <span className="kp-pvit-bat" aria-label={t("Autonomie estimée")}><I.IcBolt size={12} />≈ {hm(gameMin)}</span>
      )}
      <Focusable className="kp-pvit-info" flow-children="column" noFocusRing>
        {logo && !logoBroken
          ? <img className={`kp-pvit-logo${tone ? ` kp-logo-${tone}` : ""}`} src={logo} alt={g.name} onError={() => setLogoBroken(true)} />
          : <h1 className="kp-pvit-title">{g.name}</h1>}
        <Focusable className="kp-pvit-act" flow-children="row" noFocusRing>
          {/* Jeu récent désinstallé depuis : « Installer » ouvre sa fiche (comme la fiche et le Dé). */}
          <Press className="kp-pplay" onPress={() => (g.installed ? L.playGame(g) : openGame(g.appid))} onMenu={menu} autoFocus><Glyph b="confirm" />{g.installed ? t("Jouer") : t("Installer")}</Press>
          <Press className="kp-pmini" label={t("Fiche du jeu")} onPress={() => openGame(g.appid)} onMenu={menu}><I.IcSheet size={20} /></Press>
          <Press className="kp-pmini" label={t("Options du jeu")} onPress={menu} onMenu={menu}><span ref={menuRef} style={{ display: "contents" }}><I.IcGear size={20} /></span></Press>
          {music.track && <MusicButton className="kp-pmini" on={music.on} toggle={music.toggle} />}
          <Press className="kp-pmini kp-pmini-dice" label={t("Je joue à quoi ?")} onPress={openDice}><I.IcDice size={19} /></Press>
        </Focusable>
      </Focusable>
    </div>
  );
};

export const PortableHome: FC = () => {
  useSigTick(5000, () => L.recentGames(14).map((g) => `${g.appid}:${g.installed}`).join(","));
  const recent = L.recentGames(14);
  const last = recent[0];
  const rest = recent.slice(1);
  const sel = useRef<number | null>(null);
  // Jeu visé par Y installé ou non : l'aide dit « Installer » quand Y ouvrira la fiche.
  const [yInst, setYInst] = useState(true);
  const aim = (id: number | null) => { sel.current = id; const x = L.gameById(id ?? last?.appid ?? 0); setYInst(!x || !!x.installed); };
  // Y lance le jeu sélectionné dans la rangée (ou celui de la vitrine) ; pas installé, sa fiche s'ouvre.
  const jouer = () => { const id = sel.current ?? last?.appid; const x = id ? L.gameById(id) : null; if (x?.installed) L.playGame(x); else if (id) openGame(id); };
  return (
    <Page section="accueil" fixed className="kp-portable kp-phome" top={last ? { label: yInst ? t("Jouer") : t("Installer"), run: jouer } : undefined}>
      <PBand on="accueil" />
      {/* Retour sur la vitrine : Y vise de nouveau son jeu, pas la dernière jaquette survolée. */}
      {last ? <div style={{ display: "contents" }} onFocus={() => aim(null)}><Vitrine g={last} /></div>
        : <div className="kp-card kp-empty">{t("Aucun jeu lancé récemment")}</div>}
      {rest.length > 0 && <div className="kp-psep" role="separator" />}
      {rest.length > 0 && (
        <Focusable className="kp-row kp-prow" flow-children="row" noFocusRing onFocusCapture={() => undefined} onWheel={wheelX}>
          {rest.map((g) => <PCover key={g.appid} g={g} onFocus={() => aim(g.appid)} />)}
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
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24"><rect x="3" y="5" width="10" height="14" rx="3.2" transform="rotate(-14 8 12)" fill="#3A2600" fillOpacity=".35" /><rect x="10" y="4" width="11" height="15.5" rx="3.4" fill="#3A2600" /><path d="M15.5 8.2l1 2.1 2.2.3-1.6 1.6.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.6 2.2-.3z" fill="#FFC531" /></svg>
  ) },
  { k: "installed", cls: "kp-pf-green", label: t("Installés"), icon: (
    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24"><path d="M12 3v7" stroke="#14301F" strokeWidth="3.2" strokeLinecap="round" /><path d="M7.8 9.4h8.4L12 14.2z" fill="#14301F" stroke="#14301F" strokeWidth="1.6" strokeLinejoin="round" /><path d="M3 14.5h4.6l1.6 2.6h5.6l1.6-2.6H21v3.4a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#14301F" /></svg>
  ) },
  { k: "nonsteam", cls: "kp-pf-cyan", label: t("Hors Steam"), icon: (
    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24"><path d="M3.5 8.8a1.6 1.6 0 0 1 1.6-1.6h3.6a2.6 2.6 0 1 1 5.2 0h2.6a1.6 1.6 0 0 1 1.6 1.6v2.5a2.6 2.6 0 1 1 0 5.2v2.6a1.6 1.6 0 0 1-1.6 1.6H5.1a1.6 1.6 0 0 1-1.6-1.6z" fill="#08303D" /><path d="M6.4 10.2a1.6 1.6 0 0 1 1.4-1" fill="none" stroke="#34C3EE" strokeWidth="1.6" strokeLinecap="round" /></svg>
  ) },
  { k: "favorite", cls: "kp-pf-pink", label: t("Favoris"), icon: (
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24"><path d="M12 20.5c-.4 0-8.8-4.9-8.8-10.8A4.7 4.7 0 0 1 12 7.2a4.7 4.7 0 0 1 8.8 2.5c0 5.9-8.4 10.8-8.8 10.8z" fill="#fff" /><path d="M6.6 10a2.2 2.2 0 0 1 2-2" fill="none" stroke="#E8407F" strokeWidth="1.8" strokeLinecap="round" /></svg>
  ) },
  { k: "consoles", cls: "kp-pf-violet", label: t("Consoles"), icon: (
    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24"><path d={SNES} fill="#fff" fillRule="evenodd" /></svg>
  ) },
];
const SortIcon = () => (
  <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24"><rect x="2.5" y="4.5" width="11" height="3.4" rx="1.7" fill="#3D1A00" /><rect x="2.5" y="10.3" width="8" height="3.4" rx="1.7" fill="#3D1A00" fillOpacity=".7" /><rect x="2.5" y="16.1" width="5" height="3.4" rx="1.7" fill="#3D1A00" fillOpacity=".45" /><path d="M18 4.5v10" stroke="#3D1A00" strokeWidth="2.8" strokeLinecap="round" /><path d="M14.4 14.2h7.2l-3 4.6a.7.7 0 0 1-1.2 0z" fill="#3D1A00" stroke="#3D1A00" strokeWidth="1.4" strokeLinejoin="round" /></svg>
);

const SteamIcon = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3.5" y="5" width="17" height="14" rx="3" /><path d="M3.5 9.5h17M7 7.2h.01M9.5 7.2h.01" />
  </svg>
);

// Filtre Consoles : une pastille par machine (de la plus fournie à la moins fournie), avec son nombre de jeux.
let lastConsole: StoreId | null = null;
export const PortableLibrary: FC<{ games: L.Game[]; shelf: L.Shelf; setShelf: (s: L.Shelf) => void; sort: L.Sort; setSort: (s: L.Sort) => void; onSteam?: () => void }> = ({ games: all, shelf, setShelf, sort, setSort, onSteam }) => {
  useSources();
  const groups = useMemo(() => {
    if (shelf !== "consoles") return [];
    const m = new Map<StoreId, number>();
    for (const g of all) { const e = emuInfo(g.raw); if (e) m.set(e.id, (m.get(e.id) ?? 0) + 1); }
    return [...m.entries()].sort((x, y) => STORES[x[0]].label.localeCompare(STORES[y[0]].label, "fr", { sensitivity: "base" }));
  }, [all, shelf]);
  const [cons, setConsState] = useState<StoreId | null>(lastConsole);
  const setCons = (c: StoreId) => { lastConsole = c; setConsState(c); };
  const pick = groups.find(([id]) => id === cons)?.[0] ?? groups[0]?.[0] ?? null;
  const games = shelf === "consoles" && pick ? all.filter((g) => emuInfo(g.raw)?.id === pick) : all;
  // Retour sur la page : le jeu quitté est retrouvé (voir gridMemory).
  const memKey = `plib:${shelf}:${pick ?? ""}:${sort}`;
  // Les jaquettes gardent la fonction du premier dessin : la clé est lue dans une référence (après « A → Z » puis
  // « Récents », le jeu quitté était noté sous l'ancienne clé et le retour ramenait en haut).
  const memKeyRef = useRef(memKey);
  memKeyRef.current = memKey;
  const [recalled] = useState(() => gridRecall(memKey));
  // À l'ouverture, un peu plus que l'écran (8 jaquettes visibles) ; 40 de plus quand la sélection approche de la fin.
  const [limit, setLimit] = useState(() => gridFirst(games, recalled, 24, 16));
  const limitRef = useRef(limit);
  limitRef.current = limit;
  const listSeen = useRef(`${sort}|${shelf}|${pick}`);
  useEffect(() => {
    const k = `${sort}|${shelf}|${pick}`;
    // Autre étagère, console ou tri : Y ne vise plus le jeu d'avant (il n'est peut-être plus affiché).
    if (listSeen.current !== k) { listSeen.current = k; setLimit(24); sel.current = null; setYInst(true); }
  }, [sort, shelf, pick]);
  const shown = games.slice(0, limit);
  const sel = useRef<number | null>(recalled);
  const [yInst, setYInst] = useState(true);
  const landed = useRef(false); // la manette est arrivée sur le jeu retrouvé
  // Place de la jaquette lue au moment du focus (les jaquettes gardent la fonction du premier dessin).
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const total = useRef(games.length);
  total.current = games.length;
  const onCoverFocus = (appid: number) => {
    sel.current = appid;
    setYInst(!!L.gameById(appid)?.installed);
    if (appid === recalled) landed.current = true;
    gridRemember(memKeyRef.current, appid);
    const i = shownRef.current.findIndex((y) => y.appid === appid);
    const l = limitRef.current;
    if (i > l - 16 && l < total.current) setLimit(l + 40);
  };
  const start = recalled != null && shown.some((x) => x.appid === recalled) ? recalled : shown[0]?.appid;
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
    const x = id ? L.gameById(id) : null; if (x?.installed) L.playGame(x); else if (id) openGame(id);
  };
  return (
    <Page underHeader fixed section="bibliotheque" className="kp-portable kp-plibpage"
      top={shown.length ? { label: yInst ? t("Jouer") : t("Installer"), run: jouer } : undefined}
      left={onSteam ? { label: t("Vue Steam"), run: onSteam } : undefined}>
      <PBand on="bibliotheque" />
      <Focusable className="kp-plib" flow-children="row" noFocusRing>
        <Focusable className="kp-prail" flow-children="column" noFocusRing>
          {FILTERS.map((f) => (
            <Press key={f.k} className={`kp-pfilter kp-ptip ${f.cls} ${shelf === f.k ? "kp-on" : ""}`} label={f.label} onPress={() => setShelf(f.k)}>
              {f.icon}
              <span className="kp-ptip-txt" aria-hidden="true">{f.label}</span>
            </Press>
          ))}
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
          <Focusable className="kp-pchips" flow-children="row" noFocusRing>
            {groups.map(([id, n]) => (
              <Press key={id} className={`kp-pchip ${id === pick ? "kp-on" : ""}`} label={STORES[id].label} onPress={() => setCons(id)}>
                <ConsoleMark id={id} size={26} glyph={16} />{STORES[id].label}<i>{n}</i>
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
  return (
    <Page underHeader fixed section="collections" className="kp-portable kp-pcollpage">
      <PBand on="collections" />
      {colls.length === 0 ? <div className="kp-card kp-empty" style={{ margin: "12px 24px 0" }}>{t("Aucune collection")}</div> : (
        <Focusable className="kp-pcolls-box" flow-children="column" noFocusRing ref={box}>
          <Focusable className="kp-pcolls" flow-children="grid" noFocusRing>
            {colls.map((c, i) => <PCollTile key={c.id} c={c} i={i} autoFocus={i === 0} onFocus={() => show(i)} />)}
          </Focusable>
        </Focusable>
      )}
      {pages > 1 && (
        <div className="kp-pdots" aria-hidden="true">
          {Array.from({ length: pages }, (_, k) => <i key={k} className={k === page ? "kp-on" : ""} />)}
        </div>
      )}
    </Page>
  );
};

export const PORTABLE_CSS = `
/* Pages Portable : dessinées pour le petit écran, donc jamais réduites. */
html[data-kumo-compact] .kp-page.kp-portable{zoom:1}
.kp-page.kp-portable{--pv-card:#fff;--pv-edge:#fff;padding:0 0 40px!important;gap:0!important;scroll-padding:0}
html[data-kumo-theme=dark] .kp-page.kp-portable{--pv-card:#231D3D;--pv-edge:#2D2650}
html[data-kumo-portable] [data-kumo-hdr=time]{visibility:visible!important}
html[data-kumo-portable] [data-kumo-hdr=bar]{transform:translateY(2px)}
.kp-page.kp-portable>.kp-pband{position:relative;top:0;margin:0;height:44px;padding:0 18px;gap:8px;border-radius:0 0 18px 18px}
.kp-pband-logo{display:flex;position:relative;z-index:1;margin-right:4px}
.kp-ptabs{display:flex;align-items:center;gap:6px;position:relative;z-index:1}
.kp-pnav-bump.kg.kg-bump{min-width:26px;height:20px;padding:0 5px;font-size:10px;background:rgba(20,14,45,.55)!important;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.35)!important;flex:none}
.kp-ptab{height:28px;padding:0 10px;border-radius:999px;color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13.5px;display:flex;align-items:center;white-space:nowrap;transition:background .15s,transform .15s}
.kp-ptab.kp-on{background:#fff;color:#2A1F3D;padding:0 12px}
.kp-ptab.gpfocus{background:rgba(255,255,255,.28);transform:scale(1.06)}
.kp-ptab.kp-on.gpfocus{background:#fff;box-shadow:0 0 0 3px #7B5CFF,0 6px 14px rgba(123,92,255,.45)}
/* Vitrine */
.kp-pvit{margin:12px 24px 0;height:200px;flex:none;position:relative;border-radius:22px;border:4px solid var(--pv-edge);overflow:hidden;background:var(--pv-card);box-sizing:border-box}
.kp-pvit-pic{position:absolute;left:0;top:0;bottom:0;width:58%;clip-path:polygon(0 0,100% 0,72% 100%,0 100%)}
.kp-pvit-pic>*{display:block;width:100%;height:100%;object-fit:cover;object-position:64% 50%;background:linear-gradient(150deg,#3B2A7A,#E36C8E 65%,#FFB37A)}
.kp-pvit-deck{position:absolute;z-index:2;left:12px;top:12px;width:28px;height:28px;border-radius:50%;background:#2A1F3D;color:#fff;box-shadow:0 0 0 3px #fff;display:flex;align-items:center;justify-content:center}
html[data-kumo-theme=dark] .kp-pvit-deck{background:#EEEAFB;color:#231D3D;box-shadow:0 0 0 3px #231D3D}
.kp-pvit-bat{position:absolute;z-index:2;right:12px;top:10px;display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:var(--lav);color:var(--violet);
  font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:12px;line-height:16px}
html[data-kumo-theme=dark] .kp-pvit-bat{background:#33295F;color:#C9B8FF}
.kp-pvit-info{position:absolute;right:0;top:0;bottom:0;width:48%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;z-index:1}
.kp-pvit-logo{display:block;max-width:88%;max-height:100px;width:auto;height:auto;object-fit:contain}
html:not([data-kumo-theme=dark]) .kp-pvit-logo.kp-logo-light{filter:drop-shadow(0 0 1px rgba(42,31,61,.95)) drop-shadow(0 0 1px rgba(42,31,61,.95)) drop-shadow(0 3px 8px rgba(42,31,61,.35))}
html[data-kumo-theme=dark] .kp-pvit-logo.kp-logo-dark{filter:drop-shadow(0 0 1px rgba(238,234,251,.9)) drop-shadow(0 0 1px rgba(238,234,251,.9)) drop-shadow(0 3px 8px rgba(0,0,0,.4))}
.kp-pvit-title{margin:0;padding:0 14px;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:28px;line-height:32px;text-align:center;color:var(--ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kp-pvit-act{display:flex;align-items:center;gap:10px;padding:6px;margin:-6px}
.kp-pplay{height:42px;box-sizing:border-box;padding:0 20px 0 8px;border-radius:999px;background:#17A352;color:#fff;display:flex;align-items:center;gap:9px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:17px;transition:transform .15s,box-shadow .15s}
.kp-pmini{width:42px;height:42px;box-sizing:border-box;border-radius:50%;border:2px solid color-mix(in srgb,var(--ink) 25%,transparent);color:var(--ink);display:flex;align-items:center;justify-content:center;transition:transform .15s,box-shadow .15s}
.kp-pmini.kp-on-music{background:#3FD07A;border-color:#fff}
.kp-pmini-dice{background:linear-gradient(135deg,#4F7BFF,#8A5CFF);border-color:transparent;color:#fff}
:is(.kp-pplay,.kp-pmini).gpfocus{box-shadow:0 0 0 4px #7B5CFF,0 8px 18px rgba(123,92,255,.45);transform:scale(1.05)}
.kp-pmini.gpfocus{background:#7B5CFF;border-color:#7B5CFF;color:#fff}
/* Séparateur et rangée des jeux récents */
.kp-psep{margin:14px 24px 0;height:1px;flex:none;background:color-mix(in srgb,var(--ink) 14%,transparent)}
.kp-page .kp-prow{display:flex;gap:12px;padding:14px 24px 12px!important;margin:0!important;overflow-x:auto;scrollbar-width:none}
.kp-prow::-webkit-scrollbar{display:none}
.kp-prow>.kp-pcover{flex:none;width:calc((100vw - 108px) / 6);border-radius:16px}
/* Jaquettes */
.kp-pcover{position:relative;display:block;aspect-ratio:2/3;border-radius:20px;border:3px solid var(--pv-edge);overflow:hidden;box-sizing:border-box;background:linear-gradient(150deg,#3B2A7A,#E36C8E 65%,#FFB37A);transition:transform .15s,box-shadow .15s}
.kp-pcover>img{display:block;width:100%;height:100%;object-fit:cover}
.kp-pcover-name{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px;text-align:center;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;color:#fff}
.kp-pcover.gpfocus{border:4px solid #fff;box-shadow:0 0 0 4px #7B5CFF,0 12px 26px rgba(123,92,255,.45)}
.kp-pcover::after{content:"";position:absolute;top:-10%;bottom:-10%;left:0;width:60%;z-index:3;pointer-events:none;opacity:0;
  background:linear-gradient(105deg,transparent 0%,rgba(255,255,255,.12) 32%,rgba(255,255,255,.42) 50%,rgba(255,255,255,.12) 68%,transparent 100%);transform:translate3d(-110%,0,0)}
.kp-pcover.gpfocus::after{animation:kp-shine .95s cubic-bezier(.4,0,.2,1) .1s 1 both}
.kp-pdeck{position:absolute;z-index:2;left:8px;top:8px;width:22px;height:22px;border-radius:50%;background:#17A352;display:none;align-items:center;justify-content:center}
.kp-pcap{position:absolute;z-index:2;left:0;right:0;bottom:0;padding:8px 10px 9px;background:rgba(12,9,24,.9);display:none;flex-direction:column;gap:1px}
.kp-pcap b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:15px;line-height:19px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-pcap>span{font-size:11px;line-height:14px;color:#A9A1C6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-pcover.gpfocus :is(.kp-pdeck,.kp-pcap){display:flex}
/* Bibliothèque */
.kp-plib{display:flex;gap:16px;padding:12px 24px 0 16px;flex:1 1 0;min-height:0}
.kp-prail{width:64px;flex:none;display:flex;flex-direction:column;align-items:center;gap:9px;padding-top:4px;position:relative;z-index:5}
.kp-pfilter{width:48px;height:48px;flex:none;box-sizing:border-box;border-radius:50%;border:3px solid var(--pv-edge);display:flex;align-items:center;justify-content:center;transition:transform .15s,box-shadow .15s}
.kp-pfilter.kp-on{border-color:#fff;box-shadow:0 0 0 3px #7B5CFF}
.kp-pfilter.gpfocus{box-shadow:0 0 0 3px #7B5CFF,0 8px 18px rgba(123,92,255,.45);transform:scale(1.08)}
.kp-psteam{width:38px;height:38px;margin-top:auto;margin-bottom:4px;flex:none;box-sizing:border-box;border-radius:50%;background:var(--pv-card);border:2px solid var(--pv-edge);color:var(--muted);
  display:flex;align-items:center;justify-content:center;transition:transform .15s,box-shadow .15s,background .15s,color .15s}
.kp-psteam.gpfocus{background:#7B5CFF;border-color:#fff;color:#fff;box-shadow:0 0 0 3px #7B5CFF,0 8px 16px rgba(123,92,255,.45);transform:scale(1.08)}
.kp-psteam .kp-ptip-txt{left:48px}
.kp-psort-tag{position:absolute;bottom:-7px;left:50%;transform:translateX(-50%);padding:1px 6px;border-radius:999px;background:#14101F;color:#fff;
  font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:9.5px;line-height:12px;white-space:nowrap;box-shadow:0 0 0 1.5px var(--pv-edge)}
.kp-pf-yellow{background:#FFC531}.kp-pf-green{background:#3FD07A}.kp-pf-cyan{background:#34C3EE}.kp-pf-pink{background:#E8407F}.kp-pf-orange{background:#FF9A4A}
.kp-pcount{display:flex;flex-direction:column;align-items:center;margin-top:2px}
.kp-pcount b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:18px;line-height:22px;color:var(--ink)}
.kp-pcount span{font-size:11.5px;line-height:15px;color:var(--muted)}
.kp-page .kp-pgrid-scroll{flex:1 1 0;min-width:0;overflow-y:auto;scrollbar-width:none;padding:8px 8px 16px;margin:-8px -8px 0}
.kp-pgrid-scroll::-webkit-scrollbar{display:none}
.kp-pgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
/* Collections */
.kp-page .kp-pcolls-box{flex:none;height:410px;overflow:hidden;padding:8px 16px;margin:4px 8px 0}
.kp-pcolls{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.kp-pcoll{position:relative;height:190px;border-radius:22px;border:3px solid var(--pv-edge);box-sizing:border-box;overflow:hidden;
  background-image:radial-gradient(rgba(255,255,255,.2) 1.6px,transparent 1.8px);background-size:14px 14px;transition:transform .15s,box-shadow .15s}
.kp-pcoll.gpfocus{border:4px solid #fff;box-shadow:0 0 0 4px #7B5CFF,0 12px 26px rgba(123,92,255,.45)}
.kp-pcoll-ic{position:absolute;left:14px;top:14px;display:flex}
.kp-pcoll-ic svg{width:24px;height:24px}
.kp-pcoll-fan img{position:absolute;width:66px;height:99px;border-radius:10px;border:2px solid rgba(255,255,255,.85);object-fit:cover;box-sizing:border-box;box-shadow:0 6px 14px rgba(20,16,31,.35);transition:transform .2s}
.kp-pcoll-fan .f0{right:118px;top:24px;transform:rotate(-12deg)}
.kp-pcoll-fan .f1{right:72px;top:14px;z-index:1}
.kp-pcoll-fan .f2{right:26px;top:24px;transform:rotate(12deg)}
.kp-pcoll.gpfocus .kp-pcoll-fan .f0{transform:rotate(-16deg) translateX(-4px)}
.kp-pcoll.gpfocus .kp-pcoll-fan .f2{transform:rotate(16deg) translateX(4px)}
.kp-pcoll-txt{position:absolute;left:16px;right:16px;bottom:14px;display:flex;flex-direction:column;gap:1px}
.kp-pcoll-txt b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:19px;line-height:23px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-pcoll-txt>span{font-size:12.5px;line-height:16px;opacity:.78;display:flex;align-items:center;gap:6px}
.kp-pcoll-txt i{font-style:normal;font-size:10.5px;padding:1px 7px;border-radius:999px;background:rgba(255,255,255,.55);color:#2A1F3D}
.kp-pdots{display:flex;justify-content:center;align-items:center;gap:6px;padding-top:4px}
.kp-pdots i{width:8px;height:8px;border-radius:999px;background:color-mix(in srgb,var(--ink) 30%,transparent);transition:width .2s}
.kp-pdots i.kp-on{width:22px;background:var(--ink)}
/* Fiche du jeu */
.kp-pf-violet{background:#8B5CF6}
.kp-pgbody{display:flex;gap:16px;padding:12px 24px 12px 16px;flex:1 1 0;min-height:0}
.kp-pgrail{gap:12px;padding-top:0;position:relative;z-index:5}
.kp-ptip{position:relative}
.kp-ptip-txt{display:none;position:absolute;left:58px;top:50%;transform:translateY(-50%);z-index:6;white-space:nowrap;padding:5px 11px;border-radius:999px;background:#14101F;color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;box-shadow:0 6px 14px rgba(0,0,0,.3)}
.kp-ptip.gpfocus .kp-ptip-txt{display:block}
.kp-pgmain{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:12px}
.kp-pvit.kp-pgvit{margin:0;height:184px}
.kp-pgvit .kp-pvit-pic{width:56%}
.kp-pgvit-info.kp-pvit-info{left:52%;right:0;width:auto;padding:0 18px;box-sizing:border-box}
.kp-pgvit .kp-pvit-logo{max-width:100%;max-height:100px}
.kp-pgdeck{position:absolute;z-index:2;left:12px;top:12px;width:28px;height:28px;border-radius:50%;background:#17A352;box-shadow:0 0 0 3px var(--pv-card);display:flex;align-items:center;justify-content:center}
.kp-pgpatch{position:absolute;z-index:2;left:48px;top:13px;height:26px;padding:0 10px;border-radius:999px;background:#E8407F;color:#fff;display:flex;align-items:center;gap:5px;font-size:12px;font-weight:800}
.kp-pgstats{display:flex;gap:12px;flex:none}
.kp-pgstat{flex:1 1 0;min-width:0;height:54px;border-radius:18px;background-image:radial-gradient(rgba(255,255,255,.2) 1.6px,transparent 1.8px);background-size:14px 14px;display:flex;align-items:center;gap:10px;padding:0 14px;box-sizing:border-box;color:#2A1F3D}
.kp-pgstat-ic{width:32px;height:32px;flex:none;border-radius:50%;background:rgba(255,255,255,.85);display:flex;align-items:center;justify-content:center}
.kp-pgstat-ic svg{width:18px;height:18px}
.kp-pgstat-t{display:flex;flex-direction:column;min-width:0}
.kp-pgstat-t span{font-size:11px;line-height:14px;opacity:.8}
.kp-pgstat-t b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:17px;line-height:21px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-pgbottom{display:grid;grid-template-columns:1.3fr 1fr;gap:12px;flex:1 1 0;min-height:0}
.kp-pgleft{display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0}
.kp-pgcard{border-radius:18px;background:var(--pv-card);border:2px solid var(--pv-edge);padding:10px 14px;box-sizing:border-box;display:flex;flex-direction:column;gap:6px;min-width:0;min-height:0;overflow:hidden;color:var(--ink)}
.kp-pgabout{flex:1 1 0}
.kp-pgcard-t{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:15px;line-height:19px;display:flex;align-items:baseline;gap:8px}
.kp-pgcard-t i{font-style:normal;font-family:inherit;font-weight:700;font-size:11.5px;color:var(--muted)}
.kp-pgabout-txt{font-size:12px;line-height:16px;color:color-mix(in srgb,var(--ink) 82%,transparent);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kp-pgchips{display:flex;gap:6px;flex-wrap:wrap}
.kp-pgchip{height:24px;padding:0 10px;border-radius:999px;background:color-mix(in srgb,var(--ink) 10%,transparent);display:flex;align-items:center;gap:6px;font-size:11.5px}
.kp-pgchip i{width:8px;height:8px;border-radius:50%}
.kp-pginfo{height:36px;flex:none;border-radius:14px;background:var(--pv-card);border:2px solid var(--pv-edge);box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 14px;font-size:12px;color:var(--ink);overflow:hidden}
.kp-pginfo>span{display:flex;align-items:center;gap:6px;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}
.kp-pginfo svg{flex:none;color:#8B6CFF}
.kp-pgpdb{width:10px;height:10px;flex:none;border-radius:50%;background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:0 0 0 2px color-mix(in srgb,var(--c2) 35%,transparent)}
.kp-pglifecard{flex:none}
.kp-pglife{height:22px;flex:none;display:flex;align-items:center;gap:8px;font-size:12px}
.kp-pglife i{width:10px;height:10px;border-radius:50%;flex:none}
.kp-pglife em{flex:1 1 0;height:1px;background:color-mix(in srgb,var(--ink) 12%,transparent)}
.kp-pglife b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:14px}
.kp-pgmuted{font-size:11.5px;line-height:15px;color:var(--muted)}
.kp-pglife-foot{margin-top:auto}
/* Consoles des jeux émulés */
.kp-pcmark{flex:none;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-sizing:border-box}
.kp-pcover .kp-pcmark-cover{width:26px;height:26px;background:#fff;left:7px;top:7px;display:none}
.kp-pcover.gpfocus .kp-pcmark-cover{display:flex}
.kp-plibmain{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:12px;min-height:0}
.kp-pchips{display:flex;gap:8px;flex:none;overflow-x:auto;scrollbar-width:none;padding:4px;margin:-4px}
.kp-pchips::-webkit-scrollbar{display:none}
.kp-pchip{height:36px;flex:none;padding:0 12px 0 5px;border-radius:999px;background:var(--pv-card);border:2px solid var(--pv-edge);box-sizing:border-box;display:flex;align-items:center;gap:7px;
  font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13.5px;color:var(--ink);white-space:nowrap;transition:transform .15s,box-shadow .15s}
.kp-pchip i{font-style:normal;font-size:11.5px;opacity:.65}
.kp-pchip .kp-pcmark{box-shadow:0 0 0 1.5px color-mix(in srgb,var(--ink) 15%,transparent)}
.kp-pchip.kp-on{background:#fff;border-color:#fff;color:#2A1F3D}
/* Clair : la puce choisie était aussi blanche que les autres ; elle est remplie à l'encre, comme les pastilles de la TV. */
html:not([data-kumo-theme=dark]) .kp-pchip.kp-on{background:#2A1F3D;border-color:#2A1F3D;color:#fff}
html:not([data-kumo-theme=dark]) .kp-pchip.kp-on .kp-pcmark{box-shadow:0 0 0 1.5px rgba(255,255,255,.35)}
.kp-pchip.gpfocus{box-shadow:0 0 0 3px #7B5CFF,0 6px 14px rgba(123,92,255,.4);transform:scale(1.05)}
.kp-pgconsole{position:absolute;z-index:2;left:12px;top:12px;width:32px;height:32px;box-shadow:0 0 0 3px var(--pv-card)}
.kp-pgstat-light{color:#fff}
.kp-pgstat-light .kp-pgstat-ic{background:#fff}
.kp-pginfo-emu{padding-left:6px}
.kp-pgfolder{font-family:monospace;font-size:11.5px;color:var(--muted)}
`;
