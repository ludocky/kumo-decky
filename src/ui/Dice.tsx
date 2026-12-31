// « Je joue à quoi ce soir ? » : tirage au sort d'un jeu dans la bibliothèque, dans une fenêtre
// façon machine à sous. Source, temps, jeux et options tiennent dans une seule barre : A ouvre un réglage,
// ses choix s'affichent dessous (maquette AF1). La durée de vie (IGDB) et la note ProtonDB ne sont
// demandées qu'aux jeux tirés, pendant que les jaquettes défilent.
import { callable } from "@decky/api";
import { Focusable, ModalRoot } from "@decky/ui";
import { FC, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { dec, locale, t, tn } from "../i18n";
import * as L from "../library";
import { cachedTier, loadTier, TIERS, Tier } from "../protondb";
import { EMU_STORES as EMU, emuInfo, installedOverride, storeOf, StoreId, STORES } from "../stores";
import { openModal } from "./Safe";
import { hoverIn, hoverOut, isHovering, useOnce } from "./controls";
import { Glyph } from "./glyphs";
import * as I from "./icons";
import { openGame, Press, randomIcon, splitName } from "./Pages";
import { KIcon } from "./iconset";
import { ConsoleMark } from "./Portable";

/* eslint-disable @typescript-eslint/no-explicit-any */
const SHORTCUT_TYPE = 1073741824;
const GAME_TYPE = 1;

type Time = "any" | "short" | "mid" | "long";
type Played = "never" | "little" | "all";
interface Filters { time: Time; played: Played; deck: boolean; installed: boolean; proton: boolean; nonsteam: boolean; scope: string }
// storeId : console de la source (son logo) ; icon : sinon, icône d'un de ses jeux, au hasard.
interface Scope { id: string; label: string; count: number; storeId?: StoreId; icon?: string | null }
type Pane = "scope" | "time" | "played" | "opts";

const TIMES: [Time, string][] = [["short", "< 3 h"], ["mid", "< 10 h"], ["long", t("Long")], ["any", t("Peu importe")]];
const PLAYEDS: [Played, string][] = [["never", t("Jamais lancés")], ["little", t("Peu joués")], ["all", t("Tous")]];
type Flag = "deck" | "installed" | "proton" | "nonsteam";
const FLAGS: [Flag, string][] = [["deck", t("Deck OK")], ["installed", t("Installés")], ["proton", t("ProtonDB Or+")], ["nonsteam", t("Hors Steam")]];
const KEY = "kumo:dice";
// Durée « Tout » par défaut : IGDB ne connaît la durée que d'environ 10 000 jeux, un filtre « < 10 h » d'office
// rendait le premier tirage lent et souvent vide.
const DEFAULTS: Filters = { time: "any", played: "never", deck: true, installed: false, proton: false, nonsteam: true, scope: "all" };

const load = (): Filters => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return DEFAULTS; } };
const save = (f: Filters) => { try { localStorage.setItem(KEY, JSON.stringify(f)); } catch { /* stockage indisponible */ } };

interface LifeItem { main: number }
const lifeGet = callable<[appid: number, name: string, other: number, console: string], { items?: LifeItem[]; pick?: number; error?: string }>("life_get");
const lifeKnown = callable<[], Record<string, number>>("life_known");
const hours = async (g: L.Game): Promise<number | null> => {
  try { const r = await lifeGet(g.appid, g.name, 0, emuInfo(g.raw)?.id ?? ""); const it = r?.items?.[r.pick ?? 0]; return it && it.main > 0 ? it.main : null; } catch { return null; }
};
const deckOf = (g: L.Game) => (g.raw?.app_type === SHORTCUT_TYPE ? 0 : (Number(g.raw?.steam_hw_compat_category_packed) || 0) & 3);
const GOOD: Tier[] = ["platinum", "gold"];

