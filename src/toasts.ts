// Bulles de notification (messages d'amis, téléchargements, Decky…) aux couleurs de Kumo.
// Steam les affiche dans une fenêtre à part, ouverte depuis ce même contexte : on la retrouve par
// son nom (« notificationtoasts_uidNN », même numéro que le volet « QuickAccess_uidNN »).
// window.open avec une adresse vide ne fait que rendre la fenêtre existante ; si elle n'existe pas,
// la fenêtre vide créée est refermée aussitôt.
import * as UI from "@decky/ui";
import { getGamepadNavigationTrees } from "@decky/ui";
import { FONT_CSS } from "./fonts.generated";
import { every } from "./playing";
import { themeDoc, unthemeDoc } from "./ui/theme";

/* eslint-disable @typescript-eslint/no-explicit-any */
const STYLE_ID = "kumo-toast-style";
// Classes connues de Decky (absentes de ses types, présentes à l'exécution).
const T: any = (UI as any).toastClasses ?? (window as any).DFL?.toastClasses ?? {};
let doc: Document | null = null;
let stopTimer: (() => void) | null = null;
let lastTry = 0;
let seen: Document | null = null; // fenêtre retrouvée, gardée même quand « Habiller le volet » est coupé

function css(): string {
  const tpl = [T.ShortTemplate, T.StandardTemplate].filter(Boolean).map((c: string) => `.${c}:not(.kumo-pad)`);
  if (!tpl.length) return "";
  const all = tpl.join(",");
  const each = (s: string) => tpl.map((t: string) => `${t} ${s}`).join(",");
  const title = [T.Title && `.${T.Title}`, ...tpl.map((t: string) => `${t}>div>div:first-child`)].filter(Boolean).join(",");
  return `${FONT_CSS}
:root{--kt-card:#FFFFFF;--kt-line:#E4DDF5;--kt-ink:#2A1F3D;--kt-muted:#7A7092;--kt-shadow:rgba(60,40,120,.18)}
html[data-kumo-theme=dark]{--kt-card:#231D3D;--kt-line:#3A3160;--kt-ink:#EEEAFB;--kt-muted:#A9A1C6;--kt-shadow:rgba(0,0,0,.5)}
${all}{background:var(--kt-card)!important;background-image:none!important;border:2px solid var(--kt-line)!important;border-radius:18px!important;box-sizing:border-box;overflow:hidden;
  box-shadow:0 10px 26px var(--kt-shadow)!important;font-family:"Kumo Nunito",sans-serif!important}
${each("*")}{font-family:"Kumo Nunito",sans-serif!important;color:var(--kt-muted)!important;background-color:transparent!important;text-shadow:none!important}
${title}{font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;color:var(--kt-ink)!important}
${title.split(",").map((s) => `${s} *`).join(",")}{font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;color:var(--kt-ink)!important}
${each("img")}{border-radius:12px!important}
${T.NewIndicator ? `.${T.NewIndicator}{background:#6C4CF1!important}` : ""}
`;
}

export function toastDoc(): Document | null { return find(); }
function find(): Document | null {
  if (seen?.defaultView && !seen.defaultView.closed) return seen;
  seen = null;
  const tree = getGamepadNavigationTrees().find((t: any) => /^QuickAccess/.test(t?.m_ID ?? ""));
  const qa: Document | undefined = tree?.m_Root?.m_element?.ownerDocument;
  const m = qa?.title?.match(/^QuickAccess_(uid\d+)$/);
  if (!m) return null;
  // Une seule tentative par minute si la fenêtre n'existe pas (pas de fenêtre vide qui clignote).
  if (Date.now() - lastTry < 60000) return null;
  lastTry = Date.now();
  const name = `notificationtoasts_${m[1]}`;
  const w: Window | null = window.open("", name);
  if (!w) return null;
  try {
    if (w.location.href === "about:blank" || w.document.title !== name) { w.close(); return null; }
  } catch { return null; }
  lastTry = 0;
  seen = w.document;
  return seen;
}

function attach() {
  const d = find();
  if (!d) return;
  themeDoc(d);
  const text = css();
  let st = d.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!st) { st = d.createElement("style"); st.id = STYLE_ID; d.head.appendChild(st); }
  if (st.textContent !== text) st.textContent = text;
  doc = d;
}

export function startToastTheme() {
  stopToastTheme();
  lastTry = 0;
  try { attach(); } catch (e) { console.error("[Kumo] notifications", e); }
  stopTimer = every(5000, () => { try { attach(); } catch { /* réessai */ } }, 5000);
}

export function stopToastTheme() {
  stopTimer?.();
  stopTimer = null;
  // Les bulles de Kumo utilisent la même fenêtre : tant qu'elles sont là, elle garde l'apparence choisie.
  try { doc?.getElementById(STYLE_ID)?.remove(); if (!doc?.getElementById("kumo-pad-style")) unthemeDoc(doc); } catch { /* fenêtre fermée */ }
  doc = null;
}
