// Notices des jeux (TV, maquettes BE1 à BE4) : bouton de la fiche, fenêtre pour choisir, ajouter ou supprimer, téléchargement
// complet, et lecteur plein écran à deux pages.
import { openFilePicker } from "@decky/api";
import { Focusable, ModalRoot, useParams } from "@decky/ui";
import { FC, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { dec, pct, t, tn } from "../i18n";
import * as L from "../library";
import * as N from "../notices";
import * as S from "../steam";
import { emuInfo } from "../stores";
import { openModal } from "./Safe";
import { Glyph } from "./glyphs";
import { Page, Press } from "./Pages";
import { VIDEO_CSS } from "./Videos";

/* eslint-disable @typescript-eslint/no-explicit-any */
export const ROUTE_NOTICE = "/kumo/notice/:appid";
const openReader = (g: L.Game) => S.navigate(`/kumo/notice/${g.appid}`);

const soft = { fill: "currentColor", fillOpacity: ".22" };
const PATHS = {
  book: <><path {...soft} d="M12 6.600C9.800 4.900 6.800 4.500 3.500 4.800v13.400c3.300-.3 6.300.1 8.500 1.800 2.200-1.700 5.200-2.100 8.500-1.800V4.800C17.200 4.500 14.200 4.900 12 6.600z" /><path d="M12 6.600V20" /></>,
  dl: <path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 20h14" />,
  plus: <path d="M12 5v14M5 12h14" />,
  ok: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  no: <path d="M6 6l12 12M18 6 6 18" />,
  bin: <path d="M4 7h16M9 7V4.500h6V7M6 7l1 13h10l1-13" />,
  dir: <path {...soft} d="M3.500 7a2 2 0 0 1 2-2h4l2 2.500h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />,
  all: <><path {...soft} d="M4 8.500 12 4l8 4.500-8 4.500z" /><path d="M4 13l8 4.500 8-4.500" /></>,
};
const Ic: FC<{ n: keyof typeof PATHS; size: number; w?: number }> = ({ n, size, w = 2.5 }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">{PATHS[n]}</svg>
);
const num = (b: number) => dec(b / 1e6, b < 9.95e6 ? 1 : 0);
const mb = (b: number) => (b >= 1e9 ? t("{n} Go", { n: dec(b / 1e9) }) : t("{n} Mo", { n: num(Math.max(b, 1e5)) })).replace(/ /g, "\u00a0");
const ring = (part: number) => ({ "--p": `${Math.round(part * 100)}%` } as any);

// Région de ScreenScraper : sigle, langue, pays, et titre dans le lecteur.
const REGIONS: Record<string, [code: string, lang: string, where: string, title: string]> = {
  fr: ["FR", t("Français"), t("France"), t("Notice en français")], us: ["EN", t("Anglais"), t("États-Unis"), t("Notice en anglais")],
  uk: ["EN", t("Anglais"), t("Royaume-Uni"), t("Notice en anglais")], au: ["EN", t("Anglais"), t("Australie"), t("Notice en anglais")],
  eu: ["EU", t("Version européenne"), t("Europe"), t("Notice européenne")], wor: ["INT", t("Version internationale"), t("Monde"), t("Notice internationale")],
  de: ["DE", t("Allemand"), t("Allemagne"), t("Notice en allemand")], sp: ["ES", t("Espagnol"), t("Espagne"), t("Notice en espagnol")],
  it: ["IT", t("Italien"), t("Italie"), t("Notice en italien")], pt: ["PT", t("Portugais"), t("Portugal"), t("Notice en portugais")],
  br: ["PT", t("Portugais"), t("Brésil"), t("Notice en portugais")], nl: ["NL", t("Néerlandais"), t("Pays-Bas"), t("Notice en néerlandais")],
  jp: ["JP", t("Japonais"), t("Japon"), t("Notice en japonais")], kr: ["KR", t("Coréen"), t("Corée"), t("Notice en coréen")],
};
const region = (r = "") => REGIONS[r] ?? [r.slice(0, 3).toUpperCase() || "?", t("Autre langue"), r.toUpperCase(), t("Notice du jeu")];

const useNotes = () => {
  const [s, set] = useState(N.noteState());
  useEffect(() => { const f = () => set(N.noteState()); f(); return N.onNotes(f); }, []);
  return s;
};
const errorText = (e: string): string => (({
  place: t("Il n'y a plus assez de place sur le Deck."), effacer: t("La notice n'a pas pu être effacée."),
  format: t("Ce fichier ne peut pas servir de notice : il faut un PDF lisible, sans mot de passe."),
  outil: t("Il manque l'outil de SteamOS qui dessine les pages (pdftoppm)."),
  late: t("ScreenScraper met trop de temps à chercher ce jeu. Réessaie plus tard."),
  lent: t("Ce fichier met trop de temps à arriver. Copie-le d'abord sur le Deck."),
  notfound: t("Cette notice est introuvable ou abîmée chez ScreenScraper."),
  quota: t("Quota du jour atteint sur ScreenScraper. Réessaie demain."), quotako: t("Quota du jour atteint sur ScreenScraper. Réessaie demain."),
  closed: t("ScreenScraper est fermé pour le moment, réessaie plus tard."), login: t("Ton compte ScreenScraper est refusé : vérifie-le dans le menu Decky de Kumo."),
  nouser: t("Connecte ton compte ScreenScraper dans le menu Decky de Kumo."),
} as Record<string, string>)[e] ?? t("ScreenScraper ne répond pas. Vérifie la connexion."));

// ---------- Bouton rond de la fiche (BE1) ----------
// Pastille orange : à télécharger ; cercle qui se remplit : en cours ; sans pastille : prête ; « + » : aucune.
export const NoticeButton: FC<{ g: L.Game; ic: number }> = ({ g, ic }) => {
  const s = useNotes(), n = s.items[g.appid];
  useEffect(() => { N.lookNote(g); }, [g.appid, emuInfo(g.raw)?.id]);
  const cur = s.cur?.g.appid === g.appid ? s.cur : null, queued = s.waiting.includes(g.appid);
  const part = cur && cur.size > 0 ? Math.min(1, cur.got / cur.size) : 0, run = !!cur || queued;
  const press = () => {
    if (run) N.stopNote(g.appid);
    else if (n?.state === "ready") openReader(g);
    else if (n?.state === "found") { N.getNote(g); openReader(g); }
    else openNotice(g);
  };
  const act = run ? t("Arrêter") : n?.state === "ready" ? t("Lire la notice") : n?.state === "found" ? t("Télécharger la notice") : t("Ajouter une notice");
  return (
    <Press className="kp-cine-rb kp-nt-rb" label={t("Notice")} okLabel={act} onPress={press}
      pad={{ onSecondaryButton: () => openNotice(g), onSecondaryActionDescription: t("Gérer la notice") }}>
      <style>{BUTTON_CSS}</style>
      <span className="kp-cine-rb-c" style={{ color: "#FF9A4D" }}>
        {run ? <><em>{cur ? pct(part) : "…"}</em><u className="kp-nt-ring" style={ring(part)} /></> : <Ic n="book" size={ic} />}
        {!run && n?.state === "found" && <u className="kp-nt-bdg"><Ic n="dl" size={13} w={3.4} /></u>}
        {!run && n?.state === "none" && <u className="kp-nt-bdg kp-nt-add"><Ic n="plus" size={13} w={3.6} /></u>}
      </span>
      <span className="kp-cine-rb-l">{t("Notice")}</span>
    </Press>
  );
};

// ---------- Fenêtre « Notice du jeu » (BE2) ----------
const Win: FC<{ cls?: string; close: () => void; children: ReactNode }> = ({ cls = "", close, children }) => (
  <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-dice-modal kp-vw-modal">
    <style>{VIDEO_CSS + WIN_CSS}</style>
    <Focusable className={`kp-hunt kp-vw ${cls}`} flow-children="column" noFocusRing>{children}</Focusable>
  </ModalRoot>
);
const Head: FC<{ icon: keyof typeof PATHS; title: string; close: () => void }> = ({ icon, title, close }) => (
  <div className="kp-h-head">
    <span className="kp-h-title"><span className="kp-h-ic"><Ic n={icon} size={23} /></span>{title}</span>
    <span className="kp-h-meta"><span className="kp-h-close" onClick={close}>{t("Fermer")}<Glyph b="cancel" /></span></span>
  </div>
);
// Une vraie question avant d'effacer : « Non » est choisi à l'ouverture, et B veut dire non.
const Ask: FC<{ title: string; no: string; onYes: () => void; onClose: () => void; closeModal?: () => void; children: ReactNode }> = ({ title, no, onYes, onClose, closeModal, children }) => {
  const close = () => { onClose(); closeModal?.(); };
  return (
    <Win cls="kp-vw-ask kp-nt-ask" close={close}>
      <span className="kp-h-title"><span className="kp-h-ic"><Ic n="bin" size={23} /></span>{title}</span>
      <div className="kp-vw-why">{children}</div>
      <Focusable className="kp-vw-acts" flow-children="row" noFocusRing>
        <Press className="kp-vw-sub" autoFocus label={no} okLabel={no} onPress={close}>{no}</Press>
        <Press className="kp-vw-sub kp-nt-yes" label={t("Oui, supprimer")} okLabel={t("Oui, supprimer")} onPress={() => { close(); onYes(); }}>{t("Oui, supprimer")}</Press>
      </Focusable>
    </Win>
  );
};
// Texte traduit dont {x} est remplacé par un élément en gras.
const bold = (text: string, vars: Record<string, string | number>, el: ReactNode) => { const [a, b = ""] = t(text, { ...vars, x: "\u0001" }).split("\u0001"); return <>{a}{el}{b}</>; };

const NoticeModal: FC<{ g: L.Game; onClose: () => void; closeModal?: () => void }> = ({ g, onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  const s = useNotes(), n = s.items[g.appid], err = s.errors[g.appid];
  const top = useRef<HTMLSpanElement>(null), [adding, setAdding] = useState(false);
  useEffect(() => { N.lookNote(g); }, [g.appid]);
  const cur = s.cur?.g.appid === g.appid ? s.cur : null, queued = s.waiting.includes(g.appid);
  const ready = n?.state === "ready", list = n?.list ?? [], isConsole = !!emuInfo(g.raw);
  const lot = useMemo(() => L.shelfGames("consoles", "recent").length > 0, []);
  // Le bouton sélectionné change ou disparaît (téléchargement fini, notice supprimée) : la sélection passe sur le principal.
  const key = `${n?.state}${n?.region}${n?.src}${list.length}`;
  useEffect(() => {
    const id = setTimeout(() => {
      const box = top.current?.closest<HTMLElement>(".kp-vw"), doc = box?.ownerDocument;
      if (!box || (doc?.activeElement?.closest(".kp-vw") && doc.activeElement.closest(".kp-vw") !== box)) return;
      (box.querySelector<HTMLElement>(".kp-nt-go") ?? box.querySelector<HTMLElement>(".kp-nt-s"))?.focus();
    }, 120);
    return () => clearTimeout(id);
  }, [key]);
  const read = () => { close(); if (!/\/kumo\/notice\//.test(S.mainWindow()?.m_history?.location?.pathname ?? "")) openReader(g); };
  const pick = async () => {
    try {
      const r = await openFilePicker(0 as any, "/home/deck", true, true, undefined, ["pdf"]);
      const path = r?.realpath || r?.path;
      if (!path) return;
      setAdding(true);
      await N.addNote(g, path);
    } catch { /* fenêtre fermée */ } finally { setAdding(false); }
  };
  const art = L.verticalImage(g);
  const what = ready ? [n.src === "file" ? t("Ajoutée à la main") : region(n.region)[1], n.pages ? tn(n.pages, "{n} page", "{n} pages") : "", mb(n.size)].filter(Boolean).join(" · ") : "";
  const searching = !n || (n.state === "new" && !err && n.ss !== false);
  const empty: [string, string] = searching ? [t("Recherche de la notice…"), t("Kumo demande à ScreenScraper.")]
    : n.state === "new" && n.ss === false ? [t("Pas encore de notice"), t("Connecte ton compte ScreenScraper dans le menu Decky de Kumo pour la chercher, ou ajoute ton PDF ici.")]
    : n.state === "new" ? [t("Pas encore de notice"), t("La recherche n'a pas abouti. Si tu as le PDF, ajoute-le ici.")]
    : n.state === "found" ? [t("Une notice t'attend"), t("Choisis ta version ci-dessous, ou ajoute ton propre PDF.")]
    : [t("Aucune notice pour ce jeu"), `${isConsole ? t("ScreenScraper n'en a pas.") : t("ScreenScraper ne connaît que les jeux de consoles.")} ${t("Si tu as le PDF, ajoute-le ici : Kumo en garde une copie et le bouton l'ouvrira.")}`];
  const part = cur && cur.size > 0 ? Math.min(1, cur.got / cur.size) : 0;
  const best = list[0]?.region;
  return (
    <Win cls="kp-nt-win" close={close}>
      <Head icon="book" title={t("Notice du jeu")} close={close} />
      <span ref={top} style={{ display: "none" }} />
      <div className="kp-nt-cu">
        {ready ? (art ? <img className="kp-nt-cv" src={art} alt="" /> : <b className="kp-nt-cv kp-jb-init">{g.name.slice(0, 1)}</b>) : <span className="kp-nt-eb"><Ic n="book" size={40} w={2} /></span>}
        <div className="kp-nt-ci">
          {ready && <span className="kp-h-lab">{t("Sur le Deck")}</span>}
          <b className="kp-vw-name">{ready ? g.name : empty[0]}</b>
          <span className="kp-nt-mu">{ready ? what : empty[1]}</span>
          {ready && (
            <Focusable className="kp-vw-acts kp-nt-acts" flow-children="row" noFocusRing>
              <Press className="kp-vw-sub kp-nt-go" autoFocus label={t("Lire la notice")} okLabel={t("Lire la notice")} onPress={read}><Ic n="book" size={20} />{(n.page ?? 1) > 1 ? t("Lire, page {n}", { n: n.page! }) : t("Lire")}</Press>
              <Press className="kp-vw-sub kp-nt-del" label={t("Supprimer")} okLabel={t("Supprimer")} onPress={() => openModal("fenêtre supprimer la notice", (shut) => (
                <Ask title={t("Supprimer cette notice ?")} no={t("Non, la garder")} onYes={() => N.removeNote(g)} onClose={shut}>
                  <span>{bold("{x} sera effacée du Deck ({s}).", { s: mb(n.size) }, <b>{t("La notice de {g}", { g: g.name })}</b>)}</span>
                  {n.src === "file" ? <span>{t("Ton fichier d'origine n'est pas touché.")}</span>
                    : <span>{t("Tu pourras la télécharger à nouveau. Le téléchargement complet ne la remettra pas tout seul.")}</span>}
                </Ask>
              ))}><Ic n="bin" size={20} />{t("Supprimer")}</Press>
            </Focusable>
          )}
        </div>
      </div>
      {list.length > 0 && (
        <div className="kp-nt-gp">
          <span className="kp-h-lab">{t("Trouvées sur ScreenScraper")}</span>
          <Focusable className={`kp-nt-list${list.length > 3 ? " kp-nt-more" : ""}`} flow-children="column" noFocusRing>
            {list.map((m) => {
              const [code, lang, where] = region(m.region), have = ready && n.src === "ss" && n.region === m.region;
              const mine = (cur || queued) && ((cur ? cur.region : N.wanted(g.appid)) || best) === m.region;
              return (
                <div key={m.region} className={`kp-nt-r${have ? " kp-nt-on" : ""}`}>
                  <span className="kp-nt-cd">{code}</span>
                  <span className="kp-vw-txt"><b>{lang}</b><span>{where} · {mb(m.size)}</span></span>
                  {have ? <span className="kp-nt-ok"><Ic n="ok" size={18} w={3} />{t("Sur le Deck")}</span>
                    : <Press className="kp-vw-sub kp-nt-s" label={mine ? t("Arrêter") : t("Télécharger")} okLabel={mine ? t("Arrêter") : t("Télécharger")}
                        onPress={() => (mine ? N.stopNote(g.appid) : N.getNote(g, m.region))}><Ic n={mine ? "no" : "dl"} size={18} />{mine ? (cur ? pct(part) : t("En attente")) : t("Télécharger")}</Press>}
                </div>
              );
            })}
          </Focusable>
        </div>
      )}
      <div className="kp-nt-gp">
        <span className="kp-h-lab">{t("À la main")}</span>
        <div className="kp-nt-r">
          <span className="kp-nt-cd kp-nt-ri"><Ic n="dir" size={22} /></span>
          <span className="kp-vw-txt"><b>{adding ? t("Copie du PDF…") : t("Ajouter un PDF à la main")}</b><span>{t("Depuis le Deck, une clé USB ou le NAS")}</span></span>
          <Press className="kp-vw-sub kp-nt-s" label={t("Ajouter un PDF à la main")} okLabel={t("Choisir")} onPress={pick}>{t("Choisir…")}</Press>
        </div>
      </div>
      {err && !cur && <p className="kp-vw-err">{errorText(err)}</p>}
      {lot && <div className="kp-nt-ft"><Press className="kp-vw-sub" label={t("Toutes les notices de mes jeux…")} okLabel={t("Ouvrir")} onPress={openAllNotices}><Ic n="all" size={20} />{t("Toutes les notices de mes jeux…")}</Press></div>}
    </Win>
  );
};
export function openNotice(g: L.Game) { openModal("fenêtre notice", (close) => <NoticeModal g={g} onClose={close} />); }

// ---------- Fenêtre « Toutes les notices » (BE4) ----------
const AllModal: FC<{ onClose: () => void; closeModal?: () => void }> = ({ onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  const s = useNotes(), top = useRef<HTMLSpanElement>(null);
  const games = useMemo(() => L.shelfGames("consoles", "recent"), []);
  // Relue à chaque notice arrivée : les nombres et la place prise restent justes.
  useEffect(() => { N.openLibrary(games); }, [s.run?.done, !s.cur && !s.run]);
  const c = N.noteCount(games, s), cur = s.cur, part = cur && cur.size > 0 ? Math.min(1, cur.got / cur.size) : 0;
  const running = !!cur || !!s.run, gone = Math.max(0, s.used - s.hand);
  const some = gone > 0;
  useEffect(() => { const id = setTimeout(() => top.current?.closest(".kp-vw")?.querySelector<HTMLElement>(".kp-vw-main")?.focus(), 120); return () => clearTimeout(id); }, [s.known, some]);
  const art = cur ? L.verticalImage(cur.g) : null;
  const can = s.ss && c.todo > 0;
  const main: [ReactNode, string, string, () => void] = running ? [<Ic n="no" size={20} />, t("Arrêter"), t("Arrêter"), N.stopNotes]
    : can ? [<Ic n="dl" size={20} />, t("Tout télécharger · {s}", { s: mb(c.size) }), t("Tout télécharger"), () => N.getAllNotes(games)] : [null, t("Fermer"), t("Fermer"), close];
  const row = (icon: keyof typeof PATHS, cls: string, title: string, sub: string, size: string, n: number) => (
    <div className="kp-vw-row"><span className={`kp-vw-ic ${cls}`}><Ic n={icon} size={20} w={2.8} /></span>
      <span className="kp-vw-txt"><b>{title}</b><span>{sub}</span></span>{size && <span className="kp-vw-size">{size}</span>}<b className="kp-vw-n">{n}</b></div>
  );
  return (
    <Win close={close}>
      <Head icon="all" title={t("Toutes les notices")} close={close} />
      <span ref={top} style={{ display: "none" }} />
      <div className="kp-vw-sum"><b>{running ? c.ready : games.length}</b><span>{running ? t("notices prêtes sur {n} jeux", { n: games.length }) : tn(games.length, "jeu de console", "jeux de consoles")}</span>{s.used > 0 && <em>{t("{s} déjà pris", { s: mb(s.used) })}</em>}</div>
      <div className="kp-vw-bar" aria-hidden="true">{([[c.ready, "#2FAE66"], [c.todo, "#FF8A3D"], [c.none + c.skip, "var(--kh-track)"]] as [number, string][]).map(([n, color]) => n > 0 && <i key={color} style={{ flex: n, background: color }} />)}</div>
      {running ? (<>
        <div className="kp-vw-cur kp-nt-run">
          {cur && (art ? <img key={art} src={art} alt="" /> : <b className="kp-jb-init">{cur.g.name.slice(0, 1)}</b>)}
          <div>
            <span className="kp-h-lab">{s.run ? t("En cours · {n} sur {m}", { n: s.run.done + 1, m: s.run.total }) : t("En cours")}</span>
            <b className="kp-vw-name">{cur ? cur.g.name : s.paused ? t("En pause") : t("Un instant…")}</b>
            <span className="kp-vw-from">{!cur ? (s.paused ? t("Le téléchargement reprendra après ton jeu.") : t("ScreenScraper fait une pause, Kumo réessaie dans une minute.")) : cur.size > 0 && cur.got > 0 ? `ScreenScraper · ${t("{a} sur {b} Mo", { a: num(cur.got), b: num(cur.size) })}` : t("Recherche de la notice…")}</span>
            {cur && <span className="kp-vw-prog"><span><i style={{ transform: `scaleX(${part})` }} /></span>{pct(part)}</span>}
          </div>
        </div>
        <p>{t("Tu peux fermer cette fenêtre : le téléchargement continue. Il se met en pause si tu lances un jeu, et reprend là où il en était.")}</p>
      </>) : (
        <div className="kp-vw-rows">
          {row("ok", "kp-vw-ok", t("Notices prêtes"), [c.ready - c.file > 0 && t("{n} de ScreenScraper", { n: c.ready - c.file }), c.file > 0 && tn(c.file, "{n} ajoutée à la main", "{n} ajoutées à la main")].filter(Boolean).join(" · ") || t("aucune pour l'instant"), "", c.ready)}
          {row("dl", "kp-vw-todo", c.fresh ? t("À chercher et télécharger") : t("À télécharger"), !s.ss && s.known ? t("connecte ton compte ScreenScraper dans le menu Decky") : t("en français d'abord, puis européen, puis anglais"), c.todo ? t("environ {s}", { s: mb(c.size) }) : "", c.todo)}
          {row("no", "kp-vw-no", t("Aucune notice trouvée"), c.skip ? tn(c.skip, "et {n} que tu as supprimée, laissée de côté", "et {n} que tu as supprimées, laissées de côté") : t("tu peux ajouter un PDF depuis la fiche du jeu"), "", c.none)}
        </div>
      )}
      {s.error && !running && <p className="kp-vw-err">{errorText(s.error)}</p>}
      <Focusable className="kp-vw-acts" flow-children="row" noFocusRing>
        <Press className="kp-vw-main" autoFocus label={main[1]} okLabel={main[2]} onPress={main[3]}>{main[0]}{main[1]}</Press>
        {!running && some && (
          <Press className="kp-vw-sub kp-nt-del" label={t("Tout supprimer")} okLabel={t("Tout supprimer")} onPress={() => openModal("fenêtre supprimer les notices", (shut) => (
            <Ask title={t("Supprimer les notices ?")} no={t("Non, les garder")} onYes={() => N.clearNotes(games)} onClose={shut}>
              <span>{bold("{x} seront effacées du Deck ({s}).", { s: mb(gone) }, <b>{t("Les notices téléchargées")}</b>)}</span>
              <span>{t("Tu pourras les télécharger à nouveau.")}</span>
              {s.hand > 0 && <span>{t("Celles que tu as ajoutées à la main restent.")}</span>}
            </Ask>
          ))}><Ic n="bin" size={20} />{t("Tout supprimer")}</Press>
        )}
      </Focusable>
    </Win>
  );
};
export function openAllNotices() { openModal("fenêtre toutes les notices", (close) => <AllModal onClose={close} />); }

// ---------- Lecteur (BE3) ----------
const ZOOM = 1.9;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
// Images des pages, dessinées à la demande et gardées tant que le lecteur est ouvert.
function usePages(appid: number, stamp: string) {
  const [imgs, setImgs] = useState<Record<string, string>>({});
  const asked = useRef(new Set<string>());
  useEffect(() => { asked.current = new Set(); setImgs({}); }, [appid, stamp]);
  const want = (n: number, h: number) => {
    const k = `${n}-${h}`, set = asked.current;
    if (set.has(k)) return;
    set.add(k);
    N.drawPage(appid, n, h).catch(() => "").then((f) => { if (asked.current === set) setImgs((m) => ({ ...m, [k]: f ? N.PAGES + encodeURIComponent(f) : "" })); });
  };
  return { imgs, want };
}

const stampOf = (n?: N.Note) => (n?.state === "ready" ? `${n.src}-${n.region ?? n.title}-${n.size}` : "");

export const NoticePage: FC = () => {
  const appid = Number(useParams<{ appid: string }>()?.appid) || 0;
  const g = L.gameById(appid);
  const s = useNotes(), n = s.items[appid], err = s.errors[appid];
  const cur = s.cur?.g.appid === appid ? s.cur : null, coming = !!cur || s.waiting.includes(appid);
  const stamp = stampOf(n);
  const [doc, setDoc] = useState<{ pages: number[]; views: number[][]; error?: string } | null>(null);
  const [at, setAt] = useState(0), [zoom, setZoom] = useState(false), [pos, setPos] = useState({ x: 0, y: 0 });
  const box = useRef<HTMLDivElement>(null), [view, setView] = useState({ w: 1436, h: 700, r: 1 });
  const { imgs, want } = usePages(appid, stamp);
  const last = useRef(0); last.current = doc?.views[at]?.[0] ?? 0;

  useEffect(() => { if (g) N.lookNote(g); }, [appid]);
  // Les barres de Steam s'effacent le temps de la lecture.
  useEffect(() => {
    const html = S.mainWindow()?.BrowserWindow?.document?.documentElement as HTMLElement | undefined;
    html?.setAttribute("data-kumo-read", "");
    return () => html?.removeAttribute("data-kumo-read");
  }, []);
  useEffect(() => {
    const el = box.current, win = el?.ownerDocument.defaultView as any;
    if (!el || !win) return;
    const f = () => setView({ w: el.clientWidth, h: el.clientHeight, r: win.devicePixelRatio || 1 });
    f(); win.addEventListener("resize", f);
    return () => win.removeEventListener("resize", f);
  }, []);
  useEffect(() => {
    if (!stamp) { setDoc(null); return; }
    let on = true;
    N.openPdf(appid).catch(() => ({ pages: [], page: 1, error: "net" })).then((r) => {
      if (!on) return;
      const views = N.spreads(r.pages);
      setDoc({ pages: r.pages, views, error: r.error ?? (r.pages.length ? undefined : "format") });
      setAt(Math.max(0, views.findIndex((v) => v.includes(r.page)))); setZoom(false);
    });
    // Notice remplacée ou supprimée pendant la lecture : sa page n'est pas retenue pour la suivante.
    return () => { on = false; if (last.current && stampOf(N.noteState().items[appid]) === stamp) N.leavePdf(appid, last.current); };
  }, [appid, stamp]);

  const views = doc?.views ?? [], now = views[at] ?? [], total = doc?.pages.length ?? 0;
  // Taille des deux pages : toute la hauteur, ou moins si elles sont trop larges (les touches LT et RT restent visibles).
  const ratio = now.reduce((a, p) => a + doc!.pages[p - 1], 0) || 1;
  const h = Math.min(view.h, (view.w - 188) / ratio), w = h * ratio;
  const sharp = Math.min(3000, Math.ceil((h * view.r) / 100) * 100), fine = Math.min(3000, Math.ceil((h * view.r * ZOOM) / 100) * 100);
  // Agrandie, la zone de lecture laisse 32 px de chaque côté (.kp-nr-z).
  const seen = view.w - 64, bigW = w * ZOOM, bigH = h * ZOOM, maxX = Math.max(0, bigW - seen), maxY = Math.max(0, bigH - view.h);
  const at0 = { x: clamp(pos.x, 0, maxX), y: clamp(pos.y, 0, maxY) };
  useEffect(() => {
    if (!now.length) return;
    now.forEach((p) => want(p, sharp));
    if (zoom) now.forEach((p) => want(p, fine));
    // Les pages voisines sont préparées : tourner la page est immédiat.
    const id = setTimeout(() => [...(views[at + 1] ?? []), ...(views[at - 1] ?? [])].forEach((p) => want(p, sharp)), 250);
    return () => clearTimeout(id);
  }, [doc, at, zoom, sharp, fine]);

  useEffect(() => { if (now.length) N.onPage(appid, now[0]); }, [doc, at]);

  const go = (d: number) => {
    if (!views.length) return;
    const k = clamp(at + d, 0, views.length - 1);
    if (k === at) return;
    setAt(k); setPos({ x: d > 0 ? 0 : Infinity, y: 0 }); // en arrière : le bord droit, quelle que soit la largeur de la page
  };
  const move = (dx: number, dy: number) => setPos((p) => ({ x: clamp(clamp(p.x, 0, maxX) + dx, 0, maxX), y: clamp(p.y + dy, 0, maxY) }));
  const back = () => S.backTo(`/library/app/${appid}`);
  const press = () => {
    if (views.length) { setPos({ x: 0, y: 0 }); setZoom(!zoom); }
    else if (!coming && g && n?.state === "found") N.getNote(g);
    else if (!coming) back();
  };
  // Croix et joystick : ils déplacent la page agrandie ; page entière, gauche et droite tournent les pages.
  const onDir = (e: any) => {
    const b = e?.detail?.button;
    if (b < 9 || b > 12) return;
    e.preventDefault?.(); e.stopPropagation?.();
    if (zoom) move(b === 11 ? -150 : b === 12 ? 150 : 0, b === 9 ? -130 : b === 10 ? 130 : 0);
    else if (b > 10 && !e.detail.is_repeat) go(b === 12 ? 1 : -1);
  };
  const manage = () => { if (g) openNotice(g); };
  // Notice supprimée depuis le lecteur : plus rien à lire, retour à la fiche, une fois la fenêtre refermée (sinon la
  // manette n'avait plus de sélection à sa fermeture).
  const had = useRef(false);
  useEffect(() => {
    if (stamp) { had.current = true; return; }
    if (!had.current || coming) return;
    const id = setInterval(() => { if (!box.current?.ownerDocument.querySelector(".kp-nt-win,.kp-nt-ask")) { clearInterval(id); back(); } }, 200);
    return () => clearInterval(id);
  }, [stamp, coming]);

  const part = cur && cur.size > 0 ? Math.min(1, cur.got / cur.size) : 0;
  const bad = doc?.error || (!coming && !stamp ? err : "");
  // Téléchargement arrêté depuis « Gérer » : rien à ouvrir, A le relance.
  const idle = !coming && !stamp && !bad && (n?.state === "found" || n?.state === "none");
  const pages = (fineToo: boolean) => now.map((p, k) => {
    const src = (fineToo && imgs[`${p}-${fine}`]) || imgs[`${p}-${sharp}`];
    return <span key={p} className={`kp-nr-p${now.length > 1 ? ` kp-nr-p${k}` : ""}`} style={{ width: `${doc!.pages[p - 1] / ratio * 100}%` }}>{src ? <img src={src} alt="" /> : src === "" ? <em>{t("Page illisible")}</em> : <i />}</span>;
  });
  const shown = { left: at0.x / bigW * 100, top: at0.y / bigH * 100, w: Math.min(100, seen / bigW * 100), h: Math.min(100, view.h / bigH * 100) };
  const hero = g ? L.heroImage(g) : null;
  // Légende cliquable à la souris. Le clic ne prend pas la sélection de la manette, qui reste sur la page.
  const key = (b: ReactNode, text: string, run?: () => void) => <span className={run ? "kp-nr-k" : undefined} onMouseDown={(e) => e.preventDefault()} onClick={run}>{b}{text}</span>;
  // LT et RT de chaque côté, posés sur la page : sans cet arrêt, le clic arrivait aussi à la page, qui zoomait.
  const side = (b: "lt" | "rt", d: number, on: boolean) => <span style={{ display: "contents" }} onClick={(e) => { e.stopPropagation(); go(d); }}><Glyph b={b} cls={`kp-gl kp-trig kp-nr-t${on ? "" : " kp-nr-off"}`} /></span>;
  return (
    <Page fixed className="kp-nr" left={{ label: t("Gérer la notice"), run: manage }} triggers={go}>
      <style>{READ_CSS}</style>
      {hero && <div className="kp-nr-bg" aria-hidden="true" style={{ backgroundImage: `url("${hero}")` }} />}
      <div className="kp-nr-top">
        <span className="kp-h-ic"><Ic n="book" size={23} /></span><b>{g?.name}</b>
        <span className="kp-nr-from">{n?.state === "ready" ? (n.src === "file" ? t("Notice ajoutée à la main") : region(n.region)[3]) : ""}</span>
        {total > 0 && <span className="kp-nr-n">{bold(now.length > 1 ? "Pages {x} sur {n}" : "Page {x} sur {n}", { n: total }, <b>{now.join(" – ")}</b>)}</span>}
      </div>
      <Press className={`kp-nr-mid${zoom ? " kp-nr-z" : ""}`} autoFocus label={t("Notice")} okLabel={zoom ? t("Page entière") : t("Zoomer")} onPress={press} pad={{ onGamepadDirection: onDir }}>
        <div ref={box} className="kp-nr-box" onWheel={(e: any) => (zoom ? move(e.deltaX, e.deltaY) : go(e.deltaY > 0 ? 1 : -1))}>
          {coming || !doc || bad ? (
            <div className="kp-nr-wait">
              {bad || idle ? <span className="kp-nr-ring kp-nr-bad"><Ic n="book" size={56} w={2} /></span>
                : <span className="kp-nr-ring"><u className="kp-nt-ring" style={ring(part)} />{coming && <em>{pct(part)}</em>}</span>}
              <b>{bad ? t("La notice ne s'ouvre pas") : idle ? (n!.state === "found" ? t("Pas encore de notice") : t("Aucune notice pour ce jeu")) : coming ? t("La notice arrive…") : t("Ouverture…")}</b>
              <span>{bad ? errorText(bad) : cur && cur.size > 0 ? `${g?.name} · ${t("{a} sur {b} Mo", { a: num(cur.got), b: num(cur.size) })}` : g?.name}</span>
            </div>
          ) : zoom ? (<>
            <div className="kp-nr-sp kp-nr-big" style={{ width: bigW, height: bigH, transform: `translate(${-at0.x + Math.max(0, (seen - bigW) / 2)}px,${-at0.y}px)` }}>{pages(true)}</div>
            <div className="kp-nr-mini" style={{ width: 140 * ratio }}>{pages(false)}<u style={{ left: `${shown.left}%`, top: `${shown.top}%`, width: `${shown.w}%`, height: `${shown.h}%` }} /></div>
          </>) : (<>
            {side("lt", -1, at > 0)}
            <div key={at} className="kp-nr-sp" style={{ width: w, height: h }}>{pages(false)}</div>
            {side("rt", 1, at < views.length - 1)}
          </>)}
        </div>
      </Press>
      {total > 0 && <div className="kp-nr-bar" aria-hidden="true"><i style={{ width: `${(now[now.length - 1] ?? 0) / total * 100}%` }} /></div>}
      <div className="kp-nr-keys">
        {total > 0 && !bad && <>{key(<><Glyph b="lt" cls="kp-gl kp-nr-k" onClick={() => go(-1)} /><Glyph b="rt" cls="kp-gl kp-nr-k" onClick={() => go(1)} /></>, t("Tourner les pages"))}{key(<Glyph b="confirm" />, zoom ? t("Page entière") : t("Zoomer"), press)}{zoom && key(<i>L</i>, t("Se déplacer"))}</>}
        {!total && !coming && n?.state === "found" && (bad || idle) && key(<Glyph b="confirm" />, bad ? t("Réessayer") : t("Télécharger"), press)}
        {(total > 0 || !!bad || idle) && key(<Glyph b="left" />, t("Gérer la notice"), manage)}
        {key(<Glyph b="cancel" />, t("Retour à la fiche"), back)}
      </div>
    </Page>
  );
};

const F = `"Kumo Fredoka",sans-serif`;
const RING = (px: number) => `border-radius:50%;background:conic-gradient(#FF9A4D var(--p),rgba(255,255,255,.16) 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - ${px}px),#000 calc(100% - ${px - 0.5}px));mask:radial-gradient(farthest-side,transparent calc(100% - ${px}px),#000 calc(100% - ${px - 0.5}px))`;
const BUTTON_CSS = `
.kp-nt-rb .kp-cine-rb-c{position:relative}
.kp-nt-rb em{font:600 15px/1 ${F};color:#fff}
.kp-nt-bdg{position:absolute;right:-5px;bottom:-4px;width:25px;height:25px;box-sizing:border-box;border-radius:50%;border:3px solid #1A1433;background:#FF9A4D;color:#2A0F1E;display:flex;align-items:center;justify-content:center}
.kp-nt-bdg.kp-nt-add{background:#C9BFE8;color:#2A1F3D}
.kp-nt-ring{position:absolute;inset:-2px;${RING(5)}}`;
const WIN_CSS = `
.kp-hunt.kp-vw.kp-nt-win{width:760px}
.kp-nt-cu{display:flex;align-items:center;gap:20px;padding:16px 20px;border-radius:18px;background:var(--kh-side)}
.kp-nt-cv{width:96px;height:144px;border-radius:10px;object-fit:cover;display:flex;flex:none}
.kp-nt-ci{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}
.kp-nt-mu{font-weight:700;font-size:15px;line-height:20px;color:var(--kh-muted)}
.kp-nt-eb{width:88px;height:88px;box-sizing:border-box;border-radius:50%;border:3px dashed #E08A45;color:#B4560F;display:flex;align-items:center;justify-content:center;flex:none}
html[data-kumo-theme=dark] .kp-nt-eb{border-color:#FF9A4D;color:#FF9A4D}
.kp-nt-acts{margin-top:6px}
.kp-nt-win .kp-vw-sub{height:46px}
.kp-nt-win .kp-vw-sub.kp-nt-go{background:#3FD07A;color:#0F2E1C}
.kp-vw .kp-vw-sub.kp-nt-del{transition:background .18s}
.kp-vw .kp-vw-sub.kp-nt-del.gpfocus{background:#E5253D;color:#fff;box-shadow:0 0 0 3px #fff,0 0 0 6px #FF8795}
.kp-vw .kp-vw-sub.kp-nt-yes{color:#B3122A;box-shadow:inset 0 0 0 2px #E5484D}
html[data-kumo-theme=dark] .kp-vw .kp-vw-sub.kp-nt-yes:not(.gpfocus){color:#FF9AA0}
.kp-vw .kp-vw-sub.kp-nt-yes.gpfocus{background:#E5253D;color:#fff;box-shadow:0 0 0 3px #fff,0 0 0 6px #FF8795}
.kp-nt-gp{display:flex;flex-direction:column;gap:9px}
.kp-nt-list{display:flex;flex-direction:column;gap:9px}
.kp-nt-more{max-height:222px;overflow-y:auto;scrollbar-width:none;scroll-padding:20px}
.kp-nt-r{display:flex;align-items:center;gap:14px;height:58px;box-sizing:border-box;padding:0 12px;border-radius:15px;background:var(--kh-side);flex:none}
.kp-nt-on{box-shadow:inset 0 0 0 2px #2FAE66}
.kp-nt-cd{width:38px;height:38px;border-radius:11px;background:var(--kh-row);display:flex;align-items:center;justify-content:center;font:700 14px/1 ${F};flex:none}
.kp-nt-ri{color:#B4560F}html[data-kumo-theme=dark] .kp-nt-ri{color:#FFB259}
.kp-nt-ok{display:flex;align-items:center;gap:7px;padding-right:8px;font:600 15px/1 ${F};color:#137A43}html[data-kumo-theme=dark] .kp-nt-ok{color:#5FDB95}
.kp-nt-win .kp-vw-sub.kp-nt-s{height:38px;font-size:15px;padding:0 17px 0 14px}
.kp-nt-ft{border-top:2px solid var(--kh-track);padding-top:18px}
.kp-hunt.kp-vw.kp-nt-ask{width:540px}
.kp-nt-ask .kp-vw-why{gap:9px;line-height:22px}
.kp-nt-run>div{align-self:center}`;
const READ_CSS = `
html[data-kumo-read] :is([data-kumo-hdr=bar],[data-kumo-hdr=foot]){visibility:hidden!important;pointer-events:none!important}
.kp-page.kp-nr{position:absolute;inset:0;height:100vh;padding:0;overflow:clip;background:#0B0817;color:#EEEAFB;font-family:"Kumo Nunito",sans-serif;font-weight:700}
.kp-nr svg{display:block;flex:none}
.kp-nr-bg{position:absolute;inset:-60px;background-size:cover;background-position:center;filter:blur(34px) brightness(.34) saturate(1.1)}
.kp-nr-top{position:absolute;left:32px;right:32px;top:14px;height:44px;display:flex;align-items:center;gap:13px;white-space:nowrap}
.kp-nr-top>b{font:600 23px/28px ${F};min-width:0;overflow:hidden;text-overflow:ellipsis}
.kp-nr-from{font-size:15px;color:#C3BADF}
.kp-nr-n{margin-left:auto;font:600 17px/1 ${F};color:#C3BADF}.kp-nr-n b{font-weight:700;font-size:20px;color:#fff}
.kp-nr-mid{position:absolute;left:0;right:0;top:70px;height:calc(100vh - 144px);outline:none}
.kp-nr-z{left:32px;right:32px;border-radius:12px;overflow:hidden}
.kp-nr-box{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:34px}
.kp-nr-sp{display:flex;border-radius:8px;overflow:hidden;background:#FFFDF6;box-shadow:0 18px 50px rgba(0,0,0,.55);flex:none}
.kp-nr-big{position:absolute;left:0;top:0;border-radius:0;box-shadow:none;transition:transform .2s ease-out}
.kp-nr-p{position:relative;height:100%;min-width:0;display:flex;align-items:center;justify-content:center;color:#655A85}
.kp-nr-p img{width:100%;height:100%;display:block}
.kp-nr-p>em{font:600 15px/1 ${F}}
.kp-nr-p>i{width:34px;height:34px;border-radius:50%;border:4px solid #E4DDF5;border-top-color:#FF9A4D;animation:kp-nr-t 1s linear infinite}
@keyframes kp-nr-t{to{transform:rotate(1turn)}}
.kp-nr-p0::after,.kp-nr-p1::after{content:"";position:absolute;inset:0;pointer-events:none;box-shadow:inset -26px 0 30px -24px rgba(40,25,70,.35)}
.kp-nr-p1::after{box-shadow:inset 26px 0 30px -24px rgba(40,25,70,.35)}
.kp-nr-mini{position:absolute;right:20px;bottom:20px;height:140px;display:flex;background:#FFFDF6;border-radius:8px;overflow:hidden;box-shadow:0 0 0 3px #fff,0 10px 30px rgba(0,0,0,.5)}
.kp-nr-mini>u{position:absolute;box-sizing:border-box;border:3px solid #E5484D;border-radius:5px;transition:left .2s ease-out,top .2s ease-out}
.kp-page .kp-trig.kg.kg-bump.kp-nr-t{min-width:52px;height:38px;font:700 16px/1 ${F};border-radius:10px 10px 18px 18px!important;background:#2D2650!important;color:#fff!important;transition:opacity .2s}
.kp-page .kp-nr-t.kp-nr-off{opacity:.25}
.kp-nr-bar{position:absolute;left:32px;right:32px;bottom:54px;height:6px;border-radius:9px;background:rgba(255,255,255,.16);overflow:hidden}
.kp-nr-bar i{display:block;height:100%;border-radius:9px;background:#FF9A4D;transition:width .25s}
.kp-nr-keys{position:absolute;left:32px;right:32px;bottom:10px;height:32px;display:flex;align-items:center;justify-content:center;gap:16px;font:600 15px/1 ${F};color:#E3DCF6}
.kp-nr-keys>span{display:flex;align-items:center;gap:8px}
.kp-nr-keys>span+span{border-left:2px solid rgba(255,255,255,.2);padding-left:16px}
.kp-nr-k{cursor:pointer;transition:color .15s,box-shadow .15s}.kp-nr-k:hover{color:#fff}
.kp-nr-k:hover .kg,.kg.kp-nr-k:hover{box-shadow:0 0 0 2px #8E6BFF}
.kp-nr-keys i{width:23px;height:23px;border-radius:50%;background:#2D2650;display:flex;align-items:center;justify-content:center;font:700 12px/1 ${F};color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.18)}
.kp-nr-wait{display:flex;flex-direction:column;align-items:center;gap:12px;max-width:760px;text-align:center;font-size:17px;line-height:23px;color:#C3BADF}
.kp-nr-wait b{font:600 30px/36px ${F};color:#fff}
.kp-nr-ring{position:relative;width:150px;height:150px;display:flex;align-items:center;justify-content:center;margin-bottom:10px;color:#FF9A4D}
.kp-nr-ring em{font:700 34px/1 ${F};color:#fff;font-variant-numeric:tabular-nums}
.kp-nr-ring .kp-nt-ring{position:absolute;inset:0;${RING(13)}}
.kp-nr-bad{border:4px dashed #FF9A4D;border-radius:50%;box-sizing:border-box}`;
