// Haut de la bibliothèque en mode TV (maquette AW1) : les cinq rubriques en cartes de couleur, avec trois jaquettes en
// éventail, puis une seule rangée pour les filtres, le jeu sélectionné, le tri et la Vue Steam.
// Une collection reprend le même haut de page (maquette BA1) : ses voisines en cartes, à la couleur de la page Collections.
import { Focusable, ModalRoot } from "@decky/ui";
import { FC, ReactNode, useEffect, useRef, useState } from "react";
import { t, tn } from "../i18n";
import * as L from "../library";
import { Glyph } from "./glyphs";
import { IconId, KIcon } from "./iconset";
import { Marquee, Press, SegDigit } from "./Pages";
import { openModal } from "./Safe";

const ICONS: Record<L.Shelf, IconId> = { all: "filtre-tous", installed: "filtre-installes", nonsteam: "filtre-hors-steam", favorite: "favori-plein", consoles: "filtre-consoles" };

const Num: FC<{ n: number }> = ({ n }) => <span className="kp-lb-num" aria-hidden="true">{[...String(n)].map((d, i) => <SegDigit key={i} d={d} />)}</span>;

// Trois jaquettes ; une image illisible laisse sa place à la suivante.
const Fan: FC<{ covers: string[] }> = ({ covers }) => {
  const [bad, setBad] = useState<string[]>([]);
  const list = covers.filter((u) => !bad.includes(u)).slice(0, 3);
  return (
    <span className="kp-lb-fan" aria-hidden="true">
      {list.map((u) => <img key={u} src={u} alt="" decoding="async" onError={() => setBad((b) => [...b, u])} />)}
    </span>
  );
};

export interface Tile { id: string; label: string; say?: string; icon: IconId; cls: string; count: number; covers: string[] }
export const Tiles: FC<{ tiles: Tile[]; on: string; onPick: (id: string) => void; step?: (dir: -1 | 1) => void }> = ({ tiles, on, onPick, step }) => (
  <Focusable className="kp-lb-tiles" flow-children="row" noFocusRing>
    {step && <Glyph b="lt" cls="kp-gl kp-trig" onClick={() => step(-1)} />}
    {tiles.map(({ id, label, say, icon, cls, count, covers }) => (
      <Press key={id} className={`kp-lb-tile ${cls}${on === id ? " kp-lb-on" : ""}`} preferred={on === id} onPress={() => onPick(id)} label={`${say ?? label} · ${tn(count, "{n} jeu", "{n} jeux")}`}>
        <span className="kp-lb-sq"><KIcon n={icon} size={24} /></span>
        <span className="kp-lb-tx">
          <Marquee className="kp-lb-name" text={label} />
          <span className="kp-lb-count"><Num n={count} />{tn(count, "jeu", "jeux")}</span>
        </span>
        <Fan covers={covers} />
      </Press>
    ))}
    {step && <Glyph b="rt" cls="kp-gl kp-trig" onClick={() => step(1)} />}
  </Focusable>
);

export const ShelfTiles: FC<{ shelves: [L.Shelf, string][]; on: L.Shelf; info: Record<L.Shelf, L.ShelfInfo>; onPick: (s: L.Shelf) => void; step: (dir: -1 | 1) => void }> = ({ shelves, on, info, onPick, step }) => (
  <Tiles on={on} onPick={(k) => onPick(k as L.Shelf)} step={step}
    tiles={shelves.map(([k, label]) => ({ id: k, label, icon: ICONS[k], cls: `kp-lb-${k}`, ...info[k] }))} />
);

