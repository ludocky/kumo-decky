import { locale, t } from "./i18n";
import { ButtonItem, DialogButton, DropdownItem, PanelSection, PanelSectionRow, staticClasses, TextField, ToggleField } from "@decky/ui";
import { callable, definePlugin } from "@decky/api";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { startPages, stopPages } from "./pages";
import { startPatcher, stopPatcher } from "./patcher";
import { startQuickAccessTheme, stopQuickAccessTheme } from "./quickaccess";
import { startToastTheme, stopToastTheme } from "./toasts";
import { menuStore } from "./steam";
import { KumoMark } from "./ui/icons";
import { betaChannelOn, checkUpdate, installUpdate, onUpdatePending, setBetaChannelOn, startUpdateWatch, stopUpdateWatch, UpdateInfo, updatePending } from "./update";
import { showNotes, showUpdatePrompt } from "./ui/Notes";
import { startSessions, stopSessions } from "./session";
import { autoArtOn, autoArtState, missingCounts, onAutoArt, runAutoArt, setAutoArtOn, startAutoArt, stopAutoArt } from "./autoart";
import { claimOwner, releaseOwner, startFront, stopFront } from "./playing";
import { startQamModal, stopQamModal } from "./qammodal";
import { startPower, stopPower } from "./power";
import { setSleep } from "./sleeptimer";
import { patchesOn, setPatchesOn } from "./patches";
import { GLYPH_STYLES, useGlyphStyle } from "./ui/glyphs";
import { openPadsWindow } from "./ui/Pads";
import { legendOn, setLegendOn } from "./ui/theme";
import { homeMusicOn, setHomeMusicOn, stopMusicWatch } from "./music";
import { closeJukebox, forgetVisit } from "./jukebox";
import { stopNotes } from "./notices";
import { BUBBLE_KINDS, bubbleOn, setBubbleOn, startPadToasts, stopPadToasts } from "./padtoasts";
import { ABOUT_LANGS, setAboutLang, useAboutLang } from "./aboutLang";
import { box3dOn, setBox3dOn } from "./ui/box3d";
import { KIcon } from "./ui/iconset";
import { settleAfterReload, showReloadVeil, stopReload } from "./reload";

// ScreenScraper : le compte de l'utilisateur (quota par jour et par compte) ; les identifiants développeur
// sont fournis avec Kumo. Le mot de passe n'est jamais réaffiché.
const ssState = callable<[], { dev: boolean; user: string; quota: { today?: number; max?: number } }>("ss_state");
const ssLogin = callable<[user: string, password: string], string>("ss_login");
const NOTE = { fontSize: 12.5, lineHeight: 1.4, color: "inherit", opacity: 0.78, padding: "2px 0" } as const;

