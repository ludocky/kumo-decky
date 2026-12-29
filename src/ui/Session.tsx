// Carte « Partie terminée » : au retour sur une page de Kumo après une partie (voir session.ts).
// Durée, temps total, succès débloqués pendant la partie, captures prises ; Y ouvre les captures,
// B ferme, et elle part seule après 15 s.
import { Focusable } from "@decky/ui";
import { FC, useEffect, useRef, useState } from "react";
import { locale, minutesText, pctSign, t, tn } from "../i18n";
import * as L from "../library";
import { dismissSession, endedSession, Ended, NewAch, onSessionEnd, sessionAchievements, sessionGame } from "../session";
import { useCompact } from "../compact";
import { useLogoTone } from "../logotone";
import { Glyph } from "./glyphs";
import { Img } from "./Img";
import * as I from "./icons";
import { Press } from "./Pages";
import { openShots, Shot, shotsBetween } from "./Shots";
import { useFocusReturn } from "./focus";

const SHOW_MS = 15000;
const dur = minutesText;
const hm = (ms: number) => new Date(ms).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

export const SessionOverlay: FC = () => {
  const [e, setE] = useState<Ended | null>(endedSession());
  useEffect(() => onSessionEnd(() => setE(endedSession())), []);
  if (!e || L.currentLaunch()) return null;
  return <SessionCard key={`${e.appid}-${e.end}`} e={e} />;
};

