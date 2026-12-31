// Manette connectée / déconnectée « façon succès Xbox » (maquette O). Steam affiche sa petite notification
// (« Contrôleur connecté · Manette Xbox One ») dans la fenêtre des notifications ; Kumo la reconnaît grâce au
// texte traduit par Steam lui-même et met son propre contenu animé à sa place : une seule bulle, au même
// endroit, aussi longtemps que Steam la garde. Dessin « écran arcade » (maquette AR2) : tout est écrit en points, comme la barre du jukebox.
// Phrases en anglais par défaut, en français si Steam est en français.
import * as UI from "@decky/ui";
import { logScreen } from "./diag";
import { bitmap, Dot, dots, fitDots } from "./dots";
import { FONT_CSS } from "./fonts.generated";
import { isFr, t } from "./i18n";
import { every } from "./playing";
import { toastDoc } from "./toasts";
import { themeDoc, unthemeDoc } from "./ui/theme";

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

// Icônes en points.
const PIC = {
  pad: bitmap("...###...###.../.#############./####.#####.####/###...###.#.###/####.#####.####/###############/#####.....#####/####.......####/.##.........##."),
  ach: bitmap("..#######../###########/#.#######.#/#.#######.#/.#########./...#####.../....###..../.....#...../....###..../..#######.."),
  dl: bitmap("....###..../....###..../....###..../.#########./..#######../...#####.../....###..../.....#...../.........../###########"),
  msg: bitmap(".#########./###########/###########/##.##.##.##/###########/###########/.#########./..###....../..##......./..#........"),
  on: bitmap("...####.../..######../..######../..######../...####.../........../..######../.########./##########/##########"),
  other: bitmap(".....#...../....###..../...#####.../..#######../..#######../..#######../.#########./###########/.........../....###...."),
};
const SLASH: Dot[] = Array.from({ length: 13 }, (_, i): Dot => [i + 1, i - 2]);
const wide = (on: Dot[]) => Math.max(...on.map(([x]) => x)) + 1, tall = (on: Dot[]) => Math.max(...on.map(([, y]) => y)) + 1;
// De vrais disques : à cette taille, des traits de longueur nulle disparaissent par endroits.
const dotSvg = (on: Dot[], w: number, h: number, p: number, cls = "") => {
  const q = p * (p < 1.7 ? 0.6 : 0.47), n = (v: number) => v.toFixed(2);
  return `<svg class="${cls}" aria-hidden="true" width="${n(w * p)}" height="${n(h * p)}"><path d="${on.map(([x, y]) =>
    `M${n((x + 0.5) * p - q)} ${n((y + 0.5) * p)}a${n(q)} ${n(q)} 0 1 0 ${n(2 * q)} 0a${n(q)} ${n(q)} 0 1 0-${n(2 * q)} 0`).join("")}"/></svg>`;
};
const padPic = (off: boolean) => {
  const p = 1.9, on = PIC.pad, w = wide(on), h = tall(on);
  if (!off) return dotSvg(on, w, h, p);
  const cut = new Set(SLASH.flatMap(([x, y]) => [x - 1, x, x + 1].map((a) => `${a},${y}`)));
  return `<span class="kpd-cut">${dotSvg(on.filter((d) => !cut.has(d.join())), w, h, p, "kpd-dim")}${dotSvg(SLASH, w, h, p)}</span>`;
};
// Ami : la première lettre de son pseudo ; sinon son image.
const letter = (name: string) => { const c = [...name].find((x) => /[\p{L}\p{N}]/u.test(x))?.toUpperCase(); return c ? dots(c) : null; };