// Compte ScreenScraper connecté (maquette AB) : carte « Bienvenue », quota du jour et sa barre. Couleurs du volet
// Kumo (variables --kq-*), avec des valeurs de secours si l'habillage du volet est coupé ; data-kumo-own : le volet
// ne la repeint pas.
const SsWelcome = ({ user, today, max, nf }: { user: string; today?: number; max?: number; nf: (n: number) => string }) => {
  const pct = max ? Math.min(100, Math.max(2, ((today ?? 0) / max) * 100)) : 0;
  return (
    <div data-kumo-own="" style={{ width: "100%", boxSizing: "border-box", padding: "12px 12px 11px", borderRadius: 18, background: "var(--kq-card,#231D3D)",
      boxShadow: "inset 0 0 0 1.5px var(--kq-line,#2D2650)", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
        <span style={{ width: 40, height: 40, borderRadius: "50%", flex: "none", display: "flex", alignItems: "center", justifyContent: "center",
          background: "linear-gradient(135deg,#3FD07A,#1FA85A)", color: "#fff" }}><KIcon n="coche" size={22} /></span>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <span style={{ fontFamily: '"Kumo Fredoka",sans-serif', fontWeight: 600, fontSize: 17, color: "var(--kq-ink,#EEEAFB)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {t("Bienvenue {u}", { u: user })}
          </span>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--kq-muted,#A9A1C6)" }}>{t("Connecté à screenscraper.fr")}</span>
        </div>
      </div>
      {max ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 700, color: "var(--kq-muted,#A9A1C6)" }}>
            <span>{t("Demandes aujourd'hui")}</span><span style={{ color: "var(--kq-ink,#EEEAFB)" }}>{nf(today ?? 0)} / {nf(max)}</span>
          </div>
          <div style={{ height: 6, borderRadius: 99, background: "var(--kq-line,#2D2650)" }}>
            <div style={{ width: `${pct}%`, height: "100%", borderRadius: 99, background: pct > 90 ? "#E8407F" : "#3FD07A" }} />
          </div>
        </div>
      ) : null}
    </div>
  );
};

// Mise à jour disponible (maquette AB) : la tuile passe en vert, comme « Jouer », avec une pastille « Nouveau ».
// Sélectionnée à la manette, elle reste verte (anneau blanc et vert) au lieu du violet des autres boutons.
const UB = ":is([data-kumo-qam-sec],[data-kumo-upd]) [data-kumo-upd][data-kumo-upd] .DialogButton"; // passe devant l'habillage du volet
const UPD_CSS = `${UB},${UB}:not(.gpfocus){background:linear-gradient(135deg,#3FD07A,#1FA85A)!important;color:#0E3B22!important;
  box-shadow:0 6px 16px rgba(31,168,90,.30)!important;min-height:56px!important;padding:6px 12px!important;margin-bottom:10px!important;transform:none;transition:transform .2s,box-shadow .2s!important}
${UB}:is(.gpfocus,:hover){background:linear-gradient(135deg,#4BDD86,#22B463)!important;color:#0E3B22!important;transform:scale(1.02);
  box-shadow:0 0 0 3px #fff,0 0 0 6px #3FD07A!important}
${UB} *,${UB}:is(.gpfocus,:hover) *{color:#0E3B22!important}
${UB} .kumo-upd-main{font-family:"Kumo Fredoka",sans-serif!important;font-weight:600;font-size:16px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${UB} .kumo-upd-ver,${UB}:is(.gpfocus,:hover) .kumo-upd-ver{font-weight:800;font-size:12.5px;line-height:1.2;color:#14532F!important;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${UB} .kumo-upd-ic{width:32px;height:32px;border-radius:50%;background:#0E3B22!important;display:flex;align-items:center;justify-content:center;flex:none}
${UB} .kumo-upd-ic,${UB} .kumo-upd-ic *,${UB}:is(.gpfocus,:hover) .kumo-upd-ic *{color:#3FD07A!important}
${UB} .kumo-upd-new,${UB}:is(.gpfocus,:hover) .kumo-upd-new{font-weight:800;font-size:11px;background:#0E3B22!important;color:#7FE3A8!important;border-radius:99px;padding:1px 8px;flex:none;line-height:1.4}`;
// Deux lignes : l'action, seule pour ne jamais être coupée, puis la version et la pastille « Nouveau ».
const UpdLabel = ({ main, ver }: { main: string; ver: string }) => (
  <span data-kumo-own="" style={{ display: "flex", alignItems: "center", gap: 11, width: "100%", textAlign: "left" }}>
    <span className="kumo-upd-ic"><KIcon n="telechargement" size={18} /></span>
    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
      <span className="kumo-upd-main">{main}</span>
      <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
        <span className="kumo-upd-ver">{ver}</span>
        <span className="kumo-upd-new">{t("Nouveau")}</span>
      </span>
    </span>
  </span>
);
// Icône de Kumo dans la liste des plugins de Decky : pastille verte tant qu'une mise à jour attend (maquette AB2).
const KumoListIcon = () => {
  const [on, setOn] = useState(updatePending());
  useEffect(() => onUpdatePending(setOn), []);
  return (
    <span style={{ position: "relative", display: "inline-flex" }}>
      <KumoMark size={20} face={false} />
      {on && <span data-kumo-own="" style={{ position: "absolute", right: -4, top: -4, width: 10, height: 10, borderRadius: "50%", background: "#3FD07A",
        boxShadow: "0 0 0 2px var(--kq-btn,#2D2650)" }} />}
    </span>
  );
};

// Barre de titre de Decky sur la page Kumo (flèche de retour + nom du plugin) : masquée. Elle restait collée en haut
// pendant le défilement et répétait le nom qu'on vient de choisir dans la liste ; B ou « Retour » ramène à la liste des plugins.
// Rétablie dès qu'on quitte la page Kumo (la barre est partagée avec les autres plugins).
const HiddenTitle = () => {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const bar = ref.current?.closest<HTMLElement>(`.${staticClasses.Title}`);
    if (!bar) return;
    const prev = bar.style.display;
    bar.style.setProperty("display", "none", "important"); // le titre du volet est en « flex !important »
    return () => { bar.style.display = prev; };
  }, []);
  return <span ref={ref} style={{ display: "none" }} />;
};

