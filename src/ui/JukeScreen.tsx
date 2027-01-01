// Bas du jukebox en TV (maquette AQ4) : toute la barre est un écran arcade, écrit en points. À gauche ce qui est affiché et la suite,
// au milieu les commandes et l'avancement, à droite le jeu qui joue (pochette en pixels, année, genre) et le volume. Le Portable garde sa barre.
import { Focusable } from "@decky/ui";
import { FC, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { bitmap, Dot, dotPath, dots, fitDots, Turn, turns } from "../dots";
import { pct, t } from "../i18n";
import * as J from "../jukebox";
import * as L from "../library";
import { mainWindow } from "../steam";
import { hoverIn, hoverOut, zoomOf } from "./controls";
import { Marquee, Press, useGameFacts } from "./Pages";
import { VideoLamp } from "./Videos";

/* eslint-disable @typescript-eslint/no-explicit-any */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const at = (e: any): number => {
  const r = e.currentTarget.getBoundingClientRect(), z = zoomOf(e.currentTarget);
  return r.width > 0 ? Math.max(0, Math.min(1, (e.clientX / z - r.left) / r.width)) : 0;
};
// Vers les commandes, en venant de la borne ou de la barre d'avancement : la manette arrive sur Lecture, pas sur « Aléatoire ».
export const toPlay = (): boolean => {
  const el = mainWindow()?.BrowserWindow?.document?.querySelector(".kp-jb .kp-jb-play") as HTMLElement | null | undefined;
  el?.focus({ preventScroll: true });
  return !!el;
};
// Barre réglable : gauche / droite à la manette, clic à la souris.
export const Slider: FC<{ className: string; value: number; label: string; ok?: string; onOk?: () => void; onStep: (d: -1 | 1) => void; onSet: (v: number) => void; onUp?: () => boolean; children?: ReactNode }> =
  ({ className, value, label, ok, onOk, onStep, onSet, onUp, children }) => (
    <Focusable className={`kp-jb-bar ${className}`} role="slider" aria-label={label} aria-valuenow={Math.round(value * 100)} noFocusRing onMouseEnter={hoverIn} onMouseLeave={hoverOut}
      onActivate={() => onOk?.()} onClick={(e: any) => onSet(at(e))}
      {...({ onOKActionDescription: ok, onMoveLeft: () => { onStep(-1); return true; }, onMoveRight: () => { onStep(1); return true; }, ...(onUp ? { onMoveUp: onUp } : {}) } as any)}>
      {children ?? <span className="kp-jb-track"><i style={{ width: `${value * 100}%` }} /><b style={{ left: `${value * 100}%` }} /></span>}
    </Focusable>
  );
// Avancement du morceau, relu environ 4 fois par seconde : seuls les composants qui l'appellent se redessinent.
export const useProgress = (now: J.JukeItem | null) => {
  const [, tick] = useState(0);
  useEffect(() => J.onProgress(() => tick((x) => x + 1)), [now?.appid]);
  return J.progress();
};

// Icônes en points.
const TIP: Dot[] = [[12, 2], [11, 1], [11, 3], [10, 0], [10, 4]];
const run = (n: number, f: (i: number) => Dot): Dot[] => Array.from({ length: n }, (_, i) => f(i));
const PREV = bitmap("##.....##/##....###/##...####/##..#####/##.######/##..#####/##...####/##....###/##.....##");
const ART = {
  prev: PREV, next: PREV.map(([x, y]): Dot => [8 - x, y]),
  shuffle: [...[2, 8].flatMap((y) => [0, 1, 2, 9, 10, 11].map((x): Dot => [x, y])), ...run(6, (i) => [3 + i, 3 + i]), ...run(6, (i) => [3 + i, 7 - i]), ...TIP, ...TIP.map(([x, y]): Dot => [x, y + 6])],
  repeat: [...run(10, (i) => [i + 2, 2]), ...run(3, (i) => [1, i + 3]), ...TIP, ...run(10, (i) => [i + 1, 9]), ...run(3, (i) => [11, i + 6]), ...TIP.map(([x, y]): Dot => [12 - x, y + 7])],
  sound: bitmap("....#..../...##..#./####.#..#/####..#.#/####..#.#/####..#.#/####.#..#/...##..#./....#...."),
  mute: bitmap("....#..../...##..../####.#..#/####..##./####..##./####.#..#/...##..../....#...."),
};
const Pic: FC<{ n: keyof typeof ART; p: number }> = ({ n, p }) => {
  const on = ART[n], w = Math.max(...on.map(([x]) => x)) + 1, h = Math.max(...on.map(([, y]) => y)) + 1;
  return <svg className="kp-jq-pic" aria-hidden="true" width={w * p} height={h * p} fill="none" stroke="currentColor" strokeWidth={p * 0.88} strokeLinecap="round"><path d={dotPath(on, p)} /></svg>;
};
const still = (win: any) => !!win?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
// Rebond du bouton utilisé, au clic comme avec sa touche de manette (X, Y, menu, LB, RB). Sans effet en Portable.
const bounce = (b: "shuffle" | "prev" | "play" | "next" | "repeat") => {
  const doc: Document | undefined = mainWindow()?.BrowserWindow?.document;
  const el = doc?.querySelector(`.kp-jq-b-${b}`);
  if (el && !still(doc!.defaultView)) el.animate?.({ scale: ["1", ".84", "1.09", ".97", "1"], offset: [0, 0.22, 0.55, 0.8, 1] }, { duration: 360, easing: "ease-out" });
};
export const press = {
  shuffle: () => { bounce("shuffle"); J.setShuffle(!J.jukeState().shuffle); },
  repeat: () => { bounce("repeat"); J.setRepeat(!J.jukeState().repeat); },
  play: () => { bounce("play"); J.toggle(); },
  prev: () => bounce("prev"), next: () => bounce("next"),
};

// Bouton lecture : un panneau de points lumineux. Chacun scintille à son rythme pendant que la teinte ondule doucement ; le dessin
// du milieu est blanc, détouré d'une rangée éteinte. En pause, le panneau se fige.
const CELLS = 19, SIDE = 63;
const SIGN = {
  play: bitmap("##......./####...../######.../#######../########./#########/########./#######../######.../####...../##.......").map(([x, y]): Dot => [x + 6, y + 4]),
  pause: bitmap(Array(11).fill("###...###").join("/")).map(([x, y]): Dot => [x + 5, y + 4]),
};
const HUES = { play: [[34, 178, 98], [63, 208, 122], [40, 214, 168], [140, 232, 104]], pause: [[255, 72, 92], [255, 108, 84], [255, 92, 138], [240, 62, 78]] };
const PlayPanel: FC<{ playing: boolean }> = ({ playing }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext("2d"), win: any = cv?.ownerDocument.defaultView;
    if (!cv || !c || !win) return;
    const n = playing ? "play" : "pause", hues = HUES[n], k = Math.max(1, win.devicePixelRatio || 1), p = SIDE / CELLS;
    cv.width = cv.height = Math.round(SIDE * k);
    c.setTransform(cv.width / SIDE, 0, 0, cv.width / SIDE, 0, 0);
    const sign = new Set(SIGN[n].map(([x, y]) => y * CELLS + x));
    const near = (x: number, y: number) => [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => sign.has((y + b) * CELLS + x + a)));
    const round = 15, half = SIDE / 2 - 1.2; // coins arrondis, comme le bouton
    const field: { x: number; y: number; at: number; pace: number; wave: number }[] = [];
    for (let y = 0; y < CELLS; y++) for (let x = 0; x < CELLS; x++) {
      const px = (x + 0.5) * p, py = (y + 0.5) * p, dx = Math.abs(px - SIDE / 2) - (half - round), dy = Math.abs(py - SIDE / 2) - (half - round);
      if (near(x, y) || (!playing && x === 9 && y > 2 && y < 16) /* entre les deux barres */ || (dx > 0 && dy > 0 && Math.hypot(dx, dy) > round)) continue;
      field.push({ x: px, y: py, at: Math.random() * 6.28, pace: 0.7 + Math.random() * 2.1, wave: (x + y * 0.7) / 26 });
    }
    const draw = (t: number) => {
      c.clearRect(0, 0, SIDE, SIDE);
      for (const d of field) {
        const s = 0.5 + 0.5 * Math.sin(d.at + t * d.pace), light = 0.62 + 0.38 * s;
        const h = (((d.wave + t * 0.07) % 1) + 1) % 1 * hues.length, i = Math.floor(h), f = h - i, a = hues[i % hues.length], b = hues[(i + 1) % hues.length];
        const glow = Math.max(0, s - 0.88) * 2.6; // les plus vifs tirent vers le blanc
        c.fillStyle = `rgb(${a.map((v, j) => { const m = (v + (b[j] - v) * f) * light; return Math.round(m + (255 - m) * glow); }).join()})`;
        c.beginPath(); c.arc(d.x, d.y, p * (0.43 + 0.05 * s), 0, 6.283); c.fill();
      }
      c.fillStyle = "#fff"; c.beginPath();
      for (const [x, y] of SIGN[n]) { const px = (x + 0.5) * p, py = (y + 0.5) * p; c.moveTo(px + p * 0.47, py); c.arc(px, py, p * 0.47, 0, 6.283); }
      c.fill();
    };
    const t0 = win.performance.now();
    draw(0);
    if (!playing || still(win)) return;
    let id = 0, last = 0;
    const loop = (now: number) => { id = win.requestAnimationFrame(loop); if (now - last < 66) return; last = now; draw((now - t0) / 1000); }; // 15 images par seconde suffisent
    id = win.requestAnimationFrame(loop);
    return () => win.cancelAnimationFrame(id);
  }, [playing]);
  return <canvas ref={ref} className="kp-jq-panel" aria-hidden="true" />;
};