const width = (text: string) => dots(text)?.w ?? 0;
/** Texte réparti sur une ou deux lignes de largeur proche ; « … » seulement s'il ne tient vraiment pas. */
export function splitDots(text: string, room: number): string[] {
  if (width(text) <= room) return [text];
  const words = text.split(" ");
  let best: string[] | null = null, size = Infinity;
  for (let i = 1; i < words.length; i++) {
    if (/^[!?:;»]/.test(words[i])) continue; // jamais un « ! » seul en début de ligne
    const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")], m = Math.max(...pair.map(width));
    if (m < size) { best = pair; size = m; }
  }
  if (best && size <= room) return best;
  let k = 0;
  while (k < words.length && width(words.slice(0, k + 1).join(" ")) <= room) k++;
  return k ? [words.slice(0, k).join(" "), fitDots(words.slice(k).join(" "), room)] : [fitDots(text, room)];
}
const ROOM = 228; // largeur laissée au texte, bulle ouverte
const row = (text: string, p: number, cls = "") => { const d = dots(text)!; return dotSvg(d.on.map(([x, y]): Dot => [x, y + 2]), d.w, 11, p, `kpd-l ${cls}`); };
// Une ligne de la bulle (titre ou détail), sur « lines » lignes au plus. Trop longue malgré tout : elle défile une fois, puis reste sur sa fin.
function block(text: string, p: number, cls: string, lines: number): { html: string; lines: number } {
  if (!text) return { html: "", lines: 0 };
  const label = `role="img" aria-label="${esc(text)}"`;
  if (!dots(text)) return { html: `<span class="${cls} kpd-plain" style="-webkit-line-clamp:${lines}">${esc(text)}</span>`, lines }; // japonais, emoji… : écriture normale
  const room = Math.floor(ROOM / p), two = splitDots(text, room);
  if (two.length <= lines && !two[two.length - 1].endsWith("…")) return { html: `<span class="${cls}" ${label}>${two.map((x) => row(x, p)).join("")}</span>`, lines: two.length };
  if (lines > 1 && cls === "kpd-h") return { html: `<span class="${cls}" ${label}>${two.map((x) => row(x, p)).join("")}</span>`, lines: two.length };
  const one = fitDots(text, Math.floor((ROOM + 420) / p)), far = Math.max(0, Math.ceil(width(one) - room) + 1);
  return { html: `<span class="${cls}" ${label}>${row(one, p, "kpd-run").replace("<svg ", `<svg style="--far:${-(far * p).toFixed(1)}px" `)}</span>`, lines: 1 };
}

const CSS = `${FONT_CSS}
.kumo-pad{background:none!important;background-image:none!important;border:0!important;box-shadow:none!important;overflow:visible!important;padding:0!important}
.kumo-pad>:not(.kpd){display:none!important}
.kumo-pad .kpd{--c:#8F6BFF;--l:#C9B8FF;--g:143,107,255;display:flex;justify-content:flex-end;align-items:center;width:100%;height:64px;margin-right:-4px}
.kumo-pad .kpd-off{--c:#FF4D7E;--l:#FF8FB4;--g:255,77,126}
.kumo-pad .kpd-k-on{--c:#3FD07A;--l:#8FF0B8;--g:63,208,122}
.kumo-pad .kpd-k-ach{--c:#FFC531;--l:#FFDF8A;--g:255,197,49}
.kumo-pad .kpd-k-dl{--c:#3FC2E8;--l:#9BE4FA;--g:63,194,232}
.kumo-pad .kpd-p{position:relative;display:flex;align-items:center;gap:10px;height:62px;width:62px;box-sizing:border-box;padding:0 0 0 7px;border:2px solid var(--c);border-radius:17px;overflow:hidden;
  background-color:#0B0819!important;background-image:radial-gradient(rgba(190,175,255,.075) .8px,transparent 1px)!important;background-size:3.2px 3.2px!important;
  box-shadow:0 8px 18px rgba(0,0,0,.45),0 0 14px rgba(var(--g),.35);animation:kpd-pill 6.4s cubic-bezier(.2,.8,.2,1) forwards}
.kumo-pad .kpd-r{width:44px;height:44px;flex:none;box-sizing:border-box;border:2px solid var(--c);border-radius:12px;display:flex;align-items:center;justify-content:center;overflow:hidden;
  background-color:rgba(var(--g),.13)!important;box-shadow:0 0 10px rgba(var(--g),.35);animation:kpd-ring 6.4s cubic-bezier(.2,.8,.2,1) forwards}
.kumo-pad .kpd-r img{width:100%;height:100%;object-fit:cover;display:block;border-radius:0!important}
.kumo-pad .kpd svg{display:block;flex:none;overflow:visible;fill:#fff}
.kumo-pad .kpd-cut{position:relative;display:block}
.kumo-pad .kpd-cut svg+svg{position:absolute;left:0;top:0}
.kumo-pad .kpd-dim{opacity:.62}
.kumo-pad .kpd-t{display:flex;flex-direction:column;gap:1px;flex:none;width:${ROOM + 2}px;opacity:0;animation:kpd-txt 6.4s ease-out forwards}
.kumo-pad .kpd-h,.kumo-pad .kpd-s{display:flex;flex-direction:column;align-items:flex-start;overflow:hidden;padding:0 2px 1px;margin:0 -2px -1px;filter:drop-shadow(0 0 2.5px rgba(var(--g),.55))}
.kumo-pad .kpd .kpd-h svg{fill:#F6F0E2}
.kumo-pad .kpd .kpd-s svg{fill:var(--l)}
.kumo-pad .kpd-h svg+svg{margin-top:-.8px}
.kumo-pad .kpd-s svg+svg{margin-top:-1.6px}
.kumo-pad .kpd-plain{display:-webkit-box;-webkit-box-orient:vertical;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600;font-size:13px;line-height:1.15;color:#F6F0E2!important;filter:none}
.kumo-pad .kpd-s.kpd-plain{font-family:"Kumo Nunito",sans-serif!important;font-weight:800;font-size:11px;line-height:1.2;color:var(--l)!important}
.kumo-pad .kpd-run{animation:kpd-run 6.4s linear forwards}
/* « Réduire les animations » : bulle ouverte d'emblée, texte long laissé sur son début. */
@media (prefers-reduced-motion: reduce){.kumo-pad .kpd-r,.kumo-pad .kpd-run{animation:none!important}
  .kumo-pad .kpd-p{animation:none!important;width:calc(100% + 4px);border-radius:17px 0 0 17px;border-right-width:0}
  .kumo-pad .kpd-t{animation:none!important;opacity:1}}
@keyframes kpd-ring{0%{transform:scale(.2);opacity:0}6%{transform:scale(1.12);opacity:1}10%,100%{transform:scale(1);opacity:1}}
@keyframes kpd-pill{0%{width:62px;border-radius:17px;border-right-width:2px;transform:scale(.6);opacity:0}5%,8%{width:62px;border-radius:17px;border-right-width:2px;transform:none;opacity:1}
  16%,88%{width:calc(100% + 4px);border-radius:17px 0 0 17px;border-right-width:0}96%{width:62px;border-radius:17px;border-right-width:2px;opacity:1}100%{width:62px;border-radius:17px;opacity:0}}
@keyframes kpd-txt{0%,12%{opacity:0;transform:translateX(16px)}19%,84%{opacity:1;transform:none}89%,100%{opacity:0;transform:none}}
@keyframes kpd-run{0%,28%{transform:none}72%,100%{transform:translateX(var(--far))}}
`;

