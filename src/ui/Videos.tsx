// Vidéos de la borne (maquettes AJ1 à AJ3) : bouton « Vidéo » du jeu affiché, et fenêtre pour tout télécharger ou effacer.
import { Focusable, ModalRoot, showModal } from "@decky/ui";
import { FC, ReactNode, useEffect, useRef, useState } from "react";
import { dec, pct, t } from "../i18n";
import type { JukeItem } from "../jukebox";
import * as L from "../library";
import * as V from "../videos";
import { Glyph } from "./glyphs";
import { Press } from "./Pages";

/* eslint-disable @typescript-eslint/no-explicit-any */
const PATHS = {
  film: <><rect x="3.500" y="5" width="17" height="14" rx="3" /><path d="M10 9.300v5.400l4.600-2.700z" fill="currentColor" strokeWidth="1.600" /></>,
  dl: <path d="M12 4v10M7.500 10 12 14.500 16.500 10M5 19.500h14" />,
  nas: <><rect x="4" y="4.500" width="16" height="6.500" rx="2" /><rect x="4" y="13" width="16" height="6.500" rx="2" /><path d="M8 7.800h.01M8 16.200h.01" /></>,
  pad: <><rect x="2.500" y="7" width="19" height="11" rx="5.500" /><path d="M8 10.500v4M6 12.500h4M15.500 11.500h.01M17.800 13.800h.01" /></>,
  bag: <><path d="M5 8.500h14l-1 11.500H6z" /><path d="M9 11V7a3 3 0 0 1 6 0v4" /></>,
  none: <><circle cx="12" cy="12" r="8.500" /><path d="M6.300 6.300l11.400 11.400" /></>,
  bin: <path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7M10.500 11v5M13.500 11v5" />,
};
const Ic: FC<{ n: keyof typeof PATHS; size: number }> = ({ n, size }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round">{PATHS[n]}</svg>
);
const num = (b: number) => dec(b / 1e6, b < 9.95e6 ? 1 : 0);
const mb = (b: number) => (b >= 1e9 ? t("{n} Go", { n: dec(b / 1e9) }) : t("{n} Mo", { n: num(b) }));

export const useVideos = () => {
  const [s, set] = useState(V.vidState());
  useEffect(() => { const f = () => set(V.vidState()); f(); return V.onVideos(f); }, []);
  return s;
};

// À côté de « En lecture » : à télécharger (poids annoncé), en cours, introuvable. Rien quand la vidéo est prête.
export const VideoChip: FC<{ it: JukeItem }> = ({ it }) => {
  const s = useVideos();
  const box = useRef<HTMLSpanElement>(null);
  const v = s.items[it.appid], cur = s.cur?.it.appid === it.appid ? s.cur : null, queued = s.waiting.includes(it.appid);
  const mode = !s.on || !v ? "" : cur ? "run" : v.state === "none" ? "none" : V.canGet(v) && (v.state === "found" || V.searched(it.appid) || queued) ? "get" : "";
  // Lu avant que React ne retire le bouton : s'il était sélectionné, la sélection passe sur Lecture au lieu de se perdre.
  const focused = !!box.current?.querySelector(".gpfocus");
  useEffect(() => { if (focused && mode !== "run" && mode !== "get") box.current?.closest(".kp-jb")?.querySelector<HTMLElement>(".kp-jb-play")?.focus(); }, [mode]);
  const part = cur && cur.size > 0 ? Math.min(1, cur.got / cur.size) : 0;
  const label = mode === "run" ? t("Arrêter") : t("Télécharger la vidéo");
  return (
    <span ref={box} className="kp-vc-box">
      {mode === "none" && <span className="kp-vc kp-vc-none"><Ic n="none" size={15} />{t("Pas de vidéo")}</span>}
      {(mode === "run" || mode === "get") && (
        <Press className="kp-vc" label={label} okLabel={label} onPress={() => (cur ? V.stopVideos() : V.getVideo(it))}
          style={cur ? { "--p": `${Math.round(part * 100)}%` } : undefined}>
          <Ic n="dl" size={15} />{[t("Vidéo"), cur ? (part ? pct(part) : "…") : queued ? t("en attente") : v?.size ? mb(v.size) : ""].filter(Boolean).join(" · ")}
        </Press>
      )}
    </span>
  );
};

// En haut du jukebox : combien de jeux ont leur vidéo ; ouvre la fenêtre.
export const VideosButton: FC<{ list: JukeItem[] }> = ({ list }) => {
  const s = useVideos();
  if (!s.known) return null;
  return (
    <Press className="kp-vbtn" label={t("Vidéos de la borne")} okLabel={t("Vidéos de la borne")} onPress={() => openVideosWindow(list)}>
      <Ic n="film" size={18} />{s.on ? t("Vidéos · {n} sur {m}", { n: V.videoCount(s).ready, m: list.length }) : t("Vidéos")}
    </Press>
  );
};

