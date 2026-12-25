// Habille le volet de droite (menu d'accès rapide) aux couleurs de Kumo.
//
// Les classes CSS de Steam sont illisibles et changent à chaque mise à jour : au lieu de les viser,
// on repeint ce qu'on voit. Fonds sombres → blanc (cartes) ou nacre (fond du volet), textes clairs →
// encre violette, élément focalisé à la manette → lavande. Chaque changement est mémorisé pour être
// défait proprement quand on coupe l'option.
import { every } from "./playing";
import { gamepadDialogClasses, getGamepadNavigationTrees, quickAccessControlsClasses, quickAccessMenuClasses } from "@decky/ui";
import { FONT_CSS } from "./fonts.generated";
import { NIGHT_CSS, nightOn, themeDoc, unthemeDoc } from "./ui/theme";

/* eslint-disable @typescript-eslint/no-explicit-any */

// Couleurs en variables : elles suivent le thème Clair / Sombre de Kumo (attribut posé sur <html> du volet).
const INK = "var(--kq-ink)", MUTED = "var(--kq-muted)", PEARL = "var(--kq-pearl)", WHITE = "var(--kq-card)", LAV = "var(--kq-lav)", VIOLET = "var(--kq-violet)", TRACK = "var(--kq-track)";
const VARS = `:root{--kq-ink:#2A1F3D;--kq-muted:#625B78;--kq-pearl:#F6F4FB;--kq-card:#FFFFFF;--kq-lav:#EFEAFF;--kq-violet:#4B2FD6;--kq-head:#4B2FD6;--kq-track:#DDD7EC;
  --kq-line:#F0ECF8;--kq-btn:#F3EFFC;--kq-tab:#5E5873;--kq-ring:#C9B8FF;--kq-shadow:rgba(60,40,120,.10);--kq-border:#fff;--kq-bubble:#EFEAFF;--kq-input:#F6F4FB}
html[data-kumo-theme=dark]{--kq-ink:#EEEAFB;--kq-muted:#A9A1C6;--kq-pearl:#15112A;--kq-card:#231D3D;--kq-lav:#33295F;--kq-violet:#6C4CF1;--kq-head:#B9A6FF;--kq-track:#3A3160;
  --kq-line:#2D2650;--kq-btn:#2D2650;--kq-tab:#C9C1E8;--kq-ring:#7B5CFF;--kq-shadow:rgba(0,0,0,.35);--kq-border:#2D2650;--kq-bubble:#2E2650;--kq-input:#1A1530}`;
const STYLE_ID = "kumo-qam-style";

interface Saved { bg: string; color: string; kind: "surface" | "focus" | "root" | "glass" | "none"; textKind: "ink" | "muted" | "none"; small: boolean; grad?: boolean }
let saved = new WeakMap<HTMLElement, Saved>(); // un nœud retiré par Steam est oublié tout seul
let observer: MutationObserver | null = null;
let doc: Document | null = null;
let timer: (() => void) | undefined;
let pending = false;

