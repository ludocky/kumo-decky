import { callable, toaster } from "@decky/api";
import { every, useSigTick } from "../playing";
import { ConfirmModal, Focusable, footerClasses, ModalRoot, QuickAccessTab, TextField } from "@decky/ui";
import { createPortal } from "react-dom";
import { FC, FocusEvent, memo, ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as L from "../library";
import { homeMusicMuted, homeMusicOn, isPlaying, newClaim, onHomeMusic, onMusicChange, onTracks, playFor, refreshMusic, releaseMusic, setHomeMusicMuted, stopMusic, trackIds, trackOf } from "../music";
import { useLogoTone } from "../logotone";
import { logScreen } from "../diag";
import { useCompact } from "../compact";
import { segments } from "../segments";
import { openModal } from "./Safe";
import { gridFirst, gridRecall, gridRemember, refocusRecalled, useGridStep } from "./gridMemory";
import { Img, useGameIcon } from "./Img";
import { SessionOverlay } from "./Session";
import { endedSession, onSessionEnd, sessionGame } from "../session";
import { ConsoleMark, PBand, PortableCollection, PortableCollections, PortableHome, PortableLibrary, useSources } from "./Portable";
import { Flag } from "./flags";
import { Box3D, box3dOn } from "./box3d";
import { GenreIcon, STEAM_GENRE, genreKeyFromEn } from "./genres";
import { hidePatch, loadPatch, markSeen, patchOf, showBadge, showCard, usePatches } from "../patches";
import * as S from "../steam";
import { cachedTier, loadTier, TIERS } from "../protondb";
import { EMU_STORES, STORES, StoreId, cleanTitle, consoleOrigin, emuInfo, installedOverride, onSourcesChange, romFile, shortcutsReady, storeOf, TUX } from "../stores";
import { LANG_NAME, STEAM_L, langChain, useAboutLang } from "../aboutLang";
import * as I from "./icons";
import { dec, locale, minutesText, pct as pctText, t, tn } from "../i18n";
import { SMART_DEFS, SmartFilter, applySmart, smartCounts, useSmartMeta } from "../smartFilters";
import { PowerTile } from "./PowerTile";
import { LB_CSS, openSort, ShelfBar, ShelfTiles, Tiles } from "./Shelves";
import { hoverIn, hoverOut, isHovering, padBlur, padFocus, useOnce } from "./controls";
import { Glyph } from "./glyphs";
import { useCardFlip } from "./CardBack";
import { HomeTile } from "./HomeTile";
import { ConsoleChips, GameSquares, SmartChips } from "./FilterBar";
import { SizePill } from "./InstallSize";
import { collTone } from "./Ribbon";
import { openDice } from "./Dice";
import { openStats } from "./Stats";
import { openJukeboxWindow } from "./Jukebox";
import { freshCount } from "../jukebox";
import { BarsArt, CatArt, DieArt, NotesArt } from "./TileArt";
import { openShots, Shot, shotsFor } from "./Shots";
import { NoticeButton } from "./Notices";
import { Ach, HuntBody, HuntShell, openHunt } from "./Hunt";
import { useLegendOn } from "./theme";
import { restoreFocus, useFocusReturn } from "./focus";
import { siSteam, siWikipedia } from "simple-icons";
import { IconId, iconSvg, KIcon } from "./iconset";

// Icône du jeu « Arcade néon » avec des attributs en plus (couleur, alignement) : se comporte comme un <svg> enfant direct.
const Ico: FC<{ n: IconId; size?: number; attrs?: string }> = ({ n, size, attrs }) => (
  <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: iconSvg(n, size, attrs) }} />
);
// « ‹ Retour » → icône retour + « Retour » (même traduction, sans le chevron écrit).
export const backText = (s: string) => s.replace(/^‹\s*/, "");

/* eslint-disable @typescript-eslint/no-explicit-any */

export const ROUTE_COLLECTIONS = "/kumo/collections";
export const ROUTE_COLLECTION = "/kumo/collection";
let currentCollection = "favorite";
let collSmart: SmartFilter | null = null; // filtre choisi dans une collection : gardé d'une collection à l'autre et au retour d'une fiche
export const openCollection = (id: string) => { currentCollection = id; collSmart = null; S.navigate(ROUTE_COLLECTION); };
export const openGame = (appid: number) => S.navigate(`/library/app/${appid}`);


// La manette déplace le focus sans faire défiler nos pages : on amène l'élément focalisé à l'écran.
// Le conteneur qui défile est la grille (pages bibliothèque/collection) ou la page entière.
// Marges gardées libres : en haut la barre de Steam, en bas sa barre d'aide.
const scrollToFocus = (e: FocusEvent<HTMLElement>) => {
  const el = e.target as HTMLElement;
  const page = e.currentTarget as HTMLElement;
  const box = (el.closest(".kp-grid-scroll") as HTMLElement | null) ?? page;
  const row = el.closest(".kp-row,.kp-pchips,.kp-cchips") as HTMLElement | null;
  const inGrid = box !== page;
  const fix = (smooth: boolean) => {
    try {
      const behavior: ScrollBehavior = smooth ? "smooth" : "auto";
      // Rangées horizontales (jeux récents, collections, puces) : l'élément choisi reste entier,
      // avec 40 px d'air de chaque côté pour son cadre et son badge.
      if (row) {
        const r = el.getBoundingClientRect(), p = row.getBoundingClientRect();
        const M = 40;
        let dx = 0;
        if (r.right > p.right - M) dx = r.right - (p.right - M);
        else if (r.left < p.left + M) dx = r.left - (p.left + M);
        if (Math.abs(dx) > 2) row.scrollTo({ left: row.scrollLeft + dx, behavior });
      }
      const top = inGrid ? 26 : page.classList.contains("kp-under-header") ? 100 : 24;
      const bottom = inGrid ? 14 : 96;
      const r = el.getBoundingClientRect(), p = box.getBoundingClientRect();
      let dy = 0;
      if (r.bottom > p.bottom - bottom) dy = r.bottom - (p.bottom - bottom);
      else if (r.top < p.top + top) dy = r.top - (p.top + top);
      if (Math.abs(dy) > 2) box.scrollBy({ top: dy, behavior });
    } catch { /* élément disparu */ }
  };
  fix(true);
  // Steam fait son propre défilement juste après le focus : on corrige une fois qu'il a fini.
  setTimeout(() => fix(true), 140);
};

// L1 / R1 passent d'une section à l'autre, comme dans le panneau Kumo.
const SECTIONS: [Section, string][] = [["accueil", "/library/home"], ["bibliotheque", "/library"], ["collections", ROUTE_COLLECTIONS]];
export const TAB_ROUTES = SECTIONS.map(([, r]) => r);

type PadAction = { label?: string; run: () => void }; // sans label : rien dans la barre du bas
// Une couche recouvre la page : écran de lancement ou carte « Partie terminée ».
const isCovered = () => { const e = endedSession(); return !!L.currentLaunch() || (!!e && !!sessionGame(e)); };
function useCovered(): boolean {
  const [on, setOn] = useState(isCovered);
  useEffect(() => {
    const f = () => setOn(isCovered());
    f();
    const a = L.onLaunchChange(f), b = onSessionEnd(f);
    return () => { a(); b(); };
  }, []);
  return on;
}
// Molette (ou pavé tactile) au-dessus d'une rangée de l'Accueil : elle défile en largeur,
// puisque l'Accueil tient sur un écran et ne défile pas en hauteur.
export const wheelX = (e: any) => {
  const el = e.currentTarget as HTMLElement;
  const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : 0;
  if (!d || el.scrollWidth <= el.clientWidth) return;
  el.scrollLeft += d;
};

// LT / RT sur l'Accueil (TV et Portable) : tuile précédente ou suivante de la rangée où l'on est, arrêt aux deux bouts.
// En haut, les sections se suivent : dernier jeu, tuile à deux infos (qui montre d'abord toutes ses paires), Amis, Batterie.
const HOME_TOP = ".kp-hero,.kp-pvit,.kp-norecent,.kp-ht,.kp-widgets>.kp-widget-btn,.kp-pw-box,.kp-ptile";
export const stepHome = (d: -1 | 1, evt: any) => {
  const from = evt?.target as HTMLElement | null;
  const row = from?.closest<HTMLElement>(".kp-row"), top = from?.closest<HTMLElement>(".kp-hero-row,.kp-ptop");
  const stops = row ? [...row.querySelectorAll<HTMLElement>(".kp-game,.kp-pcover,.kp-coll")] : [...(top?.querySelectorAll<HTMLElement>(HOME_TOP) ?? [])];
  const to = stops[stops.findIndex((s) => s.contains(from)) + d];
  if (!to || !stops.some((s) => s.contains(from))) return;
  (to.querySelector<HTMLElement>("[data-kumo-autofocus],.kp-ht-half,.kp-pw") ?? to).focus();
};

export const Page: FC<{ underHeader?: boolean; fixed?: boolean; section?: Section; className?: string; top?: PadAction; left?: PadAction; triggers?: (dir: -1 | 1, evt: any) => void; children: ReactNode }> = ({ underHeader, fixed, section, className = "", top, left, triggers, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  // À l'arrivée, la manette se pose sur l'action principale (Jouer, première jaquette…) au lieu de nulle part.
  // Steam replace parfois son propre focus juste après l'arrivée : on réessaie quelques fois.
  useEffect(() => {
    const ids = [150, 450, 900, 1500].map((ms) =>
      setTimeout(() => {
        // À la souris (ou pendant un survol), pas de sélection forcée : elle volait le survol et faisait défiler la page.
        if ((window as any).FocusNavController?.NavigationSourceSupportsFocus?.Value === false || isHovering()) return;
        const root = ref.current;
        if (root?.ownerDocument.querySelector(".DialogContent")) return; // une fenêtre s'est ouverte (jukebox…) : la sélection est à elle
        const active = root?.ownerDocument.activeElement as HTMLElement | null;
        // Au retour (Magasin, page Steam…), Steam remet la manette sur l'onglet qui avait servi à partir :
        // on la ramène sur l'élément principal de la page.
        const onLeftTab = !!active?.closest(".kp-top,.kp-band-tabs,.kp-ptabs") && (active.classList.contains("kp-tab") || active.classList.contains("kp-btab") || active.classList.contains("kp-ptab")) && !active.classList.contains("kp-on");
        if (!root || (root.contains(active) && !onLeftTab)) return;
        root.querySelector<HTMLElement>("[data-kumo-autofocus]")?.focus();
      }, ms)
    );
    // Mesure d'écran (journal de Kumo), une fois la page posée.
    ids.push(setTimeout(() => logScreen(section ?? (className.split(" ")[0] || "page"), ref.current), 1500));
    return () => ids.forEach(clearTimeout);
  }, []);
  const onButtonDown = (evt: any) => {
    if (evt?.target?.closest?.(".kp-launch,.kp-session,input,textarea")) return;
    const b = evt?.detail?.button;
    if (triggers && (b === 7 || b === 8)) { // 7 = L2/LT, 8 = R2/RT : sous-rubriques
      evt?.preventDefault?.(); evt?.stopPropagation?.();
      triggers(b === 8 ? 1 : -1, evt);
      return;
    }
    if (!section || (b !== 5 && b !== 6)) return; // 5 = L1, 6 = R1
    const i = SECTIONS.findIndex(([s]) => s === section) + (b === 6 ? 1 : -1);
    S.navigateTab(SECTIONS[(i + SECTIONS.length) % SECTIONS.length][1], TAB_ROUTES);
  };
  // Touches Y (haut) et X (gauche) propres à la page, valables où que soit la manette ; sans effet sous l'écran de
  // lancement et la carte « Partie terminée » (Y y relançait un jeu).
  const covered = useCovered();
  const pad: Record<string, unknown> = {};
  if (top && !covered) { pad.onOptionsButton = top.run; pad.onOptionsActionDescription = top.label; }
  if (left && !covered) { pad.onSecondaryButton = left.run; pad.onSecondaryActionDescription = left.label; }
  return (
    <Focusable ref={ref} className={`kp-page ${underHeader ? "kp-under-header" : ""} ${fixed ? "kp-fixed" : ""} ${className}`} flow-children="column" noFocusRing
      onFocusCapture={scrollToFocus} onButtonDown={onButtonDown} {...pad}>
      {children}
      <LaunchOverlay />
      <SessionOverlay />
    </Focusable>
  );
};

// Écran de lancement : couvre la page dès l'appui sur « Jouer », jusqu'à ce que la fenêtre du jeu s'affiche.
// Pendant l'attente : tes captures du jeu en fond (sinon son image), le temps écoulé, les étapes passées,
// des infos du jeu qui tournent, et la musique de la fiche en sourdine.
const mmss = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const LTile: FC<{ c: string; icon: ReactNode; label: string; value: string }> = ({ c, icon, label, value }) => (
  <div className={`kp-launch-tile kp-lt-${c}`}><span className="kp-launch-tile-ic">{icon}</span><span className="kp-launch-tile-t"><span>{label}</span><b>{value}</b></span></div>
);
const LaunchOverlay: FC = () => {
  const [launch, setLaunch] = useState(L.currentLaunch());
  useEffect(() => L.onLaunchChange(() => setLaunch(L.currentLaunch())), []);
  // Revenu sur Kumo alors que le jeu tourne déjà (Steam n'a pas signalé sa fenêtre) : l'écran n'a plus lieu d'être.
  // Rien à la sortie de la page : c'est la fenêtre du jeu (ou sa fermeture) qui retire l'écran.
  useEffect(() => { const l = L.currentLaunch(); if (l && !l.waiting && L.isRunning(l.game)) L.hideLaunch(); }, []);
  const compact = useCompact();
  const boxRef = useRef<HTMLDivElement>(null);
  const g = launch?.game ?? null;
  const [shots, setShots] = useState<Shot[]>([]);
  const [hltb, setHltb] = useState<number>(0);
  const [, tick] = useState(0);
  const [logoBad, setLogoBad] = useState(false);
  const logo = g ? L.logoImage(g) : null;
  const logoTone = useLogoTone(logo && !logoBad ? logo : null);
  useEffect(() => { if (launch) setTimeout(() => boxRef.current?.focus(), 30); }, [!!launch]);
  useFocusReturn(!!launch, boxRef); // B ou fin du lancement : la sélection revient où elle était (bouton Jouer)
  useEffect(() => {
    if (!g) return;
    let on = true;
    setShots([]); setHltb(0); setLogoBad(false);
    shotsFor(g).then((x) => on && setShots(x.slice(0, 12))).catch(() => {});
    lifeGet(g.appid, g.name, 0, emuInfo(g.raw)?.id ?? "").then((r) => { const it = r?.items?.[r.pick ?? 0]; if (on && it?.main) setHltb(it.main); }).catch(() => {});
    // Une seconde : compteur ; fond et infos changent toutes les 6 s.
    const id = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => { on = false; window.clearInterval(id); };
  }, [g?.appid]);
  if (!launch || !g) return null;
  const elapsed = Date.now() - launch.started;
  const slot = Math.floor(elapsed / 6000);
  const hero = L.heroImage(g), cover = L.verticalImage(g);
  const bg = shots.length ? shots[slot % shots.length].url : hero;
  // Infos du jeu, par groupes de trois qui tournent.
  const d = L.details(g.appid);
  const ach = d?.achievements?.nTotal ? d.achievements : achSeen.get(g.appid) ?? d?.achievements;
  const disk = Number(d?.lDiskUsageBytes) || 0;
  const pdb = g.raw?.app_type !== 1073741824 ? cachedTier(g.appid) : null;
  const tiles: ReactNode[] = [
    <LTile key="t" c="sun" icon={<I.IcClock size={18} />} label={t("Temps de jeu")} value={minutesText(g.minutes)} />,
    <LTile key="l" c="sky" icon={<I.IcCalendar size={18} />} label={t("Dernière partie")} value={L.lastPlayedText(g)} />,
  ];
  if (ach && ach.nTotal > 0) tiles.push(<LTile key="a" c="mint" icon={<I.IcTrophy size={18} />} label={t("Succès")} value={`${ach.nAchieved} / ${ach.nTotal}`} />);
  if (hltb > 0) tiles.push(<LTile key="h" c="lav" icon={<I.IcHourglass size={18} />} label={t("Durée de vie")} value={t("histoire {h}", { h: hrs(hltb) })} />);
  if (pdb?.tier) tiles.push(<LTile key="p" c="pink" icon={<I.IcDeck size={18} />} label="ProtonDB" value={TIERS[pdb.tier]} />);
  if (disk > 0) tiles.push(<LTile key="d" c="mint" icon={<I.IcDisk size={18} />} label={t("Sur le disque")} value={L.sizeText(disk)} />);
  // Pages de 3 (ou 2 + 2 pour 4 infos), pour ne jamais laisser une tuile seule.
  const per = tiles.length === 4 ? 2 : 3;
  const pages = Math.max(1, Math.ceil(tiles.length / per));
  const page = slot % pages;
  const shown = tiles.slice(page * per, page * per + per);
  return (
    <div className={`kp-launch ${launch.failed ? "kp-launch-fail" : ""} ${compact ? "kp-launch-compact" : ""}`}>
      {bg && <div key={bg} className="kp-launch-bg" style={{ backgroundImage: `url("${bg}")` }} />}
      {shots.length > 1 && (
        <div className="kp-launch-shots"><I.IcCamera size={15} />{t("Tes captures · {i} / {n}", { i: (slot % shots.length) + 1, n: shots.length })}</div>
      )}
      <div className="kp-launch-main">
        <Focusable ref={boxRef} className="kp-launch-box" noFocusRing onActivate={() => {}} onCancel={() => { L.hideLaunch(); return true; }}
          {...({ onMoveUp: () => true, onMoveDown: () => true, onMoveLeft: () => true, onMoveRight: () => true } as any)}
          onCancelActionDescription={t("Masquer")}>
          {cover && <Img className="kp-launch-cover" src={cover} />}
          <div className="kp-launch-txt">
            <div className="kp-launch-kicker">{launch.failed ? t("Oups") : t("Lancement")}</div>
            {logo && !logoBad ? <img className={`kp-launch-logo${logoTone ? ` kp-logo-${logoTone}` : ""}`} src={logo} alt={g.name} onError={() => setLogoBad(true)} />
              : <div className="kp-launch-name">{g.name}</div>}
            <div className="kp-launch-step">{!launch.failed && <span className="kp-launch-spin" />}{launch.step}
              {!launch.failed && <span className="kp-launch-time">{t("depuis {t}", { t: mmss(elapsed) })}</span>}</div>
            <div className="kp-launch-bar"><i /></div>
            {launch.done.length > 0 && <div className="kp-launch-done">{launch.done.slice(-3).map((x) => <span key={x}>{x.replace(/…$/, "")} <Ico n="coche" size={13} attrs='style="vertical-align:-2px"' /></span>)}</div>}
          </div>
        </Focusable>
        {!launch.failed && shown.length > 0 && <div key={page} className="kp-launch-tiles" style={{ gridTemplateColumns: `repeat(${shown.length}, minmax(0, 1fr))` }}>{shown}</div>}
        {!launch.failed && pages > 1 && <div className="kp-launch-dots">{Array.from({ length: pages }, (_, i) => <i key={i} className={i === page ? "on" : ""} />)}</div>}
      </div>
      <div className="kp-launch-foot">
        {launch.music && <><span className="kp-launch-eq"><i /><i /><i /><i /></span>{t("{g} · musique en sourdine", { g: g.name })}</>}
        <span style={{ flexGrow: 1 }} />
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }} onClick={() => L.hideLaunch()}>{t("Masquer cet écran")}<Glyph b="cancel" /></span>
      </div>
    </div>
  );
};


export const Press: FC<{ className: string; onPress?: () => void; onFocus?: () => void; onHover?: (on: boolean) => void; onMenu?: (evt: any) => void; label?: string; okLabel?: string; role?: string; ariaChecked?: boolean; style?: any; autoFocus?: boolean; preferred?: boolean; y?: PadAction; pad?: Record<string, unknown>; children: ReactNode }> = ({
  className, onPress, onFocus, onHover, onMenu, label, okLabel, role, ariaChecked, style, autoFocus, preferred, y, pad, children,
}) => {
  const run = useOnce(onPress);
  const extra: any = { onGamepadFocus: onFocus, "data-kumo-autofocus": autoFocus ? "" : undefined };
  // Élément choisi par Steam quand la manette entre dans le groupe ou ouvre une modale (au lieu du plus proche à l'écran).
  if (preferred || autoFocus) extra.preferredFocus = true;
  if (okLabel) extra.onOKActionDescription = okLabel; // texte de la touche A dans la barre du bas de Steam
  if (role) extra.role = role;
  if (ariaChecked !== undefined) extra["aria-checked"] = ariaChecked;
  // Touche ≡ : menu des actions du jeu (illustrations, musique, propriétés…).
  if (onMenu) { extra.onMenuButton = onMenu; extra.onMenuActionDescription = t("Options du jeu"); }
  // Touche Y propre à l'élément (passe avant celle de la page) : la barre du bas suit la sélection
  // sans que la page entière ait à se redessiner.
  if (y) { extra.onOptionsButton = y.run; extra.onOptionsActionDescription = y.label; }
  if (pad) Object.assign(extra, pad); // autres gestes de la manette (croix…)
  return (
    <Focusable className={className} onActivate={run} onClick={run} onFocus={padFocus}
      onMouseEnter={onHover ? (e: any) => { hoverIn(e); if (isHovering()) onHover(true); } : hoverIn}
      onMouseLeave={onHover ? (e: any) => { hoverOut(e); if (!isHovering()) onHover(false); } : hoverOut}
      onBlur={padBlur} aria-label={label} style={style} noFocusRing {...extra}>
      {children}
    </Focusable>
  );
};

// ---------------------------------------------------------------------------------------------
// Bandeau violet de Kumo (logo, onglets en TV, horloge) ; aussi posé sur la page de résultats de recherche de Steam.
export const KumoBand: FC<{ className?: string; nav?: ReactNode }> = ({ className, nav }) => (
  <div className={`kp-band${nav ? " kp-band-nav" : ""}${className ? ` ${className}` : ""}`}>
    <div className="kp-band-logo" role="img" aria-label="Kumo"><I.KumoMark size={28} /><span>kumo</span></div>
    {nav}
    <Clock />
  </div>
);

