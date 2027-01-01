// Tuile Alimentation de l'accueil TV (maquette AY3) : une pile mascotte dont l'humeur suit la charge, la santé de la
// batterie, puis les joueurs J1 à J4 avec la charge de leur manette (maquette AZ1). X retourne la tuile : minuteur de veille, limite de charge, mode éco, veille.
// La limite et la puissance passent par SteamOS Manager ; sur une machine qui ne l'a pas, leur raccourci est caché.
import { callable } from "@decky/api";
import { Focusable } from "@decky/ui";
import { FC, ReactNode, useEffect, useRef, useState } from "react";
import { minutesText, pct as pctText, t } from "../i18n";
import * as L from "../library";
import { usePowerEstimate } from "../power";
import { onSleepChange, setSleep, SLEEP_STEPS, sleepLeft, sleepStep, suspendNow } from "../sleeptimer";
import { every } from "../playing";
import * as S from "../steam";
import { IconId, KIcon } from "./iconset";
import { Press } from "./Pages";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface PadBattery { v: number; p: number; pct?: number; lvl?: number }
export interface PowerState { health: number; pads: PadBattery[]; limit: number | null; tdp: { w: number; min: number; max: number } | null }
const powerState = callable<[], PowerState>("power_state");
const powerSet = callable<[what: string, value: number], PowerState>("power_set");

// ---------- Calculs (testés) ----------
export type Mood = "laugh" | "smile" | "calm" | "sad" | "panic";
/** Couleur : vert, jaune sous 50 %, orange sous 30 %, rose sous 15 % ; toujours verte sur secteur. */
export const batLevel = (b: S.Battery) => (b.plugged || !b.present || b.level >= 0.5 ? "ok" : b.level >= 0.3 ? "mid" : b.level >= 0.15 ? "low" : "crit");
export const mood = (b: S.Battery): Mood =>
  b.charging && !b.full ? "laugh" : b.plugged || !b.present ? "smile" : b.level >= 0.3 ? "calm" : b.level >= 0.15 ? "sad" : "panic";
/** Puissance du mode éco : 8 W sur un Steam Deck (15 W au plus), la même proportion ailleurs. */
export const ecoWatts = (p: { min: number; max: number }) => Math.max(p.min, Math.round((p.max * 8) / 15));
/** Limite suivante : 100 % puis retour à la limite d'avant (80 % si aucune). */
export const nextLimit = (limit: number, kept: number) => (limit < 100 ? 100 : kept >= 50 && kept < 100 ? kept : 80);
/** « 1 h » plutôt que « 1 h 00 ». */
export const hours = (min: number) => (min % 60 ? minutesText(min) : `${min / 60} h`);
// Manettes vues par Steam, dans l'ordre des joueurs. Les commandes du Deck (type 4) ne comptent pas : J1 est la première manette.
export const levelText = (n: number): string => ["", t("Faible"), t("Moyenne"), t("Bonne"), t("Pleine")][n] ?? "";
export interface SteamPad { x: number; i: number; v: number; p: number; bat: number }
const DECK = 4, VALVE = 0x28de;
export const steamPads = (list: any[]): SteamPad[] => list.filter((c) => c && c.eControllerType !== DECK)
  .map((c) => ({ x: c.nXInputIndex >= 0 ? c.nXInputIndex : 99, i: c.nControllerIndex, v: c.unVendorID, p: c.unProductID, bat: c.ucBatteryLevel }))
  .sort((a, b) => a.x - b.x || a.i - b.i).slice(0, 4);
const padLevel = (b?: { pct?: number; lvl?: number }) => (!b ? 0 : b.pct != null ? Math.max(1, Math.min(4, Math.ceil(b.pct / 25))) : b.lvl ?? 0);
/** Charge de chaque joueur, de 1 à 4 (0 : inconnue, manette avec fil par exemple). Steam annonce 100 % pour une Xbox
 *  quelle que soit sa charge : on lit Linux, et Steam seulement pour ses propres manettes. Deux manettes du même
 *  modèle se suivent par leur place (nControllerIndex), qui ne change pas quand on inverse deux joueurs dans Steam. */