// Témoins « répéter » et « aléatoire », mêmes traits que les boutons du Portable.
const LAMP = {
  repeat: "M4 11V9.500A3.500 3.500 0 0 1 7.500 6H20M17 3l3 3-3 3M20 13v1.500A3.500 3.500 0 0 1 16.500 18H4M7 21l-3-3 3-3",
  shuffle: "M3 6h3.500c2 0 3.300 1 4.300 2.600l2.400 6.800c1 1.600 2.300 2.600 4.300 2.600H21M3 18h3.500c1.600 0 2.800-.7 3.700-1.800M21 6h-3.500c-1.600 0-2.800.7-3.700 1.800M18 3l3 3-3 3M18 15l3 3-3 3",
};
const Lamp: FC<{ n: keyof typeof LAMP; on: boolean }> = ({ n, on }) => (
  <span className={`kp-jq-lamp${on ? " kp-jq-lit" : ""}`} aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round"><path d={LAMP[n]} /></svg></span>
);

// Une ligne de texte en points. « turn » : son tour de défilement si elle dépasse. Caractères impossibles à dessiner : écriture normale.
const ROWS = 11, GAP = 30;
const Line: FC<{ text: string; p: number; room: number; cls: string; turn?: number; paint?: string }> = ({ text, p, room, cls, turn, paint }) => {
  const d = useMemo(() => dots(text), [text]);
  if (!text) return null;
  if (!d) return <Marquee className={`kp-jq-plain ${cls}`} text={text} />;
  const w = d.w * p, long = turn !== undefined && w > room, gap = Math.round(GAP / p) * p, path = dotPath(d.on, p, 2);
  return (
    <span className={`kp-jq-line ${cls}`} role="img" aria-label={text} style={{ width: room, height: ROWS * p + 2 }}>
      <svg className={long ? `kp-jq${turn}` : ""} aria-hidden="true" width={long ? 2 * w + gap : room} height={ROWS * p + 2} fill="none" stroke={paint ?? "currentColor"} strokeWidth={p * 0.88} strokeLinecap="round">
        <path d={path} />{long && <path d={path} transform={`translate(${w + gap} 0)`} />}
      </svg>
    </span>
  );
};
const widthOf = (text: string, p: number) => (dots(text)?.w ?? 0) * p;

