// Borne d'arcade du jukebox en TV (maquette AH1 à AH3), vue de face et d'un peu en dessous. Un petit modèle 3D (profil des
// flancs, faces avant) est projeté une seule fois : les faces unies en SVG, les images (écran, logo, icône) en matrix3d.
import { FC, MutableRefObject, useEffect, useRef, useState } from "react";
import { t } from "../i18n";
import * as L from "../library";
import { useTones } from "./box3d";
import { useGameIcon } from "./Img";

type P3 = [number, number, number];
type P2 = [number, number];
const rad = (a: number) => (a * Math.PI) / 180;

// Profil avant : [hauteur, avancée] de chaque arête, du sol au fronton.
const FOOT: P2 = [0, 0.3], KNEE: P2 = [0.43, 0.3], LIP: P2 = [0.5, 0.5], DECK: P2 = [0.575, 0.53], GLASS: P2 = [0.79, 0.24],
  BROW: P2 = [1.42, 0.15], SIGN: P2 = [1.46, 0.42], TOP: P2 = [1.71, 0.49];
const SIDE: P2[] = [[0, 0.33], [0.415, 0.33], [0.48, 0.53], [0.59, 0.565], [0.675, 0.5], [0.83, 0.355], [1.02, 0.285], [1.27, 0.3], [1.435, 0.44], [1.735, 0.525]];
const W = 0.46, EDGE = 0.045; // demi-largeur, épaisseur du néon
const EYE: P3 = [0, 0.42, 2.15], TILT = rad(24);
export const CAB_H = 424; // hauteur dessinée, avant l'échelle de la fenêtre

const raw = ([x, y, z]: P3): P2 => {
  const vy = y - EYE[1], vz = z - EYE[2];
  const depth = vy * Math.sin(TILT) - vz * Math.cos(TILT);
  return [(x - EYE[0]) / depth, -(vy * Math.cos(TILT) + vz * Math.sin(TILT)) / depth];
};
const EDGES = SIDE.map(([y, z]) => raw([W + EDGE, y, z])[1]);
const TOP_Y = Math.min(...EDGES), F = CAB_H / (Math.max(...EDGES) - TOP_Y);
// Point du modèle → pixels ; x = 0 au milieu de la borne, y = 0 en haut.
export const project = (p: P3): P2 => { const [x, y] = raw(p); return [x * F, (y - TOP_Y) * F]; };

