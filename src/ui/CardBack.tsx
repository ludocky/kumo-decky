// Dos d'une jaquette de l'Accueil TV (maquette AN1) : X retourne la carte sur place et montre sept infos en trois
// catégories (ton temps, tes succès, le jeu). X, B ou un autre jeu la remettent. Rien n'est lu avant le premier X ;
// une info inconnue n'est pas affichée, et une catégorie vide disparaît.
import { callable } from "@decky/api";
import { FC, ReactNode, useEffect, useRef, useState } from "react";
import { dec, locale, minutesText, pctSign, t } from "../i18n";
import * as L from "../library";
import { achPct, achRarity } from "../rarity";
import { emuInfo, romFile } from "../stores";
import { IconId, KIcon } from "./iconset";

/* eslint-disable @typescript-eslint/no-explicit-any */
const SHORTCUT_TYPE = 1073741824;
const lifeGet = callable<[appid: number, name: string, other: number, console: string], { items?: { main: number }[]; pick?: number }>("life_get");
const ratingGet = callable<[appid: number, name: string, console: string, rom: string], { ss?: number; igdb?: number }>("rating_get");
const raGame = callable<[appid: number, name: string, account: string, other: number], { total?: number; earned?: number; list?: { done: boolean; pct: number | null }[] }>("ra_game");

interface Ach { done: number; total: number; rare: number | null }
interface Info { ach?: Ach | null; note?: string | null; life?: number | null } // undefined : en cours de lecture ; null : inconnu
type Part = keyof Info;

// Le pourcentage du plus rare des succès débloqués.
export const rarest = (pcts: (number | null)[]): number | null => {
  const l = pcts.filter((x): x is number => typeof x === "number" && x > 0);
  return l.length ? Math.min(...l) : null;
};
// « 2 742 h » : au-delà de 10 h, des heures entières avec les milliers séparés.
export const bigHours = (min: number): string => (min < 600 ? minutesText(min) : `${new Intl.NumberFormat(locale).format(Math.round(min / 60)).replace(/\u202f/g, "\u00a0")} h`); // l'espace fine d'Intl collait les chiffres

async function readAch(g: L.Game, account: () => string): Promise<Ach | null> {
  if (g.raw?.app_type === SHORTCUT_TYPE) {
    if (!emuInfo(g.raw)) return null; // Epic, GOG… : pas de succès lisibles
    const r = await raGame(g.appid, g.name, account(), 0);
    return r?.total ? { done: r.earned ?? 0, total: r.total, rare: rarest((r.list ?? []).filter((x) => x.done).map((x) => x.pct)) } : null;
  }
  let r = await (window as any).SteamClient?.Apps?.GetMyAchievementsForApp?.(String(g.appid));
  if (typeof r === "string") r = JSON.parse(r);
  if (r?.result !== 1) throw new Error("succès illisibles");
  const list: any[] = r.data?.rgAchievements ?? [];
  if (!list.length) return null;
  const done = list.filter((x) => x.bAchieved);
  const pcts = done.length ? await achRarity(g.appid) : {};
  return { done: done.length, total: list.length, rare: rarest(done.map((x) => achPct(pcts, x))) };
}

// Gardé pendant la session ; relu quand le jeu a été relancé (temps de jeu changé). Une lecture ratée est refaite.
const seen = new Map<string, Info>();
function useInfo(g: L.Game, account: () => string): Info {
  const key = `${g.appid}:${g.minutes}`;
  const [, bump] = useState(0);
  const failed = useRef<Info>({});
  useEffect(() => {
    let on = true;
    const got: Info = seen.get(key) ?? {};
    seen.set(key, got);
    failed.current = {};
    const emu = emuInfo(g.raw)?.id ?? "";
    const read = <K extends Part>(k: K, p: () => Promise<Info[K]>) => {
      if (got[k] !== undefined) return;
      p().then((v) => { got[k] = v; }).catch(() => { failed.current[k] = null as any; }).finally(() => { if (on) bump((n) => n + 1); });
    };
    read("ach", () => readAch(g, account));
    read("note", async () => {
      const r = await ratingGet(g.appid, g.name, emu, emu ? romFile(g.appid) : "");
      return r?.igdb ? `${r.igdb} / 100` : r?.ss ? `${r.ss} / 20` : null;
    });
    read("life", async () => {
      const r = await lifeGet(g.appid, g.name, 0, emu);
      return r?.items?.[r.pick ?? 0]?.main || null;
    });
    return () => { on = false; };
  }, [key]);
  return { ...failed.current, ...seen.get(key) };
}

