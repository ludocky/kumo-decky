// Musique d'un jeu : choisir un fichier du Deck, régler le volume, écouter ; réglages pour tous les jeux
// et reprise des musiques déjà choisies dans ThemeDeck.
import { openFilePicker } from "@decky/api";
import { Focusable, TextField } from "@decky/ui";
import { FC, useEffect, useState } from "react";
import * as L from "../library";
import * as M from "../music";
import * as S from "../steam";
import * as I from "./icons";
import { Page, Press, TopBar } from "./Pages";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const ROUTE_MUSIC = "/kumo/musique/:appid";
const appidFromPath = (): number | null => {
  const m = /\/kumo\/musique\/(\d+)/.exec(window.location.pathname);
  return m ? Number(m[1]) : null;
};
const pct = (v: number) => `${Math.round(v * 100)} %`;
const dur = (s: number) => (s > 0 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : "");

// Recherche YouTube : le morceau choisi est téléchargé (audio seul) et devient la musique du jeu.
const YouTube: FC<{ appid: number; name: string; onDone: (msg: string) => void }> = ({ appid, name, onDone }) => {
  const [st, setSt] = useState<{ ready: boolean } | null>(null);
  const [q, setQ] = useState(`${name} OST theme`);
  const [items, setItems] = useState<M.YtItem[] | null>(null);
  const [busy, setBusy] = useState("");
  const [got, setGot] = useState("");
  const [playing, setPlaying] = useState("");
  const [loading, setLoading] = useState("");
  const [taking, setTaking] = useState("");
  useEffect(() => () => M.stopMusic(200), []);
  const listen = async (it: M.YtItem) => {
    if (playing === it.id) { M.stopMusic(300); setPlaying(""); return; }
    setLoading(it.id);
    const r = await M.ytStream(it.id);
    setLoading("");
    if (!r.url) { setBusy("Écoute impossible pour cette vidéo."); return; }
    await M.previewUrl(r.url);
    setPlaying(it.id);
  };
  useEffect(() => { M.ytStatus().then(setSt).catch(() => setSt({ ready: false })); }, []);
  const search = async () => {
    setBusy("Recherche sur YouTube…"); setItems(null);
    const r = await M.ytSearch(q, 12);
    setBusy(r.error ? "YouTube ne répond pas. Réessaie dans un moment." : "");
    setItems(r.items ?? []);
  };
  const take = async (it: M.YtItem) => {
    if (taking) return; // un téléchargement à la fois
    M.stopMusic(200); M.forgetMusic(appid); setPlaying("");
    setTaking(it.id);
    const r = await M.ytDownload(appid, it.id);
    setTaking("");
    if (r.title) { setGot(it.id); onDone(`Musique choisie : ${r.title}`); } else onDone("Téléchargement impossible. Essaie un autre résultat.");
  };
  if (!st) return null;
  return (
    <div className="kp-card kp-mus-card">
      <span className="kp-mus-label">Chercher sur YouTube</span>
      {!st.ready ? (
        <>
          <span className="kp-muted">Kumo a besoin d'un petit outil pour récupérer le son des vidéos (yt-dlp, et Deno s'il manque). Il s'installe une seule fois.</span>
          <Focusable className="kp-mus-vol" flow-children="row" noFocusRing>
            <Press className="kp-tab kp-green" onPress={async () => { setBusy("Installation…"); const err = await M.ytInstall(); setBusy(err); if (!err) setSt(await M.ytStatus()); }}>Installer l'outil YouTube</Press>
          </Focusable>
        </>
      ) : (
        <>
          <Focusable className="kp-mus-vol" flow-children="row" noFocusRing>
            <div className="kp-art-field kp-mus-q"><TextField value={q} onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") search(); }} /></div>
            <Press className="kp-tab kp-green" onPress={search}>Chercher</Press>
          </Focusable>
          {items && items.length === 0 && !busy && <span className="kp-muted">Aucun résultat.</span>}
          {items && items.length > 0 && (
            <Focusable className="kp-yt-list" flow-children="column" noFocusRing>
              {items.map((it) => (
                <Focusable key={it.id} className={`kp-yt-item ${got === it.id ? "kp-yt-on" : ""} ${playing === it.id ? "kp-yt-play" : ""} ${taking === it.id ? "kp-yt-dl" : ""}`} flow-children="row" noFocusRing>
                  <img className="kp-yt-thumb" src={it.thumb} alt="" loading="lazy" />
                  <span className="kp-yt-txt"><span className="kp-yt-title">{it.title}</span><span className="kp-yt-sub">{it.channel}{it.duration ? ` · ${dur(it.duration)}` : ""}</span></span>
                  <Press className="kp-tab kp-yt-btn" onPress={() => listen(it)} label={`Écouter ${it.title}`}>
                    {playing === it.id ? <><I.IcPause size={16} />Arrêter</> : loading === it.id ? "…" : <><I.IcPlay size={14} />Écouter</>}
                  </Press>
                  <Press className={`kp-tab kp-yt-btn kp-yt-dlbtn ${got === it.id ? "kp-green" : ""} ${taking === it.id ? "kp-yt-busy" : ""}`} onPress={() => take(it)}
                    label={got === it.id ? "Musique choisie" : `Télécharger ${it.title}`}>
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

export const MusicPage: FC = () => {
  const appid = appidFromPath();
  const g = appid ? L.gameById(appid) : null;
  const [st, setSt] = useState<M.MusicState | null>(null);
  const [msg, setMsg] = useState("");
  const [playing, setPlaying] = useState(false);
  const reload = () => M.refreshMusic().then((s) => setSt(s));
  useEffect(() => { reload(); return () => M.stopMusic(); }, []);
  if (!g) return <Page underHeader><TopBar /><div className="kp-empty">Jeu introuvable.</div></Page>;

  const t = st?.tracks?.[String(g.appid)];
  const themeDeck = !!(window as any).DeckyPluginLoader?.plugins?.some?.((p: any) => p.name === "ThemeDeck");
  const on = st ? (st.enabled ?? !themeDeck) : false;
  const listen = async () => {
    if (playing) { M.stopMusic(); setPlaying(false); return; }
    await M.playFor(g.appid, true);
    setPlaying(M.isPlaying(g.appid) || !!t);
  };
  const pick = async () => {
    try {
      const r = await openFilePicker(0 as any, "/home/deck", true, true, undefined, ["mp3", "m4a", "ogg", "opus", "flac", "wav", "aac"]);
      const path = r?.realpath || r?.path;
      if (!path) return;
      M.stopMusic(200); setPlaying(false); M.forgetMusic(g.appid);
      const title = await M.musicSetFile(g.appid, path);
      setMsg(title ? `Musique choisie : ${title}` : "Ce fichier ne peut pas servir de musique (format ou taille).");
      reload();
    } catch { /* fenêtre fermée */ }
  };
  const setGameVolume = async (v: number) => { await M.musicSetVolume(g.appid, v); M.forgetMusic(g.appid); reload(); M.setLiveVolume((st?.volume ?? 0.6) * v); };
  const setGlobal = async (enabled: boolean, volume: number) => { await M.musicSettings(enabled, volume); if (!enabled) { M.stopMusic(); setPlaying(false); } M.setLiveVolume(volume * (t?.volume ?? 1)); reload(); };

  return (
    <Page underHeader className="kp-mus">
      <TopBar />
      <div className="kp-art-head">
        <h1 className="kp-pill kp-art-pill">Musique</h1>
        <span className="kp-art-game">{g.name}</span>
      </div>

      <Focusable className="kp-art-tools" flow-children="row" noFocusRing>
        <Press className="kp-tab" onPress={() => S.navigate(`/library/app/${g.appid}`)} label="Retour au jeu">‹ Retour</Press>
        <Press className="kp-tab kp-green" onPress={pick} autoFocus><I.IcDisk size={18} />Choisir un fichier</Press>
        {t && <Press className="kp-tab" onPress={listen}>{playing ? <><I.IcPause size={18} />Arrêter</> : <><I.IcPlay size={16} />Écouter</>}</Press>}
        {t && <Press className="kp-tab kp-soft" onPress={async () => { M.stopMusic(200); setPlaying(false); await M.musicRemove(g.appid); M.forgetMusic(g.appid); setMsg("Musique retirée."); reload(); }}>Retirer</Press>}
      </Focusable>

      <div className="kp-card kp-mus-card">
        <span className="kp-mus-label">Musique de ce jeu</span>
        <span className="kp-mus-title">{t ? t.title : "Aucune musique pour ce jeu"}</span>
        {t && (
          <Focusable className="kp-mus-vol" flow-children="row" noFocusRing>
            <span className="kp-muted">Volume</span>
            <Press className="kp-tab" onPress={() => setGameVolume(step(t.volume, -0.1))} label="Moins fort">−</Press>
            <span className="kp-mus-pct">{pct(t.volume)}</span>
            <Press className="kp-tab" onPress={() => setGameVolume(step(t.volume, 0.1))} label="Plus fort">+</Press>
          </Focusable>
        )}
        {msg && <span className="kp-muted">{msg}</span>}
      </div>

      <YouTube appid={g.appid} name={g.name} onDone={(m) => { setMsg(m); reload(); }} />

      <div className="kp-card kp-mus-card">
        <span className="kp-mus-label">Pour tous les jeux</span>
        <Focusable className="kp-mus-vol" flow-children="row" noFocusRing>
          <Press className={`kp-tab ${on ? "kp-on" : ""}`} onPress={() => setGlobal(!on, st?.volume ?? 0.6)}>{on ? "Musique activée" : "Musique coupée"}</Press>
          <span className="kp-muted">Volume général</span>
          <Press className="kp-tab" onPress={() => setGlobal(on, step(st?.volume ?? 0.6, -0.1))} label="Moins fort">−</Press>
          <span className="kp-mus-pct">{pct(st?.volume ?? 0.6)}</span>
          <Press className="kp-tab" onPress={() => setGlobal(on, step(st?.volume ?? 0.6, 0.1))} label="Plus fort">+</Press>
        </Focusable>
        <span className="kp-muted">La musique joue sur la fiche d'un jeu, en fondu, et se coupe dès qu'un jeu se lance.</span>
      </div>

      {!!st?.themedeck && (
        <div className="kp-card kp-mus-card">
          <span className="kp-mus-label">ThemeDeck</span>
          <span className="kp-mus-title">{st.themedeck} musique{st.themedeck > 1 ? "s" : ""} déjà choisie{st.themedeck > 1 ? "s" : ""} dans ThemeDeck</span>
          <span className="kp-muted">Kumo peut les reprendre telles quelles, sans prendre de place en plus sur le disque.</span>
          <Focusable className="kp-mus-vol" flow-children="row" noFocusRing>
            <Press className="kp-tab kp-green" onPress={async () => { setMsg("Import en cours…"); const n = await M.musicImportThemeDeck(); setMsg(`${n} musique${n > 1 ? "s" : ""} reprise${n > 1 ? "s" : ""} de ThemeDeck.`); reload(); }}>Importer</Press>
          </Focusable>
        </div>
      )}
      {themeDeck && on && <div className="kp-muted kp-mus-warn">ThemeDeck est encore installé : il joue aussi sa musique. Une fois l'import fait, tu peux le désinstaller.</div>}
    </Page>
  );
};