// « ← Retour » sous le nom de Kumo : au doigt, rien d'autre ne ramène à la liste des plugins (la flèche de Decky est masquée).
const deckyState = () => (window as any).DeckyPluginLoader?.deckyState;
const BackRow = () => typeof deckyState()?.closeActivePlugin !== "function" ? null : (
  <PanelSectionRow>
    <div>{/* enveloppe : le volet décale de 8 px ce qui est posé directement dans la ligne */}
    <DialogButton onClick={() => { try { deckyState().closeActivePlugin(); } catch { /* état interne de Decky différent */ } }}
      style={{ width: "auto", minWidth: 0, height: 40, padding: "0 18px 0 12px", margin: "4px 0 8px", display: "inline-flex", alignItems: "center" }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontFamily: '"Kumo Fredoka",sans-serif', fontWeight: 600, fontSize: 16, lineHeight: 1 }}>
        <KIcon n="fleche-gauche" size={20} />{t("Retour")}
      </span>
    </DialogButton>
    </div>
  </PanelSectionRow>
);

function ScreenScraperSection() {
  const lang = useAboutLang();
  const [box, setBox] = useState(box3dOn());
  const [st, setSt] = useState<{ dev: boolean; user: string; quota: { today?: number; max?: number } } | null>(null);
  const [user, setUser] = useState("");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [editing, setEditing] = useState(false); // « Changer de compte » ouvert alors qu'un compte est connecté
  const load = () => ssState().then((r) => { setSt(r); setUser(r?.user ?? ""); }).catch(() => setSt({ dev: false, user: "", quota: {} }));
  useEffect(() => { load(); }, []);
  const save = async () => {
    setMsg(t("Vérification…"));
    const err = await ssLogin(user.trim(), pw).catch(() => "ScreenScraper injoignable : vérifie la connexion");
    setMsg(err ? t(err) : "");
    setPw("");
    if (!err) setEditing(false);
    load();
  };
  const cancel = () => { setEditing(false); setMsg(""); setPw(""); setUser(st?.user ?? ""); };
  const q = st?.quota;
  const nf = (n: number) => n.toLocaleString(locale);
  const status = msg || (!st?.user ? t("Non connecté : crée ton compte gratuit sur screenscraper.fr, puis entre-le ici.")
    : q?.max ? t("Connecté · {n} / {m} demandes aujourd'hui", { n: nf(q.today ?? 0), m: nf(q.max) }) : t("Connecté · {u}", { u: st.user }));
  return (
    <>
      <PanelSection title="ScreenScraper">
        <PanelSectionRow>
          <div style={NOTE}>{t("Images et résumés des jeux émulés. Connecte ton compte gratuit de screenscraper.fr pour les activer (chaque compte a son quota par jour).")}</div>
        </PanelSectionRow>
        {st && !st.dev ? (
          <PanelSectionRow><div style={NOTE}>{t("ScreenScraper n'est pas disponible dans cette version de Kumo.")}</div></PanelSectionRow>
        ) : (
          <>
            {st?.user && !editing ? (
              // Connecté (maquette AB) : bienvenue et quota du jour, plus de champ de mot de passe vide.
              <>
                <PanelSectionRow><SsWelcome user={st.user} today={q?.today} max={q?.max} nf={nf} /></PanelSectionRow>
                <PanelSectionRow><ButtonItem layout="below" onClick={() => { setEditing(true); setMsg(""); setPw(""); }}>{t("Changer de compte")}</ButtonItem></PanelSectionRow>
              </>
            ) : (
              <>
                <PanelSectionRow><TextField label={t("Identifiant")} value={user} onChange={(e) => setUser(e.target.value)} /></PanelSectionRow>
                <PanelSectionRow><TextField label={t("Mot de passe")} bIsPassword value={pw} onChange={(e) => setPw(e.target.value)} /></PanelSectionRow>
                <PanelSectionRow><ButtonItem layout="below" onClick={save}>{t("Enregistrer")}</ButtonItem></PanelSectionRow>
                {editing && <PanelSectionRow><ButtonItem layout="below" onClick={cancel}>{t("Annuler")}</ButtonItem></PanelSectionRow>}
                {(!editing || msg) && (
                  <PanelSectionRow>
                    <div style={{ ...NOTE, opacity: 1, display: "flex", alignItems: "center", gap: 10, color: "inherit", fontSize: 13 }}>
                      <span style={{ width: 10, height: 10, borderRadius: "50%", flex: "none", background: st?.user && !msg ? "#3FD07A" : "#8b929a" }} />
                      <span>{status}</span>
                    </div>
                  </PanelSectionRow>
                )}
              </>
            )}
          </>
        )}
      </PanelSection>
      <PanelSection title={t("À propos des jeux")}>
        <PanelSectionRow>
          <DropdownItem layout="below" label={t("Langue des résumés")} description={t("Boutique Steam, ScreenScraper et Wikipédia")}
            rgOptions={ABOUT_LANGS.map(([v, l]) => ({ data: v, label: l }))} selectedOption={lang} onChange={(o) => setAboutLang(o.data as string)} />
        </PanelSectionRow>
        <PanelSectionRow>
          <div style={NOTE}>{t("Si un résumé n'existe pas dans cette langue, Kumo prend l'anglais, puis la langue de Steam.")}</div>
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField label={t("Jaquette en boîte 3D")} description={t("Mode TV : la jaquette devient une boîte avec sa tranche. Jeux émulés : la vraie boîte de ScreenScraper quand elle existe.")}
            checked={box} onChange={(v) => { setBox(v); setBox3dOn(v); }} />
        </PanelSectionRow>
      </PanelSection>
    </>
  );
}