let observer: MutationObserver | null = null;
let obsDoc: Document | null = null;
let stopTimer: (() => void) | null = null;

const token = (k: string, fb: string) => {
  try { return String((window as any).LocalizationManager?.m_mapTokens?.get(k) ?? fb); } catch { return fb; }
};

// Types de notifications reconnus d'après les textes traduits par Steam (maquette P) ; le reste est « autre ».
type Kind = "pad" | "msg" | "on" | "ach" | "dl" | "other";
export const BUBBLE_KINDS: { k: Kind; label: string }[] = [
  { k: "pad", label: t("Manettes") }, { k: "msg", label: t("Messages") }, { k: "on", label: t("Amis en ligne ou en jeu") },
  { k: "ach", label: t("Succès") }, { k: "dl", label: t("Téléchargements terminés") }, { k: "other", label: t("Autres notifications") },
];
const bkey = (k: Kind) => (k === "pad" ? KEY : `kumo:bubble:${k}`);
// « Autres » : désactivé tant qu'on ne l'active pas (la bulle résumait mal des notifications importantes de Steam :
// batterie faible, synchronisation cloud, invitations) ; les autres bulles sont activées par défaut.
export const bubbleOn = (k: Kind): boolean => {
  try { const v = localStorage.getItem(bkey(k)); return k === "other" ? v === "1" : v !== "0"; } catch { return k !== "other"; }
};
const anyOn = () => BUBBLE_KINDS.some((x) => bubbleOn(x.k));
export function setBubbleOn(k: Kind, on: boolean) {
  try { localStorage.setItem(bkey(k), on ? "1" : "0"); } catch { /* stockage indisponible */ }
  if (anyOn()) startPadToasts(); else stopPadToasts();
}
// « %1$s est en ligne » → expression qui retrouve le pseudo ou le jeu.
const pattern = (k: string): RegExp | null => {
  const v = token(k, "");
  if (!v) return null;
  const parts = norm(v.replace(/<[^>]+>/g, "")).split(/%(?:\d\$)?s/);
  return new RegExp(`^${parts.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("(.+)")}$`, "i");
};
const ONLINE_FB = [/^(?:est\s+(?:maintenant\s+)?)?en\s+ligne$/i, /^(?:is\s+(?:now\s+)?)?online$/i];
const GAME_FB = [
  // « En jeu : Celeste », pas « En jeu, je reviens » (message d'un ami) : la ponctuation de Steam est exigée.
  /^(?:joue\s+(?:maintenant\s+)?à\s+|en\s+jeu\s*[:·-]\s*)(.+)$/i,
  /^(?:is\s+(?:now\s+)?playing\s+|in-?game\s*[:·-]\s*)(.+)$/i,
  /^(?:en\s+jeu|in-?game)$/i,
];
// Notifications avec avatar qui ne sont pas des messages : invitation, échange, cadeau, commentaire, diffusion…
// On reconnaît les tournures de Steam, pas des mots isolés : « je te fais un cadeau ? » écrit par un ami reste un
// message. (« \b » ne voit pas les lettres accentuées : « vous a invité » et « échange » passaient au travers.)
const NON_MSG_FRIEND = new RegExp([
  "vous\\s+(?:a|ont)\\s+(?:invité|envoyé|offert|proposé|ajouté)", "vous\\s+invite\\s+à", "^(?:nouvelle\\s+)?invitation(?!\\p{L})",
  "^(?:nouvelles?\\s+)?demandes?\\s+(?:de\\s+contact|d['’]ami|de\\s+chat|d['’]échange)", "(?:offre|proposition)\\s+d['’]échange",
  "a\\s+(?:commenté|laissé\\s+un\\s+commentaire)", "^nouveau\\s+commentaire", "a\\s+(?:lancé|commencé)\\s+une\\s+diffusion", "a\\s+rejoint\\s+(?:votre|la|le)(?!\\p{L})",
  "liste\\s+de\\s+souhaits", "^cadeau$", "reçu\\s+un\\s+cadeau", "remote\\s+play",
  "invited\\s+you", "(?:has\\s+)?sent\\s+you\\s+an?\\s+(?:friend|trade|gift|invite)", "^(?:new\\s+)?(?:friend\\s+request|invite|invitation)(?!\\p{L})", "trade\\s+offer",
  "voice\\s+chat\\s+request", "incoming\\s+voice", "(?:commented|left\\s+a\\s+comment)\\s+on", "^new\\s+comment", "started\\s+(?:a\\s+)?broadcast", "has\\s+joined\\s+(?:your|the)(?!\\p{L})",
  "on\\s+your\\s+wishlist", "^gift$", "received\\s+a\\s+gift",
].join("|"), "iu");
export const isSystemNote = (text: string) => NON_MSG_FRIEND.test(norm(text));
export const gameOf = (text: string): string | null => { for (const r of GAME_FB) { const m = r.exec(norm(text)); if (m) return m[1] ?? ""; } return null; };
const norm = (s: string) => s.replace(/[\u00a0\u202f\u2009]/g, " ").replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));