// Applications ajoutées comme raccourcis (émulateurs, lanceurs, streaming…) : jamais tirées au sort.
// Nom entier comparé, pour ne pas écarter de vrais jeux (« Blazing Chrome », « Moonlighter »…).
const APPS = /^(discord|es-de|emulationstation(-de)?|(nvidia )?geforce now|xbox( cloud gaming)?|xenia( manager| canary)?|ryujinx|yuzu|sudachi|suyu|citra|lime3ds|azahar|retroarch|dolphin( emulator)?|pcsx2|rpcs3|cemu|ppsspp|duckstation|vita3k|melonds|xemu|shadps4|flycast|steam rom manager|srm|heroic( games launcher)?|lutris|bottles|(google )?chrome|chromium|(mozilla )?firefox|microsoft edge|spotify|moonlight|chiaki(4deck|-ng)?|youtube( tv)?|netflix|twitch|plex|jellyfin|emudeck|retrodeck|decky( loader)?|.*launcher)$/i;

export const isLauncherApp = (g: L.Game) => g.raw?.app_type === SHORTCUT_TYPE && APPS.test(g.name.trim());
const isInstalled = (g: L.Game) => installedOverride(g.appid) ?? g.installed;

// Jeux qui passent les filtres « gratuits » (sans réseau).
function pool(f: Filters): L.Game[] {
  const isCons = f.scope.startsWith("cons:");
  const base = f.scope.startsWith("coll:")
    ? L.collectionGames(f.scope.slice(5), "alpha").games
    : L.shelfGames("all", "alpha");
  return base.filter((g) => {
    const type = g.raw?.app_type;
    if (type !== GAME_TYPE && type !== SHORTCUT_TYPE) return false;
    if (isCons && emuInfo(g.raw)?.id !== f.scope.slice(5)) return false;
    if (type === SHORTCUT_TYPE && !f.nonsteam && !isCons) return false;
    if (isLauncherApp(g)) return false;
    if (f.played === "never" && g.minutes > 0) return false;
    if (f.played === "little" && g.minutes >= 60) return false;
    if (f.installed && !isInstalled(g)) return false;
    if (f.deck && type !== SHORTCUT_TYPE && deckOf(g) < 2) return false;
    if (f.proton && type === SHORTCUT_TYPE && EMU.has(storeOf(g.raw) as StoreId)) return false;
    return true;
  });
}
// À l'ouverture, une petite bibliothèque (ou déjà toute jouée) peut n'avoir aucun jeu pour ces réglages : on élargit juste
// ce qu'il faut pour proposer quelque chose. Rien n'est enregistré : seul un choix du joueur l'est.
function openWith(f: Filters): Filters {
  const tries: Partial<Filters>[] = [{}, { played: "little" }, { played: "all" }, { played: "all", deck: false }, { played: "all", deck: false, installed: false, nonsteam: true }];
  const hit = tries.find((x) => pool({ ...f, ...x }).length > 0);
  return hit ? { ...f, ...hit } : f;
}
const fitsTime = (f: Filters, h: number | null) =>
  f.time === "any" || (h !== null && (f.time === "short" ? h < 3 : f.time === "mid" ? h < 10 : h >= 20));

interface Pick { g: L.Game; h: number | null; tier: Tier | null }
// Parcourt les jeux dans un ordre au hasard, 6 à la fois, jusqu'à en trouver un qui passe aussi
// la durée et ProtonDB (au plus 120 essais ou 12 s). Sans filtre réseau, le premier suffit.
// Avec un filtre de durée, les jeux dont la durée est déjà connue (cache IGDB) passent d'abord, sans réseau ;
// les autres sont ensuite demandés à IGDB (au plus 60 essais ou 8 s).
async function draw(f: Filters, games: L.Game[], avoid: Set<number>): Promise<{ pick: Pick | null; tried: number }> {
  const left = games.filter((g) => !avoid.has(g.appid));
  let src = [...(left.length ? left : games)];
  for (let i = src.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [src[i], src[j]] = [src[j], src[i]]; }
  const start = Date.now();
  let tried = 0;
  let maxTries = 120, maxMs = 12000;
  if (f.time !== "any") {
    const known: Record<string, number> = await lifeKnown().catch(() => ({}));
    for (const g of src.filter((x) => known[x.appid] > 0 && fitsTime(f, known[x.appid]))) {
      tried++;
      let tier = cachedTier(g.appid)?.tier ?? null;
      if (f.proton) {
        tier = (await loadTier(g.appid, g.name, g.raw?.app_type !== SHORTCUT_TYPE))?.tier ?? null;
        if (!tier || !GOOD.includes(tier)) continue;
      }
      return { pick: { g, h: known[g.appid], tier }, tried };
    }
    // Durée connue mais hors filtre : inutile de la redemander.
    src = src.filter((x) => !(known[x.appid] > 0));
    maxTries = 60; maxMs = 8000;
    tried = 0;
  }
  while (tried < src.length && tried < maxTries && Date.now() - start < maxMs) {
    const batch = src.slice(tried, tried + 6);
    tried += batch.length;
    const res = await Promise.all(batch.map(async (g) => {
      const h = f.time === "any" ? null : await hours(g);
      if (!fitsTime(f, h)) return null;
      let tier = cachedTier(g.appid)?.tier ?? null;
      if (f.proton) {
        tier = (await loadTier(g.appid, g.name, g.raw?.app_type !== SHORTCUT_TYPE))?.tier ?? null;
        if (!tier || !GOOD.includes(tier)) return null;
      }
      return { g, h, tier } as Pick;
    }));
    const ok = res.find(Boolean);
    if (ok) return { pick: ok, tried };
  }
  return { pick: null, tried };
}

