// Barre des filtres en mode TV (maquette BF1) : filtres ou consoles dans une seule barre à la couleur de la rubrique,
// puis cinq carrés d'infos sur le jeu sous la manette.
import { callable } from "@decky/api";
import { FC, ReactNode, useEffect, useState } from "react";
import { locale, t } from "../i18n";
import * as L from "../library";
import { SMART_DEFS, SmartFilter } from "../smartFilters";
import { STORES, StoreId, TUX, emuInfo, installedOverride, shortcutsReady, storeOf } from "../stores";
import { IconId, KIcon } from "./iconset";
import { Press } from "./Pages";
import { ConsoleMark } from "./Portable";
import { Ribbon } from "./Ribbon";

/* eslint-disable @typescript-eslint/no-explicit-any */
// [largeur du dessin, hauteur à l'écran, tracé] ; --tr : couleur du fond, pour les détails évidés.
const DRAW: Record<"tous" | SmartFilter | "tri", [number, number, string]> = {
  tous: [30, 21, `<g class="jq" stroke="none" fill="currentColor"><rect x="3" y="5" width="11" height="15" rx="2.6" transform="rotate(-16 9 20)" fill-opacity=".55"/><rect x="16" y="5" width="11" height="15" rx="2.6" transform="rotate(16 21 20)" fill-opacity=".55"/></g><rect x="8.7" y="1.8" width="12.6" height="18.4" rx="3.4" fill="currentColor" stroke="var(--tr)" stroke-width="2"/>`],
  unplayed: [31, 21, `<circle cx="11" cy="13" r="9.8" fill="currentColor" stroke="none"/><path d="M5.8 12.2q1.7 1.7 3.4 0M12.8 12.2q1.7 1.7 3.4 0" stroke="var(--tr)" stroke-width="2.1"/><circle cx="11" cy="17.3" r="1.8" fill="var(--tr)" stroke="none"/><path d="M22.5 2.5h6l-6 7h6" stroke-width="2.5"/>`],
  coop: [36, 21, `<path d="M21.5 5.6A7 7 0 0 1 33.5 10.5V20l-2.8-2-2.8 2-2.6-1.9"/><path d="M29.5 10.3v1.4" stroke-width="2.4"/><path d="M3 20V10.5a8 8 0 0 1 16 0V20l-2.7-2.1L13.7 20 11 17.9 8.3 20l-2.6-2.1Z" fill="currentColor" stroke-width="1.5"/><path d="M8.3 9.7v2M13.7 9.7v2" stroke="var(--tr)" stroke-width="2.8"/>`],
  short: [24, 21, `<circle cx="12" cy="12" r="10"/><path d="M12 12V5.5A6.5 6.5 0 0 1 15.25 17.63Z" fill="currentColor" stroke-width="1.5"/>`],
  tri: [24, 20, `<circle cx="12" cy="12" r="12" fill="currentColor" stroke="none"/><path d="M8.3 17.3V7M5.3 9.8l3-3 3 3M15.7 6.7V17M12.7 14.2l3 3 3-3" stroke="var(--tr)" stroke-width="2.3"/>`],
};
export const FIcon: FC<{ n: keyof typeof DRAW }> = ({ n }) => {
  const [w, h, d] = DRAW[n];
  return <svg className="kp-fi" aria-hidden="true" width={(h * w) / 24} height={h} viewBox={`0 0 ${w} 24`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: d }} />;
};
export const SteamLogo: FC = () => <svg className="kp-fi" aria-hidden="true" width={20} height={20} viewBox="0 0 24 24" fill="currentColor"><path d={STORES.steam.path} /></svg>;

interface Choice { id: string; label: string; say?: string; n: number; icon?: ReactNode }
const Bar: FC<{ items: Choice[]; on: string; cons?: boolean; onPick: (id: string) => void }> = ({ items, on, cons, onPick }) => (
  <div className={`kp-fs${cons ? " kp-fs-cons" : ""}`}>
    <Ribbon className="kp-fs-in" active={on} loop={cons} rest=".kp-lb-os .kp-lb-bt" margin={30} items={items.map(({ id, label, say, n, icon }) => ({
      id, el: (pad) => (
        <Press key={id} className={`kp-ff${on === id ? " kp-on" : ""}`} label={`${say ?? label} · ${n}`} pad={pad} onPress={() => onPick(id)}>{icon}<b>{label}</b><em>{n}</em></Press>
      ),
    }))} />
  </div>
);

// Filtres « Tous », « Jamais lancés »… de la bibliothèque et des collections.
export const SmartChips: FC<{ total: number; defs: typeof SMART_DEFS; counts: Record<SmartFilter, number>; on: SmartFilter | null; onPick: (f: SmartFilter | null) => void }> = ({ total, defs, counts, on, onPick }) => (
  <Bar on={on ?? "tous"} onPick={(k) => onPick(k === "tous" || k === on ? null : (k as SmartFilter))}
    items={[{ id: "tous", label: t("Tous"), n: total, icon: <FIcon n="tous" /> }, ...defs.map((d) => ({ id: d.k, label: d.label, n: counts[d.k], icon: <FIcon n={d.k} /> }))]} />
);
// Consoles : noms courts (PS2), la barre s'arrête avant le tri.
const shortName = (s: string) => s.replace(/^PlayStation (?=\d)/, "PS");
export const ConsoleChips: FC<{ total: number; groups: [StoreId, number][]; on: StoreId | null; onPick: (c: StoreId | null) => void }> = ({ total, groups, on, onPick }) => (
  <Bar cons on={on ?? "toutes"} onPick={(k) => onPick(k === "toutes" ? null : (k as StoreId))}
    items={[{ id: "toutes", label: t("Toutes"), n: total }, ...groups.map(([id, n]) => ({ id, label: shortName(STORES[id].label), say: STORES[id].label, n, icon: <ConsoleMark id={id} size={26} glyph={16} /> }))]} />
);