// Lit les lignes de texte du toast Steam (y compris quand un <div> contient des <span>), sans lire notre .kpd.
function extractLines(card: HTMLElement): string[] {
  const out: string[] = [];
  for (const d of Array.from(card.querySelectorAll<HTMLElement>("div"))) {
    if (d.closest(".kpd")) continue;
    const txt = norm(d.textContent ?? "");
    if (!txt) continue;
    if (Array.from(d.querySelectorAll<HTMLElement>("div")).some((c) => !c.closest(".kpd") && norm(c.textContent ?? ""))) continue;
    if (out[out.length - 1] !== txt) out.push(txt);
  }
  if (!out.length) {
    const raw = (card.innerText || card.textContent || "").split(/\r?\n/).map(norm).filter(Boolean);
    out.push(...raw);
  }
  return out;
}

// Fenêtre des notifications restée à une mauvaise échelle (manette qui s'éteint au moment où l'écran change) : elle est alors
// plus étroite que la case de Steam, tout paraît énorme et coupé. On ramène le contenu à la largeur réellement disponible.
const NEED = 320; // case de Steam : 300 px, plus 20 px de marge à gauche
export const fitScale = (room: number) => (room > 0 && room < NEED * 0.95 ? Math.max(0.25, room / NEED) : 1);
function fitWindow(d: Document) {
  const k = fitScale(d.defaultView?.innerWidth ?? 0);
  if (k < 1) d.documentElement.style.setProperty("zoom", String(k)); else d.documentElement.style.removeProperty("zoom");
}
const onResize = () => { try { if (obsDoc) fitWindow(obsDoc); } catch { /* fenêtre fermée */ } };

