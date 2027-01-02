// Chasseurs de succès : écran « tableau de chasse » ouvert par le bouton Succès de la fiche.
// Progression en anneau, succès par rareté (pourcentage mondial de Steam), tes plus rares,
// et ce qui reste « à portée de main » (les plus faciles d'abord). Données : Steam lui-même.
import { Focusable, ModalRoot } from "@decky/ui";
import { FC, FocusEvent, ReactNode, useEffect, useState } from "react";
import { locale, pct, pctSign, t, tn } from "../i18n";
import * as L from "../library";
import { achPct, achRarity } from "../rarity";
import * as S from "../steam";
import { openModal } from "./Safe";
import { Glyph, glyphLabel, useGlyphStyle } from "./glyphs";
import { Img } from "./Img";
import * as I from "./icons";
import { Press } from "./Pages";

/* eslint-disable @typescript-eslint/no-explicit-any */
// pct : pourcentage mondial des joueurs qui l'ont, null s'il est inconnu (rareté masquée).
export interface Ach { id: string; name: string; desc: string; done: boolean; when: number; img: string; hidden: boolean; pct: number | null; pts?: number }

async function load(appid: number): Promise<Ach[]> {
  const [r, rar]: [any, Record<string, number>] = await Promise.all([
    (window as any).SteamClient?.Apps?.GetMyAchievementsForApp?.(String(appid)), achRarity(appid)]);
  const j = typeof r === "string" ? JSON.parse(r) : r;
  // Réponse sans liste : Steam n'a pas répondu, ce n'est pas « aucun succès ».
  if (!Array.isArray(j?.data?.rgAchievements)) throw new Error("succès illisibles");
  return j.data.rgAchievements.map((x: any) => ({
    id: x.strID, name: x.strName ?? "", desc: x.strDescription ?? "", done: !!x.bAchieved, when: x.rtUnlocked ?? 0,
    img: x.strImage ?? "", hidden: !!x.bHidden, pct: achPct(rar, x),
  }));
}