export function players(steam: SteamPad[], linux: PadBattery[]): number[] {
  const left = [...linux], out = new Map<SteamPad, number>();
  const byPlug = [...steam].sort((a, b) => a.i - b.i);
  // D'abord le même modèle ; puis le même fabricant, car certains pilotes changent le numéro de modèle.
  for (const same of [(s: SteamPad, l: PadBattery) => s.v === l.v && s.p === l.p, (s: SteamPad, l: PadBattery) => s.v === l.v]) {
    for (const s of byPlug) {
      if (out.has(s)) continue;
      const k = left.findIndex((l) => same(s, l));
      if (k >= 0) out.set(s, padLevel(left.splice(k, 1)[0]));
    }
  }
  return steam.map((s) => out.get(s) ?? (s.v === VALVE && s.bat > 0 ? padLevel({ pct: s.bat }) : 0));
}

// ---------- État lu dans le moteur ----------
let known: PowerState | null = null; // gardé d'un passage à l'autre sur l'accueil
const readPads = (): SteamPad[] => { try { return steamPads((window as any).ControllerStore?.m_controllerList ?? []); } catch { return []; } };
function usePowerState(): [PowerState | null, (what: string, value: number) => void, SteamPad[]] {
  const [st, setSt] = useState(known);
  const [pads, setPads] = useState(readPads);
  const live = useRef(true), busy = useRef(false);
  const take = (r: PowerState) => { known = r; if (live.current) setSt(r); };
  useEffect(() => {
    live.current = true;
    const read = () => { if (!busy.current) powerState().then((r) => { if (!busy.current) take(r); }).catch(() => { /* la minute suivante */ }); };
    // Toutes les minutes, et aussitôt qu'une manette arrive ou part (relu une fois de plus : sa charge arrive après elle).
    let seen = "", again = 0, last = 0;
    const check = () => {
      const l = readPads(), sig = JSON.stringify(l);
      if (sig !== seen) { seen = sig; again = 2; setPads(l); }
      if (again-- > 0 || Date.now() - last >= 60_000) { last = Date.now(); read(); }
    };
    check();
    const stop = every(5000, check);
    return () => { live.current = false; stop(); };
  }, []);
  return [st, (what, value) => {
    if (busy.current) return;
    busy.current = true;
    powerSet(what, value).then(take).catch(() => { /* valeur inchangée */ }).finally(() => { busy.current = false; });
  }, pads];
}
function useSleep() {
  const [, bump] = useState(0);
  useEffect(() => onSleepChange(() => bump((n) => n + 1)), []);
}

// ---------- La mascotte ----------
const INK = "#241A45";
const dots = <><circle cx="40" cy="56" r="4.4" fill={INK} /><circle cx="60" cy="56" r="4.4" fill={INK} /></>;
const stroke = (d: string) => <path d={d} fill="none" stroke={INK} strokeWidth="4" />;
const FACES: Record<Mood, ReactNode> = {
  laugh: <>{stroke("M35 57q5-7 10 0M55 57q5-7 10 0")}<path d="M41 66h18q-1 11-9 11t-9-11z" fill={INK} /></>,
  smile: <>{dots}{stroke("M41 67q9 9 18 0")}</>,
  calm: <>{dots}{stroke("M43 69h14")}</>,
  sad: <>{dots}{stroke("M42 72q8-7 16 0")}</>,
  panic: <>{stroke("M37 52l8 5-8 5M63 52l-8 5 8 5")}{stroke("M41 73q4.5-6 9 0t9 0")}</>,
};
const Mascot: FC<{ level: number; face: Mood }> = ({ level, face }) => {
  const h = 70 * Math.min(1, Math.max(0, level));
  return (
    <svg className="kp-pw-ms" aria-hidden="true" viewBox="0 0 100 100" width="58" height="58" strokeLinecap="round" strokeLinejoin="round">
      <rect x="39" y="6" width="22" height="13" rx="5" fill={INK} />
      <rect x="23" y="17" width="54" height="77" rx="15" fill="#fff" />
      <clipPath id="kp-pw-clip"><rect x="26" y="20" width="48" height="71" rx="12" /></clipPath>
      <rect className="kp-pw-fill" x="23" y={91 - h} width="54" height={h + 3} clipPath="url(#kp-pw-clip)" />
      <rect x="23" y="17" width="54" height="77" rx="15" fill="none" stroke={INK} strokeWidth="6.5" />
      <g className="kp-pw-face">{FACES[face]}</g>
    </svg>
  );
};