// Temps en chiffres à sept segments, comme l'heure du bandeau.
const BAR = { a: [2.6, 0, 7, 2.6], b: [9.6, 1.6, 2.6, 8.4], c: [9.6, 12, 2.6, 8.4], d: [2.6, 19.4, 7, 2.6], e: [0, 12, 2.6, 8.4], f: [0, 1.6, 2.6, 8.4], g: [2.6, 9.7, 7, 2.6] };
const NUM = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcfgd"];
const Time: FC<{ text: string }> = ({ text }) => {
  let x = 0;
  const parts = [...text].map((c, i) => {
    const o = x;
    if (c === "-") { x += 10; return <rect key={i} x={o} y="9.700" width="7" height="2.600" rx="1.200" />; }
    if (c === ":") { x += 6.5; return <path key={i} d={`M${o} 5.500h3v3h-3zM${o} 13.500h3v3h-3z`} />; }
    x += 15.2;
    return Object.entries(BAR).map(([k, [a, b, w, h]]) => <rect key={`${i}${k}`} className={NUM[+c]?.includes(k) ? "" : "kp-jq-dim"} x={o + a} y={b} width={w} height={h} rx="1.200" />);
  });
  const w = x - 3; // place après le dernier chiffre
  return <svg className="kp-jq-time" role="img" aria-label={text} width={w * 17 / 22} height="17" viewBox={`0 0 ${w} 22`}><g transform="translate(2.700 0) skewX(-7)">{parts}</g></svg>;
};
const Left: FC<{ it: J.JukeItem; playing: boolean }> = ({ it, playing }) => {
  const { at: pos, total } = useProgress(it);
  const s = playing ? total - pos : it.seconds;
  return s > 0 || playing ? <Time text={`${playing ? "-" : ""}${clock(Math.max(0, s))}`} /> : null;
};

