// Jaquette en boîte 3D pour la fenêtre À propos en TV (maquette R) : la jaquette en face avant, la tranche à gauche.
// R3 : jeu émulé avec la vraie tranche de ScreenScraper ; R1 : tranche dessinée par Kumo (couleur
// dominante de la jaquette, titre dans sa teinte, nom du jeu de bas en haut, logo de la source en haut, icône du jeu en bas).
import { CSSProperties, FC, ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { StoreId } from "../stores";
import { ConsoleMark } from "./Portable";

const KEY = "kumo:box3d";
export const box3dOn = (): boolean => { try { return localStorage.getItem(KEY) !== "0"; } catch { return true; } };
export const setBox3dOn = (v: boolean) => { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* réglage non gardé */ } };

// hi, lo : teinte de la jaquette, vive et profonde (bas de la borne du jukebox).
interface Tones { bg1: string; bg2: string; ink: string; hi: string; lo: string }
const FALLBACK: Tones = { bg1: "#2A2350", bg2: "#120E28", ink: "#FFFFFF", hi: "#8E6BFF", lo: "#4A2FA8" };
const tones = new Map<string, Tones>();

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

type Rgb = [number, number, number];
const rad = (h: number) => (h * Math.PI) / 180;
const chromaOf = ([r, g, b]: Rgb) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
const lum = (c: Rgb) => {
  const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Rgb, b: Rgb) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function hslToRgb(h: number, s: number, l: number): Rgb {
  const f = (n: number) => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return [f(0), f(8), f(4)];
}
const css = (c: Rgb) => `rgb(${c.map((v) => Math.round(v)).join(" ")})`;
const dim = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

// Couleur qui occupe le plus la jaquette : les pixels voisins sont regroupés, le plus grand groupe gagne. À surface
// proche, une vraie couleur passe devant un gris, un noir ou un blanc.
function dominant(px: Rgb[]): Rgb {
  const groups = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (const [r, g, b] of px) {
    const k = (Math.round(r / 36) << 8) | (Math.round(g / 36) << 4) | Math.round(b / 36);
    const q = groups.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
    q.n++; q.r += r; q.g += g; q.b += b;
    groups.set(k, q);
  }
  const mids = [...groups.values()].map((q) => ({ n: q.n, c: [q.r / q.n, q.g / q.n, q.b / q.n] as Rgb }));
  let best: Rgb = mids[0].c, top = -1;
  for (const m of mids) {
    // Le groupe et ses voisins de couleur, pour ne pas couper un dégradé en morceaux.
    let n = 0; const sum: Rgb = [0, 0, 0];
    for (const o of mids) {
      if (Math.hypot(o.c[0] - m.c[0], o.c[1] - m.c[1], o.c[2] - m.c[2]) > 58) continue;
      n += o.n; for (let i = 0; i < 3; i++) sum[i] += o.c[i] * o.n;
    }
    const c: Rgb = [sum[0] / n, sum[1] / n, sum[2] / n];
    const score = n * (1 + CHROMA_WEIGHT * chromaOf(c));
    if (score > top) { top = score; best = c; }
  }
  return best;
}
const CHROMA_WEIGHT = 1.6;

// Teinte la plus présente parmi les couleurs franches (le titre) ; null pour une jaquette en noir et blanc.
function accent(px: Rgb[]): [number, number] | null {
  const BINS = 24;
  const bins = Array.from({ length: BINS }, () => ({ w: 0, x: 0, y: 0, s: 0 }));
  let colour = 0;
  for (const c of px) {
    const [h, s] = rgbToHsl(...c), chroma = chromaOf(c); // un blanc ou un noir à peine teinté ne compte pas
    if (chroma < 0.12) continue;
    colour += chroma;
    const w = chroma ** 2.2; // la surface compte, les couleurs franches un peu plus
    const b = bins[Math.round(h / (360 / BINS)) % BINS];
    b.w += w; b.x += Math.cos(rad(h)) * w; b.y += Math.sin(rad(h)) * w; b.s += s * w;
  }
  const near = (i: number) => [bins[i], bins[(i + 1) % BINS], bins[(i + BINS - 1) % BINS]];
  const score = (i: number) => { const [a, b, c] = near(i); return a.w + 0.5 * (b.w + c.w); };
  let best = 0;
  for (let i = 1; i < BINS; i++) if (score(i) > score(best)) best = i;
  const sum = (k: "w" | "x" | "y" | "s") => near(best).reduce((a, b) => a + b[k], 0);
  if (colour / px.length < 0.03 || !sum("w")) return null;
  return [((Math.atan2(sum("y"), sum("x")) * 180) / Math.PI + 360) % 360, sum("s") / sum("w")]; // moyenne circulaire
}

