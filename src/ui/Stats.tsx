// Tableau de bord « Mes stats » : temps de jeu total, répartition Steam / consoles émulées,
// top des jeux les plus joués et estimation du backlog (100 % local, sans appel réseau).
import { Focusable, ModalRoot, showModal } from "@decky/ui";
import { FC, useMemo } from "react";
import { minutesText, t, tn } from "../i18n";
import * as L from "../library";
import { isUnplayed, useSmartMeta } from "../smartFilters";
import { EMU_STORES, STORES, StoreId, cleanTitle, emuInfo, installedOverride, storeOf } from "../stores";
import { Glyph } from "./glyphs";
import * as I from "./icons";
import { openGame, Press } from "./Pages";
import { ConsoleMark } from "./Portable";

const isInst = (g: L.Game) => installedOverride(g.appid) ?? g.installed;

const StatsModal: FC<{ onClose: () => void; closeModal?: () => void }> = ({ onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  const sm = useSmartMeta();
  const data = useMemo(() => {
    const all = L.shelfGames("all", "alpha");
    let totalMin = 0, installed = 0, unplayed = 0, emuCount = 0;
    let backlogHrs = 0, backlogKnown = 0;
    const byStore = new Map<StoreId | "other", number>();
    const consoles = new Set<StoreId>();
    for (const g of all) {
      totalMin += g.minutes || 0;
      if (isInst(g)) installed++;
      if (isUnplayed(g)) {
        unplayed++;
        const h = sm.life[String(g.appid >>> 0)] ?? 0;
        if (h > 0) { backlogHrs += h; backlogKnown++; }
      }
      const emu = emuInfo(g.raw);
      if (emu) {
        emuCount++;
        consoles.add(emu.id);
        byStore.set(emu.id, (byStore.get(emu.id) ?? 0) + 1);
      } else {
        const st = storeOf(g.raw) ?? "other";
        if (EMU_STORES.has(st as any)) consoles.add(st as StoreId);
        byStore.set(st, (byStore.get(st) ?? 0) + 1);
      }
    }
    const topPlayed = [...all].filter((g) => g.minutes > 0).sort((a, b) => b.minutes - a.minutes).slice(0, 6);
    const platforms = [...byStore.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);
    const favs = L.shelfGames("favorite", "alpha").length;
    return { total: all.length, totalMin, installed, unplayed, emuCount, consoleCount: consoles.size, backlogHrs: Math.round(backlogHrs), backlogKnown, topPlayed, platforms, favs };
  }, [sm]);

  const maxMin = data.topPlayed[0]?.minutes || 1;
  const maxPlat = data.platforms[0]?.[1] || 1;

  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal">
      <Focusable className="kp-stats" flow-children="column" noFocusRing>
        <div className="kp-aboutm-head">
          <span className="kp-aboutm-ic kp-stats-ic"><I.IcStats size={21} /></span>
          <div className="kp-aboutm-titles">
            <span className="kp-aboutm-title">{t("Mes stats")}</span>
            <span className="kp-aboutm-src">{t("Aperçu de ta bibliothèque")}</span>
          </div>
          <span className="kp-aboutm-hints"><span className="kp-h-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span></span>
        </div>

        <div className="kp-stats-kpis">
          <div className="kp-stats-kpi kp-sk-vio">
            <span className="kp-sk-l">{t("Bibliothèque")}</span>
            <b className="kp-sk-v">{data.total}</b>
            <span className="kp-sk-s">{t("{n} installés", { n: data.installed })} · {t("{n} favoris", { n: data.favs })}</span>
          </div>
          <div className="kp-stats-kpi kp-sk-sun">
            <span className="kp-sk-l">{t("Temps de jeu")}</span>
            <b className="kp-sk-v">{data.totalMin > 0 ? minutesText(data.totalMin) : "0 h"}</b>
            <span className="kp-sk-s">{t("{n} jamais lancés", { n: data.unplayed })}</span>
          </div>
          <div className="kp-stats-kpi kp-sk-sky">
            <span className="kp-sk-l">{t("Émulation")}</span>
            <b className="kp-sk-v">{data.emuCount}</b>
            <span className="kp-sk-s">{tn(data.consoleCount, "{n} console", "{n} consoles")}</span>
          </div>
          <div className="kp-stats-kpi kp-sk-grn">
            <span className="kp-sk-l">{t("Backlog connu")}</span>
            <b className="kp-sk-v">{data.backlogHrs > 0 ? `≈ ${data.backlogHrs} h` : "—"}</b>
            <span className="kp-sk-s">{data.backlogKnown > 0 ? tn(data.backlogKnown, "sur {n} jeu non lancé", "sur {n} jeux non lancés") : t("Ouvre des fiches pour l'estimer")}</span>
          </div>
        </div>

        <div className="kp-stats-cols">
          <Focusable className="kp-stats-box" flow-children="column" noFocusRing {...(data.topPlayed.length === 0 ? { focusable: true, autoFocus: true } as any : {})}>
            <span className="kp-stats-h">{t("Les plus joués")}</span>
            {data.topPlayed.length === 0 && <p className="kp-pickm-empty">{t("Aucun temps de jeu enregistré.")}</p>}
            {data.topPlayed.map((g, idx) => {
              const emu = emuInfo(g.raw);
              const pct = Math.max(6, Math.round((g.minutes / maxMin) * 100));
              return (
                <Press key={g.appid} className="kp-stats-row" autoFocus={idx === 0} onPress={() => { close(); openGame(g.appid); }}>
                  <span className="kp-stats-rt">
                    <b>{emu ? cleanTitle(g.name) : g.name}</b>
                    <span>{minutesText(g.minutes)}</span>
                  </span>
                  <span className="kp-stats-bar"><i style={{ width: `${pct}%` }} /></span>
                </Press>
              );
            })}
          </Focusable>

          <div className="kp-stats-box">
            <span className="kp-stats-h">{t("Plateformes & consoles")}</span>
            {data.platforms.map(([id, n]) => {
              const label = id === "other" ? t("Hors Steam") : STORES[id]?.label ?? id;
              const pct = Math.max(6, Math.round((n / maxPlat) * 100));
              return (
                <div key={id} className="kp-stats-prow">
                  <span className="kp-stats-rt">
                    <span className="kp-stats-pl">
                      {id !== "other" && <ConsoleMark id={id} size={22} glyph={14} />}
                      <b>{label}</b>
                    </span>
                    <span>{n}</span>
                  </span>
                  <span className="kp-stats-bar kp-stats-bar2"><i style={{ width: `${pct}%` }} /></span>
                </div>
              );
            })}
          </div>
        </div>
      </Focusable>
    </ModalRoot>
  );
};

export const openStats = () => {
  let h: { Close: () => void } | null = null;
  h = showModal(<StatsModal onClose={() => h?.Close()} />);
};