// Steam pose la case en bas de sa petite fenêtre (81 px) : elle déborderait sur la barre du bas de Kumo.
// La bulle remonte en haut de la fenêtre (la place libre au-dessus de la case).
function lift(card: HTMLElement, box: HTMLElement) {
  try {
    const top = card.getBoundingClientRect().top;
    if (top > 2) box.style.marginTop = `${-Math.round(top - 2)}px`;
  } catch { /* mesure impossible : la bulle reste à sa place */ }
}

function decorate(root: HTMLElement) {
  const sel = TC.ShortTemplate ? `.${TC.ShortTemplate}` : null;
  if (!sel) return;
  const cards = new Set<HTMLElement>();
  if (root.matches?.(sel)) cards.add(root);
  const parentCard = root.closest?.(sel) as HTMLElement | null;
  if (parentCard) cards.add(parentCard);
  root.querySelectorAll?.<HTMLElement>(sel).forEach((c) => cards.add(c));
  if (!cards.size) return;
  const padOn = norm(token("Notification_ControllerConnected", "Controller connected")).toLowerCase();
  const padOff = norm(token("Notification_ControllerDisconnected", "Controller disconnected")).toLowerCase();
  const dlTitle = norm(token("Notification_DownloadComplete_Title", "Download complete")).toLowerCase();
  const achTitle = norm(token("Notification_Achievement_Title", "Achievement")).toLowerCase();
  const onlinePats = [
    "Notification_FriendOnline_Body",
    "Notification_FriendOnline_Body_Short",
    "Notification_FriendOnline_Body_DesktopToast",
    "Notification_FriendOnline_Online_Body_DesktopToast",
  ].map(pattern).filter((r): r is RegExp => !!r);
  const gamePats = [
    "Notification_FriendInGame_Body",
    "Notification_FriendInGame_Body_Short",
    "Notification_FriendInGame_Body_DesktopToast",
    "Notification_FriendInGame_Body_ShortToast",
  ].map(pattern).filter((r): r is RegExp => !!r);
  for (const card of cards) {
    const lines = extractLines(card);
    const title = lines[0] ?? "", body = lines[1] ?? "";
    const img = Array.from(card.querySelectorAll<HTMLImageElement>("img")).find((i) => !i.closest(".kpd"))?.src || "";
    // Toast encore vide (en cours de montage par React) : on attend le texte avant de décider.
    if (!title && !body) continue;
    const sig = `${title}\n${body}\n${img}`;
    if (card.dataset.kumoSig === sig) continue;
    // Si Steam réutilise la même carte DOM pour une autre notification, on nettoie l'ancienne bulle.
    card.querySelectorAll(".kpd").forEach((b) => b.remove());
    card.classList.remove("kumo-pad");
    delete card.dataset.kumoPad;
    card.dataset.kumoSig = sig;
    const low = title.toLowerCase();
    const avatar = /avatars?\.|steamstatic\.com\/.*avatar|\/avatar/i.test(img);
    let kind: Kind = "other", off = false, head = title, text = body;
    const bodyLow = body.toLowerCase();
    const full = title && body ? `${title} ${body}` : title || body;
    const gameMatch = [...gamePats, ...GAME_FB].map((r) => (body ? r.exec(body) : null) ?? r.exec(full)).find(Boolean);
    const onlineMatch = !gameMatch && [...onlinePats, ...ONLINE_FB].some((r) => (body && r.test(body)) || r.test(full));
    if (low === padOn || low === padOff) {
      kind = "pad"; off = low === padOff;
      head = pick(!off ? (isFr ? FR_ON : EN_ON) : (isFr ? FR_OFF : EN_OFF));
      text = off ? (body ? t("{n} déconnectée", { n: body }) : "") : body;
    } else if (low === dlTitle) {
      kind = "dl"; head = t("Prêt à jouer !"); text = body;
    } else if (low === achTitle || bodyLow === achTitle) {
      kind = "ach"; head = low === achTitle ? body || title : title; text = t("Succès débloqué");
    } else if (gameMatch || onlineMatch) {
      kind = "on";
      const g = gameMatch && gameMatch.length > 1 ? norm(gameMatch[gameMatch.length - 1] ?? "") : "";
      text = g ? t("joue à {g}", { g }) : gameMatch ? t("En jeu") : t("vient de se connecter");
    } else if (avatar && title && body && !isSystemNote(body) && !isSystemNote(title)) {
      kind = "msg";
    }
    if (!bubbleOn(kind)) continue;
    card.dataset.kumoPad = "1";
    const friend = kind === "msg" || kind === "on" ? letter(head) : null;
    const pic = kind === "pad" ? padPic(off) : friend ? dotSvg(friend.on, friend.w, 7, 3.2) : img ? `<img src="${esc(img)}" alt="">` : dotSvg(PIC[kind], wide(PIC[kind]), tall(PIC[kind]), 2.3);
    const d = card.ownerDocument;
    const box = d.createElement("div");
    box.className = `kpd kpd-k-${kind}${off ? " kpd-off" : ""}`;
    const h = block(head, 1.32, "kpd-h", 2), sub = block(text, 1.12, "kpd-s", h.lines > 1 ? 1 : 2);
    box.innerHTML = `<div class="kpd-p"><span class="kpd-r">${pic}</span><span class="kpd-t">${h.html}${sub.html}</span></div>`;
    card.classList.add("kumo-pad");
    card.appendChild(box);
    lift(card, box);
  }
  try { if (root.isConnected) { fitWindow(root.ownerDocument); logScreen("notifications", root); } } catch { /* mesure impossible */ }
}

