// Vitrine de la page Illustrations (maquette AV1) : les cinq images du jeu, chacune dans sa vraie forme et sa couleur,
// servent d'onglets ; plus la fenêtre « Pas le bon jeu ? » qui range les jeux au nom proche et la recherche.
import { Focusable, ModalRoot, TextField } from "@decky/ui";
import { FC, useEffect, useState } from "react";
import { t } from "../i18n";
import { Glyph } from "./glyphs";
import { openModal } from "./Safe";
import { Press } from "./Pages";

export type Kind = "capsule" | "hero" | "logo" | "header" | "icon";

// Silhouettes aux proportions de chaque image, dans une case de 44 × 30.
export const Shape: FC<{ k: Kind; s?: number }> = ({ k, s = 0.68 }) => (
  <svg className="kp-il-shape" width={44 * s} height={30 * s} viewBox="0 0 44 30" aria-hidden="true">
    {k === "capsule" && <><rect x="12.5" y="1" width="19" height="28" rx="3.5" /><path d="M16.5 21.5h11M18.5 25h7" /></>}
    {k === "hero" && <><rect x="1" y="8" width="42" height="14" rx="3.5" /><path d="M6 19l7-6 6 5 5-3.5 8 4.5" /><circle cx="34.5" cy="12.5" r="1.9" /></>}
    {k === "logo" && <g strokeWidth="3.4"><path d="M6 23L13 7h2.5l7 16M9 18h10.5" /><path d="M27 7v16h6a4.6 4.6 0 000-9.2h-6M33 13.8a3.4 3.4 0 000-6.8h-6" /></g>}
    {k === "header" && <><rect x="6" y="7.5" width="32" height="15" rx="3.5" /><path d="M11 13h13M11 17.5h8" /></>}
    {k === "icon" && <><rect x="11" y="4" width="22" height="22" rx="6" /><path className="kp-il-star" d="M22 8.8l1.9 4 4.3.6-3.1 3 .8 4.4-3.9-2.1-3.9 2.1.8-4.4-3.1-3 4.3-.6z" /></>}
  </svg>
);

// Une image de la vitrine ; sans image (ou image illisible), sa silhouette en grand.
export const Card: FC<{ k: Kind; label: string; src: string | null | undefined; on: boolean; onPress: () => void; onFocus: () => void; onBad?: () => void }> = ({ k, label, src, on, onPress, onFocus, onBad }) => {
  const [bad, setBad] = useState("");
  const ok = !!src && bad !== src;
  return (
    <Press className={`kp-il-card kp-il-${k}${on ? " kp-il-on" : ""}`} onPress={onPress} onFocus={onFocus} preferred={on} autoFocus={k === "capsule"} label={ok ? label : `${label} · ${t("Aucune image")}`}>
      <span className="kp-il-lab"><Shape k={k} />{label}</span>
      <span className="kp-il-box">
        {ok ? <img className="kp-il-pic" src={src!} alt="" onError={() => { setBad(src!); onBad?.(); }} /> : <span className="kp-il-none"><Shape k={k} s={1.7} />{t("Aucune image")}</span>}
      </span>
    </Press>
  );
};

export const IcReset: FC = () => <svg className="kp-il-ic" width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 108-8 8 8 0 00-6 2.7L4 9M4 4v5h5" /></svg>;
export const IcDown: FC = () => <svg className="kp-il-ic" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6" /></svg>;

