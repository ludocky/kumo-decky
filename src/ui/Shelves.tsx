// Haut de la bibliothèque en mode TV (maquette AW1) : les cinq rubriques en cartes de couleur, avec trois jaquettes en
// éventail, puis une seule rangée calée dessous (maquette BF1) : les filtres, le jeu sélectionné, le tri et la Vue Steam.
// Une collection reprend le même haut de page (maquette BA1) : ses voisines en cartes, à la couleur de la page Collections.
import { Focusable, ModalRoot } from "@decky/ui";
import { FC, ReactNode, useEffect, useRef, useState } from "react";
import { t, tn } from "../i18n";
import * as L from "../library";
import { Glyph } from "./glyphs";
import { IconId, KIcon } from "./iconset";
import { FIcon, SteamLogo } from "./FilterBar";
import { Marquee, Press, SegDigit } from "./Pages";
import { Ribbon } from "./Ribbon";
import { openModal } from "./Safe";

const ICONS: Record<L.Shelf, IconId> = { all: "filtre-tous", installed: "filtre-installes", nonsteam: "filtre-hors-steam", favorite: "favori", consoles: "filtre-consoles" };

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

// Plus de cinq cartes : ruban sans fin, la carte ouverte au milieu. Les jaquettes ne sont cherchées que près de l'écran.
const TILES = 5;
export interface Tile { id: string; label: string; say?: string; icon: IconId; cls: string; count: number; covers: string[] | (() => string[]) }
export const Tiles: FC<{ tiles: Tile[]; on: string; onPick: (id: string) => void; step?: (dir: -1 | 1) => void; down?: (id: string, page: Element) => boolean }> = ({ tiles, on, onPick, step, down }) => {
  const root = useRef<HTMLDivElement>(null);
  const n = tiles.length;
  const [mid, setMid] = useState(() => Math.max(0, tiles.findIndex((x) => x.id === on)));
  const near = (i: number) => n <= TILES || Math.min((i - mid + n) % n, (mid - i + n) % n) <= TILES;
  return (
    <Focusable ref={root} className={`kp-lb-tiles${n > TILES ? " kp-lb-many" : ""}`} flow-children="row" noFocusRing>
      {step && <Glyph b="lt" cls="kp-gl kp-trig" onClick={() => step(-1)} />}
      <Ribbon className="kp-lb-rb" active={on} center loop onMid={setMid} items={tiles.map(({ id, label, say, icon, cls, count, covers }, i) => ({
        id, el: (pad) => (
          <Press key={id} className={`kp-lb-tile ${cls}${on === id ? " kp-lb-on" : ""}`} preferred={on === id} pad={down ? { ...pad, onMoveDown: () => !!root.current?.parentElement && down(id, root.current.parentElement) } : pad} onPress={() => onPick(id)} label={`${say ?? label} · ${tn(count, "{n} jeu", "{n} jeux")}`}>
            <span className={`kp-lb-sq${icon === "favori" ? " kp-lb-heart" : ""}`}><KIcon n={icon} size={24} /></span>
            <span className="kp-lb-tx">
              <Marquee className="kp-lb-name" text={label} />
              <span className="kp-lb-count"><Num n={count} />{tn(count, "jeu", "jeux")}</span>
            </span>
            <Fan covers={!near(i) ? [] : typeof covers === "function" ? covers() : covers} />
          </Press>
        ),
      }))} />
      {step && <Glyph b="rt" cls="kp-gl kp-trig" onClick={() => step(1)} />}
    </Focusable>
  );
};

