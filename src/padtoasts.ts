// Manette connectée / déconnectée « façon succès Xbox » (maquette O). Steam affiche sa petite notification
// (« Contrôleur connecté · Manette Xbox One ») dans la fenêtre des notifications ; Kumo la reconnaît grâce au
// texte traduit par Steam lui-même et met son propre contenu animé à sa place : une seule bulle, au même
// endroit, aussi longtemps que Steam la garde. Phrases en anglais par défaut, en français si Steam est en français.
import * as UI from "@decky/ui";
import { isFr, t } from "./i18n";
import { toastDoc } from "./toasts";
import { themeDoc } from "./ui/theme";

/* eslint-disable @typescript-eslint/no-explicit-any */
const KEY = "kumo:padtoast";
const STYLE_ID = "kumo-pad-style";
const TC: any = (UI as any).toastClasses ?? (window as any).DFL?.toastClasses ?? {};

const FR_ON = ["Le meilleur joueur du monde vient de se connecter !", "Bagarre en vue ?!", "Un challenger approche !", "Manette en main, l’aventure commence.",
  "Prêt à tout casser ?", "Le joueur légendaire est de retour.", "Mode coop activé !", "Échauffez vos pouces !", "Quelqu’un a dit « revanche » ?",
  "La partie peut commencer !", "Nouveau héros en approche.", "Le canapé est complet !", "Attention, ça va chauffer.", "Pouces prêts, cerveau aussi ?",
  "La légende reprend du service.", "Un nouveau rival est apparu !", "Batterie chargée, ego aussi.", "On ne lâche rien !", "Que le meilleur gagne !",
  "Insert coin… ou presque."];
const EN_ON = ["The world’s best player just joined!", "Brawl incoming?!", "A new challenger approaches!", "Controller in hand, the adventure begins.",
  "Ready to wreck it?", "The legend is back.", "Co-op mode activated!", "Warm up those thumbs!", "Did someone say “rematch”?", "Let the game begin!",
  "A new hero approaches.", "The couch is full!", "Things are about to heat up.", "Thumbs ready, brain too?", "The legend is back in action.",
  "A new rival has appeared!", "Battery charged, ego too.", "Never give up!", "May the best player win!", "Insert coin… almost."];
const FR_OFF = ["Le joueur a pris la fuite…", "Déjà fini ? Lâcheur !", "À la prochaine, champion.", "La manette part en pause café.", "Rage quit détecté.",
  "Un héros est tombé.", "Plus de batterie, plus de courage ?", "On se reverra…"];
const EN_OFF = ["The player fled…", "Done already? Quitter!", "See you next time, champ.", "Controller on a coffee break.", "Rage quit detected.",
  "A hero has fallen.", "Out of battery, out of courage?", "We’ll meet again…"];

let last = "";
const pick = (list: string[]) => {
  let p = last;
  for (let i = 0; i < 8 && p === last; i++) p = list[Math.floor(Math.random() * list.length)];
  last = p;
  return p;
};

const PAD = "M7.2 7h9.6a5 5 0 0 1 4.8 6.3l-1 3.5a2.2 2.2 0 0 1-3.8.9L15 15.6H9l-1.8 2.1a2.2 2.2 0 0 1-3.8-.9l-1-3.5A5 5 0 0 1 7.2 7z";
const padSvg = (s: number, fill: string, dot: string, slash = false) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PAD}" fill="${fill}"/><circle cx="16.4" cy="11" r="1.3" fill="${dot}"/>` +
  `<path d="M7.6 9.6v2.8M6.2 11h2.8" stroke="${dot}" stroke-width="1.5" stroke-linecap="round"/>` +
  (slash ? `<path d="M4 4l16 16" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>` : "") + `</svg>`;

