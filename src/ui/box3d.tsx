// Jaquette en boîte 3D pour la fenêtre À propos en TV (maquette R) : la jaquette en face avant, la tranche à gauche.
// R3 : jeu émulé avec la vraie tranche de ScreenScraper ; R1 : tranche dessinée par Kumo (couleur sombre et
// couleur vive prises dans la jaquette, nom du jeu de bas en haut, logo de la source en haut).
import { CSSProperties, FC, ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { StoreId } from "../stores";
import { ConsoleMark } from "./Portable";

const KEY = "kumo:box3d";
export const box3dOn = (): boolean => { try { return localStorage.getItem(KEY) !== "0"; } catch { return true; } };
export const setBox3dOn = (v: boolean) => { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* réglage non gardé */ } };

interface Tones { bg1: string; bg2: string; ink: string }
const FALLBACK: Tones = { bg1: "#2A2350", bg2: "#120E28", ink: "#FFFFFF" };
const tones = new Map<string, Tones>();

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
const hsl = (h: number, s: number, l: number) => `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;

// Couleur sombre moyenne de la jaquette (fond de la tranche) et sa couleur la plus vive (le nom du jeu).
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
        const px = ctx.getImageData(0, 0, W, H).data;
        let hx = 0, hy = 0, ss = 0, n = 0;
        const vivid: { s: number; h: number; sat: number; l: number }[] = [];
        for (let i = 0; i < px.length; i += 4) {
          if (px[i + 3] < 128) continue;
          const [h, s, l] = rgbToHsl(px[i], px[i + 1], px[i + 2]);
          // Teinte moyenne pondérée par la saturation (moyenne circulaire).
          hx += Math.cos((h * Math.PI) / 180) * s; hy += Math.sin((h * Math.PI) / 180) * s; ss += s; n++;
          if (l > 0.4 && l < 0.8 && s > 0.45) vivid.push({ s: s * (1 - Math.abs(l - 0.58)), h, sat: s, l });
        }
        if (!n) return done(FALLBACK);
        const hue = (Math.atan2(hy, hx) * 180) / Math.PI + 360;
        const sat = Math.min(0.62, ss / n + 0.1);
        let ink = "#FFFFFF";
        if (vivid.length > n * 0.03) {
          vivid.sort((a, b) => b.s - a.s);
          const top = vivid.slice(0, Math.max(3, Math.round(vivid.length * 0.15)));
          // Teinte la plus fréquente parmi les plus vives : la couleur du titre ou du héros.
          const bins = new Map<number, typeof top>();
          for (const v of top) { const k = Math.round(v.h / 30) % 12; bins.set(k, [...(bins.get(k) ?? []), v]); }
          const best = [...bins.values()].sort((a, b) => b.length - a.length)[0];
          const bh = best.reduce((a, v) => a + v.h, 0) / best.length;
          const bs = best.reduce((a, v) => a + v.sat, 0) / best.length;
          ink = hsl(bh, Math.min(1, bs + 0.1), 0.62); // assez clair pour se lire sur le fond sombre
        }
        done({ bg1: hsl(hue % 360, sat, 0.17), bg2: hsl(hue % 360, sat * 0.8, 0.07), ink });
      } catch { done(FALLBACK); }
    };
    im.onerror = () => done(FALLBACK);
    im.src = url;
  });
}

function useTones(url: string, want: boolean): Tones {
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
export const Box3D: FC<{ front: string; side?: string; title: string; store: StoreId | null; onError?: () => void; below?: ReactNode }> = ({ front, side, title, store, onError, below }) => {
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
    <span className="kp-box" style={style}>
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
              <i className="kp-box-sp-dot" />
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