export interface Found { id: number | string; name: string; sub?: string }
interface PickProps { site: string; name: string; initial: Found[]; now?: number | string; search: (q: string) => Promise<Found[] | null>; onPick: (it: Found, all: Found[], q: string) => void }
const PickModal: FC<PickProps & { onClose: () => void; closeModal?: () => void }> = ({ site, name, initial, now, search, onPick, onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  const [q, setQ] = useState(name);
  const [asked, setAsked] = useState(name); // recherche dont la liste est le résultat
  const [items, setItems] = useState<Found[]>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const run = async () => {
    const s = q.trim();
    if (!s || busy) return;
    setBusy(true); setErr(false);
    const r = await search(s).catch(() => null);
    setItems(r ?? []); setErr(r === null); setAsked(s); setBusy(false);
  };
  useEffect(() => { if (!initial.length) run(); }, []);
  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal">
      <Focusable className="kp-pickm" flow-children="column" noFocusRing>
        <div className="kp-aboutm-head">
          <div className="kp-aboutm-titles">
            <span className="kp-aboutm-title">{t("Pas le bon jeu ?")}</span>
            <span className="kp-aboutm-src">{site} · {name}</span>
          </div>
          <span className="kp-aboutm-hints"><span className="kp-h-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span></span>
        </div>
        <Focusable className="kp-pickm-bar" flow-children="row" noFocusRing>
          <div className="kp-art-field"><TextField value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") run(); }} placeholder={t("Nom du jeu…")} /></div>
          <Press className="kp-tab kp-on" onPress={run}>{busy ? t("Recherche…") : t("Chercher")}</Press>
        </Focusable>
        <Focusable className="kp-pickm-list" flow-children="column" noFocusRing>
          {busy ? <p className="kp-pickm-empty">{t("Recherche en cours…")}</p>
            : err ? <p className="kp-pickm-empty">{t("Recherche impossible : vérifie la connexion.")}</p>
              : items.length === 0 ? <p className="kp-pickm-empty">{t("Aucun résultat trouvé. Essaie un titre plus court.")}</p>
                : items.map((it, i) => (
                  <Press key={it.id} className={`kp-pickm-row${it.id === now ? " kp-il-now" : ""}`} autoFocus={now === undefined ? i === 0 : it.id === now} onPress={() => { onPick(it, items, asked); close(); }}>
                    <span className="kp-pickm-top"><b>{it.name}</b>{it.sub && <span className="kp-pickm-yr">{it.sub}</span>}</span>
                  </Press>
                ))}
        </Focusable>
      </Focusable>
    </ModalRoot>
  );
};
export const openGamePick = (p: PickProps) => { openModal("fenêtre choix du jeu (illustrations)", (close) => <PickModal {...p} onClose={close} />); };