const SessionCard: FC<{ e: Ended }> = ({ e }) => {
  const g = sessionGame(e);
  const compact = useCompact();
  const [ach, setAch] = useState<{ list: NewAch[]; done: number; total: number } | null>(null);
  const [shots, setShots] = useState<Shot[]>([]);
  const [left, setLeft] = useState(Math.ceil(SHOW_MS / 1000));
  const [paused, setPaused] = useState(false);
  const [logoBad, setLogoBad] = useState(false);
  const mountedAt = useRef(Date.now());
  const btnRef = useRef<HTMLDivElement>(null);
  const logo = g ? L.logoImage(g) : null;
  const logoTone = useLogoTone(logo && !logoBad ? logo : null);
  const pause = () => { if (!paused && Date.now() - mountedAt.current > 400) setPaused(true); };
  useFocusReturn(true, btnRef); // fermée (B, bouton ou au bout de 15 s) : la sélection revient sur la page
  useEffect(() => {
    if (!g) return;
    let on = true;
    sessionAchievements(e).then((a) => on && setAch(a));
    shotsBetween(g, Math.floor(e.start / 1000) - 5, Math.ceil(e.end / 1000) + 5).then((s) => on && setShots(s)).catch(() => {});
    const f = window.setTimeout(() => btnRef.current?.querySelector<HTMLElement>(".kp-tab")?.focus(), 60);
    return () => { on = false; window.clearTimeout(f); };
  }, []);
  useEffect(() => {
    if (!g || paused) return;
    if (left <= 0) { dismissSession(); return; }
    const id = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(id);
  }, [g, paused, left]);
  if (!g) return null;
  const minutes = Math.max(1, Math.round(e.played / 60000));
  const total = Math.max(g.minutes, e.minutesBefore + minutes);
  const cover = L.verticalImage(g), hero = L.heroImage(g);
  const seeShots = () => { dismissSession(); openShots(g, [...shots].reverse(), 0); };
  return (
    <div className={`kp-session ${compact ? "kp-session-compact" : ""} ${paused ? "kp-session-paused" : ""}`} onMouseMove={pause} onPointerDown={pause}>
      {hero && <div className="kp-session-bg" style={{ backgroundImage: `url("${hero}")` }} />}
      <Focusable className="kp-session-card" flow-children="column" noFocusRing onButtonDown={pause}
        {...({ onMoveUp: () => true, onMoveDown: () => true, onMoveLeft: () => true, onMoveRight: () => true } as any)}
        onCancel={() => { dismissSession(); return true; }} onCancelActionDescription={t("Fermer")}
        onOptionsButton={shots.length ? seeShots : undefined} onOptionsActionDescription={shots.length ? t("Voir les captures") : undefined}>
        <div className="kp-session-head">
          {cover && <img className="kp-session-cover" src={cover} alt="" onError={(ev) => { (ev.currentTarget as HTMLImageElement).style.display = "none"; }} />}
          <div className="kp-session-title">
            <span className="kp-session-kicker">{t("Partie terminée")}</span>
            {logo && !logoBad ? <img className={`kp-session-logo${logoTone ? ` kp-logo-${logoTone}` : ""}`} src={logo} alt={g.name} onError={() => setLogoBad(true)} /> : <b className="kp-session-name">{g.name}</b>}
            <span className="kp-session-when">{t("De {a} à {b}", { a: hm(e.start), b: hm(e.end) })}</span>
          </div>
        </div>
        <div className="kp-session-tiles">
          <div className="kp-launch-tile kp-lt-sun"><span className="kp-launch-tile-ic"><I.IcClock size={18} /></span>
            <span className="kp-launch-tile-t"><span>{t("Cette partie")}</span><b>{dur(minutes)}</b></span></div>
          <div className="kp-launch-tile kp-lt-sky"><span className="kp-launch-tile-ic"><I.IcCalendar size={18} /></span>
            <span className="kp-launch-tile-t"><span>{t("Au total")}</span><b>{minutesText(total)}</b></span></div>
          {ach && ach.total > 0 ? (
            <div className="kp-launch-tile kp-lt-mint"><span className="kp-launch-tile-ic"><I.IcTrophy size={18} /></span>
              <span className="kp-launch-tile-t"><span>{t("Succès débloqués")}</span><b>{ach.list.length ? `+${ach.list.length} · ${ach.done} / ${ach.total}` : `${ach.done} / ${ach.total}`}</b></span></div>
          ) : (
            <div className="kp-launch-tile kp-lt-mint"><span className="kp-launch-tile-ic"><I.IcCamera size={18} /></span>
              <span className="kp-launch-tile-t"><span>{t("Captures")}</span><b>{shots.length}</b></span></div>
          )}
        </div>
        {((ach?.list.length ?? 0) > 0 || shots.length > 0) && (
          <div className="kp-session-more">
            {ach && ach.list.length > 0 && (
              <div className="kp-session-col">
                <span className="kp-session-sub">{tn(ach.list.length, "Nouveau succès", "Nouveaux succès")}</span>
                {ach.list.slice(0, 3).map((a) => (
                  <span key={a.name} className="kp-session-ach"><Img src={a.img} alt="" /><span className="kp-session-ach-n">{a.name}</span>
                    {a.pct !== null && <i>{pctSign(a.pct.toLocaleString(locale, { maximumFractionDigits: 1 }))}</i>}</span>
                ))}
                {ach.list.length > 3 && <span className="kp-session-plus">{tn(ach.list.length - 3, "et {n} autre", "et {n} autres")}</span>}
              </div>
            )}
            {shots.length > 0 && (
              <div className="kp-session-col">
                <span className="kp-session-sub">{tn(shots.length, "{n} capture prise", "{n} captures prises")}</span>
                <div className="kp-session-shots">{shots.slice(0, 4).map((s) => <Img key={s.handle} src={s.thumb} alt="" />)}</div>
              </div>
            )}
          </div>
        )}
        <Focusable ref={btnRef} className="kp-session-act" flow-children="row" noFocusRing>
          {shots.length > 0 && <Press className="kp-tab kp-cyan" onPress={seeShots}><Glyph b="top" />{t("Voir les captures")}</Press>}
          <Press className="kp-tab" onPress={dismissSession}><Glyph b="cancel" />{t("Fermer")}</Press>
          <span style={{ flexGrow: 1 }} />
          <span className="kp-session-left">{paused ? t("Fermeture en pause") : t("se ferme dans {n} s", { n: left })}</span>
          <span className="kp-session-bar"><i style={{ animationDuration: `${SHOW_MS}ms` }} /></span>
        </Focusable>
      </Focusable>
    </div>
  );
};
