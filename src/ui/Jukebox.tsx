// « Jukebox » dans le cadre de la fenêtre Succès : les disques défilent autour d'une borne d'arcade en TV (maquettes
// AH1 à AH3, Cabinet.tsx), sous une arche à néons en Portable (maquette AE2) (croix gauche / droite, molette ou clic), A écoute celui du centre ; commandes, avancement et suite en dessous.
import { Focusable, ModalRoot, showModal } from "@decky/ui";
import { FC, useEffect, useRef, useState } from "react";
import { useCompact } from "../compact";
import { minutesText, pct, t, tn } from "../i18n";
import * as J from "../jukebox";
import * as L from "../library";
import * as V from "../videos";
import { CAB_CSS, Cabinet, CabSun, Push } from "./Cabinet";
import { hoverIn, hoverOut, zoomOf } from "./controls";
import { Glyph, glyphLabel, useGlyphStyle } from "./glyphs";
import { Img } from "./Img";
import { FooterLegend, Marquee, Press } from "./Pages";
import { useVideos, VIDEO_CSS, VideoChip, VideosButton } from "./Videos";

/* eslint-disable @typescript-eslint/no-explicit-any */
const PATHS = {
  shuffle: <path d="M3 6h3.5c2 0 3.300 1 4.300 2.600l2.400 6.800c1 1.600 2.300 2.600 4.300 2.600H21M3 18h3.500c1.600 0 2.800-.7 3.700-1.800M21 6h-3.500c-1.600 0-2.800.7-3.700 1.800M18 3l3 3-3 3M18 15l3 3-3 3" />,
  prev: <><path d="M19 5.500v13L9 12z" fill="currentColor" /><path d="M5.500 5.500v13" /></>,
  next: <><path d="M5 5.500v13L15 12z" fill="currentColor" /><path d="M18.500 5.500v13" /></>,
  pause: <path d="M8 5v14M16 5v14" strokeWidth="4.600" />,
  play: <path d="M8 5v14l11-7z" fill="currentColor" />,
  repeat: <path d="M4 11V9.500A3.500 3.500 0 0 1 7.500 6H20M17 3l3 3-3 3M20 13v1.500A3.500 3.500 0 0 1 16.500 18H4M7 21l-3-3 3-3" />,
  volume: <><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor" /><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.500a8 8 0 0 1 0 11" /></>,
  note: <><path d="M9 17.500V6l10-2v11.500" /><circle cx="6.500" cy="17.500" r="2.500" fill="currentColor" /><circle cx="16.500" cy="15.500" r="2.500" fill="currentColor" /></>,
};
const Svg: FC<{ n: keyof typeof PATHS; size: number }> = ({ n, size }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round">{PATHS[n]}</svg>
);
export const JukeIcon: FC<{ size?: number }> = ({ size = 24 }) => <Svg n="note" size={size} />;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const useJuke = () => {
  const [s, set] = useState(J.jukeState());
  useEffect(() => { const f = () => set(J.jukeState()); f(); return J.onJuke(f); }, []);
  return s;
};

const Cover: FC<{ it: J.JukeItem; className: string }> = ({ it, className }) => {
  const [bad, setBad] = useState(false);
  const src = L.verticalImage(it.g);
  return src && !bad ? <img className={className} src={src} alt="" onError={() => setBad(true)} /> : <b className={`${className} kp-jb-init`}>{it.name.slice(0, 1)}</b>;
};

// Barres décoratives : hauteurs et rythmes fixes (elles ne suivent pas le son), arrêtées en pause.
const RISE = Array.from({ length: 36 }, (_, i) => ({
  h: Math.max(12, Math.round((0.25 + 0.75 * (0.5 + 0.5 * Math.sin(i * 0.55 + 2)) * (0.55 + 0.45 * Math.abs(Math.sin(i * 12.9898)))) * 100)),
  d: 0.7 + 0.8 * Math.abs(Math.sin(i * 78.233)), w: Math.abs(Math.sin(i * 37.719)),
}));
const TINTS = ["#7B5CFF", "#6AD2F5", "#7B5CFF", "#FF5FA2", "#FF8A3D"];
const Bars: FC<{ right?: boolean }> = ({ right }) => (
  <div className={`kp-jb-bars${right ? " kp-jb-right" : ""}`} aria-hidden="true">
    {RISE.map((b, i) => <i key={i} style={{ height: `${b.h}%`, background: TINTS[Math.floor(i * 5 / 36)], animationDuration: `${b.d.toFixed(2)}s`, animationDelay: `-${b.w.toFixed(2)}s` }} />)}
  </div>
);
const MiniBars: FC = () => <span className="kp-jb-mini" aria-hidden="true"><i /><i /><i /><i /></span>;