const CSS = `
.kumo-pad{background:none!important;background-image:none!important;border:0!important;box-shadow:none!important;overflow:visible!important;padding:0!important}
.kumo-pad>:not(.kpd){display:none!important}
.kumo-pad .kpd{display:flex;justify-content:flex-end;align-items:center;width:100%;height:60px;margin-right:-4px}
.kumo-pad .kpd *{font-family:"Kumo Nunito",sans-serif!important}
.kumo-pad .kpd-p{position:relative;display:flex;align-items:center;height:56px;box-sizing:border-box;border-radius:30px;background-color:#FFFFFF!important;border:3px solid #6C4CF1;
  box-shadow:0 8px 18px rgba(60,40,120,.25);overflow:hidden;width:56px;animation:kpd-pill 6.4s cubic-bezier(.2,.8,.2,1) forwards}
html[data-kumo-theme=dark] .kumo-pad .kpd-p{background-color:#1C1738!important;box-shadow:0 8px 18px rgba(0,0,0,.5)}
.kumo-pad .kpd-r{position:relative;width:56px;height:56px;margin:-3px 0 -3px -3px;flex:none;border-radius:50%;background-color:#6C4CF1!important;background-image:linear-gradient(140deg,#8F6BFF,#5B3FD6)!important;
  box-shadow:0 0 0 3px rgba(255,255,255,.95),0 0 18px rgba(143,107,255,.7);display:flex;align-items:center;justify-content:center;animation:kpd-ring 6.4s cubic-bezier(.2,.8,.2,1) forwards}
.kumo-pad .kpd-r::before,.kumo-pad .kpd-r::after{content:"";position:absolute;border-radius:50%;border:3px solid #B9A6FF;inset:-5px;opacity:0;animation:kpd-wave 1s ease-out .15s both}
.kumo-pad .kpd-r::after{border-width:2px;animation-delay:.3s}
.kumo-pad .kpd-t{display:flex;flex-direction:column;gap:2px;min-width:0;padding:0 18px 0 10px;opacity:0;animation:kpd-txt 6.4s ease-out forwards}
.kumo-pad .kpd-t b{font-family:"Kumo Fredoka",sans-serif!important;font-weight:700;font-size:13.5px;line-height:1.1;color:#2A1F3D!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
html[data-kumo-theme=dark] .kumo-pad .kpd-t b{color:#EEEAFB!important}
.kumo-pad .kpd-s{display:flex;align-items:center;gap:6px;font-weight:800;font-size:11px;color:#7A6F9C!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html[data-kumo-theme=dark] .kumo-pad .kpd-s{color:#A99FC9!important}
.kumo-pad .kpd-pt{display:inline-flex;align-items:center;gap:3px;height:17px;padding:0 7px;border-radius:999px;background-color:#EEE8FF!important;color:#5B3FD6!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:700;font-size:10.5px;flex:none}
html[data-kumo-theme=dark] .kumo-pad .kpd-pt{background-color:#33295F!important;color:#C9B8FF!important}
.kumo-pad .kpd-dot{position:absolute;right:14px;top:8px;width:6px;height:6px;border-radius:50%;background-color:#3FD07A!important}
.kumo-pad .kpd-off .kpd-p{border-color:#E8407F}
.kumo-pad .kpd-off .kpd-r{background-color:#E8407F!important;background-image:linear-gradient(140deg,#FF7AB6,#E8407F)!important;box-shadow:0 0 0 3px rgba(255,255,255,.95),0 0 18px rgba(232,64,127,.6)}
.kumo-pad .kpd-off .kpd-r::before,.kumo-pad .kpd-off .kpd-r::after{border-color:#FF7AB6}
.kumo-pad .kpd-off .kpd-pt{background-color:#FFE3EF!important;color:#E8407F!important}
html[data-kumo-theme=dark] .kumo-pad .kpd-off .kpd-pt{background-color:#3E1E30!important;color:#FF7AB6!important}
.kumo-pad .kpd-off .kpd-dot{background-color:#FF7AB6!important}
@keyframes kpd-ring{0%{transform:scale(.2);opacity:0}6%{transform:scale(1.12);opacity:1}10%,100%{transform:scale(1);opacity:1}}
@keyframes kpd-wave{0%{transform:scale(.8);opacity:.8}100%{transform:scale(1.6);opacity:0}}
@keyframes kpd-pill{0%,8%{width:56px;border-radius:30px;border-right-width:3px}16%,88%{width:calc(100% + 4px);border-radius:30px 0 0 30px;border-right-width:0}
  96%{width:56px;border-radius:30px;border-right-width:3px;opacity:1}100%{width:56px;border-radius:30px;opacity:0}}
@keyframes kpd-txt{0%,12%{opacity:0;transform:translateX(16px)}19%,84%{opacity:1;transform:none}89%,100%{opacity:0;transform:none}}
`;

let observer: MutationObserver | null = null;
let obsDoc: Document | null = null;
let timer: number | undefined;

const token = (k: string, fb: string) => {
  try { return String((window as any).LocalizationManager?.m_mapTokens?.get(k) ?? fb); } catch { return fb; }
};