// Transformation qui pose un rectangle w × h sur un quadrilatère (coins dans l'ordre haut gauche, haut droit, bas droit, bas gauche).
export function matrixFor(w: number, h: number, q: P2[]): string {
  const m: number[][] = [];
  ([[0, 0], [w, 0], [w, h], [0, h]] as P2[]).forEach(([x, y], i) => {
    const [u, v] = q[i];
    m.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  });
  for (let i = 0; i < 8; i++) {
    let p = i;
    for (let r = i + 1; r < 8; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r;
    [m[i], m[p]] = [m[p], m[i]];
    for (let r = 0; r < 8; r++) if (r !== i) { const k = m[r][i] / m[i][i]; for (let c = i; c < 9; c++) m[r][c] -= k * m[i][c]; }
  }
  const a = m.map((r, i) => r[8] / r[i]);
  return `matrix3d(${[a[0], a[3], 0, a[6], a[1], a[4], 0, a[7], 0, 0, 1, 0, a[2], a[5], 0, 1].map((x) => +x.toPrecision(7)).join(",")})`;
}

const pts = (l: P3[]) => l.map((p) => project(p).map((x) => x.toFixed(1)).join(",")).join(" ");
const poly = (l: P3[], fill: string, more = "") => `<polygon points="${pts(l)}" fill="${fill}" ${more}/>`;
const face = (a: P2, b: P2, x = W): P3[] => [[-x, ...b], [x, ...b], [x, ...a], [-x, ...a]];
const url = (id: string) => `url(#kp-cab-${id})`;

// Point du pupitre : t va du bord (0) à l'écran (1), up est la hauteur au-dessus.
const DL = Math.hypot(GLASS[0] - DECK[0], GLASS[1] - DECK[1]);
const onDeck = (x: number, t: number, up = 0): P3 => [
  x, DECK[0] + (GLASS[0] - DECK[0]) * t + (up * (DECK[1] - GLASS[1])) / DL, DECK[1] + (GLASS[1] - DECK[1]) * t + (up * (GLASS[0] - DECK[0])) / DL,
];
const disc = (x: number, t: number, r: number, up: number, fill: string, more = "") =>
  poly(Array.from({ length: 28 }, (_, a) => onDeck(x + r * Math.cos((a * Math.PI) / 14), t + (r / DL) * Math.sin((a * Math.PI) / 14), up)), fill, more);

const stops = (l: [number, string, number?][]) => l.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
const down = (id: string, l: [number, string][]) => `<linearGradient id="kp-cab-${id}" x1="0" y1="0" x2="0" y2="1">${stops(l)}</linearGradient>`;
const DEFS = `<defs><linearGradient id="kp-cab-neon" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${CAB_H}">${stops([[0, "#FFC531"], [0.3, "#FF8A5C"], [0.58, "#FF5FA2"], [1, "#7B5CFF"]])}</linearGradient>${
  down("low", [[0, "#3B2A86"], [1, "#1C1346"]])}${down("deck", [[0, "#2A1E66"], [1, "#5A41C4"]])}${down("brow", [[0, "#FFE9BE"], [0.5, "#F79A6A"], [1, "#5B2C74"]])}${
  down("in", [[0, "#7A4A9C"], [0.4, "#35246F"], [1, "#1A1140"]])}<radialGradient id="kp-cab-ball" cx=".35" cy=".28" r=".8">${stops([[0, "#FFD0E2"], [0.35, "#FF5FA2"], [1, "#8E1F57"]])}</radialGradient><radialGradient id="kp-cab-halo">${
  stops([[0.25, "#FFD98A", 0.8], [1, "#FFC531", 0]])}</radialGradient></defs>`;

// Derrière les images : intérieurs des flancs et faces avant.
const BACK = DEFS + [-W, W].map((x) => poly([...SIDE, TOP, SIGN, BROW, GLASS, DECK, LIP, KNEE, FOOT].map(([y, z]): P3 => [x, y, z]), url("in"))).join("")
  + poly(face(FOOT, KNEE), url("low")) + poly(face(KNEE, LIP), "#120B30") + poly(face(GLASS, BROW), "#0B0718") + poly(face(BROW, SIGN), url("brow"))
  + poly(face(SIGN, [1.74, 0.5]), "#1E1050") + poly(face(LIP, DECK), "#2B1E6B") + poly(face(DECK, GLASS), url("deck"));

// Lumières : chacune a son propre calque et ne change qu'en opacité ou en déplacement. La puce graphique les anime
// seule ; réunies dans un même dessin, elles le feraient repeindre en entier à chaque image.
interface Light { svg: string; anim: string }
const n1 = (v: number) => v.toFixed(1);

// Ampoules du fronton : base éteinte, puis trois groupes en quinconce qui font lentement le tour.
const [BULBS, GLOWS] = ((): [string, Light[]] => {
  let base = "";
  const lit = ["", "", ""];
  for (let k = 0; k < 9; k++) [[SIGN[0] + 0.012, SIGN[1] + 0.02], [TOP[0] - 0.012, TOP[1] + 0.02]].forEach(([y, z], top) => {
    const [cx, cy] = project([-W + 0.04 + (k * (2 * W - 0.08)) / 8, y, z]).map(n1);
    base += `<circle cx="${cx}" cy="${cy}" r="2.6" fill="#D99A6C"/>`;
    lit[(top ? k : 17 - k) % 3] += `<circle cx="${cx}" cy="${cy}" r="8.1" fill="${url("halo")}"/><circle cx="${cx}" cy="${cy}" r="2.7" fill="#FFF3DC"/>`;
  });
  return [base, lit.map((svg, k) => ({ svg, anim: `kp-cab-amp 4.2s ease-in-out ${(k * 1.4 - 4.2).toFixed(1)}s infinite` }))];
})();

// Bande rose : un filet de lumière la traverse, deux passages aux durées sans multiple commun, dont un à contresens.
const BAND_Q = face([LIP[0] + 0.03, LIP[1] + 0.0075], [LIP[0] + 0.05, LIP[1] + 0.0125]);
const BAND_AT = (() => {
  const at = BAND_Q.map(project), xs = at.map((p) => p[0]), ys = at.map((p) => p[1]), left = Math.min(...xs), top = Math.min(...ys);
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
})();
const SWEEPS = ["kp-cab-ray1 11.3s linear -2.2s infinite", "kp-cab-ray2 17.9s linear -7.4s infinite"];

// Six boutons : [couleur, couleur allumée, rythme, durée, départ]. Trois rythmes irréguliers et six durées sans multiple
// commun : environ un allumage par seconde, jamais la même suite.
const KEYS: [string, string, string, number, number][] = [
  ["#6AD2F5", "#A8ECFF", "a", 8.3, -1.1], ["#8F74FF", "#C9BBFF", "b", 11.9, -4.2], ["#FF5FA2", "#FFA9CF", "c", 9.7, -7.3],
  ["#FF5FA2", "#FFA9CF", "b", 13.1, -9.6], ["#FF8A3D", "#FFC08F", "c", 10.3, -2.4], ["#FFC531", "#FFE79A", "a", 12.7, -6.5],
];
const keyAt = (i: number) => ({ x: 0.045 + (i % 3) * 0.105 + (i < 3 ? 0.012 : 0), u: i < 3 ? 0.64 : 0.27 });
const BUTTONS = KEYS.map(([c], i) => {
  const { x, u } = keyAt(i);
  return disc(x + 0.004, u - 0.05, 0.037, 0, "#0B0720", 'opacity=".45"') + disc(x, u, 0.036, 0.004, "#150E38") + disc(x, u, 0.029, 0.008, c, 'opacity=".6"')
    + disc(x, u, 0.029, 0.018, c) + disc(x, u, 0.029, 0.0182, "#150E38", 'opacity=".3"') + disc(x - 0.007, u + 0.03, 0.012, 0.019, "#fff", 'opacity=".5"');
}).join("");
const LAMPS: Light[] = KEYS.map(([c, hi, beat, dur, from], i) => {
  const { x, u } = keyAt(i);
  return {
    svg: `<defs><radialGradient id="kp-cab-k${i}">${stops([[0.2, c, 0.75], [1, c, 0]])}</radialGradient></defs>` + disc(x, u, 0.078, 0.01, url(`k${i}`)) + disc(x, u, 0.029, 0.008, c)
      + disc(x, u, 0.029, 0.0184, hi) + disc(x - 0.004, u + 0.02, 0.016, 0.019, "#fff", 'opacity=".75"'),
    anim: `kp-cab-key${beat} ${dur}s linear ${from}s infinite`,
  };
});

const JX = -0.235;
const MID = BULBS + poly([onDeck(-W, 0.8), onDeck(W, 0.8), onDeck(W, 1), onDeck(-W, 1)], "#0B0720", 'opacity=".35"') + poly(BAND_Q, url("neon")) + BUTTONS
  + disc(JX, 0.42, 0.066, 0.002, "#0F0930", 'opacity=".7"') + disc(JX, 0.45, 0.055, 0.006, "#3A2C86") + disc(JX, 0.45, 0.03, 0.01, "#0F0930");
// Manche du joystick, à part : il penche autour de sa base quand on change de jeu.
const JOY = project(onDeck(JX, 0.45, 0.01)), BALL = project(onDeck(JX, 0.5, 0.125));
const STICK = `<path d="M${n1(JOY[0])} ${n1(JOY[1])}L${n1(BALL[0])} ${n1(BALL[1])}" stroke="#C9C1E6" stroke-width="5.3" stroke-linecap="round"/><circle cx="${n1(BALL[0])}" cy="${n1(BALL[1])}" r="11.4" fill="${url("ball")}"/>`;

// Néons des flancs, par-dessus tout.
const FRONT = [-1, 1].map((s) => SIDE.slice(1).map((b, i): string => {
  const a = SIDE[i];
  return poly([[s * W, ...a], [s * (W + EDGE), ...a], [s * (W + EDGE), ...b], [s * W, ...b]], url("neon"), `stroke="${url("neon")}" stroke-width=".8"`);
}).join("") + `<polyline points="${pts(SIDE.map(([y, z]): P3 => [s * (W + EDGE / 2), y, z + 0.002]))}" stroke="#FFF3DC" stroke-width="1.9" stroke-linejoin="round" opacity=".85"/>`).join("")
  + poly(face([TOP[0] + 0.005, TOP[1] + 0.02], [TOP[0] + 0.03, TOP[1] + 0.035], W + EDGE), "#FFC531");

const at = (w: number, h: number, q: P3[]) => ({ width: w, height: h, transform: matrixFor(w, h, q.map(project)) });
const LOW_AT = at(800, 392, face(FOOT, KNEE)), SCREEN_AT = at(800, 560, face(GLASS, BROW)), SIGN_AT = at(800, 230, face(SIGN, TOP));

const Layer: FC<{ svg: string; anim?: string }> = ({ svg, anim }) => <svg className={`kp-cab-svg${anim ? " kp-cab-an" : ""}`} style={anim ? { animation: anim } : undefined} width="10" height="10" fill="none" dangerouslySetInnerHTML={{ __html: svg }} />;

// Première image qui se charge ; null quand aucune ne répond.
function useFirst(list: (string | null)[]): [string | null, () => void] {
  const [bad, setBad] = useState<string[]>([]);
  const src = list.find((u): u is string => !!u && !bad.includes(u)) ?? null;
  return [src, () => { if (src) setBad((b) => [...b, src]); }];
}

// Sens du dernier changement de jeu, pour le joystick ; sans geste récent (morceau suivant tout seul), il va à droite.
export interface Push { d: number; at: number }

// Vidéo du jeu, sans le son, en boucle, figée en pause. L'image du jeu reste d'abord seule un moment, puis la vidéo part de
// son début en fondu ; elle n'est chargée que peu avant, pour ne pas lire dix fichiers quand on fait défiler les jeux.
const IMAGE_MS = 2500, LOAD_MS = 1200;
const CabVideo: FC<{ src: string; paused: boolean; since: number; onBad: () => void }> = ({ src, paused, since, onBad }) => {
  const ref = useRef<HTMLVideoElement>(null);
  const [due, setDue] = useState(false);
  const [ready, setReady] = useState(false);
  const on = due && ready;
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    const wait = Math.max(0, since + IMAGE_MS - Date.now()); // vidéo demandée alors que l'image est là depuis longtemps : tout de suite
    const load = setTimeout(() => { v.src = src; }, Math.max(0, wait - LOAD_MS)), show = setTimeout(() => setDue(true), wait);
    return () => { clearTimeout(load); clearTimeout(show); v.pause(); v.removeAttribute("src"); v.load(); };
  }, []);
  useEffect(() => {
    const v = ref.current;
    if (!v || !on) return;
    if (paused) v.pause(); else v.play().catch(() => { /* fichier illisible : onError s'en charge */ });
  }, [on, paused]);
  return <video ref={ref} className={`kp-cab-scene kp-cab-video${on ? " kp-cab-live" : ""}`} muted loop playsInline preload="auto" onLoadedData={() => setReady(true)}
    onError={() => { if (ref.current?.getAttribute("src")) onBad(); }} />;
};