// Arche : tube principal (halo, couleur, filet clair), tube intérieur et ampoules le long de la courbe.
const arch = (rx: number, ry: number) => `M${-rx} 380V${ry + 14}A${rx} ${ry} 0 0 1 ${rx} ${ry + 14}V380`;
const BULBS = Array.from({ length: 13 }, (_, i) => ({ x: 161 * Math.cos(Math.PI * (1 - i / 12)), y: 166 - 143 * Math.sin(Math.PI * i / 12) }));
const Neon: FC = () => (
  <svg className="kp-jb-neon" aria-hidden="true" width="400" height="380" viewBox="-200 0 400 380" fill="none">
    <defs>
      <linearGradient id="kp-jb-n1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFC531" /><stop offset=".5" stopColor="#FF5FA2" /><stop offset="1" stopColor="#7B5CFF" /></linearGradient>
      <linearGradient id="kp-jb-n2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6AD2F5" /><stop offset="1" stopColor="#7B5CFF" /></linearGradient>
      <radialGradient id="kp-jb-n3"><stop offset=".3" stopColor="#FFC531" stopOpacity=".75" /><stop offset="1" stopColor="#FFC531" stopOpacity="0" /></radialGradient>
    </defs>
    <path d={`${arch(170, 152)}Z`} fill="#1B1340" opacity=".94" />
    <path d={arch(170, 152)} stroke="url(#kp-jb-n1)" strokeWidth="22" opacity=".22" />
    <path d={arch(170, 152)} stroke="url(#kp-jb-n1)" strokeWidth="9" />
    <path d={arch(170, 152)} stroke="#FFF3DC" strokeWidth="2.200" opacity=".85" />
    <path d={arch(152, 134)} stroke="url(#kp-jb-n2)" strokeWidth="4.500" opacity=".95" />
    {BULBS.map((b, i) => <circle key={`h${i}`} cx={b.x} cy={b.y} r="9" fill="url(#kp-jb-n3)" />)}
    {BULBS.map((b, i) => <circle key={i} cx={b.x} cy={b.y} r="3.500" fill="#FFF3DC" />)}
  </svg>
);

const at = (e: any): number => {
  const r = e.currentTarget.getBoundingClientRect(), z = zoomOf(e.currentTarget);
  return r.width > 0 ? Math.max(0, Math.min(1, (e.clientX / z - r.left) / r.width)) : 0;
};
// Barre réglable : gauche / droite à la manette, clic à la souris.
const Slider: FC<{ className: string; value: number; label: string; ok?: string; onOk?: () => void; onStep: (d: -1 | 1) => void; onSet: (v: number) => void }> =
  ({ className, value, label, ok, onOk, onStep, onSet }) => (
    <Focusable className={`kp-jb-bar ${className}`} role="slider" aria-label={label} aria-valuenow={Math.round(value * 100)} noFocusRing onMouseEnter={hoverIn} onMouseLeave={hoverOut}
      onActivate={() => onOk?.()} onClick={(e: any) => onSet(at(e))}
      {...({ onOKActionDescription: ok, onMoveLeft: () => { onStep(-1); return true; }, onMoveRight: () => { onStep(1); return true; } } as any)}>
      <span className="kp-jb-track"><i style={{ width: `${value * 100}%` }} /><b style={{ left: `${value * 100}%` }} /></span>
    </Focusable>
  );

// Seule partie redessinée pendant la lecture (environ 4 fois par seconde).
const Progress: FC<{ now: J.JukeItem | null; playing: boolean }> = ({ now, playing }) => {
  const [, tick] = useState(0);
  useEffect(() => J.onProgress(() => tick((x) => x + 1)), [now?.appid]);
  const { at: pos, total } = J.progress();
  return (
    <div className="kp-jb-prog">
      <span>{clock(pos)}</span>
      <Slider className="kp-jb-time" value={total > 0 ? Math.min(1, pos / total) : 0} label={t("Avancement du morceau")} ok={playing ? t("Pause") : t("Reprendre")} onOk={J.toggle}
        onStep={(d) => J.seek(pos + d * 10)} onSet={(v) => J.seek(v * total)} />
      <span>{total > 0 ? clock(total) : "–:––"}</span>
    </div>
  );
};