const ULTRA = 5, RARE = 20;
const tierClass = (p: number) => (p < ULTRA ? "kp-h-gold" : p < RARE ? "kp-h-vio" : "kp-h-com");
// Tri par rareté : les succès à rareté inconnue passent après les autres.
const rareKey = (a: Ach) => a.pct ?? 1000;
const Pill: FC<{ p: number | null }> = ({ p }) => (p === null ? null : <span className={`kp-h-pill ${tierClass(p)}`}>{pctText(p)}</span>);
// Toujours une décimale (« 6,0 % » et pas « 6 % ») pour que les pastilles aient la même largeur.
const pctText = (p: number) => pctSign(p.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const day = (s: number) => new Date(s * 1000).toLocaleDateString(locale, { day: "2-digit", month: "2-digit", year: "numeric" });
const MAX_ROWS = 120;

const scrollRow = (e: FocusEvent<HTMLElement>) => {
  const el = (e.target as HTMLElement | null)?.closest?.(".kp-h-row") as HTMLElement | null;
  try { el?.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch { /* noop */ }
};

// LT / RT : succès précédent ou suivant de la liste où l'on est (ou de la colonne donnée, pour un clic à la souris).
function stepRow(from: HTMLElement | null, d: number, col?: HTMLElement | null) {
  const list = (col ?? from?.closest(".kp-h-col"))?.querySelector<HTMLElement>(".kp-h-rows");
  if (!list) return;
  const rows = Array.from(list.querySelectorAll<HTMLElement>(".kp-h-row"));
  const active = list.ownerDocument.activeElement;
  let i = rows.findIndex((r) => r === active || r.contains(active));
  if (i < 0) i = rows.findIndex((r) => r.classList.contains("kp-h-sel"));
  rows[i < 0 ? 0 : Math.min(rows.length - 1, Math.max(0, i + d))]?.focus();
}
// Titre d'une colonne, avec LT et RT quand la sélection (ou la souris) est dans sa liste.
const ColHead: FC<{ text: string; n: number }> = ({ text, n }) => {
  const key = (b: "lt" | "rt", d: number) => <span onMouseDown={(e) => e.preventDefault()} onClick={(e) => stepRow(null, d, (e.currentTarget as HTMLElement).closest<HTMLElement>(".kp-h-col"))}><Glyph b={b} cls="kp-gl kp-trig" /></span>;
  return <span className="kp-h-lab kp-h-labr"><span>{text}{n > 0 ? ` · ${n}` : ""}</span>{n > 1 && <span className="kp-h-trigs">{key("lt", -1)}{key("rt", 1)}</span>}</span>;
};

const Row: FC<{ a: Ach; selected: boolean; revealed: boolean; onFocus: () => void; onPress: () => void }> = ({ a, selected, revealed, onFocus, onPress }) => {
  const hidden = !a.done && a.hidden && !revealed;
  const sub = a.done ? t("Débloqué le {d}", { d: day(a.when) }) + (a.pts != null ? ` · ${t("{n} pts", { n: a.pts })}` : "") : hidden ? t("Succès caché") : (a.desc || t("Description masquée par Steam."));
  return (
    <Press className={`kp-h-row${selected ? " kp-h-sel" : ""}`} onFocus={onFocus} onPress={onPress}
      label={a.name} okLabel={!a.done && a.hidden ? (revealed ? t("Masquer") : t("Révéler")) : undefined}>
      <Img className={a.done ? "" : "kp-h-lock"} src={a.img} alt="" />
      <span className="kp-h-txt">
        <span className="kp-h-name">{a.name}</span>
        <span className="kp-h-sub">{sub}</span>
      </span>
      <Pill p={a.pct} />
    </Press>
  );
};

let ringSeq = 0;
const Ring: FC<{ done: number; total: number }> = ({ done, total }) => {
  const [gid] = useState(() => `kp-h-g-${++ringSeq}`);
  const r = 42, c = 2 * Math.PI * r, f = total ? done / total : 0;
  return (
    <svg className="kp-h-ring" viewBox="0 0 100 100" aria-hidden="true">
      <defs><linearGradient id={gid}><stop offset="0" stopColor="#FFC531" /><stop offset="1" stopColor="#FF9A4D" /></linearGradient></defs>
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--kh-track)" strokeWidth="10" />
      {f > 0 && <circle cx="50" cy="50" r={r} fill="none" stroke={`url(#${gid})`} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(c * f).toFixed(1)} 400`} transform="rotate(-90 50 50)" />}
      <text x="50" y="50" textAnchor="middle" className="kp-h-big">{pct(f)}</text>
      <text x="50" y="64" textAnchor="middle" className="kp-h-small">{t("{a} sur {b}", { a: done, b: total })}</text>
    </svg>
  );
};

// Corps de la fenêtre (anneau, rareté, tes plus rares, à portée de main, détail) : le même pour les succès Steam
// et ceux de RetroAchievements (maquette U). points : [gagnés, total] (RetroAchievements).
export const HuntBody: FC<{ list: Ach[]; points?: [number, number] }> = ({ list, points }) => {
  const [sel, setSel] = useState<Ach | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const done = list.filter((a) => a.done);
  const todo = list.filter((a) => !a.done);
  const rare = [...done].sort((a, b) => rareKey(a) - rareKey(b)).slice(0, MAX_ROWS);
  const near = [...todo].sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1)).slice(0, MAX_ROWS);
  const known = list.some((a) => a.pct !== null);
  useEffect(() => { setRevealed({}); setSel(rare[0] ?? near[0] ?? null); }, [list]);
  const n = (lo: number, hi: number) => done.filter((a) => a.pct !== null && a.pct >= lo && a.pct < hi).length;
  const best = rare[0]?.pct != null ? rare[0] : undefined;
  const toggleReveal = (id: string) => setRevealed((r) => ({ ...r, [id]: !r[id] }));
  const canReveal = !!(sel && !sel.done && sel.hidden);
  const selRevealed = !!(sel && revealed[sel.id]);
  const pad: Record<string, unknown> = canReveal
    ? { onSecondaryButton: () => toggleReveal(sel!.id), onSecondaryActionDescription: selRevealed ? t("Masquer") : t("Révéler") }
    : {};
  const onTrig = (e: any) => {
    const b = e?.detail?.button, row = (e?.target as HTMLElement | null)?.closest?.<HTMLElement>(".kp-h-row");
    if ((b !== 7 && b !== 8) || !row) return;
    e.preventDefault?.(); e.stopPropagation?.();
    stepRow(row, b === 8 ? 1 : -1);
  };
  const glyphStyle = useGlyphStyle();
  const detailDesc = !sel ? ""
    : sel.done ? (sel.desc || t("Débloqué le {d}", { d: day(sel.when) }))
    : (sel.hidden && !selRevealed) ? t("Succès caché · Appuie sur {k} pour révéler.", { k: glyphLabel("left", glyphStyle) })
    : (sel.desc || t("Description masquée par Steam."));
  return (
    <Focusable className="kp-h-main" flow-children="column" noFocusRing onButtonDown={onTrig} {...pad}>
      {/* Deux listes côte à côte : sans cette rangée, Steam les croit l'une sous l'autre et gauche / droite ne font rien. */}
      <Focusable className="kp-h-body" flow-children="row" noFocusRing>
        <div className="kp-h-side">
          <Ring done={done.length} total={list.length} />
          {points && <span className="kp-h-tier"><i className="kp-h-pts" />{t("Points")}<b>{points[0]} / {points[1]}</b></span>}
          {known ? (<>
            <span className="kp-h-lab">{t("Tes succès par rareté")}</span>
            <span className="kp-h-tier"><i className="kp-h-gold" />{t("Ultra-rares · moins de 5 %")}<b>{n(0, ULTRA)}</b></span>
            <span className="kp-h-tier"><i className="kp-h-vio" />{t("Rares · moins de 20 %")}<b>{n(ULTRA, RARE)}</b></span>
            <span className="kp-h-tier"><i className="kp-h-com" />{t("Communs")}<b>{n(RARE, 101)}</b></span>
          </>) : <span className="kp-h-lab">{t("Rareté indisponible pour ce jeu.")}</span>}
          {best && <span className="kp-h-brag">{t("Mieux que {p} des joueurs sur « {n} »", { p: "\u0001", n: best.name }).split("\u0001").map((part, i) => i ? <>{<b key="p">{pctText(100 - (best.pct ?? 0))}</b>}{part}</> : part)}</span>}
        </div>
        <div className="kp-h-col">
          <ColHead text={t("Tes plus rares")} n={done.length} />
          <Focusable className="kp-h-rows" flow-children="column" noFocusRing navEntryPreferPosition={3} onFocusCapture={scrollRow}>
            {rare.length ? rare.map((a) => (
              <Row key={a.id} a={a} selected={sel?.id === a.id} revealed={!!revealed[a.id]} onFocus={() => setSel(a)} onPress={() => setSel(a)} />
            )) : <p className="kp-h-empty">{t("Aucun succès débloqué pour l'instant.")}</p>}
          </Focusable>
        </div>
        <div className="kp-h-col">
          <ColHead text={t("À portée de main")} n={todo.length} />
          <Focusable className="kp-h-rows" flow-children="column" noFocusRing navEntryPreferPosition={3} onFocusCapture={scrollRow}>
            {near.length ? near.map((a) => (
              <Row key={a.id} a={a} selected={sel?.id === a.id} revealed={!!revealed[a.id]}
                onFocus={() => setSel(a)} onPress={() => { setSel(a); if (a.hidden) toggleReveal(a.id); }} />
            )) : <p className="kp-h-empty">{t("Tout est débloqué. Bravo !")}</p>}
          </Focusable>
        </div>
      </Focusable>
      {sel && (
        <div className="kp-h-detail">
          <Img className={sel.done ? "" : "kp-h-lock"} src={sel.img} alt="" />
          <div className="kp-h-detail-txt">
            <div className="kp-h-detail-top">
              <span className="kp-h-detail-name">{sel.name}</span>
              <Pill p={sel.pct} />
              {sel.pts != null && <span className="kp-h-ptspill">{tn(sel.pts, "{n} point", "{n} points")}</span>}
              {sel.done && <span className="kp-h-detail-date">{t("Débloqué le {d}", { d: day(sel.when) })}</span>}
            </div>
            <p className="kp-h-detail-desc">{detailDesc}</p>
          </div>
          {canReveal && (
            <Press className="kp-tab kp-h-rev" onPress={() => toggleReveal(sel.id)}>
              <Glyph b="left" />{selRevealed ? t("Masquer") : t("Révéler")}
            </Press>
          )}
        </div>
      )}
    </Focusable>
  );
};

// Cadre de la fenêtre : en-tête (titre, source, jeu), boutons en haut à droite et « Fermer B ».
export const HuntShell: FC<{ chip?: string; game: string; actions?: ReactNode; close: () => void; children: ReactNode }> = ({ chip, game, actions, close, children }) => (
  <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal">
    <Focusable className="kp-hunt" flow-children="column" noFocusRing>
      <div className="kp-h-head">
        <span className="kp-h-title"><span className="kp-h-ic"><I.IcTrophy size={22} /></span>{t("Succès")}</span>
        {chip && <span className="kp-h-chip">{chip}</span>}
        <span className="kp-h-game">{game}</span>
        <Focusable className="kp-h-meta" flow-children="row" noFocusRing>
          {actions}
          <span className="kp-h-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span>
        </Focusable>
      </div>
      {children}
    </Focusable>
  </ModalRoot>
);

const Hunt: FC<{ g: L.Game; onClose: () => void; closeModal?: () => void }> = ({ g, onClose, closeModal }) => {
  const [list, setList] = useState<Ach[] | null>(null);
  const [ko, setKo] = useState(false);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    let live = true;
    setList(null); setKo(false);
    load(g.appid).then((r) => live && setList(r)).catch(() => live && setKo(true));
    return () => { live = false; };
  }, [g.appid, again]);
  const close = () => { onClose(); closeModal?.(); };
  const done = (list ?? []).filter((a) => a.done).length;
  return (
    <HuntShell game={`${g.name}${list ? ` · ${done} / ${list.length}` : ""}`} close={close}
      actions={<>
        {ko && <Press className="kp-tab kp-soft kp-h-link" onPress={() => setAgain((n) => n + 1)}>{t("Réessayer")}</Press>}
        <Press className="kp-tab kp-h-link" autoFocus onPress={() => { close(); S.navigate(`/library/app/${g.appid}/achievements/my/individual`); }}>{t("Voir dans Steam")}</Press>
      </>}>
      {ko ? <p className="kp-h-wait">{t("Steam ne donne pas tes succès pour le moment. Réessaie dans un instant.")}</p>
        : list && !list.length ? <p className="kp-h-wait">{t("Ce jeu n'a pas de succès.")}</p>
        : !list ? <p className="kp-h-wait">{t("Chargement des succès…")}</p> : <HuntBody list={list} />}
    </HuntShell>
  );
};

export function openHunt(g: L.Game) {
  openModal("fenêtre succès", (close) => <Hunt g={g} onClose={close} />);
}