const SortModal: FC<{ sorts: [L.Sort, string][]; sort: L.Sort; onPick: (s: L.Sort) => void; onClose: () => void; closeModal?: () => void }> = ({ sorts, sort, onPick, onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  // Steam pose la manette sur la première ligne : on la met sur le tri en cours.
  const head = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = setTimeout(() => head.current?.parentElement?.querySelector<HTMLElement>("[data-kumo-autofocus]")?.focus(), 120);
    return () => clearTimeout(id);
  }, []);
  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal">
      <Focusable className="kp-pickm kp-lb-sortm" flow-children="column" noFocusRing>
        <div className="kp-aboutm-head" ref={head}>
          <span className="kp-aboutm-title">{t("Trier les jeux")}</span>
          <span className="kp-aboutm-hints" style={{ marginLeft: "auto" }}><span className="kp-h-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span></span>
        </div>
        <Focusable className="kp-pickm-list" flow-children="column" noFocusRing>
          {sorts.map(([k, label]) => (
            <Press key={k} className={`kp-pickm-row${k === sort ? " kp-lb-now" : ""}`} role="radio" ariaChecked={k === sort} autoFocus={k === sort} onPress={() => { onPick(k); close(); }}>
              <span className="kp-pickm-top"><b>{label}</b>{k === sort && <span className="kp-pickm-yr"><KIcon n="coche" size={20} /></span>}</span>
            </Press>
          ))}
        </Focusable>
      </Focusable>
    </ModalRoot>
  );
};

export const ShelfBar: FC<{ lead?: ReactNode; chips?: ReactNode; meta?: ReactNode; sorts: [L.Sort, string][]; sort: L.Sort; setSort: (s: L.Sort) => void; onSteam?: () => void }> = ({ lead, chips, meta, sorts, sort, setSort, onSteam }) => (
  <Focusable className="kp-lb-bar" flow-children="row" noFocusRing>
    {lead}
    {chips ?? <span className="kp-cchips" />}
    {meta}
    <Press className="kp-lb-bt" label={t("Trier les jeux")} onPress={() => openModal("fenêtre tri de la bibliothèque", (close) => <SortModal sorts={sorts} sort={sort} onPick={setSort} onClose={close} />)}>
      <KIcon n="tri" size={18} /><small>{t("Tri")}</small>{sorts.find(([k]) => k === sort)?.[1]}<KIcon n="chevron-bas" size={16} />
    </Press>
    {onSteam && <Press className="kp-lb-bt kp-lb-quiet" onPress={onSteam}><KIcon n="vue-steam" size={19} />{t("Vue Steam")}</Press>}
  </Focusable>
);