// Pied de page pendant le jukebox : ses touches prennent la place de la légende des jaquettes, dans la même pastille.
// En jaune, comme les boutons de la fenêtre : aléatoire et répétition quand ils sont actifs.
const JukeKeys: FC<{ s: J.JukeState }> = ({ s }) => (
  <FooterLegend cls="kp-legend-juke">
    <span className={s.shuffle ? "kp-lg-act" : ""}><Glyph b="left" cls="kp-lg-k" />{t("Aléatoire")}</span>
    <span><Glyph b="top" cls="kp-lg-k" />{s.playing ? t("Pause") : t("Reprendre")}</span>
    <span className={s.repeat ? "kp-lg-act" : ""}><Glyph b="menu" cls="kp-lg-k" />{t("Répéter")}</span>
    <span><Glyph b="lb" cls="kp-lg-k" /><Glyph b="rb" cls="kp-lg-k" />{t("Morceau")}</span>
    <span><Glyph b="lt" cls="kp-lg-k" /><Glyph b="rt" cls="kp-lg-k" />{t("Volume")}</span>
  </FooterLegend>
);

const JukeModal: FC<{ onClose: () => void; closeModal?: () => void }> = ({ onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  const s = useJuke();
  const pad = useGlyphStyle();
  const tv = !useCompact();
  const [pick, setPick] = useState<J.JukeItem | null>(null); // disque amené au centre sans l'écouter (null : celui qui joue)
  useEffect(() => { J.openJukebox(); return () => J.closeJukebox(); }, []);

  const list = s.list ?? [], n = list.length;
  const center = pick ?? s.now ?? list[0] ?? null;
  // Vidéos de la borne : seulement en TV. Celle du jeu affiché est cherchée quand on s'y arrête.
  useVideos();
  useEffect(() => { if (!tv || !n) return; V.openVideos(J.jukeState().list ?? []); return V.closeVideos; }, [tv, n > 0]);
  const vid = center ? V.vidState().items[center.appid]?.state : undefined;
  useEffect(() => { if (!tv || !center || vid !== "new") return; const id = setTimeout(() => V.findVideo(center), 700); return () => clearTimeout(id); }, [tv, center?.appid, vid]);
  const browsing = !!center && center.appid !== s.now?.appid;
  const ci = center ? list.findIndex((x) => x.appid === center.appid) : -1;
  const push = useRef<Push>({ d: 1, at: 0 }), lean = (d: number) => { push.current = { d, at: Date.now() }; }; // sens du joystick de la borne
  const browse = (d: number) => { if (n > 1) { lean(d); const x = list[(ci + d + n) % n]; setPick(x.appid === s.now?.appid ? null : x); } };
  const go = (f: () => void) => { setPick(null); f(); };
  const prev = () => { lean(-1); go(J.previous); }, skip = () => { lean(1); go(J.next); };
  const listen = () => { if (!center) return; if (browsing) go(() => J.play(center)); else J.toggle(); };
  const next = J.upNext();
  // Trois disques de chaque côté, moins si la liste est courte (jamais deux fois le même).
  const around: { it: J.JukeItem; o: number }[] = [];
  if (ci >= 0) for (let o = -3; o <= 3; o++) if (Math.abs(o) <= (n - 1) / 2 || (n === 2 && o === 1)) around.push({ it: list[(ci + o + n) % n], o });

  const total = list.reduce((a, x) => a + x.seconds, 0) / 60;
  const sub = n ? [tn(n, "{n} musique", "{n} musiques"), total >= 1 ? t("{t} d'écoute", { t: total >= 60 ? `${Math.round(total / 60)} h` : minutesText(total) }) : ""].filter(Boolean).join(" · ") : "";
  const onButton = (e: any) => {
    const b = e?.detail?.button;
    if (b !== 5 && b !== 6 && b !== 7 && b !== 8) return;
    e.preventDefault?.(); e.stopPropagation?.();
    if (b === 5) prev(); else if (b === 6) skip(); else J.setVolume(s.volume + (b === 8 ? 0.1 : -0.1));
  };
  const keys: any = n ? {
    // Touches expliquées dans la pastille du pied de page (JukeKeys), pas à droite de la barre de Steam.
    onOptionsButton: () => J.toggle(), onSecondaryButton: () => J.setShuffle(!s.shuffle),
    onMenuButton: () => J.setRepeat(!s.repeat), onButtonDown: onButton,
  } : {};
  const side = browsing ? s.now : next;

  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal">
      {n > 0 && <JukeKeys s={s} />}
      <Focusable className={`kp-hunt kp-jb${s.playing ? "" : " kp-jb-still"}`} flow-children="column" noFocusRing {...keys}>
        <div className="kp-h-head">
          <span className="kp-h-title"><span className="kp-h-ic kp-jb-ic"><Svg n="note" size={22} /></span>{t("Jukebox")}</span>
          <span className="kp-h-game">{sub}</span>
          <Focusable className="kp-h-meta" flow-children="row" noFocusRing>
            {tv && n > 0 && <VideosButton list={list} />}
            <span className="kp-h-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span>
          </Focusable>
        </div>
        {!s.list ? <p className="kp-h-wait">{t("Chargement de tes musiques…")}</p> : !center ? (
          <Press className="kp-jb-empty" autoFocus onPress={close} okLabel={t("Fermer")}>
            <span className="kp-h-ic kp-jb-ic"><Svg n="note" size={22} /></span>
            <b>{t("Ton jukebox est vide")}</b>
            <span>{t("Ouvre la fiche d'un jeu, puis « Musique », pour lui choisir un morceau. Il arrivera ici.")}</span>
          </Press>
        ) : (<>
          <Press className={`kp-jb-stage${tv ? " kp-jb-tv" : ""}`} autoFocus label={center.name} okLabel={browsing ? t("Écouter") : s.playing ? t("Pause") : t("Reprendre")} onPress={listen}
            pad={{ onMoveLeft: () => { browse(-1); return true; }, onMoveRight: () => { browse(1); return true; }, onWheel: (e: any) => browse((e.deltaY || e.deltaX) > 0 ? 1 : -1) }}>
            <div className="kp-jb-view">
            {L.heroImage(center.g) && <Img key={center.appid} className="kp-jb-bg" src={L.heroImage(center.g)!} alt="" />}
            <i className="kp-jb-glow" />
            <div className="kp-jb-in">
              {tv ? <CabSun /> : <>
                <Neon />
                <span className={`kp-jb-vinyl${browsing ? " kp-jb-stop" : ""}`} aria-hidden="true"><Cover key={center.appid} it={center} className="kp-jb-label" /><i /></span>
              </>}
              {around.map(({ it, o }) => (
                <span key={it.appid} className="kp-jb-disc" data-o={o} onClick={o ? (e: any) => { e.stopPropagation(); browse(o); } : undefined}>
                  <Cover it={it} className="kp-jb-img" />
                </span>
              ))}
            </div>
            <i className="kp-jb-floor" />{tv && <i className="kp-jb-ground" />}<Bars /><Bars right />
            </div>
            {tv && <Cabinet g={center.g} name={center.name} push={push} paused={!browsing && !!s.now && !s.playing && !s.failed} video={V.videoUrl(center.appid)} onBadVideo={() => V.brokenVideo(center)} />}
            <span className="kp-jb-key kp-jb-lb">{glyphLabel("lb", pad)}</span><span className="kp-jb-key kp-jb-rb">{glyphLabel("rb", pad)}</span>
          </Press>

          <Focusable className="kp-jb-desk" flow-children="row" noFocusRing>
            <div className="kp-jb-who">
              <Focusable className="kp-vc-row" flow-children="row" noFocusRing>
              <span className={`kp-jb-chip${browsing ? " kp-jb-chip-pick" : ""}`}>{!browsing && s.playing && <MiniBars />}
                {browsing ? t("À écouter") : s.failed ? t("Lecture impossible") : s.playing ? t("En lecture") : t("En pause")}</span>
              {tv && <VideoChip key={center.appid} it={center} />}
              </Focusable>
              <span className={`kp-jb-name${center.name.length > 16 ? " kp-jb-long" : ""}`}>{center.name}</span>
              <Marquee key={center.appid} className="kp-jb-title" text={center.title} />
              {center.g.minutes > 0 && <span className="kp-jb-time-played">{t("Tu y as joué {t}", { t: minutesText(center.g.minutes) })}</span>}
            </div>
            <Focusable className="kp-jb-mid" flow-children="column" noFocusRing>
              <Focusable className="kp-jb-btns" flow-children="row" noFocusRing>
                <Press className={`kp-jb-btn kp-jb-s${s.shuffle ? " kp-jb-on" : ""}`} label={t("Aléatoire")} okLabel={t("Aléatoire")} onPress={() => J.setShuffle(!s.shuffle)}><Svg n="shuffle" size={21} /></Press>
                <Press className="kp-jb-btn" label={t("Précédente")} okLabel={t("Précédente")} onPress={prev}><Svg n="prev" size={24} /></Press>
                <Press className="kp-jb-btn kp-jb-play" preferred label={s.playing ? t("Pause") : t("Reprendre")} okLabel={s.playing ? t("Pause") : t("Reprendre")} onPress={J.toggle}><Svg n={s.playing ? "pause" : "play"} size={32} /></Press>
                <Press className="kp-jb-btn" label={t("Suivante")} okLabel={t("Suivante")} onPress={skip}><Svg n="next" size={24} /></Press>
                <Press className={`kp-jb-btn kp-jb-s${s.repeat ? " kp-jb-on" : ""}`} label={t("Répéter ce morceau")} okLabel={t("Répéter")} onPress={() => J.setRepeat(!s.repeat)}><Svg n="repeat" size={21} /></Press>
              </Focusable>
              <Progress now={s.now} playing={s.playing} />
            </Focusable>
            <Focusable className="kp-jb-side" flow-children="column" noFocusRing>
              {side && (
                <Press className="kp-jb-next" label={side.name} okLabel={browsing ? t("Revenir") : t("Écouter")} /* court : la pastille du pied de page garde sa place en Portable */ onPress={() => (browsing ? setPick(null) : go(() => J.play(side)))}>
                  <Cover key={side.appid} it={side} className="kp-jb-thumb" />
                  <span className="kp-h-txt">
                    <span className="kp-h-lab">{browsing ? (s.playing ? t("En lecture") : t("En pause")) : t("À suivre")}</span>
                    <Marquee className="kp-jb-n1" text={side.name} />
                    <Marquee className="kp-jb-n2" text={`${side.title}${side.seconds > 0 ? ` · ${clock(side.seconds)}` : ""}`} />
                  </span>
                </Press>
              )}
              <div className="kp-jb-vol">
                <Svg n="volume" size={20} />
                <Slider className="kp-jb-loud" value={s.volume} label={t("Volume")} onStep={(d) => J.setVolume(s.volume + d * 0.05)} onSet={J.setVolume} />
                <b>{pct(s.volume)}</b>
              </div>
            </Focusable>
          </Focusable>
        </>)}
      </Focusable>
    </ModalRoot>
  );
};