// Consoles en ruban : la manette y tourne en rond, le tri s'atteint donc par le bas de la carte Consoles, juste au-dessus.
const downToSort = (id: string, page: Element): boolean => {
  const bt = id === "consoles" && page.querySelector(".kp-fs-cons>.kp-rb[data-rb]") ? page.querySelector<HTMLElement>(".kp-lb-wide>.kp-lb-os .kp-lb-bt") : null;
  bt?.focus();
  return !!bt;
};
export const ShelfTiles: FC<{ shelves: [L.Shelf, string][]; on: L.Shelf; info: Record<L.Shelf, L.ShelfInfo>; onPick: (s: L.Shelf) => void; step: (dir: -1 | 1) => void }> = ({ shelves, on, info, onPick, step }) => (
  <Tiles on={on} onPick={(k) => onPick(k as L.Shelf)} step={step} down={downToSort}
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

// Nom court du tri dans la barre (la fenêtre garde le nom entier).
const sortName = (sorts: [L.Sort, string][], sort: L.Sort) => (sort === "installed" ? t("Installés") : sorts.find(([k]) => k === sort)?.[1]);
// La barre suit les cinq cartes du dessus : filtres sous les trois premières, carrés sous la 4e, tri sous la 5e.
// Consoles : leur barre va jusqu'à la 4e (« wide »).
export const ShelfBar: FC<{ back?: ReactNode; chips?: ReactNode; meta?: ReactNode; wide?: boolean; sorts: [L.Sort, string][]; sort: L.Sort; setSort: (s: L.Sort) => void; onSteam?: () => void }> = ({ back, chips, meta, wide, sorts, sort, setSort, onSteam }) => {
  const root = useRef<HTMLDivElement>(null);
  const toFirst = () => { const f = wide && !root.current?.querySelector(".kp-rb[data-rb]") ? root.current?.querySelector<HTMLElement>(".kp-ff") : null; f?.focus(); return !!f; };
  return (
  <Focusable ref={root} className={`kp-lb-bar${wide ? " kp-lb-wide" : ""}`} flow-children="row" noFocusRing>
    <div className="kp-lb-z">{back && <div className="kp-lb-os">{back}</div>}{chips}</div>
    {!wide && (meta ?? <span />)}
    <div className="kp-lb-os">
      <Press className="kp-lb-bt" label={`${t("Trier les jeux")} · ${sorts.find(([k]) => k === sort)?.[1] ?? ""}`} onPress={() => openModal("fenêtre tri de la bibliothèque", (close) => <SortModal sorts={sorts} sort={sort} onPick={setSort} onClose={close} />)}>
        <FIcon n="tri" />{sortName(sorts, sort)}<KIcon n="chevron-bas" size={16} />
      </Press>
      {onSteam && <Press className="kp-lb-bt" onPress={onSteam} pad={{ onMoveRight: toFirst }}><SteamLogo />{t("Vue Steam")}</Press>}
    </div>
  </Focusable>
  );
};

export const LB_CSS = `
.kp-lib{--lb-card:#fff;--lb-line:#D9D0F0}
html[data-kumo-theme=dark] .kp-lib{--lb-card:#231D3D;--lb-line:#352C5C}
/* --c : couleur de la rubrique ; --ct : la même, lisible sur la carte ; --cf : sa teinte foncée */
.kp-lib,.kp-lb-all{--c:#5BA8FF;--ct:#1F62C9;--cf:#1F62C9}
.kp-lib-installed,.kp-lb-installed{--c:#4FD88A;--ct:#137A43;--cf:#137A43}
.kp-lib-nonsteam,.kp-lb-nonsteam{--c:#FF9A56;--ct:#B34A0C;--cf:#B34A0C}
.kp-lib-favorite,.kp-lb-favorite{--c:#FF6FAE;--ct:#C2256B;--cf:#C2256B}
.kp-lib-consoles,.kp-lb-consoles{--c:#3FD6CB;--ct:#0B7B74;--cf:#0B7B74}
/* Collections : les six couleurs de la page Collections, violet et rose éclaircis pour le texte foncé */
.kp-lib-c0,.kp-lb-c0{--c:#FFC531;--ct:#8A5A00;--cf:#8A5A00}
.kp-lib-c1,.kp-lb-c1{--c:#A48AFF;--ct:#5B36D6;--cf:#5B36D6}
.kp-lib-c2,.kp-lb-c2{--c:#34C3EE;--ct:#0A6A8C;--cf:#0A6A8C}
.kp-lib-c3,.kp-lb-c3{--c:#3FD07A;--ct:#137A43;--cf:#137A43}
.kp-lib-c4,.kp-lb-c4{--c:#FF6B9F;--ct:#BF1F60;--cf:#BF1F60}
.kp-lib-c5,.kp-lb-c5{--c:#FF9A4D;--ct:#A9480A;--cf:#A9480A}
.kp-lb-tiles,.kp-lb-bar{flex:none;align-items:center;padding:8px;margin:-8px;--g:12px}
.kp-lb-tiles{display:flex;gap:var(--g)}
/* Ruban : --g d'air de chaque côté pour le cadre de la sélection ; il se ferme là où commence la carte d'après */
.kp-rb{position:relative;display:flex;align-items:center;box-sizing:border-box}
.kp-lb-rb{flex:1 1 0;min-width:0;gap:var(--g);padding:10px var(--g) 36px;margin:-10px calc(-1*var(--g)) -36px;pointer-events:none}
.kp-lb-rb>*{pointer-events:auto}
.kp-rb[data-rb]{overflow-x:clip}
.kp-lb-rb.kp-rb[data-rb]{-webkit-mask-image:linear-gradient(90deg,transparent,#000 var(--g),#000 calc(100% - var(--g)),transparent);mask-image:linear-gradient(90deg,transparent,#000 var(--g),#000 calc(100% - var(--g)),transparent)}
.kp-lb-tile{flex:1 1 0;min-width:0;height:74px;box-sizing:border-box;display:flex;align-items:center;gap:9px;padding:0 13px 0 10px;border-radius:14px;overflow:hidden;cursor:pointer;
  background:color-mix(in srgb,var(--c) 11%,var(--lb-card));border:3px solid color-mix(in srgb,var(--c) 32%,var(--lb-card));
  transition:transform .24s cubic-bezier(.2,.8,.2,1),box-shadow .24s,border-color .18s,background-color .2s,translate .36s cubic-bezier(.2,.8,.2,1)}
.kp-lb-many .kp-lb-tile{flex:0 0 calc((100% - 4*var(--g))/5)}
html[data-kumo-theme=dark] :is(.kp-lb-tile,.kp-lb-bar){--ct:var(--c)}
html[data-kumo-theme=dark] .kp-lb-c1{--ct:#B7A2FF}html[data-kumo-theme=dark] .kp-lb-c4{--ct:#FF7FAD}
html[data-kumo-theme=dark] .kp-lib-c1 .kp-lb-bar{--ct:#B7A2FF}html[data-kumo-theme=dark] .kp-lib-c4 .kp-lb-bar{--ct:#FF7FAD}
.kp-lib-coll .kp-lb-tile{max-width:460px}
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
.kp-lb-on .kp-lb-sq{background:rgba(255,255,255,.42)}.kp-lb-on .kp-lb-heart{color:var(--cf)} /* cœur : trait foncé de la rubrique, jamais noir */
.kp-lb-on .kp-lb-name{color:#1B1433}.kp-lb-on .kp-lb-count{color:rgba(27,20,51,.86)}
.kp-lb-tile.gpfocus{transform:translateY(-2px);border-color:#fff;box-shadow:0 0 0 4px var(--k-focus-ring),0 14px 28px color-mix(in srgb,var(--c) 34%,transparent)}
@media (max-width:1400px){.kp-lb-tiles,.kp-lb-bar{--g:8px}.kp-lb-tile{gap:7px;padding:0 9px 0 7px}.kp-lb-sq{width:34px;height:34px}.kp-lb-name{font-size:16px}.kp-lb-fan{width:50px;margin-left:2px}.kp-lb-fan img:nth-child(3){display:none}}
/* Rangée unique (BF1), sur les mêmes cinq colonnes que les cartes : touche LT (28) + écart de chaque côté */
.kp-lb-bar{position:relative;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:var(--g)}
.kp-lb-tiles:has(.kp-trig)+.kp-lb-bar{padding-left:calc(36px + var(--g));padding-right:calc(36px + var(--g))}
.kp-lb-z{grid-column:span 3;min-width:0;display:flex;gap:var(--g)}.kp-lb-wide .kp-lb-z{grid-column:span 4}
.kp-fs,.kp-lb-os{--bg:color-mix(in srgb,var(--c) 11%,var(--lb-card));--tr:var(--bg);height:46px;box-sizing:border-box;border-radius:14px;background:var(--bg);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--c) 32%,var(--lb-card))}
.kp-fs{flex:1 1 0;min-width:0}
.kp-lb-os{display:flex;align-items:center;gap:5px;padding:4px}.kp-lb-z .kp-lb-os{flex:none}
.kp-fs-in{gap:5px;margin:-8px;padding:12px;height:62px;box-sizing:border-box}
.kp-fs-in.kp-rb[data-rb]{-webkit-mask-image:linear-gradient(90deg,transparent 10px,#000 34px,#000 calc(100% - 34px),transparent calc(100% - 10px));mask-image:linear-gradient(90deg,transparent 10px,#000 34px,#000 calc(100% - 34px),transparent calc(100% - 10px))}
.kp-ff,.kp-lb-bt{position:relative;display:inline-flex;align-items:center;justify-content:center;height:38px;box-sizing:border-box;border-radius:10px;white-space:nowrap;cursor:pointer;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15px;line-height:18px;
  transition:background-color .2s,color .2s,box-shadow .2s,translate .36s cubic-bezier(.2,.8,.2,1)}
.kp-ff{flex:1 0 auto;max-width:270px;gap:7px;padding:0 13px;color:var(--ink)}
.kp-ff b{font-weight:600}
.kp-fi{flex:none}.kp-ff .kp-fi{color:var(--ct)}
.kp-ff em{min-width:25px;height:25px;box-sizing:border-box;padding:1px 4px 0;border-radius:13px;font:900 13px/24px "Kumo Nunito",sans-serif;text-align:center;background:color-mix(in srgb,var(--c) 26%,var(--lb-card));transition:background-color .2s}
.kp-lb-z:has(>.kp-lb-os) .kp-ff{padding:0 5px} /* la place qui reste est partagée entre les filtres */
:is(.kp-ff+.kp-ff,.kp-rb[data-rb]>.kp-ff,.kp-lb-bt+.kp-lb-bt)::before{content:"";position:absolute;left:-3.5px;top:10px;bottom:10px;width:2px;border-radius:2px;background:color-mix(in srgb,var(--c) 30%,var(--lb-card));transition:opacity .2s}
.kp-ff:is(.kp-on,.gpfocus)::before,.kp-ff:is(.kp-on,.gpfocus)+.kp-ff::before,.kp-lb-bt.gpfocus::before,.kp-lb-bt.gpfocus+.kp-lb-bt::before{opacity:0}
.kp-ff.kp-on{--tr:var(--c);background:var(--c);color:#1B1433}.kp-ff.kp-on .kp-fi{color:#1B1433}.kp-ff.kp-on .kp-fi:has(.jq){color:var(--cf)}.kp-ff.kp-on em{background:rgba(255,255,255,.45)}
.kp-fs-cons .kp-fs-in{gap:3px}.kp-fs-cons .kp-ff{gap:4px;padding:0 5px;font-size:13.5px}.kp-fs-cons .kp-ff:first-child{padding:0 9px}
.kp-fs-cons .kp-ff em{min-width:22px;height:22px;padding:1px 3px 0;font-size:12.5px;line-height:21px}.kp-fs-cons .kp-ff::before{left:-2.5px!important}
.kp-lb-bt{flex:1 1 auto;gap:6px;padding:0 7px;color:var(--ct)}.kp-lb-z .kp-lb-bt{gap:8px;padding:0 13px}
.kp-ff.gpfocus,.kp-lb-bt.gpfocus{--tr:var(--k-focus-bg);background:var(--k-focus-bg);color:#fff;box-shadow:0 0 0 2px #fff,0 0 0 5px var(--k-focus-ring);z-index:2}
.kp-ff.gpfocus .kp-fi,.kp-ff.kp-on.gpfocus .kp-fi:has(.jq){color:#fff}.kp-ff.gpfocus em{background:rgba(255,255,255,.24);color:#fff}
/* Cinq carrés d'infos, exactement sous la 4e carte */
.kp-lb-cas{display:flex;justify-content:space-between;gap:4px;min-width:0}
.kp-sq{--sf:var(--sd);flex:0 1 46px;min-width:0;height:46px;box-sizing:border-box;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-style:normal;color:var(--sf);
  background:color-mix(in srgb,var(--sc) 14%,var(--lb-card));box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--sc) 34%,var(--lb-card))}
html[data-kumo-theme=dark] .kp-sq{--sf:var(--sc)}
.kp-sq b{font:900 12px/14px "Kumo Nunito",sans-serif;white-space:nowrap}.kp-sq-lg b{font-size:10.5px}
.kp-sq-o{--sc:#5BA8FF;--sd:#1F62C9}.kp-sq-e{--sc:#4FD88A;--sd:#137A43}.kp-sq-n{--sc:#FF7F6E;--sd:#B5331F}.kp-sq-t{--sc:#FFC531;--sd:#8A5A00}.kp-sq-d{--sc:#A48AFF;--sd:#5B36D6}.kp-sq-p{--sc:#FF9A56;--sd:#B34A0C}
.kp-sq-e .ki{stroke-width:3.2}
@media (max-width:1400px){.kp-ff{gap:5px;padding:0 7px;font-size:14px}.kp-lb-z:has(>.kp-lb-os) .kp-ff{padding:0 3px}.kp-lb-bt{gap:4px;padding:0 4px;font-size:13.5px}.kp-lb-z .kp-lb-bt{gap:5px;padding:0 8px}.kp-sq b{font-size:11px}.kp-sq-lg b{font-size:9.5px}}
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