// Barre à segments ; « tints » : dégradé sur la partie allumée.
const mix = (c: number[][], k: number) => { const i = Math.min(Math.floor(k * (c.length - 1)), c.length - 2), f = k * (c.length - 1) - i; return `rgb(${c[i].map((v, j) => Math.round(v + (c[i + 1][j] - v) * f)).join()})`; };
const WARM = [[255, 95, 162], [255, 138, 61], [255, 197, 49]], VIOLET = [[155, 130, 255], [155, 130, 255]];
const Gauge: FC<{ n: number; part: number; tints: number[][] }> = ({ n, part, tints }) => {
  const k = Math.round(n * part);
  return useMemo(() => (
    <svg className="kp-jq-gauge" aria-hidden="true" height="12" viewBox={`0 0 ${n * 7 - 3} 12`} preserveAspectRatio="none">
      {[0, 1].map((lit) => <g key={lit}>{Array.from({ length: n }, (_, i) => (i < k) === !!lit && <rect key={i} x={i * 7} width="4" height="12" rx="1.500" fill={lit ? mix(tints, i / Math.max(1, k - 1)) : "#2A2255"} />)}</g>)}
    </svg>
  ), [n, k, tints]);
};
const Progress: FC<{ now: J.JukeItem | null; playing: boolean }> = ({ now, playing }) => {
  const { at: pos, total } = useProgress(now), part = total > 0 ? Math.min(1, pos / total) : 0;
  return (
    <div className="kp-jq-prog">
      <Time text={clock(pos)} />
      <Slider className="kp-jb-time" value={part} label={t("Avancement du morceau")} ok={playing ? t("Pause") : t("Reprendre")} onOk={press.play} onUp={toPlay}
        onStep={(d) => J.seek(pos + d * 10)} onSet={(v) => J.seek(v * total)}><Gauge n={50} part={part} tints={WARM} /></Slider>
      <Time text={total > 0 ? clock(total) : "-:--"} />
    </div>
  );
};

// Pochette en gros pixels : l'image du jeu réduite à 24 x 36, puis agrandie sans lissage. Sans image : l'initiale, en points.
const PW = 24, PH = 36;
const PixelCover: FC<{ it: J.JukeItem }> = ({ it }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const src = L.verticalImage(it.g);
  const [bad, setBad] = useState<string | null>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c || !src) return;
    let on = true;
    const im = new Image();
    im.onload = () => {
      if (!on) return;
      const k = Math.max(PW / im.naturalWidth, PH / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
      c.imageSmoothingQuality = "high"; c.clearRect(0, 0, PW, PH);
      c.drawImage(im, (PW - w) / 2, (PH - h) / 2, w, h);
    };
    im.onerror = () => on && setBad(src);
    im.src = src;
    return () => { on = false; };
  }, [src]);
  return <span className="kp-jq-cover">{src && bad !== src ? <canvas ref={ref} width={PW} height={PH} /> : <Line text={it.name.slice(0, 1).toUpperCase()} p={5} room={26} cls="kp-jq-c-hi" />}</span>;
};

