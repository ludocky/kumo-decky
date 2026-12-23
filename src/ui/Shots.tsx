// Captures d'écran d'un jeu (Steam + R1) : éventail de vignettes dans la bannière de la fiche,
// et visionneuse plein écran (LB / RB pour passer d'une capture à l'autre).
// Les images viennent de Steam lui-même (SteamClient.Screenshots), rien n'est copié.
import { Focusable, ModalRoot, showModal } from "@decky/ui";
import { FC, useEffect, useRef, useState } from "react";
import { locale, t } from "../i18n";
import * as L from "../library";
import { Glyph } from "./glyphs";
import * as I from "./icons";
import { Press } from "./Pages";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Shot { handle: number; url: string; thumb: string; created: number; appid: number }

const SC = () => (window as any).SteamClient?.Screenshots;
const BASE = "https://steamloopback.host/";
let all: Promise<Shot[]> | null = null;
let allAt = 0;

// Toutes les captures (gardées 30 s : une nouvelle capture apparaît au retour sur la fiche).
function allShots(force = false): Promise<Shot[]> {
  if (!force && all && Date.now() - allAt < 30000) return all;
  allAt = Date.now();
  all = (async () => {
    const s = SC();
    if (!s?.GetAllAppsLocalScreenshotsCount || !s?.GetAllAppsLocalScreenshotsRange) return [];
    const n = Number(await s.GetAllAppsLocalScreenshotsCount()) || 0;
    if (!n) return [];
    const list: any[] = await s.GetAllAppsLocalScreenshotsRange(0, Math.min(n, 5000));
    return (list ?? []).filter((x) => x?.strUrl).map((x) => {
      const url: string = x.strUrl;
      const cut = url.lastIndexOf("/");
      return {
        handle: x.hHandle, appid: x.nAppID, created: x.nCreated ?? 0, url: BASE + url,
        thumb: BASE + url.slice(0, cut + 1) + "thumbnails/" + url.slice(cut + 1),
        game: String(x.strGameID ?? x.nAppID),
      } as Shot & { game: string };
    });
  })().catch(() => []);
  return all;
}
export const shotsFor = async (g: L.Game): Promise<Shot[]> =>
  (await allShots()).filter((s: any) => s.game === g.gameid || s.appid === g.appid).sort((a, b) => b.created - a.created);
// Captures prises pendant une partie (relues tout de suite : elles viennent d'être faites).
export const shotsBetween = async (g: L.Game, from: number, to: number): Promise<Shot[]> =>
  (await allShots(true)).filter((s: any) => (s.game === g.gameid || s.appid === g.appid) && s.created >= from && s.created <= to)
    .sort((a, b) => a.created - b.created);

const when = (sec: number) => {
  const d = new Date(sec * 1000);
  return `${d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })} · ${d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}`;
};

// Éventail de la bannière : rien tant que le jeu n'a pas de capture.
export const ShotsFan: FC<{ g: L.Game }> = ({ g }) => {
  const [shots, setShots] = useState<Shot[]>([]);
  useEffect(() => { let on = true; setShots([]); shotsFor(g).then((s) => on && setShots(s)); return () => { on = false; }; }, [g.appid]);
  if (!shots.length) return null;
  const three = shots.slice(0, 3);
  return (
    <Press className="kp-shots" label={t("Captures")} onPress={() => openShots(g, shots, 0)}>
      <span className="kp-shots-fan" aria-hidden="true">
        {three.map((s, i) => <img key={s.handle} className={`f${three.length === 1 ? 1 : i === 0 ? 1 : i === 1 ? 2 : 0}`} src={s.thumb} alt="" />)}
      </span>
      <span className="kp-shots-cap"><I.IcCamera size={18} />{t("Captures")}<b>{shots.length}</b></span>
    </Press>
  );
};

const Viewer: FC<{ g: L.Game; shots: Shot[]; start: number; onClose: () => void; closeModal?: () => void }> = ({ g, shots, start, onClose, closeModal }) => {
  const [i, setI] = useState(start);
  const n = shots.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);
  const close = () => { onClose(); closeModal?.(); };
  const s = shots[i];
  const thumbs = useRef<HTMLDivElement>(null);
  // Vignette active centrée dans sa rangée, et seulement dans sa rangée : scrollIntoView faisait aussi
  // défiler la visionneuse entière, et l'image centrale glissait à chaque changement.
  useEffect(() => {
    const row = thumbs.current;
    const on = row?.querySelector<HTMLElement>(".on");
    if (!row || !on) return;
    row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  }, [i]);
  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-shots-modal">
      <Focusable className="kp-shotv" flow-children="column" noFocusRing
        onButtonDown={(e: any) => { const b = e?.detail?.button; if (b === 5) go(-1); else if (b === 6) go(1); }}
        onOptionsButton={() => SC()?.ShowScreenshotsOnDisk?.(s.appid)} onOptionsActionDescription={t("Afficher dans le dossier")}>
        <div className="kp-shotv-top">
          <span className="kp-shotv-pill"><I.IcCamera size={20} />{t("Captures")}</span>
          <span className="kp-shotv-count">{g.name} · {i + 1} / {n}</span>
          <span className="kp-shotv-close" onClick={close}><Glyph b="cancel" />{t("Fermer")}</span>
        </div>
        <span className="kp-shotv-nav kp-shotv-prev" onClick={() => go(-1)} aria-label={t("Précédente")}><I.IcChevron size={22} /><Glyph b="lb" /></span>
        <img className="kp-shotv-big" src={s.url} alt="" />
        <span className="kp-shotv-nav kp-shotv-next" onClick={() => go(1)} aria-label={t("Suivante")}><Glyph b="rb" /><I.IcChevron size={22} /></span>
        <div className="kp-shotv-date">{when(s.created)}</div>
        <Focusable className="kp-shotv-thumbs" flow-children="row" noFocusRing ref={thumbs}>
          {shots.map((x, k) => (
            <Press key={x.handle} className={`kp-shotv-thumb ${k === i ? "on" : ""}`} onFocus={() => setI(k)} onPress={() => setI(k)} autoFocus={k === start}>
              <img src={x.thumb} alt="" />
            </Press>
          ))}
        </Focusable>
        <div className="kp-shotv-hints">
          <span><Glyph b="lb" /><Glyph b="rb" />{t("Précédente / suivante")}</span>
          <span><Glyph b="top" />{t("Afficher dans le dossier")}</span>
        </div>
      </Focusable>
    </ModalRoot>
  );
};

export function openShots(g: L.Game, shots: Shot[], start: number) {
  let h: { Close: () => void } | null = null;
  h = showModal(<Viewer g={g} shots={shots} start={start} onClose={() => h?.Close()} />);
}
