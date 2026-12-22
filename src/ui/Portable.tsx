// Style « Portable » (maquette B, grande vitrine) : accueil et bibliothèque dessinés pour le petit écran du
// Deck en mode Jeu (~854×533 px), à la place de la réduction des pages. Rubriques dans le bandeau, grande
// vitrine du jeu à reprendre, grosses jaquettes ; A lance le jeu, Y ouvre sa fiche, ≡ ses options.
import { Focusable } from "@decky/ui";
import { FC, memo, ReactNode, useEffect, useRef, useState } from "react";
import * as L from "../library";
import * as S from "../steam";
import { useLogoTone } from "../logotone";
import { t, tn } from "../i18n";
import * as I from "./icons";
import { Glyph } from "./glyphs";
import { openGame, Page, Press, ROUTE_COLLECTIONS } from "./Pages";

const SHORTCUT_TYPE = 1073741824;
const verified = (g: L.Game) =>
  g.raw?.app_type !== SHORTCUT_TYPE && ((Number(g.raw?.steam_hw_compat_category_packed) || 0) & 3) === 3;
const Check: FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 12.5l4 4 8-9" /></svg>
);

// Tant qu'une page Portable est affichée, la fenêtre le sait (heure de Steam visible, barre recalée).
function usePortableDoc(ref: { current: HTMLElement | null }) {
  useEffect(() => {
    const html = ref.current?.ownerDocument?.documentElement;
    if (!html) return;
    html.setAttribute("data-kumo-portable", "");
    return () => html.removeAttribute("data-kumo-portable");
  }, []);
}

// Bandeau : logo et rubriques à gauche ; les icônes de Steam (loupe, batterie, profil…) se posent à droite.
type Sec = "accueil" | "bibliotheque";
const PBand: FC<{ on: Sec }> = ({ on }) => {
  const ref = useRef<HTMLDivElement>(null);
  usePortableDoc(ref);
  return (
    <div className="kp-band kp-pband" ref={ref}>
      <span className="kp-pband-logo" role="img" aria-label="Kumo"><I.KumoMark size={26} /></span>
      <Focusable className="kp-ptabs" flow-children="row" noFocusRing>
        <Press className={`kp-ptab ${on === "accueil" ? "kp-on" : ""}`} onPress={() => S.navigate("/library/home")}>{t("Accueil")}</Press>
        <Press className={`kp-ptab ${on === "bibliotheque" ? "kp-on" : ""}`} onPress={() => S.navigate("/library")}>{t("Bibliothèque")}</Press>
        <Press className="kp-ptab" onPress={() => S.navigate(ROUTE_COLLECTIONS)}>{t("Collections")}</Press>
        <Press className="kp-ptab" onPress={() => S.navigate("/steamweb")}>{t("Magasin")}</Press>
      </Focusable>
    </div>
  );
};

// Jaquette Portable : A lance le jeu ; dans la grille, le jeu choisi montre son nom et sa compatibilité Deck.
const PCoverInner: FC<{ g: L.Game; info?: boolean; autoFocus?: boolean; onFocus?: () => void }> = ({ g, info, autoFocus, onFocus }) => {
  const [broken, setBroken] = useState(false);
  const src = L.verticalImage(g);
  return (
    <Press className="kp-pcover" label={g.name} onPress={() => L.playGame(g)} onFocus={onFocus} autoFocus={autoFocus}
      onMenu={(e) => S.openKumoGameMenu(g.appid, e?.currentTarget)}>
      {src && !broken ? <img src={src} alt="" onError={() => setBroken(true)} /> : <span className="kp-pcover-name">{g.name}</span>}
      {info && verified(g) && <span className="kp-pdeck" role="img" aria-label={t("Vérifié Steam Deck")}><Check size={13} color="#fff" /></span>}
      {info && (
        <span className="kp-pcap">
          <b>{g.name}</b>
          <span>{L.playtimeText(g)}{g.installed ? ` · ${t("Installé")}` : ""}</span>
        </span>
      )}
    </Press>
  );
};
const PCover = memo(PCoverInner, (a, b) => a.g === b.g && a.autoFocus === b.autoFocus && a.info === b.info);