type Section = "accueil" | "bibliotheque" | "collections";
// Petit écran : le bandeau du style Portable partout. Celui de la TV y collait l'horloge à la loupe de Steam.
export const TopBar: FC<{ on?: Section }> = ({ on }) => (useCompact() ? <PBand on={on} bumpers={!!on} /> : <TvBar on={on} />);
const TvBar: FC<{ on?: Section }> = ({ on }) => (
  <KumoBand
    nav={
      <Focusable className="kp-band-tabs" flow-children="row" noFocusRing>
        {on && <Glyph b="lb" cls="kp-gl kp-band-bump" />}
        <Press className={`kp-btab ${on === "accueil" ? "kp-on" : ""}`} onPress={() => S.navigateTab("/library/home", TAB_ROUTES)}>{t("Accueil")}</Press>
        <Press className={`kp-btab ${on === "bibliotheque" ? "kp-on" : ""}`} onPress={() => S.navigateTab("/library", TAB_ROUTES)}>{t("Bibliothèque")}</Press>
        <Press className={`kp-btab ${on === "collections" ? "kp-on" : ""}`} onPress={() => S.navigateTab(ROUTE_COLLECTIONS, TAB_ROUTES)}>{t("Collections")}</Press>
        {on && <Glyph b="rb" cls="kp-gl kp-band-bump" />}
        <Press className="kp-btab" onPress={() => S.navigate("/steamweb")}>{t("Magasin")}</Press>
      </Focusable>
    }
  />
);

// Horloge façon écran de calculatrice : chiffres à 7 segments dessinés en SVG.
const SEGS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc",
  "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg",
};
const SEG_RECTS: [string, number, number, number, number][] = [
  ["a", 2.6, 0.4, 6.8, 2.2], ["g", 2.6, 8.9, 6.8, 2.2], ["d", 2.6, 17.4, 6.8, 2.2],
  ["f", 0.4, 2.4, 2.2, 6.6], ["b", 9.4, 2.4, 2.2, 6.6], ["e", 0.4, 11, 2.2, 6.6], ["c", 9.4, 11, 2.2, 6.6],
];
export const SegDigit: FC<{ d: string }> = ({ d }) => (
  <svg className="kp-seg" viewBox="0 0 12 20" aria-hidden="true">
    {SEG_RECTS.map(([k, x, y, w, h]) => (
      <rect key={k} x={x} y={y} width={w} height={h} rx={1.1} className={SEGS[d]?.includes(k) ? "" : "kp-off"} />
    ))}
  </svg>
);
const Clock: FC = () => {
  // Redessinée seulement quand la minute (ou le jour) change.
  useSigTick(5000, () => { const d = new Date(); return `${d.getDate()} ${d.getHours()}:${d.getMinutes()}`; });
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0"), mm = String(now.getMinutes()).padStart(2, "0");
  const day = now.toLocaleDateString(locale, { weekday: "short" }).replace(".", "");
  const date = now.toLocaleDateString(locale, { day: "numeric", month: "short" }).replace(".", "");
  return (
    <div className="kp-clock" role="timer" aria-label={t("Il est {h} h {m}", { h: hh, m: mm })}>
      <div className="kp-clock-digits">
        <SegDigit d={hh[0]} /><SegDigit d={hh[1]} />
        <span className="kp-colon"><i /><i /></span>
        <SegDigit d={mm[0]} /><SegDigit d={mm[1]} />
      </div>
      <div className="kp-clock-date"><b>{day}</b><span>{date}</span></div>
    </div>
  );
};

// Logo de la boutique d'origine (Steam, Epic, GOG…) dans le coin inférieur droit de la jaquette.
// Coche « installé » (état corrigé par Unifideck quand il le connaît) et logo de boutique ;
// redessinés quand les sources arrivent.
const SHORTCUT_TYPE = 1073741824; // app_type d'un raccourci hors Steam
// Compatibilité Steam Deck (donnée de Steam) : pastille ronde en bas à gauche, en face de la boutique.
// Vérifié ✓ vert, Jouable i jaune, Non pris en charge ⊘ gris ; rien si inconnue ou jeu hors Steam.
const DECK_MARKS: Record<number, { cls: string; label: string; ic: IconId }> = {
  3: { cls: "kp-deck-ok", label: t("Vérifié"), ic: "compat-verifie-signe" },
  2: { cls: "kp-deck-play", label: t("Jouable"), ic: "compat-jouable-signe" },
  1: { cls: "kp-deck-no", label: t("Non pris en charge"), ic: "compat-non-signe" },
};
const DeckMark: FC<{ g: L.Game }> = ({ g }) => {
  if (g.raw?.app_type === SHORTCUT_TYPE) return null;
  const m = DECK_MARKS[(Number(g.raw?.steam_hw_compat_category_packed) || 0) & 3];
  if (!m) return null;
  return (
    <span className={`kp-deck ${m.cls}`} aria-label={`Steam Deck : ${m.label}`}>
      <KIcon n={m.ic} />
    </span>
  );
};

// Coin rose biseauté « Nouveau patch » en haut à droite de la jaquette (jeux Steam installés, note de moins de 7 jours).
const PatchMark: FC<{ appid: number }> = ({ appid }) => {
  usePatches();
  useEffect(() => loadPatch(appid), [appid]);
  if (!showBadge(appid)) return null;
  return (
    <span className="kp-patch" aria-label={t("Nouveau patch")}><I.IcSparkle size={13} /></span>
  );
};

// Infos posées sur la jaquette, le plus léger possible : un filet fin en bas (compatibilité Deck, note
// ProtonDB, et logo blanc de la boutique d'origine à droite), un coin rose pour un nouveau patch, et la
// jaquette grisée si le jeu n'est pas installé.
const CoverMarks: FC<{ g: L.Game }> = ({ g }) => {
  const [, bump] = useState(0);
  useEffect(() => onSourcesChange(() => bump((n) => n + 1)), []);
  const installed = installedOverride(g.appid) ?? g.installed;
  return (<>
    {!installed && <span className="kp-uninst" aria-label={t("Non installé")} />}
    {installed && g.raw?.app_type !== SHORTCUT_TYPE && <PatchMark appid={g.appid} />}
    <Marks g={g} />
  </>);
};
// Les trois badges d'un jeu. top : en pastille, en haut à gauche de la grande tuile du dernier jeu joué.
export const Marks: FC<{ g: L.Game; top?: boolean }> = ({ g, top }) => (
  <span className={`kp-strip${top ? " kp-strip-top" : ""}`}><DeckMark g={g} /><PdbTag g={g} /><StoreMark g={g} /></span>
);

// Boutique d'origine : logo blanc, d'une seule couleur pour toutes les boutiques, à droite du filet.
// Jeu émulé : le logo de sa console, en couleurs, dans un petit rond blanc.
const StoreMark: FC<{ g: L.Game }> = ({ g }) => {
  const [, bump] = useState(0);
  useEffect(() => onSourcesChange(() => bump((n) => n + 1)), []);
  const id = storeOf(g.raw);
  // Aucune boutique reconnue (raccourci ajouté à la main) : le pingouin de Linux, une fois les raccourcis lus.
  if (!id && shortcutsReady()) return <span className="kp-store kp-store-linux" aria-label={t("Non Steam")}><svg aria-hidden="true" viewBox="0 0 24 24"><path d={TUX} fillRule="evenodd" /></svg></span>;
  const st = id ? STORES[id] : null;
  if (!st) return null;
  if (st.inner) return <ConsoleMark id={id!} size={20} glyph={13} cls="kp-store kp-store-cons" />;
  return (
    <span className={`kp-store kp-store-${id}`} aria-label={st.label}>
      <svg aria-hidden="true" viewBox={st.viewBox ?? "0 0 24 24"}>{st.inner ? <g dangerouslySetInnerHTML={{ __html: st.inner }} /> : <path d={st.path} fillRule={st.evenodd ? "evenodd" : undefined} />}</svg>
    </span>
  );
};

// Légende des icônes des jaquettes, discrète, au centre de la barre du bas de Steam (accueil, bibliothèque et
// collections en mode TV). Désactivable depuis le menu Decky.
// La barre de Steam passe au-dessus des pages : la légende est donc placée dedans.
const CoverLegend: FC = () => (useLegendOn() ? <FooterLegend><LegendItems /></FooterLegend> : null);
// Pastille posée au centre de la barre du bas. Le jukebox y met ses touches (.kp-legend-juke), à la place des icônes.
export const FooterLegend: FC<{ cls?: string; children: any }> = ({ cls = "", children }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => {
    const doc = ref.current?.ownerDocument;
    const cls = (footerClasses as Record<string, string> | undefined)?.BasicFooter;
    if (!doc || !cls) return;
    const find = () => setHost(doc.querySelector(`.${cls}`));
    find();
    const id = setTimeout(find, 600); // la barre peut arriver après la page
    return () => clearTimeout(id);
  }, []);
  // Steam ajoute des touches dans la barre (fiche du jeu, options, fenêtres…). Si celles de droite
  // arrivent sur la légende, elle glisse vers la gauche, dans la place libre après « Menu » ; s'il n'y
  // a pas la place, elle s'efface plutôt que de passer dessous.
  useEffect(() => {
    if (!host) return;
    const win = host.ownerDocument.defaultView as any;
    const GAP = 24; // écart avec le texte de gauche
    const GLYPH = 72; // les touches de droite ont leur rond (A, Y…) devant le texte : environ 40 px d'écart avec lui
    const check = () => {
      const leg = box.current;
      if (!leg || !leg.offsetWidth) return;
      leg.style.translate = "";
      const r = leg.getBoundingClientRect();
      const mid = r.left + r.width / 2;
      let leftEnd = -Infinity;
      let rightStart = Infinity;
      for (const el of host.querySelectorAll("*")) {
        // La pastille de survol (maquette Y-A) prend la place de la légende : elle ne compte pas comme une touche.
        if (leg.contains(el) || el.contains(leg) || (el as HTMLElement).closest(".kp-hoverhint,.kp-legend") || !(el as HTMLElement).innerText?.trim() || el.children.length) continue;
        const o = el.getBoundingClientRect();
        if (o.width <= 0 || o.bottom <= r.top || o.top >= r.bottom) continue;
        if (o.left < mid) leftEnd = Math.max(leftEnd, o.right);
        else rightStart = Math.min(rightStart, o.left);
      }
      const shift = Math.min(0, rightStart - GLYPH - r.right);
      const fits = r.left + shift >= leftEnd + GAP;
      if (fits && shift < 0) leg.style.translate = `${Math.round(shift)}px 0`;
      leg.classList.toggle("kp-legend-hide", !fits);
    };
    // Nouveau contrôle après l'animation d'entrée des touches (au premier passage elles peuvent être encore à 0 de large).
    // Seulement si les touches affichées ont changé (leur texte, lu sans recalcul de la page) : Steam redessine
    // la barre à chaque déplacement de la manette, et mesurer toute la barre à chaque fois coûtait ~15 ms par pas.
    let late: any;
    let seen = "";
    const mo = new win.MutationObserver(() => {
      const sig = host.textContent ?? "";
      if (sig === seen) return;
      seen = sig;
      win.requestAnimationFrame(check); clearTimeout(late); late = setTimeout(check, 450);
    });
    mo.observe(host, { childList: true, subtree: true, characterData: true });
    const t0 = setTimeout(check, 300);
    return () => { mo.disconnect(); clearTimeout(t0); clearTimeout(late); };
  }, [host]);
  return <span ref={ref} hidden>{host && createPortal(<div ref={box} className={`kp-legend ${cls}`} aria-hidden="true">{children}</div>, host)}</span>;
};
const LegendItems: FC = () => (
  <>
    <span><i className="kp-lg-pdb kp-pdb-platinum"><b />{TIERS.platinum}</i>ProtonDB</span>
    <span><i className="kp-lg-deck"><Ico n="compat-verifie-signe" attrs='style="color:#fff"' /></i>{t("Vérifié Steam Deck")}</span>
    <span><i className="kp-lg-store"><svg viewBox="0 0 24 24"><path d={STORES.steam.path} /></svg></i>{t("Boutique d'origine")}</span>
    <span><i className="kp-lg-patch" />{t("Nouveau patch")}</span>
    <span><i className="kp-lg-tux"><svg viewBox="0 0 24 24"><path d={TUX} fillRule="evenodd" /></svg></i>{t("Non Steam")}</span>
  </>
);

// Mesure des titres, groupée : toutes les lectures d'abord, puis toutes les écritures, et seulement
// si la valeur change. Mesurer jaquette par jaquette (lecture, écriture, lecture…) forçait un recalcul
// de toute la page à chaque titre : 5 s de blocage en ouvrant la bibliothèque (120 jaquettes).
function measureCaps(caps: HTMLElement[]) {
  const reads = caps.map((cap) => {
    if (!cap.isConnected || !cap.clientWidth) return null;
    const loop = (cap.querySelector(".kp-t") as HTMLElement | null)?.offsetWidth ?? 0;
    return { cap, long: cap.scrollWidth - cap.clientWidth > 2, shift: `${loop + 40}px`, dur: `${((loop + 40) / 42).toFixed(1)}s` };
  });
  for (const r of reads) {
    if (!r) continue;
    if (r.cap.classList.contains("kp-long") !== r.long) r.cap.classList.toggle("kp-long", r.long);
    // Boucle : le titre part à gauche et sa copie revient par la droite (vitesse constante).
    if (r.cap.style.getPropertyValue("--kp-shift") !== r.shift) r.cap.style.setProperty("--kp-shift", r.shift);
    if (r.cap.style.getPropertyValue("--kp-dur") !== r.dur) r.cap.style.setProperty("--kp-dur", r.dur);
  }
}
// Un seul observateur par fenêtre et une seule passe : les titres à mesurer s'accumulent et sont traités
// ensemble dès que l'interface est libre (après l'animation d'ouverture de la page, au plus tard 0,4 s).
const capQueue = new Map<Window, Set<HTMLElement>>();
const capObs = new WeakMap<Window, any>();
function queueCap(cap: HTMLElement) {
  const win = cap.ownerDocument.defaultView as any;
  if (!win) return;
  let q = capQueue.get(win);
  if (!q) {
    q = new Set();
    capQueue.set(win, q);
    const run = () => { const list = [...(capQueue.get(win) ?? [])]; capQueue.delete(win); measureCaps(list); };
    if (win.requestIdleCallback) win.requestIdleCallback(run, { timeout: 400 }); else win.requestAnimationFrame(run);
  }
  q.add(cap);
}
function watchCap(cap: HTMLElement) {
  const win = cap.ownerDocument.defaultView as any;
  if (!win) return;
  let ro = capObs.get(win);
  if (!ro && win.ResizeObserver) {
    ro = new win.ResizeObserver((es: any[]) => es.forEach((e) => queueCap(e.target)));
    capObs.set(win, ro);
    cap.ownerDocument.fonts?.ready?.then(() => cap.ownerDocument.querySelectorAll<HTMLElement>(".kp-cap-win").forEach(queueCap)).catch(() => undefined);
  }
  // L'observateur signale de lui-même la taille de départ : pas besoin d'une seconde mesure.
  if (ro) ro.observe(cap); else queueCap(cap);
}
function unwatchCap(cap: HTMLElement) {
  const win = cap.ownerDocument.defaultView as any;
  capObs.get(win)?.unobserve(cap);
}

// Jaquette verticale ; si l'image manque, on garde le dégradé avec le nom du jeu.
// play : dans la bibliothèque et les collections, A lance un jeu installé (Y ouvre sa fiche), comme en Portable.
// flip : jaquette de l'Accueil, que X retourne comme une carte (CardBack).
// play : jaquette de la Bibliothèque ou de l'Accueil, où A affiche « Fiche du jeu » et Y lance le jeu installé.
const CoverInner: FC<{ g: L.Game; onFocus?: () => void; onHover?: (on: boolean) => void; autoFocus?: boolean; play?: boolean; flip?: boolean }> = ({ g, onFocus, onHover, autoFocus, play, flip }) => {
  const [broken, setBroken] = useState(false);
  const card = useCardFlip(g, !!flip, raAccount);
  const src = L.verticalImage(g);
  const capRef = useRef<HTMLSpanElement>(null);
  // Titre trop long : on mesure ce qui dépasse pour le faire défiler pendant la sélection.
  const measure = () => { if (capRef.current) measureCaps([capRef.current]); };
  // La mesure ne dépend pas du focus : Steam remet parfois le focus sur une jaquette sans
  // événement (retour sur la page, sélection automatique, Kumo rechargé), et le titre restait figé.
  // On mesure donc à l'affichage, quand la taille du cadre change et quand la police est chargée.
  useEffect(() => {
    const cap = capRef.current;
    if (!cap) return;
    watchCap(cap);
    return () => unwatchCap(cap);
  }, [g.name]);
  const focus = () => {
    measure();
    // La page peut encore s'afficher (retour d'un jeu, police pas chargée) : on remesure ensuite.
    const again = () => { if (capRef.current?.closest(".gpfocus")) measure(); };
    requestAnimationFrame(again);
    setTimeout(again, 400);
    onFocus?.();
  };
  return (
    // A ouvre toujours la fiche (le réflexe : voir les infos du jeu) ; dans la grille, Y lance le jeu.
    <Press className={`kp-game${card.cls}`} pad={card.pad} label={g.name} onPress={() => openGame(g.appid)} onFocus={focus} onHover={onHover} autoFocus={autoFocus}
      okLabel={play ? t("Fiche du jeu") : undefined} y={play && g.installed && !L.downloadOf(g.appid) ? { label: t("Jouer"), run: () => L.playGame(g) } : undefined}
      onMenu={(e) => S.openKumoGameMenu(g.appid, e?.currentTarget)}>
      <div className="kp-turn">
        <div className="kp-cover">
          {src && !broken ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} /> : g.name}
          <CoverMarks g={g} />
        </div>
        {card.back}
      </div>
      <span className="kp-cap"><span className="kp-cap-win" ref={capRef}><span className="kp-cap-in"><span className="kp-t">{g.name}</span><span className="kp-dup" aria-hidden="true">{g.name}</span></span></span></span>
    </Press>
  );
};
// Une jaquette ne se redessine que si son jeu change (pas à chaque déplacement de la manette dans la grille).
const Cover = memo(
  CoverInner,
  (a, b) => a.g.appid === b.g.appid && a.g.installed === b.g.installed && a.g.name === b.g.name && a.g.minutes === b.g.minutes && a.autoFocus === b.autoFocus && a.play === b.play && a.flip === b.flip,
);

const COLORS = [
  { bg: "#FFC531", light: false }, { bg: "#8E6BFF", light: true }, { bg: "#34C3EE", light: false },
  { bg: "#3FD07A", light: false }, { bg: "#E8407F", light: true }, { bg: "#FF9A4D", light: false },
];
const collIconId = (id: string): IconId => (id === "favorite" ? "favori" : id === "local-install" ? "telechargement" : "grille");
export const collIcon = (id: string) =>
  id === "favorite" ? (
    <KIcon n="favori" size={30} />
  ) : id === "local-install" ? <I.IcDownload size={30} /> : <I.IcGrid size={30} />;

// « [Unifideck] Installé » → étiquette « Unifideck » + nom « Installé ».
export const splitName = (name: string): { tag: string | null; label: string } => {
  const m = name.match(/^\[([^\]]+)\]\s*(.+)$/);
  return m ? { tag: m[1], label: m[2] } : { tag: null, label: name };
};

// Icône d'un jeu de la collection, tiré au hasard (icône Steam, icône du raccourci ou jaquette).
// Chaque collection retient son jeu tiré : les autres tuiles l'évitent, pour ne pas montrer deux fois la même icône
// (un jeu est souvent à la fois dans Favoris et Jeux installés). Seulement si la collection n'a pas d'autre choix.
const artPicked = new Map<string, number>();
const collArt = (id: string): string | null => randomIcon(id, (window as any).collectionStore?.GetCollection?.(id)?.allApps ?? []);
export const randomIcon = (id: string, apps: any[]): string | null => {
  const taken = new Set([...artPicked].filter(([k]) => k !== id).map(([, a]) => a));
  const free = apps.filter((a) => !taken.has(a?.appid));
  for (const pool of [free, apps]) {
    for (let k = 0; k < 12 && pool.length; k++) {
      const a = pool[Math.floor(Math.random() * pool.length)];
      const u = S.appIcon(a?.appid);
      if (u) { artPicked.set(id, a.appid); return u; }
    }
  }
  return null;
};

// art : vignette d'un jeu au hasard dans le coin (page Collections) ; l'étiquette (Unifideck…) passe alors sous le nom.
// pic : sur l'accueil, l'icône d'un jeu au hasard, penchée, remplace le pictogramme de la collection.
const CollTile: FC<{ c: L.Collection; i: number; n: number; autoFocus?: boolean; art?: boolean; pic?: boolean }> = ({ c, i, n, autoFocus, art, pic: withPic }) => {
  const col = COLORS[collTone(i, n)];
  const { tag, label } = splitName(c.name);
  const pic = useMemo(() => (art || withPic ? collArt(c.id) : null), [art, withPic, c.id]);
  const [broken, setBroken] = useState(false);
  return (
    <Press className={`kp-coll ${col.light ? "kp-light" : ""}`} style={{ backgroundColor: col.bg }} onPress={() => openCollection(c.id)} label={c.name} autoFocus={autoFocus}>
      <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        {withPic && pic && !broken ? <span className="kp-coll-pic" aria-hidden="true"><img src={pic} alt="" onError={() => setBroken(true)} /></span> : collIcon(c.id)}
        {tag && !art && <span className="kp-coll-tag">{tag}</span>}
      </span>
      {art && pic && !broken && <span className="kp-coll-art" aria-hidden="true"><img src={pic} alt="" onError={() => setBroken(true)} /></span>}
      <span>
        <span className="kp-coll-name" style={{ display: "-webkit-box" }}>{label}</span>
        <span className="kp-coll-count">{tn(c.count, "{n} jeu", "{n} jeux")}{tag && art && <span className="kp-coll-tag">{tag}</span>}</span>
      </span>
    </Press>
  );
};