export const openJukeboxWindow = () => {
  let h: { Close: () => void } | null = null;
  h = showModal(<JukeModal onClose={() => h?.Close()} />);
};

const px = (o: number, x: number, y: number, k: number): string => {
  const s = Math.sign(o);
  return `.kp-jb-disc[data-o="${o}"]{transform:translate(${s * x}px,${y}px) perspective(900px) rotateY(${-s * 38}deg) scale(${k})}`;
};
export const JUKE_CSS = `
/* Pastille du pied de page : les touches du jukebox remplacent la légende des jaquettes, en TV comme en Portable. */
:has(>.kp-legend-juke)>.kp-legend:not(.kp-legend-juke){display:none!important}
html .kp-legend.kp-legend-juke{display:flex!important;height:30px;gap:16px;font-size:12.5px;color:rgba(255,255,255,.9)}
.kp-legend-juke span{gap:5px}
.kp-legend-juke .kg.kg-face{width:20px;height:20px;font-size:11.5px;line-height:1;display:flex;justify-content:center;flex:none}
.kp-legend-juke .kg.kg-bump{min-width:28px;height:18px;padding:0 5px;font-size:10px;line-height:1;display:flex;justify-content:center;flex:none;box-sizing:border-box}
.kp-legend-juke .kg svg{width:13px;height:13px}
.kp-legend-juke .kp-lg-act{color:#FFC531}
html[data-kumo-compact] .kp-legend.kp-legend-juke{height:25px;gap:6px;padding:0 7px;font-size:11px}
html[data-kumo-compact] .kp-legend-juke span{gap:3px}
html[data-kumo-compact] .kp-legend-juke .kg.kg-face{width:16px;height:16px;font-size:9.5px}
html[data-kumo-compact] .kp-legend-juke .kg.kg-bump{min-width:22px;height:15px;padding:0 3px;font-size:9px}
.kp-hunt.kp-jb{--kh-row:#ECE6FA;--kh-muted:#62587C;--kh-lab:#625985;--kh-track:#D9D0F0;--jb-k:1;--jb-h:376px;width:min(1230px,94vw);height:min(680px,calc(100vh - 110px));padding:20px 28px 24px;gap:14px}
html[data-kumo-theme=dark] .kp-hunt.kp-jb{--kh-row:#2E2650;--kh-muted:#A9A1C6;--kh-lab:#A39BC4;--kh-track:#3A3160}
@media (max-height:780px){.kp-hunt.kp-jb{--jb-k:.8;--jb-h:300px}}
.kp-jb svg{display:block;flex:none}
.kp-h-ic.kp-jb-ic{background:linear-gradient(135deg,#FF5FA2,#FF8A3D);color:#2A0F1E}
.kp-jb-stage{position:relative;height:var(--jb-h);flex:none;border-radius:20px;cursor:pointer}
/* La scène coupe ce qui dépasse ; la borne, elle, sort du cadre par le haut. */
.kp-jb-view{position:absolute;inset:0;border-radius:20px;overflow:hidden;border:2px solid var(--kh-line);box-sizing:border-box;background:#140F2E}
.kp-jb-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.32;filter:blur(3px);transform:scale(1.03)}
.kp-jb-glow{position:absolute;inset:0;background:radial-gradient(ellipse 60% 90% at 50% 40%,rgba(123,92,255,.42),rgba(20,15,46,.86) 78%)}
.kp-jb-in{position:absolute;left:50%;top:0;width:0;height:0;transform:scale(var(--jb-k));transform-origin:0 0}
.kp-jb-neon{position:absolute;left:-200px;top:0;z-index:4}
/* Disques : tous ont la taille de celui du centre ; seule la transformation change, le défilement reste fluide. */
.kp-jb-disc{position:absolute;left:-82px;top:72px;width:164px;height:246px;border-radius:13px;overflow:hidden;box-sizing:border-box;box-shadow:0 18px 34px rgba(0,0,0,.55);transition:transform .28s cubic-bezier(.2,.8,.2,1)}
.kp-jb-disc::after{content:"";position:absolute;inset:0;background:#140F2E;opacity:0;transition:opacity .28s}
.kp-jb-disc[data-o="0"]{z-index:6;border:4px solid #fff;box-shadow:0 22px 44px rgba(0,0,0,.65)}
.kp-jb-stage.gpfocus .kp-jb-disc[data-o="0"]{box-shadow:0 0 0 4px #7B5CFF,0 22px 44px rgba(0,0,0,.65)}
${[1, -1].map((s) => px(s, 238, -17, 0.959) + px(2 * s, 362, -3, 0.846) + px(3 * s, 470, 10, 0.74)).join("\n")}
.kp-jb-disc:is([data-o="1"],[data-o="-1"]){z-index:3}.kp-jb-disc:is([data-o="1"],[data-o="-1"])::after{opacity:.12}
.kp-jb-disc:is([data-o="2"],[data-o="-2"]){z-index:2}.kp-jb-disc:is([data-o="2"],[data-o="-2"])::after{opacity:.34}
.kp-jb-disc:is([data-o="3"],[data-o="-3"]){z-index:1}.kp-jb-disc:is([data-o="3"],[data-o="-3"])::after{opacity:.54}
/* TV : la borne tient la place du disque du centre, qui s'y glisse en disparaissant. */
.kp-jb-tv{z-index:2}
.kp-jb-tv .kp-jb-disc[data-o="0"]{z-index:0;opacity:0;transform:translate(0,-10px) scale(.5);transition:transform .28s cubic-bezier(.2,.8,.2,1),opacity .2s}
${[1, -1].map((s) => px(s, 246, -8, 0.919) + px(2 * s, 368, 5, 0.813) + px(3 * s, 474, 17, 0.715)).join("\n").replace(/\.kp-jb-disc/g, ".kp-jb-tv .kp-jb-disc")}
.kp-jb-tv .kp-jb-bars{width:calc(50% - 22px - 191px * var(--jb-k))}
.kp-jb-tv .kp-jb-bg{opacity:.22;filter:blur(6px);transform:scale(1.04)}
.kp-jb-tv .kp-jb-glow{background:radial-gradient(ellipse 62% 95% at 50% 42%,rgba(123,92,255,.4),rgba(20,15,46,.9) 80%)}
.kp-jb-ground{position:absolute;left:50%;bottom:-12px;width:460px;height:52px;margin-left:-230px;border-radius:50%;background:radial-gradient(ellipse 62% 23% at 50% 50%,rgba(6,3,18,.85),transparent 100%),radial-gradient(ellipse at 50% 50%,rgba(255,150,130,.5),rgba(123,92,255,.25) 45%,transparent 70%)}
.kp-jb-img{width:100%;height:100%;object-fit:cover;display:block}
.kp-jb-init{display:flex;align-items:center;justify-content:center;background:linear-gradient(160deg,#6C4CF1,#2A2350);color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:44px}
.kp-jb-thumb.kp-jb-init{font-size:18px}
.kp-jb-vinyl{position:absolute;left:-122px;top:44px;width:244px;height:244px;border-radius:50%;z-index:5;animation:kp-jb-spin 6s linear infinite;
  background:conic-gradient(from 20deg,rgba(255,255,255,.17),transparent 14%,transparent 36%,rgba(255,255,255,.13) 50%,transparent 64%,transparent 86%,rgba(255,255,255,.17)),repeating-radial-gradient(circle at center,#17141F 0 2px,#262233 2px 3.5px);
  box-shadow:0 10px 26px rgba(0,0,0,.5),inset 0 0 0 2px #0C0A12}
.kp-jb-label{position:absolute;left:73px;top:73px;width:98px;height:98px;border-radius:50%;object-fit:cover;object-position:50% 25%;box-shadow:0 0 0 3px #0C0A12}
.kp-jb-vinyl>i{position:absolute;left:117px;top:117px;width:10px;height:10px;border-radius:50%;background:#F4F1FF;box-shadow:0 0 0 3px #0C0A12}
@keyframes kp-jb-spin{to{transform:rotate(360deg)}}
.kp-jb-floor{position:absolute;left:0;right:0;bottom:0;height:76px;background:linear-gradient(0deg,rgba(20,15,46,.94),transparent)}
.kp-jb-bars{position:absolute;left:22px;bottom:9px;width:calc(50% - 22px - 199px * var(--jb-k));height:44px;display:flex;align-items:flex-end;gap:4px}
.kp-jb-bars.kp-jb-right{left:auto;right:22px;transform:scaleX(-1)}
.kp-jb-bars i{flex:1;border-radius:99px;transform-origin:bottom;animation:kp-jb-rise 1s ease-in-out infinite alternate}
@keyframes kp-jb-rise{from{transform:scaleY(.35)}to{transform:scaleY(1)}}
.kp-jb-still :is(.kp-jb-bars i,.kp-jb-vinyl),.kp-jb-vinyl.kp-jb-stop{animation-play-state:paused}
.kp-jb-key{position:absolute;top:16px;height:28px;padding:0 10px;border-radius:8px;background:rgba(255,255,255,.92);color:#1D1730;display:flex;align-items:center;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:15px}
.kp-jb-lb{left:20px}.kp-jb-rb{right:20px}
/* Pupitre : ce qui joue, les commandes, la suite et le volume. */
.kp-jb-desk{flex:1;min-height:0;box-sizing:border-box;padding:12px 22px;border-radius:20px;background:var(--kh-side);border:2px solid var(--kh-line);display:grid;grid-template-columns:300px minmax(0,1fr) 300px;gap:30px;align-items:center}
.kp-jb-who{min-width:0;display:flex;flex-direction:column;gap:5px}
.kp-jb-chip{align-self:flex-start;display:flex;align-items:center;gap:8px;padding:4px 12px;border-radius:99px;background:#FFC531;color:#2A1F3D;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;line-height:16px;white-space:nowrap}
.kp-jb-chip.kp-jb-chip-pick{background:#6C4CF1;color:#fff}
.kp-jb-mini{display:flex;align-items:flex-end;gap:2px;width:16px;height:14px}
.kp-jb-mini i{flex:1;height:100%;border-radius:2px;background:#2A1F3D;transform-origin:bottom;animation:kp-jb-rise .8s ease-in-out infinite alternate}
.kp-jb-mini i:nth-child(2){animation-delay:-.5s}.kp-jb-mini i:nth-child(3){animation-delay:-.2s}.kp-jb-mini i:nth-child(4){animation-delay:-.7s}
:is(.kp-jb-name,.kp-jb-title,.kp-jb-time-played,.kp-jb-n1,.kp-jb-n2){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-jb-name{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:28px;line-height:34px}
/* Long titre : deux lignes plus petites au lieu d'être coupé. */
.kp-jb-name.kp-jb-long{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:23px;line-height:26px}
/* Morceau au nom trop long : il défile (Marquee). La marge garde la première lettre alignée et hors du fondu de gauche. */
.kp-jb .kp-mq.kp-mq-on{max-width:none;margin-left:-6px;padding-left:6px}
/* Tuile « À suivre » : elle ne défile que sélectionnée, sinon points de suspension. */
.kp-jb-next:not(.gpfocus,:hover) .kp-mq.kp-mq-on{text-overflow:ellipsis;-webkit-mask-image:none;mask-image:none}
.kp-jb-next:not(.gpfocus,:hover) .kp-mq-on .kp-mq-in{display:inline;animation:none}
.kp-jb-next:not(.gpfocus,:hover) .kp-mq-on .kp-mq-dup{display:none}
.kp-jb-title{font-weight:800;font-size:15px;line-height:19px;color:var(--kh-muted)}
.kp-jb-time-played{font-weight:700;font-size:13px;line-height:17px;color:var(--kh-muted)}
.kp-jb-mid{min-width:0;display:flex;flex-direction:column;align-items:center;gap:13px}
.kp-jb-btns{display:flex;align-items:center;gap:15px}
.kp-jb-btn{width:52px;height:52px;flex:none;border-radius:50%;box-sizing:border-box;display:flex;align-items:center;justify-content:center;background:var(--kh-row);color:var(--kh-ink);cursor:pointer;transition:transform .12s,box-shadow .12s}
.kp-jb-btn.kp-jb-s{width:46px;height:46px}
.kp-jb-btn.kp-jb-on{background:#FFC531;color:#2A1F3D}
.kp-jb-btn.kp-jb-play{width:70px;height:70px;background:linear-gradient(135deg,#FF5FA2,#FF8A3D);color:#2A0F1E;box-shadow:0 8px 20px rgba(255,95,162,.35)}
.kp-jb-btn.gpfocus{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--k-focus-ring);transform:scale(1.05)}
.kp-jb-prog{width:100%;display:flex;align-items:center;gap:14px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;font-variant-numeric:tabular-nums}
.kp-jb-prog>span{flex:none;min-width:32px;text-align:center}
/* Barre fine, zone de clic confortable. */
.kp-jb-bar{flex:1;min-width:0;padding:7px 8px;border-radius:99px;cursor:pointer}
.kp-jb-bar.gpfocus{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--k-focus-ring)}
.kp-jb-track{position:relative;display:block;height:8px;border-radius:99px;background:var(--kh-track)}
.kp-jb-track i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#FF5FA2,#FFC531)}
.kp-jb-track b{position:absolute;top:-4px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.45)}
.kp-jb-loud .kp-jb-track{height:6px}.kp-jb-loud .kp-jb-track i{background:#7B5CFF}.kp-jb-loud .kp-jb-track b{top:-3px;width:12px;height:12px;margin-left:-6px}
.kp-jb-side{min-width:0;display:flex;flex-direction:column;gap:8px}
.kp-jb-next{display:flex;align-items:center;gap:12px;padding:8px 12px 8px 8px;border-radius:14px;background:var(--kh-row);border:2px solid transparent;cursor:pointer}
.kp-jb-next.gpfocus{background:var(--kh-focus);border-color:#fff;box-shadow:0 0 0 3px var(--k-focus-ring)}
.kp-jb-thumb{width:36px;height:54px;border-radius:7px;object-fit:cover;display:block;flex:none}
.kp-jb-thumb.kp-jb-init{display:flex}
.kp-jb-n1{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15px;line-height:19px}
.kp-jb-n2{font-weight:700;font-size:13px;line-height:16px;color:var(--kh-muted)}
.kp-jb-vol{display:flex;align-items:center;gap:6px;padding:0 4px}
.kp-jb-vol>b{flex:none;width:44px;text-align:right;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px}
.kp-jb-empty{margin:auto;max-width:520px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:20px 30px;border-radius:20px;border:2px solid transparent;color:var(--kh-muted);font-weight:700;font-size:15px;line-height:21px}
.kp-jb-empty.gpfocus{border-color:#fff;box-shadow:0 0 0 3px var(--k-focus-ring)}
.kp-jb-empty b{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:22px;color:var(--kh-ink)}
/* Portable : fenêtre presque pleine largeur, textes plus grands que « Mes stats ». */
html[data-kumo-compact] .kp-hunt.kp-jb{--jb-k:.7447;--jb-h:280px;width:996px;height:520px;padding:14px 24px 18px;gap:12px;zoom:calc(var(--kumo-z) * 1.2)}
html[data-kumo-compact] .kp-jb-desk{padding:6px 18px;grid-template-columns:232px minmax(0,1fr) 258px;gap:22px}
html[data-kumo-compact] .kp-jb-name{font-size:24px;line-height:29px}
html[data-kumo-compact] .kp-jb-name.kp-jb-long{font-size:20px;line-height:23px}
html[data-kumo-compact] .kp-jb-time-played{display:none}
html[data-kumo-compact] .kp-jb-mid{gap:6px}
html[data-kumo-compact] .kp-jb-btns{gap:11px}
html[data-kumo-compact] .kp-jb-btn.kp-jb-play{width:62px;height:62px}
html[data-kumo-compact] .kp-jb-side{gap:4px}
/* Tuile de l'Accueil et bouton du style Portable. */
.kp-coll.kp-juke-tile{background:linear-gradient(135deg,#FF5FA2,#FF8A3D)!important}
.kp-juke-tile .kp-coll-name,.kp-juke-tile .kp-coll-count{color:#2A0F1E}
.kp-coll-pic.kp-juke-pic{display:flex;align-items:center;justify-content:center;background:#fff;color:#C2286B}
.kp-pmini.kp-pmini-juke{background:linear-gradient(135deg,#FF5FA2,#FF8A3D);border-color:transparent;color:#2A0F1E}
.kp-pmini.kp-pmini-juke.gpfocus{background:var(--k-focus-bg);border-color:var(--k-focus-bg);color:#fff}
${CAB_CSS}
${VIDEO_CSS}`;
