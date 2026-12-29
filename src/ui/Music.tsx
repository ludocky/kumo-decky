// Musique d'un jeu : choisir un fichier du Deck, régler le volume, écouter ; réglages pour tous les jeux
// et reprise des musiques déjà choisies dans ThemeDeck.
import { openFilePicker } from "@decky/api";
import { Focusable, TextField } from "@decky/ui";
import { FC, useEffect, useState } from "react";
import { pct, t, tn } from "../i18n";
import * as L from "../library";
import * as M from "../music";
import * as S from "../steam";
import { zoomOf } from "./controls";
import { Img } from "./Img";
import { Glyph } from "./glyphs";
import * as I from "./icons";
import { backText, Page, Press, TopBar } from "./Pages";
import { KIcon } from "./iconset";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const ROUTE_MUSIC = "/kumo/musique/:appid";
const appidFromPath = (): number | null => {
  const m = /\/kumo\/musique\/(\d+)/.exec(window.location.pathname);
  return m ? Number(m[1]) : null;
};
const dur = (s: number) => (s > 0 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : "");

// Recherche YouTube : le morceau choisi est téléchargé (audio seul) et devient la musique du jeu.
const YouTube: FC<{ appid: number; name: string; has: boolean; onDone: (msg: string) => void }> = ({ appid, name, has, onDone }) => {
  const [st, setSt] = useState<{ ready: boolean } | null>(null);
  const [q, setQ] = useState(`${name} OST theme`);
  const [items, setItems] = useState<M.YtItem[] | null>(null);
  const [busy, setBusy] = useState("");
  const [got, setGot] = useState("");
  const [playing, setPlaying] = useState("");
  const [loading, setLoading] = useState("");
  const [taking, setTaking] = useState("");
  const [arm, setArm] = useState("");
  useEffect(() => { if (!arm) return; const id = window.setTimeout(() => { setArm(""); setBusy(""); }, 4000); return () => window.clearTimeout(id); }, [arm]);
  // En partant, on n'arrête que l'extrait lancé ici : la page suivante a peut-être déjà lancé sa musique.
  const [claim] = useState(M.newClaim);
  useEffect(() => () => M.releaseMusic(claim, 200), []);
  // Extrait coupé ailleurs (jeu lancé, autre musique) : le bouton redevient « Écouter ».
  useEffect(() => M.onMusicChange(() => { if (!M.isPreviewing()) setPlaying(""); }), []);
  const listen = async (it: M.YtItem) => {
    if (playing === it.id) { M.stopMusic(300); setPlaying(""); return; }
    const ticket = claim.id = M.previewTicket();
    setLoading(it.id); setBusy("");
    const r: { url?: string } = await M.ytStream(it.id).catch(() => ({}));
    setLoading((x) => (x === it.id ? "" : x)); // une autre écoute demandée depuis garde son attente
    if (!M.ticketValid(ticket)) return;
    if (!r.url) { setBusy(t("Écoute impossible pour cette vidéo.")); return; }
    if (await M.previewUrl(r.url, ticket)) setPlaying(it.id);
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
    if (has && arm !== it.id) { setArm(it.id); setBusy(t("Ce morceau remplacera la musique actuelle. Appuie encore pour confirmer.")); return; }
    if (arm) { setArm(""); setBusy(""); }
    M.stopMusic(200); M.forgetMusic(appid); setPlaying("");
    setTaking(it.id);
    const r = await M.ytDownload(appid, it.id);
    setTaking("");
    if (r.title) { setGot(it.id); onDone(t("Musique choisie : {title}", { title: r.title })); } else onDone(t("Téléchargement impossible. Essaie un autre résultat."));
  };
  if (!st) return null;
  return (
    <div className="kp-card kp-mus-card">
      <span className="kp-mus-label">{t("Chercher sur YouTube")}</span>
      {!st.ready ? (
        <>
          <span className="kp-muted">{t("Kumo a besoin d'un petit outil pour récupérer le son des vidéos (yt-dlp, et Deno s'il manque). Il s'installe une seule fois.")}</span>
          <Focusable className="kp-mus-vol" flow-children="row" noFocusRing>
            <Press className="kp-tab kp-green" onPress={async () => { setBusy(t("Installation…")); const err = await M.ytInstall(); setBusy(err ? t(err) : ""); if (!err) setSt(await M.ytStatus()); }}>{t("Installer l'outil YouTube")}</Press>
          </Focusable>
        </>
      ) : (
        <>
          <Focusable className="kp-mus-vol" flow-children="row" noFocusRing>
            <div className="kp-art-field kp-mus-q"><TextField value={q} onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") search(); }} /></div>
            <Press className="kp-tab kp-green" onPress={search}>{t("Chercher")}</Press>
          </Focusable>
          {items && items.length === 0 && !busy && <span className="kp-muted">{t("Aucun résultat.")}</span>}
          {items && items.length > 0 && (
            <Focusable className="kp-yt-list" flow-children="column" noFocusRing>
              {items.map((it) => (
                <Focusable key={it.id} className={`kp-yt-item ${got === it.id ? "kp-yt-on" : ""} ${playing === it.id ? "kp-yt-play" : ""} ${taking === it.id ? "kp-yt-dl" : ""}`} flow-children="row" noFocusRing>
                  <Img className="kp-yt-thumb" src={it.thumb} alt="" loading="lazy" />
                  <span className="kp-yt-txt"><span className="kp-yt-title">{it.title}</span><span className="kp-yt-sub">{it.channel}{it.duration ? ` · ${dur(it.duration)}` : ""}</span></span>
                  <Press className="kp-tab kp-yt-btn" onPress={() => listen(it)} label={t("Écouter {title}", { title: it.title })}>
                    {playing === it.id ? <><I.IcPause size={16} />{t("Arrêter")}</> : loading === it.id ? "…" : <><I.IcPlay size={14} />{t("Écouter")}</>}
                  </Press>
                  <Press className={`kp-tab kp-yt-btn kp-yt-dlbtn ${got === it.id || arm === it.id ? "kp-green" : ""} ${taking === it.id ? "kp-yt-busy" : ""}`} onPress={() => take(it)}
                    label={got === it.id ? t("Musique choisie") : arm === it.id ? t("Confirmer ?") : t("Télécharger {title}", { title: it.title })}>
                    {taking === it.id ? <span className="kp-yt-spin" /> : got === it.id ? <I.IcCheck size={20} /> : <I.IcDownload size={20} />}
                  </Press>
                </Focusable>
              ))}
            </Focusable>
          )}
        </>
      )}
      {busy && <span className="kp-muted">{busy}</span>}
    </div>
  );
};
const step = (v: number, d: number) => Math.round(Math.max(0, Math.min(1, v + d)) * 20) / 20;

