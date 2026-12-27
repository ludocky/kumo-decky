import { Focusable, GamepadButton, QuickAccessTab } from "@decky/ui";
import { logScreen } from "../diag";
import { FC, ReactNode, useEffect, useRef, useState } from "react";
import { dec, locale, minutesText, pct, t } from "../i18n";
import * as S from "../steam";
import { Btn, hoverIn, hoverOut, LinkTile, SliderTile, SwitchTile } from "./controls";
import * as I from "./icons";
import { Glyph, GlyphPreview, GlyphStyle, setGlyphStyle, useGlyphStyle } from "./glyphs";
import { getKumoNight, setKumoNight, setKumoStyle, setTheme, useKumoStyle, useTheme } from "./theme";

const PADS: { s: GlyphStyle; label: string }[] = [
  { s: "xbox", label: "Xbox" }, { s: "playstation", label: "PlayStation" },
  { s: "nintendo", label: "Nintendo" }, { s: "steam", label: "Steam Deck" },
];

/* eslint-disable @typescript-eslint/no-explicit-any */

type Tab = "steam" | "reglages" | "perf" | "telech" | "amis";
const TABS: Tab[] = ["steam", "reglages", "perf", "telech", "amis"];
let lastTab: Tab = "reglages";

// Rafraîchit l'affichage tant que le panneau est ouvert.
function useTick(ms: number, active: boolean) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms, active]);
}

const clock = () => new Date().toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
const today = () => new Date().toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" });
const duration = (s: number) => minutesText(s / 60);
const size = (b: number) => (b >= 1e9 ? t("{n} Go", { n: dec(b / 1e9) }) : t("{n} Mo", { n: Math.round(b / 1e6) }));