// Bouton « Options » de la fiche : ouvre le menu des actions du jeu, sous le bouton.

// ---------------------------------------------------------------------------------------------
// Tuile « Reprendre » de l'accueil : image coupée en diagonale, badges et boutique en haut à gauche,
// logo du jeu (ou son nom) et boutons centrés à droite. Un logo trop clair (thème Clair) ou trop sombre (thème Sombre)
// reçoit un fin contour pour rester lisible.

// Musique du dernier jeu joué sur l'Accueil : elle démarre seule (réglage du volet Decky) sauf si on l'a coupée,
// et s'arrête au départ de l'Accueil. Un jeu sans musique prend celle d'un jeu du même nom (la version émulée
// d'un jeu Steam, par exemple) ; sinon, pas de bouton.
const sameName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
function musicSource(g: L.Game): number {
  if (trackOf(g.appid)) return g.appid;
  const name = sameName(g.name);
  return (name && trackIds().find((id) => { const o = L.gameById(id); return !!o && sameName(o.name) === name; })) || 0;
}
// Nombre de morceaux ajoutés depuis la dernière ouverture du jukebox.
function useFreshTracks(): number {
  const [, redraw] = useState(0);
  useEffect(() => {
    const off = onTracks(() => redraw(freshCount()));
    refreshMusic();
    return off;
  }, []);
  return freshCount(); // au rendu : au démarrage, la bibliothèque de Steam arrive après les musiques
}
export function useHomeMusic(g: L.Game) {
  const claim = useRef(newClaim());
  const [src, setSrc] = useState(0);
  const [on, setOn] = useState(false);
  const check = (id: number, live: () => boolean) => window.setTimeout(() => { if (live()) setOn(isPlaying(id)); }, 500);
  useEffect(() => {
    let live = true;
    setSrc(0); setOn(false);
    refreshMusic().then(() => {
      if (!live) return;
      const id = musicSource(g);
      setSrc(id);
      if (id && homeMusicOn() && !homeMusicMuted()) playFor(id, false, claim.current).then(() => check(id, () => live));
    });
    return () => { live = false; releaseMusic(claim.current); };
  }, [g.appid]);
  // Réglage changé depuis le volet Decky pendant que l'Accueil est affiché.
  useEffect(() => onHomeMusic((enabled) => {
    if (!src) return;
    if (!enabled) { stopMusic(); setOn(false); return; }
    // Sans forcer : un jeu peut tourner (volet ouvert en pleine partie), ou la musique être coupée pour tous les jeux.
    playFor(src, false, claim.current).then(() => check(src, () => true));
  }), [src]);
  // Lecture coupée par un jeu lancé ou reprise ailleurs : le bouton égaliseur reste synchronisé.
  useEffect(() => onMusicChange(() => setOn(!!src && isPlaying(src))), [src]);
  const toggle = () => {
    if (!src) return;
    if (isPlaying(src)) { setHomeMusicMuted(true); stopMusic(); setOn(false); return; }
    setHomeMusicMuted(false);
    playFor(src, true, claim.current).then(() => check(src, () => true));
  };
  const track = src ? trackOf(src) : null;
  return { track, on, toggle };
}
const IcMusicOff: FC<{ size?: number }> = ({ size = 20 }) => <KIcon n="musique-coupee" size={size} />;
// Bouton rond de la vitrine : vert avec un égaliseur quand la musique joue, note barrée quand elle est coupée.
export const MusicButton: FC<{ className: string; on: boolean; toggle: () => void }> = ({ className, on, toggle }) => {
  const lbl = on ? t("Couper la musique") : t("Remettre la musique");
  return (
    <Press className={`${className} kp-music-btn${on ? " kp-on-music" : ""}`} label={lbl} okLabel={lbl} onPress={toggle}>
      {on ? <span className="kp-music-eq" aria-hidden="true"><i /><i /><i /><i /></span> : <IcMusicOff />}
    </Press>
  );
};

// Image coupée en biais (vitrine de l'Accueil) : object-fit:cover centrait l'image dans tout son cadre, mais
// la diagonale en cache la droite, et le centre de l'image tombait en partie dessous. On recale l'image pour
// que son centre arrive au centre de la partie visible (cx : centre de la forme, en fraction de la largeur),
// au chargement et à chaque changement de taille.
export function useAimDiag(cx: number, src: string | null) {
  const ref = useRef<HTMLImageElement>(null);
  const aim = () => {
    const img = ref.current;
    if (!img) return;
    const W = img.clientWidth, H = img.clientHeight, nw = img.naturalWidth, nh = img.naturalHeight;
    if (!W || !H || !nw || !nh) return;
    const extra = Math.max(W, (H * nw) / nh) - W;
    img.style.objectPosition = extra < 1 ? "" : `${(Math.min(1, Math.max(0, 0.5 + ((0.5 - cx) * W) / extra)) * 100).toFixed(1)}% 50%`;
  };
  useEffect(() => {
    const img = ref.current;
    if (!img) return;
    aim();
    const win = img.ownerDocument.defaultView as any;
    const ro = win?.ResizeObserver ? new win.ResizeObserver(aim) : null;
    ro?.observe(img);
    return () => ro?.disconnect();
  }, [src]);
  return { ref, onLoad: aim };
}

const ResumeTile: FC<{ g: L.Game }> = ({ g }) => {
  const music = useHomeMusic(g);
  // Téléchargement en cours : avancement relu toutes les 3 s (le bouton affiche le pourcentage).
  useSigTick(3000, () => JSON.stringify(L.downloadOf(g.appid)));
  const heroDl = g.installed ? L.downloadOf(g.appid) : null;
  const [heroBroken, setHeroBroken] = useState(false);
  const [logoBroken, setLogoBroken] = useState(false);
  useEffect(() => { setHeroBroken(false); setLogoBroken(false); }, [g.appid]);
  const hero = L.heroImage(g);
  const aimed = useAimDiag(0.43, hero); // forme 100 % en haut, 70 % en bas
  const logo = L.logoImage(g);
  const tone = useLogoTone(logo && !logoBroken ? logo : null);
  const playText = heroDl ? L.downloadText(heroDl) : g.installed ? t("Jouer") : t("Installer"); // aussi le texte du pied de page
  return (
    <div className="kp-card kp-hero">
      <div className="kp-hero-pic">
        {!heroBroken && hero ? <img className="kp-hero-img" src={hero} alt="" ref={aimed.ref} onLoad={aimed.onLoad} onError={() => setHeroBroken(true)} />
          : <div className="kp-hero-img" aria-hidden="true" />}
      </div>
      <Marks g={g} top />
      <Focusable className="kp-hero-info" flow-children="column" noFocusRing>
        {logo && !logoBroken ? <img className={`kp-hero-logo${tone ? ` kp-logo-${tone}` : ""}`} src={logo} alt={g.name} onError={() => setLogoBroken(true)} />
          : <h1 className="kp-h1 kp-hero-title">{g.name}</h1>}
        {music.track && <span className={`kp-hero-now${music.on ? "" : " kp-off"}`} aria-hidden={!music.on}><Ci n="music" size={13} /><Marquee key={g.appid} text={music.track.title} /></span>}
        <Focusable className="kp-hero-act" flow-children="row" noFocusRing>
          {/* Jeu récent désinstallé depuis : « Installer » ouvre sa fiche (comme la fiche et le Dé). */}
          <Press className="kp-tab kp-green" onPress={() => (heroDl ? L.openDownloads() : g.installed ? L.playGame(g) : openGame(g.appid))} onMenu={(e) => S.openKumoGameMenu(g.appid, e?.currentTarget)} autoFocus label={playText}><Glyph b="confirm" />{playText}</Press>
          <Press className="kp-tab kp-hero-round" label={t("Fiche du jeu")} onPress={() => openGame(g.appid)}><I.IcSheet size={20} /></Press>
          <PressMenu appid={g.appid} />
          {music.track && <MusicButton className="kp-tab kp-hero-round" on={music.on} toggle={music.toggle} />}
        </Focusable>
      </Focusable>
    </div>
  );
};
// Bouton rond « Options du jeu » : ouvre le même menu que la touche ≡, ancré sur le bouton.
const PressMenu: FC<{ appid: number }> = ({ appid }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const open = () => S.openKumoGameMenu(appid, ref.current?.parentElement ?? undefined);
  return <Press className="kp-tab kp-hero-round" label={t("Options du jeu")} onPress={open} onMenu={open}><span ref={ref} style={{ display: "contents" }}><I.IcGear size={20} /></span></Press>;
};