const CSS = `${FONT_CSS}
${NIGHT_CSS}
${VARS}
[data-kumo-qam-root]{font-family:"Kumo Nunito",sans-serif!important;border-radius:28px 0 0 28px;overflow:hidden}
[data-kumo-qam-root] *{font-family:inherit}
[data-kumo-qam-tab]{margin:4px 6px;width:44px!important;height:48px!important;border-radius:16px;background:${WHITE}!important;box-shadow:0 3px 8px var(--kq-shadow);color:var(--kq-tab)!important}
[data-kumo-qam-tab] svg{color:inherit!important;fill:currentColor}
[data-kumo-qam-tab][data-kumo-on]{background:${INK}!important;color:var(--kq-pearl)!important}
[data-kumo-qam-tab]{transition:transform .22s cubic-bezier(.2,.8,.2,1),background-color .2s,color .2s}
[data-kumo-qam-tab].gpfocus{background:${VIOLET}!important;color:#fff!important;transform:scale(1.08)}
[data-kumo-qam-title]{animation:kumo-qam-pop .4s cubic-bezier(.2,.8,.2,1) both}
@keyframes kumo-qam-pop{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:none}}
[data-kumo-qam-surface],[data-kumo-qam-focus]{transition:background-color .18s}
@media (prefers-reduced-motion: reduce){[data-kumo-qam-root] *{animation:none!important;transition:none!important}}
[data-kumo-qam-title]{align-self:flex-start;width:auto!important;margin:6px 16px 10px!important;padding:4px 20px!important;border:3px solid var(--kq-border);border-radius:999px;
  background:linear-gradient(90deg,#4F7BFF,#8A5CFF)!important;color:#fff!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:700!important;box-shadow:0 6px 16px rgba(90,80,255,.32)!important}
[data-kumo-qam-title] *{color:#fff!important;font-family:"Kumo Fredoka",sans-serif!important;background-color:transparent!important;box-shadow:none!important}
/* Boutons de la pastille de titre (Magasin et Paramètres de Decky) : un rond blanc quand ils sont sélectionnés,
   sinon rien ne montrait où était la manette (seul le texte de la barre du bas le disait). */
[data-kumo-qam-title] .DialogButton{border-radius:999px!important;transition:background-color .15s,transform .15s}
[data-kumo-qam-title] .DialogButton:is(.gpfocus,:hover){background-color:#fff!important;transform:scale(1.08)}
[data-kumo-qam-title] .DialogButton:is(.gpfocus,:hover) *{color:#6C4CF1!important}
[data-kumo-qam-surface]{border-radius:14px}
[data-kumo-qam-sec]{box-sizing:border-box;margin:0 22px 14px 10px!important;padding:12px 14px 10px!important;background:${WHITE};border-radius:22px;
  box-shadow:0 6px 16px var(--kq-shadow);animation:kumo-qam-in .38s cubic-bezier(.2,.8,.2,1) both}
[data-kumo-qam-sec]:nth-child(2){animation-delay:.05s}[data-kumo-qam-sec]:nth-child(3){animation-delay:.1s}[data-kumo-qam-sec]:nth-child(n+4){animation-delay:.15s}
@keyframes kumo-qam-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
[data-kumo-qam-head]{padding:0 2px 4px!important}
[data-kumo-qam-head],[data-kumo-qam-head] *{font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:13px!important;line-height:17px!important;
  letter-spacing:.05em;color:var(--kq-head)!important}
[data-kumo-qam-sep]{display:none!important}
[data-kumo-qam-row]>*{margin-left:-8px!important;margin-right:-8px!important;padding-left:8px!important;padding-right:8px!important;width:auto!important;box-sizing:border-box}
[data-kumo-qam-row]+[data-kumo-qam-row]{border-top:1.5px solid var(--kq-line)}
[data-kumo-qam-row] *{max-width:100%}
[data-kumo-qam-row] div{min-width:0!important}
[data-kumo-qam-card]{margin:0 18px 12px 6px!important;border-radius:22px!important;box-shadow:0 6px 16px var(--kq-shadow);overflow:hidden}
[data-kumo-qam-sec] .DialogButton{border-radius:14px!important;min-height:40px;transition:background-color .2s,color .2s,transform .2s}
[data-kumo-qam-sec] .DialogButton:not(.gpfocus){background:var(--kq-btn)!important;color:${INK}!important}
[data-kumo-qam-sec] .DialogButton.gpfocus{background:${VIOLET}!important;color:#fff!important;transform:scale(1.02)}
[data-kumo-qam-sec] .DialogButton.gpfocus *{color:#fff!important}
[data-kumo-qam-sec] .DialogButton>div:has(>svg),[data-kumo-qam-sec] .DialogButton>div:has(>img){justify-content:flex-start!important;gap:14px;width:100%}
[data-kumo-qam-row] .SliderControl+.Panel div div{font-size:9px!important;letter-spacing:0!important}
[class*="tab_"] .DialogButton:not([data-kumo-qam-sec] .DialogButton):not([data-kumo-qam-title] .DialogButton){margin-right:22px!important;width:auto!important;border-radius:14px!important;background:${WHITE}!important;color:${INK}!important;box-shadow:0 4px 12px var(--kq-shadow)}
/* Sélection / survol : même poids que la règle « fond blanc » ci-dessus (sinon le fond restait blanc et le texte, blanc aussi, disparaissait). */
[class*="tab_"] .DialogButton:is(.gpfocus,:hover):not([data-kumo-qam-sec] .DialogButton):not([data-kumo-qam-title] .DialogButton){background:${VIOLET}!important;color:#fff!important}
[class*="tab_"] .DialogButton:is(.gpfocus,:hover):not([data-kumo-qam-sec] .DialogButton):not([data-kumo-qam-title] .DialogButton) *{color:#fff!important}
[data-kumo-qam-sec] .DialogButton:hover:not(.gpfocus){background:${VIOLET}!important;color:#fff!important}
.friendlist.GamepadMode{margin:10px 18px 10px 0!important;height:calc(100% - 20px)!important;width:auto!important;border:none!important;border-radius:22px;box-shadow:0 6px 16px var(--kq-shadow);overflow:hidden}
/* Liste d'amis / conversations : titre qui respire, séparateurs discrets, textes coupés proprement (…). */
.friendlist .TabPanelHeader{padding-top:12px!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:700!important;font-size:20px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.friendlist .FriendsListSteamDeckTopSection{border-bottom:1.5px solid var(--kq-line)!important;margin-bottom:6px}
.friendlist .friend{border-top:1.5px solid var(--kq-line)!important;padding-right:14px!important;box-sizing:border-box;max-width:100%}
.friendlist .friend:first-child,.friendlist [class*=TabList] .friend:first-of-type{border-top:none!important}
.friendlist .friend div:not(:has(img)){min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.friendlist .FriendsListTab.Active svg,.friendlist .FriendsListTab.Active{color:var(--kq-head)!important;fill:var(--kq-head)!important}
/* Thème Sombre : onglets inactifs de la liste d'amis encore lisibles. */
html[data-kumo-theme=dark] .friendlist .FriendsListTab:not(.Active),html[data-kumo-theme=dark] .friendlist .FriendsListTab:not(.Active) svg{color:#7A70A6!important;fill:#7A70A6!important}
/* Colonne d'icônes : en haut, alignée sur la carte, plutôt que centrée en hauteur. */
[data-kumo-qam-rail]>*{margin-top:6px!important;margin-bottom:auto!important}
/* Liste d'amis : police Kumo, nom en gras arrondi. */
.friendlist .friend,.friendlist .friend *{font-family:"Kumo Nunito",sans-serif!important}
.friendlist .friend .labelHolder>*:first-child,.friendlist .friend .labelHolder>*:first-child *{font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important}
.friendlist .friend img,.chatWindow .avatarHolder img,.chatWindow .speakerAvatar img{border-radius:50%!important}
/* Discussion : en-tête simple (avatar, nom, statut) et messages en bulles ; les miens en dégradé, à droite. */
.chatWindow .chatHeader{background:transparent!important;background-image:none!important;border:none!important;border-bottom:1.5px solid var(--kq-line)!important;border-radius:0!important;box-shadow:none!important;margin:0!important}
.chatWindow .chatHeader *{background-image:none!important}
.chatWindow .chatHeader .friend{background:transparent!important;border-radius:0!important;box-shadow:none!important;border:none!important}
.chatWindow .chatHeader .labelHolder>*:first-child,.chatWindow .chatHeader .labelHolder>*:first-child *{font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;color:${INK}!important}
.chatWindow .chatHeader .labelHolder>*:not(:first-child),.chatWindow .chatHeader .labelHolder>*:not(:first-child) *{color:${MUTED}!important}
.chatWindow .chatHeader .ingame .labelHolder>*:not(:first-child),.chatWindow .chatHeader .in-game,.chatWindow .chatHeader .in-game *{color:#3FD07A!important}
.chatWindow .chatHeader button,.chatWindow .chatHeader .Focusable:not(.friend){border-radius:999px!important}
.chatWindow .speakerName{font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;color:${INK}!important}
.chatWindow .speakerTimeStamp,.chatWindow .FriendChatTimeStamp{color:${MUTED}!important}
.chatWindow .ChatMessageBlock .msg{width:fit-content!important;max-width:82%;box-sizing:border-box;margin:3px 0!important;padding:7px 14px!important;border-radius:6px 18px 18px 18px!important;background:var(--kq-bubble)!important}
.chatWindow .ChatMessageBlock .msg .msgText,.chatWindow .ChatMessageBlock .msg .msgText *{color:${INK}!important}
/* Images et vidéos envoyées : Steam les dimensionne en pourcentage de la bulle, or la bulle prend la largeur de son
   contenu (fit-content) : les deux valaient 0 et l'image restait invisible. La bulle a ici une vraie largeur. */
.chatWindow .ChatMessageBlock .msg:has(.chatImageContainer,.BBCodeImageWrapper,video){width:min(82%,380px)!important;padding:5px!important}
.chatWindow .ChatMessageBlock .msg:has(.chatImageContainer,.BBCodeImageWrapper,video) .msgText{width:100%!important}
.chatWindow .ChatMessageBlock .msg .chatImageContainer{display:block!important;width:100%!important}
.chatWindow .ChatMessageBlock .msg :is(img.chatImageFull,video){display:block;max-width:100%!important;border-radius:14px!important}
.chatWindow .ChatMessageBlock:has(>.isCurrentUser){display:flex!important;flex-direction:column;align-items:flex-end}
.chatWindow .ChatMessageBlock:has(>.isCurrentUser)>.isCurrentUser .speakerAvatar{display:none!important}
.chatWindow .ChatMessageBlock:has(>.isCurrentUser) .msg{border-radius:18px 6px 18px 18px!important;background:linear-gradient(135deg,#4F7BFF,#8A5CFF)!important}
.chatWindow .ChatMessageBlock:has(>.isCurrentUser) .msg .msgText,.chatWindow .ChatMessageBlock:has(>.isCurrentUser) .msg .msgText *{color:#fff!important}
.chatWindow .ChatMessageBlock .msg.gpfocus{box-shadow:0 0 0 3px #6C4CF1!important}
.chatWindow .timeDivision *{color:${MUTED}!important;font-family:"Kumo Fredoka",sans-serif!important}
.chatWindow .horizDivider,.chatWindow .preHorizDivider{background:var(--kq-line)!important;border-color:var(--kq-line)!important}
/* Zone de saisie : sans le cadre gris de Steam (fond translucide, ombre, fond plus clair sous la manette) ni le contour
   rectangulaire autour du bloc ; seuls le champ arrondi et le bouton rond restent. */
.GamepadMode .chatWindow .chatEntry>:not(.chatUploadContainer),.GamepadMode .chatWindow .chatEntry.ChatEntryFocusWithin>:not(.chatUploadContainer){background-color:transparent!important;box-shadow:none!important;animation:none!important;transform:none!important}
.chatWindow .chatEntry[data-kumo-qam-focus],.chatWindow .chatEntry [data-kumo-qam-focus],.chatWindow [data-kumo-qam-focus]:has(>.chatEntry){box-shadow:none!important;background-color:transparent!important}
.chatWindow .chatEntry,.chatWindow .chatEntry>*{outline:none!important}
.chatWindow .chatEntry form{display:flex;align-items:center;gap:10px}
.chatWindow .chatEntry textarea{background:var(--kq-input)!important;border:1.5px solid var(--kq-line)!important;border-radius:22px!important;color:${INK}!important;padding:10px 18px!important;font-family:"Kumo Nunito",sans-serif!important;box-sizing:border-box}
.chatWindow .chatEntry textarea.gpfocus,.chatWindow .chatEntry textarea:focus{border-color:#6C4CF1!important;outline:none!important}
.chatWindow .chatEntry button{width:44px!important;height:44px!important;min-width:44px;border-radius:50%!important;background:#6C4CF1!important;color:#fff!important;display:flex!important;align-items:center;justify-content:center;border:none!important}
.chatWindow .chatEntry button svg,.chatWindow .chatEntry button svg *{fill:#fff!important;color:#fff!important}
/* Rien à envoyer (champ vide) : le bouton reste violet mais un peu effacé, la flèche reste blanche. */
.chatWindow .chatEntry button:disabled{opacity:.75}
.chatWindow .chatEntry button.gpfocus{box-shadow:0 0 0 3px var(--kq-ring)!important}
/* Filtre chaud : posé sur le volet lui-même (voir nightOn). */
[data-kumo-qam-root]{position:relative}
${nightOn("[data-kumo-qam-root]")}
[data-kumo-qam-row] [class*=SliderControl]{padding-right:6px;box-sizing:border-box}
[data-kumo-qam-focus]{border-radius:14px;box-shadow:inset 0 0 0 2px var(--kq-ring)}
/* Interrupteurs de Steam (rail + bouton rond) aux couleurs de Kumo : rail lavande, rempli de violet quand c'est activé. */
[data-kumo-qam-root] .Focusable:has(>div:empty+div:empty:last-child)>div:first-child{background:${TRACK}!important}
[data-kumo-qam-root] .Focusable:has(>div:empty+div:empty:last-child)>div:first-child::before{background:#6C4CF1!important}
[data-kumo-qam-root] .Focusable:has(>div:empty+div:empty:last-child)>div:last-child{background:#fff!important;border:none!important;margin:0!important;box-shadow:0 1px 4px rgba(42,31,61,.35)!important}
[data-kumo-qam-root] .Focusable.gpfocus:has(>div:empty+div:empty:last-child)::after{background:var(--kq-ring)!important}
[data-kumo-qam-root] .Focusable:has(>div:empty+div:empty:last-child):hover{box-shadow:0 0 0 3px var(--kq-ring)!important}
[data-kumo-blue]{background-color:#6C4CF1!important}
[data-kumo-qam-root] .SliderTrack{background-color:${TRACK}!important}
[data-kumo-qam-root] .SliderTrack::before{background-color:#6C4CF1!important}
/* Curseurs : graduations toujours lisibles (encre), même au survol. */
[data-kumo-qam-root] .SliderControlPanelGroup *{color:${INK}!important}
[data-kumo-qam-root] .SliderControlPanelGroup .Panel>div>div{opacity:1!important;visibility:visible!important}
[data-kumo-badge],.FriendMessageCount,.FriendChatHeaderUnreadCount{background:#E8304F!important;color:#fff!important;border-radius:999px!important;min-width:18px;padding:0 6px!important;height:auto!important;min-height:18px;line-height:18px!important;font-size:12px!important;display:inline-flex!important;align-items:center;justify-content:center;
  box-sizing:border-box;text-align:center;font-weight:800!important;box-shadow:0 2px 6px rgba(232,48,79,.45)!important;text-shadow:none!important}
[data-kumo-badge] *{color:#fff!important}
/* Discussion : la ligne choisie (ou survolée) passe en lavande, le texte reste lisible. */
[data-kumo-qam-root] .msg.gpfocus,[data-kumo-qam-root] .msg:hover,[data-kumo-qam-root] .gpfocus .msg div.ChatMessageOpenGraph,[data-kumo-qam-root] .ChatMessageInvite.gpfocus{background:${LAV}!important;border-radius:12px}
[data-kumo-qam-root] .msg.gpfocus *,[data-kumo-qam-root] .msg:hover *{color:${INK}!important}
/* Notifications : une carte blanche par notification, décollée du bord de l'écran, sans traits de séparation,
   texte encre/gris lisible ; la notification choisie passe en lavande cernée de violet (pas de gris sombre). */
[class*=tab_Notifications] *::before{display:none!important}
[class*=tab_Notifications] *{font-family:"Kumo Nunito",sans-serif!important}
[class*=tab_Notifications] .Focusable:not([class*=tab_]){box-sizing:border-box;width:auto!important;margin:0 22px 12px 8px!important;border-radius:18px!important;overflow:hidden;
  background:${WHITE}!important;box-shadow:0 4px 12px var(--kq-shadow)!important;transition:background-color .18s,box-shadow .18s,transform .2s cubic-bezier(.2,.8,.2,1)}
[class*=tab_Notifications] .Focusable:not([class*=tab_]) *{background-color:transparent!important;color:${MUTED}!important}
[class*=tab_Notifications] .Focusable:not([class*=tab_]) img{border-radius:10px!important}
[class*=tab_Notifications] .Focusable:not([class*=tab_]) .Focusable{margin:0!important;width:auto!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;overflow:visible!important;transform:none!important}
/* Bloc de texte (colonne de lignes) : 1re ligne en gras, 2e en encre, le reste en gris. */
[class*=tab_Notifications] .Focusable:not([class*=tab_]) div:has(>div+div):has(>div:first-child>div)>div:nth-child(1),
[class*=tab_Notifications] .Focusable:not([class*=tab_]) div:has(>div+div):has(>div:first-child>div)>div:nth-child(1) *{color:${INK}!important;font-weight:800!important;font-size:13px!important;line-height:18px!important;height:auto!important}
[class*=tab_Notifications] .Focusable:not([class*=tab_]) div:has(>div+div):has(>div:first-child>div)>div:nth-child(1){height:auto!important;line-height:18px!important;align-items:center}
[class*=tab_Notifications] .Focusable:not([class*=tab_]) div:has(>div+div):has(>div:first-child>div)>div:nth-child(2){color:${INK}!important;font-weight:700!important;font-size:14px!important;line-height:19px!important}
[class*=tab_Notifications] .Focusable:not([class*=tab_]) div:has(>div+div):has(>div:first-child>div)>div:nth-child(n+3){font-size:13px!important;line-height:18px!important}
[class*=tab_Notifications] .Focusable:not([class*=tab_]) svg{color:var(--kq-head)!important;fill:var(--kq-head)!important}
[class*=tab_Notifications] .Focusable.gpfocus:not([class*=tab_]){background:${LAV}!important;box-shadow:inset 0 0 0 3px #6C4CF1,0 8px 18px rgba(75,47,214,.22)!important;transform:scale(1.02)}
`;