// ---------------------------------------------------------------------------------------------
export const Panel: FC<{ open: boolean; steamMenu: ReactNode }> = ({ open, steamMenu }) => {
  const [tab, setTabState] = useState<Tab>(lastTab);
  const setTab = (x: Tab) => { lastTab = x; setTabState(x); };
  useTick(1000, open);

  // À l'ouverture, Steam place la manette sur la première case de la colonne : on ignore ce focus
  // et on la remet sur la rubrique active.
  const railRef = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  const focusTimer = useRef<number | null>(null);
  const cancelFocusTab = () => { if (focusTimer.current !== null) { window.clearTimeout(focusTimer.current); focusTimer.current = null; } };
  // Panneau ouvert : la légende des icônes de la barre du bas (dans Big Picture) passerait dessous, coupée.
  useEffect(() => {
    const root = S.mainWindow()?.BrowserWindow?.document?.documentElement;
    root?.toggleAttribute("data-kumo-panel", open);
    return () => root?.removeAttribute("data-kumo-panel");
  }, [open]);
  useEffect(() => {
    if (!open) { cancelFocusTab(); return; }
    openedAt.current = Date.now();
    const id = setTimeout(() => railRef.current?.querySelector<HTMLElement>(".kumo-nav.kumo-on")?.focus(), 80);
    const m = setTimeout(() => logScreen(S.runningGame() ? "panneau en jeu" : "panneau", railRef.current), 900); // mesure d'écran (journal)
    return () => { clearTimeout(id); clearTimeout(m); cancelFocusTab(); };
  }, [open]);
  const me = S.me();
  const bat = S.battery();
  const running = S.runningGame();
  const inGame = !!running;

  // En jeu, Steam ouvre aussi la colonne du jeu de son overlay, qui passe par-dessus le panneau :
  // cachée tant qu'il est ouvert (surveillance continue si l'overlay apparaît après l'ouverture, ex. dans l'onglet Profil).
  useEffect(() => {
    if (!open || !inGame) return;
    const doc = railRef.current?.ownerDocument;
    const hide = () => S.hideOverlay(true, doc);
    hide();
    const fast = setTimeout(hide, 150);
    const iv = setInterval(hide, 350);
    return () => { clearTimeout(fast); clearInterval(iv); S.hideOverlay(false, doc); };
  }, [open, inGame]);
  useEffect(() => {
    if (open && inGame) S.hideOverlay(true, railRef.current?.ownerDocument);
  }, [tab]);
  // Court délai au passage sur la colonne : descendre jusqu'à Alimentation ne fait plus clignoter chaque rubrique.
  const pickTab = (x: Tab) => { cancelFocusTab(); setTab(x); };
  const focusTab = (x: Tab) => {
    cancelFocusTab();
    if (Date.now() - openedAt.current <= 400 || x === tab) return;
    focusTimer.current = window.setTimeout(() => { focusTimer.current = null; setTab(x); }, 130);
  };

  const onButtonDown = (evt: any) => {
    const b = evt?.detail?.button;
    if (b === GamepadButton.BUMPER_LEFT || b === GamepadButton.BUMPER_RIGHT) {
      const rail = railRef.current, doc = rail?.ownerDocument;
      if (doc?.querySelector(".kumo-tile.kumo-editing")) return;
      evt?.preventDefault?.(); evt?.stopPropagation?.();
      const i = TABS.indexOf(tab) + (b === GamepadButton.BUMPER_RIGHT ? 1 : -1);
      const next = TABS[(i + TABS.length) % TABS.length];
      pickTab(next);
      // La sélection suit la rubrique : sur sa ligne de la colonne si elle y était, sinon sur le 1er élément
      // de la rubrique affichée dans .kumo-scroll (et pas GameCard en jeu).
      const navs = Array.from(rail?.querySelectorAll<HTMLElement>(".kumo-nav:not(.kumo-power)") ?? []);
      const target = navs[TABS.indexOf(next)];
      if (rail && rail.contains(doc?.activeElement ?? null)) target?.focus();
      else window.setTimeout(() => {
        const first = doc?.querySelector<HTMLElement>(".kumo-scroll [tabindex]");
        (first ?? target)?.focus();
      }, 60);
    }
  };

  return (
    <Focusable className={`kumo-root ${inGame ? "kumo-in-game" : ""}`} flow-children="row" onButtonDown={onButtonDown} noFocusRing>
      <Focusable className="kumo-rail" flow-children="column" navEntryPreferPosition={4} noFocusRing ref={railRef}>
        <div className="kumo-logo" role="img" aria-label="Kumo"><I.KumoMark />kumo</div>
        <NavItem id="steam" tab={tab} setTab={pickTab} focusTab={focusTab} label={me.name}>
          {me.avatar ? <img className="kumo-avatar" src={me.avatar} alt="" /> : <span className="kumo-avatar" />}
        </NavItem>
        <NavItem id="reglages" tab={tab} setTab={pickTab} focusTab={focusTab} label={t("Réglages")}><I.IcSliders size={30} /></NavItem>
        <NavItem id="perf" tab={tab} setTab={pickTab} focusTab={focusTab} label={t("Performance")}><I.IcGauge size={30} /></NavItem>
        <NavItem id="telech" tab={tab} setTab={pickTab} focusTab={focusTab} label={t("Téléchargements")}><I.IcDownload size={30} /></NavItem>
        <NavItem id="amis" tab={tab} setTab={pickTab} focusTab={focusTab} label={t("Amis")}><I.IcFriends size={30} /></NavItem>
        <div className="kumo-rail-bottom">
          <Btnish className="kumo-power" label={t("Alimentation")} onPress={S.openPowerMenu} onFocus={cancelFocusTab}><I.IcPower size={30} /></Btnish>
        </div>
      </Focusable>

      <Focusable className="kumo-main" flow-children="column" noFocusRing>
        <div className="kumo-status-row">
          <div className="kumo-status">
            {S.wifi.get() && <I.IcWifi size={20} />}
            <span>{clock()}</span>
            <span className="kumo-sep" />
            <span>{today()}</span>
            {bat.present && (
              <>
                <span className="kumo-sep" />
                <span className="kumo-row" style={{ gap: 6 }}><I.BatteryIcon level={bat.level} charging={bat.charging} />{pct(bat.level)}</span>
              </>
            )}
          </div>
        </div>
        <GameCard open={open} />
        <Focusable className="kumo-scroll" flow-children="column" noFocusRing
          onFocusCapture={(e) => { try { (e.target as HTMLElement).scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch { /* rien */ } }}>
          {tab === "steam" && <SteamTab steamMenu={steamMenu} runningName={running?.name ?? null} />}
          {tab === "reglages" && <ReglagesTab open={open} />}
          {tab === "perf" && <PerfTab />}
          {tab === "telech" && <TelechTab />}
          {tab === "amis" && <AmisTab />}
        </Focusable>
        <div className="kumo-help">
          <span><Glyph b="confirm" cls="kumo-gl" />{t("Choisir")}</span>
          <span><Glyph b="cancel" cls="kumo-gl" />{t("Fermer")}</span>
          <span><Glyph b="lb" cls="kumo-gl" /><Glyph b="rb" cls="kumo-gl" />{t("Rubrique")}</span>
        </div>
      </Focusable>
    </Focusable>
  );
};

const NavItem: FC<{ id: Tab; tab: Tab; setTab: (x: Tab) => void; focusTab: (x: Tab) => void; label: string; children: ReactNode }> = ({
  id, tab, setTab, focusTab, label, children,
}) => {
  const props: any = { onGamepadFocus: () => focusTab(id), preferredFocus: tab === id };
  const enter = (e: any) => {
    setTab(id);
    const doc = (e?.currentTarget as HTMLElement | undefined)?.ownerDocument;
    window.setTimeout(() => doc?.querySelector<HTMLElement>(".kumo-scroll [tabindex]")?.focus(), 60);
  };
  return (
    <Focusable className={`kumo-nav ${tab === id ? "kumo-on" : ""}`} onActivate={enter} onClick={() => setTab(id)} onMouseEnter={hoverIn} onMouseLeave={hoverOut}
      aria-current={tab === id ? "page" : undefined} noFocusRing {...props}>
      {children}
      <span style={{ maxWidth: 108, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
    </Focusable>
  );
};

const Btnish: FC<{ label: string; onPress: () => void; onFocus?: () => void; className?: string; children: ReactNode }> = ({ label, onPress, onFocus, className, children }) => {
  const last = useRef(0);
  const run = () => { if (Date.now() - last.current > 250) { last.current = Date.now(); onPress(); } };
  const extra: any = onFocus ? { onGamepadFocus: onFocus } : {};
  return (
    <Focusable className={`kumo-nav${className ? ` ${className}` : ""}`} onActivate={run} onClick={run} onMouseEnter={hoverIn} onMouseLeave={hoverOut} noFocusRing {...extra}>
      {children}<span>{label}</span>
    </Focusable>
  );
};

// ---------------------------------------------------------------------------------------------
// « Quitter » en deux temps : le 1er appui demande de confirmer (4 s), le 2e ferme le jeu. Un A de trop
// ne fait plus perdre la partie ; quitter le bouton ou fermer le panneau annule.
const GameCard: FC<{ open: boolean }> = ({ open }) => {
  const g = S.runningGame();
  const [arm, setArm] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const disarm = () => { window.clearTimeout(timer.current); setArm(false); };
  useEffect(() => { if (!open) disarm(); }, [open]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (!g) return null;
  const quit = () => {
    if (!arm) { setArm(true); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setArm(false), 4000); return; }
    disarm(); S.quitGame(g.appid); S.closeMenus();
  };
  const icon = S.appIcon(g.appid);
  return (
    <Focusable className="kumo-card kumo-game" flow-children="row" noFocusRing>
      {icon ? <img className="kumo-cover" src={icon} alt="" /> : <div className="kumo-cover" aria-hidden="true" />}
      <div className="kumo-col">
        <span className="kumo-t1">{g.name}</span>
        {arm ? <span className="kumo-t2 kumo-warn">{t("Appuie encore pour fermer le jeu")}</span>
          : <span className="kumo-t2">{t("En cours depuis {d}", { d: duration((Date.now() - g.startedAt) / 1000) })}</span>}
      </div>
      <div className="kumo-game-act">
        <Btn className="kumo-icon kumo-green" label={t("Reprendre")} onPress={S.closeMenus}><I.IcPlay size={16} /></Btn>
        <Btn className="kumo-icon kumo-soft" label={t("Manette")} onPress={() => S.navigate(`/app/${g.appid}/controllerconfigurator`)}><I.IcPad size={20} /></Btn>
        <Btn className={`kumo-red${arm ? " kumo-armed" : ""}`} onPress={quit} onBlur={disarm}><I.IcClose size={18} />{arm ? t("Confirmer") : t("Quitter")}</Btn>
      </div>
    </Focusable>
  );
};

// ---------------------------------------------------------------------------------------------
// Dans le menu Steam d'origine en jeu, la 1re ligne (l'app en cours) déclenche un calque superposé
// (Reprendre / Manette / Notes…) qui déborde sur le rail Kumo et reste coincé si on repart à gauche.
// Comme GameCard affiche déjà l'app en cours avec Reprendre / Manette / Quitter, on masque ce doublon.
const SteamTab: FC<{ steamMenu: ReactNode; runningName: string | null }> = ({ steamMenu, runningName }) => {
  const me = S.me();
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const clean = () => {
      box.querySelectorAll<HTMLElement>("[data-kumo-running-dup]").forEach((el) => el.removeAttribute("data-kumo-running-dup"));
      if (!runningName) return;
      const target = runningName.trim().toLowerCase();
      if (!target) return;
      // Repère les entrées du menu Steam (au moins 4 éléments focalisables dans le conteneur).
      const items = Array.from(box.querySelectorAll<HTMLElement>(".Focusable,[tabindex]")).filter(
        (el) => !el.querySelector(".Focusable,[tabindex]"),
      );
      if (items.length < 4) return;
      const first = items[0];
      const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();
      if (norm(first.textContent ?? "") === norm(target)) {
        first.setAttribute("data-kumo-running-dup", "");
        // Si le focus était posé sur cette ligne doublon, le déplacer sur l'entrée suivante (Accueil)
        // afin que Steam referme immédiatement son sous-menu en jeu.
        const doc = box.ownerDocument;
        if (first.classList.contains("gpfocus") || doc.activeElement === first || first.contains(doc.activeElement)) {
          items[1]?.focus?.();
        }
      }
    };
    clean();
    const mo = new MutationObserver(clean);
    mo.observe(box, { childList: true, subtree: true });
    // Le menu de Steam a trois colonnes (Menu, sous-rubriques, manette) ; seule la 1re est dans le panneau Kumo.
    // Droite envoyait la manette dans la colonne des sous-rubriques, invisible ici : Steam repliait alors son menu
    // (libellés effacés) et la sélection restait coincée. Droite est donc ignorée dans ce menu (rien à droite dans
    // le panneau), et la colonne Menu est remise si elle a changé quand même (souris, autre chemin).
    const onBtn = (e: any) => {
      if (e?.detail?.button !== GamepadButton.DIR_RIGHT) return;
      e.stopPropagation();
      e.preventDefault();
    };
    const toMenu = () => {
      try { const mm = S.mainWindow()?.MenuStore?.MainMenuStore; if (mm && mm.GetFocusedColumn?.() !== 0) mm.SetFocusedColumn?.(0); } catch { /* rien */ }
    };
    box.addEventListener("vgp_onbuttondown", onBtn, true);
    box.addEventListener("focusin", toMenu);
    return () => {
      box.removeEventListener("vgp_onbuttondown", onBtn, true);
      box.removeEventListener("focusin", toMenu);
      mo.disconnect();
      box.querySelectorAll<HTMLElement>("[data-kumo-running-dup]").forEach((el) => el.removeAttribute("data-kumo-running-dup"));
    };
  }, [runningName]);
  return (
    <>
      <h1 className="kumo-pill">{t("Bonjour {name}", { name: me.name })}</h1>
      <span className="kumo-sub">{t("Le menu de Steam")}</span>
      <div className="kumo-steam" ref={boxRef}>{steamMenu}</div>
    </>
  );
};

// ---------------------------------------------------------------------------------------------
// Garde la valeur choisie le temps que Steam la confirme (évite les sauts du curseur).
function useOptimistic(read: () => number | null): [number | null, (v: number) => void] {
  const [local, setLocal] = useState<{ v: number; at: number } | null>(null);
  const v = local && Date.now() - local.at < 1500 ? local.v : read();
  return [v, (x) => setLocal({ v: x, at: Date.now() })];
}

const ReglagesTab: FC<{ open: boolean }> = ({ open }) => {
  const [bright, setBrightLocal] = useOptimistic(S.brightness.get);
  const [dev, setDev] = useState<S.OutputDevice | null>(null);
  const [vol, setVolLocal] = useOptimistic(() => dev?.volume ?? null);
  const [, force] = useState(0);
  const refresh = () => force((n) => n + 1);

  // Volume relu toutes les 1,5 s, seulement panneau ouvert (Steam le garde chargé une fois fermé),
  // et la tuile n'est redessinée que si le volume ou la sortie a changé.
  useEffect(() => {
    if (!open) return;
    let alive = true;
    const load = () => S.getOutputDevice().then((d) => {
      if (alive) setDev((p) => (p && d && p.id === d.id && p.volume === d.volume ? p : d));
    });
    load();
    const id = setInterval(load, 1500);
    return () => { alive = false; clearInterval(id); };
  }, [open]);

  const wifiOn = S.wifi.get();
  const plane = S.airplaneMode.get();
  const night = S.nightMode.get();
  const dnd = S.doNotDisturb.get();
  const theme = useTheme();
  const kstyle = useKumoStyle();
  const glyphs = useGlyphStyle();

  return (
    <>
      <h1 className="kumo-pill">{t("Réglages rapides")}</h1>
      <Focusable className="kumo-grid2" flow-children="grid" noFocusRing>
        {S.brightness.available() ? (
          <SliderTile color="yellow" icon={<I.IcSun />} title={t("Luminosité")} value={bright}
            onChange={(v) => { setBrightLocal(v); S.brightness.set(v); }} />
        ) : (
          // TV ou écran externe : Steam ne peut pas régler sa luminosité.
          <div className="kumo-tile kumo-off" aria-disabled="true">
            <div className="kumo-th"><I.IcSun />{t("Luminosité")}</div>
            <span className="kumo-ts">{t("Réglable avec la TV")}</span>
          </div>
        )}
        <SliderTile color="cyan" icon={<I.IcVolume />} title={t("Volume")} value={dev ? vol : null} max={1.5}
          onChange={(v) => { if (dev) { setVolLocal(v); S.setOutputVolume(dev.id, v); } }} />
        <SwitchTile color="violet" light icon={<I.IcWifi />} title="Wi-Fi" on={wifiOn}
          sub={wifiOn ? (S.wifi.name() ?? t("Activé")) : t("Désactivé")} onToggle={() => { S.wifi.set(!wifiOn); setTimeout(refresh, 400); }} />
        <SwitchTile color="green" icon={<I.IcPlane />} title={t("Mode avion")} on={plane}
          sub={plane ? t("Activé") : t("Désactivé")} onToggle={() => { S.airplaneMode.set(!plane); setTimeout(refresh, 400); }} />
        {S.nightMode.available() && S.nightMode.native() ? (
          <SwitchTile color="pink" light icon={<I.IcMoon />} title={t("Mode nuit")} on={night}
            sub={night ? t("Filtre chaud activé") : t("Filtre chaud désactivé")} onToggle={() => { S.nightMode.set(!night); setTimeout(refresh, 400); }} />
        ) : (
          // Écran sans gestion des couleurs (TV…) : filtre de Kumo, sur l'interface seulement.
          <SwitchTile color="pink" light icon={<I.IcMoon />} title={t("Mode nuit")} on={getKumoNight()}
            sub={getKumoNight() ? t("Filtre chaud (menus)") : t("Filtre chaud désactivé")} onToggle={() => { setKumoNight(!getKumoNight()); refresh(); }} />
        )}
        <SwitchTile color="orange" icon={<I.IcBellOff />} title={t("Ne pas déranger")} on={dnd}
          sub={dnd ? t("Notifications coupées") : t("Notifications actives")} onToggle={() => { S.doNotDisturb.set(!dnd); setTimeout(refresh, 400); }} />
      </Focusable>
      <span className="kumo-sub">{t("Apparence de Kumo")}</span>
      <Focusable className="kumo-row" flow-children="row" noFocusRing>
        <Btn className={`kumo-big ${theme === "light" ? "kumo-soft kumo-picked" : ""}`} onPress={() => setTheme("light")}>
          <I.IcSun size={20} />{t("Clair")}
        </Btn>
        <Btn className={`kumo-big ${theme === "dark" ? "kumo-soft kumo-picked" : ""}`} onPress={() => setTheme("dark")}>
          <I.IcMoon size={20} />{t("Sombre")}
        </Btn>
      </Focusable>
      <span className="kumo-sub">{t("Style d'interface")}</span>
      <Focusable className="kumo-row" flow-children="row" noFocusRing>
        <Btn className={`kumo-big ${kstyle === "classic" ? "kumo-soft kumo-picked" : ""}`} onPress={() => setKumoStyle("classic")}>
          {t("Classique")}
        </Btn>
        <Btn className={`kumo-big ${kstyle === "cinema" ? "kumo-soft kumo-picked" : ""}`} onPress={() => setKumoStyle("cinema")}>
          {t("Cinéma")}
        </Btn>
      </Focusable>
      <span className="kumo-sub">{t("Boutons affichés")}</span>
      <Focusable className="kumo-grid2" flow-children="grid" noFocusRing>
        {PADS.map((p) => (
          <Btn key={p.s} className={`kumo-big kumo-pad ${glyphs === p.s ? "kumo-soft kumo-picked" : ""}`} onPress={() => setGlyphStyle(p.s)} label={p.label}>
            <GlyphPreview s={p.s} /><span className="kumo-pad-name">{p.label}</span>
          </Btn>
        ))}
      </Focusable>
      <span className="kumo-sub">{t("Système")}</span>
      <Focusable className="kumo-row" flow-children="row" noFocusRing>
        {S.bluetoothAvailable() && (
          // Mode Jeu : l'interrupteur Bluetooth est en haut des réglages du volet de droite.
          <Btn className="kumo-big" onPress={() => S.openQuickAccess(QuickAccessTab.Settings)}>
            <I.IcBluetooth size={20} />{t("Bluetooth et plus")}
          </Btn>
        )}
        <Btn className="kumo-big" onPress={() => S.navigate("/settings")}>
          <I.IcSliders size={20} />{t("Réglages Steam")}
        </Btn>
      </Focusable>
    </>
  );
};

// ---------------------------------------------------------------------------------------------
const PerfTab: FC = () => {
  const b = S.battery();
  return (
    <>
      <h1 className="kumo-pill">{t("Performance")}</h1>
      <div className="kumo-grid3">
        <div className="kumo-card kumo-stat" style={{ borderBottomColor: "#8E6BFF" }}>
          <span className="kumo-num" style={{ color: "#4B2FD6" }}>{b.present ? pct(b.level) : "—"}</span>
          <span className="kumo-ts" style={{ color: "var(--muted)" }}>{t("batterie")}</span>
        </div>
        <div className="kumo-card kumo-stat" style={{ borderBottomColor: "#34C3EE" }}>
          <span className="kumo-num" style={{ color: "#0F6F8F", fontSize: 24 }}>{b.plugged ? t("Secteur") : b.secondsLeft > 0 ? duration(b.secondsLeft) : "—"}</span>
          <span className="kumo-ts" style={{ color: "var(--muted)" }}>{t("autonomie")}</span>
        </div>
        <div className="kumo-card kumo-stat" style={{ borderBottomColor: "#FF9A4D" }}>
          <span className="kumo-num" style={{ color: "#A84A0A", fontSize: 24 }}>{b.charging ? t("Charge") : b.plugged ? t("Secteur") : t("Batterie")}</span>
          <span className="kumo-ts" style={{ color: "var(--muted)" }}>{t("alimentation")}</span>
        </div>
      </div>
      <LinkTile color="violet" light icon={<I.IcGauge />} title={t("Images par seconde, TDP, affichage")}
        sub={t("Ouvre le panneau Performance de Steam")} arrow={<I.IcChevron size={22} />} onPress={() => S.openQuickAccess(QuickAccessTab.Perf)} />
      <Focusable className="kumo-grid2" flow-children="grid" noFocusRing>
        <LinkTile color="yellow" icon={<I.IcDisk />} title={t("Stockage")} sub={t("Espace disque et jeux")} arrow={<I.IcChevron size={22} />}
          onPress={() => S.navigate("/settings/storage")} />
        <LinkTile color="green" icon={<I.IcLeaf />} title={t("Batterie")} sub={t("Réglages d'alimentation")} arrow={<I.IcChevron size={22} />}
          onPress={() => S.navigate("/settings/power")} />
      </Focusable>
    </>
  );
};

// ---------------------------------------------------------------------------------------------
const TelechTab: FC = () => {
  const d = S.downloads();
  const c = d.current;
  const ratio = c && c.total > 0 ? Math.min(1, c.done / c.total) : 0;
  return (
    <>
      <h1 className="kumo-pill">{t("Téléchargements")}</h1>
      {c ? (
        <div className="kumo-tile kumo-cyan" style={{ gap: 12 }}>
          <div className="kumo-row" style={{ gap: 14 }}>
            {S.appIcon(c.appid) ? <img className="kumo-cover" src={S.appIcon(c.appid)!} alt="" style={{ width: 60, height: 60 }} />
              : <div className="kumo-cover" style={{ width: 60, height: 60 }} />}
            <div className="kumo-col">
              <span className="kumo-t1" style={{ fontSize: 20 }}>{c.name}</span>
              <span className="kumo-ts">{c.total > 0 ? t("{a} sur {b}", { a: size(c.done), b: size(c.total) }) : t("En préparation")}{d.speed > 0 ? ` · ${size(d.speed)}/s` : ""}</span>
            </div>
            <span className="kumo-num">{pct(ratio)}</span>
          </div>
          <div className="kumo-bar"><div style={{ width: `${ratio * 100}%` }} /></div>
          <div className="kumo-row">
            <span className="kumo-ts" style={{ flex: 1 }}>{d.paused ? t("En pause") : d.secondsLeft > 0 ? t("Encore {d} environ", { d: duration(d.secondsLeft) }) : ""}</span>
            {d.paused ? (
              <Btn className="kumo-dark" onPress={() => S.resumeDownload(c.appid)}><I.IcPlay />{t("Reprendre")}</Btn>
            ) : (
              <Btn className="kumo-dark" onPress={() => S.pauseDownload(c.appid)}><I.IcPause size={18} />{t("Pause")}</Btn>
            )}
          </div>
        </div>
      ) : (
        <div className="kumo-card kumo-empty">{t("Aucun téléchargement en cours")}</div>
      )}
      {d.queue.length > 0 && <span className="kumo-sub">{t("File d'attente ({n})", { n: d.queue.length })}</span>}
      {d.queue.map((q) => (
        <div key={q.appid} className="kumo-card kumo-list-item">
          {S.appIcon(q.appid) ? <img className="kumo-cover" src={S.appIcon(q.appid)!} alt="" style={{ width: 46, height: 46 }} />
            : <div className="kumo-cover" style={{ width: 46, height: 46 }} />}
          <div className="kumo-col">
            <span className="kumo-t1" style={{ fontSize: 17 }}>{q.name}</span>
            <span className="kumo-t2">{q.total > 0 ? size(q.total) : t("En attente")}</span>
          </div>
          <Btn className="kumo-soft kumo-icon" label={t("Mettre en premier")} onPress={() => S.moveDownloadFirst(q.appid)}><I.IcUp size={20} /></Btn>
        </div>
      ))}
      <Btn className="kumo-big" onPress={() => S.navigate("/library/downloads")}><I.IcDownload size={20} />{t("Page Téléchargements de Steam")}</Btn>
    </>
  );
};

// ---------------------------------------------------------------------------------------------
const STATES: Record<number, { label: string; dot: string; text: string }> = {
  1: { label: t("En ligne"), dot: "#4F7BFF", text: "#1F5FBF" },
  2: { label: t("Occupé"), dot: "#E8407F", text: "#A8204A" },
  3: { label: t("Absent"), dot: "#FFB020", text: "#8A5A00" },
  4: { label: t("Absent"), dot: "#FFB020", text: "#8A5A00" },
  5: { label: t("Prêt à échanger"), dot: "#4F7BFF", text: "#1F5FBF" },
  6: { label: t("Prêt à jouer"), dot: "#4F7BFF", text: "#1F5FBF" },
};
const AV_COLORS = [["#BDEFFF", "#0F6F8F"], ["#FFE3A3", "#8A5A00"], ["#FFD1DC", "#A8204A"], ["#D9F7E3", "#1E7A45"], ["#E6DEFF", "#4B2FD6"]];

const AmisTab: FC = () => {
  const list = S.friends();
  return (
    <>
      <h1 className="kumo-pill">{t("Amis")}</h1>
      <Focusable className="kumo-row" flow-children="row" noFocusRing>
        <span className="kumo-count kumo-count-on">{t("En ligne · {n}", { n: list.length })}</span>
        <span className="kumo-count">{t("Tous · {n}", { n: S.friendsCount() })}</span>
        <Btn className="kumo-soft" onPress={() => S.openQuickAccess(QuickAccessTab.Friends)}><I.IcChat size={18} />{t("Contacts et chat")}</Btn>
      </Focusable>
      {list.length === 0 && <div className="kumo-card kumo-empty">{t("Aucun ami en ligne pour l'instant")}</div>}
      {list.slice(0, 30).map((f, i) => {
        const st = f.game ? { label: t("En jeu : {game}", { game: f.game }), dot: "#2FB866", text: "#1E7A45" } : STATES[f.state] ?? STATES[1];
        const [bg, fg] = AV_COLORS[i % AV_COLORS.length];
        return (
          <Focusable key={f.accountid} className="kumo-card kumo-list-item" flow-children="row" noFocusRing>
            {f.avatar ? <img className="kumo-av" src={f.avatar} alt="" /> : <span className="kumo-av" style={{ background: bg, color: fg }}>{f.name.slice(0, 1).toUpperCase()}</span>}
            <div className="kumo-col">
              <span className="kumo-t1" style={{ fontSize: 17 }}>{f.name}</span>
              <span className="kumo-t2 kumo-row" style={{ gap: 6, color: st.text }}><span className="kumo-dot" style={{ background: st.dot }} />{st.label}</span>
            </div>
            <Btn className="kumo-soft kumo-icon" label={t("Écrire à {name}", { name: f.name })} onPress={() => { S.openChat(f.accountid); }}><I.IcChat size={20} /></Btn>
          </Focusable>
        );
      })}
    </>
  );
};