const Row: FC<{ ic: IconId; label: string; value: ReactNode }> = ({ ic, label, value }) => (
  <span className="kp-cb-row"><i><KIcon n={ic} /></i><span>{label}</span><b>{value}</b></span>
);
const Cat: FC<{ c: string; title: string; children: ReactNode[] }> = ({ c, title, children }) => {
  const rows = children.filter(Boolean);
  return rows.length ? <span className={`kp-cb-cat kp-cb-${c}`}><span className="kp-cb-t">{title}</span>{rows}</span> : null;
};

const Back: FC<{ g: L.Game; account: () => string }> = ({ g, account }) => {
  const { ach, note, life } = useInfo(g, account);
  const recent = Number(g.raw?.minutes_playtime_last_two_weeks) || 0;
  const size = Number(g.raw?.size_on_disk) || Number(L.details(g.appid)?.lDiskUsageBytes) || 0;
  const wait = "…";
  return (
    <div className="kp-cb"><div className="kp-cb-in">
      <Cat c="sun" title={t("Ton temps")}>{[
        g.minutes > 0 && <Row key="t" ic="temps" label={t("Temps de jeu")} value={bigHours(g.minutes)} />,
        recent > 0 && <Row key="r" ic="eclair" label={t("2 semaines")} value={bigHours(recent)} />,
      ]}</Cat>
      <Cat c="pink" title={t("Tes succès")}>{[
        ach !== null && <Row key="a" ic="trophee" label={t("Débloqués")} value={ach ? `${ach.done} / ${ach.total}` : wait} />,
        !!ach?.rare && <Row key="p" ic="favori" label={t("Le plus rare")} value={pctSign(dec(ach.rare))} />,
      ]}</Cat>
      <Cat c="mint" title={t("Le jeu")}>{[
        note !== null && <Row key="n" ic="note" label={t("Note")} value={note ?? wait} />,
        life !== null && <Row key="l" ic="duree" label={t("Durée de vie")} value={life ? bigHours(life * 60) : wait} />,
        size > 0 && <Row key="s" ic="stockage" label={t("Taille")} value={L.sizeText(size)} />,
      ]}</Cat>
    </div></div>
  );
};

// 0 : jaquette seule ; 1 : le dos est posé derrière (avant et après le demi-tour) ; 2 : carte retournée.
const TURN = 560;
export function useCardFlip(g: L.Game, enabled: boolean, account: () => string): { cls: string; pad?: Record<string, unknown>; back: ReactNode } {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const timer = useRef(0);
  const go = (next: 1 | 2, then: 0 | 2, ms: number) => {
    window.clearTimeout(timer.current);
    setStep(next);
    timer.current = window.setTimeout(() => setStep(then), ms);
  };
  const open = () => go(1, 2, 40); // le dos s'affiche d'abord de dos, puis tourne
  const close = () => { if (step) go(1, 0, TURN); };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (!enabled) return { cls: "", back: null };
  return {
    cls: step ? ` kp-flipping${step === 2 ? " kp-flipped" : ""}` : "",
    pad: {
      onSecondaryButton: () => (step === 2 ? close() : open()),
      onSecondaryActionDescription: t("Retourner"),
      onGamepadBlur: close,
      ...(step === 2 ? { onCancel: () => { close(); return true; }, onCancelActionDescription: t("Retour") } : {}),
    },
    back: step ? <Back g={g} account={account} /> : null,
  };
}