// Tranche dans la couleur dominante de la jaquette ; titre dans la teinte de la jaquette, clair sur une tranche sombre
// et foncé sur une tranche claire, toujours lisible (contraste d'au moins 4,5 sur tout le dégradé).
const READ = 4.5, FOOT = 0.88; // FOOT : le bas de la tranche est un peu plus sombre
export function tonesOf(data: ArrayLike<number>): Tones {
  const px: Rgb[] = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] >= 128) px.push([data[i], data[i + 1], data[i + 2]]);
  if (!px.length) return FALLBACK;
  let bg = dominant(px);
  const dark = lum(bg) < 0.3;
  // Ni clair ni foncé : un peu assombri, sinon aucun titre ne s'y lirait bien.
  while (dark && contrast(bg, [255, 255, 255]) < 6.5) bg = dim(bg, 0.96);
  const foot = dim(bg, dark ? 0.6 : FOOT);
  const a = accent(px);
  const h = a?.[0] ?? 40, sat = a ? Math.min(0.7, Math.max(0.35, a[1] * 0.85)) : 0.12;
  let ink: Rgb = dark ? [255, 255, 255] : [16, 12, 20];
  // Noir et blanc : ivoire ou presque noir ; en couleur : la teinte se voit davantage.
  for (let l = dark ? (a ? 0.76 : 0.91) : a ? 0.26 : 0.12; dark ? l <= 0.97 : l >= 0.05; l += dark ? 0.02 : -0.02) {
    const c = hslToRgb(h, dark ? sat : Math.min(0.6, sat), l);
    if (contrast(c, bg) >= READ && contrast(c, foot) >= READ) { ink = c; break; }
  }
  const hue = a?.[0] ?? 256, vivid = a ? Math.min(0.85, Math.max(0.5, a[1])) : 0.8;
  return { bg1: css(bg), bg2: css(foot), ink: css(ink), hi: css(hslToRgb(hue, vivid, 0.62)), lo: css(hslToRgb(hue > 38 && hue < 75 ? 30 : hue, vivid * 0.7, 0.36)) }; // jaune profond : orangé, pas olive
}
function measure(url: string): Promise<Tones> {
  return new Promise((done) => {
    const im = new Image();
    im.crossOrigin = "anonymous"; // canevas bloqué sans en-têtes CORS : couleurs de Kumo
    im.onload = () => {
      try {
        const W = 30, H = 45;
        const c = document.createElement("canvas");
        c.width = W; c.height = H;
        const ctx = c.getContext("2d");
        if (!ctx) return done(FALLBACK);
        ctx.drawImage(im, 0, 0, W, H);
        done(tonesOf(ctx.getImageData(0, 0, W, H).data));
      } catch { done(FALLBACK); }
    };
    im.onerror = () => done(FALLBACK);
    im.src = url;
  });
}

export function useTones(url: string, want: boolean): Tones {
  const [t, setT] = useState<Tones>(tones.get(url) ?? FALLBACK);
  useEffect(() => {
    if (!want) return;
    const known = tones.get(url);
    if (known) { setT(known); return; }
    let alive = true;
    measure(url).then((r) => { tones.set(url, r); if (alive) setT(r); });
    return () => { alive = false; };
  }, [url, want]);
  return t;
}

// Épaisseur de la tranche (part de la hauteur) : tranche dessinée un peu plus large pour que le nom se lise.
const DEPTH_GEN = 0.113, DEPTH_SS = 0.094;

// Nom du jeu sur la tranche, toujours en entier : même taille pour tous les titres courants ; un titre trop long
// réduit sur une ligne, puis passe sur deux lignes quand il deviendrait trop petit pour se lire.
const TITLE_MAX = 17, TITLE_MIN_ONE = 13, TITLE_MAX_TWO = 15, TITLE_MIN = 8;
function fitTitle(el: HTMLElement) {
  const spine = el.parentElement;
  if (!spine || !el.clientHeight) return;
  const set = (px: number, two: boolean) => { el.style.fontSize = `${px}px`; el.classList.toggle("two", two); };
  set(TITLE_MAX, false);
  if (el.scrollHeight <= el.clientHeight) return;
  const one = Math.floor(((TITLE_MAX * el.clientHeight) / el.scrollHeight) * 10) / 10 - 0.1;
  if (one >= TITLE_MIN_ONE) { set(one, false); return; }
  const room = spine.clientWidth - 6;
  for (let px = TITLE_MAX_TWO; px >= TITLE_MIN; px -= 0.5) {
    set(px, true);
    if (el.scrollHeight <= el.clientHeight && el.offsetWidth <= room) return;
  }
}