// Message quand rien ne passe : dit quel filtre bloque, plutôt qu'un simple « élargis les filtres ».
function noneText(f: Filters, count: number, tried: number): string {
  if (!count) return L.shelfGames("all", "alpha").length ? t("Aucun jeu ne passe ces filtres : essaie un autre réglage.") : t("Ta bibliothèque est vide : ajoute un jeu, le dé le trouvera.");
  const strict = [f.time !== "any" ? t("la durée") : "", f.proton ? t("ProtonDB Or+") : ""].filter(Boolean);
  if (!strict.length) return t("Aucun jeu ne correspond : élargis les filtres.");
  return t("Aucun des {n} jeux essayés ne passe {f} : essaie un autre réglage.", { n: tried, f: strict.join(t(" et ")) });
}

// Jaquette du rouleau ; sans image (raccourci sans illustration, adresse introuvable), le nom du jeu.
const Cover: FC<{ g?: L.Game; cls: string }> = ({ g, cls }) => {
  const src = g ? L.verticalImage(g) : null;
  const [broken, setBroken] = useState<string | null>(null);
  const ok = !!src && broken !== src;
  return (
    <span className={`kp-dice-cover ${cls} ${ok ? "" : "kp-dice-noart"}`}>
      {ok ? <img src={src!} alt="" onError={() => setBroken(src)} /> : <span className="kp-dice-name">{g?.name}</span>}
    </span>
  );
};

// Console d'une collection dont tous les jeux tournent sur la même machine (« Nintendo GameCube »…).
// Bornes d'arcade rangées par EmuDeck avec la console qui les fait tourner (Namco 2x6 = PS2) : logo Arcade.
const ARCADE = /^(namco|naomi|atomiswave|mame|teknoparrot|taito type|sega model|triforce)/i;
const soleConsole = (id: string, name: string): StoreId | undefined => {
  if (id === "favorite" || id === "local-install") return undefined;
  if (ARCADE.test(name)) return "arcade";
  const apps: any[] = (window as any).collectionStore?.GetCollection?.(id)?.allApps ?? [];
  let one: StoreId | undefined;
  for (const a of apps) {
    const e = emuInfo(a)?.id;
    if (!e || (one && e !== one)) return undefined;
    one = e;
  }
  return one;
};
// « Microsoft Xbox 360 - Xbox Live Arcade » : le logo dit déjà la console, la fin du nom suffit.
const shortName = (name: string) => name.split(" - ").pop()!.trim() || name;

function buildScopes(): Scope[] {
  const all = L.shelfGames("all", "alpha");
  const out: Scope[] = [{ id: "all", label: t("Toute la bibliothèque"), count: all.length, icon: randomIcon("dice:all", all.map((g) => g.raw)) }];
  for (const c of L.collections()) {
    const label = splitName(c.name).label;
    const storeId = soleConsole(c.id, label);
    out.push({ id: `coll:${c.id}`, label: storeId ? shortName(label) : label, count: c.count, storeId, icon: storeId ? null : randomIcon(`dice:${c.id}`, (window as any).collectionStore?.GetCollection?.(c.id)?.allApps ?? []) });
  }
  const cons = new Map<StoreId, number>();
  for (const g of L.shelfGames("consoles", "alpha")) {
    const e = emuInfo(g.raw);
    if (e) cons.set(e.id, (cons.get(e.id) ?? 0) + 1);
  }
  for (const [id, n] of [...cons.entries()].sort((a, b) => b[1] - a[1])) {
    out.push({ id: `cons:${id}`, label: STORES[id].label, count: n, storeId: id });
  }
  return out;
}