// Rien de lancé récemment (Steam tout neuf) : un bouton vers la bibliothèque, pour que la manette ait un point de départ.
export const NoRecent: FC = () => (
  <div className="kp-card kp-empty kp-norecent">
    <span>{t("Aucun jeu lancé récemment")}</span>
    <Press className="kp-tab kp-green" onPress={() => S.navigateTab("/library", TAB_ROUTES)} autoFocus>{t("Bibliothèque")}</Press>
  </div>
);
export const HomePage: FC = () => (useCompact() ? <PortableHome /> : <DockHome />);
// Accueil : redessiné seulement si les jeux récents, les collections, les amis ou la batterie ont changé.
const homeSig = () => {
  const b = S.battery();
  return JSON.stringify([L.recentGames(14).map((g) => [g.appid, g.minutes, g.installed]), L.collections().map((c) => c.count),
    S.friends().map((f) => [f.accountid, !!f.game]), Math.round(b.level * 100), b.charging, b.plugged, b.present, Math.round(b.secondsLeft / 60)]);
};
// Haut de l'accueil TV calé sur les jaquettes du dessous : dernier jeu joué = 4 jaquettes, tuile à deux infos (HomeTile) = la 5e, Amis et
// Batterie = le reste. La largeur d'une jaquette dépend de la hauteur de l'écran : elle est mesurée (--kp-tile),
// par son style et pas par sa place à l'écran : l'animation d'entrée réduit la page à 95 % pendant un instant.
function useTileWidth(has: boolean) {
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = row.current;
    const cover = el?.parentElement?.querySelector<HTMLElement>(".kp-home-covers .kp-game");
    if (!el || !cover) return;
    const win = el.ownerDocument.defaultView as any;
    const fit = () => { const w = parseFloat(win?.getComputedStyle(cover).width ?? ""); if (w > 0) el.style.setProperty("--kp-tile", `${w.toFixed(2)}px`); };
    fit();
    const ro = win?.ResizeObserver ? new win.ResizeObserver(fit) : null;
    ro?.observe(cover);
    return () => ro?.disconnect();
  }, [has]);
  return row;
}
const DockHome: FC = () => {
  const fresh = useFreshTracks();
  useSigTick(5000, homeSig);
  const recent = L.recentGames(14);
  const last = recent[0];
  const rest = recent.slice(1);
  const colls = L.collections();
  const friends = S.friends();
  const inGame = friends.filter((f) => f.game).length;
  const bat = S.battery();
  const top = useTileWidth(!!last && rest.length > 0);

  return (
    <Page section="accueil" fixed className="kp-home" triggers={stepHome}>
      <TopBar on="accueil" />
      <Focusable ref={top} className="kp-hero-row" flow-children="row" noFocusRing>
        {last ? <ResumeTile g={last} /> : <NoRecent />}
        <HomeTile />
        <Focusable className="kp-widgets" flow-children="column" noFocusRing>
          <Press className="kp-card kp-widget kp-widget-btn" label={t("Amis")} okLabel={t("Contacts et chat")} onPress={() => S.openQuickAccess(QuickAccessTab.Friends)}>
            <div style={{ display: "flex" }}>
              {friends.slice(0, 3).map((f, i) =>
                f.avatar ? <Img key={f.accountid} src={f.avatar} alt="" style={{ width: 40, height: 40, borderRadius: "50%", border: "3px solid #fff", marginLeft: i ? -12 : 0 }} />
                  : <span key={f.accountid} style={{ width: 40, height: 40, borderRadius: "50%", border: "3px solid #fff", background: "#E6DEFF", marginLeft: i ? -12 : 0 }} />
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
              <span className="kp-f" style={{ fontWeight: 600, fontSize: 18 }}>{tn(friends.length, "{n} ami en ligne", "{n} amis en ligne")}</span>
              <span style={{ fontWeight: 700, fontSize: 13, color: "#1E7A45" }}>{inGame ? t("{n} en jeu en ce moment", { n: inGame }) : t("Personne en jeu")}</span>
            </div>
            <span className="kp-widget-go" aria-hidden="true"><I.IcChevron size={18} /></span>
          </Press>
          <PowerTile bat={bat} game={last} />
        </Focusable>
      </Focusable>

      {rest.length > 0 && <h2 className="kp-sec">{t("Récemment joués")}</h2>}
      {rest.length > 0 && (
        <Focusable className="kp-row kp-home-covers" flow-children="row" noFocusRing onWheel={wheelX}>
          {rest.map((g) => <Cover key={g.appid} g={g} play flip />)}
        </Focusable>
      )}

      <h2 className="kp-sec">{t("Mes collections")}</h2>
      <Focusable className="kp-row kp-home-colls" flow-children="row" noFocusRing onWheel={wheelX}>
        <Press className="kp-coll kp-dice-tile" onPress={openDice} label={t("Je joue à quoi ce soir ?")}>
          <span style={{ display: "flex", alignItems: "center" }}><span className="kp-coll-pic kp-dice-pic" /><DieArt /></span>
          <span>
            <span className="kp-coll-name" style={{ display: "-webkit-box" }}>{t("Au hasard")}</span>
            <span className="kp-coll-count">{t("Je joue à quoi ?")}</span>
          </span>
        </Press>
        <Press className="kp-coll kp-stats-tile" onPress={openStats} label={t("Mes stats")}>
          <span style={{ display: "flex", alignItems: "center" }}><span className="kp-coll-pic kp-stats-pic" /><BarsArt /></span>
          <span>
            <span className="kp-coll-name" style={{ display: "-webkit-box" }}>{t("Mes stats")}</span>
            <span className="kp-coll-count">{t("Temps & succès")}</span>
          </span>
        </Press>
        <Press className="kp-coll kp-juke-tile" onPress={openJukeboxWindow} label={fresh ? `${t("Jukebox")}, ${tn(fresh, "{n} nouveau titre", "{n} nouveaux titres")}` : t("Jukebox")}>
          <span style={{ display: "flex", alignItems: "center" }}><span className="kp-coll-pic kp-juke-pic"><CatArt /></span>
            {fresh > 0 && <span className="kp-juke-new" aria-hidden="true">{fresh > 99 ? "99+" : fresh}</span>}</span>
          <span>
            <span className="kp-coll-name" style={{ display: "-webkit-box" }}>{t("Jukebox")}</span>
            <span className="kp-coll-count">{t("Tes musiques")}</span>
          </span>
          <NotesArt />
        </Press>
        {colls.map((c, i) => <CollTile key={c.id} c={c} i={i} n={colls.length} pic />)}
      </Focusable>
      {rest.length > 0 && <CoverLegend />}
    </Page>
  );
};

// ---------------------------------------------------------------------------------------------
export const CollectionsPage: FC = () => (useCompact() ? <PortableCollections /> : <DockCollections />);
const DockCollections: FC = () => {
  const colls = L.collections();
  // Tout sur un écran : colonnes choisies pour que les rangées remplissent la hauteur restante.
  // Au-delà de 5 rangées (plus de 30 collections), la grille défile.
  const n = Math.max(colls.length, 1);
  const cols = Math.min(6, Math.max(3, Math.ceil(Math.sqrt(n * 1.8))));
  const rows = Math.ceil(n / cols); // hauteur plafonnée : avec une ou deux rangées, les tuiles devenaient géantes
  const fits = rows <= 5;
  return (
    <Page underHeader fixed={fits} section="collections" className={fits ? "kp-colls-fit" : ""}>
      <TopBar on="collections" />
      <h1 className="kp-pill kp-colls-title" style={{ alignSelf: "flex-start", background: "linear-gradient(90deg,#4F7BFF,#8A5CFF)", color: "#fff" }}>
        {t("Mes collections")}<span className="kp-pill-count">{colls.length}</span>
      </h1>
      {colls.length === 0 && <div className="kp-card kp-empty">{t("Aucune collection")}</div>}
      <Focusable className="kp-collgrid" flow-children="grid" noFocusRing
        style={fits ? { gridTemplateColumns: `repeat(${cols},minmax(0,1fr))`, gridTemplateRows: rows > 2 ? `repeat(${rows},minmax(0,1fr))` : `repeat(${rows},minmax(0,210px))` } : undefined}
        data-rows={rows}>
        {colls.map((c, i) => <CollTile key={c.id} c={c} i={i} n={colls.length} autoFocus={i === 0} art />)}
      </Focusable>
    </Page>
  );
};

// Grille de jeux commune à une collection et à la bibliothèque.
const SORTS: [L.Sort, string][] = [["recent", t("Récents")], ["alpha", "A → Z"], ["installed", t("Installés d'abord")]];
const GRID_FIRST = 48;
const GameGrid: FC<{ games: L.Game[]; top: (meta: ReactNode) => ReactNode; className?: string; section: Section; memKey: string; onSort: () => void; triggers?: (dir: -1 | 1, evt: any) => void }> = ({ games, top, className, section, memKey, onSort, triggers }) => {
  // Retour sur la page : le jeu quitté est retrouvé (voir gridMemory).
  const [recalled] = useState(() => gridRecall(memKey));
  // Clé lue dans une référence : les jaquettes gardent la fonction du premier dessin (changement de tri).
  const memKeyRef = useRef(memKey);
  memKeyRef.current = memKey;
  // Jeu sélectionné : gardé hors de l'état de la grille. Avant, chaque déplacement redessinait toute la page
  // (bandeau, onglets, des centaines de jaquettes) pour changer la seule barre du jeu sélectionné (~85 ms).
  const sel = useRef<number | null>(recalled); // numéro du jeu : la liste peut être relue entre-temps
  const showSel = useRef<((appid: number | null) => void) | null>(null);
  // Les grandes bibliothèques (1 500 jeux…) se chargent par paquets, à mesure qu'on descend :
  // à l'ouverture, juste un peu plus que l'écran (la page s'affiche plus vite), puis 60 de plus
  // dès que la sélection approche de la fin.
  const [limit, setLimit] = useState(() => gridFirst(games, recalled, GRID_FIRST, 24));
  const limitRef = useRef(limit);
  limitRef.current = limit;
  const keySeen = useRef(memKey);
  useEffect(() => {
    if (keySeen.current !== memKey) {
      keySeen.current = memKey;
      setLimit(GRID_FIRST);
      sel.current = null;
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
    }
  }, [memKey]); // nouvel onglet, console ou tri : on repart du début sans démonter les boutons du haut
  // Défilement sans déplacer la sélection (joystick droit, pavé tactile, molette) : la suite arrive
  // aussi quand on approche du bas, sinon la liste semblait s'arrêter aux premières lettres.
  const scrollRef = useRef<HTMLDivElement>(null);
  const total = useRef(games.length);
  total.current = games.length;
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const l = limitRef.current;
      if (l < total.current && el.scrollTop + el.clientHeight > el.scrollHeight - 900) setLimit(l + 60);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  const shown = useMemo(() => games.slice(0, limit), [games, limit]);
  const shownIdx = useMemo(() => new Map(shown.map((y, idx) => [y.appid, idx])), [shown]);
  // Les jaquettes gardent la fonction du premier dessin (memo) : leur place dans la liste se lit ici,
  // au moment du focus, sinon une jaquette déjà vue dans un autre onglet garderait son ancienne place.
  const shownIdxRef = useRef(shownIdx);
  shownIdxRef.current = shownIdx;
  const landed = useRef(false); // la manette est arrivée sur le jeu retrouvé
  const lastFocus = useRef<number | null>(null);
  const onCoverFocus = (appid: number) => {
    sel.current = appid;
    showSel.current?.(appid);
    lastFocus.current = appid;
    if (appid === recalled) landed.current = true;
    gridRemember(memKeyRef.current, appid);
    const i = shownIdxRef.current.get(appid) ?? -1;
    const l = limitRef.current;
    if (i > l - 24 && l < total.current) setLimit(l + 60);
  };
  // Souris : la barre suit le jeu survolé, puis revient au jeu de la manette quand le curseur s'en va.
  const onCoverHover = (appid: number, on: boolean) => showSel.current?.(on ? appid : sel.current);
  const start = recalled != null && shownIdx.has(recalled) ? recalled : shown[0]?.appid;
  useEffect(() => (recalled != null ? refocusRecalled(scrollRef.current, () => landed.current && lastFocus.current !== recalled) : undefined), []);
  const holdGrid = useGridStep(scrollRef, memKey, ".kp-lb-tile.kp-lb-on");
  return (
    <Page underHeader fixed section={section} left={{ label: t("Trier"), run: onSort }} triggers={triggers && ((dir, evt) => { holdGrid(evt); triggers(dir, evt); })} className={className}>
      <TopBar on={section} />
      {top(<SelMeta shown={shown} first={sel.current} api={showSel} />)}
      {shown.length === 0 && <div className="kp-card kp-empty">{t("Aucun jeu ici")}</div>}
      {/* Seule la grille défile. */}
      <Focusable ref={scrollRef} className="kp-grid-scroll" flow-children="column" noFocusRing>
        <Focusable className="kp-grid" flow-children="grid" noFocusRing>
          {shown.map((x) => (
            <Cover key={x.appid} g={x} play autoFocus={x.appid === start} onFocus={() => onCoverFocus(x.appid)} onHover={(on) => onCoverHover(x.appid, on)} />
          ))}
        </Focusable>
      </Focusable>
      {shown.length > 0 && <CoverLegend />}
    </Page>
  );
};

// Infos du jeu sélectionné, dans la rangée des filtres (le nom est sous la jaquette) : seules à se redessiner
// quand la manette passe d'une jaquette à l'autre.
const SelMeta: FC<{ shown: L.Game[]; first: number | null; api: { current: ((appid: number | null) => void) | null } }> = ({ shown, first, api }) => {
  const [id, setId] = useState<number | null>(first);
  useEffect(() => { api.current = setId; return () => { api.current = null; }; }, []);
  const g = shown.find((x) => x.appid === id) ?? shown[0] ?? null;
  return g ? <GameSquares g={g} /> : <span />;
};

// Tri choisi par collection et dans la bibliothèque : gardé au retour sur la page.
const collSort = new Map<string, L.Sort>();
export const CollectionPage: FC = () => {
  const [id, setId] = useState(currentCollection);
  const [sort, setSortState] = useState<L.Sort>(() => collSort.get(id) ?? "recent");
  const setSort = (s: L.Sort) => { collSort.set(id, s); setSortState(s); };
  const [smart, setSmartState] = useState<SmartFilter | null>(collSmart);
  const setSmart = (f: SmartFilter | null) => { collSmart = f; setSmartState(f); };
  const compact = useCompact();
  const sm = useSmartMeta();
  const srcVer = useSources();
  const { name, games: all } = useMemo(() => L.collectionGames(id, sort), [id, sort, srcVer]);
  const counts = useMemo(() => smartCounts(compact ? [] : all, sm), [compact, all, sm]);
  const active = smart && counts[smart] > 0 ? smart : null;
  const games = useMemo(() => applySmart(all, active, sm), [all, active, sm]);
  const colls = useMemo(() => (compact ? [] : L.collections()), [compact, id, srcVer]);
  const covers = useRef(new Map<string, string[]>()); // éventails déjà cherchés : le ruban glisse sans tout relire
  // LT / RT depuis une carte : la sélection suit la collection ouverte, même quand le ruban glisse.
  const follow = useRef<Document | null>(null);
  useEffect(() => {
    follow.current?.querySelector<HTMLElement>(".kp-lb-tile.kp-lb-on")?.focus();
    follow.current = null;
  }, [id]);
  if (compact) return <PortableCollection id={id} name={name} games={all} sort={sort} setSort={setSort} />;
  const go = (next: string) => { currentCollection = next; setId(next); setSortState(collSort.get(next) ?? "recent"); };
  const at = colls.findIndex((c) => c.id === id);
  const step = colls.length > 1 ? (dir: -1 | 1, evt?: any) => {
    const doc: Document | undefined = evt?.target?.ownerDocument;
    if (doc?.activeElement?.classList.contains("kp-lb-tile")) follow.current = doc;
    go(colls[at < 0 ? 0 : (at + dir + colls.length) % colls.length].id);
  } : undefined;
  const tiles = colls.map((c, i) => ({
    id: c.id, label: splitName(c.name).label, say: c.name, icon: collIconId(c.id), cls: `kp-lb-c${collTone(i, colls.length)}`, count: c.count,
    covers: () => { if (!covers.current.has(c.id)) covers.current.set(c.id, L.collectionCovers(c.id)); return covers.current.get(c.id)!; },
  }));
  const chips = SMART_DEFS.filter((d) => counts[d.k] > 0);
  const top = (meta: ReactNode) => (
    <>
      <style>{LB_CSS}</style>
      <Tiles tiles={tiles} on={id} onPick={go} step={step} />
      <ShelfBar meta={meta} sorts={SORTS} sort={sort} setSort={setSort}
        back={<Press className="kp-lb-bt" onPress={() => S.backTo(ROUTE_COLLECTIONS)} label={t("Retour aux collections")}><KIcon n="retour" size={19} />{backText(t("‹ Collections"))}</Press>}
        chips={chips.length > 0 ? <SmartChips total={all.length} defs={chips} counts={counts} on={active} onPick={setSmart} /> : undefined} />
    </>
  );
  return <GameGrid games={games} top={top} className={`kp-lib kp-lib-coll kp-lib-c${collTone(Math.max(at, 0), colls.length)}`} section="collections" memKey={`coll:${id}:${active ?? "all"}:${sort}`} onSort={() => openSort(SORTS, sort, setSort)} triggers={step} />;
};

// ---------------------------------------------------------------------------------------------
// Bibliothèque : remplace celle de Steam ; « Vue Steam » rend la page d'origine.
const SHELVES: [L.Shelf, string][] = [["all", t("Tous les jeux")], ["installed", t("Installés")], ["nonsteam", t("Hors Steam")], ["favorite", t("Favoris")], ["consoles", t("Consoles")]];
let lastShelf: L.Shelf = "all";
let lastSort: L.Sort = "alpha";
let lastTvConsole: StoreId | null = null;
let lastTvSmart: SmartFilter | null = null;
export const LibraryPage: FC<{ original: ReactNode }> = ({ original }) => {
  const [steamView, setSteamView] = useState(false);
  const [shelf, setShelfState] = useState<L.Shelf>(lastShelf);
  const setShelf = (s: L.Shelf) => { lastShelf = s; setShelfState(s); };
  const [sort, setSortState] = useState<L.Sort>(lastSort);
  const setSort = (s: L.Sort) => { lastSort = s; setSortState(s); };
  const [cons, setConsState] = useState<StoreId | null>(lastTvConsole);
  const setCons = (c: StoreId | null) => { lastTvConsole = c; setConsState(c); };
  const [smart, setSmartState] = useState<SmartFilter | null>(lastTvSmart);
  const setSmart = (f: SmartFilter | null) => { lastTvSmart = f; setSmartState(f); };
  const compact = useCompact();
  const sm = useSmartMeta();
  const srcVer = useSources(); // jeux Unifideck : « installé » connu une fois sa liste reçue
  const allGames = useMemo(() => (steamView ? [] : L.shelfGames(shelf, sort)), [steamView, shelf, sort, srcVer]);
  const info = useMemo(() => (steamView || compact ? null : L.shelfInfos()), [steamView, compact, srcVer]);
  // Sous-filtres par console (mode TV) : même logique que PortableLibrary, avec une option « Toutes ».
  const groups = useMemo(() => {
    if (steamView || compact || shelf !== "consoles") return [];
    const m = new Map<StoreId, number>();
    for (const g of allGames) { const e = emuInfo(g.raw); if (e) m.set(e.id, (m.get(e.id) ?? 0) + 1); }
    return [...m.entries()].sort((x, y) => STORES[x[0]].label.localeCompare(STORES[y[0]].label, "fr", { sensitivity: "base" }));
  }, [steamView, compact, shelf, allGames]);
  const pick = shelf === "consoles" && cons && groups.some(([id]) => id === cons) ? cons : null;
  const scounts = useMemo(() => (!steamView && !compact && shelf !== "consoles" ? smartCounts(allGames, sm) : null), [steamView, compact, shelf, allGames, sm]);
  const smartChips = useMemo(() => (scounts ? SMART_DEFS.filter((d) => scounts[d.k] > 0 || smart === d.k) : []), [scounts, smart]);
  const activeSmart = shelf !== "consoles" && smart && smartChips.some((d) => d.k === smart) ? smart : null;
  const games = useMemo(() => {
    if (steamView || compact) return allGames;
    return shelf === "consoles"
      ? (pick ? allGames.filter((g) => emuInfo(g.raw)?.id === pick) : allGames)
      : applySmart(allGames, activeSmart, sm);
  }, [steamView, compact, shelf, pick, allGames, activeSmart, sm]);
  if (steamView) return <SteamView original={original} onBack={() => setSteamView(false)} />;
  if (compact) return <PortableLibrary games={allGames} shelf={shelf} setShelf={setShelf} sort={sort} setSort={setSort} onSteam={() => setSteamView(true)} />;
  const stepShelf = (dir: -1 | 1, evt?: any) => {
    const i = (SHELVES.findIndex(([k]) => k === shelf) + dir + SHELVES.length) % SHELVES.length;
    setShelf(SHELVES[i][0]);
    const doc: Document | undefined = evt?.target?.ownerDocument;
    const tabs = Array.from(doc?.querySelectorAll<HTMLElement>(".kp-lb-tile") ?? []);
    if (doc && tabs.includes(doc.activeElement as HTMLElement)) tabs[i]?.focus();
  };
  const sub = shelf === "consoles" && groups.length > 1 ? (
    <ConsoleChips total={allGames.length} groups={groups} on={pick} onPick={setCons} />
  ) : smartChips.length > 0 ? (
    <SmartChips total={allGames.length} defs={smartChips} counts={scounts!} on={activeSmart} onPick={setSmart} />
  ) : undefined;
  const top = (meta: ReactNode) => (
    <>
      <style>{LB_CSS}</style>
      <ShelfTiles shelves={SHELVES} on={shelf} info={info!} onPick={setShelf} step={stepShelf} />
      <ShelfBar chips={sub} wide={shelf === "consoles"} meta={meta} sorts={SORTS} sort={sort} setSort={setSort} onSteam={() => setSteamView(true)} />
    </>
  );
  return <GameGrid games={games} top={top} className={`kp-lib kp-lib-${shelf}`} section="bibliotheque" memKey={`lib:${shelf}:${pick ?? activeSmart ?? "all"}:${sort}`} onSort={() => openSort(SORTS, sort, setSort)} triggers={stepShelf} />;
};

// La page d'origine de Steam, avec une pastille pour revenir à Kumo.
const SteamView: FC<{ original: ReactNode; onBack: () => void }> = ({ original, onBack }) => (
  <>
    {original}
    <Focusable className="kp-back-kumo" noFocusRing onActivate={onBack} onClick={onBack} onMouseEnter={hoverIn} onMouseLeave={hoverOut}>
      <I.KumoMark size={26} />{t("Revenir à Kumo")}
    </Focusable>
  </>
);

// ---------------------------------------------------------------------------------------------
// Fiche d'un jeu : remplace la page de Steam (route /library/app/:appid).
const GAME_ROUTE = /\/library\/app\/(\d+)/;
const currentAppId = (): number | null => {
  const p: string = S.mainWindow()?.m_history?.location?.pathname ?? S.mainWindow()?.m_locationPathname ?? "";
  const m = p.match(GAME_ROUTE);
  return m ? Number(m[1]) : null;
};


// ---------------------------------------------------------------------------------------------
// Note ProtonDB : avis de la communauté sur le jeu lancé avec Proton.
// Jeux hors Steam : seulement ceux des magasins PC (pas les jeux d'émulateurs), retrouvés par leur nom.
const PC_STORES = new Set(["steam", "epic", "gog", "amazon", "ubisoft", "ea", "battlenet", "itch", "rockstar", "humble", "legacy", "gamejolt", "xbox", "lutris"]);
const pdbAsk = (g: L.Game): [boolean, boolean] | null => {
  const st = storeOf(g.raw);
  if (!st || !PC_STORES.has(st)) return null;
  return [true, st === "steam"];
};
const useTier = (g: L.Game, wanted: boolean) => {
  const [v, setV] = useState(() => cachedTier(g.appid) ?? null);
  useSources(); // au démarrage, la boutique du jeu n'est connue qu'un peu après l'affichage
  const store = storeOf(g.raw);
  useEffect(() => {
    const ask = pdbAsk(g);
    if (!wanted || !ask) return;
    let live = true;
    loadTier(g.appid, g.name, ask[1]).then((x) => live && setV(x));
    return () => { live = false; };
  }, [g.appid, wanted, store]);
  return v && v === cachedTier(g.appid) ? v : null;
};
// Étiquette sur la jaquette : la note n'est demandée que quand la jaquette arrive à l'écran.
const PdbTag: FC<{ g: L.Game }> = ({ g }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(() => !!cachedTier(g.appid));
  useEffect(() => {
    const el = ref.current;
    if (seen || !el || !pdbAsk(g)) return;
    const win = el.ownerDocument.defaultView as any;
    let timer: number | undefined;
    const io = new win.IntersectionObserver((es: IntersectionObserverEntry[]) => {
      // Un court délai : en faisant défiler vite, les jaquettes qui ne font que passer ne demandent rien.
      if (es.some((e) => e.isIntersecting)) timer = window.setTimeout(() => setSeen(true), 250);
      else window.clearTimeout(timer);
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => { io.disconnect(); window.clearTimeout(timer); };
  }, [g.appid, seen, storeOf(g.raw)]);
  const v = useTier(g, seen);
  return <span ref={ref} className={v?.tier ? `kp-pdbtag kp-pdb-${v.tier}` : "kp-pdbtag kp-pdb-none"}>{v?.tier && <><i />{TIERS[v.tier]}</>}</span>;
};

// Durée de vie (IGDB, à la place de HowLongToBeat depuis la 0.4.18) : temps pour finir le jeu, moyennes des joueurs.
// main = en ligne droite (« Histoire »), plus = avec une partie des à-côtés (« + extras »), full = à 100 %.
interface LifeItem { id: number; name: string; year: number | null; main: number; plus: number; full: number }
interface LifeResp { items?: LifeItem[]; pick?: number; manual?: boolean; error?: string; loading?: boolean }
const lifeGet = callable<[appid: number, name: string, other: number, console: string], LifeResp>("life_get");
const lifeSearch = callable<[query: string, console: string], { items?: LifeItem[]; error?: string }>("life_search");
const lifePick = callable<[appid: number, name: string, item: LifeItem], LifeResp>("life_pick");
const lifeReset = callable<[appid: number], { ok?: boolean }>("life_reset");
const hrs = (h: number) => (h <= 0 ? "—" : h < 1 ? `${Math.round(h * 60)} min` : h >= 100 ? `${Math.round(h)} h` : `${dec(Math.round(h * 2) / 2)} h`);

// Couleur d'une note Metacritic : vert dès 75, jaune de 60 à 74, orange de 50 à 59, rouge en dessous
// (les seuils 75 et 50 sont ceux de Metacritic ; 60 sépare le jaune de l'orange).
const metaColor = (m: number) => (m >= 75 ? "#2FB565" : m >= 60 ? "#F2C230" : m >= 50 ? "#F08A24" : "#E5484D");
// Avis Steam (part d'avis positifs) : mêmes couleurs, aux paliers de Steam (Très positives ≥ 80, Plutôt positives 70–79,
// Moyennes 40–69, négatives en dessous). Sans pourcentage, d'après la note de Steam (1 à 9).
const reviewColor = (pct: number, score: number) => (pct > 0
  ? (pct >= 80 ? "#2FB565" : pct >= 70 ? "#F2C230" : pct >= 40 ? "#F08A24" : "#E5484D")
  : (score >= 7 ? "#2FB565" : score === 6 ? "#F2C230" : score === 5 ? "#F08A24" : "#E5484D"));

// À propos : description courte de la boutique Steam, avis des joueurs et note Metacritic.
// Les avis et Metacritic viennent des données que Steam a déjà ; seule la description est
// demandée à l'API publique de la boutique (gardée 7 jours). Rien pour un jeu hors Steam.
type SteamGenre = { id: number; name: string };
interface SteamAbout { text?: string; cats?: number[]; genres?: SteamGenre[]; error?: string }
const steamAboutCall = callable<[appid: number, lang: string], SteamAbout>("steam_about");
// La tuile À propos et la pastille des modes demandent la même chose en même temps : une seule demande pour les deux.
const aboutPending = new Map<string, Promise<SteamAbout>>();
function steamAbout(appid: number, lang: string): Promise<SteamAbout> {
  const k = `${appid}:${lang}`;
  let p = aboutPending.get(k);
  if (!p) { p = steamAboutCall(appid, lang).finally(() => aboutPending.delete(k)); aboutPending.set(k, p); }
  return p;
}
// Avis des joueurs d'un jeu de la boutique qui n'est pas dans la bibliothèque (jeu Epic, GOG… relié à sa fiche Steam).
const steamReviews = callable<[appid: number], { score?: number; pct?: number; error?: string }>("steam_reviews");
// Genres de la boutique Steam : au plus deux (« Action · RPG »), l'icône du premier.
// Les genres précis passent avant « Action », « Occasionnel » ou « Massivement multijoueur », trop vagues.
const GENRE_RANK = [9, 18, 3, 2, 28, 25, 29, 1, 4];
const steamGenre = (list?: SteamGenre[]): { genre: string; genreKey: string } => {
  const kept = (list ?? []).filter((x) => STEAM_GENRE[x.id]).sort((a, b) => GENRE_RANK.indexOf(a.id) - GENRE_RANK.indexOf(b.id));
  return { genre: kept.slice(0, 2).map((x) => x.name).join(" · "), genreKey: kept[0] ? STEAM_GENRE[kept[0].id] : "" };
};
// Modes de jeu d'après les catégories de la boutique Steam (maquette N5 A) : au plus trois, dans cet ordre.
const MODE_DEF: [string, number[]][] = [[t("Écran partagé"), [24, 37, 39]], [t("Coop"), [9, 38, 39, 48]], [t("Versus"), [49, 36, 37, 47]], [t("En ligne"), [36, 38, 27]]];
const modesLabel = (cats?: number[]): string => {
  if (!cats?.length) return "";
  const set = new Set(cats);
  const m = MODE_DEF.filter(([, ids]) => ids.some((i) => set.has(i))).map(([l]) => l).slice(0, 3);
  if (!m.length && set.has(44)) m.push("Remote Play");
  return m.join(" · ");
};
// Note des avis Steam (1 à 9), avec les mots de Steam.
const REVIEW_WORDS: Record<number, string> = {
  9: t("Extrêmement positives"), 8: t("Très positives"), 7: t("Positives"), 6: t("Plutôt positives"), 5: t("Moyennes"),
  4: t("Plutôt négatives"), 3: t("Négatives"), 2: t("Très négatives"), 1: t("Extrêmement négatives"),
};
// « À propos » d'un jeu hors Steam : sa fiche Steam retrouvée par son nom, ou le résumé Wikipédia.
// Jeu émulé : ScreenScraper → Wikipédia → Boutique Steam → IGDB, dans la langue choisie dans le menu Decky.
interface GameAbout { src?: "steam" | "wiki" | "ss" | "igdb" | ""; sid?: number; text?: string; meta?: number; url?: string; title?: string; lang?: string;
  year?: string; year_region?: string; genre?: string; genre_en?: string; players?: string; cats?: number[]; genres?: SteamGenre[]; manual?: boolean; error?: string; loading?: boolean }
const gameAbout = callable<[appid: number, name: string, lang: string, emulated: boolean, console: string, rom: string], GameAbout>("game_about");
const aboutSearch = callable<[query: string, lang: string, emulated: boolean, console: string], { items?: GameAbout[]; error?: string }>("about_search");
const aboutPick = callable<[appid: number, lang: string, item: GameAbout], GameAbout>("about_pick");
const aboutReset = callable<[appid: number, lang: string], { ok?: boolean }>("about_reset");
const ssBox = callable<[console: string, rom: string, name: string, lang: string], { front?: string; side?: string; region?: string; error?: string }>("ss_box");
function useGameAbout(g: L.Game | null): { sc: GameAbout | null; setSc: (v: GameAbout | null) => void; reload: () => void } {
  const [r, setR] = useState<GameAbout | null>(null);
  const [rev, setRev] = useState(0);
  const lang = useAboutLang();
  useSources();
  const ready = shortcutsReady();
  const emuId = g ? (emuInfo(g.raw)?.id ?? "") : "";
  const isEmu = g ? EMU_STORES.has(storeOf(g.raw) as any) : false;
  useEffect(() => {
    setR((x) => (x?.loading ? x : null)); // « Réessayer » : la tuile reste en place pendant la recherche
    if (!g || g.raw?.app_type !== SHORTCUT_TYPE || !ready) return;
    let on = true;
    gameAbout(g.appid, g.name, langChain(lang), isEmu, emuId, romFile(g.appid)).then((x) => on && setR(x)).catch(() => on && setR({ error: "net" }));
    return () => { on = false; };
  }, [g?.appid, lang, ready, isEmu, emuId, rev]);
  return { sc: r, setSc: setR, reload: () => { setR((x) => (x?.error ? { loading: true } : x)); setRev((n) => n + 1); } };
}
// Boutique d'un jeu hors Steam (Epic, GOG, Amazon…), pour la fiche ; null pour un jeu Steam ou émulé.
const pcStore = (g: L.Game): StoreId | null => {
  if (g.raw?.app_type !== SHORTCUT_TYPE) return null;
  const s = storeOf(g.raw);
  return s && s !== "steam" && !EMU_STORES.has(s as any) ? s : null;
};
export const aboutData = (g: L.Game) => {
  const o = g.raw ?? {};
  const score = Number(o.review_score_without_bombs || o.review_score_with_bombs) || 0;
  const pct = Number(o.review_percentage_without_bombs || o.review_percentage_with_bombs) || 0;
  return { steam: o.app_type !== SHORTCUT_TYPE, score, pct, meta: Number(o.metacritic_score) || 0 };
};

// RetroAchievements : progression d'un jeu d'émulation (compte de l'utilisateur), à la place de « À propos ».
interface RaInfo { unsupported?: boolean; nokey?: boolean; notfound?: boolean; error?: string; console?: string; consoleId?: number; gameId?: number; title?: string; choices?: number;
  total?: number; earned?: number; points?: number; pointsTotal?: number; badges?: { url: string; on: boolean; title: string }[];
  list?: { id: string; name: string; desc: string; done: boolean; when: number; pts: number; img: string; pct: number | null }[]; players?: number }
const raGame = callable<[appid: number, name: string, account: string, other: number], RaInfo>("ra_game");
// Console prise en charge par RetroAchievements ? Sinon la fiche n'affiche pas le bouton Succès (gardé par jeu).
const raSupportedCall = callable<[appid: number, account: string], boolean>("ra_supported");
const raOkSeen = new Map<number, boolean>();
function useRaSupported(appid: number, want: boolean): boolean {
  const [ok, setOk] = useState(() => raOkSeen.get(appid) ?? false);
  useEffect(() => {
    if (!want) return;
    const hit = raOkSeen.get(appid);
    if (hit !== undefined) { setOk(hit); return; }
    let on = true;
    raSupportedCall(appid, raAccount()).then((v) => { raOkSeen.set(appid, !!v); if (on) setOk(!!v); }).catch(() => { if (on) setOk(true); });
    return () => { on = false; };
  }, [appid, want]);
  return ok;
}
const raAccount = (): string => {
  try { return String(BigInt((window as any).App?.m_CurrentUser?.strSteamID ?? "0") - 76561197960265728n); } catch { return ""; }
};

// « il y a 2 jours » à partir d'une date Steam (secondes).
const daysAgo = (sec: number) => {
  const d = Math.floor((Date.now() / 1000 - sec) / 86400);
  return d <= 0 ? t("aujourd'hui") : d === 1 ? t("hier") : t("il y a {n} jours", { n: d });
};

// Infos d'un jeu que Steam remplit peu à peu (succès, place sur le disque, studio, Proton, images…) :
// relues régulièrement, mais la fiche ne se redessine que si l'une d'elles a changé. Toutes les 1,5 s
// pendant le chargement, puis toutes les 5 s ; rien pendant une partie.
const gameSig = (appid: number): string => {
  const g = L.gameById(appid);
  const d = L.details(appid);
  const a = d?.achievements;
  return [g?.name, g?.minutes, g?.lastPlayed, g?.installed, g && L.heroImage(g), g && L.logoImage(g), g && L.deckCompatText(g),
    a?.nAchieved, a?.nTotal, d?.lDiskUsageBytes, d?.strDeveloperName, d?.strCompatToolDisplayName].join("|");
};
function useGameData(appid: number | null) {
  const [, bump] = useState(0);
  const sig = useRef("");
  // Passage direct d'une fiche à une autre : Steam garde la même page, on la redessine pour le nouveau jeu.
  useEffect(() => {
    const h: any = S.mainWindow()?.m_history;
    const off = h?.listen?.(() => { if (GAME_ROUTE.test(h.location?.pathname ?? "")) bump((n) => n + 1); });
    return () => { try { off?.(); } catch { /* déjà détaché */ } };
  }, []);
  useEffect(() => {
    if (!appid) return;
    L.requestDetails(appid);
    sig.current = gameSig(appid);
    const check = () => {
      const s = gameSig(appid);
      if (s !== sig.current || currentAppId() !== appid) { sig.current = s; bump((n) => n + 1); }
    };
    let stop = every(1500, check);
    const slow = window.setTimeout(() => { stop(); stop = every(5000, check); }, 15000);
    return () => { window.clearTimeout(slow); stop(); };
  }, [appid]);
}

// Fichier d'un jeu émulé introuvable : le raccourci vise un fichier qui n'existe plus (rangé ailleurs,
// renommé…). Kumo le dit sur la fiche et, s'il retrouve le même fichier dans le dossier de la console,
// propose de corriger le raccourci. Les options de lancement sont demandées à Steam lui-même :
// sa copie en cache peut garder un ancien chemin.
interface FileState { ok?: boolean; path?: string; found?: string | null; error?: string }
const fileCheck = callable<[opts: string], FileState>("file_check");
const fileLink = callable<[old: string, nw: string], { ok: boolean }>("file_link");
const launchOptions = (appid: number): Promise<string> => new Promise((res) => {
  const t0 = setTimeout(() => res(""), 3000);
  try {
    const u = (window as any).SteamClient.Apps.RegisterForAppDetails(appid, (d: any) => {
      clearTimeout(t0); u?.unregister?.(); res(String(d?.strShortcutLaunchOptions ?? d?.strLaunchOptions ?? ""));
    });
  } catch { clearTimeout(t0); res(""); }
});
const ignoredFiles = new Set<number>();
const romShort = (p: string) => { const i = p.indexOf("/roms/"); return i >= 0 ? p.slice(i + 1) : p; };
interface Missing { path: string; found: string | null; msg: string; fix: () => void; ignore: () => void }
function useMissingFile(g: L.Game | null): Missing | null {
  const [st, setSt] = useState<FileState | null>(null);
  const [msg, setMsg] = useState("");
  const [, bump] = useState(0);
  const emu = g ? emuInfo(g.raw) : null;
  useEffect(() => {
    setSt(null); setMsg("");
    if (!g || !emu || ignoredFiles.has(g.appid)) return;
    let on = true;
    launchOptions(g.appid).then((o) => (o ? fileCheck(o) : null)).then((r) => on && r && setSt(r)).catch(() => {});
    return () => { on = false; };
  }, [g?.appid, !!emu]);
  if (!g || !st || st.ok !== false || !st.path || ignoredFiles.has(g.appid)) return null;
  const path = st.path;
  const found = st.found ?? null;
  const focusPlay = () => window.setTimeout(() => {
    const doc: Document = (S.mainWindow() as any)?.BrowserWindow?.document ?? document;
    doc.querySelector<HTMLElement>(".kp-cine-play")?.focus();
  }, 40);
  const fix = async () => {
    if (!found) return;
    const o = await launchOptions(g.appid);
    if (!o.includes(path)) { setMsg(t("Le raccourci a changé entre-temps : rouvre la fiche.")); return; }
    try { (window as any).SteamClient.Apps.SetShortcutLaunchOptions(g.appid, o.split(path).join(found)); } catch { setMsg(t("Steam a refusé la correction.")); return; }
    // Unifideck réécrit les raccourcis avec sa propre copie : un lien garde aussi l'ancien chemin valable.
    if ((window as any).DeckyPluginLoader?.plugins?.some?.((p: any) => p.name === "Unifideck")) await fileLink(path, found).catch(() => null);
    setSt({ ok: true, path: found });
    focusPlay();
  };
  const ignore = () => { ignoredFiles.add(g.appid); bump((n) => n + 1); focusPlay(); };
  return { path, found, msg, fix, ignore };
}
const MissingCard: FC<{ m: Missing }> = ({ m }) => (
  <Focusable className="kp-card kp-missing" flow-children="row" noFocusRing>
    <span className="kp-missing-ic" aria-hidden="true"><Ico n="alerte" size={26} attrs='style="color:#fff"' /></span>
    <div className="kp-missing-txt">
      <b className="kp-f">{t("Fichier du jeu introuvable")}</b>
      <span>{t("Le raccourci cherche :")}</span>
      <code className="kp-missing-path">{romShort(m.path)}</code>
      {m.found ? <><span>{t("Trouvé dans le dossier de la console :")}</span><code className="kp-missing-path kp-missing-ok">{romShort(m.found)}</code></>
        : <span>{t("Aucun fichier du même nom dans le dossier de la console.")}</span>}
      {m.msg && <span className="kp-missing-msg">{m.msg}</span>}
    </div>
    <Focusable className="kp-missing-act" flow-children="column" noFocusRing>
      {m.found && <Press className="kp-tab kp-green" onPress={m.fix} autoFocus><Glyph b="confirm" />{t("Corriger le raccourci")}</Press>}
      <Press className="kp-tab" onPress={m.ignore} autoFocus={!m.found}>{t("Ignorer")}</Press>
    </Focusable>
  </Focusable>
);
// Échec de lancement (maquette BH) : rose quand le jeu s'est fermé tout seul, jaune quand Steam le croit encore ouvert.
// La carte prend la place des tuiles (TV) ou d'« À propos » (Portable), et reste jusqu'au choix ou au départ de la fiche.
function useLaunchFail(g: L.Game | null): L.LaunchFail | null {
  const appid = g?.appid ?? 0;
  const [f, setF] = useState(() => L.failOf(appid));
  useEffect(() => { const up = () => setF(L.failOf(appid)); up(); return L.onLaunchChange(up); }, [appid]);
  // Départ de la fiche (et non simple nouveau dessin de la page) : la carte a fait son temps.
  useEffect(() => () => { window.setTimeout(() => { if (L.failOf(appid) && currentAppId() !== appid) L.dismissFail(); }, 500); }, [appid]);
  return f && f.game.appid === appid ? f : null;
}
const FailChip: FC<{ n: IconId; children: ReactNode }> = ({ n, children }) => <span className="kp-fail-chip"><KIcon n={n} size={18} />{children}</span>;
const FailCard: FC<{ g: L.Game; f: L.LaunchFail; d: any; compact?: boolean }> = ({ g, f, d, compact }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [ask, setAsk] = useState(false);
  const since = useRef(0);
  const emu = emuInfo(g.raw);
  const tier = useTier(g, true);
  const tool: string = emu?.emulator || d?.strCompatToolDisplayName || "";
  // La manette arrive sur la carte, sauf si une fenêtre (celle de Steam) est ouverte par-dessus.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const box = ref.current, a = box?.ownerDocument.activeElement;
      if (box && (!a || a === box.ownerDocument.body || a.closest(".kp-page"))) box.querySelector<HTMLElement>(".kp-tab")?.focus();
    }, 250);
    return () => window.clearTimeout(id);
  }, [f.kind]);
  const ignore = () => { const doc = ref.current?.ownerDocument; L.dismissFail(); restoreFocus(null, doc); };
  // Deux temps, comme « Quitter » : un double appui ne ferme pas la partie.
  const relaunch = () => {
    if (!ask) { since.current = Date.now(); setAsk(true); return; }
    if (Date.now() - since.current > 600) { setAsk(false); L.closeAndPlay(g); }
  };
  const open = f.kind === "open";
  return (
    <Focusable ref={ref} className={`kp-fail ${open ? "kp-fail-open" : ""}`} flow-children="row" noFocusRing>
      <span className="kp-fail-ic" aria-hidden="true"><KIcon n={open ? "duree" : "eclair"} size={compact ? 20 : 30} /></span>
      <div className="kp-fail-txt" role="status">
        <b className="kp-f">{!open ? t("Le jeu s’est fermé avant de s’afficher") : ask ? t("Fermer la partie ouverte ?") : t("Steam croit ce jeu encore ouvert")}</b>
        <span>{!open ? t("Tu peux réessayer, ou changer ses réglages de lancement.") : ask ? t("Ce qui n’est pas sauvegardé dans le jeu sera perdu.") : t("Il faut le fermer avant de pouvoir le relancer.")}</span>
        {!open && <span className="kp-fail-chips">
          <FailChip n="temps">{t("Arrêté après {n} s", { n: f.secs })}</FailChip>
          {emu && <FailChip n="manette">{emu.console}</FailChip>}
          {tool && <FailChip n="emulateur">{tool}</FailChip>}
          {!emu && tier?.tier && <FailChip n="coche">ProtonDB · {TIERS[tier.tier]}</FailChip>}
        </span>}
      </div>
      <Focusable className="kp-fail-act" flow-children="row" noFocusRing>
        {!open ? <Press className="kp-tab kp-green" onPress={() => L.playGame(g)} autoFocus><Glyph b="confirm" />{t("Réessayer")}</Press>
          : <Press className={`kp-tab ${f.busy ? "kp-off" : ask ? "kp-fail-no" : "kp-green"}`} onPress={f.busy ? () => undefined : relaunch} autoFocus>
            {!f.busy && <Glyph b="confirm" />}{f.busy ? t("Fermeture…") : ask ? t("Confirmer") : t("Fermer et relancer")}</Press>}
        {!open && <Press className="kp-tab" onPress={() => S.navigate(`/app/${g.appid}/properties`)}><KIcon n="proprietes" size={compact ? 15 : 19} />{t("Propriétés")}</Press>}
        <Press className="kp-tab" onPress={ignore}>{t("Ignorer")}</Press>
      </Focusable>
    </Focusable>
  );
};
// Jouer quand le fichier manque : la manette va sur l'encadré au lieu de lancer un jeu qui échouerait.
const toMissingCard = () => {
  const doc: Document = (S.mainWindow() as any)?.BrowserWindow?.document ?? document;
  doc.querySelector<HTMLElement>(".kp-missing .kp-tab")?.focus();
};