// Chaque partie de Kumo peut être coupée séparément depuis le menu Decky.
const PARTS = {
  menu: { label: t("Remplacer le menu Steam"), desc: t("Le bouton Steam ouvre le panneau Kumo."), start: startPatcher, stop: stopPatcher },
  pages: { label: t("Remplacer l'accueil"), desc: t("Accueil et collections aux couleurs de Kumo."), start: startPages, stop: stopPages },
  qam: { label: t("Habiller le volet de droite"), desc: t("Le menu d'accès rapide (···) et les notifications aux couleurs de Kumo."),
    start: () => { startQuickAccessTheme(); startToastTheme(); }, stop: () => { stopQuickAccessTheme(); stopToastTheme(); } },
} as const;
type Part = keyof typeof PARTS;

const isOn = (p: Part) => {
  try { return localStorage.getItem(`kumo:${p}`) !== "0"; } catch { return true; }
};
const setOn = (p: Part, on: boolean) => {
  try { localStorage.setItem(`kumo:${p}`, on ? "1" : "0"); } catch { /* stockage indisponible */ }
  if (on) PARTS[p].start(); else PARTS[p].stop();
};

// Ancien réglage (version 0.1) : « kumo:enabled » pilotait le menu.
try {
  const old = localStorage.getItem("kumo:enabled");
  if (old !== null) { localStorage.setItem("kumo:menu", old); localStorage.removeItem("kumo:enabled"); }
} catch { /* rien */ }