const VolBar: FC<{ value: number; onSet: (v: number) => void }> = ({ value, onSet }) => (
  <div className="kp-mus-bar" aria-hidden="true" onClick={(e) => {
    const r = e.currentTarget.getBoundingClientRect(), z = zoomOf(e.currentTarget);
    if (r.width > 0) onSet(step(0, (e.clientX / z - r.left) / r.width));
  }}>
    <i style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%` }} />
  </div>
);

export const MusicPage: FC = () => {
  const appid = appidFromPath();
  const g = appid ? L.gameById(appid) : null;
  const [st, setSt] = useState<M.MusicState | null>(null);
  const [msg, setMsg] = useState("");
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
      setMsg(title ? t("Musique choisie : {title}", { title }) : t("Ce fichier ne peut pas servir de musique (format ou taille)."));
      reload();
    } catch { /* fenêtre fermée */ }
  };
  const setGameVolume = async (v: number) => { await M.musicSetVolume(g.appid, v); M.forgetMusic(g.appid); reload(); M.setLiveVolume((st?.volume ?? 0.6) * v); };
  const setGlobal = async (enabled: boolean, volume: number) => { await M.musicSettings(enabled, volume); if (!enabled) { M.stopMusic(); setPlaying(false); } M.setLiveVolume(volume * (track?.volume ?? 1)); reload(); };

  return (
    <Page underHeader className="kp-mus" top={track ? { label: playing ? t("Arrêter") : t("Écouter"), run: listen } : undefined}>
      <TopBar />
      <div className="kp-art-head">
        <h1 className="kp-pill kp-art-pill">{t("Musique")}</h1>
        <span className="kp-art-game">{g.name}</span>
      </div>

      <Focusable className="kp-art-tools" flow-children="row" noFocusRing>
        <Press className="kp-tab" onPress={() => S.backTo(`/library/app/${g.appid}`)} label={t("Retour au jeu")}><KIcon n="retour" size={18} />{backText(t("‹ Retour"))}</Press>
        <Press className="kp-tab kp-green" onPress={pick} autoFocus><I.IcDisk size={18} />{t("Choisir un fichier")}</Press>
        {track && <Press className="kp-tab" onPress={listen}><Glyph b="top" />{playing ? <><I.IcPause size={18} />{t("Arrêter")}</> : <><I.IcPlay size={16} />{t("Écouter")}</>}</Press>}
        {track && <Press className="kp-tab kp-soft" onPress={async () => { if (!arm) { setArm(true); return; } setArm(false); M.stopMusic(200); setPlaying(false); await M.musicRemove(g.appid); M.forgetMusic(g.appid); setMsg(t("Musique retirée.")); reload(); }}>{arm ? t("Confirmer") : t("Retirer")}</Press>}
      </Focusable>

      <div className="kp-card kp-mus-card">
        <span className="kp-mus-label">{t("Musique de ce jeu")}</span>
        <span className="kp-mus-title">{track ? track.title : t("Aucune musique pour ce jeu")}</span>
        {track && (
          <Focusable className="kp-mus-vol" flow-children="row" noFocusRing>
            <span className="kp-muted">{t("Volume")}</span>
            <Press className="kp-tab" onPress={() => setGameVolume(step(track.volume, -0.1))} label={t("Moins fort")}><KIcon n="moins" size={18} /></Press>
            <VolBar value={track.volume} onSet={setGameVolume} />
            <span className="kp-mus-pct">{pct(track.volume)}</span>
            <Press className="kp-tab" onPress={() => setGameVolume(step(track.volume, 0.1))} label={t("Plus fort")}><KIcon n="plus" size={18} /></Press>
          </Focusable>
        )}
        {msg && <span className="kp-muted">{msg}</span>}
      </div>

      <YouTube appid={g.appid} name={g.name} has={!!track} onDone={(m) => { setMsg(m); reload(); }} />

      <div className="kp-card kp-mus-card">
        <span className="kp-mus-label">{t("Pour tous les jeux")}</span>
        <Focusable className="kp-mus-vol" flow-children="row" noFocusRing>
          <Press className={`kp-tab ${on ? "kp-on" : ""}`} onPress={() => setGlobal(!on, st?.volume ?? 0.6)}>{on ? t("Musique activée") : t("Musique coupée")}</Press>
          <span className="kp-muted">{t("Volume général")}</span>
          <Press className="kp-tab" onPress={() => setGlobal(on, step(st?.volume ?? 0.6, -0.1))} label={t("Moins fort")}><KIcon n="moins" size={18} /></Press>
          <VolBar value={st?.volume ?? 0.6} onSet={(v) => setGlobal(on, v)} />
          <span className="kp-mus-pct">{pct(st?.volume ?? 0.6)}</span>
          <Press className="kp-tab" onPress={() => setGlobal(on, step(st?.volume ?? 0.6, 0.1))} label={t("Plus fort")}><KIcon n="plus" size={18} /></Press>
        </Focusable>
        <span className="kp-muted">{t("La musique joue sur la fiche d'un jeu, en fondu, et se coupe dès qu'un jeu se lance.")}</span>
      </div>

      {!!st?.themedeck && (
        <div className="kp-card kp-mus-card">
          <span className="kp-mus-label">{t("ThemeDeck")}</span>
          <span className="kp-mus-title">{tn(st.themedeck, "{n} musique déjà choisie dans ThemeDeck", "{n} musiques déjà choisies dans ThemeDeck")}</span>
          <span className="kp-muted">{t("Kumo peut les reprendre telles quelles, sans prendre de place en plus sur le disque.")}</span>
          <Focusable className="kp-mus-vol" flow-children="row" noFocusRing>
            <Press className="kp-tab kp-green" onPress={async () => { setMsg(t("Import en cours…")); const n = await M.musicImportThemeDeck(); setMsg(tn(n, "{n} musique reprise de ThemeDeck.", "{n} musiques reprises de ThemeDeck.")); reload(); }}>{t("Importer")}</Press>
          </Focusable>
        </div>
      )}
      {themeDeck && on && <div className="kp-muted kp-mus-warn">{t("ThemeDeck est encore installé : il joue aussi sa musique. Une fois l'import fait, tu peux le désinstaller.")}</div>}
    </Page>
  );
};