// Vitrine : le jeu à reprendre en grand, image coupée en biais, logo et boutons à droite.
const Vitrine: FC<{ g: L.Game }> = ({ g }) => {
  const [heroBroken, setHeroBroken] = useState(false);
  const [logoBroken, setLogoBroken] = useState(false);
  useEffect(() => { setHeroBroken(false); setLogoBroken(false); }, [g.appid]);
  const hero = L.heroImage(g);
  const logo = L.logoImage(g);
  const tone = useLogoTone(logo && !logoBroken ? logo : null);
  const menuRef = useRef<HTMLSpanElement>(null);
  const menu = () => S.openKumoGameMenu(g.appid, menuRef.current?.parentElement ?? undefined);
  return (
    <div className="kp-pvit">
      <div className="kp-pvit-pic">
        {hero && !heroBroken ? <img src={hero} alt="" onError={() => setHeroBroken(true)} /> : <div aria-hidden="true" />}
      </div>
      {verified(g) && <span className="kp-pvit-deck" role="img" aria-label={t("Vérifié Steam Deck")}><Check size={16} color="currentColor" /></span>}
      <Focusable className="kp-pvit-info" flow-children="column" noFocusRing>
        {logo && !logoBroken
          ? <img className={`kp-pvit-logo${tone ? ` kp-logo-${tone}` : ""}`} src={logo} alt={g.name} onError={() => setLogoBroken(true)} />
          : <h1 className="kp-pvit-title">{g.name}</h1>}
        <Focusable className="kp-pvit-act" flow-children="row" noFocusRing>
          <Press className="kp-pplay" onPress={() => L.playGame(g)} onMenu={menu} autoFocus><Glyph b="confirm" />{t("Jouer")}</Press>
          <Press className="kp-pmini" label={t("Fiche du jeu")} onPress={() => openGame(g.appid)} onMenu={menu}><I.IcSheet size={20} /></Press>
          <Press className="kp-pmini" label={t("Options du jeu")} onPress={menu} onMenu={menu}><span ref={menuRef} style={{ display: "contents" }}><I.IcGear size={20} /></span></Press>
        </Focusable>
      </Focusable>
    </div>
  );
};

export const PortableHome: FC = () => {
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 5000); return () => clearInterval(id); }, []);
  const recent = L.recentGames(14);
  const last = recent[0];
  const rest = recent.slice(1);
  const sel = useRef<number | null>(null);
  const fiche = () => { const id = sel.current ?? last?.appid; if (id) openGame(id); };
  return (
    <Page section="accueil" fixed className="kp-portable kp-phome" top={last ? { label: t("Fiche du jeu"), run: fiche } : undefined}>
      <PBand on="accueil" />
      {last ? <Vitrine g={last} /> : <div className="kp-card kp-empty">{t("Aucun jeu lancé récemment")}</div>}
      {rest.length > 0 && <div className="kp-psep" role="separator" />}
      {rest.length > 0 && (
        <Focusable className="kp-row kp-prow" flow-children="row" noFocusRing onFocusCapture={() => undefined}>
          {rest.map((g) => <PCover key={g.appid} g={g} onFocus={() => { sel.current = g.appid; }} />)}
        </Focusable>
      )}
    </Page>
  );
};