const NAME = 279, TILE = 214; // places des textes, en pixels
export const JukeScreen: FC<{ s: J.JukeState; center: J.JukeItem; browsing: boolean; next: J.JukeItem | null; prev: () => void; skip: () => void; back: () => void; visit: () => void }> =
  ({ s, center, browsing, next, prev, skip, back, visit }) => {
    const now = s.now ?? center;
    const { ready, year, more } = useGameFacts(now.g);
    const dated = !browsing && !!year;
    const title = !browsing && s.failed ? t("Lecture impossible") : center.title;
    // Troisième ligne de la tuile : genre et joueurs ; l'année y passe quand la tuile donne le nom du jeu.
    const facts = dated ? more : [year, more].filter(Boolean).join(" · ");
    const nameP = widthOf(now.name, 1.75) > TILE ? 1.6 : 1.75;
    const css = useMemo(() => {
      const line = (text: string, p: number, room: number): Turn => ({ w: widthOf(text, p), room, gap: Math.round(GAP / p) * p, p });
      return turns("kp-jq", [line(center.name, 3, NAME), line(title, 2, NAME), line(facts, 1.5, TILE)]);
    }, [center.name, title, facts]);
    const still = !browsing && !s.playing;
    const beat = `${center.appid}|${title}|${facts}`; // toutes les lignes repartent ensemble
    const play = s.playing ? t("Pause") : t("Reprendre");
    return (
      <Focusable className={`kp-jq${still ? " kp-jq-still" : ""}`} flow-children="row" noFocusRing>
        <style>{css}</style>
        <div className="kp-jq-in">
          <Focusable className="kp-jq-who" flow-children="row" noFocusRing>
            <span className="kp-jq-top"><Left it={center} playing={!browsing} /><i /><VideoLamp it={center} /><Lamp n="repeat" on={s.repeat} /><Lamp n="shuffle" on={s.shuffle} /></span>
            <span className="kp-jq-name"><Line key={beat} text={center.name} p={3} room={NAME} cls="kp-jq-c-name" turn={0} paint="url(#kp-jq-g)" /></span>
            <span className="kp-jq-title"><Line key={beat} text={title} p={2} room={NAME} cls="kp-jq-c-sky" turn={1} /></span>
            {/* Jeu seulement amené au centre : le dire, sinon on croit que c'est lui qui joue. */}
            {browsing ? <Line text={t("À écouter")} p={1.5} room={NAME} cls="kp-jq-c-pick" /> : next && <Line text={fitDots(t("À suivre : {n}", { n: next.name }), NAME / 1.25)} p={1.25} room={NAME} cls="kp-jq-c-low" />}
          </Focusable>
          <Focusable className="kp-jq-mid" flow-children="column" noFocusRing>
            <Focusable className="kp-jq-btns" flow-children="row" noFocusRing>
              <Press className={`kp-jq-btn kp-jq-s kp-jq-b-shuffle${s.shuffle ? " kp-jq-on" : ""}`} label={t("Aléatoire")} okLabel={t("Aléatoire")} onPress={press.shuffle}><Pic n="shuffle" p={2} /></Press>
              <Press className="kp-jq-btn kp-jq-b-prev" label={t("Précédente")} okLabel={t("Précédente")} onPress={prev}><Pic n="prev" p={2.5} /></Press>
              <Press className={`kp-jq-btn kp-jb-play kp-jq-play kp-jq-b-play${s.playing ? " kp-jq-go" : ""}`} preferred label={play} okLabel={play} onPress={press.play}><PlayPanel playing={s.playing} /></Press>
              <Press className="kp-jq-btn kp-jq-b-next" label={t("Suivante")} okLabel={t("Suivante")} onPress={skip}><Pic n="next" p={2.5} /></Press>
              <Press className={`kp-jq-btn kp-jq-s kp-jq-b-repeat${s.repeat ? " kp-jq-on" : ""}`} label={t("Répéter ce morceau")} okLabel={t("Répéter")} onPress={press.repeat}><Pic n="repeat" p={2} /></Press>
            </Focusable>
            <Progress now={s.now} playing={s.playing} />
          </Focusable>
          <Focusable className="kp-jq-side" flow-children="column" noFocusRing>
            <Press className={`kp-jq-tile${dated ? " kp-jq-dated" : ""}`} label={now.name} okLabel={browsing ? t("Revenir") : t("Fiche du jeu")} onPress={browsing ? back : visit}>
              <PixelCover key={now.appid} it={now} />
              {(ready || browsing || dated) && <span className="kp-jq-facts">
                <Line text={dated ? t("Sorti en") : s.playing ? t("En lecture") : t("En pause")} p={1.5} room={TILE} cls="kp-jq-c-pink" />
                {dated ? <Line text={year} p={2.5} room={TILE} cls="kp-jq-c-sun" /> : <Line text={fitDots(now.name, TILE / nameP)} p={nameP} room={TILE} cls="kp-jq-c-sun" />}
                <Line key={beat} text={facts} p={1.5} room={TILE} cls="kp-jq-c-sky" turn={2} />
              </span>}
            </Press>
            <div className="kp-jq-vol">
              <Pic n={s.volume < 0.005 ? "mute" : "sound"} p={2.1} />
              <Slider className="kp-jb-loud" value={s.volume} label={t("Volume")} onStep={(d) => J.setVolume(s.volume + d * 0.05)} onSet={J.setVolume}><Gauge n={26} part={s.volume} tints={VIOLET} /></Slider>
              <Line text={pct(s.volume)} p={2} room={widthOf(pct(s.volume), 2) + 1} cls="kp-jq-c-hi" />
            </div>
          </Focusable>
        </div>
        <svg width="0" height="0" aria-hidden="true"><linearGradient id="kp-jq-g" gradientUnits="userSpaceOnUse" x1="0" y1="7" x2="0" y2="27"><stop offset="0" stopColor="#FFF0B8" /><stop offset=".45" stopColor="#FFC531" /><stop offset="1" stopColor="#FF8A3D" /></linearGradient></svg>
      </Focusable>
    );
  };

