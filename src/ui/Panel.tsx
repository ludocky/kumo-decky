import { Focusable, GamepadButton, QuickAccessTab } from "@decky/ui";
import { FC, ReactNode, useEffect, useRef, useState } from "react";
import * as S from "../steam";
import { Btn, LinkTile, SliderTile, SwitchTile } from "./controls";
import * as I from "./icons";
import { Glyph, GlyphPreview, GlyphStyle, setGlyphStyle, useGlyphStyle } from "./glyphs";
import { getKumoNight, setKumoNight, setTheme, useTheme } from "./theme";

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

const clock = () => new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
const today = () => new Date().toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
const duration = (s: number) => {
  const m = Math.max(0, Math.round(s / 60));
  return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`;
};
const size = (b: number) => (b >= 1e9 ? `${(b / 1e9).toFixed(1).replace(".", ",")} Go` : `${Math.round(b / 1e6)} Mo`);

// ---------------------------------------------------------------------------------------------
export const Panel: FC<{ open: boolean; steamMenu: ReactNode }> = ({ open, steamMenu }) => {
  const [tab, setTabState] = useState<Tab>(lastTab);
  const setTab = (t: Tab) => { lastTab = t; setTabState(t); };
  useTick(1000, open);

  // À l'ouverture, Steam place la manette sur la première case de la colonne : on ignore ce focus
  // et on la remet sur la rubrique active.
  const railRef = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  useEffect(() => {
    if (!open) return;
    openedAt.current = Date.now();
    const id = setTimeout(() => railRef.current?.querySelector<HTMLElement>(".kumo-nav.kumo-on")?.focus(), 80);
    return () => clearTimeout(id);
  }, [open]);
  const focusTab = (t: Tab) => { if (Date.now() - openedAt.current > 400) setTab(t); };

  const onButtonDown = (evt: any) => {
    const b = evt?.detail?.button;
    if (b === GamepadButton.BUMPER_LEFT || b === GamepadButton.BUMPER_RIGHT) {
      const i = TABS.indexOf(tab) + (b === GamepadButton.BUMPER_RIGHT ? 1 : -1);
      setTab(TABS[(i + TABS.length) % TABS.length]);
    }
  };

  const me = S.me();
  const bat = S.battery();

  return (
    <Focusable className="kumo-root" flow-children="row" onButtonDown={onButtonDown} noFocusRing>
      <Focusable className="kumo-rail" flow-children="column" noFocusRing ref={railRef}>
        <div className="kumo-logo" role="img" aria-label="Kumo"><I.KumoMark />kumo</div>
        <NavItem t="steam" tab={tab} setTab={setTab} focusTab={focusTab} label={me.name}>
          {me.avatar ? <img className="kumo-avatar" src={me.avatar} alt="" /> : <span className="kumo-avatar" />}
        </NavItem>
        <NavItem t="reglages" tab={tab} setTab={setTab} focusTab={focusTab} label="Réglages"><I.IcSliders size={30} /></NavItem>
        <NavItem t="perf" tab={tab} setTab={setTab} focusTab={focusTab} label="Performance"><I.IcGauge size={30} /></NavItem>
        <NavItem t="telech" tab={tab} setTab={setTab} focusTab={focusTab} label="Téléchargements"><I.IcDownload size={30} /></NavItem>
        <NavItem t="amis" tab={tab} setTab={setTab} focusTab={focusTab} label="Amis"><I.IcFriends size={30} /></NavItem>
        <div className="kumo-rail-bottom">
          <Btnish label="Alimentation" onPress={S.openPowerMenu}><I.IcPower size={30} /></Btnish>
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
                <span className="kumo-row" style={{ gap: 6 }}><I.BatteryIcon level={bat.level} charging={bat.charging} />{Math.round(bat.level * 100)} %</span>
              </>
            )}
          </div>
        </div>
        <GameCard />
        <Focusable className="kumo-scroll" flow-children="column" noFocusRing
          onFocusCapture={(e) => { try { (e.target as HTMLElement).scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch { /* rien */ } }}>
          {tab === "steam" && <SteamTab steamMenu={steamMenu} />}
          {tab === "reglages" && <ReglagesTab />}
          {tab === "perf" && <PerfTab />}
          {tab === "telech" && <TelechTab />}
          {tab === "amis" && <AmisTab />}
        </Focusable>
        <div className="kumo-help">
          <span><Glyph b="confirm" cls="kumo-gl" />Choisir</span>
          <span><Glyph b="cancel" cls="kumo-gl" />Fermer</span>
          <span><Glyph b="lb" cls="kumo-gl" /><Glyph b="rb" cls="kumo-gl" />Rubrique</span>
        </div>
      </Focusable>
    </Focusable>
  );
};

const NavItem: FC<{ t: Tab; tab: Tab; setTab: (t: Tab) => void; focusTab: (t: Tab) => void; label: string; children: ReactNode }> = ({
  t, tab, setTab, focusTab, label, children,
}) => {
  const props: any = { onGamepadFocus: () => focusTab(t), preferredFocus: tab === t };
  return (
    <Focusable className={`kumo-nav ${tab === t ? "kumo-on" : ""}`} onActivate={() => setTab(t)} onClick={() => setTab(t)}
      aria-current={tab === t ? "page" : undefined} noFocusRing {...props}>
      {children}
      <span style={{ maxWidth: 108, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
    </Focusable>
  );
};

const Btnish: FC<{ label: string; onPress: () => void; children: ReactNode }> = ({ label, onPress, children }) => {
  const last = useRef(0);
  const run = () => { if (Date.now() - last.current > 250) { last.current = Date.now(); onPress(); } };
  return (
    <Focusable className="kumo-nav" onActivate={run} onClick={run} noFocusRing>
      {children}<span>{label}</span>
    </Focusable>
  );
};

// ---------------------------------------------------------------------------------------------
const GameCard: FC = () => {
  const g = S.runningGame();
  if (!g) return null;
  const icon = S.appIcon(g.appid);
  return (
    <div className="kumo-card kumo-game">
      {icon ? <img className="kumo-cover" src={icon} alt="" /> : <div className="kumo-cover" aria-hidden="true" />}
      <div className="kumo-col">
        <span className="kumo-t1">{g.name}</span>
        <span className="kumo-t2">En cours depuis {duration((Date.now() - g.startedAt) / 1000)}</span>
      </div>
      <Btn className="kumo-red" onPress={() => { S.quitGame(g.appid); S.closeMenus(); }}><I.IcClose size={18} />Quitter</Btn>
    </div>
  );
};

// ---------------------------------------------------------------------------------------------
const SteamTab: FC<{ steamMenu: ReactNode }> = ({ steamMenu }) => {
  const me = S.me();
  return (
    <>
      <h1 className="kumo-pill">Bonjour {me.name}</h1>
      <span className="kumo-sub">Le menu de Steam</span>
      <div className="kumo-steam">{steamMenu}</div>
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

const ReglagesTab: FC = () => {
  const [bright, setBrightLocal] = useOptimistic(S.brightness.get);
  const [dev, setDev] = useState<S.OutputDevice | null>(null);
  const [vol, setVolLocal] = useOptimistic(() => dev?.volume ?? null);
  const [, force] = useState(0);
  const refresh = () => force((n) => n + 1);

  useEffect(() => {
    let alive = true;
    const load = () => S.getOutputDevice().then((d) => alive && setDev(d));
    load();
    const id = setInterval(load, 1500);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const wifiOn = S.wifi.get();
  const plane = S.airplaneMode.get();
  const night = S.nightMode.get();
  const dnd = S.doNotDisturb.get();
  const theme = useTheme();
  const glyphs = useGlyphStyle();

  return (
    <>
      <h1 className="kumo-pill">Réglages rapides</h1>
      <Focusable className="kumo-grid2" flow-children="grid" noFocusRing>
        {S.brightness.available() ? (
          <SliderTile color="yellow" icon={<I.IcSun />} title="Luminosité" value={bright}
            onChange={(v) => { setBrightLocal(v); S.brightness.set(v); }} />
        ) : (
          // TV ou écran externe : Steam ne peut pas régler sa luminosité.
          <div className="kumo-tile kumo-off" aria-disabled="true">
            <div className="kumo-th"><I.IcSun />Luminosité</div>
            <span className="kumo-ts">Réglable avec la TV</span>
          </div>
        )}
        <SliderTile color="cyan" icon={<I.IcVolume />} title="Volume" value={dev ? vol : null}
          onChange={(v) => { if (dev) { setVolLocal(v); S.setOutputVolume(dev.id, v); } }} />
        <SwitchTile color="violet" light icon={<I.IcWifi />} title="Wi-Fi" on={wifiOn}
          sub={wifiOn ? (S.wifi.name() ?? "Activé") : "Désactivé"} onToggle={() => { S.wifi.set(!wifiOn); setTimeout(refresh, 400); }} />
        <SwitchTile color="green" icon={<I.IcPlane />} title="Mode avion" on={plane}
          sub={plane ? "Activé" : "Désactivé"} onToggle={() => { S.airplaneMode.set(!plane); setTimeout(refresh, 400); }} />
        {S.nightMode.available() && S.nightMode.native() ? (
          <SwitchTile color="pink" light icon={<I.IcMoon />} title="Mode nuit" on={night}
            sub={night ? "Filtre chaud activé" : "Filtre chaud désactivé"} onToggle={() => { S.nightMode.set(!night); setTimeout(refresh, 400); }} />
        ) : (
          // Écran sans gestion des couleurs (TV…) : filtre de Kumo, sur l'interface seulement.
          <SwitchTile color="pink" light icon={<I.IcMoon />} title="Mode nuit" on={getKumoNight()}
            sub={getKumoNight() ? "Filtre chaud (menus)" : "Filtre chaud désactivé"} onToggle={() => { setKumoNight(!getKumoNight()); refresh(); }} />
        )}
        <SwitchTile color="orange" icon={<I.IcBellOff />} title="Ne pas déranger" on={dnd}
          sub={dnd ? "Notifications coupées" : "Notifications actives"} onToggle={() => { S.doNotDisturb.set(!dnd); setTimeout(refresh, 400); }} />
      </Focusable>
      <span className="kumo-sub">Apparence de Kumo</span>
      <Focusable className="kumo-row" flow-children="row" noFocusRing>
        <Btn className={`kumo-big ${theme === "light" ? "kumo-soft kumo-picked" : ""}`} onPress={() => setTheme("light")}>
          <I.IcSun size={20} />Clair
        </Btn>
        <Btn className={`kumo-big ${theme === "dark" ? "kumo-soft kumo-picked" : ""}`} onPress={() => setTheme("dark")}>
          <I.IcMoon size={20} />Sombre
        </Btn>
        <Btn className="kumo-big" onPress={() => S.openQuickAccess(QuickAccessTab.Settings)}>
          <I.IcBluetooth size={20} />Bluetooth et plus
        </Btn>
      </Focusable>
      <span className="kumo-sub">Boutons affichés</span>
      <Focusable className="kumo-grid2" flow-children="grid" noFocusRing>
        {PADS.map((p) => (
          <Btn key={p.s} className={`kumo-big kumo-pad ${glyphs === p.s ? "kumo-soft kumo-picked" : ""}`} onPress={() => setGlyphStyle(p.s)} label={p.label}>
            <GlyphPreview s={p.s} /><span className="kumo-pad-name">{p.label}</span>
          </Btn>
        ))}
      </Focusable>
    </>
  );
};

// ---------------------------------------------------------------------------------------------
const PerfTab: FC = () => {
  const b = S.battery();
  return (
    <>
      <h1 className="kumo-pill">Performance</h1>
      <div className="kumo-grid3">
        <div className="kumo-card kumo-stat" style={{ borderBottomColor: "#8E6BFF" }}>
          <span className="kumo-num" style={{ color: "#4B2FD6" }}>{b.present ? `${Math.round(b.level * 100)} %` : "—"}</span>
          <span className="kumo-ts" style={{ color: "var(--muted)" }}>batterie</span>
        </div>
        <div className="kumo-card kumo-stat" style={{ borderBottomColor: "#34C3EE" }}>
          <span className="kumo-num" style={{ color: "#0F6F8F", fontSize: 24 }}>{b.charging ? "Secteur" : b.secondsLeft > 0 ? duration(b.secondsLeft) : "—"}</span>
          <span className="kumo-ts" style={{ color: "var(--muted)" }}>autonomie</span>
        </div>
        <div className="kumo-card kumo-stat" style={{ borderBottomColor: "#FF9A4D" }}>
          <span className="kumo-num" style={{ color: "#A84A0A", fontSize: 24 }}>{b.charging ? "Charge" : "Batterie"}</span>
          <span className="kumo-ts" style={{ color: "var(--muted)" }}>alimentation</span>
        </div>
      </div>
      <LinkTile color="violet" light icon={<I.IcGauge />} title="Images par seconde, TDP, affichage"
        sub="Ouvre le panneau Performance de Steam" arrow={<I.IcChevron size={22} />} onPress={() => S.openQuickAccess(QuickAccessTab.Perf)} />
      <Focusable className="kumo-grid2" flow-children="grid" noFocusRing>
        <LinkTile color="yellow" icon={<I.IcBolt />} title="Économie" sub="Réglages de performance" arrow={<I.IcChevron size={22} />}
          onPress={() => S.openQuickAccess(QuickAccessTab.Perf)} />
        <LinkTile color="green" icon={<I.IcLeaf />} title="Batterie" sub="Réglages d'alimentation" arrow={<I.IcChevron size={22} />}
          onPress={() => S.navigate("/settings/power")} />
      </Focusable>
    </>
  );
};

// ---------------------------------------------------------------------------------------------
const TelechTab: FC = () => {
  const d = S.downloads();
  const c = d.current;
  const pct = c && c.total > 0 ? Math.min(1, c.done / c.total) : 0;
  return (
    <>
      <h1 className="kumo-pill">Téléchargements</h1>
      {c ? (
        <div className="kumo-tile kumo-cyan" style={{ gap: 12 }}>
          <div className="kumo-row" style={{ gap: 14 }}>
            {S.appIcon(c.appid) ? <img className="kumo-cover" src={S.appIcon(c.appid)!} alt="" style={{ width: 60, height: 60 }} />
              : <div className="kumo-cover" style={{ width: 60, height: 60 }} />}
            <div className="kumo-col">
              <span className="kumo-t1" style={{ fontSize: 20 }}>{c.name}</span>
              <span className="kumo-ts">{c.total > 0 ? `${size(c.done)} sur ${size(c.total)}` : "En préparation"}{d.speed > 0 ? ` · ${size(d.speed)}/s` : ""}</span>
            </div>
            <span className="kumo-num">{Math.round(pct * 100)} %</span>
          </div>
          <div className="kumo-bar"><div style={{ width: `${pct * 100}%` }} /></div>
          <div className="kumo-row">
            <span className="kumo-ts" style={{ flex: 1 }}>{d.paused ? "En pause" : d.secondsLeft > 0 ? `Encore ${duration(d.secondsLeft)} environ` : ""}</span>
            {d.paused ? (
              <Btn className="kumo-dark" onPress={() => S.resumeDownload(c.appid)}><I.IcPlay />Reprendre</Btn>
            ) : (
              <Btn className="kumo-dark" onPress={() => S.pauseDownload(c.appid)}><I.IcPause size={18} />Pause</Btn>
            )}
          </div>
        </div>
      ) : (
        <div className="kumo-card kumo-empty">Aucun téléchargement en cours</div>
      )}
      {d.queue.length > 0 && <span className="kumo-sub">File d'attente ({d.queue.length})</span>}
      {d.queue.map((q) => (
        <div key={q.appid} className="kumo-card kumo-list-item">
          {S.appIcon(q.appid) ? <img className="kumo-cover" src={S.appIcon(q.appid)!} alt="" style={{ width: 46, height: 46 }} />
            : <div className="kumo-cover" style={{ width: 46, height: 46 }} />}
          <div className="kumo-col">
            <span className="kumo-t1" style={{ fontSize: 17 }}>{q.name}</span>
            <span className="kumo-t2">{q.total > 0 ? size(q.total) : "En attente"}</span>
          </div>
          <Btn className="kumo-soft kumo-icon" label="Mettre en premier" onPress={() => S.moveDownloadFirst(q.appid)}><I.IcUp size={20} /></Btn>
        </div>
      ))}
      <Btn className="kumo-big" onPress={() => S.navigate("/library/downloads")}><I.IcDownload size={20} />Page Téléchargements de Steam</Btn>
    </>
  );
};

// ---------------------------------------------------------------------------------------------
const STATES: Record<number, { label: string; dot: string; text: string }> = {
  1: { label: "En ligne", dot: "#4F7BFF", text: "#1F5FBF" },
  2: { label: "Occupé", dot: "#E8407F", text: "#A8204A" },
  3: { label: "Absent", dot: "#FFB020", text: "#8A5A00" },
  4: { label: "Absent", dot: "#FFB020", text: "#8A5A00" },
  5: { label: "Prêt à échanger", dot: "#4F7BFF", text: "#1F5FBF" },
  6: { label: "Prêt à jouer", dot: "#4F7BFF", text: "#1F5FBF" },
};
const AV_COLORS = [["#BDEFFF", "#0F6F8F"], ["#FFE3A3", "#8A5A00"], ["#FFD1DC", "#A8204A"], ["#D9F7E3", "#1E7A45"], ["#E6DEFF", "#4B2FD6"]];

const AmisTab: FC = () => {
  const list = S.friends();
  return (
    <>
      <h1 className="kumo-pill">Amis</h1>
      <Focusable className="kumo-row" flow-children="row" noFocusRing>
        <span className="kumo-btn kumo-dark">En ligne · {list.length}</span>
        <span className="kumo-btn">Tous · {S.friendsCount()}</span>
        <Btn className="kumo-soft" onPress={() => S.openQuickAccess(QuickAccessTab.Friends)}><I.IcChat size={18} />Contacts et chat</Btn>
      </Focusable>
      {list.length === 0 && <div className="kumo-card kumo-empty">Aucun ami en ligne pour l'instant</div>}
      {list.slice(0, 30).map((f, i) => {
        const st = f.game ? { label: `En jeu : ${f.game}`, dot: "#2FB866", text: "#1E7A45" } : STATES[f.state] ?? STATES[1];
        const [bg, fg] = AV_COLORS[i % AV_COLORS.length];
        return (
          <Focusable key={f.accountid} className="kumo-card kumo-list-item" flow-children="row" noFocusRing>
            {f.avatar ? <img className="kumo-av" src={f.avatar} alt="" /> : <span className="kumo-av" style={{ background: bg, color: fg }}>{f.name.slice(0, 1).toUpperCase()}</span>}
            <div className="kumo-col">
              <span className="kumo-t1" style={{ fontSize: 17 }}>{f.name}</span>
              <span className="kumo-t2 kumo-row" style={{ gap: 6, color: st.text }}><span className="kumo-dot" style={{ background: st.dot }} />{st.label}</span>
            </div>
            <Btn className="kumo-soft kumo-icon" label={`Écrire à ${f.name}`} onPress={() => { S.openChat(f.accountid); }}><I.IcChat size={20} /></Btn>
          </Focusable>
        );
      })}
    </>
  );
};
