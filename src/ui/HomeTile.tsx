// Tuile libre de l'accueil TV (maquette AO2) : deux infos de même taille, et d'autres paires avec LT / RT. Première
// paire : joueurs en ligne et jeu offert par Epic. Chaque moitié se sélectionne et A ouvre ce qu'elle montre.
// Rien n'est lu pour une paire tant qu'elle n'est pas affichée.
import { callable } from "@decky/api";
import { Focusable } from "@decky/ui";
import { FC, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { cachedAchievements, refreshAchievements } from "../achStats";
import { locale, pctSign, t } from "../i18n";
import * as L from "../library";
import { achPct, achRarity } from "../rarity";
import * as S from "../steam";
import { emuInfo, installedOverride, STORES } from "../stores";
import { isLauncherApp } from "./Dice";
import { Glyph } from "./glyphs";
import { openHunt } from "./Hunt";
import { IconId, KIcon } from "./iconset";
import { Img } from "./Img";
import { Marquee, openGame, Press } from "./Pages";
import { useSources } from "./Portable";

/* eslint-disable @typescript-eslint/no-explicit-any */
const GAME_TYPE = 1;
const DAY = 86400;
interface Free { title: string; url: string; end: number }
const epicFree = callable<[fr: boolean], Free[] | null>("epic_free");
const playersNow = callable<[appid: number], number>("players_now");
const big = (n: number) => new Intl.NumberFormat(locale).format(n).replace(/\u202f/g, "\u00a0");

// ---------- Choix des jeux (sans réseau) ----------
// Numéro du jour, à l'heure locale : les tirages « du jour » restent les mêmes jusqu'à minuit.
export const dayNumber = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
// Jeu du jour : même jeu toute la journée, ordre stable, et pas le voisin de la veille.
export const ofDay = <T extends { appid: number }>(list: T[], day = dayNumber(), salt = 0): T | null =>
  list.length ? [...list].sort((a, b) => a.appid - b.appid)[(((day + salt) * 2654435761) >>> 0) % list.length] : null;
// « Ton jeu » : le jeu Steam le plus joué ces deux dernières semaines, sinon le dernier lancé.
export function mainGame(games: L.Game[]): L.Game | null {
  const two = (g: L.Game) => Number(g.raw?.minutes_playtime_last_two_weeks) || 0;
  const l = games.filter((g) => g.raw?.app_type === GAME_TYPE && g.lastPlayed > 0);
  return l.sort((a, b) => two(b) - two(a) || b.lastPlayed - a.lastPlayed)[0] ?? null;
}
// Jeu délaissé : installé, déjà bien joué, pas lancé depuis 4 mois ; à défaut, un jeu désinstallé.
export function forgotten(games: L.Game[], now = Date.now() / 1000): L.Game[] {
  const l = games.filter((g) => g.minutes >= 30 && g.lastPlayed > 0 && now - g.lastPlayed > 120 * DAY && !isLauncherApp(g));
  const inst = l.filter((g) => installedOverride(g.appid) ?? g.installed);
  return inst.length ? inst : l;
}
const CAPS = [10, 25, 50, 100, 250, 500, 1000, 2000, 3000, 5000, 10000];
export interface Cap { g: L.Game; hours: number; cap: number }
// Prochain cap d'heures : le jeu récent le plus près du sien, s'il reste moins de 30 h.
export function nextCap(games: L.Game[], now = Date.now() / 1000): Cap | null {
  return games.filter((g) => g.minutes >= 300 && now - g.lastPlayed < 90 * DAY && !isLauncherApp(g))
    .map((g) => ({ g, hours: g.minutes / 60, cap: CAPS.find((c) => c > g.minutes / 60) ?? 0 }))
    .filter((x) => x.cap > 0 && x.cap - x.hours <= 30).sort((a, b) => b.hours / b.cap - a.hours / a.cap)[0] ?? null;
}
// Jeu presque fini à 100 % : le moins de succès restants, avec au moins 70 % débloqués.
export function almostDone(by: Record<string, [number, number]>): { appid: number; done: number; total: number } | null {
  return Object.entries(by).map(([id, [done, total]]) => ({ appid: Number(id), done, total }))
    .filter((x) => x.total >= 5 && x.done < x.total && x.done / x.total >= 0.7)
    .sort((a, b) => a.total - a.done - (b.total - b.done) || b.done / b.total - a.done / a.total)[0] ?? null;
}
// Disque où Steam installe les jeux (la carte SD si elle a été choisie), sinon le premier branché.
export interface Disk { free: number; total: number }
export function diskOf(folders: any[] | null | undefined): Disk | null {
  const l = (folders ?? []).filter((f) => f?.bIsMounted !== false && Number(f?.nCapacity) > 0);
  const f = l.find((x) => x.bIsDefaultFolder) ?? l[0];
  return f ? { free: Math.max(0, Number(f.nFreeSpace) || 0), total: Number(f.nCapacity) } : null;
}
// Moins de 15 % de libre : orange ; moins de 5 % : rouge.
export const diskColor = (d: Disk) => (d.free / d.total < 0.05 ? "red" : d.free / d.total < 0.15 ? "orange" : "lav");
// « jusqu'à 17 h » le jour même, sinon « jusqu'au 8 janv. ».
export function until(end: number, now = new Date()): string {
  const d = new Date(end * 1000);
  if (dayNumber(d) !== dayNumber(now)) return t("jusqu'au {d}", { d: d.toLocaleDateString(locale, { day: "numeric", month: "short" }) });
  const m = d.getMinutes();
  return t("jusqu'à {h}", { h: locale === "fr-FR" ? `${d.getHours()} h${m ? ` ${String(m).padStart(2, "0")}` : ""}` : d.toLocaleTimeString(locale, { hour: "numeric", minute: m ? "2-digit" : undefined }) });
}

// ---------- Une moitié ----------
type Act = (run: (() => void) | null) => void; // ce qu'ouvre A, connu une fois l'info lue
const Half: FC<{ ic: IconId; c: string; title: string; vis?: ReactNode; value?: ReactNode; size?: number; sub?: ReactNode; none?: boolean }> = ({ ic, c, title, vis, value, size = 16, sub, none }) => (
  <span className={`kp-ht-in kp-ht-${c}`}>
    <span className="kp-ht-t"><KIcon n={ic} />{title}</span>
    {none ? <span className="kp-ht-none">{t("Rien pour l'instant")}</span> : (
      <span className="kp-ht-b">
        <span className="kp-ht-vis">{vis}</span>
        <span className="kp-ht-txt"><b style={{ "--s": size } as any}>{value}</b>{sub && <span>{sub}</span>}</span>
      </span>
    )}
  </span>
);
// Titre : sur deux lignes s'il y tient, sinon sur une seule qui défile.
const Title: FC<{ text: string }> = ({ text }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || long) return;
    let on = true;
    const check = () => { if (on && el.scrollHeight - el.clientHeight > 2) setLong(true); };
    check();
    el.ownerDocument.fonts?.ready.then(check); // largeur juste une fois la police chargée
    const ro = new (el.ownerDocument.defaultView as any).ResizeObserver(check);
    ro.observe(el);
    return () => { on = false; ro.disconnect(); };
  }, [long]);
  return long ? <Marquee className="kp-ht-mq" text={text} /> : <span className="kp-ht-2l" ref={ref}>{text}</span>;
};
const Art: FC<{ g: L.Game }> = ({ g }) => <Img className="kp-ht-art" src={L.verticalImage(g) ?? ""} alt="" />;
const Ring: FC<{ v: number; children: ReactNode }> = ({ v, children }) => (
  <span className="kp-ht-ring">
    <svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="22" /><circle cx="26" cy="26" r="22" style={{ strokeDasharray: `${(138.2 * Math.min(1, v)).toFixed(1)} 138.2` }} /></svg>
    <i>{children}</i>
  </span>
);