// ---------- Cinq carrés : magasin, installé ou pas, temps de jeu, dernière partie, place ----------
export const shortTime = (min: number): string => (min <= 0 ? "0 h" : min < 60 ? `${Math.round(min)} min` : `${Math.round(min / 60)} h`);
export const shortSince = (last: number, now = new Date()): string => {
  if (!last) return t("Jamais");
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
  const n = Math.max(0, day(now) - day(new Date(last * 1000)));
  return n === 0 ? t("Auj.") : n === 1 && locale.startsWith("fr") ? t("Hier") : n < 31 ? t("{n} j", { n }) : n < 365 ? t("{n} mois", { n: Math.floor(n / 30.4) }) : n < 730 ? t("1 an") : t("{n} ans", { n: Math.floor(n / 365) });
};
export const shortSize = (b: number): string => (b <= 0 ? "–" : b >= 995e6 ? t("{n} Go", { n: Math.round(b / 1e9) }) : t("{n} Mo", { n: Math.max(1, Math.round(b / 1e6)) }));

// Place du jeu : connue tout de suite s'il est installé, sinon demandée une fois la manette posée dessus.
const storeSize = callable<[appid: number], [number, boolean]>("store_size");
const sizes = new Map<number, number>();
function useSize(g: L.Game, inst: boolean): number {
  const [, bump] = useState(0);
  const disk = Number(g.raw?.size_on_disk) || Number(L.details(g.appid)?.lDiskUsageBytes) || 0;
  const known = (inst && disk) || sizes.get(g.appid);
  useEffect(() => {
    if (known !== undefined && known !== 0) return;
    if (sizes.has(g.appid)) return;
    let on = true, sub: any = null;
    const done = (n: number) => { sizes.set(g.appid, n); if (on) bump((x) => x + 1); };
    const id = window.setTimeout(() => {
      if (g.raw?.app_type === L.SHORTCUT_TYPE) {
        if (emuInfo(g.raw)) done(0);
        else storeSize(g.appid).then((r) => done(r?.[0] || 0)).catch(() => {});
        return;
      }
      try {
        sub = (window as any).SteamClient.Apps.RegisterForAppDetails(g.appid, (d: any) => {
          const n = Number(inst ? d?.lDiskUsageBytes : d?.lDiskSpaceRequiredBytes) || 0;
          if (n) { done(n); sub?.unregister?.(); sub = null; }
        });
      } catch { /* place inconnue */ }
    }, 350);
    return () => { on = false; window.clearTimeout(id); try { sub?.unregister?.(); } catch { /* déjà fermé */ } };
  }, [g.appid, inst, known]);
  return known || 0;
}

const Sq: FC<{ c: string; icon?: IconId; say: string; v?: string; children?: ReactNode }> = ({ c, icon, say, v, children }) => (
  <i className={`kp-sq kp-sq-${c}${v && v.length > 5 ? " kp-sq-lg" : ""}`} role="img" aria-label={say}>{icon ? <KIcon n={icon} size={v ? 19 : 26} /> : children}{v && <b>{v}</b>}</i>
);
const Shop: FC<{ g: L.Game }> = ({ g }) => {
  const id = storeOf(g.raw);
  const st = id ? STORES[id] : null;
  if (!st) return shortcutsReady() ? <Sq c="o" say={t("Non Steam")}><svg width={27} height={27} viewBox="0 0 24 24" fill="currentColor"><path d={TUX} fillRule="evenodd" /></svg></Sq> : <Sq c="o" say="" />;
  return <Sq c="o" say={st.label}>{st.inner ? <ConsoleMark id={id!} size={30} glyph={19} />
    : <svg width={25} height={25} viewBox={st.viewBox ?? "0 0 24 24"} fill="currentColor"><path d={st.path} fillRule={st.evenodd ? "evenodd" : undefined} /></svg>}</Sq>;
};
export const GameSquares: FC<{ g: L.Game }> = ({ g }) => {
  const inst = installedOverride(g.appid) ?? g.installed;
  const size = shortSize(useSize(g, inst));
  return (
    <span className="kp-lb-cas">
      <Shop g={g} />
      {inst ? <Sq c="e" icon="coche" say={t("Installé")} /> : <Sq c="n" icon="telechargement" say={t("Non installé")} />}
      <Sq c="t" icon="temps" v={shortTime(g.minutes)} say={L.playtimeText(g)} />
      <Sq c="d" icon="calendrier" v={shortSince(g.lastPlayed)} say={L.lastPlayedText(g)} />
      <Sq c="p" icon="stockage" v={size} say={`${t("Taille")} : ${size}`} />
    </span>
  );
};