const parse = (c: string): [number, number, number, number] | null => {
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(",").map((x) => parseFloat(x));
  return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
};
const lum = ([r, g, b]: number[]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

function tabsColumn(root: HTMLElement): HTMLElement | null {
  // La colonne d'onglets : un conteneur étroit dont chaque enfant ne contient qu'une icône.
  for (const el of Array.from(root.querySelectorAll<HTMLElement>("div"))) {
    const kids = Array.from(el.children) as HTMLElement[];
    if (kids.length < 4) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 80 || r.width < 20) continue;
    if (kids.every((k) => k.querySelector("svg") && (k.textContent ?? "").trim() === "")) return el;
  }
  return null;
}

function paint() {
  try { paintInner(); } catch (e) { console.error("[Kumo] volet", e); }
}
function paintInner() {
  pending = false;
  if (!doc) return;
  // Le fond du volet : le premier élément opaque qui couvre presque toute la vue.
  const win0 = doc.defaultView!;
  let root = doc.querySelector<HTMLElement>("[data-kumo-qam-root]");
  if (!root?.isConnected) {
    root = null;
    for (const el of Array.from(doc.querySelectorAll<HTMLElement>(".BasicUI, .BasicUI *"))) {
      const r = el.getBoundingClientRect();
      if (r.width < win0.innerWidth * 0.9 || r.height < win0.innerHeight * 0.9) continue;
      const bg = parse(win0.getComputedStyle(el).backgroundColor);
      if (bg && bg[3] > 0.4 && lum(bg) < 0.35) { root = el; break; }
    }
  }
  if (!root) return;
  root.dataset.kumoQamRoot = "";

  // Onglets
  const col = tabsColumn(root);
  // Colonne d'icônes calée en haut, au niveau de la carte (Steam la centre en hauteur).
  if (col?.parentElement) col.parentElement.dataset.kumoQamRail = "";
  if (col) {
    const kids = Array.from(col.children) as HTMLElement[];
    const maxClasses = Math.max(...kids.map((k) => k.classList.length));
    const minClasses = Math.min(...kids.map((k) => k.classList.length));
    for (const k of kids) {
      k.dataset.kumoQamTab = "";
      // L'onglet actif porte une classe de plus que les autres.
      if (maxClasses > minClasses && k.classList.length === maxClasses) k.dataset.kumoOn = ""; else delete k.dataset.kumoOn;
    }
  }
  markLayout(root);
  // Couleurs. D'abord toutes les lectures (styles calculés, tailles), ensuite toutes les écritures :
  // alterner les deux forçait un recalcul complet de la page à chaque élément (10 s à l'ouverture du chat).
  const win = doc.defaultView!;
  const els = Array.from(root.querySelectorAll<HTMLElement>("*")).filter((el) => !(el instanceof SVGElement) && !el.closest("[data-kumo-qam-tab],[data-kumo-qam-title]"));
  const fresh: [HTMLElement, Saved, boolean][] = [];
  for (const el of els) {
    if (saved.has(el)) continue;
    const cs = win.getComputedStyle(el);
    const bg = parse(cs.backgroundColor);
    const fg = parse(cs.color);
    // Dégradé sombre (fond du chat, des amis…) : ses couleurs sont lues dans background-image.
    const grad = cs.backgroundImage.includes("gradient") ? Array.from(cs.backgroundImage.matchAll(/rgba?\([^)]+\)/g)).map((m) => parse(m[0])!).filter(Boolean) : [];
    const darkGrad = grad.length > 0 && grad.filter((c) => c[3] > 0.4).every((c) => lum(c) < 0.45);
    const darkBg = (!!bg && bg[3] > 0.4 && lum(bg) < 0.35) || darkGrad;
    // Blanc très transparent (rails de curseur, interrupteurs éteints) : invisible sur la nacre.
    const glassBg = !!bg && bg[3] > 0.02 && bg[3] <= 0.4 && lum(bg) > 0.6;
    const lightFg = !!fg && lum(fg) > 0.55;
    const greyFg = !!fg && lum(fg) > 0.35 && lum(fg) <= 0.55 && Math.abs(fg[0] - fg[2]) < 30;
    // Pastilles de messages non lus (jaunes chez Steam) : rouges chez Kumo.
    if (/^rgba?\(255, 21[0-9], (9[0-9]|0)/.test(cs.backgroundColor)) el.setAttribute("data-kumo-badge", "");
    // Bleu de Steam (remplissage des curseurs, éléments actifs) : violet Kumo.
    if (cs.backgroundColor === "rgb(26, 159, 255)") el.setAttribute("data-kumo-blue", "");
    const r = el.getBoundingClientRect();
    // Volet fermé (rien n'est mesurable) : on attend qu'il soit affiché pour trier l'élément.
    if (r.width === 0 && r.height === 0) continue;
    // Le bandeau de titre : sombre, en haut, peu haut, avec un texte court → pilule en dégradé.
    // (Les cartes déjà habillées par Kumo sont sombres en thème Sombre : on ne les prend pas pour le titre.)
    const title = darkBg && !el.closest("[data-kumo-qam-sec],[data-kumo-qam-card],.friendsui-container,.chatWindow") && r.top < 90 && r.height > 28 && r.height < 80 && r.width > 200 && (el.textContent ?? "").trim().length < 40;
    const st: Saved = title
      ? { bg: el.style.backgroundColor, color: el.style.color, kind: "none", textKind: "none", small: false }
      : {
        bg: el.style.backgroundColor,
        color: el.style.color,
        grad: darkGrad,
        kind: glassBg ? "glass" : !darkBg ? "none" : el.classList.contains("gpfocus") ? "focus" : "surface",
        textKind: lightFg ? "ink" : greyFg ? "muted" : "none",
        // Rails de curseur, fonds d'interrupteur… : gris lavande plutôt que blanc, pour rester visibles.
        // (Sauf les fins séparateurs de la discussion, qui prennent la couleur du fond.)
        small: r.height > 0 && r.height < 40 && !(r.height < 12 && r.width > 200 && !!el.closest(".chatWindow")),
      };
    fresh.push([el, st, title]);
  }
  for (const [el, st, title] of fresh) {
    el.dataset.kumoOb = el.style.backgroundColor;
    el.dataset.kumoObi = el.style.backgroundImage;
    el.dataset.kumoOc = el.style.color;
    if (title) el.dataset.kumoQamTitle = "";
    saved.set(el, st);
  }
  for (const el of els) {
    const s = saved.get(el);
    if (!s || s.kind === "none" && s.textKind === "none" && !s.grad) continue;
    const focused = el.classList.contains("gpfocus");
    const set = (k: "backgroundColor" | "backgroundImage" | "color", v: string) => { if (el.style[k] !== v) el.style[k] = v; };
    if (s.grad) set("backgroundImage", "none");
    if (s.kind === "surface") {
      set("backgroundColor", focused ? LAV : s.small ? TRACK : WHITE);
      el.toggleAttribute("data-kumo-qam-surface", true);
      el.toggleAttribute("data-kumo-qam-focus", focused);
    } else if (s.kind === "glass") {
      set("backgroundColor", TRACK);
    } else if (s.kind === "focus") {
      set("backgroundColor", focused ? LAV : s.bg);
      el.toggleAttribute("data-kumo-qam-focus", focused);
    }
    if (s.textKind === "ink") set("color", INK);
    else if (s.textKind === "muted") set("color", MUTED);
  }
  root.style.backgroundColor = PEARL;
}