export const GamePage: FC<{ original: ReactNode }> = ({ original }) => {
  const compact = useCompact();
  const appid = currentAppId();
  const [steamView, setSteamView] = useState(false);
  useGameData(appid);
  useSources(); // console d'un jeu émulé, connue une fois les raccourcis lus
  // Musique du jeu : elle démarre à l'arrivée sur la fiche et s'arrête au départ.
  useEffect(() => {
    if (!appid) return;
    const claim = newClaim();
    playFor(appid, false, claim);
    return () => releaseMusic(claim);
  }, [appid]);
  const g = appid ? L.gameById(appid) : null;
  const { sc, setSc, reload: reloadAbout } = useGameAbout(g);
  const missing = useMissingFile(g);
  usePatches();
  const patchable = !!g && g.installed && g.raw?.app_type !== SHORTCUT_TYPE;
  useEffect(() => { if (appid && patchable) loadPatch(appid); }, [appid, patchable]);
  const patch = appid && patchable ? patchOf(appid) : null;
  useEffect(() => { if (appid && patch) markSeen(appid); }, [appid, patch?.gid]);
  if (!g || steamView) return <SteamView original={original} onBack={() => setSteamView(false)} />;
  const d = L.details(g.appid);
  const shown = patch && showCard(g.appid) ? patch : null;
  if (compact) return <PGame g={g} d={d} patch={shown} sc={sc} setSc={setSc} reloadAbout={reloadAbout} missing={missing} onSteam={() => setSteamView(true)} />;
  return <CineGame g={g} d={d} patch={shown} sc={sc} setSc={setSc} reloadAbout={reloadAbout} missing={missing} onSteam={() => setSteamView(true)} />;
};

// ---------------------------------------------------------------------------------------------
// Fiche « Cinéma » (maquette I1), en TV comme en Portable : l'image du jeu en grand sous le bandeau ;
// à gauche le logo, les pastilles d'infos (chacune avec sa mini-icône dans un rond blanc) et les actions ;
// en haut à droite la console, la boutique ou la compatibilité Steam Deck ; les captures en éventail
// dessous. Puis les tuiles : temps de jeu, dernière partie, durée de vie, à propos.
// Chaque info n'apparaît qu'une fois.
const CI = {
  play: "jouer", gear: "options", img: "illustrations", music: "musique", pad: "manette", sliders: "proprietes",
  win: "vue-steam", trophy: "trophee", clock: "temps", cal: "calendrier", hour: "duree", book: "histoire",
  cam: "captures", disk: "stockage", dl: "telechargement", person: "profil", layers: "emulateur", folder: "dossier", spark: "nouveau",
} as const satisfies Record<string, IconId>;
const Ci: FC<{ n: keyof typeof CI; size: number }> = ({ n, size }) => <KIcon n={CI[n]} size={size} />;

// Durée de vie (IGDB) : la recherche du jeu, et « Pas le bon jeu ? » quand il y a plusieurs résultats.
const gameKey = (s: string) => cleanTitle(s).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\+/g, "plus").replace(/\b(the|edition)\b|[^a-z0-9]+/g, "");
const sameGame = (a: string, b: string) => gameKey(a) === gameKey(b);
function useLife(g: L.Game) {
  const [r, setR] = useState<LifeResp | null>(null);
  const cur = useRef(g.appid); cur.current = g.appid;
  useSources();
  const isSc = g.raw?.app_type === SHORTCUT_TYPE;
  const ready = !isSc || shortcutsReady();
  const emuId = emuInfo(g.raw)?.id ?? "";
  // Une réponse arrivée après un changement de jeu est ignorée.
  const load = (other = 0) => { const id = g.appid; lifeGet(id, g.name, other, emuId).then((x) => cur.current === id && setR(x)).catch(() => cur.current === id && setR({ error: "net" })); };
  useEffect(() => { setR(null); if (ready) load(); }, [g.appid, ready, emuId]);
  const items = r?.items ?? [];
  const n = items.length;
  return { done: !!r && !r.loading, retrying: !!r?.loading, err: r?.error ?? "", it: items[r?.pick ?? 0] ?? null, items, manual: !!r?.manual, many: n > 1, pos: (r?.pick ?? 0) + 1, n, emuId, setR, reload: () => { setR((x) => (x?.error ? { loading: true } : x)); load(0); } };
}
// À propos : description de la boutique Steam, résumé ScreenScraper, Wikipédia ou IGDB.
interface AboutInfo { text: string | null; err?: boolean; src: string; meta: number; score: number; pct: number; open: (() => void) | null; act: string; ss?: boolean;
  kind: "steam" | "wiki" | "ss" | "igdb"; year?: string; region?: string; genre?: string; genreKey?: string; players?: string; modes?: string }
function useAbout(g: L.Game, sc: GameAbout | null): AboutInfo | null {
  const [text, setText] = useState<string | null>(null);
  const [err, setErr] = useState(false); // boutique injoignable, à distinguer d'un jeu sans description
  const [cats, setCats] = useState<number[] | undefined>(undefined);
  const [sgen, setSgen] = useState<SteamGenre[] | undefined>(undefined);
  const cur = useRef(g.appid); cur.current = g.appid;
  const a0 = aboutData(g);
  const lang = useAboutLang();
  // Jeu hors Steam relié à sa fiche Steam : ses avis des joueurs, que Steam ne donne qu'aux jeux possédés.
  const linked = !a0.steam && sc?.src === "steam" && sc.sid ? sc.sid : 0;
  const [rv, setRv] = useState<{ id: number; score: number; pct: number } | null>(null);
  useEffect(() => {
    if (!linked) return;
    let on = true;
    steamReviews(linked).then((r) => on && setRv({ id: linked, score: Number(r?.score) || 0, pct: Number(r?.pct) || 0 })).catch(() => { /* hors ligne : pas d'avis */ });
    return () => { on = false; };
  }, [linked]);
  const lrv = rv && rv.id === linked ? rv : { score: 0, pct: 0 };
  useEffect(() => {
    setText(null); setErr(false);
    if (!a0.steam) return;
    const id = g.appid;
    steamAbout(id, STEAM_L[lang] ?? "english").then((r) => { if (cur.current === id) { setErr(!!r?.error); setText(r?.text ?? ""); setCats(r?.cats); setSgen(r?.genres); } }).catch(() => { if (cur.current === id) { setErr(true); setText(""); } });
  }, [g.appid, lang]);
  const rel = Number(g.raw?.rt_original_release_date || g.raw?.rt_steam_release_date || 0);
  const year = rel > 0 ? String(new Date(rel * 1000).getFullYear()) : "";
  if (a0.steam) return { text, err, src: t("Boutique Steam"), meta: a0.meta, score: a0.score, pct: a0.pct, open: () => S.openStorePage(g.appid), act: t("Voir sur la boutique"), kind: "steam", year, modes: modesLabel(cats), ...steamGenre(sgen) };
  const ssMeta = { year: sc?.year, region: sc?.year_region, genre: sc?.genre, genreKey: genreKeyFromEn(sc?.genre_en), players: sc?.players };
  if (sc?.src === "steam" && sc.sid) {
    const sg = steamGenre(sc.genres);
    return { text: sc.text ?? "", src: t("Boutique Steam"), meta: sc.meta ?? 0, score: lrv.score, pct: lrv.pct, open: () => S.openStorePage(sc.sid!), act: t("Voir sur la boutique"), kind: "steam", modes: modesLabel(sc.cats),
      ...ssMeta, ...(sg.genre ? sg : {}) };
  }
  if (sc?.src === "ss" && sc.text) return { text: sc.text, src: `ScreenScraper · ${LANG_NAME[sc.lang ?? ""] ?? sc.lang ?? ""}`, meta: 0, score: 0, pct: 0, open: null, act: t("Lire en entier"), ss: true,
    kind: "ss", ...ssMeta };
  if (sc?.src === "wiki" && sc.text) {
    const wlang = sc.lang && sc.lang !== lang ? ` · ${LANG_NAME[sc.lang] ?? sc.lang.toUpperCase()}` : "";
    return { text: sc.text, src: `Wikipédia${wlang}`, meta: 0, score: 0, pct: 0, open: sc.url ? () => S.openExternal(sc.url!) : null, act: t("Lire sur Wikipédia"), kind: "wiki", ...ssMeta };
  }
  if (sc?.src === "igdb" && sc.text) return { text: sc.text, src: `IGDB · ${LANG_NAME[sc.lang ?? "en"] ?? "EN"}`, meta: 0, score: 0, pct: 0, open: sc.url ? () => S.openExternal(sc.url!) : null, act: t("Voir sur IGDB"),
    kind: "igdb", ...ssMeta };
  return null;
}

// Année de sortie, genre et joueurs du jeu qui joue, pour l'écran du jukebox : mêmes sources et même mémoire que « À propos ».
export function useGameFacts(g: L.Game): { ready: boolean; year: string; more: string } {
  const { sc } = useGameAbout(g);
  const ab = useAbout(g, sc);
  const ready = g.raw?.app_type === SHORTCUT_TYPE ? !!sc && !sc.loading : ab?.text != null;
  const pm = playersMax(ab?.players ?? sc?.players);
  return { ready, year: ab?.year || sc?.year || "", more: ready ? [ab?.genre || sc?.genre, pm ? tn(pm, "{n} joueur", "{n} joueurs") : ab?.modes].filter(Boolean).join(" · ") : "" };
}

// Fenêtre À propos ouverte avant l'arrivée du texte : elle reçoit la suite (elle restait sur « Pas de description »).
let aboutLive: { appid: number; ab: AboutInfo } | null = null;
const aboutLiveSubs = new Set<() => void>();
const aboutSig = (a: AboutInfo) => [a.text, a.err, a.src, a.score, a.pct, a.meta, a.genre, a.modes, a.year].join("|");
function shareAbout(appid: number, ab: AboutInfo) {
  const same = aboutLive?.appid === appid && aboutSig(aboutLive.ab) === aboutSig(ab);
  aboutLive = { appid, ab };
  if (!same) aboutLiveSubs.forEach((f) => f());
}
function useLiveAbout(appid: number, first: AboutInfo): AboutInfo {
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump((n) => n + 1); aboutLiveSubs.add(f); return () => { aboutLiveSubs.delete(f); }; }, []);
  return aboutLive?.appid === appid ? aboutLive.ab : first;
}
const aboutText = (a: AboutInfo) => (a.text === null ? t("Chargement…") : a.text || (a.err ? t("Pas de réponse : vérifie la connexion.") : t("Pas de description sur la boutique.")));