const ScopeIcon: FC<{ s: Scope }> = ({ s }) => {
  const [broken, setBroken] = useState(false);
  if (s.storeId) return <ConsoleMark id={s.storeId} size={26} glyph={17} />;
  return s.icon && !broken
    ? <img className="kp-dice-src-ic" src={s.icon} alt="" onError={() => setBroken(true)} />
    : <span className="kp-dice-src-ic"><I.IcGrid size={16} /></span>;
};

// Trois jaquettes de la source, en éventail, dans le premier réglage.
const Fan: FC<{ games: L.Game[]; s: Scope }> = ({ games, s }) => {
  const [bad, setBad] = useState<string[]>([]);
  const srcs = games.map((g) => L.verticalImage(g)).filter((u): u is string => !!u && !bad.includes(u)).slice(0, 3);
  if (!srcs.length) return <ScopeIcon s={s} />;
  return <span className="kp-dice-fan" aria-hidden="true">{srcs.map((u) => <img key={u} src={u} alt="" onError={() => setBad((b) => [...b, u])} />)}</span>;
};

const DiceModal: FC<{ closeModal?: () => void; onClose: () => void }> = ({ closeModal, onClose }) => {
  const scopes = useMemo<Scope[]>(buildScopes, []);

  const [f, setF] = useState<Filters>(() => {
    const init = load();
    return openWith(scopes.some((s) => s.id === init.scope) ? init : { ...init, scope: "all" });
  });
  const [pane, setPane] = useState<Pane | null>(null);
  const [reel, setReel] = useState<L.Game[]>([]);
  const [pick, setPick] = useState<Pick | null>(null);
  const [state, setState] = useState<"spin" | "done" | "none">("spin");
  const seen = useRef(new Set<number>());
  const run = useRef(0);
  const debounceRef = useRef<number | null>(null);
  const [count, setCount] = useState(0);
  const [tried, setTried] = useState(0);

  const clearDebounce = () => {
    if (debounceRef.current !== null) { window.clearTimeout(debounceRef.current); debounceRef.current = null; }
  };

  const roll = async (ff = f) => {
    clearDebounce();
    const id = ++run.current;
    const games = pool(ff);
    setCount(games.length);
    setPick(null);
    if (!games.length) { setState("none"); return; }
    setState("spin");
    // Jaquette de remplissage : différente de celles déjà visibles et du jeu gagnant (pas de doublon à l'écran).
    let avoid = -1;
    let strip: L.Game[] = [];
    const rnd = (): L.Game => {
      const taken = new Set(strip.slice(-4).map((x) => x.appid)).add(avoid);
      for (let k = 0; k < 12; k++) { const x = games[Math.floor(Math.random() * games.length)]; if (!taken.has(x.appid)) return x; }
      return games.find((x) => !taken.has(x.appid)) ?? games[0];
    };
    for (let k = 0; k < 5; k++) strip.push(rnd());
    setReel(strip);
    const box: { r?: Pick | null } = {};
    draw(ff, games, seen.current).then((r) => { box.r = r.pick; setTried(r.tried); }, () => { box.r = null; });
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const shift = (next: L.Game) => { strip = [...strip.slice(1), next]; setReel(strip); };
    // Défilement rapide tant que le tirage cherche (au moins 1 s)…
    for (let step = 0; step < 14 || box.r === undefined; step++) {
      await sleep(70);
      if (id !== run.current) return;
      shift(rnd());
    }
    if (!box.r) { setState("none"); return; }
    // … puis cinq crans de plus en plus lents : le jeu tiré entre au 3e et s'arrête au centre.
    const won = box.r;
    avoid = won.g.appid;
    // Le gagnant ne doit pas déjà être visible quand il entre par la droite.
    strip = strip.map((x) => (x.appid === avoid ? rnd() : x));
    for (const [k, ms] of [100, 150, 210, 280, 360].entries()) {
      await sleep(ms);
      if (id !== run.current) return;
      shift(k === 2 ? won.g : rnd());
    }
    seen.current.add(won.g.appid);
    setPick(won);
    if (!won.tier) loadTier(won.g.appid, won.g.name, won.g.raw?.app_type !== SHORTCUT_TYPE)
      .then((v) => { if (id === run.current && v?.tier) setPick({ ...won, tier: v.tier }); }).catch(() => undefined);
    setState("done");
  };
  useEffect(() => { roll(); return () => { clearDebounce(); run.current++; }; }, []);
  // Focus de départ sur « Jouer », comme l'annonce son rond A (Y relance de partout) ; pendant le tirage il ne fait
  // rien. Steam le pose d'abord sur le premier élément de la fenêtre (la source), d'où les réessais.
  const btns = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const rollOnce = useOnce(() => roll());
  useEffect(() => {
    const ids = [60, 250, 600].map((ms) => setTimeout(() => {
      if (isHovering() || (window as any).FocusNavController?.NavigationSourceSupportsFocus?.Value === false) return;
      const el = btns.current?.querySelector<HTMLElement>(".kp-dice-play");
      const active = el?.ownerDocument.activeElement as HTMLElement | null;
      if (el && (!active || !active.closest(".kp-dice-btns,.kp-dice-set:not(.kp-dice-src),.kp-dice-pane"))) el.focus();
    }, ms));
    return () => ids.forEach(clearTimeout);
  }, []);

  // Mise à jour immédiate du nombre de jeux possibles ; la roulette attend 450 ms pour éviter
  // plusieurs salves réseau quand on coche plusieurs filtres à la suite.
  const change = (next: Filters) => {
    setF(next);
    save(next);
    setCount(pool(next).length);
    clearDebounce();
    debounceRef.current = window.setTimeout(() => { debounceRef.current = null; roll(next); }, 450);
  };
  const close = () => { clearDebounce(); onClose(); closeModal?.(); };
  // Panneau ouvert : la sélection va sur le choix actuel. Refermé (choix fait, B ou gâchette) : elle revient sur son réglage.
  useEffect(() => {
    if (!pane || isHovering()) return;
    const id = window.setTimeout(() => {
      const el = paneRef.current;
      (el?.querySelector<HTMLElement>(".kp-dice-cell.on") ?? el?.querySelector<HTMLElement>(".kp-dice-cell"))?.focus();
    }, 30);
    return () => window.clearTimeout(id);
  }, [pane]);
  const closePane = () => {
    if (!pane) return;
    const was = pane;
    setPane(null);
    window.setTimeout(() => bar.current?.querySelector<HTMLElement>(`.kp-dice-set-${was}`)?.focus(), 20);
  };
  // B ferme d'abord le réglage ouvert, avant de fermer la fenêtre.
  const cancel = () => { if (pane) closePane(); else close(); };
  const g = pick?.g;
  const deck = g ? deckOf(g) : 0;
  const installed = g ? isInstalled(g) : true;
  const activeScope = scopes.find((s) => s.id === f.scope) ?? scopes[0];
  const stepScope = (dir: -1 | 1) => {
    if (scopes.length <= 1) return;
    const i = (scopes.findIndex((s) => s.id === activeScope.id) + dir + scopes.length) % scopes.length;
    closePane();
    change({ ...f, scope: scopes[i].id });
  };
  const onTrig = (evt: any) => {
    const b = evt?.detail?.button;
    if (scopes.length > 1 && (b === 7 || b === 8)) {
      evt?.preventDefault?.(); evt?.stopPropagation?.();
      stepScope(b === 8 ? 1 : -1);
    }
  };

  const fan = useMemo(() => {
    const src = pool({ ...f, played: "all", deck: false, installed: false });
    const out: L.Game[] = [];
    for (let k = 0; k < 24 && out.length < Math.min(6, src.length); k++) {
      const x = src[Math.floor(Math.random() * src.length)];
      if (!out.includes(x) && L.verticalImage(x)) out.push(x);
    }
    return out;
  }, [f.scope]);
  const flags = FLAGS.filter(([k]) => f[k]);
  // « Jamais lancés » ou un nombre à quatre chiffres : marges resserrées, pour garder le nom de la source entier.
  const tight = f.played !== "all" || count >= 1000;
  const pickOne = (next: Partial<Filters>, same: boolean) => { closePane(); if (!same) change({ ...f, ...next }); };

  const Setting = (id: Pane, icon: ReactNode, lab: string, val: string) => (
    <Press className={`kp-dice-set kp-dice-set-${id} ${id === "scope" ? "kp-dice-src" : ""} ${pane === id ? "on" : ""}`}
      onPress={() => (pane === id ? closePane() : setPane(id))} okLabel={pane === id ? t("Fermer") : t("Choisir")}
      label={id === "scope" ? t("Source : {s}", { s: val }) : `${lab}, ${val}`}>
      {icon}
      <span className="kp-dice-set-txt"><small>{lab}</small><b>{val}</b></span>
      {id === "scope" && <span className="kp-dice-caret" aria-hidden="true"><KIcon n={pane === id ? "chevron-haut" : "chevron-bas"} size={15} /></span>}
    </Press>
  );
  const Cell = (key: string, on: boolean, run: () => void, body: ReactNode, box = false) => (
    <Press key={key} className={`kp-dice-cell ${on ? "on" : ""} ${box ? "kp-dice-box" : ""}`} onPress={run}
      role={box ? "checkbox" : "radio"} ariaChecked={on}>{body}</Press>
  );
  const scopeCell = (s: Scope) => Cell(s.id, f.scope === s.id, () => pickOne({ scope: s.id }, f.scope === s.id),
    <><ScopeIcon s={s} /><span className="kp-dice-cell-name">{s.label}</span><small>{s.count.toLocaleString(locale)}</small></>);
  const colls = scopes.filter((s) => !s.id.startsWith("cons:"));
  const cons = scopes.filter((s) => s.id.startsWith("cons:"));

  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={cancel} closeModal={close} modalClassName="kp-dice-modal">
      <Focusable className="kp-dice" flow-children="column" noFocusRing onButtonDown={onTrig}
        onOptionsButton={() => { closePane(); roll(); }} onOptionsActionDescription={t("Relancer")}
        /* Un seul texte pour les deux gâchettes, sinon le pied de page passe sur deux lignes en Portable. */
        {...((scopes.length > 1 ? { actionDescriptionMap: { 7: "\u00a0", 8: t("Changer de source") } } : {}) as any)}>
        <div className="kp-dice-head">
          <span className="kp-dice-title"><span className="kp-dice-ic"><I.IcDice size={24} /></span>{t("Je joue à quoi ce soir ?")}</span>
          <span className="kp-dice-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span>
        </div>
        <Focusable ref={bar} className={`kp-dice-bar ${tight ? "kp-dice-tight" : ""}`} flow-children="row" noFocusRing>
          {scopes.length > 1 && (<>
            <Glyph b="lt" cls="kp-gl kp-trig kp-dice-trig" onClick={() => stepScope(-1)} />
            {Setting("scope", <Fan key={f.scope} games={fan} s={activeScope} />, t("Je pioche dans"), activeScope.id === "all" ? t("Bibliothèque") : activeScope.label)}
            <Glyph b="rt" cls="kp-gl kp-trig kp-dice-trig" onClick={() => stepScope(1)} />
            <i className="kp-dice-sep" />
          </>)}
          {Setting("time", <I.IcClock size={21} />, t("Temps"), TIMES.find(([v]) => v === f.time)?.[1] ?? "")}
          <i className="kp-dice-sep" />
          {Setting("played", <I.IcPad size={21} />, t("Jeux"), PLAYEDS.find(([v]) => v === f.played)?.[1] ?? "")}
          <i className="kp-dice-sep" />
          {Setting("opts", <KIcon n="proprietes" size={21} />, t("Options"), !flags.length ? t("Aucune") : flags[0][1] + (flags.length > 1 ? ` +${flags.length - 1}` : ""))}
          <span className="kp-dice-count"><b>{count.toLocaleString(locale)}</b><span>{tn(count, "jeu possible", "jeux possibles")}</span></span>
        </Focusable>
        {pane === "scope" && (
          <div ref={paneRef} className="kp-dice-pane kp-dice-pane-src">
            <span className="kp-dice-lab">{t("Tes collections")}</span>
            <Focusable className="kp-dice-cells" flow-children="grid" noFocusRing>{colls.map(scopeCell)}</Focusable>
            {cons.length > 0 && (<>
              <span className="kp-dice-lab kp-dice-lab2">{t("Par console")}</span>
              <Focusable className="kp-dice-cells" flow-children="grid" noFocusRing>{cons.map(scopeCell)}</Focusable>
            </>)}
          </div>
        )}
        {pane && pane !== "scope" && (
          <div ref={paneRef} className="kp-dice-pane">
            <Focusable className={`kp-dice-cells kp-dice-n${pane === "played" ? 3 : 4}`} flow-children="row" noFocusRing>
              {pane === "time" && TIMES.map(([v, l]) => Cell(v, f.time === v, () => pickOne({ time: v }, f.time === v), l))}
              {pane === "played" && PLAYEDS.map(([v, l]) => Cell(v, f.played === v, () => pickOne({ played: v }, f.played === v), l))}
              {pane === "opts" && FLAGS.map(([k, l]) => Cell(k, f[k], () => change({ ...f, [k]: !f[k] }), <><i>{f[k] ? <I.IcCheck size={12} /> : null}</i>{l}</>, true))}
            </Focusable>
          </div>
        )}
        {pane !== "scope" && (<>
        <div className={`kp-dice-reel ${state === "spin" ? "spin" : state === "none" ? "none" : ""}`}>
          {[0, 1, 2, 3, 4].map((i) => <Cover key={i} g={reel[i]} cls={`s${i}`} />)}
        </div>
        <div className="kp-dice-band">
          <div className="kp-dice-info">
            {state === "none" ? <p className="kp-dice-none">{noneText(f, count, tried)}</p> : (<>
              <div className="kp-dice-game">{g ? g.name : t("Tirage…")}</div>
              <div className="kp-dice-tags">
                {g && !installed && <span className="kp-dice-tag kp-dice-tag-warn">{t("Non installé")}</span>}
                {g && deck > 0 && <span className="kp-dice-tag"><i style={{ background: deck === 3 ? "#3FD07A" : deck === 2 ? "#FFC531" : "#8A8499" }} />{deck === 3 ? t("Vérifié sur Deck") : deck === 2 ? t("Jouable sur Deck") : t("Non pris en charge sur Deck")}</span>}
                {g && pick?.tier && <span className="kp-dice-tag"><i className={`kp-pdb-${pick.tier}`} style={{ background: "linear-gradient(135deg,var(--c1),var(--c2))" }} />ProtonDB · {TIERS[pick.tier]}</span>}
                {g && pick?.h ? <span className="kp-dice-tag"><I.IcHourglass size={13} />{t("~{n} h pour l'histoire", { n: dec(Math.round(pick.h * 2) / 2) })}</span> : null}
              </div>
            </>)}
          </div>
          <Focusable ref={btns} className="kp-dice-btns" flow-children="row" noFocusRing>
            <Press className="kp-tab kp-big kp-green kp-dice-play" preferred style={g ? undefined : { opacity: 0.42 }} onPress={() => { if (g) { close(); if (installed) L.playGame(g); else openGame(g.appid); } }}>
              <Glyph b="confirm" />{g && installed && L.downloadOf(g.appid) ? L.downloadText(L.downloadOf(g.appid)!) : installed ? t("Jouer") : t("Installer")}
            </Press>
            <Focusable className="kp-tab kp-big" onActivate={rollOnce} onClick={rollOnce} onMouseEnter={hoverIn} onMouseLeave={hoverOut} noFocusRing><Glyph b="top" />{t("Relancer")}</Focusable>
            <Press className="kp-tab kp-big kp-dice-round" style={g ? undefined : { opacity: 0.42 }} label={t("Détails")} onPress={() => { if (g) { close(); openGame(g.appid); } }}><I.IcInfo size={20} /></Press>
          </Focusable>
        </div>
        </>)}
      </Focusable>
    </ModalRoot>
  );
};

export const openDice = () => {
  openModal("fenêtre dé", (close) => <DiceModal onClose={close} />);
};
