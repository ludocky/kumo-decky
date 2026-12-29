// « Mes stats » façon vitrine (maquette AD2), dans le cadre de la fenêtre Succès : bannière du jeu le plus joué avec
// sa jaquette en 3D et quatre chiffres clés, puis trois cartes : derniers succès (détail du succès sélectionné en bas),
// jeux les plus joués (et une invitation à jouer au hasard), derniers jeux ajoutés.
import { Focusable, ModalRoot, showModal } from "@decky/ui";
import { FC, useEffect, useMemo, useRef, useState } from "react";
import { AchSummary, RecentAch, addedAt, cachedAchievements, noteFirstSeen, refreshAchievements } from "../achStats";
import { locale, minutesText, pctSign, t, tn } from "../i18n";
import * as L from "../library";
import { achRarity } from "../rarity";
import { isUnplayed } from "../smartFilters";
import { EMU_STORES, StoreId, cleanTitle, emuInfo, installedOverride, storeOf } from "../stores";
import { openDice } from "./Dice";
import { Img } from "./Img";
import { isHovering } from "./controls";
import { Glyph } from "./glyphs";
import { openHunt } from "./Hunt";
import * as I from "./icons";
import { openGame, Press } from "./Pages";

/* eslint-disable @typescript-eslint/no-explicit-any */
const isInst = (g: L.Game) => installedOverride(g.appid) ?? g.installed;
const title = (g: L.Game) => (emuInfo(g.raw) ? cleanTitle(g.name) : g.name);
const twoWeeks = (g: L.Game): number => Number(g.raw?.minutes_playtime_last_two_weeks ?? 0);
const day = (s: number, short = false) =>
  new Date(s * 1000).toLocaleDateString(locale, short ? { day: "2-digit", month: "2-digit" } : { day: "2-digit", month: "2-digit", year: "numeric" });
