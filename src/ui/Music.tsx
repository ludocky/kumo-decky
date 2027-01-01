// Musique d'un jeu (maquette BD1) : sa carte avec la pochette et le disque qui tourne, le réglage de tous les jeux
// à droite, puis les morceaux à choisir (YouTube ou un fichier du Deck). Reprise des musiques de ThemeDeck.
import { openFilePicker } from "@decky/api";
import { Focusable, TextField } from "@decky/ui";
import { FC, ReactNode, useEffect, useRef, useState } from "react";
import { pct, t, tn } from "../i18n";
import * as L from "../library";
import * as M from "../music";
import * as S from "../steam";
import { zoomOf } from "./controls";
import { Glyph } from "./glyphs";
import { KIcon } from "./iconset";
import { IL_CSS } from "./Illus";
import { Img } from "./Img";
import { backText, Marquee, Page, Press, TopBar } from "./Pages";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const ROUTE_MUSIC = "/kumo/musique/:appid";
const appidFromPath = (): number | null => {
  const m = /\/kumo\/musique\/(\d+)/.exec(window.location.pathname);
  return m ? Number(m[1]) : null;
};
const dur = (s: number) => (s > 0 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : "");
const step = (v: number, d: number) => Math.round(Math.max(0, Math.min(1, v + d)) * 20) / 20;

// Pictogrammes de la maquette (trait rond, 24 × 24).
const PICTO = {
  lire: <path d="M7 4.500v15l12-7.500z" fill="currentColor" />,
  pause: <path d="M8 5v14M16 5v14" strokeWidth="4.200" />,
  moins: <path d="M5 12h14" />,
  plus: <path d="M5 12h14M12 5v14" />,
  corbeille: <path d="M4 7h16M9 7V4.500h6V7M6 7l1 13h10l1-13" />,
  prendre: <path d="M12 4v10M7.500 10l4.500 4.500 4.500-4.500M5 19.500h14" />,
  ok: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  note: <><path d="M9 17.500V6l10-2v11.500" /><circle cx="6.500" cy="17.500" r="2.500" fill="currentColor" /><circle cx="16.500" cy="15.500" r="2.500" fill="currentColor" /></>,
  tous: <><rect x="4" y="4" width="7" height="7" rx="1.800" /><rect x="13" y="4" width="7" height="7" rx="1.800" /><rect x="4" y="13" width="7" height="7" rx="1.800" /><rect x="13" y="13" width="7" height="7" rx="1.800" /></>,
  cherche: <><circle cx="11" cy="11" r="6.500" /><path d="M16 16l4.500 4.500" /></>,
  crayon: <><path d="M4 20l1-4.500L16 4.500a2.100 2.100 0 013 0l.5.5a2.100 2.100 0 010 3L8.500 19z" /><path d="M14 6.500l3.500 3.500" /></>,
  croix: <path d="M6 6l12 12M18 6L6 18" />,
};
const Ic: FC<{ n: keyof typeof PICTO; s?: number }> = ({ n, s = 18 }) => <svg className="kp-il-ic" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">{PICTO[n]}</svg>;