// En haut à droite : la console d'un jeu émulé, ou la boutique (Steam, Epic, GOG…). Pour un jeu Steam, la
// compatibilité Steam Deck s'ajoute en petit badge sur le logo et en ligne de texte sous le nom.
const DECK_DOT = ["#8C84A8", "#FF7AB6", "#FFC531", "#3FD07A"];
const CineMark: FC<{ g: L.Game; emu: ReturnType<typeof emuInfo>; store: StoreId | null; ring: number; year?: string; region?: string }> = ({ g, emu, store, ring, year, region }) => {
  let mark: ReactNode, name: string, sub: ReactNode = "", badge: ReactNode = null;
  if (emu) { mark = <ConsoleMark id={emu.id} size={ring} glyph={Math.round(ring * 0.62)} />; name = emu.console; sub = year ? <>{t("Sorti en {y}", { y: year })}<Flag r={region} size={ring > 36 ? 16 : 13} /></> : consoleOrigin(emu.id); }
  else if (store) { mark = <ConsoleMark id={store} size={ring} glyph={Math.round(ring * 0.58)} />; name = STORES[store].label; sub = t("Boutique PC"); }
  else if (g.raw?.app_type === SHORTCUT_TYPE) { mark = <span className="kp-pcmark kp-cine-deck" style={{ width: ring, height: ring }}><svg aria-hidden="true" viewBox="0 0 24 24" width={Math.round(ring * 0.64)} height={Math.round(ring * 0.64)} fill="currentColor"><path d={TUX} fillRule="evenodd" /></svg></span>; name = t("Hors Steam"); }
  else {
    const c = (g.raw?.steam_hw_compat_category_packed ?? 0) & 3;
    mark = <ConsoleMark id="steam" size={ring} glyph={Math.round(ring * 0.6)} />;
    name = "Steam";
    sub = <><i className="kp-cine-mark-dot" style={{ background: DECK_DOT[c] }} />Steam Deck · {L.deckCompatText(g)}</>;
    if (c > 0) badge = (
      <span className="kp-cine-badge" style={{ background: DECK_DOT[c] }} aria-hidden="true">
        <Ico n={c === 1 ? "compat-non-signe" : c === 2 ? "compat-jouable-signe" : "compat-verifie-signe"} attrs={`style="color:${c === 2 ? "#3A2600" : "#fff"}"`} />
      </span>
    );
  }
  return <span className="kp-cine-mark"><span className="kp-cine-mark-t"><b>{name}</b>{sub && <span>{sub}</span>}</span><span className="kp-cine-ring">{mark}{badge}</span></span>;
};

// Pastilles d'infos : studio, émulateur ou Proton, dossier des jeux ou note ProtonDB, place sur le disque.
// Nombre de joueurs (ScreenScraper « 1 », « 2-4 »…) : on garde le maximum, puisque presque tous les jeux se jouent seul.
const playersMax = (p?: string): number => Math.max(0, ...((p ?? "").match(/\d+/g) ?? []).map(Number));
const Pads: FC<{ n: number; size?: number }> = ({ n, size = 19 }) => (
  <span className="kp-pads" aria-hidden="true">
    {Array.from({ length: Math.min(4, n) }, (_, i) => (
      <Ico key={i} n="joueurs" size={size} attrs='style="color:#3FD07A"' />
    ))}
  </span>
);
const IcPeople: FC<{ size?: number }> = ({ size = 17 }) => <KIcon n="amis" size={size} />;
const IcTag: FC<{ size?: number }> = ({ size = 17 }) => <KIcon n="etiquette" size={size} />;
const CineChip: FC<{ ic: ReactNode; cls?: string; children: ReactNode }> = ({ ic, cls = "", children }) => (
  <span className={`kp-cine-chip ${cls}`}><span className="kp-cine-mi">{ic}</span>{children}</span>
);
// Modes de jeu d'un jeu Steam (ou d'un jeu PC retrouvé sur Steam), pour la pastille de la fiche.
function useModes(g: L.Game, sc: GameAbout | null): string {
  const lang = useAboutLang();
  const [cats, setCats] = useState<number[] | undefined>(undefined);
  const steam = g.raw?.app_type !== SHORTCUT_TYPE;
  useEffect(() => {
    setCats(undefined);
    if (!steam) return;
    let on = true;
    steamAbout(g.appid, STEAM_L[lang] ?? "english").then((r) => on && setCats(r?.cats)).catch(() => {});
    return () => { on = false; };
  }, [g.appid, lang]);
  return modesLabel(steam ? cats : sc?.src === "steam" ? sc.cats : undefined);
}
// Notes d'un jeu hors Steam ou émulé (maquette T-B) : joueurs d'IGDB (sur 100, dès 10 votes) et ScreenScraper (sur 20).
// Les jeux Steam gardent leurs avis Steam et Metacritic (tuile À propos).
interface Rating { ss?: number; igdb?: number; votes?: number }
const ratingGet = callable<[appid: number, name: string, console: string, rom: string], Rating>("rating_get");
function useRating(g: L.Game, emu: ReturnType<typeof emuInfo>): Rating | null {
  const [r, setR] = useState<Rating | null>(null);
  useSources();
  const ready = shortcutsReady();
  const emuId = emu?.id ?? "";
  useEffect(() => {
    setR(null);
    if (g.raw?.app_type !== SHORTCUT_TYPE || !ready) return;
    let on = true;
    ratingGet(g.appid, g.name, emuId, emuId ? romFile(g.appid) : "").then((x) => on && setR(x)).catch(() => {});
    return () => { on = false; };
  }, [g.appid, ready, emuId]);
  return r;
}
const IcStar: FC<{ size: number }> = ({ size }) => <KIcon n="note" size={size} />;
const CineChips: FC<{ g: L.Game; d: any; emu: ReturnType<typeof emuInfo>; patch?: import("../patches").Patch | null; players?: string; modes?: string }> = ({ g, d, emu, patch, players, modes }) => {
  const pm = playersMax(players);
  const rt = useRating(g, emu);
  const notes = [rt?.igdb ? pctText(rt.igdb / 100) : "", rt?.ss ? `${rt.ss}/20` : ""].filter(Boolean).join(" · ");
  const tier = useTier(g, true);
  const dev: string = d?.strDeveloperName ?? "";
  const tool: string = emu?.emulator || d?.strCompatToolDisplayName || "";
  const disk = Number(d?.lDiskUsageBytes) || 0;
  return (
    <div className="kp-cine-chips">
      {patch && <CineChip cls="kp-cine-chip-new" ic={<span className="kp-ci-pink"><Ci n="spark" size={14} /></span>}>{t("Mise à jour · {d}", { d: daysAgo(patch.date) })}</CineChip>}
      {dev && <CineChip ic={<span className="kp-ci-ink"><Ci n="person" size={15} /></span>}>{dev}</CineChip>}
      {tool && <CineChip ic={<span className="kp-ci-vio"><Ci n="layers" size={16} /></span>}>{tool}</CineChip>}
      {emu?.folder ? <CineChip ic={<span className="kp-ci-orange"><Ci n="folder" size={15} /></span>}>roms/{emu.folder}</CineChip>
        : tier?.tier && <CineChip ic={<i className={`kp-cine-pdb kp-pdb-${tier.tier}`} />}>ProtonDB · {TIERS[tier.tier]}</CineChip>}
      {pm > 0 && <CineChip cls="kp-cine-chip-pl" ic={<span className="kp-ci-green"><IcPeople size={16} /></span>}>
        {pm === 1 ? t("1 joueur") : t("jusqu'à {n}", { n: pm })}<Pads n={pm} /></CineChip>}
      {!pm && modes && <CineChip cls="kp-cine-chip-pl" ic={<span className="kp-ci-green"><IcPeople size={16} /></span>}>{modes}</CineChip>}
      {notes && <CineChip cls="kp-cine-chip-rt" ic={<span className="kp-ci-star"><IcStar size={16} /></span>}>
        <span title={[rt?.igdb ? t("IGDB : {n} % ({v} votes)", { n: rt.igdb, v: rt.votes ?? 0 }) : "", rt?.ss ? `ScreenScraper : ${rt.ss}/20` : ""].filter(Boolean).join(" · ")}>{notes}</span></CineChip>}
      {disk > 0 && <CineChip ic={<span className="kp-ci-mint"><Ci n="disk" size={15} /></span>}>{L.sizeText(disk)}</CineChip>}
    </div>
  );
};

// Favori (maquette T) : la collection « Favoris » de Steam, la même que l'étagère Favoris de Kumo.
const favStore = () => (window as any).collectionStore;
const isFav = (appid: number): boolean => { try { return !!favStore()?.BIsFavorite?.(appid); } catch { return false; } };
const CineFav: FC<{ g: L.Game; ic: number }> = ({ g, ic }) => {
  const [on, setOn] = useState(() => isFav(g.appid));
  useEffect(() => setOn(isFav(g.appid)), [g.appid]);
  const toggle = () => {
    const next = !on;
    try { favStore()?.SetAppsAsFavorite?.([g.appid], next); } catch { return; }
    setOn(next);
    // Steam enregistre la collection à son rythme : on relit l'état juste après pour rester d'accord avec lui.
    setTimeout(() => setOn(isFav(g.appid)), 800);
    toaster.toast({ title: g.name, body: next ? t("Ajouté aux favoris") : t("Retiré des favoris"), duration: 2500 });
  };
  return (
    <Press className={`kp-cine-rb kp-cine-fav${on ? " kp-on" : ""}`} label={t("Favori")} onPress={toggle}>
      <span className="kp-cine-rb-c" style={{ color: on ? "#FF5FA2" : "#8C83AE" }}>
        <KIcon n={on ? "favori-plein" : "favori"} size={ic} />
      </span>
      <span className="kp-cine-rb-l">{t("Favori")}</span>
    </Press>
  );
};

// Actions : Jouer, puis des boutons ronds avec leur nom dessous.
const CineRb: FC<{ c: string; label: string; onPress: () => void; soft?: boolean; autoFocus?: boolean; children: ReactNode }> = ({ c, label, onPress, soft, autoFocus, children }) => (
  <Press className={`kp-cine-rb${soft ? " kp-cine-rb-soft" : ""}`} label={label} onPress={onPress} autoFocus={autoFocus}>
    <span className="kp-cine-rb-c" style={{ color: c }}>{children}</span><span className="kp-cine-rb-l">{label}</span>
  </Press>
);
// Succès d'un jeu Steam : les détails gardés par Steam disent souvent 0 tant que sa propre page de succès
// n'a pas été ouverte ; Kumo demande alors la liste lui-même (une fois par jeu et par session).
const achSeen = new Map<number, { nTotal: number; nAchieved: number }>();
function useAchievements(g: L.Game, d: any): { nTotal: number; nAchieved: number } | null {
  const a = d?.achievements;
  const [, bump] = useState(0);
  const steam = g.raw?.app_type !== SHORTCUT_TYPE;
  useEffect(() => {
    if (!steam || (a && a.nTotal > 0) || achSeen.has(g.appid)) return;
    let on = true;
    Promise.resolve((window as any).SteamClient?.Apps?.GetMyAchievementsForApp?.(String(g.appid))).then((r: any) => {
      const j = typeof r === "string" ? JSON.parse(r) : r;
      if (j?.result !== 1) return; // lecture ratée : redemandée à la prochaine ouverture, pas « 0 succès »
      const list: any[] = j?.data?.rgAchievements ?? [];
      achSeen.set(g.appid, { nTotal: list.length, nAchieved: list.filter((x) => x.bAchieved).length });
      if (on) bump((n) => n + 1);
    }).catch(() => { /* succès indisponibles */ });
    return () => { on = false; };
  }, [g.appid, a?.nTotal]);
  if (a && a.nTotal > 0) return a;
  return achSeen.get(g.appid) ?? (a ?? null);
}

// Jeu en cours : « Quitter » en deux temps, comme dans le panneau (le 1er appui demande de confirmer pendant 4 s).
// Un double appui ne ferme pas la partie : la confirmation ne compte qu'après 0,6 s, et quitter le bouton l'annule.
const CineQuit: FC<{ g: L.Game; onMenu: () => void; ic: number }> = ({ g, onMenu, ic }) => {
  const [arm, setArm] = useState(false);
  const since = useRef(0);
  const press = () => {
    if (!arm) { since.current = Date.now(); setArm(true); return; }
    if (Date.now() - since.current < 600) return;
    setArm(false); S.quitGame(g.appid); L.watchGhost(g.appid);
  };
  useEffect(() => { if (!arm) return; const id = window.setTimeout(() => setArm(false), 4000); return () => window.clearTimeout(id); }, [arm]);
  return (
    <Press className={`kp-cine-play kp-quit${arm ? " kp-arm" : ""}`} onMenu={onMenu} label={arm ? t("Appuie encore pour fermer le jeu") : t("Quitter")}
      okLabel={arm ? t("Confirmer") : t("Quitter")} onPress={press} pad={{ onBlur: (e: any) => { padBlur(e); setArm(false); } }}>
      <span className="kp-cine-pc"><I.IcClose size={ic} /></span>{arm ? t("Confirmer") : t("Quitter")}
    </Press>
  );
};

const askCancel = (g: L.Game) => {
  if (g.raw?.app_type === SHORTCUT_TYPE) { L.cancelInstall(g); return; } // Unifideck pose sa propre question
  openModal("annulation d'une installation", () => (
    <ConfirmModal strTitle={t("Annuler l'installation ?")} strOKButtonText={t("Annuler l'installation")} strCancelButtonText={t("Continuer")}
      strDescription={t("{g} : ce qui est déjà téléchargé sera effacé.", { g: g.name })} bDestructiveWarning onOK={() => L.cancelInstall(g)} />
  ));
};
// Le bouton qui se remplit (maquettes BI1, BI2) : deux couches identiques, la claire découverte selon l'avancement.
const FillLayers: FC<{ d: L.Dl; ic: number }> = ({ d, ic }) => {
  const [big, small] = L.downloadLines(d);
  const inner = <><span className="kp-cine-pc"><Ci n={d.paused ? "play" : "dl"} size={Math.round(ic * 0.9)} /></span><span className="kp-fil-t"><b>{big}</b>{small && <small>{small}</small>}</span></>;
  return (
    <>
      <span className="kp-fil-l">{inner}</span>
      <span className="kp-fil-l kp-fil-f" aria-hidden="true" style={{ "--p": d.pct } as any}>{inner}</span>
    </>
  );
};

const CineDock: FC<{ g: L.Game; d: any; missing: Missing | null; onSteam: () => void; onRetro?: (() => void) | null; ic: number; tv?: boolean; failed?: boolean }> = ({ g, d, missing, onSteam, onRetro, ic, tv, failed }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const menu = () => {
    const now = L.downloadOf(g.appid);
    S.openKumoGameMenu(g.appid, ref.current?.querySelector<HTMLElement>(".kp-cine-rb") ?? undefined, now ? [
      { key: "dls", label: t("Page Téléchargements de Steam"), run: () => { L.openDownloads(); } },
      ...(now.update ? [] : [{ key: "stop", label: t("Annuler l'installation…"), run: () => askCancel(g) }]),
    ] : []);
  };
  const ach = useAchievements(g, d);
  const raOk = useRaSupported(g.appid, !!onRetro);
  useSigTick(1500, () => `${L.isRunning(g)}${L.isClosing(g)}`);
  // « Installé » est relu avec l'avancement : pas de « Installer » d'un instant entre 99 % et « Jouer ».
  const fresh = () => L.gameById(g.appid)?.installed ?? g.installed;
  useSigTick(700, () => `${fresh()}${JSON.stringify(L.downloadOf(g.appid))}`);
  const dl = L.downloadOf(g.appid), installed = fresh();
  const closing = L.isClosing(g);
  const running = !closing && L.isRunning(g);
  // « Pause » et « Annuler » à côté du bouton (BI2), à la place de « Manette » et « Propriétés » : la rangée tient en Portable.
  const ctl = !closing && !running && !!dl && dl.phase !== "end", stop = ctl && !dl!.update;
  const go = () => { if (dl && dl.phase !== "end") (dl.paused || dl.phase === "wait" ? S.resumeDownload : S.pauseDownload)(g.appid); };
  const install = () => {
    if (L.installGame(g.appid)) return;
    const anchor = ref.current?.ownerDocument.querySelector<HTMLElement>(".kp-cine-dock .kp-cine-play");
    const other = L.installByUnifideck(g, (title, list, pick) => S.chooseMenu(title, list, pick, anchor), (o) => {
      if (o === "page") onSteam();
      else if (o !== "ok") toaster.toast({ title: g.name, body: o === "place" ? t("Pas assez de place sur ce disque.") : t("Unifideck n'a pas pu lancer l'installation. Essaie depuis « Vue Steam ».") });
    });
    if (!other) onSteam();
  };
  // Le bouton principal change (lancement, fin du jeu) : la sélection de la manette, partie avec l'ancien, est rendue.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    restoreFocus(null, ref.current?.ownerDocument);
  }, [running, closing, ctl, stop]);
  const pc = <span className="kp-cine-pc"><Ci n={installed ? "play" : "dl"} size={Math.round(ic * 0.9)} /></span>;
  return (
    <Focusable className="kp-cine-dock" flow-children="row" noFocusRing>
      {closing ? <Press className="kp-cine-play kp-off" onMenu={menu} autoFocus>{pc}{t("Fermeture…")}</Press>
        : running ? <CineQuit g={g} onMenu={menu} ic={ic} />
        : dl ? <Press className={`kp-cine-play kp-fil${dl.paused ? " kp-pa" : dl.phase === "prep" ? " kp-prep" : ""}`} onMenu={menu} autoFocus label={L.downloadText(dl)}
            okLabel={dl.phase === "end" ? t("Patienter") : dl.paused ? t("Reprendre") : dl.phase === "wait" ? t("Télécharger maintenant") : t("Pause")}
            onPress={go}><FillLayers d={dl} ic={ic} /></Press>
        : !installed ? <Press className="kp-cine-play" onPress={install} onMenu={menu} autoFocus>{pc}{t("Installer")}<SizePill g={g} d={d} /></Press>
        : missing ? <Press className="kp-cine-play kp-off" onPress={() => toMissingCard()} onMenu={menu} label={t("Fichier du jeu introuvable")}>{pc}{t("Jouer")}</Press>
        : <Press className="kp-cine-play" onPress={() => L.playGame(g)} onMenu={menu} autoFocus={!failed}>{pc}{t("Jouer")}</Press>}
      {running && <CineRb c="#3FD07A" label={t("Reprendre")} onPress={() => L.playGame(g)} autoFocus><Ci n="play" size={ic} /></CineRb>}
      {ctl && <CineRb c="#FFC531" label={dl!.paused ? t("Reprendre") : dl!.phase === "wait" ? t("Démarrer") : t("Pause")} onPress={go}>{dl!.paused || dl!.phase === "wait" ? <Ci n="play" size={ic} /> : <I.IcPause size={ic} />}</CineRb>}
      {stop && <CineRb c="#FF8A9B" label={t("Annuler")} onPress={() => askCancel(g)}><I.IcClose size={ic} /></CineRb>}
      <CineFav g={g} ic={ic} />
      {ach && ach.nTotal > 0 ? <CineRb c="#FF9A4D" label={t("Succès")} onPress={() => openHunt(g)}><Ci n="trophy" size={ic} /></CineRb>
        : onRetro && raOk && <CineRb c="#FFC531" label={t("Succès")} onPress={onRetro}><Ci n="trophy" size={ic} /></CineRb>}
      <span ref={ref} style={{ display: "contents" }}><CineRb c="#FFC531" label={t("Options")} onPress={menu}><Ci n="gear" size={ic} /></CineRb></span>
      <CineRb c="#34C3EE" label={t("Illustrations")} onPress={() => S.navigate(`/kumo/illustrations/${g.appid}`)}><Ci n="img" size={ic} /></CineRb>
      <CineRb c="#3FD07A" label={t("Musique")} onPress={() => S.navigate(`/kumo/musique/${g.appid}`)}><Ci n="music" size={ic} /></CineRb>
      {tv && <NoticeButton g={g} ic={ic} />}
      {!ctl && <CineRb c="#FF7AB6" label={t("Manette")} onPress={() => S.navigate(`/app/${g.appid}/controllerconfigurator`)}><Ci n="pad" size={ic} /></CineRb>}
      {!stop && <CineRb c="#B9A6FF" label={t("Propriétés")} onPress={() => S.navigate(`/app/${g.appid}/properties`)}><Ci n="sliders" size={ic} /></CineRb>}
      <CineRb c="#C9B8FF" label={t("Vue Steam")} onPress={onSteam} soft><Ci n="win" size={ic} /></CineRb>
    </Focusable>
  );
};

// Captures en éventail : les trois plus récentes, la plus récente devant.
const CineShots: FC<{ g: L.Game; shots: Shot[]; mi: number }> = ({ g, shots, mi }) => (
  <Press className="kp-cine-shots" label={t("Captures")} onPress={() => openShots(g, shots, 0)}>
    <span className="kp-cine-fan" aria-hidden="true">
      {shots.slice(0, 3).map((s, i) => <Img key={s.handle} className={`f${i}`} src={s.thumb} alt="" />)}
    </span>
    <span className="kp-cine-chip kp-cine-shots-cap"><span className="kp-cine-mi kp-ci-ink"><Ci n="cam" size={mi} /></span>{t("Captures")} · {shots.length}</span>
  </Press>
);

// Tuiles du bas.
const playTime = (g: L.Game) => minutesText(g.minutes);
const CineTile: FC<{ cls: string; onPress?: (() => void) | null; act?: string; children: ReactNode }> = ({ cls, onPress, act, children }) =>
  onPress ? (
    <Press className={`kp-cine-tile ${cls}`} onPress={onPress} label={act} okLabel={act}>
      {children}
      <span className="kp-cine-go" aria-hidden="true"><I.IcChevron size={14} /></span>
      {act && <span className="kp-cine-hint" aria-hidden="true">{act}</span>}
    </Press>
  ) : <div className={`kp-cine-tile ${cls}`}>{children}</div>;