const SpineTitle: FC<{ title: string; color: string }> = ({ title, color }) => {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let on = true;
    const fit = () => { if (on) fitTitle(el); };
    fit();
    // Refait quand la police est chargée et quand la boîte prend les proportions de la jaquette.
    (el.ownerDocument as any).fonts?.ready?.then(fit);
    const RO = (el.ownerDocument.defaultView as any)?.ResizeObserver ?? (window as any).ResizeObserver;
    const ro = RO && el.parentElement ? new RO(fit) : null;
    ro?.observe(el.parentElement);
    return () => { on = false; ro?.disconnect(); };
  }, [title]);
  return <span ref={ref} className="kp-box-sp-title" style={{ color }}>{title}</span>;
};

// below : les notes du jeu (maquette AA), sous la boîte ; la boîte et les notes forment un bloc centré en hauteur.
const BELOW_GAP = 46; // px entre le bas de la boîte et les notes (la perspective allonge le bas de la boîte)
// La pastille de la boutique dépasse en haut de la boîte et la perspective grandit le bord avant : sans ce décalage,
// le bloc paraît trop haut alors qu'il est centré au pixel près.
const OPTICAL = 14;
export const Box3D: FC<{ front: string; side?: string; title: string; store: StoreId | null; icon?: string | null; onIconError?: () => void; onError?: () => void; below?: ReactNode }> = ({ front, side, title, store, icon, onIconError, onError, below }) => {
  const [ar, setAr] = useState(2 / 3);
  const t = useTones(front, !side);
  const depth = ((side ? DEPTH_SS : DEPTH_GEN) / ar) * 100;
  // Hauteur des notes (une ou deux lignes selon leur nombre et la largeur), mesurée pour centrer le bloc.
  const belowRef = useRef<HTMLDivElement>(null);
  const [bh, setBh] = useState(below ? 30 : 0);
  useLayoutEffect(() => {
    const el = belowRef.current;
    if (!el) { setBh(0); return; }
    const m = () => setBh(el.offsetHeight);
    m();
    const RO = (el.ownerDocument.defaultView as any)?.ResizeObserver ?? (window as any).ResizeObserver;
    if (!RO) return;
    const ro = new RO(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, [!!below]);
  // % de la hauteur de la fenêtre : 70 % (64 % avec les notes) jusqu'à un rapport de 0,73 ; plus large, moins haute.
  const h = Math.min(below ? 64 : 70, 50.8 / ar);
  const extra = below ? bh + BELOW_GAP : 0;
  const top = `calc((100% - ${h.toFixed(1)}% - ${extra}px) / 2 + ${OPTICAL}px)`;
  const style = { aspectRatio: String(ar), height: `${h.toFixed(1)}%`, top, "--kd": `${depth.toFixed(2)}%` } as CSSProperties;
  return (
    <>
    {below && <div ref={belowRef} className="kp-box-below" style={{ top: `calc((100% - ${h.toFixed(1)}% - ${extra}px) / 2 + ${h.toFixed(1)}% + ${BELOW_GAP + OPTICAL}px)` }}>{below}</div>}
    <span className={`kp-box ${side ? "" : "kp-box-gen"}`} style={style}>
      <i className="kp-box-shadow" />
      <span className="kp-box-3d">
        <span className="kp-box-front">
          <img src={front} alt="" onError={onError}
            onLoad={(e) => { const im = e.currentTarget; if (im.naturalWidth && im.naturalHeight) setAr(Math.min(1.25, Math.max(0.5, im.naturalWidth / im.naturalHeight))); }} />
          <i className="kp-box-gloss" /><i className="kp-box-hinge" />
        </span>
        <span className="kp-box-spine" style={side ? undefined : { background: `linear-gradient(180deg,${t.bg1},${t.bg2})` }}>
          {side ? <img src={side} alt="" onError={onError} /> : (
            <>
              {store && <span className="kp-box-sp-badge"><ConsoleMark id={store} size={26} glyph={store === "steam" ? 15 : 16} /></span>}
              <SpineTitle title={title.replace(/\s*[™®©]/g, "")} color={t.ink} />
              {/* Sans icône : une pastille de la couleur du titre. */}
              {icon ? <span className="kp-box-sp-icon"><img src={icon} alt="" onError={onIconError} /></span>
                : <i className="kp-box-sp-dot" style={{ background: t.ink }} />}
            </>
          )}
          <i className="kp-box-sp-shade" />
        </span>
      </span>
      {store && <span className="kp-aboutc-stk"><ConsoleMark id={store} size={64} glyph={store === "steam" ? 36 : 40} /></span>}
    </span>
    </>
  );
};