const pctText = (p: number) => pctSign(p.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const tier = (p: number) => (p < 5 ? "kp-h-gold" : p < 20 ? "kp-h-vio" : "kp-h-com");
const lastLine = (g: L.Game) => {
  const m = twoWeeks(g);
  return m >= 30 ? t("{t} ces deux semaines", { t: minutesText(m) })
    : g.lastPlayed > 0 ? t("Dernière partie le {d}", { d: day(g.lastPlayed) }) : t("Jamais lancé");
};
// Réglage « Jamais lancés / Peu joués / Tous » du dé (fenêtre Je joue à quoi ?), pour la phrase d'invitation.
const dicePlayed = (): string => { try { return JSON.parse(localStorage.getItem("kumo:dice") || "{}")?.played ?? "never"; } catch { return "never"; } };

// Jaquette : image de Steam (ou personnalisée), fond teinté si elle manque.
const Cover: FC<{ g: L.Game; className: string }> = ({ g, className }) => {
  const [bad, setBad] = useState(false);
  const src = L.verticalImage(g);
  return (
    <span className={`kp-st-cov ${className}`}>
      {src && !bad ? <img src={src} alt="" onError={() => setBad(true)} /> : <b>{title(g).slice(0, 1)}</b>}
    </span>
  );
};

// Petite boîte 3D de la bannière (mêmes faces que la boîte de la fenêtre À propos, tranche unie).
const Box: FC<{ g: L.Game }> = ({ g }) => {
  const [bad, setBad] = useState(false);
  const src = L.verticalImage(g);
  return (
    <span className="kp-st-box" aria-hidden="true">
      <span className="kp-box-3d">
        <span className="kp-box-front">
          {src && !bad ? <img src={src} alt="" onError={() => setBad(true)} /> : <b className="kp-st-box-init">{title(g).slice(0, 1)}</b>}
          <i className="kp-box-gloss" /><i className="kp-box-hinge" />
        </span>
        <span className="kp-st-box-spine" />
      </span>
    </span>
  );
};

const Kpi: FC<{ v: string; l: string; c: string }> = ({ v, l, c }) => (
  <span className={`kp-st-kpi ${c}`}><b>{v}</b><span>{l}</span></span>
);

const StatsModal: FC<{ onClose: () => void; closeModal?: () => void }> = ({ onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  const [ach, setAch] = useState<AchSummary | null>(() => cachedAchievements());
  const [achBusy, setAchBusy] = useState(true);
  const [rar, setRar] = useState<Record<number, Record<string, number>>>({});
  const [sel, setSel] = useState<RecentAch | null>(null);
  const [heroBad, setHeroBad] = useState(false);
  // La manette arrive sur le premier des derniers succès (maquette AD2) : Steam choisirait la bannière, premier
  // élément de la fenêtre. Réessais tant que personne n'a bougé (la liste arrive parfois juste après).
  const achBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ids = [60, 250, 600, 1200].map((ms) => window.setTimeout(() => {
      if (isHovering() || (window as any).FocusNavController?.NavigationSourceSupportsFocus?.Value === false) return;
      const first = achBox.current?.querySelector<HTMLElement>(".kp-st-ach");
      const active = first?.ownerDocument.activeElement as HTMLElement | null;
      if (first && !active?.closest(".kp-st-cards")) first.focus();
    }, ms));
    return () => ids.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    let live = true;
    refreshAchievements((s) => live && setAch(s))
      .then((s) => { if (live) setAch(s); })
      .catch(() => { /* Steam ne répond pas : on garde ce qu'on a */ })
      .finally(() => { if (live) setAchBusy(false); });
    return () => { live = false; };
  }, []);

  const data = useMemo(() => {
    const seen = noteFirstSeen();
    const all = L.shelfGames("all", "alpha").filter((g) => L.isPlayable(g.raw));
    let totalMin = 0, installed = 0, unplayed = 0, emuCount = 0;
    const consoles = new Set<StoreId>();
    for (const g of all) {
      totalMin += g.minutes || 0;
      if (isInst(g)) installed++;
      if (isUnplayed(g)) unplayed++;
      const emu = emuInfo(g.raw);
      if (emu) { emuCount++; consoles.add(emu.id); } else {
        const st = storeOf(g.raw);
        if (st && EMU_STORES.has(st as any)) consoles.add(st as StoreId);
      }
    }
    const top = [...all].filter((g) => g.minutes > 0).sort((a, b) => b.minutes - a.minutes).slice(0, 5);
    const added = all.map((g) => ({ g, at: addedAt(g.raw, seen) })).filter((x) => x.at > 0).sort((a, b) => b.at - a.at).slice(0, 6);
    const byId = new Map(all.map((g) => [Number(g.appid) >>> 0, g]));
    return { total: all.length, totalMin, installed, unplayed, emuCount, consoleCount: consoles.size, top, added, byId };
  }, []);

  const recent = ach?.recent ?? [];
  useEffect(() => { setSel((s) => recent.find((a) => a.appid === s?.appid && a.id === s?.id) ?? recent[0] ?? null); }, [ach]);
  // Rareté (part des joueurs qui ont le succès) des jeux de la liste : l'API publique de Steam, gardée 7 jours.
  useEffect(() => {
    let live = true;
    for (const id of new Set(recent.map((a) => a.appid))) {
      if (rar[id]) continue;
      achRarity(id).then((r) => { if (live) setRar((m) => ({ ...m, [id]: r })); });
    }
    return () => { live = false; };
  }, [ach]);
  const pctOf = (a: RecentAch): number | null => { const v = rar[a.appid]?.[a.id]; return typeof v === "number" && isFinite(v) ? v : null; };
  const gameOf = (appid: number) => data.byId.get(appid >>> 0) ?? L.gameById(appid);

  const top = data.top[0];
  const topAch = top ? ach?.byApp[String(top.appid)] : undefined;
  const days = top ? Math.floor(top.minutes / 1440) : 0;
  const sub2 = top ? [twoWeeks(top) > 0 ? t("{t} ces deux semaines", { t: minutesText(twoWeeks(top)) }) : "",
    topAch ? t("{a} succès sur {b}", { a: topAch[0], b: topAch[1] }) : ""].filter(Boolean).join(" · ") : "";
  const played = dicePlayed();
  const diceSub = played === "little" ? t("Au hasard parmi tes jeux peu joués")
    : played === "all" ? t("Au hasard parmi tes {n} jeux", { n: data.total })
    : data.unplayed > 1 ? t("Au hasard parmi tes {n} jamais lancés", { n: data.unplayed }) : t("Un jeu au hasard");
  const selPct = sel ? pctOf(sel) : null;
  const selGame = sel ? gameOf(sel.appid) : null;

  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal">
      <Focusable className="kp-hunt kp-st" flow-children="column" noFocusRing>
        <div className="kp-h-head">
          <span className="kp-h-title"><span className="kp-h-ic kp-st-ic"><I.IcStats size={21} /></span>{t("Mes stats")}</span>
          <span className="kp-h-game">{t("Aperçu de ta bibliothèque")}</span>
          <Focusable className="kp-h-meta" flow-children="row" noFocusRing>
            <span className="kp-h-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span>
          </Focusable>
        </div>

        <div className="kp-st-hero">
          {top && L.heroImage(top) && !heroBad && <img className="kp-st-hero-bg" src={L.heroImage(top)!} alt="" onError={() => setHeroBad(true)} />}
          <i className="kp-st-hero-veil" />
          <div className="kp-st-hero-in">
            {top ? (
              <Press className="kp-st-hero-game" label={title(top)} okLabel={t("Voir la fiche")} onPress={() => { close(); openGame(top.appid); }}>
                <Box g={top} />
                <span className="kp-st-hero-txt">
                  <span className="kp-st-chip">{t("Ton jeu n°1")}</span>
                  <span className="kp-st-hero-name">{title(top)}</span>
                  <span className="kp-st-hero-l1"><b>{minutesText(top.minutes)}</b> {t("de jeu")}{days >= 2 ? t(", soit {n} jours non-stop", { n: days }) : ""}</span>
                  {sub2 && <span className="kp-st-hero-l2">{sub2}</span>}
                </span>
              </Press>
            ) : <span className="kp-st-hero-empty">{t("Aucun temps de jeu enregistré.")}</span>}
            <div className="kp-st-kpis">
              <Kpi c="kp-st-k1" v={String(data.total)} l={tn(data.installed, "jeux · {n} installé", "jeux · {n} installés")} />
              <Kpi c="kp-st-k2" v={data.totalMin > 0 ? minutesText(data.totalMin) : "0 h"} l={t("de jeu au total")} />
              <Kpi c="kp-st-k3" v={ach ? String(ach.done) : "…"} l={ach ? tn(ach.done, "succès débloqué", "succès débloqués") : t("succès débloqués")} />
              <Kpi c="kp-st-k4" v={String(data.emuCount)} l={tn(data.consoleCount, "jeux émulés · {n} console", "jeux émulés · {n} consoles")} />
            </div>
          </div>
        </div>

        <Focusable className="kp-st-cards" flow-children="row" noFocusRing>
          <Focusable className="kp-st-card" flow-children="column" noFocusRing>
            <span className="kp-h-lab">{t("Derniers succès")}</span>
            <div className="kp-st-achs" ref={achBox}>
              {recent.length ? recent.map((a, i) => {
                const p = pctOf(a);
                const g = gameOf(a.appid);
                return (
                  <Press key={`${a.appid}-${a.id}`} className={`kp-st-ach${sel === a ? " kp-st-sel" : ""}`} autoFocus={i === 0}
                    label={a.name} okLabel={t("Voir les succès")} onFocus={() => setSel(a)}
                    onPress={() => { if (g) { close(); openHunt(g); } }}>
                    <Img className={`kp-st-achimg${p !== null ? ` ${tier(p)}` : ""}`} src={a.img} alt="" />
                    <span className="kp-h-txt">
                      <span className="kp-h-name">{a.name}</span>
                      <span className="kp-h-sub">{g ? title(g) : ""} · {t("le {d}", { d: day(a.when) })}</span>
                    </span>
                    {p !== null && <span className={`kp-h-pill ${tier(p)}`}>{pctText(p)}</span>}
                  </Press>
                );
              }) : <p className="kp-h-empty">{achBusy ? t("Lecture de tes succès…") : t("Aucun succès débloqué pour l'instant.")}</p>}
            </div>
            {sel && (
              <div className="kp-st-detail">
                <div className="kp-st-detail-top">
                  <span className="kp-h-txt">
                    <span className="kp-h-name">{sel.name}</span>
                    <span className="kp-h-sub">{selGame ? title(selGame) : ""} · {t("le {d}", { d: day(sel.when) })}</span>
                  </span>
                  {selPct !== null && <span className={`kp-h-pill ${tier(selPct)}`}>{pctText(selPct)}</span>}
                </div>
                <span className="kp-st-detail-brag">
                  {selPct !== null
                    ? t("Mieux que {p} des joueurs sur ce succès", { p: "\u0001" }).split("\u0001").map((part, i) => i ? <>{<b key="p">{pctText(100 - selPct)}</b>}{part}</> : part)
                    : (sel.desc || t("Description masquée par Steam."))}
                </span>
              </div>
            )}
          </Focusable>

          <Focusable className="kp-st-card" flow-children="column" noFocusRing>
            <span className="kp-h-lab">{t("Jeux les plus joués")}</span>
            <div className="kp-st-tops">
              {data.top.length ? data.top.map((g, i) => (
                <Press key={g.appid} className="kp-st-top" label={title(g)} okLabel={t("Voir la fiche")} onPress={() => { close(); openGame(g.appid); }}>
                  <span className="kp-st-rank">{i + 1}</span>
                  <Cover g={g} className="kp-st-cov-s" />
                  <span className="kp-h-txt">
                    <span className="kp-h-name">{title(g)}</span>
                    <span className="kp-h-sub">{lastLine(g)}</span>
                  </span>
                  <span className={`kp-st-hours${g.minutes >= 60000 ? " kp-st-gold" : ""}`}>{minutesText(g.minutes)}</span>
                </Press>
              )) : <p className="kp-h-empty">{t("Aucun temps de jeu enregistré.")}</p>}
            </div>
            <Press className="kp-st-dice" label={t("Je joue à quoi ce soir ?")} okLabel={t("Lancer")} onPress={() => { close(); openDice(); }}>
              <span className="kp-st-dice-ic"><I.IcDice size={20} /></span>
              <span className="kp-h-txt">
                <span className="kp-h-name">{t("Je joue à quoi ce soir ?")}</span>
                <span className="kp-h-sub">{diceSub}</span>
              </span>
              <span className="kp-st-go">{t("Lancer")}</span>
            </Press>
          </Focusable>

          <Focusable className="kp-st-card" flow-children="column" noFocusRing>
            <span className="kp-h-lab">{t("Derniers ajoutés")}</span>
            <Focusable className="kp-st-added" flow-children="grid" noFocusRing>
              {data.added.length ? data.added.map(({ g, at }) => (
                <Press key={g.appid} className="kp-st-add" label={`${title(g)} · ${t("ajouté le {d}", { d: day(at) })}`} okLabel={t("Voir la fiche")}
                  onPress={() => { close(); openGame(g.appid); }}>
                  <Cover g={g} className="kp-st-cov-l" />
                  <span className="kp-st-date">{day(at, true)}</span>
                </Press>
              )) : <p className="kp-h-empty">{t("Aucun ajout récent connu.")}</p>}
            </Focusable>
          </Focusable>
        </Focusable>
      </Focusable>
    </ModalRoot>
  );
};

export const openStats = () => {
  let h: { Close: () => void } | null = null;
  h = showModal(<StatsModal onClose={() => h?.Close()} />);
};

// Dès le démarrage de Kumo : la date d'ajout des jeux hors Steam se note sans attendre l'ouverture des stats.
window.setTimeout(() => { try { noteFirstSeen(); } catch { /* bibliothèque pas encore prête */ } }, 30000);