// Fenêtre « Pas le bon jeu ? » pour À propos : propose des candidats ScreenScraper, Wikipédia, Steam et IGDB
// avec recherche libre pour corriger l'association d'un jeu hors Steam ou émulé.
const SRC_BADGE: Record<string, string> = { ss: "ScreenScraper", wiki: "Wikipédia", steam: "Steam", igdb: "IGDB" };
const AboutPickModal: FC<{ g: L.Game; sc: GameAbout | null; onPicked: (v: GameAbout) => void; onReset: () => void; onClose: () => void; closeModal?: () => void }> = ({ g, sc, onPicked, onReset, onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  const lang = useAboutLang();
  const emu = emuInfo(g.raw);
  const isEmu = EMU_STORES.has(storeOf(g.raw) as any);
  const [q, setQ] = useState(() => (emu ? cleanTitle(g.name) : g.name));
  const [items, setItems] = useState<GameAbout[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const run = async (term: string) => {
    const s = term.trim();
    if (!s) return;
    setBusy(true); setErr("");
    try {
      const r = await aboutSearch(s, langChain(lang), isEmu, emu?.id ?? "");
      setItems(r?.items ?? []);
      if (r?.error) setErr(t("Recherche impossible : vérifie la connexion."));
    } catch { setItems([]); setErr(t("Recherche impossible : vérifie la connexion.")); }
    finally { setBusy(false); }
  };
  useEffect(() => { run(q); }, []);
  const pick = async (it: GameAbout) => {
    setBusy(true);
    try {
      const saved = await aboutPick(g.appid, langChain(lang), it);
      if (saved && !saved.error) { onPicked(saved); close(); }
    } finally { setBusy(false); }
  };
  const reset = async () => {
    setBusy(true);
    try { await aboutReset(g.appid, langChain(lang)); onReset(); close(); }
    finally { setBusy(false); }
  };
  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal">
      <Focusable className="kp-pickm" flow-children="column" noFocusRing>
        <div className="kp-aboutm-head">
          <span className="kp-aboutm-ic"><Ci n="book" size={20} /></span>
          <div className="kp-aboutm-titles">
            <span className="kp-aboutm-title">{t("Pas le bon jeu ?")}</span>
            <span className="kp-aboutm-src">{t("À propos")} · {emu ? cleanTitle(g.name) : g.name}</span>
          </div>
          <span className="kp-aboutm-hints"><span className="kp-h-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span></span>
        </div>
        <Focusable className="kp-pickm-bar" flow-children="row" noFocusRing>
          <div className="kp-art-field"><TextField value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Nom du jeu…")} /></div>
          <Press className="kp-tab kp-on" onPress={() => run(q)}>{busy ? t("Recherche…") : t("Chercher")}</Press>
          {sc?.manual && <Press className="kp-tab kp-soft" onPress={reset}>{t("Réinitialiser")}</Press>}
        </Focusable>
        <Focusable className="kp-pickm-list" flow-children="column" noFocusRing>
          {err && <p className="kp-pickm-empty">{err}</p>}
          {!err && (items === null || busy) && <p className="kp-pickm-empty">{t("Recherche en cours…")}</p>}
          {!err && !busy && items && items.length === 0 && <p className="kp-pickm-empty">{t("Aucun résultat trouvé. Essaie un titre plus court.")}</p>}
          {!busy && items?.map((it, idx) => (
            <Press key={`${it.src}-${it.title}-${idx}`} className="kp-pickm-row" autoFocus={idx === 0} onPress={() => pick(it)}>
              <span className="kp-pickm-top">
                <span className={`kp-pickm-badge kp-pickm-b-${it.src}`}>{SRC_BADGE[it.src ?? ""] ?? it.src}{it.lang ? ` · ${it.lang.toUpperCase()}` : ""}</span>
                <b>{it.title || q}</b>
                {it.year && <span className="kp-pickm-yr">{it.year}</span>}
              </span>
              <span className="kp-pickm-txt">{it.text}</span>
            </Press>
          ))}
        </Focusable>
      </Focusable>
    </ModalRoot>
  );
};
function openAboutPickModal(g: L.Game, sc: GameAbout | null, onPicked: (v: GameAbout) => void, onReset: () => void) {
  openModal("fenêtre choix À propos", (close) => <AboutPickModal g={g} sc={sc} onPicked={onPicked} onReset={onReset} onClose={close} />);
}

// Fenêtre « Pas le bon jeu ? » pour Durée de vie (IGDB) : montre tous les candidats + recherche manuelle IGDB.
const LifePickModal: FC<{ g: L.Game; initial: LifeItem[]; manual: boolean; emuId: string; onPicked: (r: LifeResp) => void; onReset: () => void; onClose: () => void; closeModal?: () => void }> = ({ g, initial, manual, emuId, onPicked, onReset, onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  const [q, setQ] = useState(() => (emuId ? cleanTitle(g.name) : g.name));
  const [items, setItems] = useState<LifeItem[]>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const run = async (term: string) => {
    const s = term.trim();
    if (!s) return;
    setBusy(true); setErr("");
    try {
      const r = await lifeSearch(s, emuId);
      setItems(r?.items ?? []);
      if (r?.error) setErr(t("Recherche impossible : vérifie la connexion."));
    } catch { setItems([]); setErr(t("Recherche impossible : vérifie la connexion.")); }
    finally { setBusy(false); }
  };
  const pick = async (it: LifeItem) => {
    setBusy(true);
    try {
      const saved = await lifePick(g.appid, g.name, it);
      if (saved && !saved.error) { onPicked(saved); close(); }
    } finally { setBusy(false); }
  };
  const reset = async () => {
    setBusy(true);
    try { await lifeReset(g.appid); onReset(); close(); }
    finally { setBusy(false); }
  };
  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal">
      <Focusable className="kp-pickm" flow-children="column" noFocusRing>
        <div className="kp-aboutm-head">
          <span className="kp-aboutm-ic"><span style={{ fontSize: 11, letterSpacing: "-.03em" }}>IGDB</span></span>
          <div className="kp-aboutm-titles">
            <span className="kp-aboutm-title">{t("Pas le bon jeu ?")}</span>
            <span className="kp-aboutm-src">{t("Durée de vie")} · {emuId ? cleanTitle(g.name) : g.name}</span>
          </div>
          <span className="kp-aboutm-hints"><span className="kp-h-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span></span>
        </div>
        <Focusable className="kp-pickm-bar" flow-children="row" noFocusRing>
          <div className="kp-art-field"><TextField value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Nom du jeu sur IGDB…")} /></div>
          <Press className="kp-tab kp-on" onPress={() => run(q)}>{busy ? t("Recherche…") : t("Chercher")}</Press>
          {manual && <Press className="kp-tab kp-soft" onPress={reset}>{t("Réinitialiser")}</Press>}
        </Focusable>
        <Focusable className="kp-pickm-list" flow-children="column" noFocusRing>
          {err && <p className="kp-pickm-empty">{err}</p>}
          {!err && busy && <p className="kp-pickm-empty">{t("Recherche en cours…")}</p>}
          {!err && !busy && items.length === 0 && <p className="kp-pickm-empty">{t("Aucun jeu avec durée trouvé sur IGDB.")}</p>}
          {!busy && items.map((it, idx) => (
            <Press key={it.id} className="kp-pickm-row" autoFocus={idx === 0} onPress={() => pick(it)}>
              <span className="kp-pickm-top">
                <b>{it.name}</b>
                {it.year && <span className="kp-pickm-yr">{it.year}</span>}
              </span>
              <span className="kp-pickm-hrs">
                {it.main > 0 && <span>{t("Histoire")} <b>{hrs(it.main)}</b></span>}
                {it.plus > 0 && <span>{t("+ extras")} <b>{hrs(it.plus)}</b></span>}
                {it.full > 0 && <span>{t("100 %")} <b>{hrs(it.full)}</b></span>}
              </span>
            </Press>
          ))}
        </Focusable>
      </Focusable>
    </ModalRoot>
  );
};
function openLifePickModal(g: L.Game, initial: LifeItem[], manual: boolean, emuId: string, onPicked: (r: LifeResp) => void, onReset: () => void) {
  openModal("fenêtre choix de la durée", (close) => <LifePickModal g={g} initial={initial} manual={manual} emuId={emuId} onPicked={onPicked} onReset={onReset} onClose={close} />);
}

// Modale « À propos » : lit le résumé complet sans quitter Kumo, avec lien vers la boutique / Wikipédia.
// Portable : le texte long se lit jusqu'au bout avec LT / RT (et Haut / Bas quand il a la sélection), comme en TV.
const AboutModal: FC<{ g: L.Game; ab: AboutInfo; onWrong?: () => void; onClose: () => void; closeModal?: () => void }> = ({ g, ab: ab0, onWrong, onClose, closeModal }) => {
  const ab = useLiveAbout(g.appid, ab0);
  const close = () => { onClose(); closeModal?.(); };
  const bodyRef = useRef<HTMLDivElement>(null);
  const actRef = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  const hasAct = !!(ab.open || onWrong);
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const win = el.ownerDocument.defaultView ?? window;
    const f = win.setTimeout(() => {
      const o = el.scrollHeight > el.clientHeight + 4;
      setOver(o);
      // Texte long (ou pas de bouton) : la sélection va sur le texte, qui défile ; sinon elle reste sur le bouton.
      if (o || !hasAct) win.setTimeout(() => el.focus(), 30);
    }, 60);
    return () => win.clearTimeout(f);
  }, [ab.text]);
  const scrollText = (dy: number) => {
    const el = bodyRef.current;
    if (!el) return false;
    const max = el.scrollHeight - el.clientHeight;
    if ((dy < 0 && el.scrollTop <= 1) || (dy > 0 && el.scrollTop >= max - 1)) return false;
    el.scrollBy({ top: dy, behavior: "smooth" });
    return true;
  };
  const onDir = (evt: any) => {
    const b = evt?.detail?.button;
    if (b !== 9 && b !== 10) return;
    if (scrollText(b === 9 ? -90 : 90)) { evt.preventDefault?.(); evt.stopPropagation?.(); return; }
    const btn = actRef.current?.querySelector<HTMLElement>(".kp-tab");
    if (b === 10 && btn) { evt.preventDefault?.(); evt.stopPropagation?.(); btn.focus(); }
  };
  const onTrig = (evt: any) => {
    const b = evt?.detail?.button;
    if (b === 7 || b === 8) scrollText(b === 7 ? -200 : 200);
  };
  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal">
      <Focusable className="kp-aboutm" flow-children="column" noFocusRing onButtonDown={onTrig}>
        <div className="kp-aboutm-head">
          <span className="kp-aboutm-ic"><SrcGlyph ab={ab} s={36} /></span>
          <div className="kp-aboutm-titles">
            <span className="kp-aboutm-title">{emuInfo(g.raw) ? cleanTitle(g.name) : g.name}</span>
            <span className="kp-aboutm-src">{t("À propos")} · {ab.src}</span>
          </div>
          <span className="kp-aboutm-hints">
            {over && <><span>{t("Défiler")}<Glyph b="lt" /><Glyph b="rt" /></span><i className="kp-aboutc-sep" aria-hidden="true" /></>}
            <span className="kp-h-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span>
          </span>
        </div>
        {(ab.score > 0 || ab.meta > 0) && (
          <div className="kp-aboutm-tags">
            {ab.score > 0 && (
              <span className="kp-aboutm-tag">
                <i style={{ background: reviewColor(ab.pct, ab.score) }} />
                {ab.pct > 0 ? `${pctText(ab.pct / 100)} ${t("positives")}` : REVIEW_WORDS[ab.score]}
                {ab.pct > 0 && REVIEW_WORDS[ab.score] ? ` · ${REVIEW_WORDS[ab.score]}` : ""}
              </span>
            )}
            {ab.meta > 0 && (
              <span className="kp-aboutm-tag">
                <i style={{ background: metaColor(ab.meta) }} />
                Metacritic {ab.meta}
              </span>
            )}
          </div>
        )}
        <Focusable ref={bodyRef} className="kp-aboutm-body" {...({ focusable: over || !hasAct } as any)} noFocusRing onGamepadDirection={onDir}>
          <p>{aboutText(ab)}</p>
        </Focusable>
        {hasAct && (
          <Focusable ref={actRef} className="kp-aboutm-act" flow-children="row" noFocusRing>
            {onWrong && <Press className="kp-tab kp-soft" autoFocus={!ab.open} onPress={() => { close(); onWrong(); }}>{t("Pas le bon jeu ?")}</Press>}
            {ab.open && <Press className="kp-tab kp-on" autoFocus onPress={() => { close(); ab.open?.(); }}>{ab.act}</Press>}
          </Focusable>
        )}
      </Focusable>
    </ModalRoot>
  );
};
// TV : la fenêtre « Carte » (maquette N1) ; Portable : la fenêtre simple.
function openAboutModal(g: L.Game, ab: AboutInfo, compact?: boolean, onWrong?: () => void) {
  openModal("fenêtre À propos", (close) => compact ? <AboutModal g={g} ab={ab} onWrong={onWrong} onClose={close} /> : <AboutCard g={g} ab={ab} onWrong={onWrong} onClose={close} />);
}

// Fenêtre À propos en TV (maquette N1) : la jaquette penchée comme une carte, la console en autocollant sur
// son coin, sur un éclat du fond du jeu ; à droite l'icône ronde du jeu, le titre, la source, le texte et les infos.
const AboutCard: FC<{ g: L.Game; ab: AboutInfo; onWrong?: () => void; onClose: () => void; closeModal?: () => void }> = ({ g, ab: ab0, onWrong, onClose, closeModal }) => {
  const ab = useLiveAbout(g.appid, ab0);
  const close = () => { onClose(); closeModal?.(); };
  const cover = L.verticalImage(g);
  const hero = L.heroImage(g);
  const [icon, iconKo] = useGameIcon(g);
  const [bad, setBad] = useState<Record<string, boolean>>({});
  const emu = emuInfo(g.raw);
  const store = emu ? emu.id : storeOf(g.raw);
  const consoleName = emu ? emu.console : store ? STORES[store].label : "";
  const title = emu ? cleanTitle(g.name) : g.name;
  const pm = playersMax(ab.players);
  const first = [consoleName, ab.year].filter(Boolean).join(" · ");
  // Notes (maquette AA) : avis Steam, Metacritic, IGDB (sur 100) et ScreenScraper (sur 20), quelle que soit la
  // provenance du texte. Sous la boîte 3D, centrées ; sans boîte, dans le pied comme avant.
  const rt = useRating(g, emu);
  const pill = (key: string, c: string, v: ReactNode, label: ReactNode) => (
    <span key={key} className="kp-aboutc-score">
      <span className={`kp-aboutc-mc${c === "#F2C230" ? " kp-mc-dark" : ""}`} style={{ background: c }}>{v}</span>
      <span>{label}</span>
    </span>
  );
  const scores: ReactNode[] = [];
  if (ab.score > 0) scores.push(pill("rv", reviewColor(ab.pct, ab.score), ab.pct > 0 ? ab.pct : <SrcLogo path={siSteam.path} size={13} />,
    ab.pct > 0 ? t("% positives") : REVIEW_WORDS[ab.score]));
  if (ab.meta > 0) scores.push(pill("mc", metaColor(ab.meta), ab.meta, "Metacritic"));
  if (rt?.igdb) scores.push(pill("ig", reviewColor(rt.igdb, 0), rt.igdb, "IGDB")); // sur 100 : le % se devine
  if (rt?.ss) scores.push(pill("ss", reviewColor(rt.ss * 5, 0), rt.ss, t("/20 ScreenScraper")));
  // Boîte 3D (maquette R) : jeu émulé → face et tranche de ScreenScraper si elles existent (R3), sinon la jaquette
  // de Steam avec une tranche dessinée (R1). On attend ScreenScraper 2,5 s au plus avant d'afficher la boîte.
  const lang = useAboutLang();
  const box3d = useMemo(box3dOn, []);
  const [ssb, setSsb] = useState<{ front?: string; side?: string } | null>(box3d && emu ? null : {});
  useEffect(() => {
    if (!box3d || !emu) return;
    let on = true;
    const to = setTimeout(() => on && setSsb((x) => x ?? {}), 2500);
    ssBox(emu.id, romFile(g.appid) ?? "", g.name, langChain(lang)).then((r) => on && setSsb(r?.front && r?.side ? r : {})).catch(() => on && setSsb((x) => x ?? {}));
    return () => { on = false; clearTimeout(to); };
  }, []);
  const ssFront = ssb?.front && ssb?.side && !bad.s ? ssb : null;
  // Texte long : il défile tout seul, doucement, après 3 s ; Haut / Bas (texte sélectionné) ou LT / RT
  // (partout) le font défiler à la main et mettent le défilement automatique en pause 5 s.
  const bodyRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const [over, setOver] = useState(false);
  const [end, setEnd] = useState(false);
  const pause = useRef(Date.now() + 3000);
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const win = el.ownerDocument.defaultView ?? window;
    // Barre de défilement dessinée par Kumo (celle de Steam est en surimpression et ne se laisse pas habiller).
    const check = () => {
      setOver(el.scrollHeight > el.clientHeight + 4); setEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 4);
      const th = thumbRef.current, track = th?.parentElement;
      if (th && track && el.scrollHeight > el.clientHeight) {
        const h = Math.max(28, (track.clientHeight * el.clientHeight) / el.scrollHeight);
        th.style.height = `${h}px`;
        th.style.transform = `translateY(${((track.clientHeight - h) * el.scrollTop) / (el.scrollHeight - el.clientHeight)}px)`;
      }
    };
    check();
    const c2 = win.setTimeout(check, 80); // la barre apparaît au rendu suivant : on la place tout de suite
    el.addEventListener("scroll", check);
    const reduced = !!win.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    let acc = 0;
    const id = reduced ? 0 : win.setInterval(() => {
      if (Date.now() < pause.current || el.scrollTop + el.clientHeight >= el.scrollHeight - 1) return;
      acc += 0.9; // environ 22 px par seconde
      const step = Math.floor(acc);
      if (step) { acc -= step; el.scrollTop += step; }
    }, 40);
    // Le texte est long : la manette se pose dessus, prête à le faire défiler.
    // (ou s'il n'y a pas d'autre élément à sélectionner : B doit fermer la fenêtre, pas agir sur la fiche).
    const f = win.setTimeout(() => { if (el.scrollHeight > el.clientHeight + 4 || !ab.open) el.focus(); }, 60);
    return () => { el.removeEventListener("scroll", check); if (id) win.clearInterval(id); win.clearTimeout(f); win.clearTimeout(c2); };
  }, [ab.text]);
  const scrollText = (dy: number) => {
    const el = bodyRef.current;
    if (!el) return false;
    pause.current = Date.now() + 5000;
    const max = el.scrollHeight - el.clientHeight;
    if ((dy < 0 && el.scrollTop <= 1) || (dy > 0 && el.scrollTop >= max - 1)) return false;
    el.scrollBy({ top: dy, behavior: "smooth" });
    return true;
  };
  const closeRef = useRef<HTMLDivElement>(null);
  const onDir = (evt: any) => {
    const b = evt?.detail?.button;
    if (b !== 9 && b !== 10) return;
    if (scrollText(b === 9 ? -110 : 110)) { evt.preventDefault?.(); evt.stopPropagation?.(); return; }
    // En bas du texte : Bas descend sur le bouton de la boutique / Wikipédia s'il y en a un.
    const btn = closeRef.current?.querySelector<HTMLElement>(".kp-aboutc-btn");
    if (b === 10 && btn) { evt.preventDefault?.(); evt.stopPropagation?.(); btn.focus(); }
  };
  const onTrig = (evt: any) => {
    const b = evt?.detail?.button;
    if (b === 7 || b === 8) scrollText(b === 7 ? -260 : 260);
  };
  const notesBelow = scores.length > 0 && box3d && !!((cover && !bad.c) || ssFront);
  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal">
      <div className={`kp-aboutc ${(cover && !bad.c) || ssFront ? "" : "kp-aboutc-nocover"}`}>
        {((cover && !bad.c) || ssFront) && (
          <div className="kp-aboutc-art" aria-hidden="true">
            {hero && !bad.h && <img className="kp-aboutc-bg" src={hero} alt="" onError={() => setBad((b) => ({ ...b, h: true }))} />}
            {box3d ? (ssb && (ssFront
              ? <Box3D key="ss" front={ssFront.front!} side={ssFront.side} title={title} store={store} onError={() => setBad((b) => ({ ...b, s: true }))} below={notesBelow ? scores : undefined} />
              : <Box3D key="kumo" front={cover!} title={title} store={store} icon={icon} onIconError={iconKo} onError={() => setBad((b) => ({ ...b, c: true }))} below={notesBelow ? scores : undefined} />)) : (
            <span className="kp-aboutc-card">
              <img src={cover ?? undefined} alt="" onError={() => setBad((b) => ({ ...b, c: true }))} />
              <i className="kp-aboutc-shine" />
              {store && <span className="kp-aboutc-stk"><ConsoleMark id={store} size={64} glyph={store === "steam" ? 36 : 40} /></span>}
            </span>)}
          </div>
        )}
        <Focusable className="kp-aboutc-main" flow-children="column" noFocusRing onButtonDown={onTrig}>
          <div className="kp-aboutc-head">
            {icon ? <span className="kp-aboutc-ic"><img src={icon} alt="" onError={iconKo} /></span>
              : <span className="kp-aboutc-ic kp-aboutc-ic-src"><SrcGlyph ab={ab} s={70} /></span>}
            <div className="kp-aboutc-titles">
              <span className="kp-aboutc-title">{title}</span>
              <span className="kp-aboutc-src"><span className="kp-aboutc-src-ic"><SrcGlyph ab={ab} s={22} /></span>{ab.src}</span>
            </div>
            {/* Aides discrètes en haut à droite : défiler (texte long) et fermer (B, ou toucher). */}
            <span className="kp-aboutc-hints">
              {/* Texte puis boutons, comme « Fermer B » ; un trait sépare les deux aides. */}
              {over && <><span>{t("Défiler")}<Glyph b="lt" /><Glyph b="rt" /></span><i className="kp-aboutc-sep" aria-hidden="true" /></>}
              <span className="kp-aboutc-x" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span>
            </span>
          </div>
          <div className="kp-aboutc-bodywrap">
          <Focusable ref={bodyRef} className={`kp-aboutc-body ${over ? "kp-aboutc-over" : ""} ${over && !end ? "kp-aboutc-more" : ""}`}
            {...({ focusable: over || !ab.open } as any)} noFocusRing onGamepadDirection={onDir} onWheel={() => { pause.current = Date.now() + 5000; }}>
            <p>{aboutText(ab)}</p>
          </Focusable>
          {over && <span className="kp-aboutc-rail" aria-hidden="true"><span ref={thumbRef} className="kp-aboutc-thumb" /></span>}
          </div>
          <div className="kp-aboutc-foot">
            {(() => {
              const facts: ReactNode[] = [];
              if (first) facts.push(
                <span key="store" className="kp-aboutc-fact">
                  {store && <span className="kp-aboutc-fi kp-aboutc-fi-mark"><ConsoleMark id={store} size={20} glyph={store === "steam" ? 12 : 14} /></span>}
                  <span>{first}</span>{ab.year && <Flag r={ab.region} size={14} />}
                </span>
              );
              if (ab.genre) facts.push(
                <span key="genre" className="kp-aboutc-fact">
                  <span className="kp-aboutc-fi" style={{ color: "#E8407F" }}>{ab.genreKey ? <GenreIcon k={ab.genreKey} /> : <IcTag />}</span>
                  <span>{ab.genre}</span>
                </span>
              );
              if (!pm && ab.modes) facts.push(
                <span key="modes" className="kp-aboutc-fact">
                  <span className="kp-aboutc-fi" style={{ color: "#1FA85A" }}><IcPeople /></span>
                  <span>{ab.modes}</span>
                </span>
              );
              if (pm > 0) facts.push(
                <span key="players" className="kp-aboutc-fact">
                  <span className="kp-aboutc-fi" style={{ color: "#1FA85A" }}><IcPeople /></span>
                  <span>{pm === 1 ? t("1 joueur") : t("jusqu'à {n} joueurs", { n: pm })}</span><Pads n={pm} />
                </span>
              );
              const footScores = notesBelow ? [] : scores;
              if (!facts.length && !footScores.length) return null;
              return (
                <div className="kp-aboutc-meta">
                  {facts.length > 0 && (
                    <div className="kp-aboutc-facts">
                      {facts.flatMap((f, i) => (i > 0 ? [<span key={`d${i}`} className="kp-aboutc-dot" aria-hidden="true">·</span>, f] : [f]))}
                    </div>
                  )}
                  {footScores.length > 0 && <div className="kp-aboutc-scores">{footScores}</div>}
                </div>
              );
            })()}
            {(onWrong || ab.open) && (
              <Focusable ref={closeRef} className="kp-aboutc-acts" flow-children="row" noFocusRing>
                {onWrong && <Press className="kp-tab kp-aboutc-btn kp-aboutc-btn-sec" autoFocus={!over && !ab.open} onPress={() => { close(); onWrong(); }}>{t("Pas le bon jeu ?")}</Press>}
                {ab.open && <Press className="kp-tab kp-aboutc-btn kp-aboutc-btn-pri" autoFocus={!over} onPress={() => { close(); ab.open?.(); }}>{ab.act}</Press>}
              </Focusable>
            )}
          </div>
        </Focusable>
      </div>
    </ModalRoot>
  );
};