// Image du jeu. Les fonds de Steam sont deux fois plus larges que l'écran : on en montre une bonne partie plutôt que de
// tout remplir, et la même image, floue, prolonge le haut et le bas. WIDE : proportions de la zone de l'image.
const WIDE = 2.3;
const CabImage: FC<{ src: string; onBad: () => void }> = ({ src, onBad }) => {
  const [edge, setEdge] = useState(-1); // part vide au-dessus de l'image (en %), pour fondre ses bords ; -1 : pas encore chargée
  const mask = edge > 0.5 ? `linear-gradient(180deg,transparent ${n1(edge)}%,#000 ${n1(edge + 7)}%,#000 ${n1(93 - edge)}%,transparent ${n1(100 - edge)}%)` : undefined;
  return <>
    {edge >= 0 && <img className="kp-cab-halo" src={src} alt="" />}
    <img className={`kp-cab-scene kp-cab-wide${edge < 0 ? " kp-cab-wait" : ""}`} src={src} alt="" style={{ WebkitMaskImage: mask, maskImage: mask }} onError={onBad}
      onLoad={(e) => { const i = e.currentTarget; setEdge(Math.max(0, 50 - (50 * WIDE * i.naturalHeight) / (i.naturalWidth || 1))); }} />
  </>;
};