const Row: FC<{ icon: keyof typeof PATHS; color: string; title: string; sub: string; size?: string; n: number }> = ({ icon, color, title, sub, size, n }) => (
  <div className="kp-vw-row">
    <span className="kp-vw-ic" style={{ background: color }}><Ic n={icon} size={20} /></span>
    <span className="kp-vw-txt"><b>{title}</b><span>{sub}</span></span>
    {size && <span className="kp-vw-size">{size}</span>}<b className="kp-vw-n">{n}</b>
  </div>
);

const errorText = (e: string): string => (({
  place: t("Il n'y a plus assez de place sur le Deck."), effacer: t("Les vidéos n'ont pas pu être effacées."),
  quota: t("Quota du jour atteint sur ScreenScraper. Réessaie demain."), quotako: t("Quota du jour atteint sur ScreenScraper. Réessaie demain."),
  closed: t("ScreenScraper est fermé pour le moment, réessaie plus tard."), login: t("Ton compte ScreenScraper est refusé : vérifie-le dans le menu Decky de Kumo."),
  net: t("Des vidéos n'ont pas pu être téléchargées. Vérifie la connexion, puis réessaie."),
} as Record<string, string>)[e] ?? t("ScreenScraper ne répond pas. Vérifie la connexion."));

const VideosModal: FC<{ list: JukeItem[]; onClose: () => void; closeModal?: () => void }> = ({ list, onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  const s = useVideos();
  const [sure, setSure] = useState(false);
  useEffect(() => { if (!sure) return; const id = setTimeout(() => setSure(false), 4000); return () => clearTimeout(id); }, [sure]);
  // Steam sélectionnait l'interrupteur, premier de la fenêtre : on part du bouton principal.
  const top = useRef<HTMLSpanElement>(null);
  useEffect(() => { const id = setTimeout(() => top.current?.closest(".kp-vw")?.querySelector<HTMLElement>(".kp-vw-main")?.focus(), 120); return () => clearTimeout(id); }, []);
  const c = V.videoCount(s), cur = s.cur, part = cur && cur.size > 0 ? Math.min(1, cur.got / cur.size) : 0;
  const running = !!cur || !!s.run;
  const art = cur ? L.verticalImage(cur.it.g) : null;
  const from = cur && s.items[cur.it.appid]?.src === "ss" ? t("Vidéo de ScreenScraper") : t("Extrait du magasin Steam");
  let main: { icon: ReactNode; text: string; run: () => void };
  if (running) main = { icon: <Ic n="none" size={21} />, text: t("Arrêter"), run: V.stopVideos };
  else if (c.todo) main = { icon: <Ic n="dl" size={21} />, text: t("Tout télécharger · environ {s}", { s: mb(c.size) }), run: () => V.getAllVideos(list) };
  else main = { icon: null, text: t("Fermer"), run: close };
  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal kp-vw-modal">
      <Focusable className="kp-hunt kp-vw" flow-children="column" noFocusRing>
        <div className="kp-h-head">
          <span ref={top} className="kp-h-title"><span className="kp-h-ic kp-jb-ic"><Ic n="film" size={23} /></span>{t("Vidéos de la borne")}</span>
          <span className="kp-h-meta"><span className="kp-h-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span></span>
        </div>
        <div className="kp-vw-sum"><b>{c.ready}</b><span>{t("vidéos prêtes sur {n} jeux", { n: list.length })}</span>{s.used > 0 && <em>{t("{s} sur le Deck", { s: mb(s.used) })}</em>}</div>
        <div className="kp-vw-bar" aria-hidden="true">{([[c.ready, "#2FAE66"], [c.ss.n + c.steam.n, "#FF8A3D"], [c.none, "var(--kh-track)"]] as [number, string][]).map(([n, color]) => n > 0 && <i key={color} style={{ flex: n, background: color }} />)}</div>
        {cur ? (<>
          <div className="kp-vw-cur">
            {art ? <img key={art} src={art} alt="" /> : <b className="kp-jb-init">{cur.it.name.slice(0, 1)}</b>}
            <div>
              <span className="kp-h-lab">{s.run ? t("En cours · {n} sur {m}", { n: s.run.done + 1, m: s.run.total }) : t("En cours")}</span>
              <b className="kp-vw-name">{cur.it.name}</b>
              <span className="kp-vw-from">{cur.size > 0 ? `${from} · ${t("{a} sur {b} Mo", { a: num(cur.got), b: num(cur.size) })}` : t("Recherche de la vidéo…")}</span>
              <span className="kp-vw-prog"><span><i style={{ transform: `scaleX(${part})` }} /></span>{pct(part)}</span>
            </div>
          </div>
          <p>{t("Tu peux fermer cette fenêtre : la musique et le téléchargement continuent tant que le jukebox est ouvert. Tout s'arrête si tu lances un jeu.")}</p>
        </>) : (
          <div className="kp-vw-rows">
            {c.es > 0 && <Row icon="nas" color="#6AD2F5" title={s.nas ? t("Déjà sur ton NAS") : t("Déjà sur ton Deck")} sub={t("récupérées par ES-DE, rien à télécharger")} n={c.es} />}
            <Row icon="pad" color="#FFC531" title="ScreenScraper" sub={s.ss ? t("jeux émulés, version légère de 30 secondes") : t("connecte ton compte dans le menu Decky de Kumo")} size={c.ss.n && s.ss ? t("environ {s}", { s: mb(c.ss.size) }) : undefined} n={c.ss.n} />
            <Row icon="bag" color="#B9A6FF" title={t("Magasin Steam")} sub={t("courts extraits des bandes-annonces")} size={c.steam.n ? t("environ {s}", { s: mb(c.steam.size) }) : undefined} n={c.steam.n} />
            <Row icon="none" color="var(--kh-track)" title={t("Sans vidéo")} sub={t("l'image du jeu reste à l'écran")} n={c.none} />
          </div>
        )}
        {s.error && !running && <p className="kp-vw-err">{errorText(s.error)}</p>}
        <Press className="kp-vw-switch" role="switch" ariaChecked={s.on} label={t("Jouer les vidéos dans l'écran")} okLabel={s.on ? t("Désactiver") : t("Activer")} onPress={() => V.setVideosOn(!s.on)}>
          <span>{t("Jouer les vidéos dans l'écran")}</span><i className={s.on ? "kp-vw-on" : ""} />
        </Press>
        <Focusable className="kp-vw-acts" flow-children="row" noFocusRing>
          <Press className="kp-vw-main" autoFocus label={main.text} okLabel={running ? t("Arrêter") : c.todo ? t("Tout télécharger") : t("Fermer")} onPress={main.run}>{main.icon}{main.text}</Press>
          {!running && s.used > 0 && (
            <Press className="kp-vw-sub" label={t("Effacer les vidéos téléchargées")} okLabel={sure ? t("Confirmer ?") : t("Effacer")} onPress={() => { if (sure) { setSure(false); V.clearVideos(list); } else setSure(true); }}>
              <Ic n="bin" size={21} />{sure ? t("Confirmer ?") : t("Effacer")}
            </Press>
          )}
        </Focusable>
      </Focusable>
    </ModalRoot>
  );
};