// Texte trop long pour sa place : il défile en boucle (le texte part à gauche, sa copie revient par la droite,
// vitesse constante) ; assez court, il reste immobile. Remesuré si la place change.
// « seg » : écrit en segments, comme l'horloge (le morceau en lecture du jukebox).
export const Marquee: FC<{ text: string; className?: string; seg?: boolean }> = ({ text, className = "", seg }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const lcd = useMemo(() => (seg ? segments(text) : null), [text, seg]);
  const body = lcd ? (
    <svg className="kp-lcd" aria-hidden="true" viewBox={`-2 -.5 ${lcd.width + 4} ${lcd.height + 1}`} style={{ width: `${((lcd.width + 4) * 17 / (lcd.height + 1)).toFixed(1)}px` }}>
      <g transform="translate(1.900 0) skewX(-7)"><path className="kp-lcd-off" d={lcd.off} /><path d={lcd.on} /></g>
    </svg>
  ) : text;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const win = el.ownerDocument.defaultView as any;
    const check = () => {
      const loop = (el.querySelector(".kp-mq-t") as HTMLElement | null)?.offsetWidth ?? 0;
      const room = el.clientWidth - parseFloat(win.getComputedStyle(el).paddingLeft || "0");
      const long = room > 0 && loop - room > 2;
      if (el.classList.contains("kp-mq-on") !== long) el.classList.toggle("kp-mq-on", long);
      el.style.setProperty("--kp-shift", `${loop + 40}px`);
      el.style.setProperty("--kp-dur", `${((loop + 40) / 36).toFixed(1)}s`);
    };
    check();
    const ro = new win.ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text, lcd]);
  return (
    <span className={`kp-mq ${className}`} ref={ref} {...(lcd ? { role: "img", "aria-label": text } : {})}>
      <span className="kp-mq-in"><span className="kp-mq-t">{body}</span><span className="kp-mq-dup" aria-hidden="true">{body}</span></span>
    </span>
  );
};

const CineTiles: FC<{ g: L.Game; sc: GameAbout | null; setSc?: (v: GameAbout | null) => void; reloadAbout?: () => void; compact?: boolean; missing?: Missing | null; fail?: ReactNode }> = ({ g, sc, setSc, reloadAbout, compact, missing, fail }) => {
  const life = useLife(g);
  const ab = useAbout(g, sc);
  useEffect(() => { if (ab) shareAbout(g.appid, ab); });
  const ti = compact ? 17 : 22;
  const when = L.lastPlayedDay(g);
  const it = life.it;
  // Rien trouvé ou pas de réponse : la tuile reste, avec de quoi chercher soi-même ou réessayer (elle disparaissait).
  const lifeTile = life.err !== "nodev" && (
    <CineTile cls="kp-cine-card kp-cine-life" onPress={life.retrying ? () => undefined : life.done && !it && life.err ? life.reload : life.done ? () => openLifePickModal(g, life.items, life.manual, life.emuId, life.setR, life.reload) : null} act={life.err && !it ? t("Réessayer") : it ? t("Pas le bon jeu ?") : t("Chercher")}>
      <span className="kp-cine-tl"><span className="kp-cine-ti kp-cine-ti-lav" title="IGDB"><b className="kp-cine-hltb-ic">IGDB</b></span>
        <span className="kp-cine-tl2"><b className="kp-f">{t("Durée de vie")}</b>
          {/* Plusieurs jeux trouvés sur IGDB : le nom de celui retenu et sa place, pour savoir sur quoi on tombe. */}
          {/* Jeu retenu d'un autre nom (version voisine) : son nom aussi, pour ne pas faire croire que c'est celui-ci. */}
          {it && (life.many || !sameGame(it.name, g.name)) ? <Marquee className="kp-cine-hltb" text={`${it.name}${life.many ? ` · ${life.pos} / ${life.n}` : ""}`} />
            : <span>{compact ? t("moyennes") : t("moyennes des joueurs")}</span>}</span></span>
      {!it ? <span className="kp-cine-wait">{!life.done ? t("Recherche sur IGDB…") : life.err ? t("Pas de réponse : vérifie la connexion.") : t("Aucune durée trouvée.")}</span>
        : compact ? (
          <span className="kp-cine-hls">
            {it.main > 0 && <span className="kp-hl-a"><b>{hrs(it.main)}</b>{t("Histoire")}</span>}
            {it.plus > 0 && <span className="kp-hl-b"><b>{hrs(it.plus)}</b>{t("+ extras")}</span>}
            {it.full > 0 && <span className="kp-hl-c"><b>{hrs(it.full)}</b>{t("100 %")}</span>}
          </span>
        ) : <>
          {it.main > 0 && <span className="kp-cine-hl kp-hl-a"><span>{t("Histoire")}</span><b className="kp-f">{hrs(it.main)}</b></span>}
          {it.plus > 0 && <span className="kp-cine-hl kp-hl-b"><span>{t("+ extras")}</span><b className="kp-f">{hrs(it.plus)}</b></span>}
          {it.full > 0 && <span className="kp-cine-hl kp-hl-c"><span>{t("100 %")}</span><b className="kp-f">{hrs(it.full)}</b></span>}
        </>}
    </CineTile>
  );
  const reviews = ab && (ab.score > 0 || ab.meta > 0) && (
    <span className="kp-cine-rev">
      {ab.score > 0 && <span><i style={{ background: reviewColor(ab.pct, ab.score) }} />{ab.pct > 0 ? `${pctText(ab.pct / 100)} ${t("positives")}` : REVIEW_WORDS[ab.score]}</span>}
      {ab.meta > 0 && <span><i style={{ background: metaColor(ab.meta) }} />Metacritic {ab.meta}</span>}
    </span>
  );
  const onWrongAbout = g.raw?.app_type === SHORTCUT_TYPE && setSc && reloadAbout
    ? () => openAboutPickModal(g, sc, setSc, reloadAbout)
    : undefined;
  const aboutTile = ab && (
    <CineTile cls="kp-cine-vio kp-cine-about" onPress={ab.text || ab.open || onWrongAbout ? () => openAboutModal(g, ab, compact, onWrongAbout) : null} act={t("Lire en entier")}>
      <span className="kp-cine-tl"><AboutMark g={g} ab={ab} compact={compact} />
        <span className="kp-cine-tl2"><b className="kp-f">{t("À propos")}</b><span>{ab.src}</span></span></span>
      <span className={`kp-cine-txt ${reviews ? "kp-cine-txt2" : ""}`}>{aboutText(ab)}</span>
      {reviews}
    </CineTile>
  );
  // Jeu hors Steam sans description : la même tuile, pour chercher le bon jeu à la main ou réessayer.
  const emptyTile = !ab && onWrongAbout && sc && (
    <CineTile cls="kp-cine-vio kp-cine-about" onPress={sc.loading ? () => undefined : sc.error ? reloadAbout : onWrongAbout} act={sc.error ? t("Réessayer") : t("Chercher")}>
      <span className="kp-cine-tl"><span className="kp-cine-ti kp-cine-ti-w"><Ci n="book" size={ti} /></span>
        <span className="kp-cine-tl2"><b className="kp-f">{t("À propos")}</b></span></span>
      <span className="kp-cine-txt">{sc.loading ? t("Chargement…") : sc.error ? t("Pas de réponse : vérifie la connexion.") : t("Aucune description trouvée.")}</span>
    </CineTile>
  );
  // Rangée pour la manette : gauche / droite passent d'une tuile à l'autre (sinon Steam les enchaînait vers le bas).
  const row = (
    <Focusable className="kp-cine-tiles" flow-children="row" noFocusRing>
      <div className="kp-cine-tile kp-cine-sun kp-cine-stat">
        <span className="kp-cine-tl"><span className="kp-cine-ti"><Ci n="clock" size={ti} /></span>{t("Temps de jeu")}</span>
        <b className="kp-cine-v">{playTime(g)}</b>
      </div>
      <div className="kp-cine-tile kp-cine-sky kp-cine-stat">
        <span className="kp-cine-tl"><span className="kp-cine-ti"><Ci n="cal" size={ti} /></span>{t("Dernière partie")}</span>
        <span className="kp-cine-vv"><b className="kp-cine-v kp-cine-v2">{L.lastPlayedText(g)}</b>{!compact && when && <span>{when}</span>}</span>
      </div>
      {lifeTile}
      {!compact && (aboutTile || emptyTile)}
    </Focusable>
  );
  if (!compact) return row;
  return <>{row}{missing ? <MissingCard m={missing} /> : fail || aboutTile || emptyTile}</>;
};

const SrcLogo: FC<{ path: string; size: number }> = ({ path, size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={path} fill="currentColor" /></svg>
);
// Logo de la source (SS, IGDB, Steam, Wikipédia) ; s = taille du rond qui le contient.
const SrcGlyph: FC<{ ab: AboutInfo; s: number }> = ({ ab, s }) =>
  ab.kind === "ss" ? <b className="kp-cine-ss-ic" style={{ fontSize: Math.max(8, Math.round(s * 0.36)) }}>SS</b>
    : ab.kind === "igdb" ? <b className="kp-cine-ss-ic" style={{ fontSize: Math.max(7.5, Math.round(s * 0.26)), letterSpacing: "-.05em" }}>IGDB</b>
    : ab.kind === "wiki" ? <SrcLogo path={siWikipedia.path} size={Math.round(s * 0.55)} />
    : <SrcLogo path={siSteam.path} size={Math.round(s * 0.5)} />;
// Rond de la tuile À propos : l'icône du jeu quand elle existe, avec un petit badge pour la source ;
// sinon le logo de la source dans le rond blanc, comme avant.
const AboutMark: FC<{ g: L.Game; ab: AboutInfo; compact?: boolean }> = ({ g, ab, compact }) => {
  const [icon, iconKo] = useGameIcon(g);
  const ring = compact ? 34 : 42;
  if (icon) return (
    <span className="kp-cine-ti kp-cine-ti-w kp-cine-ti-game" title={ab.src}>
      <img src={icon} alt="" onError={iconKo} />
      <span className="kp-cine-ti-badge"><SrcGlyph ab={ab} s={compact ? 15 : 19} /></span>
    </span>
  );
  return <span className="kp-cine-ti kp-cine-ti-w" title={ab.src}><SrcGlyph ab={ab} s={ring} /></span>;
};

// Fond : l'image du jeu, assombrie à gauche (logo et boutons lisibles) et fondue dans la page en bas.
const CineBg: FC<{ hero: string | null }> = ({ hero }) => {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [hero]);
  return (
    <div className="kp-cine-bg" aria-hidden="true">
      {hero && !broken ? <img src={hero} alt="" onError={() => setBroken(true)} /> : <div className="kp-cine-none" />}
    </div>
  );
};
const CineLogo: FC<{ g: L.Game }> = ({ g }) => {
  const logo = L.logoImage(g);
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [logo]);
  const tone = useLogoTone(logo && !broken ? logo : null);
  return logo && !broken
    ? <img className={`kp-cine-logo${tone ? ` kp-logo-${tone}` : ""}`} src={logo} alt={g.name} onError={() => setBroken(true)} />
    : <h1 className="kp-cine-title">{g.name}</h1>;
};
function useShots(g: L.Game) {
  const [shots, setShots] = useState<Shot[]>([]);
  useEffect(() => { let on = true; setShots([]); shotsFor(g).then((s) => on && setShots(s)).catch(() => {}); return () => { on = false; }; }, [g.appid]);
  return shots;
}
// Touche Y : les notes de mise à jour s'il y en a, sinon les captures ; X masque les notes.
const cinePad = (g: L.Game, patch: import("../patches").Patch | null, shots: Shot[]) => ({
  top: patch ? { label: t("Lire les notes"), run: () => S.openSteamWeb(patch.url) }
    : shots.length ? { label: t("Captures"), run: () => openShots(g, shots, 0) } : undefined,
  left: patch ? { label: t("Masquer"), run: () => hidePatch(g.appid) } : undefined,
});

const CineGame: FC<{ g: L.Game; d: any; patch: import("../patches").Patch | null; sc: GameAbout | null; setSc: (v: GameAbout | null) => void; reloadAbout: () => void; missing: Missing | null; onSteam: () => void }> = ({ g, d, patch, sc, setSc, reloadAbout, missing, onSteam }) => {
  useSources();
  const fail = useLaunchFail(missing ? null : g);
  const shots = useShots(g);
  const modes = useModes(g, sc);
  const emu = emuInfo(g.raw);
  const store = emu ? null : pcStore(g);
  const pad = cinePad(g, patch, shots);
  return (
    <Page underHeader className="kp-gp kp-cine" top={pad.top} left={pad.left}>
      <CineBg hero={L.heroImage(g)} />
      <TopBar />
      <CineMark g={g} emu={emu} store={store} ring={44} year={sc?.year} region={sc?.year_region} />
      <div className={`kp-cine-zone${shots.length > 0 ? " kp-cine-has-shots" : ""}`}>
        {shots.length > 0 && <CineShots g={g} shots={shots} mi={16} />}
        <CineLogo g={g} />
        {/* Comme en Portable, la fiche tient sur un écran : mise à jour récente en pastille (Y lit les notes),
            RetroAchievements dans une fenêtre ouverte par le bouton Succès. */}
        <CineChips g={g} d={d} emu={emu} patch={patch} players={sc?.players} modes={modes} />
        <CineDock g={g} d={d} missing={missing} failed={!!fail} onSteam={onSteam} onRetro={emu ? () => openRetroModal(g) : null} ic={27} tv />
      </div>
      {missing && <MissingCard m={missing} />}
      {fail ? <FailCard g={g} f={fail} d={d} /> : <CineTiles g={g} sc={sc} setSc={setSc} reloadAbout={reloadAbout} />}
    </Page>
  );
};

// Fenêtre RetroAchievements (maquette U) : la même mise en page que la chasse aux succès Steam, avec les succès,
// points et raretés de RetroAchievements. « Pas le bon jeu ? » garde l'ancien contenu pendant le rechargement.
const raKey = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "");
const RetroModal: FC<{ g: L.Game; onClose: () => void; closeModal?: () => void }> = ({ g, onClose, closeModal }) => {
  const [r, setR] = useState<RaInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const cur = useRef(g.appid); cur.current = g.appid;
  const load = (other = 0) => {
    const id = g.appid;
    setBusy(true);
    raGame(id, g.name, raAccount(), other)
      .then((x) => { if (cur.current === id) setR(x); })
      .catch(() => { if (cur.current === id) setR((p) => p ?? { error: "net" }); })
      .finally(() => { if (cur.current === id) setBusy(false); });
  };
  useEffect(() => { setR(null); load(); }, [g.appid]);
  const close = () => { onClose(); closeModal?.(); };
  const list: Ach[] | null = useMemo(() => (r?.list ? r.list.map((a) => ({ ...a, hidden: false })) : null), [r]);
  const title = cleanTitle(g.name);
  // Le titre trouvé sur RetroAchievements n'est affiché que s'il diffère du nom du jeu.
  const game = [title, r?.title && raKey(r.title) !== raKey(title) ? r.title : "", r?.console ?? "",
    r?.total ? `${r.earned ?? 0} / ${r.total}` : ""].filter(Boolean).join(" · ");
  const site = r?.gameId ? { label: t("Voir sur le site"), run: () => S.openExternal(`https://retroachievements.org/game/${r.gameId}`) }
    : r?.notfound ? { label: t("Voir les jeux {c}", { c: r.console ?? "" }), run: () => S.openExternal(`https://retroachievements.org/system/${r.consoleId}/games`) }
    : r?.nokey ? { label: t("Relier mon compte"), run: () => S.navigate("/kumo/retroachievements") } : null;
  const actions = (
    <>
      {(r?.choices ?? 0) > 1 && <Press className="kp-tab kp-soft kp-h-link" onPress={() => load(1)} label={t("Autre jeu trouvé")}>{busy ? t("Recherche…") : t("Pas le bon jeu ?")}</Press>}
      {site && <Press className="kp-tab kp-h-link" autoFocus onPress={() => { close(); site.run(); }}>{site.label}</Press>}
      {r?.error && !list && <Press className="kp-tab kp-h-link" autoFocus onPress={() => load()}>{t("Réessayer")}</Press>}
      {r?.unsupported && <Press className="kp-tab kp-soft kp-h-link" autoFocus onPress={close}>{t("Fermer")}</Press>}
    </>
  );
  const msg = (x: string) => <p className="kp-h-wait">{x}</p>;
  return (
    <HuntShell chip="RetroAchievements" game={game} close={close} actions={actions}>
      {!r ? msg(t("Chargement des succès…"))
        : list && list.length ? <HuntBody list={list} points={[r.points ?? 0, r.pointsTotal ?? 0]} />
        : r.error ? msg(t("RetroAchievements ne répond pas. Réessaie dans un moment."))
        : r.unsupported ? msg(t("Cette console n'est pas encore prise en charge sur RetroAchievements."))
        : r.notfound ? msg(t("Pas de succès RetroAchievements pour ce jeu {c} : le site n'en propose pas encore.", { c: r.console ?? "" }))
        : r.nokey ? msg(t("Relie ton compte RetroAchievements pour voir tes succès sur ce jeu {c}.", { c: r.console ?? "" }))
        : msg(t("Ce jeu n'a pas encore de succès sur RetroAchievements."))}
    </HuntShell>
  );
};
function openRetroModal(g: L.Game) {
  openModal("fenêtre succès rétro", (close) => <RetroModal g={g} onClose={close} />);
}

const PGame: FC<{ g: L.Game; d: any; patch: import("../patches").Patch | null; sc: GameAbout | null; setSc: (v: GameAbout | null) => void; reloadAbout: () => void; missing: Missing | null; onSteam: () => void }> = ({ g, d, patch, sc, setSc, reloadAbout, missing, onSteam }) => {
  useSources();
  const fail = useLaunchFail(missing ? null : g);
  const shots = useShots(g);
  const modes = useModes(g, sc);
  const emu = emuInfo(g.raw);
  const store = emu ? null : pcStore(g);
  const pad = cinePad(g, patch, shots);
  return (
    <Page underHeader fixed className="kp-portable kp-pgame kp-cine kp-pcine" top={pad.top} left={pad.left}>
      <CineBg hero={L.heroImage(g)} />
      <PBand on="bibliotheque" bumpers={false} />
      <CineMark g={g} emu={emu} store={store} ring={30} year={sc?.year} region={sc?.year_region} />
      <div className={`kp-cine-zone${shots.length > 0 ? " kp-cine-has-shots" : ""}`}>
        {shots.length > 0 && <CineShots g={g} shots={shots} mi={12} />}
        <CineLogo g={g} />
        {/* Portable : pas d'encadré Nouveautés, la mise à jour récente reste en pastille. */}
        <CineChips g={g} d={d} emu={emu} patch={patch} players={sc?.players} modes={modes} />
        <CineDock g={g} d={d} missing={missing} failed={!!fail} onSteam={onSteam} onRetro={emu ? () => openRetroModal(g) : null} ic={18} />
      </div>
      <CineTiles g={g} sc={sc} setSc={setSc} reloadAbout={reloadAbout} compact missing={missing} fail={fail && <FailCard g={g} f={fail} d={d} compact />} />
    </Page>
  );
};