export const Cabinet: FC<{ g: L.Game; name: string; paused: boolean; push: MutableRefObject<Push>; video?: string | null; onBadVideo?: () => void }> = ({ g, name, paused, push, video, onBadVideo }) => {
  const cover = L.verticalImage(g);
  const [logo, logoKo] = useFirst([L.logoImage(g)]);
  const [scene, sceneKo] = useFirst([L.heroImage(g), L.headerImage(g), cover]);
  const [icon, iconKo] = useGameIcon(g);
  const tone = useTones(cover ?? "", !!cover);
  // La borne reste en place d'un jeu à l'autre (ses lumières ne repartent pas de zéro) ; seules les images changent.
  const last = useRef({ id: g.appid, side: "", at: Date.now() });
  if (last.current.id !== g.appid) last.current = { id: g.appid, side: Date.now() - push.current.at < 1500 && push.current.d < 0 ? " kp-cab-left" : " kp-cab-right", at: Date.now() };
  const id = g.appid;
  return (
    <div className={`kp-cab${paused ? " kp-cab-paused" : ""}`} aria-hidden="true">
      <Layer svg={BACK} />
      <div className="kp-cab-tex" style={LOW_AT}>
        <i className="kp-cab-low" style={{ background: `radial-gradient(ellipse 80% 80% at 50% 46%,${tone.hi},${tone.lo} 60%,#1A1144)` }} /><i className="kp-cab-low kp-cab-lowrays" />
        {logo ? <img key={id} className="kp-cab-logo" src={logo} alt="" onError={logoKo} /> : <b key={id} className={`kp-cab-logo kp-cab-name${name.length > 22 ? " kp-cab-long" : ""}`}><span>{name}</span></b>}
        <i className="kp-cab-lowshade" />
      </div>
      <div className="kp-cab-tex kp-cab-glass" style={SCREEN_AT}>
        <div className="kp-cab-crt" style={{ "--g": tone.hi } as any /* eslint-disable-line @typescript-eslint/no-explicit-any */}>
          {scene && <CabImage key={`${id}${scene}`} src={scene} onBad={sceneKo} />}
          {video && <CabVideo key={video} src={video} paused={paused} since={last.current.at} onBad={() => onBadVideo?.()} />}
          <span className="kp-cab-pause"><b>{t("PAUSE")}</b></span>
          <i className="kp-cab-lines" /><i className="kp-cab-roll" /><i className="kp-cab-shine" />
        </div>
      </div>
      <div className="kp-cab-tex kp-cab-sign" style={SIGN_AT}>
        {icon ? <span key={id} className="kp-cab-icon">{["kp-cab-ic1", "kp-cab-ic2", "kp-cab-ic3"].map((c) => <img key={c} className={c} src={icon} alt="" onError={iconKo} />)}</span> : (
          <svg width="116" height="116" viewBox="24 24 76 66">
            <g fill="#fff"><circle cx="42" cy="66" r="17" /><circle cx="60" cy="52" r="22" /><circle cx="79" cy="66" r="16" /><rect x="34" y="62" width="54" height="20" rx="10" /></g>
            <g fill="#5B3FD6"><circle cx="54" cy="62" r="4" /><circle cx="68" cy="62" r="4" /></g>
          </svg>
        )}kumo<i />
      </div>
      <Layer svg={MID} />
      {[...GLOWS, ...LAMPS].map((l, i) => <Layer key={i} svg={l.svg} anim={l.anim} />)}
      {SWEEPS.map((animation) => <span key={animation} className="kp-cab-sweep" style={BAND_AT}><i className="kp-cab-an" style={{ animation }} /></span>)}
      <span className="kp-cab-sweep kp-cab-cutray" style={BAND_AT}>{SWEEPS.map((animation) => <i key={animation} className="kp-cab-an" style={{ animation }} />)}</span>
      <svg key={`joy${id}`} className={`kp-cab-svg kp-cab-joy${last.current.side}`} width="10" height="10" fill="none" style={{ transformOrigin: `${n1(JOY[0])}px ${n1(JOY[1])}px` }} dangerouslySetInnerHTML={{ __html: STICK }} />
      <Layer svg={FRONT} />
    </div>
  );
};