const Volume: FC<{ value: number; w: number; onSet: (v: number) => void }> = ({ value, w, onSet }) => (
  <>
    <Press className="kp-il-bt kp-mu-sq" onPress={() => onSet(step(value, -0.1))} label={t("Moins fort")}><Ic n="moins" /></Press>
    <div className="kp-mu-bar" style={{ width: w }} aria-hidden="true" onClick={(e) => {
      const r = e.currentTarget.getBoundingClientRect(), z = zoomOf(e.currentTarget);
      if (r.width > 0) onSet(step(0, (e.clientX / z - r.left) / r.width));
    }}><i style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%` }} /></div>
    <span className="kp-mu-pct">{pct(value)}</span>
    <Press className="kp-il-bt kp-mu-sq" onPress={() => onSet(step(value, 0.1))} label={t("Plus fort")}><Ic n="plus" /></Press>
  </>
);

// Titre du morceau ; le crayon ouvre un champ pour le renommer (validé vide : le nom d'origine revient).
const Name: FC<{ title: string; onName: (s: string) => void }> = ({ title, onName }) => {
  const [text, setText] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const was = useRef(false);
  useEffect(() => { // la sélection suit : dans le champ, puis de nouveau sur le crayon
    if ((text !== null) === was.current) return;
    was.current = text !== null;
    const id = window.setTimeout(() => box.current?.querySelector<HTMLElement>(was.current ? "input" : ".kp-mu-pen")?.focus(), 60);
    return () => window.clearTimeout(id);
  }, [text]);
  const save = () => { const s = (text ?? "").trim(); setText(null); if (s !== title) onName(s); };
  return (
    <div className="kp-mu-name" ref={box}>
      {text === null ? (
        <Focusable className="kp-mu-row" flow-children="row" noFocusRing>
          <Marquee className="kp-mu-title" text={title} />
          <Press className="kp-il-bt kp-mu-sq kp-mu-pen" onPress={() => setText(title)} label={t("Renommer la piste")}><Ic n="crayon" /></Press>
        </Focusable>
      ) : (
        <Focusable className="kp-mu-row" flow-children="row" noFocusRing onCancel={() => { setText(null); return true; }} onCancelActionDescription={t("Annuler")}>
          <div className="kp-mu-field kp-mu-edit"><TextField value={text} placeholder={t("Nom d'origine")} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") save(); }} /></div>
          <Press className="kp-il-bt kp-mu-sq kp-mu-yes" onPress={save} label={t("Valider")}><Ic n="ok" s={19} /></Press>
          <Press className="kp-il-bt kp-mu-sq" onPress={() => setText(null)} label={t("Annuler")}><Ic n="croix" /></Press>
        </Focusable>
      )}
    </div>
  );
};

const YtLogo: FC = () => <u style={{ background: "#FF0033" }}><svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.200v9.600L12 7z" fill="#fff" /></svg></u>;

// Recherche YouTube : le morceau choisi est téléchargé (audio seul) et devient la musique du jeu.
const YouTube: FC<{ appid: number; name: string; has: boolean; first: boolean; current?: string; file: ReactNode; say: (msg: string) => void; onDone: (msg: string) => void }> = ({ appid, name, has, first, current, file, say, onDone }) => {
  const [st, setSt] = useState<{ ready: boolean } | null>(null);
  const [q, setQ] = useState(`${name} OST theme`);
  const [items, setItems] = useState<M.YtItem[] | null>(null);
  const [busy, setBusy] = useState(""); // écrit à la place de la liste : recherche ou installation en cours, panne
  const [playing, setPlaying] = useState("");
  const [loading, setLoading] = useState("");
  const [taking, setTaking] = useState("");
  const [arm, setArm] = useState("");
  useEffect(() => { if (!arm) return; const id = window.setTimeout(() => { setArm(""); }, 4000); return () => window.clearTimeout(id); }, [arm]);
  // En partant, on n'arrête que l'extrait lancé ici : la page suivante a peut-être déjà lancé sa musique.
  const [claim] = useState(M.newClaim);
  useEffect(() => () => M.releaseMusic(claim, 200), []);
  // Extrait coupé ailleurs (jeu lancé, autre musique) : le bouton redevient « Écouter ».
  useEffect(() => M.onMusicChange(() => { if (!M.isPreviewing()) setPlaying(""); }), []);
  const listen = async (it: M.YtItem) => {
    if (playing === it.id) { M.stopMusic(300); setPlaying(""); return; }
    if (loading === it.id) return; // déjà demandé : un second appui recommençait tout
    const ticket = claim.id = M.previewTicket();
    setLoading(it.id);
    const r: M.YtSound = await M.ytStream(it.id).catch(() => ({}));
    const ok = M.ticketValid(ticket) && await M.previewYt(r, ticket).catch(() => false);
    setLoading((x) => (x === it.id ? "" : x)); // une autre écoute demandée depuis garde son attente
    if (!M.ticketValid(ticket)) return;
    if (ok) setPlaying(it.id); else say(t("Écoute impossible pour cette vidéo."));
  };
  useEffect(() => { M.ytStatus().then(setSt).catch(() => setSt({ ready: false })); }, []);
  const search = async () => {
    setBusy(t("Recherche sur YouTube…")); setItems(null);
    const r = await M.ytSearch(q, 12);
    setBusy(r.error ? t("YouTube ne répond pas. Réessaie dans un moment.") : "");
    setItems(r.items ?? []);
  };
  const take = async (it: M.YtItem) => {
    if (taking) return; // un téléchargement à la fois
    // Une musique est déjà choisie : le téléchargement l'efface, un second appui le confirme (4 s).
    if (has && arm !== it.id) { setArm(it.id); say(t("Ce morceau remplacera la musique actuelle. Appuie encore pour confirmer.")); return; }
    if (arm) setArm("");
    M.stopMusic(200); M.forgetMusic(appid); setPlaying("");
    setTaking(it.id);
    const r = await M.ytDownload(appid, it.id);
    setTaking("");
    if (r.title) { onDone(t("Musique choisie : {title}", { title: r.title })); } else onDone(t("Téléchargement impossible. Essaie un autre résultat."));
  };
  return (
    <>
      <Focusable className="kp-il-bar" flow-children="row" noFocusRing>
        <Press className="kp-il-bt kp-il-src kp-il-sel" onPress={() => { if (st?.ready) search(); }} label={t("Chercher sur YouTube")}><YtLogo />YouTube</Press>
        {file}
        <i className="kp-mu-sep" />
        {st?.ready === false ? (
          <>
            <span className="kp-mu-need">{t("Kumo a besoin d'un petit outil pour récupérer le son des vidéos (yt-dlp, et Deno s'il manque). Il s'installe une seule fois.")}</span>
            <Press className="kp-il-bt kp-mu-main" autoFocus={first} onPress={async () => { setBusy(t("Installation…")); const err = await M.ytInstall(); setBusy(err ? t(err) : ""); if (!err) setSt(await M.ytStatus()); }}>{t("Installer l'outil YouTube")}</Press>
          </>
        ) : (
          <>
            <div className="kp-mu-field kp-mu-q"><Ic n="cherche" s={19} /><TextField value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") search(); }} /></div>
            <Press className="kp-il-bt kp-mu-main" autoFocus={first} onPress={search}>{t("Chercher")}</Press>
          </>
        )}
      </Focusable>
      {busy ? <p className="kp-mu-note">{busy}</p>
        : !items ? st?.ready && <p className="kp-mu-note">{t("Lance la recherche pour voir les morceaux trouvés sur YouTube.")}</p>
          : items.length === 0 ? <p className="kp-mu-note">{t("Aucun résultat.")}</p> : (
            <Focusable className="kp-mu-list" flow-children="grid" noFocusRing>
              {items.map((it) => (
                <Focusable key={it.id} className={`kp-mu-it${current === it.id ? " kp-mu-ok" : ""}${taking === it.id ? " kp-yt-dl" : ""}`} flow-children="row" noFocusRing>
                  <Img className="kp-yt-thumb kp-mu-th" src={it.thumb} alt="" loading="lazy" />
                  <span className="kp-mu-txt"><b>{it.title}</b><small>{it.channel}{it.duration ? ` · ${dur(it.duration)}` : ""}</small></span>
                  <Press className="kp-il-bt kp-mu-sq" onPress={() => listen(it)} label={playing === it.id ? t("Arrêter") : t("Écouter {title}", { title: it.title })}>
                    {loading === it.id ? "…" : <Ic n={playing === it.id ? "pause" : "lire"} s={16} />}
                  </Press>
                  <Press className={`kp-il-bt kp-mu-sq${current === it.id || arm === it.id || taking === it.id ? " kp-mu-yes" : ""}`} onPress={() => take(it)}
                    label={arm === it.id ? t("Confirmer ?") : current === it.id ? t("Musique choisie") : t("Télécharger {title}", { title: it.title })}>
                    {taking === it.id ? <span className="kp-yt-spin" /> : <Ic n={current === it.id && arm !== it.id ? "ok" : "prendre"} s={19} />}
                  </Press>
                </Focusable>
              ))}
            </Focusable>
          )}
    </>
  );
};

export const MusicPage: FC = () => {
  const appid = appidFromPath();
  const g = appid ? L.gameById(appid) : null;
  const [st, setSt] = useState<M.MusicState | null>(null);
  const [msg, setMsg] = useState<{ t: string; n: number } | null>(null); // notification, effacée toute seule
  const say = (s: string) => setMsg((m) => ({ t: s, n: (m?.n ?? 0) + 1 }));
  useEffect(() => { if (!msg) return; const id = window.setTimeout(() => setMsg(null), 3500); return () => window.clearTimeout(id); }, [msg]);
  const [playing, setPlaying] = useState(false);
  const [arm, setArm] = useState(false); // « Retirer » demande de confirmer (4 s)
  useEffect(() => { if (!arm) return; const id = window.setTimeout(() => setArm(false), 4000); return () => window.clearTimeout(id); }, [arm]);
  // Musique coupée ailleurs (jeu lancé, volet, manette) : « Arrêter » redevient « Écouter ».
  useEffect(() => M.onMusicChange(() => setPlaying(!!appid && M.isPlaying(appid))), [appid]);
  const reload = () => M.refreshMusic().then((s) => setSt(s));
  const [claim] = useState(M.newClaim);
  useEffect(() => { reload(); return () => M.releaseMusic(claim); }, []);
  if (!g) return <Page underHeader><TopBar /><div className="kp-empty">{t("Jeu introuvable.")}</div></Page>;

  const track = st?.tracks?.[String(g.appid)];
  const themeDeck = !!(window as any).DeckyPluginLoader?.plugins?.some?.((p: any) => p.name === t("ThemeDeck"));
  const on = st ? (st.enabled ?? !themeDeck) : false;
  const listen = async () => {
    if (playing) { M.stopMusic(); setPlaying(false); return; }
    await M.playFor(g.appid, true, claim);
    setPlaying(M.isPlaying(g.appid) || !!track);
  };
  const pick = async () => {
    try {
      const r = await openFilePicker(0 as any, "/home/deck", true, true, undefined, ["mp3", "m4a", "ogg", "opus", "flac", "wav", "aac"]);
      const path = r?.realpath || r?.path;
      if (!path) return;
      M.stopMusic(200); setPlaying(false); M.forgetMusic(g.appid);
      const title = await M.musicSetFile(g.appid, path);
      say(title ? t("Musique choisie : {title}", { title }) : t("Ce fichier ne peut pas servir de musique (format ou taille)."));
      reload();
    } catch { /* fenêtre fermée */ }
  };
  const setGameVolume = async (v: number) => { await M.musicSetVolume(g.appid, v); M.forgetMusic(g.appid); reload(); M.setLiveVolume((st?.volume ?? 0.6) * v); };
  const setGlobal = async (enabled: boolean, volume: number) => { await M.musicSettings(enabled, volume); if (!enabled) { M.stopMusic(); setPlaying(false); } M.setLiveVolume(volume * (track?.volume ?? 1)); reload(); };

  const remove = async () => {
    if (!arm) { setArm(true); return; }
    setArm(false); M.stopMusic(200); setPlaying(false);
    await M.musicRemove(g.appid); M.forgetMusic(g.appid); say(t("Musique retirée.")); await reload();
    // Le bouton vient de disparaître : la sélection passe à la recherche.
    window.setTimeout(() => (S.mainWindow()?.BrowserWindow?.document as Document | undefined)?.querySelector<HTMLElement>(".kp-mu .kp-mu-main")?.focus(), 80);
  };
  const rename = async (name: string) => {
    const title = await M.renameTrack(g.appid, name);
    if (title) say(name ? t("Nouveau nom : {title}", { title }) : t("Nom d'origine remis : {title}", { title }));
    reload();
  };
  const cover = L.verticalImage(g) ?? "";

  return (
    <Page underHeader className="kp-mu kp-il" top={track ? { label: playing ? t("Arrêter") : t("Écouter"), run: listen } : undefined}>
      <style>{IL_CSS + MU_CSS}</style>
      <TopBar />
      <Focusable className="kp-il-head" flow-children="row" noFocusRing>
        <Press className="kp-il-bt" onPress={() => S.backTo(`/library/app/${g.appid}`)} label={t("Retour au jeu")}><KIcon n="retour" size={18} />{backText(t("‹ Retour"))}</Press>
        <h1 className="kp-il-title">{t("Musique")}</h1>
        <span className="kp-il-game">{g.name}</span>
      </Focusable>

      <Focusable className="kp-il-cards" flow-children="row" noFocusRing>
        <div className="kp-mu-card kp-mu-this">
          <div className="kp-mu-lab"><Ic n="note" />{t("Musique de ce jeu")}</div>
          <div className="kp-mu-box">
            {track ? (
              <>
                <span className={`kp-mu-sleeve${playing ? " kp-mu-play" : ""}`} aria-hidden="true">
                  <span className="kp-mu-out"><span className="kp-mu-disc"><Img src={cover} alt="" /></span></span>
                  <Img className="kp-mu-cover" src={cover} alt="" />
                </span>
                <Focusable className="kp-mu-main2" flow-children="column" noFocusRing>
                  <Name key={g.appid} title={track.title} onName={rename} />
                  <Focusable className="kp-mu-row" flow-children="row" noFocusRing>
                    <Press className="kp-il-bt kp-mu-go" autoFocus onPress={listen}><Glyph b="top" /><Ic n={playing ? "pause" : "lire"} s={17} />{playing ? t("Arrêter") : t("Écouter")}</Press>
                    <Volume value={track.volume} w={180} onSet={setGameVolume} />
                    <span className="kp-il-gap" />
                    <Press className={`kp-il-bt kp-il-quiet kp-mu-del${arm ? " kp-mu-arm" : ""}`} onPress={remove}><Ic n="corbeille" />{arm ? t("Confirmer ?") : t("Retirer")}</Press>
                  </Focusable>
                </Focusable>
              </>
            ) : (
              <>
                <span className="kp-mu-empty"><Ic n="note" s={30} /></span>
                <div className="kp-mu-main2"><span className="kp-mu-title">{t("Aucune musique pour ce jeu")}</span><small>{t("Choisis un morceau ci-dessous, ou un fichier de ton Deck.")}</small></div>
              </>
            )}
          </div>
        </div>
        <div className="kp-mu-card kp-mu-all">
          <div className="kp-mu-lab"><Ic n="tous" />{t("Tous les jeux")}</div>
          <Focusable className="kp-mu-box" flow-children="column" noFocusRing>
            <Press className={`kp-mu-sw${on ? " kp-mu-on" : ""}`} role="switch" ariaChecked={on} label={t("Musique sur les fiches")} onPress={() => setGlobal(!on, st?.volume ?? 0.6)}>{t("Musique sur les fiches")}<i /></Press>
            <Focusable className="kp-mu-row" flow-children="row" noFocusRing><Volume value={st?.volume ?? 0.6} w={151} onSet={(v) => setGlobal(on, v)} /></Focusable>
          </Focusable>
        </div>
      </Focusable>

      <YouTube key={g.appid} appid={g.appid} name={g.name} has={!!track} first={!!st && !track} current={track?.video} say={say} onDone={(m) => { say(m); reload(); }}
        file={<Press className="kp-il-bt" onPress={pick} label={t("Choisir un fichier")}><KIcon n="dossier" size={20} />{t("Un fichier")}</Press>} />
      {!!st?.themedeck && (
        <Focusable className="kp-il-bar" flow-children="row" noFocusRing>
          <span className="kp-mu-need">{tn(st.themedeck, "{n} musique déjà choisie dans ThemeDeck", "{n} musiques déjà choisies dans ThemeDeck")}</span>
          <Press className="kp-il-bt kp-mu-main" onPress={async () => { say(t("Import en cours…")); const n = await M.musicImportThemeDeck(); say(tn(n, "{n} musique reprise de ThemeDeck.", "{n} musiques reprises de ThemeDeck.")); reload(); }}>{t("Importer")}</Press>
        </Focusable>
      )}
      {themeDeck && on && <p className="kp-mu-note">{t("ThemeDeck est encore installé : il joue aussi sa musique. Une fois l'import fait, tu peux le désinstaller.")}</p>}
      {msg && <div key={msg.n} className="kp-sel kp-art-status kp-art-toast" role="status">{msg.t}</div>}
    </Page>
  );
};

const MU_CSS = `
.kp-mu{--mu-soft:#F6F2FF}
html[data-kumo-theme=dark] .kp-mu{--mu-soft:#1B1634}
.kp-mu-row{display:flex;align-items:center;gap:12px;min-width:0}
.kp-mu-sq{width:44px;padding:0;justify-content:center}
.kp-mu-main{background:#6C4CF1;border-color:#6C4CF1;color:#fff}
/* Cartes : --c la couleur, --ct la même lisible sur le fond */
.kp-mu-card{--c:#8E6BFF;--ct:#4B2FD6;height:190px;min-width:0;display:flex;flex-direction:column;border-radius:14px;border:3px solid var(--il-line);background:var(--il-card);overflow:hidden}
html[data-kumo-theme=dark] .kp-mu-card{--ct:#C6B4FF}
.kp-mu-lab{flex:none;height:36px;display:flex;align-items:center;gap:8px;padding:0 10px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:16px;line-height:1;color:var(--ct);background:color-mix(in srgb,var(--c) 15%,transparent)}
.kp-mu-box{flex:1;min-height:0;display:flex;align-items:center;gap:22px;padding:0 20px}
.kp-mu-card.kp-mu-this{--c:#FF6FAE;--ct:#C2256B;flex:1;border-color:var(--c);background:color-mix(in srgb,var(--c) 17%,var(--il-card));box-shadow:0 10px 26px color-mix(in srgb,var(--c) 30%,transparent)}
html[data-kumo-theme=dark] .kp-mu-card.kp-mu-this{--ct:#FF8DBF}
.kp-mu-this .kp-mu-lab{background:var(--c);color:#1B1433}
.kp-mu-all{flex:none;width:372px}
.kp-mu-all .kp-mu-box{flex-direction:column;align-items:stretch;justify-content:center;gap:10px}
.kp-mu-all .kp-mu-row{gap:11px}
.kp-mu-main2{flex:1;min-width:0;display:flex;flex-direction:column;gap:12px}
.kp-mu-main2>small{font-size:15px;color:var(--muted)}
.kp-mu-title{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:24px;line-height:29px;min-width:0}
.kp-mu-title.kp-mq-on{margin-left:-6px;padding-left:6px}
.kp-mu-empty{width:112px;height:112px;flex:none;border-radius:50%;border:3px dashed color-mix(in srgb,var(--c) 55%,var(--il-line));display:flex;align-items:center;justify-content:center;color:var(--ct)}
/* La pochette et son disque : il tourne doucement quand la musique joue ; arrêtée, il rentre un peu et ne tourne plus. Sa place est gardée, le texte ne bouge pas. */
.kp-mu-sleeve{position:relative;flex:none;width:142px;height:126px}
.kp-mu-cover{position:absolute;left:0;top:0;width:84px;height:126px;object-fit:cover;border-radius:9px;box-shadow:3px 3px 12px rgba(10,5,30,.45);background:linear-gradient(150deg,#2F2468,#4D3A99)}
.kp-mu-out{position:absolute;left:26px;top:5px;width:116px;height:116px;transform:translateX(-14px);transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.kp-mu-play .kp-mu-out{transform:none}
.kp-mu-disc{position:absolute;inset:0;border-radius:50%;display:flex;align-items:center;justify-content:center;background:repeating-radial-gradient(circle,#1b1628 0 2px,#2a2340 2px 4px);box-shadow:0 2px 9px rgba(10,5,30,.5);animation:kp-mu-turn 9s linear infinite paused}
.kp-mu-play .kp-mu-disc{animation-play-state:running}
@keyframes kp-mu-turn{to{transform:rotate(1turn)}}
.kp-mu-disc::before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 20deg,transparent 0 9%,rgba(255,255,255,.2) 13%,transparent 18% 58%,rgba(255,255,255,.16) 63%,transparent 69%)}
.kp-mu-disc img{width:36%;height:36%;object-fit:cover;border-radius:50%;border:2px solid #FF8A3D}
.kp-mu-disc::after{content:"";position:absolute;width:7%;height:7%;border-radius:50%;background:#15112A}
/* Boutons */
.kp-mu-go{background:linear-gradient(120deg,#FF5FA2,#FF8A3D);border-color:transparent;background-origin:border-box;color:#2A0F1E;padding:0 17px 0 9px;min-width:156px}
.kp-mu-this .kp-mu-row:has(.kp-mu-go){gap:11px}
.kp-mu-go+.kp-mu-sq{margin-left:5px}
.kp-mu-bar{flex:0 1 auto;min-width:60px;height:12px;border-radius:6px;background:color-mix(in srgb,var(--c) 20%,var(--il-line));overflow:hidden;cursor:pointer}
.kp-mu-bar>i{display:block;height:100%;border-radius:6px;background:var(--c);transition:width .18s cubic-bezier(.2,.8,.2,1)}
.kp-mu-pct{flex:none;width:54px;text-align:center;white-space:nowrap;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:17px;line-height:1}
.kp-mu-name{height:40px}
.kp-mu-name .kp-mu-row{height:40px}
.kp-mu-name .kp-mu-sq{width:40px;height:40px}
.kp-mu-pen{color:var(--il-soft)}
.kp-mu-yes{background:#3FD07A;border-color:#3FD07A;color:#0F2E1C}
.kp-il-bt.kp-mu-del.gpfocus{background:#E5253D;box-shadow:0 0 0 3px #FF8795,0 8px 18px rgba(229,37,61,.4)}
.kp-il-bt.kp-mu-del.kp-mu-arm{background:#B3122A;border-color:#fff;color:#fff;box-shadow:0 0 0 3px #FF8795,0 8px 18px rgba(229,37,61,.4)}
.kp-mu-sw{display:flex;align-items:center;justify-content:space-between;height:44px;margin:0 -10px;padding:0 10px;border-radius:11px;cursor:pointer;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:16px;line-height:1;transition:background-color .2s,color .2s,box-shadow .24s}
.kp-mu-sw>i{flex:none;width:50px;height:28px;border-radius:14px;padding:3px;background:var(--il-line);transition:background-color .2s}
.kp-mu-sw>i::after{content:"";display:block;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .24s cubic-bezier(.2,.8,.2,1)}
.kp-mu-on>i{background:#8E6BFF}.kp-mu-on>i::after{transform:translateX(22px)}
.kp-mu-sw.gpfocus{background:var(--k-focus-bg);color:#fff;box-shadow:0 0 0 2px #fff,0 0 0 5px var(--k-focus-ring)}
.kp-mu-sw.gpfocus>i{background:rgba(255,255,255,.3)}.kp-mu-on.gpfocus>i{background:#3FD07A}
/* Champs */
.kp-mu-sep{flex:none;width:2px;height:24px;border-radius:2px;background:var(--il-line)}
.kp-mu-field{position:relative;min-width:0}
.kp-mu-q{flex:1}
.kp-mu-field>.kp-il-ic{position:absolute;left:17px;top:12px;z-index:1;color:var(--muted);pointer-events:none}
.kp-mu-field input{width:100%;height:44px!important;box-sizing:border-box;margin:0!important;padding:0 15px!important;border-radius:11px!important;background:var(--mu-soft)!important;border:2px solid var(--il-line)!important;box-shadow:none!important;color:var(--ink)!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:16px!important;line-height:1!important}
.kp-mu-q input{padding-left:46px!important}
.kp-mu-field input:focus{border-color:var(--k-focus-ring)!important}
.kp-mu-edit{flex:0 1 470px}
.kp-mu-edit input{height:40px!important;padding:0 13px!important;font-weight:700!important;font-size:20px!important}
.kp-mu-need{flex:1;min-width:0;font-size:14px;line-height:19px;color:var(--muted)}
.kp-mu-note{margin:0;font-size:15px;color:var(--muted)}
/* Morceaux trouvés */
.kp-mu-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:8px;margin:-10px -8px -8px}
.kp-mu-it{position:relative;overflow:hidden;height:84px;min-width:0;display:flex;align-items:center;gap:10px;padding:0 13px 0 9px;border-radius:13px;background:var(--il-card);border:3px solid var(--il-line)}
.kp-mu-it.kp-mu-ok{border-color:#3FD07A}
.kp-mu-th{width:114px;height:64px;border-radius:8px}
.kp-mu-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;padding:0 3px}
.kp-mu-txt b{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:17px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-mu-txt small{font-size:13.5px;line-height:16px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
`;
