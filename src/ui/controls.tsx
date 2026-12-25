import { Focusable } from "@decky/ui";
import { FC, ReactNode, useRef, useState } from "react";
import { Glyph } from "./glyphs";
import { pct, t } from "../i18n";

/* eslint-disable @typescript-eslint/no-explicit-any */

// Un clic souris déclenche parfois onClick ET onActivate : on ne garde qu'un seul appel.
export function useOnce(fn?: () => void) {
  const last = useRef(0);
  return () => {
    const now = Date.now();
    if (now - last.current < 250) return;
    last.current = now;
    fn?.();
  };
}

export const Btn: FC<{ children: ReactNode; onPress?: () => void; className?: string; label?: string; onBlur?: () => void }> = ({ children, onPress, className = "", label, onBlur }) => {
  const run = useOnce(onPress);
  return (
    <Focusable className={`kumo-btn ${className}`} aria-label={label} onActivate={run} onClick={run} onBlur={onBlur} noFocusRing>
      {children}
    </Focusable>
  );
};

export const SwitchTile: FC<{
  color: string; light?: boolean; icon: ReactNode; title: string; on: boolean; sub: string; onToggle: () => void;
}> = ({ color, light, icon, title, on, sub, onToggle }) => {
  const run = useOnce(onToggle);
  return (
    <Focusable className={`kumo-tile kumo-${color} ${light ? "kumo-light" : ""}`} onActivate={run} onClick={run} noFocusRing
      role="switch" aria-checked={on} aria-label={title}>
      <div className="kumo-th">{icon}{title}</div>
      <div className="kumo-row">
        <span className={`kumo-sw ${on ? "kumo-on" : ""}`} />
        <span className="kumo-ts">{sub}</span>
      </div>
    </Focusable>
  );
};

// Tuile qui ouvre un panneau de Steam (quand Kumo ne peut pas piloter le réglage lui-même).
export const LinkTile: FC<{ color: string; light?: boolean; icon: ReactNode; title: string; sub: string; onPress: () => void; arrow?: ReactNode }> = ({
  color, light, icon, title, sub, onPress, arrow,
}) => {
  const run = useOnce(onPress);
  return (
    <Focusable className={`kumo-tile kumo-${color} ${light ? "kumo-light" : ""}`} onActivate={run} onClick={run} noFocusRing>
      <div className="kumo-th">{icon}{title}<span className="kumo-right">{arrow}</span></div>
      <span className="kumo-ts">{sub}</span>
    </Focusable>
  );
};

// Curseur : à la manette, A active le réglage (gauche / droite changent la valeur),
// A ou B le valide. Sans réglage actif, gauche / droite passent à la tuile voisine.
// max > 1 (volume poussé jusqu'à 150 %) : la barre couvre 0 → max, avec un repère à 100 %
// et la part au-delà de 100 % en rouge.
export const SliderTile: FC<{
  color: string; light?: boolean; icon: ReactNode; title: string; value: number | null; step?: number; max?: number; onChange: (v: number) => void;
}> = ({ color, light, icon, title, value, step = 0.05, max = 1, onChange }) => {
  const v = value ?? 0;
  const [editing, setEditingState] = useState(false);
  const editRef = useRef(false);
  const setEditing = (on: boolean) => { editRef.current = on; setEditingState(on); };
  const set = (x: number) => onChange(Math.round(Math.min(max, Math.max(0, x)) * 100) / 100);
  const fromPointer = (e: any) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * max);
  };
  const toggle = useOnce(() => setEditing(!editRef.current));
  const props: any = {
    onActivate: toggle,
    onCancel: () => { if (!editRef.current) return false; setEditing(false); return true; },
    onGamepadBlur: () => setEditing(false),
    onMoveLeft: () => { if (!editRef.current) return false; set(v - step); return true; },
    onMoveRight: () => { if (!editRef.current) return false; set(v + step); return true; },
    onMoveUp: () => editRef.current,
    onMoveDown: () => editRef.current,
    actionDescriptionMap: { 0: editRef.current ? t("Valider") : t("Régler") },
  };
  return (
    <Focusable className={`kumo-tile kumo-${color} ${light ? "kumo-light" : ""} ${editing ? "kumo-editing" : ""}`} noFocusRing role="slider"
      aria-label={title} aria-valuemin={0} aria-valuemax={Math.round(max * 100)} aria-valuenow={Math.round(v * 100)} {...props}>
      <div className="kumo-th">{icon}{title}<span className="kumo-right kumo-ts">{value === null ? "—" : pct(v)}</span></div>
      <div className="kumo-track" onClick={fromPointer}>
        <div className="kumo-fill" style={{ width: `${(Math.min(v, max) / max) * 100}%` }} />
        {max > 1 && v > 1 && <div className="kumo-over" style={{ left: `${100 / max}%`, width: `${((Math.min(v, max) - 1) / max) * 100}%` }} />}
        {max > 1 && <div className="kumo-mark" style={{ left: `${100 / max}%` }} aria-hidden="true" />}
        <div className="kumo-knob" style={{ left: `${(Math.min(v, max) / max) * 100}%` }} />
      </div>
      <div className="kumo-hint">{editing ? <>{t("◀ ▶ régler ·")}<Glyph b="confirm" cls="kumo-gl" />{t("valider")}</> : <><Glyph b="confirm" cls="kumo-gl" />{t("pour régler")}</>}</div>
    </Focusable>
  );
};