function Content() {
  const glyphs = useGlyphStyle();
  const [state, setState] = useState(() => Object.fromEntries((Object.keys(PARTS) as Part[]).map((p) => [p, isOn(p)])) as Record<Part, boolean>);
  const [upd, setUpd] = useState<UpdateInfo | null>(null);
  const [updMsg, setUpdMsg] = useState("");
  const [beta, setBeta] = useState(betaChannelOn());
  const [betaMsg, setBetaMsg] = useState("");
  const [patches, setPatches] = useState(patchesOn());
  const [legend, setLegend] = useState(legendOn());
  const [homeMusic, setHomeMusic] = useState(homeMusicOn());
  const [bubbles, setBubbles] = useState(() => Object.fromEntries(BUBBLE_KINDS.map((x) => [x.k, bubbleOn(x.k)])) as Record<string, boolean>);
  const [autoArt, setAutoArt] = useState(autoArtOn());
  const [art, setArt] = useState(autoArtState());
  useEffect(() => onAutoArt(() => setArt(autoArtState())), []);
  const counts = useMemo(() => missingCounts(), [art.running]);
  useEffect(() => { checkUpdate(false, beta).then(setUpd); }, []);
  const recheck = async () => {
    setUpdMsg(t("Vérification…"));
    const r = await checkUpdate(true, beta);
    setUpd(r);
    setUpdMsg(!r || r.error ? t("GitHub ne répond pas. Vérifie la connexion.") : r.newer ? "" : t("Kumo est à jour."));
    if (beta) setBetaMsg(!r || r.error ? "" : !r.beta ? t("Aucune version bêta plus récente pour le moment.") : r.beta.newer ? "" : t("Tu utilises déjà la dernière bêta."));
  };
  const toggleBeta = async (on: boolean) => {
    setBeta(on);
    setBetaChannelOn(on);
    setBetaMsg(on ? t("Vérification…") : "");
    const r = await checkUpdate(on, on);
    setUpd(r);
    if (on) {
      setBetaMsg(!r || r.error ? t("GitHub ne répond pas. Vérifie la connexion.")
        : !r.beta ? t("Aucune version bêta plus récente pour le moment.")
        : r.beta.newer ? "" : t("Tu utilises déjà la dernière bêta."));
    }
  };
  const stableRel = upd?.stable;
  const betaRel = beta ? upd?.beta : null;
  const showRollback = !!(upd?.currentBeta && stableRel?.url && stableRel.latest && !stableRel.newer);
  return (
    <>
    <style>{UPD_CSS}</style>
    <PanelSection title="Kumo">
      <BackRow />
      {(Object.keys(PARTS) as Part[]).map((p) => (
        <PanelSectionRow key={p}>
          <ToggleField label={PARTS[p].label} description={PARTS[p].desc} checked={state[p]}
            onChange={(v) => { setState({ ...state, [p]: v }); setOn(p, v); }} />
        </PanelSectionRow>
      ))}
      <PanelSectionRow>
        <ButtonItem layout="below" disabled={!state.menu} onClick={() => { menuStore()?.CloseSideMenus(); setTimeout(() => menuStore()?.OpenMainMenu(), 150); }}>
          {t("Ouvrir le panneau Kumo")}
        </ButtonItem>
      </PanelSectionRow>
    </PanelSection>
    <PanelSection title={t("Options & manette")}>
      <PanelSectionRow>
        <ToggleField label={t("Pastille « Nouveau patch »")} description={t("Sur les jeux installés mis à jour cette semaine, d'après les actualités Steam.")}
          checked={patches} onChange={(v) => { setPatches(v); setPatchesOn(v); }} />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField label={t("Légende des icônes")} description={t("Rappelle les icônes des jaquettes (ProtonDB, Deck, boutique…) dans la barre du bas.")}
          checked={legend} onChange={(v) => { setLegend(v); setLegendOn(v); }} />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField label={t("Musique sur l'Accueil")} description={t("La musique du dernier jeu joué démarre à l'arrivée sur l'Accueil, s'il en a une. Le bouton ♪ de la vitrine la coupe ou la remet.")}
          checked={homeMusic} onChange={(v) => { setHomeMusic(v); setHomeMusicOn(v); }} />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField label={t("Illustrations automatiques")} description={t("Jeux hors Steam sans jaquette, fond ou logo : Kumo prend la première image de SteamGridDB. Tes images choisies ne sont jamais remplacées.")}
          checked={autoArt} onChange={(v) => { setAutoArt(v); setAutoArtOn(v); }} />
      </PanelSectionRow>
      {autoArt && (
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={art.running} onClick={() => runAutoArt(true)}
            description={art.nokey ? t("Ajoute d'abord ta clé SteamGridDB : fiche d'un jeu → Illustrations.")
              : art.running ? t("Recherche… {i} / {n} jeux", { i: art.done, n: art.total })
              : t("{a} sans jaquette · {b} sans fond · {c} sans logo", { a: counts.capsule, b: counts.hero, c: counts.logo })}>
            {t("Compléter maintenant")}
          </ButtonItem>
        </PanelSectionRow>
      )}
      <PanelSectionRow>
        <ButtonItem layout="below" label={t("Boutons affichés")} description={t("Selon ta manette. Xbox par défaut.")} onClick={openPadsWindow}>
          {GLYPH_STYLES.find((g) => g.data === glyphs)?.label}
        </ButtonItem>
      </PanelSectionRow>
    </PanelSection>
    <PanelSection title={t("Mises à jour")}>
      {stableRel?.newer && (
        <PanelSectionRow>
          <div data-kumo-upd="" style={{ width: "100%" }}>
            <ButtonItem layout="below" description={t("Decky va télécharger la nouvelle version et te demander de confirmer.")}
              onClick={async () => { if (!(await installUpdate(stableRel))) setUpdMsg(t("La mise à jour n'a pas pu démarrer.")); }}>
              <UpdLabel main={t("Mettre à jour")} ver={t("vers {v}", { v: stableRel.latest })} />
            </ButtonItem>
          </div>
        </PanelSectionRow>
      )}
      <PanelSectionRow>
        <ButtonItem layout="below" description={updMsg || t("Version installée : {v}", { v: upd?.current ?? "…" })} onClick={recheck}>
          {t("Vérifier les mises à jour")}
        </ButtonItem>
      </PanelSectionRow>
      {stableRel?.notes && stableRel.latest && (
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => showNotes(stableRel.latest, stableRel.notes ?? "")}>
            {t("Nouveautés de la {v}", { v: stableRel.latest })}
          </ButtonItem>
        </PanelSectionRow>
      )}
      <PanelSectionRow>
        <ToggleField label={t("Canal bêta-test")}
          description={betaMsg || t("Tester les prochaines versions avant leur sortie officielle.")}
          checked={beta} onChange={toggleBeta} />
      </PanelSectionRow>
      {betaRel?.newer && (
        <PanelSectionRow>
          <div data-kumo-upd="" style={{ width: "100%" }}>
            <ButtonItem layout="below" description={t("Version test — tu pourras revenir en stable à tout moment.")}
              onClick={async () => { if (!(await installUpdate(betaRel))) setBetaMsg(t("La mise à jour n'a pas pu démarrer.")); }}>
              <UpdLabel main={t("Installer la bêta")} ver={betaRel.latest} />
            </ButtonItem>
          </div>
        </PanelSectionRow>
      )}
      {betaRel?.notes && betaRel.latest && (
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => showNotes(betaRel.latest, betaRel.notes ?? "")}>
            {t("Nouveautés de la bêta {v}", { v: betaRel.latest })}
          </ButtonItem>
        </PanelSectionRow>
      )}
      {showRollback && stableRel && (
        <PanelSectionRow>
          <ButtonItem layout="below" description={t("Remplace la version bêta par la dernière version officielle.")}
            onClick={async () => { if (!(await installUpdate(stableRel))) setUpdMsg(t("La mise à jour n'a pas pu démarrer.")); }}>
            {t("Revenir à la version stable ({v})", { v: stableRel.latest })}
          </ButtonItem>
        </PanelSectionRow>
      )}
    </PanelSection>
    <PanelSection title={t("Bulles de notifications")}>
      <PanelSectionRow>
        <div style={NOTE}>
          {t("Les notifications de Steam deviennent des bulles animées aux couleurs de Kumo. Les manettes ont en plus une phrase au hasard.")}
        </div>
      </PanelSectionRow>
      {BUBBLE_KINDS.map((x) => (
        <PanelSectionRow key={x.k}>
          <ToggleField label={x.label} checked={!!bubbles[x.k]} onChange={(v) => { setBubbles({ ...bubbles, [x.k]: v }); setBubbleOn(x.k as any, v); }} />
        </PanelSectionRow>
      ))}
    </PanelSection>
    <ScreenScraperSection />
    </>
  );
}