// Mise en page : chaque section du volet devient une carte blanche, avec une marge à droite
// (sur une TV, le bord de l'écran est souvent rogné) et des lignes qui respirent.
// Les noms de classes viennent de Decky (quickAccessControlsClasses), qui suit les mises à jour de Steam.
function markLayout(root: HTMLElement) {
  const C: any = quickAccessControlsClasses ?? {};
  const M: any = quickAccessMenuClasses ?? {};
  if (C.PanelSection) {
    for (const sec of Array.from(root.querySelectorAll<HTMLElement>(`.${C.PanelSection}`))) {
      sec.toggleAttribute("data-kumo-qam-sec", true);
      for (const k of Array.from(sec.children) as HTMLElement[]) {
        if (C.PanelSectionTitle && k.classList.contains(C.PanelSectionTitle)) k.toggleAttribute("data-kumo-qam-head", true);
        else if (C.PanelSectionRow && k.classList.contains(C.PanelSectionRow)) {
          if (k.getBoundingClientRect().height > 0) k.toggleAttribute("data-kumo-qam-row", true);
        } else if (k.getBoundingClientRect().height <= 2 && (k.textContent ?? "") === "") k.toggleAttribute("data-kumo-qam-sep", true);
      }
    }
  }
  if (M.FriendsListTabPanel) root.querySelectorAll<HTMLElement>(`.${M.FriendsListTabPanel}`).forEach((e) => e.toggleAttribute("data-kumo-qam-card", true));
}