export function openVideosWindow(list: JukeItem[]) {
  let h: { Close: () => void } | null = null;
  h = showModal(<VideosModal list={list} onClose={() => h?.Close()} />);
}

export const VIDEO_CSS = `
.kp-vc-row{display:flex;align-items:center;gap:14px;min-width:0}
.kp-vc-box:empty{display:none}
.kp-vc{display:flex;align-items:center;gap:6px;height:24px;box-sizing:border-box;padding:0 12px 0 9px;border-radius:99px;background:linear-gradient(90deg,rgba(255,95,162,.55) var(--p,0%),transparent var(--p,0%)),var(--kh-row);color:var(--kh-ink);font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;line-height:16px;white-space:nowrap;cursor:pointer}
.kp-vc.kp-vc-none{background:none;color:var(--kh-muted);cursor:default;padding:0}
.kp-vbtn{display:flex;align-items:center;gap:7px;height:30px;box-sizing:border-box;padding:0 14px 0 11px;border-radius:99px;background:var(--kh-row);color:var(--kh-ink);font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13.5px;white-space:nowrap;cursor:pointer}
:is(.kp-vc,.kp-vbtn,.kp-vw-main,.kp-vw-sub).gpfocus{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--k-focus-ring)}
.kp-jb .kp-h-meta:has(.kp-vbtn){gap:23px}
/* Fenêtre « Vidéos de la borne », posée sur le jukebox. */
.kp-hunt.kp-vw{--kh-row:#ECE6FA;--kh-muted:#62587C;--kh-lab:#625985;--kh-track:#D9D0F0;width:680px;height:auto;max-height:calc(100vh - 70px);box-sizing:border-box;padding:22px 28px 26px;gap:18px;border-radius:28px;box-shadow:0 24px 70px rgba(0,0,0,.6)}
html[data-kumo-theme=dark] .kp-hunt.kp-vw{--kh-row:#2E2650;--kh-muted:#A9A1C6;--kh-lab:#A39BC4;--kh-track:#3A3160}
@media (max-height:700px){.kp-hunt.kp-vw{gap:12px;padding:16px 24px 20px}}
.kp-vw svg{display:block;flex:none}
.kp-vw b{font-family:"Kumo Fredoka",sans-serif}
.kp-vw-sum{display:flex;align-items:baseline;gap:10px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:18px;color:var(--kh-muted);white-space:nowrap}
.kp-vw-sum b{font-weight:700;font-size:44px;line-height:48px;color:var(--kh-ink)}
.kp-vw-sum em{margin-left:auto;font-style:normal;font-size:14px}
.kp-vw-bar{flex:none;display:flex;gap:4px;height:12px;border-radius:99px;overflow:hidden}
.kp-vw-rows{display:flex;flex-direction:column;gap:9px}
.kp-vw-row{display:flex;align-items:center;gap:14px;height:58px;box-sizing:border-box;padding:0 18px 0 12px;border-radius:15px;background:var(--kh-side)}
.kp-vw-ic{width:36px;height:36px;border-radius:50%;color:#1D1730;display:flex;align-items:center;justify-content:center;flex:none}
html[data-kumo-theme=dark] .kp-vw-row:last-child .kp-vw-ic{color:var(--kh-ink)}
.kp-vw-txt{flex:1;min-width:0;display:flex;flex-direction:column;font-weight:700;font-size:13px;line-height:17px;color:var(--kh-muted)}
.kp-vw-txt b{font-weight:600;font-size:16px;line-height:20px;color:var(--kh-ink)}
.kp-vw-size{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13.5px;color:var(--kh-muted);white-space:nowrap}
.kp-vw-n{font-weight:700;font-size:21px;line-height:26px;width:44px;text-align:right}
.kp-vw-cur{height:190px;box-sizing:border-box;padding:18px 20px;border-radius:18px;background:var(--kh-side);display:flex;align-items:center;gap:20px}
.kp-vw-cur>img,.kp-vw-cur>b{width:102px;height:153px;border-radius:10px;object-fit:cover;display:block;flex:none}
.kp-vw-cur>b{display:flex}
.kp-vw-cur>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}
.kp-vw-name{font-weight:700;font-size:23px;line-height:28px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-vw-from{font-weight:700;font-size:14px;line-height:18px;color:var(--kh-muted);font-variant-numeric:tabular-nums}
.kp-vw-prog{display:flex;align-items:center;gap:14px;margin-top:6px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15px;font-variant-numeric:tabular-nums}
.kp-vw-prog>span{flex:1;height:10px;border-radius:99px;background:var(--kh-track);overflow:hidden}
.kp-vw-prog i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#FF5FA2,#FFC531);transform-origin:0 0;transition:transform .35s linear}
.kp-vw p{margin:0;font-weight:700;font-size:14px;line-height:19px;color:var(--kh-muted)}
.kp-vw p.kp-vw-err{color:#C2286B}
html[data-kumo-theme=dark] .kp-vw p.kp-vw-err{color:#FF8FBD}
.kp-vw-switch{display:flex;align-items:center;gap:12px;margin:-7px -12px;padding:7px 12px;border-radius:14px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15px;cursor:pointer}
.kp-vw-switch.gpfocus{background:var(--kh-focus);box-shadow:0 0 0 2px #fff,0 0 0 5px var(--k-focus-ring)}
.kp-vw-switch span{flex:1}
.kp-vw-switch i{position:relative;width:46px;height:26px;border-radius:99px;background:var(--kh-track);transition:background .2s}
.kp-vw-switch i::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .2s}
.kp-vw-switch i.kp-vw-on{background:#2FAE66}.kp-vw-switch i.kp-vw-on::after{transform:translateX(20px)}
.kp-vw-acts{display:flex;gap:14px}
.kp-vw-main,.kp-vw-sub{height:48px;box-sizing:border-box;padding:0 20px 0 17px;border-radius:99px;display:flex;align-items:center;justify-content:center;gap:9px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:16px;white-space:nowrap;cursor:pointer;background:var(--kh-row);color:var(--kh-ink)}
.kp-vw-main{flex:1;background:linear-gradient(135deg,#FF5FA2,#FF8A3D);color:#2A0F1E}
/* Fenêtre ouverte : les touches du jukebox ne répondent plus, leur rappel s'efface. */
html:has(.kp-vw) .kp-legend.kp-legend-juke{display:none!important}`;