function decorate(root: HTMLElement) {
  const sel = TC.ShortTemplate ? `.${TC.ShortTemplate}` : null;
  const cards: HTMLElement[] = sel ? [...(root.matches?.(sel) ? [root] : []), ...Array.from(root.querySelectorAll<HTMLElement>(sel))] : [];
  if (!cards.length) return;
  const on = token("Notification_ControllerConnected", "Controller connected").trim().toLowerCase();
  const off = token("Notification_ControllerDisconnected", "Controller disconnected").trim().toLowerCase();
  for (const card of cards) {
    if (card.dataset.kumoPad) continue;
    const lines = Array.from(card.querySelectorAll<HTMLElement>("div")).filter((d) => !d.children.length && d.textContent?.trim());
    const title = lines[0]?.textContent?.trim().toLowerCase() ?? "";
    const isOn = title === on, isOff = title === off;
    if (!isOn && !isOff) continue;
    card.dataset.kumoPad = "1";
    const name = (lines[1]?.textContent ?? "").replace(/ /g, " ").trim();
    const phrase = pick(isOn ? (isFr ? FR_ON : EN_ON) : (isFr ? FR_OFF : EN_OFF));
    const sub = isOn ? name : name ? t("{n} déconnectée", { n: name }) : "";
    const d = card.ownerDocument;
    const box = d.createElement("div");
    box.className = `kpd${isOff ? " kpd-off" : ""}`;
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
    box.innerHTML = `<div class="kpd-p"><span class="kpd-r">${padSvg(31, "#fff", isOff ? "#E8407F" : "#6C4CF1", isOff)}</span>` +
      `<span class="kpd-t"><b>${esc(phrase)}</b><span class="kpd-s"><span class="kpd-pt">${isOff ? "−1" : "+1"} ${padSvg(11, isOff ? "#FF7AB6" : "#8F6BFF", "#fff")}</span>${esc(sub)}</span></span>` +
      `<span class="kpd-dot"></span></div>`;
    card.classList.add("kumo-pad");
    card.appendChild(box);
    // Steam pose la case en bas de sa petite fenêtre (81 px) : elle déborde sur la barre du bas de Kumo.
    // La bulle remonte en haut de la fenêtre (la place libre au-dessus de la case).
    try {
      const top = card.getBoundingClientRect().top;
      if (top > 2) box.style.marginTop = `${-Math.round(top - 2)}px`;
    } catch { /* mesure impossible : la bulle reste à sa place */ }
  }
}

function attach() {
  const d = toastDoc();
  if (!d) return;
  if (obsDoc === d && observer) return;
  observer?.disconnect();
  themeDoc(d);
  if (!d.getElementById(STYLE_ID)) {
    const st = d.createElement("style");
    st.id = STYLE_ID;
    st.textContent = CSS;
    d.head.appendChild(st);
  }
  observer = new (d.defaultView as any).MutationObserver((ms: MutationRecord[]) => {
    for (const m of ms) m.addedNodes.forEach((n) => { if ((n as any).nodeType === 1) { try { decorate(n as HTMLElement); } catch (e) { console.error("[Kumo] manette", e); } } });
  });
  observer!.observe(d.body, { childList: true, subtree: true });
  obsDoc = d;
}

export const padToastOn = (): boolean => { try { return localStorage.getItem(KEY) !== "0"; } catch { return true; } };
export function setPadToastOn(on: boolean) {
  try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* stockage indisponible */ }
  if (on) startPadToasts(); else stopPadToasts();
}
export function startPadToasts() {
  stopPadToasts();
  if (!padToastOn()) return;
  try { attach(); } catch (e) { console.error("[Kumo] manette", e); }
  timer = window.setInterval(() => { try { attach(); } catch { /* réessai */ } }, 5000);
}
export function stopPadToasts() {
  if (timer) window.clearInterval(timer);
  timer = undefined;
  observer?.disconnect();
  observer = null;
  try { obsDoc?.getElementById(STYLE_ID)?.remove(); } catch { /* fenêtre fermée */ }
  obsDoc = null;
}
// Accès de test : fait comme si Steam affichait la notification (connexion ou déconnexion).
(window as any).__kumoPadTest = (off = false) => {
  const d = toastDoc();
  if (!d || !TC.ShortTemplate) return "pas de fenêtre";
  const card = d.createElement("div");
  card.className = TC.ShortTemplate;
  const on = token(off ? "Notification_ControllerDisconnected" : "Notification_ControllerConnected", "Controller connected");
  card.innerHTML = `<div><div><div>${on}</div></div><div>Manette Xbox One</div></div>`;
  decorate(card);
  return card.classList.contains("kumo-pad") ? "ok" : "non reconnu";
};