const Online: FC<{ act: Act }> = ({ act }) => {
  const g = mainGame(L.recentGames(60));
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    if (!g) return;
    let on = true;
    const read = () => { playersNow(g.appid).then((x) => on && setN(x || 0)).catch(() => on && setN((o) => o ?? 0)); };
    read();
    const id = window.setInterval(read, 300000);
    return () => { on = false; window.clearInterval(id); };
  }, [g?.appid]);
  act(g ? () => openGame(g.appid) : null);
  return <Half ic="joueurs" c="mint" title={t("En ligne")} none={!g || n === 0} vis={g && <Art g={g} />} size={21} value={n ? big(n) : "…"} sub={t("joueurs en ce moment")} />;
};

const EpicLogo: FC = () => <svg className="kp-ht-epic" viewBox="0 0 24 24" role="img" aria-label="Epic Games"><path d={STORES.epic.path} /></svg>;
const Epic: FC<{ act: Act }> = ({ act }) => {
  const [l, setL] = useState<Free[] | null>(null);
  useEffect(() => {
    let on = true;
    const read = () => { epicFree(locale === "fr-FR").then((x) => on && setL((o) => x ?? o ?? [])).catch(() => on && setL((o) => o ?? [])); };
    read();
    const id = window.setInterval(read, 600000); // offre finie pendant que l'accueil est affiché
    return () => { on = false; window.clearInterval(id); };
  }, []);
  const f = l?.[0];
  act(f ? () => S.openExternal(l!.length > 1 ? f.url.replace(/\/p\/.*$/, "/free-games") : f.url) : null);
  return <Half ic="etiquette" c="lav" title={t("Gratuit chez Epic")} none={l?.length === 0} vis={<EpicLogo />} size={13} value={f ? <Title key={f.title} text={f.title} /> : "…"}
    sub={f ? (l!.length > 1 ? t("+ {n} · {d}", { n: l!.length - 1, d: until(f.end) }) : until(f.end)) : ""} />;
};