// ---------- La tuile ----------
const TURN = 560;
const KEPT = "kumo:charge-limit";
const Chip: FC<{ ic?: IconId; children: ReactNode }> = ({ ic, children }) => <i>{ic && <KIcon n={ic} size={15} />}<span>{children}</span></i>;
export const PowerTile: FC<{ bat: S.Battery; game?: L.Game }> = ({ bat, game }) => {
  const est = usePowerEstimate(bat.present ? game?.appid : undefined);
  const [st, set, steam] = usePowerState();
  useSleep();
  // 0 : le devant ; 1 : le dos est là, encore caché (avant et après le demi-tour) ; 2 : tuile retournée.
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const front = useRef<HTMLDivElement>(null), back = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const refocus = useRef(false);
  // Veille : le premier appui demande, le second endort. La question s'efface au bout de 5 s ou si la sélection part.
  const [ask, setAsk] = useState(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { if (!ask) return; const id = window.setTimeout(() => setAsk(0), 5000); return () => window.clearTimeout(id); }, [ask]);
  const open = () => {
    window.clearTimeout(timer.current);
    setStep(1);
    // Le dos prend la sélection avant que le devant ne cesse d'être un bouton : Steam ne la perd jamais.
    timer.current = window.setTimeout(() => { back.current?.querySelector<HTMLElement>(".kp-pw-o")?.focus(); setStep(2); }, 40);
  };
  const close = (keep: boolean) => {
    if (step !== 2) return;
    setAsk(0);
    refocus.current = keep;
    window.clearTimeout(timer.current);
    setStep(1);
    timer.current = window.setTimeout(() => setStep(0), TURN);
  };
  useEffect(() => { if (step === 1 && refocus.current) { refocus.current = false; front.current?.querySelector<HTMLElement>(".kp-pw")?.focus(); } }, [step]);

  const lvl = batLevel(bat), crit = bat.present && lvl === "crit";
  const full = bat.plugged && bat.level >= 0.995;
  // Une seule durée : celle du jeu à reprendre quand Kumo l'a mesurée, sinon l'estimation de Steam.
  const gameMin = bat.present && !bat.plugged && est?.minutes ? est.minutes : 0;
  const steamMin = bat.present && !bat.plugged && bat.secondsLeft > 0 ? bat.secondsLeft / 60 : 0;
  const left = gameMin ? t("≈ {d} de jeu", { d: minutesText(gameMin) }) : steamMin ? t("Encore {d}", { d: minutesText(steamMin) }) : "";
  const sub = !bat.present ? "" : full ? t("Chargée") : bat.charging ? t("En charge") : bat.plugged ? t("Branché") : crit ? t("Branche ton Deck !") : left;
  const sleep = sleepLeft(), pads = players(steam, st?.pads ?? []);
  const padsText = pads.map((n, k) => `${t("J{n}", { n: k + 1 })}${n ? ` : ${levelText(n)}` : ""}`).join(", ");
  const limited = bat.present && bat.plugged && st?.limit != null && st.limit < 100;
  const face = (
    <>
      <span className="kp-pw-pic"><Mascot level={bat.present ? bat.level : 1} face={mood(bat)} /></span>
      <span className="kp-pw-r">
        <span className="kp-pw-t"><b>{bat.present ? pctText(bat.level) : t("Secteur")}</b><span>{bat.charging && !full && <KIcon n="eclair" size={15} />}{sub}</span></span>
        {/* Une pastille qui n'a pas la place passe à la ligne, cachée : jamais coupée. */}
        <span className="kp-pw-c">
          {sleep > 0 && <Chip ic="temps">{t("Veille dans {d}", { d: hours(sleep) })}</Chip>}
          {limited && <Chip>{t("Limite à {p}", { p: pctText(st!.limit! / 100) })}</Chip>}
          {crit && left && <Chip>{left}</Chip>}
          {!crit && gameMin > 0 && <Chip><span className="kp-pw-g">{game?.name}</span></Chip>}
          {bat.present && !!st?.health && <Chip ic="favori">{t("Santé {p}", { p: pctText(st.health / 100) })}</Chip>}
        </span>
      </span>
      <span className="kp-pw-sep" />
      <span className="kp-pw-js">
        {[0, 1, 2, 3].map((k) => (
          <span key={k} className={`kp-pw-j${pads[k] == null ? " kp-pw-off" : ` kp-pw-l${pads[k]}`}`}>
            <b>{t("J{n}", { n: k + 1 })}</b>
            {pads[k] > 0 && <span>{[1, 2, 3, 4].map((c) => <i key={c} className={c <= pads[k] ? "kp-pw-x" : ""} />)}</span>}
          </span>
        ))}
      </span>
    </>
  );
  const cls = `kp-card kp-pw kp-pw-${lvl}`;

  const i = SLEEP_STEPS.indexOf(sleepStep());
  const eco = !!st?.tdp && st.tdp.w < st.tdp.max;
  const opts: { k: string; ic: IconId; label: string; val: ReactNode; on?: boolean; ok: string; run: () => void }[] = [
    { k: "min", ic: "temps", label: t("Minuteur"), val: sleep ? hours(sleep) : t("Non"), on: sleep > 0, ok: t("Changer"), run: () => setSleep(SLEEP_STEPS[(i + 1) % SLEEP_STEPS.length]) },
  ];
  if (bat.present && st?.limit != null) opts.push({ k: "lim", ic: "batterie-charge", label: t("Limite"), val: pctText(st.limit / 100), on: st.limit >= 100, ok: t("Changer"), run: () => {
    if (st.limit! < 100) localStorage.setItem(KEPT, String(st.limit));
    set("limit", nextLimit(st.limit!, Number(localStorage.getItem(KEPT))));
  } });
  if (st?.tdp) opts.push({ k: "eco", ic: "eco", label: t("Mode éco"), val: eco ? `${st.tdp.w} W` : t("Non"), on: eco, ok: t("Changer"), run: () => set("tdp", eco ? st.tdp!.max : ecoWatts(st.tdp!)) });
  opts.push({ k: ask ? "sleep kp-pw-ask" : "sleep", ic: "nuit", label: ask ? t("Confirmer ?") : t("Veille"), val: <KIcon n="aller" size={15} />, ok: ask ? t("Confirmer") : t("Mettre en veille"), run: () => {
    if (!ask) return setAsk(Date.now());
    if (Date.now() - ask < 400) return; // double appui involontaire
    close(true); suspendNow();
  } });
  const backPad: any = {
    onSecondaryButton: () => close(true), onSecondaryActionDescription: t("Retourner"),
    onCancel: () => { close(true); return true; }, onCancelActionDescription: t("Retour"),
  };
  return (
    <div className={`kp-pw-box${step ? " kp-pw-turning" : ""}${step === 2 ? " kp-pw-turned" : ""}`}>
      <div className="kp-pw-side" ref={front}>
        {step === 2 ? <div className={cls} aria-hidden="true">{face}</div> : (
          <Press className={`${cls} kp-widget-btn`} label={`${t("Batterie")} · ${bat.present ? pctText(bat.level) : t("Secteur")}${sub ? ` · ${sub}` : ""}${padsText ? ` · ${padsText}` : ""}`} okLabel={t("Réglages d'alimentation")}
            onPress={() => S.navigate("/settings/power")} pad={{ onSecondaryButton: open, onSecondaryActionDescription: t("Retourner") }}>{face}</Press>
        )}
      </div>
      {step > 0 && (
        // La manette part vers une autre tuile : le devant revient, sans reprendre la sélection.
        <div className="kp-pw-side kp-pw-back" ref={back} onFocus={(e: any) => { if (ask && !(e.target as HTMLElement).closest(".kp-pw-sleep")) setAsk(0); }}
          onBlur={(e: any) => { const to = e.relatedTarget as Node | null; if (to && !e.currentTarget.contains(to)) close(false); }}>
          <Focusable className="kp-card kp-pw-k" flow-children="grid" noFocusRing {...backPad}>
            {opts.map((o) => (
              <Press key={o.ic} className={`kp-pw-o kp-pw-${o.k}${o.on ? " kp-pw-on" : ""}`} label={`${o.label}${typeof o.val === "string" ? ` : ${o.val}` : ""}`} okLabel={o.ok} onPress={o.run}>
                <u><KIcon n={o.ic} size={20} /></u><b>{o.label}</b><small>{o.val}</small>
              </Press>
            ))}
          </Focusable>
        </div>
      )}
    </div>
  );
};