// Réglages de test : ouvrent les fenêtres de notes ou de mise à jour (window.__kumoNotesTest(), window.__kumoUpdateTest()).
(window as any).__kumoNotesTest = () => checkUpdate(true).then((i) => { if (i?.latest) showNotes(i.latest, i.notes ?? ""); return i?.notes?.length ?? -1; });
(window as any).__kumoUpdateTest = () => checkUpdate(true).then((i) => { if (i?.latest) showUpdatePrompt(i.latest, i.notes ?? "", !!i.prerelease, () => { installUpdate(i); }); return i?.latest ?? null; });

export default definePlugin(() => {
  claimOwner(); // les tâches d'une ancienne instance restée accrochée s'arrêtent
  // Chaque démarrage isolé : une panne dans une partie (Steam mis à jour) n'éteint plus tout Kumo, menu Decky compris.
  const safeStart = (name: string, f: () => void) => { try { f(); } catch (e) { console.error("[Kumo] démarrage", name, e); } };
  safeStart("premier plan", startFront); // jeu devant ou en arrière-plan
  (Object.keys(PARTS) as Part[]).forEach((p) => safeStart(p, () => { if (isOn(p)) PARTS[p].start(); }));
  safeStart("power", startPower); // mesure de la consommation pendant les parties sur batterie
  safeStart("autoart", startAutoArt); // illustrations des jeux hors Steam ajoutés depuis la dernière fois (si le réglage est actif)
  safeStart("sessions", startSessions); // début et fin des parties, pour le résumé « Partie terminée »
  safeStart("padtoasts", startPadToasts); // manette connectée / déconnectée façon succès (si le réglage est actif)
  safeStart("qammodal", startQamModal); // Échap ferme l'aperçu d'une image du chat
  safeStart("remise en place", settleAfterReload); // après une mise à jour : pas de volet ouvert, page rouverte, voile effacé
  safeStart("mises à jour", startUpdateWatch); // 15 s après le démarrage, puis toutes les 6 h
  return {
    name: "Kumo",
    titleView: <HiddenTitle />,
    content: <Content />,
    icon: <KumoListIcon />,
    onDismount() {
      // Chaque arrêt isolé : une erreur dans l'un ne laisse plus les suivants (styles, minuteurs, écouteurs) actifs.
      const safeStop = (name: string, f: () => void) => { try { f(); } catch (e) { console.error("[Kumo] arrêt", name, e); } };
      safeStop("voile", showReloadVeil); // avant de retirer les styles : pas d'éléments nus à l'écran pendant le rechargement
      safeStop("reload", stopReload);
      (Object.keys(PARTS) as Part[]).forEach((p) => safeStop(p, () => PARTS[p].stop()));
      safeStop("power", stopPower);
      safeStop("veille", () => setSleep(0));
      safeStop("sessions", stopSessions);
      safeStop("padtoasts", stopPadToasts);
      safeStop("autoart", stopAutoArt);
      safeStop("qammodal", stopQamModal);
      safeStop("premier plan", stopFront);
      safeStop("mises à jour", stopUpdateWatch);
      safeStop("jukebox", () => { forgetVisit(); closeJukebox(0); });
      safeStop("musique", stopMusicWatch);
      safeStop("notices", stopNotes); // sinon le téléchargement complet continuait, invisible pour la nouvelle version
      releaseOwner();
    },
  };
});