const schedule = () => {
  if (pending) return;
  pending = true;
  (doc?.defaultView ?? window).requestAnimationFrame(paint);
};

function attach() {
  const tree = getGamepadNavigationTrees().find((t: any) => /^QuickAccess/.test(t?.m_ID ?? ""));
  const d: Document | undefined = tree?.m_Root?.m_element?.ownerDocument;
  if (!d || d === doc) return;
  detach();
  clean(d);
  doc = d;
  themeDoc(d);
  if (!d.getElementById(STYLE_ID)) {
    const st = d.createElement("style");
    st.id = STYLE_ID;
    // Classes de Steam connues de Decky (elles changent à chaque mise à jour).
    const C: any = quickAccessControlsClasses ?? {};
    const G: any = gamepadDialogClasses ?? {};
    st.textContent = CSS + (C.BatteryPercentageLabel ? `.${C.BatteryPercentageLabel}{font-size:26px!important;line-height:30px!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:700!important}` : "")
      // Ligne d'un plugin (Kumo, Unifideck…) : Steam éclaircit toute la ligne autour du bouton sélectionné,
      // qui est déjà violet ; ce voile gris faisait un deuxième cadre.
      + (G.HighlightOnFocus ? `[data-kumo-qam-root] .${G.HighlightOnFocus}.gpfocuswithin:has(.DialogButton.gpfocus){background:transparent!important}
[data-kumo-qam-root] .${G.HighlightOnFocus}.gpfocuswithin:has(.DialogButton.gpfocus)::after{opacity:0!important}` : "");
    d.head.appendChild(st);
  }
  observer = new MutationObserver(schedule);
  observer.observe(d.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  schedule();
}

// Remet le volet tel que Steam l'a dessiné. Les couleurs d'origine sont notées sur chaque élément
// (data-kumo-ob / data-kumo-oc) : une autre version de Kumo peut donc aussi tout défaire.
function clean(d: Document) {
  d.querySelectorAll<HTMLElement>("[data-kumo-ob]").forEach((e) => {
    e.style.backgroundColor = e.dataset.kumoOb ?? "";
    e.style.color = e.dataset.kumoOc ?? "";
    e.style.backgroundImage = e.dataset.kumoObi ?? "";
    delete e.dataset.kumoOb; delete e.dataset.kumoOc; delete e.dataset.kumoObi;
  });
  d.querySelectorAll<HTMLElement>("[data-kumo-qam-root]").forEach((e) => e.style.removeProperty("background-color"));
  for (const a of ["data-kumo-qam-card", "data-kumo-qam-sec", "data-kumo-qam-head", "data-kumo-qam-row", "data-kumo-qam-sep", "data-kumo-qam-surface", "data-kumo-qam-focus", "data-kumo-qam-tab", "data-kumo-qam-title", "data-kumo-qam-root", "data-kumo-qam-rail", "data-kumo-on"]) {
    d.querySelectorAll(`[${a}]`).forEach((e) => e.removeAttribute(a));
  }
}

function detach() {
  observer?.disconnect();
  observer = null;
  saved = new WeakMap();
  if (doc) {
    clean(doc);
    doc.getElementById(STYLE_ID)?.remove();
    unthemeDoc(doc);
  }
  doc = null;
}

export function startQuickAccessTheme() {
  stopQuickAccessTheme();
  try { attach(); } catch (e) { console.error("[Kumo] volet", e); }
  // La vue du volet peut être recréée : on se rattache si besoin.
  // Le volet s'ouvre aussi en jeu : vérification espacée (10 s) pendant une partie.
  timer = every(2000, () => { try { attach(); } catch { /* réessai au prochain tour */ } }, 10000);
}

export function stopQuickAccessTheme() {
  timer?.();
  timer = undefined;
  try { detach(); } catch { /* déjà détaché */ }
}