export const IL_CSS = `
.kp-il{--il-card:#fff;--il-line:#D9D0F0;--il-on:#2A1F3D;--il-onink:#fff;--il-soft:#4B2FD6}
html[data-kumo-theme=dark] .kp-il{--il-card:#231D3D;--il-line:#352C5C;--il-on:#EEEAFB;--il-onink:#15112A;--il-soft:#C6B4FF}
.kp-il-head,.kp-il-cards,.kp-il-bar{display:flex;align-items:center;padding:8px;margin:-8px}
.kp-il-head{gap:14px}.kp-il-cards{gap:14px}.kp-il-bar{gap:12px}
.kp-il-title{margin:0;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:26px;line-height:32px;flex:none}
.kp-il-game{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:20px;line-height:26px;color:var(--muted);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kp-il-gap{flex:1}
.kp-il-hint{flex:none;display:inline-flex;align-items:center;gap:7px;font-size:14px;color:var(--muted)}
.kp-il-ic{fill:none;stroke:currentColor;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round;flex:none}
/* Boutons : rectangles peu arrondis */
.kp-il-bt{height:44px;flex:none;display:inline-flex;align-items:center;gap:9px;padding:0 15px;border-radius:11px;background:var(--il-card);border:2px solid var(--il-line);color:var(--ink);
  font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:16px;line-height:1;white-space:nowrap;cursor:pointer;transition:transform .24s cubic-bezier(.2,.8,.2,1),box-shadow .24s,background-color .2s,color .2s,border-color .18s}
.kp-il-bt.kp-il-quiet{color:var(--il-soft)}
.kp-il-src{padding:0 13px 0 8px}
.kp-il-src.kp-il-sel{background:var(--il-on);color:var(--il-onink);border-color:var(--il-on)}
.kp-il-src u{width:27px;height:27px;flex:none;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:12px;text-decoration:none}
.kp-il-src em{font-family:"Kumo Nunito",sans-serif;font-style:normal;font-weight:700;font-size:14px;opacity:.65}
.kp-il-match{flex:0 1 auto;min-width:0;max-width:440px}
.kp-il-match small{flex:none;font-family:"Kumo Nunito",sans-serif;font-weight:700;font-size:13px;color:var(--muted)}
.kp-il-match b{min-width:0;font-weight:600;line-height:22px;overflow:hidden;text-overflow:ellipsis}
.kp-il-info{flex:none;height:28px;display:inline-flex;align-items:center;padding:0 10px;border-radius:8px;font-size:12.5px;background:#DDF4FC;color:#0B6E8E;white-space:nowrap;overflow:hidden}
.kp-il-info.kp-il-warn{background:#FFF1C4;color:#8A5B00}
html[data-kumo-theme=dark] .kp-il-info{background:#1E3346;color:#7FDBFF}
html[data-kumo-theme=dark] .kp-il-info.kp-il-warn{background:#3E3320;color:#FFD15A}
.kp-il-bt.gpfocus{background:var(--k-focus-bg);color:#fff;border-color:#fff;transform:scale(1.04);box-shadow:0 0 0 3px var(--k-focus-ring),0 8px 18px rgba(75,47,214,.35)}
.kp-il-bt.gpfocus small{color:#fff}
/* Vitrine : --c la couleur de la section, --ct la même en version lisible sur le fond de la carte */
.kp-il-card{--c:#FF6FAE;--ct:#C2256B;height:190px;min-width:0;display:flex;flex-direction:column;border-radius:14px;border:3px solid var(--il-line);background:var(--il-card);overflow:hidden;cursor:pointer;
  transition:transform .24s cubic-bezier(.2,.8,.2,1),box-shadow .24s,border-color .18s,background-color .2s}
.kp-il-capsule{flex:152 1 0}.kp-il-hero{--c:#5BA8FF;--ct:#1F62C9;flex:462 1 0}.kp-il-logo{--c:#FFC94A;--ct:#8A5D00;flex:296 1 0}.kp-il-header{--c:#FF9A56;--ct:#B34A0C;flex:300 1 0}.kp-il-icon{--c:#3FD6CB;--ct:#0B7B74;flex:170 1 0}
html[data-kumo-theme=dark] .kp-il-card{--ct:var(--c)}
.kp-il-lab{flex:none;height:36px;display:flex;align-items:center;gap:8px;padding:0 10px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:16px;line-height:1;white-space:nowrap;color:var(--ct);background:color-mix(in srgb,var(--c) 15%,transparent)}
.kp-il-shape{display:block;flex:none;stroke:var(--ct);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;fill:none}
.kp-il-shape rect{fill:color-mix(in srgb,var(--c) 26%,transparent)}
.kp-il-shape :is(circle,.kp-il-star){fill:var(--ct);stroke:none}
.kp-il-box{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 8px}
.kp-il-pic{display:block;max-width:100%;object-fit:cover;border-radius:9px}
.kp-il-capsule .kp-il-pic{width:84px;aspect-ratio:2/3}
.kp-il-hero .kp-il-pic{width:390px;aspect-ratio:96/31}
.kp-il-header .kp-il-pic{width:262px;aspect-ratio:460/215}
.kp-il-logo .kp-il-pic{width:240px;height:110px;object-fit:contain;border-radius:0}
.kp-il-icon .kp-il-pic{width:112px;aspect-ratio:1;object-fit:contain}
html:not([data-kumo-theme=dark]) .kp-il-logo .kp-il-box:has(img){background:linear-gradient(150deg,#2F2468,#4D3A99)} /* les logos sont souvent blancs */
.kp-il-none{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:13px;color:var(--muted);text-align:center;opacity:.85}
.kp-il-on{border-color:var(--c);background:color-mix(in srgb,var(--c) 17%,var(--il-card));box-shadow:0 10px 26px color-mix(in srgb,var(--c) 30%,transparent)}
.kp-il-on .kp-il-lab,html[data-kumo-theme=dark] .kp-il-on .kp-il-lab{background:var(--c);color:#1B1433;--ct:#1B1433}
.kp-il-on .kp-il-lab .kp-il-shape rect{fill:rgba(255,255,255,.5)}
.kp-il-card.gpfocus{transform:translateY(-2px);box-shadow:0 0 0 4px var(--k-focus-ring),0 14px 28px color-mix(in srgb,var(--c) 34%,transparent)}
.kp-pickm-row.kp-il-now:not(.gpfocus){border-color:#3FD07A}
/* Grille : mêmes angles que le reste de la page */
.kp-il .kp-art-grid{gap:16px}
.kp-il .kp-art-item{border-radius:12px}
.kp-il .kp-art-img{border-width:3px;border-radius:12px}
.kp-il .kp-art-on .kp-art-img::after{border-radius:8px}
.kp-il .kp-art-item:not(.gpfocus,.kp-art-on) .kp-art-img{border-color:var(--il-line)!important}
.kp-il :is(.kp-art-logo,.kp-art-icon) .kp-art-img{background:linear-gradient(150deg,#2F2468,#4D3A99)!important}
.kp-il .kp-art-more{border-radius:11px}
`;