// Soleil très doux derrière la borne : rayons en rotation lente, dix pas par seconde pour ménager la console.
export const CabSun: FC = () => <span className="kp-cab-sun" aria-hidden="true"><span><i /><i /></span><b /></span>;

// Passage du filet de lumière entre deux instants (en %) : il entre et sort en douceur.
const TRACK = [-60, -20, 47, 128, 209, 276, 316];
const sweep = (from: number, to: number, back = false) => {
  const way = back ? [...TRACK].reverse() : TRACK, end = way.length - 1;
  const key = (at: string, i: number) => `${at}{transform:translateX(${way[i]}%);opacity:${i && i < end ? 1 : 0}}`;
  return key(`${back ? "" : "0%,"}${from}%`, 0) + way.slice(1, -1).map((_, i) => key(`${(from + ((to - from) * (i + 1)) / end).toFixed(1)}%`, i + 1)).join("") + key(`${to}%${back || from > 10 ? ",100%" : ""}`, end);
};

export const CAB_CSS = `
/* --cab : la borne descend jusqu'à la tuile de lecture, comme posée dessus : (scène + écart de 14 px + 54 px qui dépassent en haut) / 424. */
.kp-cab{position:absolute;left:50%;top:0;width:0;height:0;z-index:5;transform:translateY(calc(-54px*var(--jb-k))) scale(calc(var(--jb-k)*var(--cab)));transform-origin:0 0;pointer-events:none}
.kp-cab-svg{position:absolute;left:0;top:0;overflow:visible}
.kp-cab-tex{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden}
.kp-cab-tex i{display:block}
.kp-cab-low{position:absolute;inset:20px 24px;border-radius:34px;box-shadow:inset 0 0 0 7px rgba(255,255,255,.16),inset 0 0 60px rgba(0,0,0,.45)}
.kp-cab-lowrays{opacity:.5;box-shadow:none;background:repeating-conic-gradient(from 0deg at 50% 46%,rgba(255,255,255,.16) 0 7deg,transparent 7deg 18deg);-webkit-mask-image:radial-gradient(ellipse at 50% 46%,#000 20%,transparent 78%);mask-image:radial-gradient(ellipse at 50% 46%,#000 20%,transparent 78%)}
/* scaleY : la perspective du panneau étire un peu les images en hauteur. */
.kp-cab-logo{position:absolute;left:110px;top:54px;width:580px;height:284px;object-fit:contain;display:block;transform:scaleY(.91);filter:drop-shadow(0 10px 12px rgba(0,0,0,.5));animation:kp-cab-in .35s ease-out}
.kp-cab-name{display:flex;align-items:center;justify-content:center;text-align:center;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:84px;line-height:1.05;color:#fff}
.kp-cab-name span{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.kp-cab-name.kp-cab-long{font-size:64px}
.kp-cab-lowshade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,6,28,.55),transparent 26%,transparent 70%,rgba(10,6,28,.55))}
.kp-cab-glass{background:linear-gradient(180deg,#2A2050,#0D081E 22%,#0D081E 80%,#231A47)}
.kp-cab-crt{position:absolute;inset:40px 44px;border-radius:46px/40px;overflow:hidden;background:#1A0F48;box-shadow:0 0 0 6px #05030C,0 0 46px color-mix(in srgb,var(--g) 50%,transparent);transition:box-shadow .4s}
/* scaleY : la perspective tasse l'écran en hauteur ; sans elle, images et vidéos paraissent étirées en largeur. */
.kp-cab-scene{position:absolute;left:50%;top:50%;width:104%;height:92%;max-width:none;object-fit:cover;transform:translate(-50%,-50%) scaleY(1.132);filter:grayscale(0) saturate(1.25) contrast(1.06) brightness(1.08);transition:filter .4s;display:block;animation:kp-cab-in .35s ease-out}
.kp-cab-scene.kp-cab-wide{width:140%;height:90.2%;object-fit:contain}
/* Rien tant que l'image n'est pas entière : sinon elle se remplit ligne par ligne. */
.kp-cab-scene.kp-cab-wait{visibility:hidden;animation:none}
/* Petit puis agrandi : le flou coûte bien moins cher. */
.kp-cab-halo{position:absolute;left:50%;top:50%;width:25%;height:25%;max-width:none;object-fit:cover;transform:translate(-50%,-50%) scale(4.7);filter:blur(4px) saturate(1.3) brightness(.7);transition:filter .4s;animation:kp-cab-in .35s ease-out}
.kp-cab-scene.kp-cab-video{opacity:0;animation:none;transition:filter .4s,opacity 1.1s ease-in-out}
.kp-cab-scene.kp-cab-live{opacity:1}
/* Pause : image en gris, barres masquées, « PAUSE » au centre ; les lumières de la borne continuent. */
.kp-cab-pause{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse 60% 46% at 50% 50%,rgba(10,6,28,.5),transparent);opacity:0;transition:opacity .3s}
.kp-cab-pause b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:136px;line-height:1;letter-spacing:.06em;text-indent:.06em;white-space:nowrap;color:#fff;text-shadow:0 0 30px rgba(255,255,255,.5),0 7px 0 rgba(20,12,46,.7)}
.kp-cab-paused .kp-cab-pause{opacity:1}
.kp-cab-paused .kp-cab-pause b{animation:kp-cab-breath 3.4s ease-in-out infinite}
.kp-cab-paused .kp-cab-scene{filter:grayscale(1) saturate(1) contrast(1.04) brightness(.78)}
.kp-cab-paused .kp-cab-halo{filter:blur(4px) grayscale(1) brightness(.5)}
.kp-cab-paused .kp-cab-crt{box-shadow:0 0 0 6px #05030C,0 0 46px rgba(220,215,240,.28)}
/* Lignes assez larges pour rester régulières une fois l'écran réduit. */
.kp-cab-lines{position:absolute;inset:0;background:repeating-linear-gradient(180deg,rgba(0,0,0,.14) 0 5px,transparent 7px 12px,rgba(0,0,0,.14) 14px),repeating-linear-gradient(90deg,rgba(255,0,80,.025) 0 2px,rgba(0,255,160,.02) 2px 4px,rgba(60,120,255,.03) 4px 6px)}
.kp-cab-roll{position:absolute;left:0;right:0;top:-120px;height:120px;background:linear-gradient(180deg,transparent,rgba(255,255,255,.045),transparent);animation:kp-cab-roll 12s linear infinite}
.kp-cab-shine{position:absolute;inset:0;border-radius:46px/40px;box-shadow:inset 0 0 80px 10px rgba(5,2,20,.6);background:linear-gradient(122deg,rgba(255,255,255,.2),rgba(255,255,255,.04) 24%,transparent 36%)}
.kp-cab-sign{display:flex;align-items:center;justify-content:center;gap:26px;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:128px;line-height:1;color:#fff;text-shadow:0 0 34px rgba(255,255,255,.55),0 6px 0 rgba(70,25,120,.45);background:radial-gradient(ellipse 60% 90% at 50% 60%,rgba(255,243,220,.6),transparent 75%),linear-gradient(100deg,#FF8A3D,#FF5FA2 46%,#7B5CFF)}
.kp-cab-sign>i{position:absolute;inset:0;box-shadow:inset 0 0 0 12px rgba(30,16,80,.75)}
/* Filet de lumière : un halo autour de la bande, puis le trait clair coupé à ses bords. */
.kp-cab-sweep{position:absolute}
.kp-cab-sweep i{position:absolute;left:0;top:-140%;width:24%;height:380%;opacity:0;background:radial-gradient(closest-side,rgba(255,201,223,.4),rgba(255,95,162,0))}
.kp-cab-cutray{overflow:hidden}
.kp-cab-cutray i{top:0;height:100%;background:linear-gradient(90deg,rgba(255,243,220,0),rgba(255,250,240,.78),rgba(255,243,220,0))}
.kp-cab-an{will-change:opacity,transform}
/* Icône du jeu éclairée de l'intérieur : sa luminosité prend la teinte du fronton, l'icône par-dessus, puis un halo doux.
   Le cadre ne doit pas isoler les images (ni transformation, ni opacité), sinon la fusion avec le fronton est perdue. */
.kp-cab-icon{position:relative;display:block;flex:none;width:124px;height:124px}
.kp-cab-icon img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block;transform:scaleX(.945)}
.kp-cab-ic1{mix-blend-mode:luminosity}
.kp-cab-ic2{opacity:.8;filter:brightness(1.14) saturate(1.08) drop-shadow(0 0 13px rgba(255,243,220,.7))}
.kp-cab-ic3{mix-blend-mode:screen;opacity:.38;filter:blur(7px) brightness(1.2)}
/* Joystick : un coup vers le jeu choisi, avec un petit rebond. */
.kp-cab-right{animation:kp-cab-joy .62s ease-in-out}
.kp-cab-left{animation:kp-cab-joy .62s ease-in-out;--s:-1}
@keyframes kp-cab-joy{25%,48%{transform:rotate(calc(24deg*var(--s,1)))}74%{transform:rotate(calc(-5deg*var(--s,1)))}}
@keyframes kp-cab-in{from{opacity:0}}
@keyframes kp-cab-roll{to{transform:translateY(720px)}}
@keyframes kp-cab-breath{50%{opacity:.62}}
@keyframes kp-cab-amp{50%{opacity:.22}}
${[["a", 8, 20, 60, 70, 5, 6], ["b", 30, 45, 80, 87, 5, 5], ["c", 15, 24, 42, 56, 5, 5]].map(([n, a, b, c, d, e, f]) =>
  `@keyframes kp-cab-key${n}{0%,${a}%,${+b + +e}%,${c}%,${+d + +f}%,100%{opacity:0}${+a + 3}%,${b}%,${+c + (n === "b" ? 2 : 3)}%,${d}%{opacity:1}}`).join("\n")}
@keyframes kp-cab-ray1{${sweep(12, 33)}}
@keyframes kp-cab-ray2{${sweep(5, 17)}${sweep(61, 74, true)}}
.kp-cab-sun{position:absolute;left:-520px;top:-370px;width:1040px;height:1040px}
.kp-cab-sun>span{position:absolute;inset:0;-webkit-mask-image:radial-gradient(circle,#000 8%,rgba(0,0,0,.75) 28%,transparent 68%);mask-image:radial-gradient(circle,#000 8%,rgba(0,0,0,.75) 28%,transparent 68%)}
.kp-cab-sun i{position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from 0deg,transparent 0deg,rgba(255,170,120,.24) 7.5deg,transparent 15deg,transparent 30deg);animation:kp-jb-spin 160s steps(1600) infinite}
.kp-cab-sun i+i{background:repeating-conic-gradient(from 9deg,transparent 0deg,rgba(255,95,162,.17) 5deg,transparent 10deg,transparent 20deg);animation-duration:220s;animation-timing-function:steps(2200);animation-direction:reverse}
.kp-cab-sun>b{position:absolute;inset:19%;background:radial-gradient(circle,rgba(255,214,160,.62),rgba(255,140,120,.34) 26%,rgba(255,95,162,.18) 45%,transparent 70%)}
.kp-jb-still .kp-cab-sun i{animation-play-state:paused}
@media (prefers-reduced-motion:reduce){:is(.kp-cab-roll,.kp-cab-sun i,.kp-cab-joy,.kp-cab-pause b){animation:none!important}.kp-cab .kp-cab-an{animation:none!important}.kp-cab-an[style*=key]{opacity:0}}
`;