interface Next { g: L.Game; name: string; img: string; pct: number | null }
async function readNext(): Promise<Next | null> {
  for (const g of L.recentGames(60).filter((x) => x.raw?.app_type === GAME_TYPE).slice(0, 5)) {
    let r = await (window as any).SteamClient?.Apps?.GetMyAchievementsForApp?.(String(g.appid));
    if (typeof r === "string") r = JSON.parse(r);
    const left: any[] = (r?.data?.rgAchievements ?? []).filter((x: any) => !x.bAchieved && !x.bHidden);
    if (!left.length) continue;
    const rar = await achRarity(g.appid);
    const x = left.map((a) => ({ a, p: achPct(rar, a) })).sort((a, b) => (b.p ?? 0) - (a.p ?? 0))[0];
    return { g, name: x.a.strName ?? "", img: x.a.strImage ?? "", pct: x.p };
  }
  return null;
}
const NextAch: FC<{ act: Act }> = ({ act }) => {
  const [n, setN] = useState<Next | null | undefined>(undefined);
  useEffect(() => {
    let on = true;
    readNext().then((x) => on && setN(x)).catch(() => on && setN(null));
    return () => { on = false; };
  }, []);
  act(n ? () => openHunt(n.g) : null);
  return <Half ic="trophee" c="pink" title={t("Prochain succès")} none={n === null} vis={n && <Img className="kp-ht-ach" src={n.img} alt="" />} size={14}
    value={n ? <Title key={n.name} text={n.name} /> : "…"} sub={n ? (n.pct ? t("{p} des joueurs", { p: pctSign(Math.max(1, Math.round(n.pct))) }) : n.g.name) : ""} />;
};
const Almost: FC<{ act: Act }> = ({ act }) => {
  const [by, setBy] = useState(() => cachedAchievements()?.byApp ?? null);
  useEffect(() => {
    let on = true;
    refreshAchievements((s) => on && setBy(s.byApp)).then((s) => on && setBy(s.byApp)).catch(() => on && setBy((o) => o ?? {}));
    return () => { on = false; };
  }, []);
  const x = by && almostDone(by);
  const g = x ? L.gameById(x.appid) : null;
  act(g ? () => openHunt(g) : null);
  const left = x ? x.total - x.done : 0;
  return <Half ic="favori" c="sun" title={t("Presque fini")} none={!!by && !g} vis={x && <Ring v={x.done / x.total}>{x.total < 100 ? `${x.done}/${x.total}` : left}</Ring>}
    value={!x ? "…" : left === 1 ? t("Plus qu'un !") : t("Plus que {n}", { n: left })} sub={g && <Title key={g.name} text={g.name} />} />;
};

const Retro: FC<{ act: Act; info: Infos }> = ({ act, info }) => {
  const g = info.retro!;
  act(() => openGame(g.appid));
  return <Half ic="console-emulation" c="orange" title={t("Rétro du jour")} vis={<Art g={g} />} size={14} value={<Title key={g.name} text={g.name} />} sub={emuInfo(g.raw)?.console ?? ""} />;
};
const Remember: FC<{ act: Act; info: Infos }> = ({ act, info }) => {
  const g = info.old!;
  act(() => openGame(g.appid));
  const months = Math.floor((Date.now() / 1000 - g.lastPlayed) / (30.44 * DAY)), y = Math.floor(months / 12);
  return <Half ic="temps" c="sky" title={t("Tu te souviens ?")} vis={<Art g={g} />} size={14} value={<Title key={g.name} text={g.name} />}
    sub={y > 1 ? t("{n} ans sans y jouer", { n: y }) : y === 1 ? t("1 an sans y jouer") : t("{n} mois sans y jouer", { n: Math.max(4, months) })} />;
};
const DiskSpace: FC<{ act: Act }> = ({ act }) => {
  const [d, setD] = useState<Disk | null | undefined>(undefined);
  useEffect(() => {
    let on = true;
    const read = async () => {
      try { const x = diskOf(await (window as any).SteamClient.InstallFolder.GetInstallFolders()); if (on) setD(x); }
      catch { if (on) setD((o) => o ?? null); }
    };
    read();
    const id = window.setInterval(read, 60000); // téléchargement ou désinstallation pendant que l'accueil est affiché
    return () => { on = false; window.clearInterval(id); };
  }, []);
  act(() => S.navigate("/settings/storage"));
  const go = (b: number) => big(Math.round(b / 1e9));
  return <Half ic="stockage" c={d ? diskColor(d) : "lav"} title={t("Espace disque")} none={d === null} vis={d && <Ring v={1 - d.free / d.total}>{pctSign(Math.round((1 - d.free / d.total) * 100))}</Ring>}
    size={20} value={d ? t("{n} Go", { n: go(d.free) }) : "…"} sub={d ? t("libres sur {n} Go", { n: go(d.total) }) : ""} />;
};
const NextCap: FC<{ act: Act; info: Infos }> = ({ act, info }) => {
  const { g, hours, cap } = info.cap!;
  act(() => openGame(g.appid));
  return <Half ic="duree" c="mint" title={t("Prochain cap")} vis={<Ring v={hours / cap}>{Math.floor(hours)} h</Ring>} size={20} value={`${big(cap)} h`}
    sub={<><Marquee className="kp-ht-mq" text={g.name} />{t("encore {n} h", { n: Math.max(1, Math.ceil(cap - hours)) })}</>} />;
};