// Bibliothèque : filtres en boutons ronds de couleur (et le nombre de jeux dessous), grille de 4 grandes jaquettes.
const SORT_NEXT: Record<L.Sort, L.Sort> = { alpha: "recent", recent: "installed", installed: "alpha" };
const SORT_LABEL: Record<L.Sort, string> = { alpha: "A → Z", recent: t("Récents"), installed: t("Installés") };
const FILTERS: { k: L.Shelf; cls: string; label: string; icon: ReactNode }[] = [
  { k: "all", cls: "kp-pf-yellow", label: t("Tous les jeux"), icon: (
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24"><rect x="3" y="5" width="10" height="14" rx="3.2" transform="rotate(-14 8 12)" fill="#3A2600" fillOpacity=".35" /><rect x="10" y="4" width="11" height="15.5" rx="3.4" fill="#3A2600" /><path d="M15.5 8.2l1 2.1 2.2.3-1.6 1.6.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.6 2.2-.3z" fill="#FFC531" /></svg>
  ) },
  { k: "installed", cls: "kp-pf-green", label: t("Installés"), icon: (
    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24"><path d="M12 3v7" stroke="#14301F" strokeWidth="3.2" strokeLinecap="round" /><path d="M7.8 9.4h8.4L12 14.2z" fill="#14301F" stroke="#14301F" strokeWidth="1.6" strokeLinejoin="round" /><path d="M3 14.5h4.6l1.6 2.6h5.6l1.6-2.6H21v3.4a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#14301F" /></svg>
  ) },
  { k: "nonsteam", cls: "kp-pf-cyan", label: t("Hors Steam"), icon: (
    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24"><path d="M3.5 8.8a1.6 1.6 0 0 1 1.6-1.6h3.6a2.6 2.6 0 1 1 5.2 0h2.6a1.6 1.6 0 0 1 1.6 1.6v2.5a2.6 2.6 0 1 1 0 5.2v2.6a1.6 1.6 0 0 1-1.6 1.6H5.1a1.6 1.6 0 0 1-1.6-1.6z" fill="#08303D" /><path d="M6.4 10.2a1.6 1.6 0 0 1 1.4-1" fill="none" stroke="#34C3EE" strokeWidth="1.6" strokeLinecap="round" /></svg>
  ) },
  { k: "favorite", cls: "kp-pf-pink", label: t("Favoris"), icon: (
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24"><path d="M12 20.5c-.4 0-8.8-4.9-8.8-10.8A4.7 4.7 0 0 1 12 7.2a4.7 4.7 0 0 1 8.8 2.5c0 5.9-8.4 10.8-8.8 10.8z" fill="#fff" /><path d="M6.6 10a2.2 2.2 0 0 1 2-2" fill="none" stroke="#E8407F" strokeWidth="1.8" strokeLinecap="round" /></svg>
  ) },
];
const SortIcon = () => (
  <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24"><rect x="2.5" y="4.5" width="11" height="3.4" rx="1.7" fill="#3D1A00" /><rect x="2.5" y="10.3" width="8" height="3.4" rx="1.7" fill="#3D1A00" fillOpacity=".7" /><rect x="2.5" y="16.1" width="5" height="3.4" rx="1.7" fill="#3D1A00" fillOpacity=".45" /><path d="M18 4.5v10" stroke="#3D1A00" strokeWidth="2.8" strokeLinecap="round" /><path d="M14.4 14.2h7.2l-3 4.6a.7.7 0 0 1-1.2 0z" fill="#3D1A00" stroke="#3D1A00" strokeWidth="1.4" strokeLinejoin="round" /></svg>
);

export const PortableLibrary: FC<{ games: L.Game[]; shelf: L.Shelf; setShelf: (s: L.Shelf) => void; sort: L.Sort; setSort: (s: L.Sort) => void }> = ({ games, shelf, setShelf, sort, setSort }) => {
  const [limit, setLimit] = useState(120);
  const limitRef = useRef(limit);
  limitRef.current = limit;
  useEffect(() => { setLimit(120); }, [sort, shelf]);
  const shown = games.slice(0, limit);
  const sel = useRef<number | null>(null);
  const fiche = () => { const id = sel.current ?? shown[0]?.appid; if (id) openGame(id); };
  return (
    <Page underHeader fixed section="bibliotheque" className="kp-portable kp-plibpage" top={shown.length ? { label: t("Fiche du jeu"), run: fiche } : undefined}>
      <PBand on="bibliotheque" />
      <div className="kp-plib">
        <Focusable className="kp-prail" flow-children="column" noFocusRing>
          {FILTERS.map((f) => (
            <Press key={f.k} className={`kp-pfilter ${f.cls} ${shelf === f.k ? "kp-on" : ""}`} label={f.label} onPress={() => setShelf(f.k)}>{f.icon}</Press>
          ))}
          <Press className="kp-pfilter kp-pf-orange" label={t("Trier : {s}", { s: SORT_LABEL[sort] })} onPress={() => setSort(SORT_NEXT[sort])}><SortIcon /></Press>
          <span className="kp-pcount"><b>{games.length}</b><span>{tn(games.length, "jeu", "jeux")}</span></span>
        </Focusable>
        {shown.length === 0 ? <div className="kp-card kp-empty" style={{ flex: 1 }}>{t("Aucun jeu ici")}</div> : (
          <Focusable className="kp-grid-scroll kp-pgrid-scroll" flow-children="column" noFocusRing>
            <Focusable className="kp-pgrid" flow-children="grid" noFocusRing>
              {shown.map((x, i) => (
                <PCover key={x.appid} g={x} info autoFocus={i === 0}
                  onFocus={() => { sel.current = x.appid; const l = limitRef.current; if (i > l - 30 && l < games.length) setLimit(l + 120); }} />
              ))}
            </Focusable>
          </Focusable>
        )}
      </div>
    </Page>
  );
};

