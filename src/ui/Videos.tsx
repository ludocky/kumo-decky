// Vidéos de la borne (maquettes AJ1 à AJ3, fenêtre AK1 à AK3) : bouton « Vidéo » du jeu affiché, et fenêtre pour tout télécharger ou effacer.
import { Focusable, ModalRoot } from "@decky/ui";
import { FC, ReactNode, useEffect, useRef, useState } from "react";
import { dec, pct, t, tn } from "../i18n";
import type { JukeItem } from "../jukebox";
import * as L from "../library";
import * as V from "../videos";
import { openModal } from "./Safe";
import { Glyph } from "./glyphs";
import { Press } from "./Pages";

/* eslint-disable @typescript-eslint/no-explicit-any */
const PATHS = {
  film: <><rect x="3.500" y="5" width="17" height="14" rx="3" /><path d="M10 9.300v5.400l4.600-2.700z" fill="currentColor" strokeWidth="1.600" /></>,
  dl: <path d="M12 4v10M7.500 10 12 14.500 16.500 10M5 19.500h14" />,
  tv: <><rect x="2.500" y="7.500" width="19" height="13" rx="3.200" /><path d="M8 3l4 4.500L16 3" /></>,
  ok: <path d="M5 12.500 10 17.500 19.500 7.500" />,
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

// Témoin TV de l'écran du jukebox (maquette AQ4) : éteint sans vidéo, bleu quand elle est prête, jaune avec une flèche si elle est
// à télécharger (trois points : en attente) ; il se remplit pendant le téléchargement. A télécharge ou arrête.
export const VideoLamp: FC<{ it: JukeItem }> = ({ it }) => {
  const s = useVideos();
  const box = useRef<HTMLSpanElement>(null);
  const v = s.items[it.appid], cur = s.cur?.it.appid === it.appid ? s.cur : null, queued = s.waiting.includes(it.appid);
  const mode = !s.on || !v ? "" : cur ? "run" : v.state === "ready" ? "ready" : v.state === "none" ? "none" : V.canGet(v) && (v.state === "found" || V.searched(it.appid) || queued) ? "get" : "";
  // Lu avant que React ne retire le bouton : s'il était sélectionné, la sélection passe sur Lecture au lieu de se perdre.
  const focused = !!box.current?.querySelector(".gpfocus");
  useEffect(() => { if (focused && mode !== "run" && mode !== "get") box.current?.closest(".kp-jb")?.querySelector<HTMLElement>(".kp-jb-play")?.focus(); }, [mode]);
  const part = cur && cur.size > 0 ? Math.min(1, cur.got / cur.size) : 0;
  const press = mode === "run" || mode === "get";
  const say = mode === "run" ? t("Arrêter") : t("Télécharger la vidéo");
  const pic = (
    <svg aria-hidden={press} role="img" aria-label={mode === "ready" ? t("Vidéo") : t("Pas de vidéo")} width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round">
      {mode === "run" && <rect x="4" y={19 - 10 * part} width="16" height={10 * part} fill="currentColor" fillOpacity=".6" stroke="none" />}
      {PATHS.tv}{mode === "get" && <path d={queued ? "M8 14h.01M12 14h.01M16 14h.01" : "M12 10.500v6M9.500 14.200l2.500 2.500 2.500-2.500"} strokeWidth="2" />}
    </svg>
  );
  return (
    <span ref={box} className={`kp-jq-lamp${mode === "get" ? " kp-jq-dl" : mode === "run" || mode === "ready" ? " kp-jq-tv" : ""}`}>
      {press ? <Press className="kp-jq-get" label={[say, queued && !cur ? t("en attente") : !cur && v?.size ? mb(v.size) : ""].filter(Boolean).join(" · ")} okLabel={say} onPress={() => (cur ? V.stopVideos() : V.getVideo(it))}>{pic}</Press> : pic}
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

const Row: FC<{ icon: keyof typeof PATHS; cls: string; title: string; sub: string; size?: string; n: number }> = ({ icon, cls, title, sub, size, n }) => (
  <div className="kp-vw-row">
    <span className={`kp-vw-ic ${cls}`}><Ic n={icon} size={20} /></span>
    <span className="kp-vw-txt"><b>{title}</b><span>{sub}</span></span>
    {size && <span className="kp-vw-size">{size}</span>}<b className="kp-vw-n">{n}</b>
  </div>
);
// Texte gris sous « Vidéos prêtes » et « À télécharger » : d'où elles viennent, et quoi faire sans compte ScreenScraper.
type Count = ReturnType<typeof V.videoCount>;
const fromText = (c: Count, nas: boolean) => [
  c.have.steam && t("{n} de Steam", { n: c.have.steam }), c.have.ss && t("{n} de ScreenScraper", { n: c.have.ss }),
  c.have.es && (nas ? t("{n} d'ES-DE, sur le NAS", { n: c.have.es }) : t("{n} d'ES-DE", { n: c.have.es })),
].filter(Boolean).join(" · ") || t("aucune pour l'instant");
const todoText = (c: Count, account: boolean) => {
  if (c.ss.n && !account) return c.steam.n ? t("{n} chez Steam · {m} avec un compte ScreenScraper", { n: c.steam.n, m: c.ss.n }) : t("connecte ton compte ScreenScraper dans le menu Decky");
  return [c.steam.n && t("{n} chez Steam", { n: c.steam.n }), c.ss.n && t("{n} chez ScreenScraper", { n: c.ss.n })].filter(Boolean).join(" · ") || (c.ready ? t("tout est déjà là") : t("rien à télécharger"));
};

// Avant d'effacer (maquette AK3) : une vraie question. « Non » est choisi à l'ouverture, et B veut dire non.
const EraseModal: FC<{ list: JukeItem[]; onClose: () => void; closeModal?: () => void }> = ({ list, onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  const s = useVideos(), c = V.videoCount(s), n = c.ready - c.have.es;
  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal kp-vw-modal">
      <Focusable className="kp-hunt kp-vw kp-vw-ask" flow-children="column" noFocusRing>
        <span className="kp-h-title"><span className="kp-h-ic"><Ic n="bin" size={22} /></span>{t("Effacer les téléchargements ?")}</span>
        <div className="kp-vw-why">
          <span><b>{n > 0 ? tn(n, "{n} vidéo sera effacée du Deck", "{n} vidéos seront effacées du Deck") : t("Les vidéos téléchargées seront effacées du Deck")}</b> ({mb(s.used)}).</span>
          <span>{t("Tu pourras les télécharger à nouveau.")}</span>
          {c.have.es > 0 && <span>{s.nas ? tn(c.have.es, "La vidéo d'ES-DE reste sur ton NAS.", "Les {n} vidéos d'ES-DE restent sur ton NAS.") : tn(c.have.es, "La vidéo d'ES-DE n'est pas touchée.", "Les {n} vidéos d'ES-DE ne sont pas touchées.")}</span>}
        </div>
        <Focusable className="kp-vw-acts" flow-children="row" noFocusRing>
          <Press className="kp-vw-sub" autoFocus label={t("Non, les garder")} okLabel={t("Non, les garder")} onPress={close}>{t("Non, les garder")}</Press>
          <Press className="kp-vw-sub kp-vw-yes" label={t("Oui, effacer")} okLabel={t("Oui, effacer")} onPress={() => { close(); V.clearVideos(list); }}>{t("Oui, effacer")}</Press>
        </Focusable>
      </Focusable>
    </ModalRoot>
  );
};

const errorText = (e: string): string => (({
  place: t("Il n'y a plus assez de place sur le Deck."), effacer: t("Les vidéos n'ont pas pu être effacées."),
  quota: t("Quota du jour atteint sur ScreenScraper. Réessaie demain."), quotako: t("Quota du jour atteint sur ScreenScraper. Réessaie demain."),
  closed: t("ScreenScraper est fermé pour le moment, réessaie plus tard."), login: t("Ton compte ScreenScraper est refusé : vérifie-le dans le menu Decky de Kumo."),
  net: t("Des vidéos n'ont pas pu être téléchargées. Vérifie la connexion, puis réessaie."),
} as Record<string, string>)[e] ?? t("ScreenScraper ne répond pas. Vérifie la connexion."));

const VideosModal: FC<{ list: JukeItem[]; onClose: () => void; closeModal?: () => void }> = ({ list, onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  const s = useVideos();
  // Steam sélectionnait l'interrupteur, premier de la fenêtre : on part du bouton principal. De même une fois les vidéos
  // effacées : le bouton « Effacer les téléchargements » disparaît avec elles.
  const top = useRef<HTMLSpanElement>(null), some = s.used > 0;
  useEffect(() => { const id = setTimeout(() => top.current?.closest(".kp-vw")?.querySelector<HTMLElement>(".kp-vw-main")?.focus(), 120); return () => clearTimeout(id); }, [some]);
  const c = V.videoCount(s), cur = s.cur, part = cur && cur.size > 0 ? Math.min(1, cur.got / cur.size) : 0;
  const running = !!cur || !!s.run;
  const art = cur ? L.verticalImage(cur.it.g) : null;
  const from = cur && s.items[cur.it.appid]?.src === "ss" ? t("Vidéo de ScreenScraper") : t("Extrait du magasin Steam");
  let main: { icon: ReactNode; text: string; run: () => void };
  if (running) main = { icon: <Ic n="none" size={21} />, text: t("Arrêter"), run: V.stopVideos };
  else if (c.todo) main = { icon: <Ic n="dl" size={21} />, text: t("Tout télécharger · {s}", { s: mb(c.size) }), run: () => V.getAllVideos(list) };
  else main = { icon: null, text: t("Fermer"), run: close };
  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal kp-vw-modal">
      <Focusable className="kp-hunt kp-vw" flow-children="column" noFocusRing>
        <div className="kp-h-head">
          <span ref={top} className="kp-h-title"><span className="kp-h-ic kp-jb-ic"><Ic n="film" size={23} /></span>{t("Vidéos de la borne")}</span>
          <span className="kp-h-meta"><span className="kp-h-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span></span>
        </div>
        <div className="kp-vw-sum"><b>{running ? c.ready : list.length}</b><span>{running ? t("vidéos prêtes sur {n} jeux", { n: list.length }) : tn(list.length, "jeu dans le jukebox", "jeux dans le jukebox")}</span>{some && <em>{t("{s} téléchargés", { s: mb(s.used) })}</em>}</div>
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
            <Row icon="ok" cls="kp-vw-ok" title={t("Vidéos prêtes")} sub={fromText(c, s.nas)} n={c.ready} />
            <Row icon="dl" cls="kp-vw-todo" title={t("À télécharger")} sub={todoText(c, s.ss)} size={c.size > 0 ? t("environ {s}", { s: mb(c.size) }) : undefined} n={c.steam.n + c.ss.n} />
            <Row icon="none" cls="kp-vw-no" title={t("Aucune vidéo trouvée")} sub={t("l'image du jeu s'affiche à la place")} n={c.none} />
          </div>
        )}
        {s.error && !running && <p className="kp-vw-err">{errorText(s.error)}</p>}
        <Press className="kp-vw-switch" role="switch" ariaChecked={s.on} label={t("Afficher les vidéos sur la borne")} okLabel={s.on ? t("Désactiver") : t("Activer")} onPress={() => V.setVideosOn(!s.on)}>
          <span>{t("Afficher les vidéos sur la borne")}</span><i className={s.on ? "kp-vw-on" : ""} />
        </Press>
        <Focusable className="kp-vw-acts" flow-children="row" noFocusRing>
          <Press className="kp-vw-main" autoFocus label={main.text} okLabel={running ? t("Arrêter") : c.todo ? t("Tout télécharger") : t("Fermer")} onPress={main.run}>{main.icon}{main.text}</Press>
          {!running && some && (
            <Press className="kp-vw-sub" label={t("Effacer les téléchargements")} okLabel={t("Effacer")} onPress={() => openModal("fenêtre effacer les vidéos", (shut) => <EraseModal list={list} onClose={shut} />)}>
              <Ic n="bin" size={21} />{t("Effacer les téléchargements")}
            </Press>
          )}
        </Focusable>
      </Focusable>
    </ModalRoot>
  );
};

export function openVideosWindow(list: JukeItem[]) {
  openModal("fenêtre vidéos", (close) => <VideosModal list={list} onClose={close} />);
}

export const VIDEO_CSS = `
.kp-vbtn{display:flex;align-items:center;gap:7px;height:30px;box-sizing:border-box;padding:0 14px 0 11px;border-radius:99px;background:var(--kh-row);color:var(--kh-ink);font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13.5px;white-space:nowrap;cursor:pointer}
:is(.kp-vbtn,.kp-vw-main,.kp-vw-sub).gpfocus{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--k-focus-ring)}
.kp-vbtn.gpfocus{background:var(--k-focus-bg);color:#fff}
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
.kp-vw-ic{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none}
.kp-vw-ok{background:#2FAE66;color:#fff}.kp-vw-todo{background:#FF8A3D;color:#2A0F1E}.kp-vw-no{background:var(--kh-track);color:var(--kh-ink)}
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
.kp-vw .kp-vw-sub.gpfocus:not(.kp-vw-yes,.kp-nt-yes,.kp-nt-del,.kp-nt-go){background:var(--k-focus-bg);color:#fff}
/* Confirmation avant d'effacer (maquette AK3) */
.kp-hunt.kp-vw.kp-vw-ask{width:500px;padding:26px 28px 28px;gap:20px}
.kp-vw-ask .kp-h-title{gap:12px;font-size:22px;line-height:28px;white-space:nowrap}
.kp-vw-ask .kp-h-ic{width:39px;height:39px;background:#E5484D;color:#fff}
.kp-vw-why{display:flex;flex-direction:column;gap:6px;font-weight:700;font-size:15.5px;line-height:23px;color:var(--kh-muted)}
.kp-vw-why b{font-family:inherit;font-weight:800;color:var(--kh-ink)}
.kp-vw-ask .kp-vw-sub{flex:1;padding:0 12px}
.kp-vw-sub.kp-vw-yes{background:#D93A40;color:#fff}
/* Fenêtre ouverte : les touches du jukebox ne répondent plus, leur rappel s'efface. */
html:has(.kp-vw) .kp-legend.kp-legend-juke{display:none!important}`;