function attach() {
  const d = toastDoc();
  if (!d) return;
  themeDoc(d); // relu à chaque passage : l'apparence a pu être retirée avec « Habiller le volet »
  if (obsDoc === d && observer) return;
  observer?.disconnect();
  obsDoc?.defaultView?.removeEventListener("resize", onResize);
  let st = d.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!st) { st = d.createElement("style"); st.id = STYLE_ID; d.head.appendChild(st); }
  if (st.textContent !== CSS) st.textContent = CSS;
  observer = new (d.defaultView as any).MutationObserver((ms: MutationRecord[]) => {
    for (const m of ms) m.addedNodes.forEach((n) => {
      if ((n as any).nodeType !== 1) return;
      const el = n as HTMLElement;
      if (el.classList.contains("kpd") || el.closest(".kpd")) return;
      try { decorate(el); } catch (e) { console.error("[Kumo] manette", e); }
    });
  });
  observer!.observe(d.body, { childList: true, subtree: true });
  obsDoc = d;
  d.defaultView?.addEventListener("resize", onResize);
}

export const padToastOn = (): boolean => { try { return localStorage.getItem(KEY) !== "0"; } catch { return true; } };
export function setPadToastOn(on: boolean) { setBubbleOn("pad", on); }
export function startPadToasts() {
  stopPadToasts();
  if (!anyOn()) return;
  try { attach(); } catch (e) { console.error("[Kumo] manette", e); }
  stopTimer = every(5000, () => { try { attach(); } catch { /* réessai */ } }, 5000);
}
const clean = (root: ParentNode) => {
  root.querySelectorAll(".kpd").forEach((b) => b.remove());
  root.querySelectorAll<HTMLElement>(".kumo-pad,[data-kumo-sig]").forEach((c) => { c.classList.remove("kumo-pad"); delete c.dataset.kumoPad; delete c.dataset.kumoSig; });
};
export function stopPadToasts() {
  stopTimer?.();
  stopTimer = null;
  observer?.disconnect();
  observer = null;
  // Bulle encore à l'écran : la notification de Steam reprend sa forme (sinon les deux textes s'affichaient ensemble).
  try { obsDoc?.defaultView?.removeEventListener("resize", onResize); obsDoc?.documentElement.style.removeProperty("zoom"); if (obsDoc) clean(obsDoc); obsDoc?.getElementById(STYLE_ID)?.remove(); if (obsDoc && !obsDoc.getElementById("kumo-toast-style")) unthemeDoc(obsDoc); } catch { /* fenêtre fermée */ }
  obsDoc = null;
}
// Accès de test : fait comme si Steam affichait une notification (titre, texte, image) et dit ce que Kumo en fait.
(window as any).__kumoPadTest = (title?: string, body = "Manette Xbox One", img = "", html = false) => {
  const d = toastDoc();
  if (!d || !TC.ShortTemplate) return "pas de fenêtre";
  const card = d.createElement("div");
  card.className = TC.ShortTemplate;
  card.innerHTML = `<div>${img ? `<img src="${img}">` : ""}</div><div><div><div>${title ?? token("Notification_ControllerConnected", "Controller connected")}</div></div><div>${body}</div></div>`;
  decorate(card);
  return html ? card.querySelector(".kpd")?.outerHTML ?? "" : card.querySelector(".kpd")?.className ?? "non transformée";
};