export const PORTABLE_CSS = `
/* Pages Portable : dessinées pour le petit écran, donc jamais réduites. */
html[data-kumo-compact] .kp-page.kp-portable{zoom:1}
.kp-page.kp-portable{--pv-card:#fff;--pv-edge:#fff;padding:0 0 40px!important;gap:0!important;scroll-padding:0}
html[data-kumo-theme=dark] .kp-page.kp-portable{--pv-card:#231D3D;--pv-edge:#2D2650}
html[data-kumo-portable] [data-kumo-hdr=time]{visibility:visible!important}
html[data-kumo-portable] [data-kumo-hdr=bar]{transform:translateY(2px)}
.kp-page.kp-portable>.kp-pband{position:relative;top:0;margin:0;height:44px;padding:0 18px;gap:8px;border-radius:0 0 18px 18px}
.kp-pband-logo{display:flex;position:relative;z-index:1;margin-right:4px}
.kp-ptabs{display:flex;align-items:center;gap:6px;position:relative;z-index:1}
.kp-ptab{height:28px;padding:0 10px;border-radius:999px;color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13.5px;display:flex;align-items:center;white-space:nowrap;transition:background .15s,transform .15s}
.kp-ptab.kp-on{background:#fff;color:#2A1F3D;padding:0 12px}
.kp-ptab.gpfocus{background:rgba(255,255,255,.28);transform:scale(1.06)}
.kp-ptab.kp-on.gpfocus{background:#fff;box-shadow:0 0 0 3px #7B5CFF,0 6px 14px rgba(123,92,255,.45)}
/* Vitrine */
.kp-pvit{margin:12px 24px 0;height:200px;flex:none;position:relative;border-radius:22px;border:4px solid var(--pv-edge);overflow:hidden;background:var(--pv-card);box-sizing:border-box}
.kp-pvit-pic{position:absolute;left:0;top:0;bottom:0;width:58%;clip-path:polygon(0 0,100% 0,72% 100%,0 100%)}
.kp-pvit-pic>*{display:block;width:100%;height:100%;object-fit:cover;object-position:64% 50%;background:linear-gradient(150deg,#3B2A7A,#E36C8E 65%,#FFB37A)}
.kp-pvit-deck{position:absolute;z-index:2;left:12px;top:12px;width:28px;height:28px;border-radius:50%;background:#2A1F3D;color:#fff;box-shadow:0 0 0 3px #fff;display:flex;align-items:center;justify-content:center}
html[data-kumo-theme=dark] .kp-pvit-deck{background:#EEEAFB;color:#231D3D;box-shadow:0 0 0 3px #231D3D}
.kp-pvit-info{position:absolute;right:0;top:0;bottom:0;width:48%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;z-index:1}
.kp-pvit-logo{display:block;max-width:88%;max-height:100px;width:auto;height:auto;object-fit:contain}
html:not([data-kumo-theme=dark]) .kp-pvit-logo.kp-logo-light{filter:drop-shadow(0 0 1px rgba(42,31,61,.95)) drop-shadow(0 0 1px rgba(42,31,61,.95)) drop-shadow(0 3px 8px rgba(42,31,61,.35))}
html[data-kumo-theme=dark] .kp-pvit-logo.kp-logo-dark{filter:drop-shadow(0 0 1px rgba(238,234,251,.9)) drop-shadow(0 0 1px rgba(238,234,251,.9)) drop-shadow(0 3px 8px rgba(0,0,0,.4))}
.kp-pvit-title{margin:0;padding:0 14px;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:28px;line-height:32px;text-align:center;color:var(--ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kp-pvit-act{display:flex;align-items:center;gap:10px;padding:6px;margin:-6px}
.kp-pplay{height:42px;box-sizing:border-box;padding:0 20px 0 8px;border-radius:999px;background:#17A352;color:#fff;display:flex;align-items:center;gap:9px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:17px;transition:transform .15s,box-shadow .15s}
.kp-pmini{width:42px;height:42px;box-sizing:border-box;border-radius:50%;border:2px solid color-mix(in srgb,var(--ink) 25%,transparent);color:var(--ink);display:flex;align-items:center;justify-content:center;transition:transform .15s,box-shadow .15s}
:is(.kp-pplay,.kp-pmini).gpfocus{box-shadow:0 0 0 4px #7B5CFF,0 8px 18px rgba(123,92,255,.45);transform:scale(1.05)}
.kp-pmini.gpfocus{background:#7B5CFF;border-color:#7B5CFF;color:#fff}
/* Séparateur et rangée des jeux récents */
.kp-psep{margin:14px 24px 0;height:1px;flex:none;background:color-mix(in srgb,var(--ink) 14%,transparent)}
.kp-page .kp-prow{display:flex;gap:12px;padding:14px 24px 12px!important;margin:0!important;overflow-x:auto;scrollbar-width:none}
.kp-prow::-webkit-scrollbar{display:none}
.kp-prow>.kp-pcover{flex:none;width:calc((100vw - 108px) / 6);border-radius:16px}
/* Jaquettes */
.kp-pcover{position:relative;display:block;aspect-ratio:2/3;border-radius:20px;border:3px solid var(--pv-edge);overflow:hidden;box-sizing:border-box;background:linear-gradient(150deg,#3B2A7A,#E36C8E 65%,#FFB37A);transition:transform .15s,box-shadow .15s}
.kp-pcover>img{display:block;width:100%;height:100%;object-fit:cover}
.kp-pcover-name{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px;text-align:center;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;color:#fff}
.kp-pcover.gpfocus{border:4px solid #fff;box-shadow:0 0 0 4px #7B5CFF,0 12px 26px rgba(123,92,255,.45)}
.kp-pcover::after{content:"";position:absolute;top:-10%;bottom:-10%;left:0;width:60%;z-index:3;pointer-events:none;opacity:0;
  background:linear-gradient(105deg,transparent 0%,rgba(255,255,255,.12) 32%,rgba(255,255,255,.42) 50%,rgba(255,255,255,.12) 68%,transparent 100%);transform:translate3d(-110%,0,0)}
.kp-pcover.gpfocus::after{animation:kp-shine .95s cubic-bezier(.4,0,.2,1) .1s 1 both}
.kp-pdeck{position:absolute;z-index:2;left:8px;top:8px;width:22px;height:22px;border-radius:50%;background:#17A352;display:none;align-items:center;justify-content:center}
.kp-pcap{position:absolute;z-index:2;left:0;right:0;bottom:0;padding:8px 10px 9px;background:rgba(12,9,24,.9);display:none;flex-direction:column;gap:1px}
.kp-pcap b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:15px;line-height:19px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-pcap>span{font-size:11px;line-height:14px;color:#A9A1C6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-pcover.gpfocus :is(.kp-pdeck,.kp-pcap){display:flex}
/* Bibliothèque */
.kp-plib{display:flex;gap:16px;padding:12px 24px 0 16px;flex:1 1 0;min-height:0}
.kp-prail{width:64px;flex:none;display:flex;flex-direction:column;align-items:center;gap:14px;padding-top:6px}
.kp-pfilter{width:50px;height:50px;flex:none;box-sizing:border-box;border-radius:50%;border:3px solid var(--pv-edge);display:flex;align-items:center;justify-content:center;transition:transform .15s,box-shadow .15s}
.kp-pfilter.kp-on{border-color:#fff;box-shadow:0 0 0 3px #7B5CFF}
.kp-pfilter.gpfocus{box-shadow:0 0 0 3px #7B5CFF,0 8px 18px rgba(123,92,255,.45);transform:scale(1.08)}
.kp-pf-yellow{background:#FFC531}.kp-pf-green{background:#3FD07A}.kp-pf-cyan{background:#34C3EE}.kp-pf-pink{background:#E8407F}.kp-pf-orange{background:#FF9A4A}
.kp-pcount{display:flex;flex-direction:column;align-items:center;margin-top:2px}
.kp-pcount b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:18px;line-height:22px;color:var(--ink)}
.kp-pcount span{font-size:11.5px;line-height:15px;color:var(--muted)}
.kp-page .kp-pgrid-scroll{flex:1 1 0;min-width:0;overflow-y:auto;scrollbar-width:none;padding:8px 8px 16px;margin:-8px -8px 0}
.kp-pgrid-scroll::-webkit-scrollbar{display:none}
.kp-pgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
`;