// ---------- La tuile ----------
interface Infos { retro: L.Game | null; old: L.Game | null; cap: Cap | null; steam: boolean }
type HalfDef = { id: string; ok: string; C: FC<{ act: Act; info: Infos }> };
// Une info qui n'aurait rien à montrer (pas de jeu émulé, aucun jeu délaissé…) laisse sa place à la suivante.
export function pairs<T>(list: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i + 1 < list.length; i += 2) out.push(list.slice(i, i + 2));
  return out;
}
let lastPage = 0; // paire affichée, gardée en revenant d'une fiche
export const HomeTile: FC = () => {
  const src = useSources();
  const [page, setPage] = useState(lastPage);
  const day = dayNumber();
  const info = useMemo<Infos>(() => {
    const all = L.shelfGames("all", "alpha").filter((g) => !isLauncherApp(g));
    return {
      retro: ofDay(all.filter((g) => emuInfo(g.raw)), day), old: ofDay(forgotten(all), day), cap: nextCap(all),
      steam: all.some((g) => g.raw?.app_type === GAME_TYPE && g.minutes > 0),
    };
  }, [src, day]);
  const list = useMemo<HalfDef[][]>(() => pairs([
    info.steam && { id: "online", ok: t("Fiche du jeu"), C: Online },
    { id: "epic", ok: t("Voir chez Epic"), C: Epic },
    info.steam && { id: "next", ok: t("Succès"), C: NextAch },
    info.steam && { id: "almost", ok: t("Succès"), C: Almost },
    info.retro && { id: "retro", ok: t("Fiche du jeu"), C: Retro },
    info.old && { id: "old", ok: t("Fiche du jeu"), C: Remember },
    { id: "disk", ok: t("Stockage"), C: DiskSpace },
    info.cap && { id: "cap", ok: t("Fiche du jeu"), C: NextCap },
  ].filter(Boolean) as HalfDef[]), [info]);
  const acts = useRef<((() => void) | null)[]>([]);
  if (!list.length) return <div className="kp-card kp-home-slot" aria-hidden="true" />;
  const cur = Math.min(page, list.length - 1);
  const step = (d: number) => setPage((lastPage = (cur + d + list.length) % list.length));
  const onButtonDown = (evt: any) => {
    const b = evt?.detail?.button;
    if (b !== 7 && b !== 8) return; // 7 = LT, 8 = RT
    const n = cur + (b === 8 ? 1 : -1);
    if (n < 0 || n >= list.length) return; // plus de paire de ce côté : la page passe à la tuile voisine (stepHome)
    evt?.preventDefault?.(); evt?.stopPropagation?.();
    step(b === 8 ? 1 : -1);
  };
  return (
    <Focusable className="kp-card kp-home-slot kp-ht" flow-children="column" noFocusRing {...({ onButtonDown } as any)}>
      {/* Les deux cases restent les mêmes d'une paire à l'autre : la manette garde sa place. */}
      {list[cur].map(({ id, ok, C }, i) => (
        <Press key={i} className="kp-ht-half" okLabel={ok} onPress={() => acts.current[i]?.()}>
          <C key={id} act={(f) => { acts.current[i] = f; }} info={info} />
        </Press>
      ))}
      <span className="kp-ht-sep">
        {list.length > 1 && <span className="kp-ht-pager">
          <Glyph b="lt" onClick={() => step(-1)} />
          <span className="kp-ht-dots" onClick={() => step(1)}>{list.map((_, i) => <i key={i} className={i === cur ? "on" : ""} />)}</span>
          <Glyph b="rt" onClick={() => step(1)} />
        </span>}
      </span>
    </Focusable>
  );
};