export const LB_CSS = `
.kp-lib{--lb-card:#fff;--lb-line:#D9D0F0;--lb-soft:#4B2FD6}
html[data-kumo-theme=dark] .kp-lib{--lb-card:#231D3D;--lb-line:#352C5C;--lb-soft:#C6B4FF}
/* --c : couleur de la rubrique ; --ct : la même, lisible sur la carte */
.kp-lib,.kp-lb-all{--c:#5BA8FF;--ct:#1F62C9}
.kp-lib-installed,.kp-lb-installed{--c:#4FD88A;--ct:#137A43}
.kp-lib-nonsteam,.kp-lb-nonsteam{--c:#FF9A56;--ct:#B34A0C}
.kp-lib-favorite,.kp-lb-favorite{--c:#FF6FAE;--ct:#C2256B}
.kp-lib-consoles,.kp-lb-consoles{--c:#3FD6CB;--ct:#0B7B74}
/* Collections : les six couleurs de la page Collections, violet et rose éclaircis pour le texte foncé */
.kp-lib-c0,.kp-lb-c0{--c:#FFC531;--ct:#8A5A00}
.kp-lib-c1,.kp-lb-c1{--c:#A48AFF;--ct:#5B36D6}
.kp-lib-c2,.kp-lb-c2{--c:#34C3EE;--ct:#0A6A8C}
.kp-lib-c3,.kp-lb-c3{--c:#3FD07A;--ct:#137A43}
.kp-lib-c4,.kp-lb-c4{--c:#FF6B9F;--ct:#BF1F60}
.kp-lib-c5,.kp-lb-c5{--c:#FF9A4D;--ct:#A9480A}
.kp-lb-tiles,.kp-lb-bar{flex:none;display:flex;align-items:center;padding:8px;margin:-8px}
.kp-lb-tiles{gap:12px}.kp-lb-bar{gap:10px}
.kp-lb-tiles:has(.kp-trig)+.kp-lb-bar{padding-left:48px} /* bord gauche de la première carte : touche LT (28) + écart (12) + 8 */
.kp-lb-tile{flex:1 1 0;min-width:0;height:74px;box-sizing:border-box;display:flex;align-items:center;gap:9px;padding:0 13px 0 10px;border-radius:14px;overflow:hidden;cursor:pointer;
  background:color-mix(in srgb,var(--c) 11%,var(--lb-card));border:3px solid color-mix(in srgb,var(--c) 32%,var(--lb-card));
  transition:transform .24s cubic-bezier(.2,.8,.2,1),box-shadow .24s,border-color .18s,background-color .2s}
html[data-kumo-theme=dark] .kp-lb-tile{--ct:var(--c)}
html[data-kumo-theme=dark] .kp-lb-c1{--ct:#B7A2FF}html[data-kumo-theme=dark] .kp-lb-c4{--ct:#FF7FAD}
.kp-lib-coll .kp-lb-tile{max-width:460px}
.kp-lb-sep{flex:none;width:2px;height:24px;border-radius:2px;background:var(--lb-line);margin:0 -2px}
.kp-lb-sq{width:38px;height:38px;flex:none;border-radius:11px;display:flex;align-items:center;justify-content:center;color:var(--ct);background:color-mix(in srgb,var(--c) 20%,transparent)}
.kp-lb-tx{flex:1;min-width:0}
.kp-lb-name{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:18px;line-height:22px;color:var(--ink)}
.kp-lb-name.kp-mq-on{margin-left:-6px;padding-left:6px}
.kp-lb-count{display:flex;align-items:baseline;gap:7px;height:17px;margin-top:4px;font-size:13.5px;line-height:17px;font-weight:700;color:var(--muted)}
.kp-lb-num{display:flex;gap:2.5px}
.kp-lb-num .kp-seg{width:10px;height:16.6px}
.kp-lb-num .kp-seg rect{fill:var(--ct)}.kp-lb-num .kp-seg rect.kp-off{opacity:.09}
.kp-lb-fan{position:relative;width:66px;height:51px;flex:none;margin-left:5px}
.kp-lb-fan img{position:absolute;left:0;top:0;width:34px;height:51px;border-radius:5px;object-fit:cover;box-shadow:0 2px 6px rgba(10,5,30,.5);transform:rotate(-8deg)}
.kp-lb-fan img:nth-child(2){left:16px;z-index:2;transform:none;box-shadow:0 2px 9px rgba(10,5,30,.65)}
.kp-lb-fan img:nth-child(3){left:32px;transform:rotate(8deg)}
.kp-lb-on{background:var(--c);border-color:var(--c);box-shadow:0 8px 24px color-mix(in srgb,var(--c) 38%,transparent)}
.kp-lb-on,html[data-kumo-theme=dark] .kp-lb-on{--ct:#1B1433}
.kp-lb-on .kp-lb-sq{background:rgba(255,255,255,.42)}
.kp-lb-on .kp-lb-name{color:#1B1433}.kp-lb-on .kp-lb-count{color:rgba(27,20,51,.86)}
.kp-lb-tile.gpfocus{transform:translateY(-2px);border-color:#fff;box-shadow:0 0 0 4px var(--k-focus-ring),0 14px 28px color-mix(in srgb,var(--c) 34%,transparent)}
@media (max-width:1400px){.kp-lb-tiles{gap:8px}.kp-lb-tiles:has(.kp-trig)+.kp-lb-bar{padding-left:44px}.kp-lb-tile{gap:7px;padding:0 9px 0 7px}.kp-lb-sq{width:34px;height:34px}.kp-lb-name{font-size:16px}.kp-lb-fan{width:50px;margin-left:2px}.kp-lb-fan img:nth-child(3){display:none}}
/* Rangée unique : filtres, jeu sélectionné, tri, Vue Steam */
.kp-lb-bar .kp-cchips{flex:1 1 0;min-width:0;gap:6px;padding:8px 12px 8px 8px;margin:-8px -6px -8px -8px;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 12px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 12px),transparent)}
.kp-lb-bar .kp-cchip,.kp-lb-bt{height:40px;box-sizing:border-box;border-radius:10px;border:2px solid var(--lb-line);background:var(--lb-card);box-shadow:none}
.kp-lb-bar .kp-cchip{padding:0 9px;gap:6px}
.kp-lb-bar .kp-cchip:has(.kp-pcmark){padding-left:6px}
.kp-lib-consoles .kp-lb-bt small{display:none}.kp-lib-consoles .kp-lb-bar .kp-cchips{gap:5px}.kp-lib-consoles .kp-lb-bar .kp-cchip{gap:5px;padding-right:8px}
.kp-lb-bar .kp-cchip i{font-family:"Kumo Nunito",sans-serif;font-weight:700;font-size:13px;opacity:.62}.kp-lb-bar .kp-cchip.gpfocus i{opacity:.9}
html[data-kumo-theme=dark] .kp-lb-bar .kp-cchip:not(.kp-on,.gpfocus){background:var(--lb-card);border-color:var(--lb-line);box-shadow:none}
.kp-lb-bar .kp-cchip.kp-on:not(.gpfocus){background:var(--ink);border-color:var(--ink)}
.kp-lb-bar .kp-cchip.gpfocus{background:var(--k-focus-bg);border-color:#fff;box-shadow:0 0 0 3px var(--k-focus-ring),0 8px 16px rgba(123,92,255,.38)}
.kp-lb-bt{flex:none;display:inline-flex;align-items:center;gap:8px;padding:0 10px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14.5px;line-height:1;color:var(--ink);white-space:nowrap;cursor:pointer;
  transition:transform .24s cubic-bezier(.2,.8,.2,1),box-shadow .24s,background-color .2s,color .2s,border-color .18s}
.kp-lb-bt small{font-family:"Kumo Nunito",sans-serif;font-weight:700;font-size:13px;color:var(--muted)}
.kp-lb-quiet{color:var(--lb-soft)}
.kp-lb-bt.gpfocus{background:var(--k-focus-bg);color:#fff;border-color:#fff;transform:scale(1.04);box-shadow:0 0 0 3px var(--k-focus-ring),0 8px 18px rgba(75,47,214,.35)}
.kp-lb-bt.gpfocus small{color:#fff}
.kp-lb-meta{flex:none;font-size:14px;font-weight:700;color:var(--muted);white-space:nowrap;margin-right:6px}
.kp-lb-sortm{width:min(460px,92vw);height:auto}
.kp-pickm-row.kp-lb-now:not(.gpfocus){border-color:#3FD07A}
/* Jaquettes : angles moins ronds, deux rangées entières au-dessus du bas de l'écran, sélection à la couleur de la rubrique */
.kp-page.kp-lib>.kp-grid-scroll{margin-top:-8px}
.kp-lib .kp-grid{gap:22px 24px}
.kp-lib .kp-grid .kp-game{gap:8px!important;border-radius:12px}
.kp-lib .kp-grid .kp-cover{border-radius:12px}
.kp-lib .kp-grid .kp-game:not(.gpfocus) .kp-cover{border-color:var(--lb-line)}
.kp-lib .kp-grid .kp-cap{height:27px;box-sizing:border-box;padding:0 8px;border-radius:9px;border:2px solid var(--lb-line);background:var(--lb-card);box-shadow:none;font-size:13.5px!important;line-height:23px!important}
.kp-lib .kp-grid .kp-cap::before{display:none}
.kp-lib .kp-grid .kp-game.gpfocus .kp-cover{transform:translateY(-1px);box-shadow:0 0 0 1px #fff,0 0 0 5px var(--c),0 12px 26px color-mix(in srgb,var(--c) 40%,transparent)}
.kp-lib .kp-grid .kp-game.gpfocus .kp-cap{background:var(--c);border-color:var(--c);color:#1B1433;transform:translateY(4px);box-shadow:none}
`;