const ring = "0 0 0 3px #fff,0 0 0 6px var(--k-focus-ring)";
export const SCREEN_CSS = `
/* Écran arcade (TV) : l'écran reste noir en thème Clair, seul son cadre change. */
.kp-jq{position:relative;flex:1;min-height:0;box-sizing:border-box;padding:5px;border-radius:20px;background:#DCD3F5;box-shadow:inset 0 0 0 1px rgba(108,76,241,.35);display:flex}
html[data-kumo-theme=dark] .kp-jq{background:#2E2650}
.kp-jq>svg{position:absolute}
.kp-jq-in{position:relative;flex:1;min-width:0;box-sizing:border-box;padding:0 19px;border-radius:15px;background:linear-gradient(115deg,transparent 60%,rgba(255,255,255,.035) 60.1%,rgba(255,255,255,.035) 70%,transparent 70.1%),linear-gradient(180deg,#110D24,#0A0717);box-shadow:inset 0 2px 8px rgba(0,0,0,.7);color:#EEEAFB;display:grid;grid-template-columns:${NAME}px minmax(0,1fr) 286px;align-items:center}
.kp-jq svg{overflow:visible}
.kp-jq-c-name{color:#FFC531}.kp-jq-c-name>svg{filter:drop-shadow(0 0 3px rgba(255,197,49,.5))}.kp-jq-c-sky{color:#5CD0F5}.kp-jq-c-sun{color:#FFC531}.kp-jq-c-pink{color:#FF7DB4}.kp-jq-c-low{color:#9C90C8}.kp-jq-c-hi{color:#EEEAFB}.kp-jq-c-pick{color:#B7A3FF;margin-top:-2px}
.kp-jq-line{position:relative;display:block;overflow:hidden}
.kp-jq-line>svg{position:absolute;left:0;top:0}
.kp-jq-still .kp-jq-line>svg{animation-play-state:paused}
.kp-jq-plain{font-weight:800;white-space:nowrap;overflow:hidden;font-size:15px;line-height:20px}
.kp-jq-who{height:130px;min-width:0}
.kp-jq-top{height:19px;display:flex;align-items:center}.kp-jq-top>i{flex:1}
.kp-jq-name{display:block;height:35px;margin-top:11px;padding-top:8px;border-top:1px solid #2A2255}
.kp-jq-name>.kp-jq-line{background:radial-gradient(circle,#1B1536 1.250px,transparent 1.350px) 0 0/3px 3px}
.kp-jq-name>.kp-jq-plain{font-size:24px;line-height:33px}
.kp-jq-title{display:block;height:24px;margin:6px 0 7px}
.kp-jq-time{display:block;flex:none;fill:#EEEAFB}.kp-jq-dim{fill:#1B1536}
.kp-jq-lamp{display:block;margin-left:14px;color:rgba(238,234,251,.26)}
.kp-jq-lamp svg{display:block}
.kp-jq-lamp:is(.kp-jq-lit,.kp-jq-dl){color:#FFC531;filter:drop-shadow(0 0 3px rgba(255,197,49,.53))}
.kp-jq-lamp.kp-jq-tv{color:#5CD0F5;filter:drop-shadow(0 0 3px rgba(92,208,245,.53))}
.kp-jq-get{border-radius:6px;cursor:pointer}
.kp-jq-mid{min-width:0;box-sizing:border-box;height:129px;margin:0 21px 0 23px;padding:7px 23px 0;border:solid #2A2255;border-width:0 1px}
.kp-jq-btns{display:flex;align-items:center;justify-content:center;gap:23.5px;height:74px}
.kp-jq-btn{width:54px;height:54px;flex:none;box-sizing:border-box;border-radius:16px;border:2px solid #40367A;background:rgba(238,234,251,.03);color:#CFC6F0;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:transform .12s,box-shadow .12s}
.kp-jq-btn .kp-jq-pic{filter:drop-shadow(0 0 3px rgba(207,198,240,.53))}
.kp-jq-btn.kp-jq-s{width:46px;height:46px;border-radius:14px}
.kp-jq-btn.kp-jq-on{border-color:#FFC531;background:rgba(255,197,49,.13);color:#FFC531;box-shadow:0 0 9px rgba(255,197,49,.25)}
.kp-jq-btn.kp-jq-on .kp-jq-pic{filter:drop-shadow(0 0 3px rgba(255,197,49,.53))}
.kp-jq-btn.kp-jq-play{width:74px;height:74px;border-radius:22px;border-color:#FF4D5E;background:#1F0A14;box-shadow:0 0 16px rgba(255,77,94,.4)}
.kp-jq-btn.kp-jq-play.kp-jq-go{border-color:#3FD07A;background:#071C17;box-shadow:0 0 16px rgba(63,208,122,.4)}
.kp-jq-panel{display:block;width:${SIDE}px;height:${SIDE}px}
.kp-jq-prog{display:flex;align-items:center;justify-content:space-between;gap:17px;height:17px;margin-top:26px}
.kp-jq .kp-jb-bar{padding:5px 3px;margin:0 -3px}
.kp-jq-gauge{display:block;width:100%}
.kp-jb-time .kp-jq-gauge>g+g{filter:drop-shadow(0 0 3px rgba(255,138,61,.4))}.kp-jb-loud .kp-jq-gauge>g+g{filter:drop-shadow(0 0 3px rgba(155,130,255,.4))}
.kp-jq-side{height:130px;min-width:0}
.kp-jq-tile{position:relative;height:82px;box-sizing:border-box;border-radius:14px;border:2px solid #40367A;background:rgba(238,234,251,.03);cursor:pointer}
.kp-jq-cover{position:absolute;left:4px;top:3px;width:48px;height:72px;display:flex;align-items:center;justify-content:center;background:#2E2650}
.kp-jq-cover>canvas{width:48px;height:72px;image-rendering:pixelated;filter:saturate(1.35) contrast(1.12)}
.kp-jq-cover:has(canvas)::after{content:"";opacity:.45;position:absolute;inset:0;background:linear-gradient(90deg,transparent 1.700px,#0A0717 1.700px) 0 0/2px 2px,linear-gradient(0deg,#0A0717 .3px,transparent .3px) 0 0/2px 2px}
.kp-jq-cover>.kp-jq-line{width:26px}
.kp-jq-facts>*{position:absolute!important;left:62px;width:${TILE}px;top:7px}
.kp-jq-facts>:nth-child(2){top:27px}.kp-jq-facts>:nth-child(3){top:50px}
.kp-jq-dated .kp-jq-facts>*{top:6px}.kp-jq-dated .kp-jq-facts>:nth-child(2){top:24px}.kp-jq-dated .kp-jq-facts>:nth-child(3){top:53px}
.kp-jq-vol{display:flex;align-items:center;height:20px;margin-top:24px;padding-left:4px;color:#9B82FF}
.kp-jq-vol .kp-jq-pic{flex:none;filter:drop-shadow(0 0 3px rgba(155,130,255,.53))}
.kp-jq-vol .kp-jb-bar{flex:none;width:188px;box-sizing:border-box;margin:0 auto 0 10px}
.kp-jq-vol>.kp-jq-line{flex:none}
:is(.kp-jq-btn,.kp-jq-btn.kp-jq-on,.kp-jq-btn.kp-jq-play,.kp-jq-btn.kp-jq-play.kp-jq-go,.kp-jq-get,.kp-jq-tile).gpfocus{box-shadow:${ring}}
.kp-jq-btn.gpfocus{transform:scale(1.05)}
`;
