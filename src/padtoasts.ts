// Manette connectée / déconnectée « façon succès Xbox » (maquette O). Steam affiche sa petite notification
// (« Contrôleur connecté · Manette Xbox One ») dans la fenêtre des notifications ; Kumo la reconnaît grâce au
// texte traduit par Steam lui-même et met son propre contenu animé à sa place : une seule bulle, au même
// endroit, aussi longtemps que Steam la garde. Phrases en anglais par défaut, en français si Steam est en français.
import * as UI from "@decky/ui";
import { FONT_CSS } from "./fonts.generated";
import { isFr, t } from "./i18n";
import { every } from "./playing";
import { toastDoc } from "./toasts";
import { themeDoc, unthemeDoc } from "./ui/theme";
import { iconSvg } from "./ui/iconset";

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

// Manette du jeu d'icônes en currentColor (la bulle décide de la couleur) ; déconnectée, barrée d'un trait
// comme avant (le jeu n'a pas de « manette barrée »), même épaisseur de trait que l'icône.
const padSvg = (s: number, slash = false) => {
  const svg = iconSvg("manette", s);
  return slash ? svg.replace("</svg>", '<path d="M4 4l16 16" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>') : svg;
};

const CSS = `${FONT_CSS}
.kumo-pad{background:none!important;background-image:none!important;border:0!important;box-shadow:none!important;overflow:visible!important;padding:0!important}
.kumo-pad>:not(.kpd){display:none!important}
.kumo-pad .kpd{display:flex;justify-content:flex-end;align-items:center;width:100%;height:64px;margin-right:-4px}
.kumo-pad .kpd *{font-family:"Kumo Nunito",sans-serif!important}
.kumo-pad .kpd-p{position:relative;display:flex;align-items:center;height:60px;box-sizing:border-box;border-radius:30px;background-color:#FFFFFF!important;border:3px solid #6C4CF1;
  box-shadow:0 8px 18px rgba(60,40,120,.25);overflow:visible;width:60px;animation:kpd-pill 6.4s cubic-bezier(.2,.8,.2,1) forwards}
html[data-kumo-theme=dark] .kumo-pad .kpd-p{background-color:#1C1738!important;box-shadow:0 8px 18px rgba(0,0,0,.5)}
.kumo-pad .kpd-r{position:relative;width:60px;height:60px;margin:-3px 0 -3px -3px;flex:none;border-radius:50%;background-color:#6C4CF1!important;background-image:linear-gradient(140deg,#8F6BFF,#5B3FD6)!important;
  box-shadow:0 0 0 3px rgba(255,255,255,.95),0 0 18px rgba(143,107,255,.7);display:flex;align-items:center;justify-content:center;animation:kpd-ring 6.4s cubic-bezier(.2,.8,.2,1) forwards}
.kumo-pad .kpd-r::before,.kumo-pad .kpd-r::after{content:"";position:absolute;border-radius:50%;border:3px solid #B9A6FF;inset:-5px;opacity:0;animation:kpd-wave 1s ease-out .15s both}
.kumo-pad .kpd-r::after{border-width:2px;animation-delay:.3s}
/* « Réduire les animations » : plus d'ondes autour du rond (la bulle elle-même s'ouvre et se ferme toujours). */
@media (prefers-reduced-motion: reduce){.kumo-pad .kpd-r::before,.kumo-pad .kpd-r::after{animation:none!important;opacity:0!important}
  .kumo-pad .kpd-r{animation:none!important}.kumo-pad .kpd-p{animation:none!important;width:calc(100% + 4px);border-radius:30px 0 0 30px;border-right-width:0}
  .kumo-pad .kpd-t{animation:none!important;opacity:1}}
.kumo-pad .kpd-t{display:flex;flex-direction:column;gap:2px;min-width:0;overflow:hidden;padding:0 24px 0 10px;opacity:0;animation:kpd-txt 6.4s ease-out forwards}
.kumo-pad .kpd-t b{font-family:"Kumo Fredoka",sans-serif!important;font-weight:700;font-size:14.5px;line-height:1.15;color:#2A1F3D!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
html[data-kumo-theme=dark] .kumo-pad .kpd-t b{color:#EEEAFB!important}
.kumo-pad .kpd-s{display:flex;align-items:center;gap:6px;font-weight:800;font-size:12px;color:#625B78!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html[data-kumo-theme=dark] .kumo-pad .kpd-s{color:#A99FC9!important}
.kumo-pad .kpd-pt{display:inline-flex;align-items:center;gap:3px;height:18px;padding:0 7px;border-radius:999px;background-color:#EEE8FF!important;color:#5B3FD6!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:700;font-size:11px;flex:none}
html[data-kumo-theme=dark] .kumo-pad .kpd-pt{background-color:#33295F!important;color:#C9B8FF!important}
.kumo-pad .kpd-dot{position:absolute;right:10px;top:8px;width:6px;height:6px;border-radius:50%;background-color:#3FD07A!important}
.kumo-pad .kpd-off .kpd-p{border-color:#E8407F}
.kumo-pad .kpd-off .kpd-r{background-color:#E8407F!important;background-image:linear-gradient(140deg,#FF7AB6,#E8407F)!important;box-shadow:0 0 0 3px rgba(255,255,255,.95),0 0 18px rgba(232,64,127,.6)}
.kumo-pad .kpd-off .kpd-r::before,.kumo-pad .kpd-off .kpd-r::after{border-color:#FF7AB6}
.kumo-pad .kpd-off .kpd-pt{background-color:#FFE3EF!important;color:#E8407F!important}
html[data-kumo-theme=dark] .kumo-pad .kpd-off .kpd-pt{background-color:#3E1E30!important;color:#FF7AB6!important}
.kumo-pad .kpd-off .kpd-dot{background-color:#FF7AB6!important}
.kumo-pad .kpd-r.kpd-img{background-color:#fff!important;background-image:none!important;padding:3px;box-sizing:border-box;overflow:hidden}
.kumo-pad .kpd-r img{width:100%;height:100%;border-radius:50%!important;object-fit:cover;display:block}
.kumo-pad .kpd-r svg{flex:none}
.kumo-pad .kpd-r{color:#fff!important}
.kumo-pad .kpd-pt svg{flex:none}
.kumo-pad .kpd-two .kpd-l{display:flex;align-items:center;gap:6px;min-width:0}
.kumo-pad .kpd-two .kpd-l b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-line-clamp:1}
.kumo-pad .kpd-m{font-weight:700;font-size:12px;line-height:1.2;color:#625B78!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
html[data-kumo-theme=dark] .kumo-pad .kpd-m{color:#A99FC9!important}
.kumo-pad .kpd-k-on .kpd-p{border-color:#1FA85A}.kumo-pad .kpd-k-on .kpd-r{background-image:linear-gradient(140deg,#3FD07A,#178A48)!important;box-shadow:0 0 0 3px rgba(255,255,255,.95),0 0 16px rgba(63,208,122,.6)}
.kumo-pad .kpd-k-on .kpd-pt{background-color:#DDF7E8!important;color:#178A48!important}html[data-kumo-theme=dark] .kumo-pad .kpd-k-on .kpd-pt{background-color:#173D2A!important;color:#7FE3A8!important}
.kumo-pad .kpd-k-ach .kpd-p{border-color:#E8A11A}.kumo-pad .kpd-k-ach .kpd-r{background-image:linear-gradient(140deg,#FFC531,#C98200)!important;box-shadow:0 0 0 3px rgba(255,255,255,.95),0 0 16px rgba(255,197,49,.6)}
.kumo-pad .kpd-k-ach .kpd-pt{background-color:#FFF1C4!important;color:#9A6500!important}html[data-kumo-theme=dark] .kumo-pad .kpd-k-ach .kpd-pt{background-color:#3E3320!important;color:#FFD15A!important}
.kumo-pad .kpd-k-ach .kpd-dot{background-color:#FFC531!important}
.kumo-pad .kpd-k-dl .kpd-p{border-color:#0B6E8E}.kumo-pad .kpd-k-dl .kpd-r{background-image:linear-gradient(140deg,#3FC2E8,#0B6E8E)!important;box-shadow:0 0 0 3px rgba(255,255,255,.95),0 0 16px rgba(63,194,232,.6)}
.kumo-pad .kpd-k-dl .kpd-pt{background-color:#DDF4FC!important;color:#0B6E8E!important}html[data-kumo-theme=dark] .kumo-pad .kpd-k-dl .kpd-pt{background-color:#1E3346!important;color:#7FDBFF!important}
.kumo-pad .kpd-k-dl .kpd-dot{background-color:#3FC2E8!important}
.kumo-pad .kpd-k-msg .kpd-dot,.kumo-pad .kpd-k-other .kpd-dot{background-color:#8F6BFF!important}
@keyframes kpd-ring{0%{transform:scale(.2);opacity:0}6%{transform:scale(1.12);opacity:1}10%,100%{transform:scale(1);opacity:1}}
@keyframes kpd-wave{0%{transform:scale(.8);opacity:.8}100%{transform:scale(1.6);opacity:0}}
@keyframes kpd-pill{0%,8%{width:60px;border-radius:30px;border-right-width:3px}16%,88%{width:calc(100% + 4px);border-radius:30px 0 0 30px;border-right-width:0}
  96%{width:60px;border-radius:30px;border-right-width:3px;opacity:1}100%{width:60px;border-radius:30px;opacity:0}}
@keyframes kpd-txt{0%,12%{opacity:0;transform:translateX(16px)}19%,84%{opacity:1;transform:none}89%,100%{opacity:0;transform:none}}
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
const ICONS: Record<string, string> = {
  people: iconSvg("amis", 28),
  trophy: iconSvg("trophee", 28),
  dl: iconSvg("telechargement", 28),
  chat: iconSvg("discussion", 28),
  bell: iconSvg("notifications", 28),
};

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
    let kind: Kind = "other", off = false, chip = "", head = title, text = body, two = false, ring = "";
    const bodyLow = body.toLowerCase();
    const full = title && body ? `${title} ${body}` : title || body;
    const gameMatch = [...gamePats, ...GAME_FB].map((r) => (body ? r.exec(body) : null) ?? r.exec(full)).find(Boolean);
    const onlineMatch = !gameMatch && [...onlinePats, ...ONLINE_FB].some((r) => (body && r.test(body)) || r.test(full));
    if (low === padOn || low === padOff) {
      kind = "pad"; off = low === padOff;
      head = pick(!off ? (isFr ? FR_ON : EN_ON) : (isFr ? FR_OFF : EN_OFF));
      text = off ? (body ? t("{n} déconnectée", { n: body }) : "") : body;
      chip = `${off ? "−1" : "+1"} ${padSvg(11)}`;
      ring = padSvg(31, off);
    } else if (low === dlTitle) {
      kind = "dl"; chip = t("Prêt"); head = t("Prêt à jouer !"); text = body;
    } else if (low === achTitle || bodyLow === achTitle) {
      kind = "ach"; chip = t("Succès"); head = low === achTitle ? body : title; text = low === achTitle ? "" : body;
    } else if (gameMatch || onlineMatch) {
      kind = "on";
      const g = gameMatch && gameMatch.length > 1 ? norm(gameMatch[gameMatch.length - 1] ?? "") : "";
      chip = gameMatch ? t("En jeu") : t("En ligne");
      text = g ? t("joue à {g}", { g }) : gameMatch ? t("En jeu") : t("vient de se connecter");
    } else if (avatar && title && body && !isSystemNote(body) && !isSystemNote(title)) {
      kind = "msg"; chip = t("Message"); two = true;
    }
    if (!bubbleOn(kind)) continue;
    card.dataset.kumoPad = "1";
    if (!ring) ring = img ? `<img src="${esc(img)}" alt="">` : kind === "msg" ? ICONS.chat : kind === "on" ? ICONS.people : kind === "ach" ? ICONS.trophy : kind === "dl" ? ICONS.dl : ICONS.bell;
    const d = card.ownerDocument;
    const box = d.createElement("div");
    box.className = `kpd kpd-k-${kind}${off ? " kpd-off" : ""}${two ? " kpd-two" : ""}`;
    const chipH = chip ? `<span class="kpd-pt">${kind === "pad" ? chip : esc(chip)}</span>` : "";
    const inner = two
      ? `<span class="kpd-l">${chipH}<b>${esc(head)}</b></span><span class="kpd-m">${esc(text)}</span>`
      : `<b>${esc(head)}</b><span class="kpd-s">${chipH}${esc(text)}</span>`;
    box.innerHTML = `<div class="kpd-p"><span class="kpd-r${img && kind !== "pad" ? " kpd-img" : ""}">${ring}</span><span class="kpd-t">${inner}</span><span class="kpd-dot"></span></div>`;
    card.classList.add("kumo-pad");
    card.appendChild(box);
    lift(card, box);
  }
}

function attach() {
  const d = toastDoc();
  if (!d) return;
  themeDoc(d); // relu à chaque passage : l'apparence a pu être retirée avec « Habiller le volet »
  if (obsDoc === d && observer) return;
  observer?.disconnect();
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
  try { if (obsDoc) clean(obsDoc); obsDoc?.getElementById(STYLE_ID)?.remove(); if (obsDoc && !obsDoc.getElementById("kumo-toast-style")) unthemeDoc(obsDoc); } catch { /* fenêtre fermée */ }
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
