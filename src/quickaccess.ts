// Habille le volet de droite (menu d'accès rapide) aux couleurs de Kumo.
//
// Les classes CSS de Steam sont illisibles et changent à chaque mise à jour : au lieu de les viser,
// on repeint ce qu'on voit. Fonds sombres → blanc (cartes) ou nacre (fond du volet), textes clairs →
// encre violette, élément focalisé à la manette → lavande. Chaque changement est mémorisé pour être
// défait proprement quand on coupe l'option.
import { every } from "./playing";
import { menuStore } from "./steam";
import { findClassModule, gamepadDialogClasses, getGamepadNavigationTrees, quickAccessControlsClasses, quickAccessMenuClasses } from "@decky/ui";
import { FONT_CSS } from "./fonts.generated";
import { NIGHT_CSS, nightOn, themeDoc, unthemeDoc } from "./ui/theme";
import { decorateMenus, menuCss, undecorateMenus } from "./menus";
import { iconUri } from "./ui/iconset";

/* eslint-disable @typescript-eslint/no-explicit-any */

// Couleurs en variables : elles suivent le thème Clair / Sombre de Kumo (attribut posé sur <html> du volet).
const INK = "var(--kq-ink)", MUTED = "var(--kq-muted)", PEARL = "var(--kq-pearl)", WHITE = "var(--kq-card)", LAV = "var(--kq-lav)", VIOLET = "var(--kq-violet)", TRACK = "var(--kq-track)";
const VARS = `:root{--kq-ink:#2A1F3D;--kq-muted:#625B78;--kq-pearl:#F6F4FB;--kq-card:#FFFFFF;--kq-lav:#EFEAFF;--kq-violet:#4B2FD6;--kq-head:#4B2FD6;--kq-track:#DDD7EC;
  --kq-line:#F0ECF8;--kq-btn:#F3EFFC;--kq-tab:#5E5873;--kq-ring:#C9B8FF;--kq-shadow:rgba(60,40,120,.10);--kq-border:#fff;--kq-bubble:#EFEAFF;--kq-input:#F6F4FB;--kq-accent:#6C4CF1;--kq-danger:#C42433;
  --kq-gold:#B87400;--kq-pink:#DB2F73;--kq-blue:#1279B8;--kq-orange:#CF5A0C;--kq-green:#1B8F50;--kq-mauve:#6C4CF1;--kq-teal:#0C857C;--kq-on:#fff;--kq-deep:#2A1F3D;--kq-soft:16%}
html[data-kumo-theme=dark]{--kq-ink:#EEEAFB;--kq-muted:#A9A1C6;--kq-pearl:#15112A;--kq-card:#231D3D;--kq-lav:#33295F;--kq-violet:#6C4CF1;--kq-head:#B9A6FF;--kq-track:#3A3160;
  --kq-line:#2D2650;--kq-btn:#2D2650;--kq-tab:#C9C1E8;--kq-ring:#7B5CFF;--kq-shadow:rgba(0,0,0,.35);--kq-border:#2D2650;--kq-bubble:#2E2650;--kq-input:#1A1530;--kq-accent:#8E6BFF;--kq-danger:#FF6B78;
  --kq-gold:#FFD057;--kq-pink:#FF8FBD;--kq-blue:#6AD2F5;--kq-orange:#FFA766;--kq-green:#6FE3A1;--kq-mauve:#B9A6FF;--kq-teal:#5FE0D0;--kq-on:#1D1730;--kq-deep:#fff;--kq-soft:24%}`;
const STYLE_ID = "kumo-qam-style";
const MIC = iconUri("micro"); // micro des messages vocaux du chat (masque CSS)

interface Saved { bg: string; color: string; kind: "surface" | "focus" | "root" | "glass" | "none"; textKind: "ink" | "muted" | "none"; small: boolean; thin?: boolean; grad?: boolean }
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
[data-kumo-qam-tab]{--kq-c:initial;margin:4px 6px;width:44px!important;height:48px!important;border-radius:16px;background:${WHITE}!important;box-shadow:0 3px 8px var(--kq-shadow);color:var(--kq-c,var(--kq-tab))!important}
/* Une teinte par rubrique (numéros d'onglet de Steam) : icône colorée, tuile pleine quand elle est ouverte, et titres du
   contenu de la même teinte, un peu renforcée pour rester lisible en petit. */
#quickaccess_tab_0,[data-kumo-qam-on="0"]{--kq-c:var(--kq-gold)}#quickaccess_tab_2,[data-kumo-qam-on="2"]{--kq-c:var(--kq-green)}#quickaccess_tab_3,[data-kumo-qam-on="3"]{--kq-c:var(--kq-pink)}#quickaccess_tab_4,[data-kumo-qam-on="4"]{--kq-c:var(--kq-blue)}#quickaccess_tab_5,[data-kumo-qam-on="5"]{--kq-c:var(--kq-orange)}#quickaccess_tab_7,[data-kumo-qam-on="7"]{--kq-c:var(--kq-green)}#quickaccess_tab_6,[data-kumo-qam-on="6"]{--kq-c:var(--kq-mauve)}#quickaccess_tab_999,[data-kumo-qam-on="999"]{--kq-c:var(--kq-teal)}
[data-kumo-qam-on]{--kq-head:color-mix(in srgb,var(--kq-c,var(--kq-mauve)) 78%,var(--kq-deep))}
[data-kumo-qam-tab] svg{color:inherit!important;fill:currentColor}
[data-kumo-qam-tab][data-kumo-on]{background:var(--kq-c,${INK})!important;color:var(--kq-on)!important}
[data-kumo-qam-tab]{transition:transform .22s cubic-bezier(.2,.8,.2,1),background-color .2s,color .2s}
[data-kumo-qam-tab]:not([data-kumo-on]):not(.gpfocus):hover{background:color-mix(in srgb,var(--kq-c,var(--kq-violet)) 22%,${WHITE})!important}
[data-kumo-qam-tab].gpfocus{background:${VIOLET}!important;color:#fff!important;transform:scale(1.08)}
[data-kumo-qam-title]{animation:kumo-qam-pop .4s cubic-bezier(.2,.8,.2,1) both}
@keyframes kumo-qam-pop{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:none}}
[data-kumo-qam-surface],[data-kumo-qam-focus]{transition:background-color .18s}
@media (prefers-reduced-motion: reduce){[data-kumo-qam-root] *{animation:none!important;transition:none!important}}
/* Titre de la rubrique : Fredoka, de la couleur de la rubrique, sans bulle, centré au-dessus des cartes (268 px, à 10 px du bord). */
[data-kumo-qam-title]{position:relative;display:flex!important;align-items:center;justify-content:center;box-sizing:border-box;width:268px!important;min-height:40px;margin:8px 0 10px 10px!important;padding:0!important;border:none!important;
  background:none!important;box-shadow:none!important;color:var(--kq-c,${INK})!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:700!important;font-size:22px!important;line-height:28px!important;text-align:center}
[data-kumo-qam-title] *{color:inherit!important;background-color:transparent!important;box-shadow:none!important;font-family:"Kumo Fredoka",sans-serif!important}
[data-kumo-qam-title] .DialogButton:is(.gpfocus,:hover){background:${VIOLET}!important;color:#fff!important}
/* Nom d'un plugin : au centre, coupé par « … » avant le bouton Retour. */
[data-kumo-qam-title]>div{flex:0 1 auto!important;min-width:0;margin:0!important;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* Page d'un plugin : Decky colle son en-tête en haut du défilement ; fond plein, sinon les cartes passent à travers. */
[data-kumo-qam-title][style*=sticky]{background:var(--kq-pearl)!important;box-shadow:0 0 0 14px var(--kq-pearl)!important}
[data-kumo-qam-title]:has(>.DialogButton:first-child){padding:0 42px!important}
[data-kumo-qam-title]>.DialogButton svg{margin:0!important}
/* Boutons de la ligne de titre (Magasin et Paramètres de Decky, Retour) : ronds, sur les côtés, le titre reste au centre. */
[data-kumo-qam-title]>.DialogButton{position:absolute!important;top:50%;right:0;left:auto;width:36px!important;height:36px!important;min-width:0!important;min-height:0!important;margin:-18px 0 0!important;padding:0!important;display:flex!important;align-items:center;justify-content:center;
  border-radius:50%!important;background:var(--kq-btn)!important;color:var(--kq-c,${INK})!important;box-shadow:none!important;transition:background-color .15s,transform .15s}
[data-kumo-qam-title]>.DialogButton:first-child{left:0;right:auto}
[data-kumo-qam-title]>.DialogButton:nth-last-child(2):not(:first-child){right:44px}
[data-kumo-qam-title]>.DialogButton:hover{background:var(--kq-c,${VIOLET})!important;color:var(--kq-on)!important}
[data-kumo-qam-title]>.DialogButton.gpfocus{background:${VIOLET}!important;color:#fff!important;box-shadow:0 0 0 3px var(--kq-ring)!important}
[data-kumo-qam-surface]{border-radius:14px}
[data-kumo-qam-root] :is([data-kumo-qam-surface],[data-kumo-qam-focusable]).gpfocus{background-color:${LAV}!important}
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
/* Marges de -8 px : sans ces 16 px, le contenu s'arrêtait plus tôt à droite qu'à gauche. Et le trait de Steam doublait le nôtre. */
[data-kumo-qam-row]>*{max-width:calc(100% + 16px)!important}
[data-kumo-qam-row]>*::after{display:none!important}
/* Liste déroulante posée seule dans une ligne (Langue d'Unifideck) : elle débordait à gauche et s'arrêtait avant le bord droit. */
[data-kumo-qam-row]>.DialogButton{margin-left:0!important;margin-right:0!important;width:100%!important;max-width:100%!important}
/* Unifideck, connexions aux boutiques : logo dans une pastille douce, verte si le compte est relié, orange sinon. */
[data-kumo-qam-sec] div:has(>.unifideck-store-auth-button){min-height:40px;--ku:var(--kq-green)}
[data-kumo-qam-sec] div:has(>.unifideck-store-auth-button.disconnected){--ku:var(--kq-orange)}
[data-kumo-qam-sec] div:has(>.unifideck-store-auth-button)>div:first-child{gap:10px!important}
[data-kumo-qam-sec] div:has(>.unifideck-store-auth-button)>div:first-child>svg{box-sizing:content-box;flex:none;padding:7px;border-radius:10px;background:color-mix(in srgb,var(--ku) var(--kq-soft),transparent)}
[data-kumo-qam-sec] div:has(>.unifideck-store-auth-button)>div:first-child :is(svg,svg *){color:var(--ku)!important}
[data-kumo-qam-sec] .unifideck-store-auth-button.DialogButton{min-height:32px!important;height:32px!important;border-radius:10px!important;padding:0 12px!important;font-size:13px!important;font-weight:700!important}
[data-kumo-qam-sec] .unifideck-store-auth-button.connected.DialogButton{width:36px!important;padding:0!important}
[data-kumo-qam-sec] .unifideck-store-auth-button.connected.DialogButton svg{width:16px;height:16px}
[data-kumo-qam-sec] .unifideck-store-auth-button.disconnected.DialogButton:not(.gpfocus):not(:hover){background:color-mix(in srgb,var(--kq-orange) var(--kq-soft),transparent)!important;color:var(--kq-orange)!important}
/* Se déconnecter : rouge au survol. */
[data-kumo-qam-sec] .unifideck-store-auth-button.connected.DialogButton:hover:not(.gpfocus){background:var(--kq-danger)!important}
[data-kumo-qam-sec] .unifideck-store-auth-button.connected.DialogButton:hover:not(.gpfocus) :is(svg,svg *){color:var(--kq-on)!important}
/* La même liste depuis Unifideck 0.7.6 : logo, nom, connexion et options posés directement dans la ligne. */
[data-kumo-qam-sec] .unifideck-store-row-header{padding:2px 0!important}
[data-kumo-qam-sec] .unifideck-store-row-header>svg{box-sizing:content-box;flex:none;padding:7px;border-radius:10px;background:color-mix(in srgb,var(--ku) var(--kq-soft),transparent)}
[data-kumo-qam-sec] .unifideck-store-row-header>svg,[data-kumo-qam-sec] .unifideck-store-row-header>svg *{color:var(--ku)!important}
[data-kumo-qam-sec] .unifideck-store-row-options-gap{display:none!important}
[data-kumo-qam-sec] .unifideck-store-row-options.DialogButton{flex:0 0 32px!important;min-width:0!important;width:32px!important;min-height:32px!important;height:32px!important;padding:0!important;border-radius:10px!important;display:flex!important;align-items:center;justify-content:center}
[data-kumo-qam-sec] .unifideck-store-row-options.DialogButton.gpfocus{background:${VIOLET}!important;color:#fff!important;box-shadow:0 0 0 3px var(--kq-ring)!important}
/* Ses deux onglets : côte à côte à parts égales, sans fondu ni défilement du texte, sur le fond du volet. */
.unifideck-qam-tabs div:has(>[role=tablist])>div:not([role=tablist]){display:none!important}
.unifideck-qam-tabs div:has(>div>[role=tablist])::before{background:var(--kq-pearl)!important;box-shadow:none!important}
.unifideck-qam-tabs :is(div:has(>[role=tablist]),[role=tablist],[role=tablist]>div){width:100%!important;max-width:none!important;padding:0!important;margin:0!important}
.unifideck-qam-tabs [role=tablist]>div{-webkit-mask-image:none!important;mask-image:none!important;justify-content:flex-start!important}
.unifideck-qam-tabs [role=tablist]>div>.Panel{margin:4px 0 0 2px!important}
.unifideck-qam-tabs [role=tab]{flex:1 1 0!important;min-width:0!important;justify-content:center!important}
.unifideck-qam-tabs [role=tab] *{color:inherit!important}
.unifideck-qam-tabs [role=tab] span>div>div>div{-webkit-mask-image:none!important;mask-image:none!important;justify-content:center}
.unifideck-qam-tabs [role=tab] span>div>div>div>div{padding:0!important;animation:none!important;transform:none!important}
.unifideck-qam-tabs [role=tab] span>div>div>div>div+div{display:none!important}
/* Unifideck, jeux installés : le nom sur une ligne, la taille dessous, puis les deux boutons à parts égales. */
[data-kumo-qam-sec] div:has(>div>.unifideck-download-uninstall-btn){flex-wrap:wrap;gap:8px 10px!important;padding:12px 0!important}
[data-kumo-qam-sec] div:has(>div>.unifideck-download-uninstall-btn)+div:has(>div>.unifideck-download-uninstall-btn){border-top:1.5px solid var(--kq-line)}
[data-kumo-qam-sec] div:has(>div>.unifideck-download-uninstall-btn)>span:first-child svg{width:20px;height:20px}
[data-kumo-qam-sec] div:has(>div>.unifideck-download-uninstall-btn)>div:nth-child(2)>div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-kumo-qam-sec] div:has(>div>.unifideck-download-uninstall-btn)>div:nth-child(2)>div:first-child{font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:15px}
[data-kumo-qam-sec] div:has(>div>.unifideck-download-uninstall-btn)>div:nth-child(2)>div:nth-child(2){font-size:12px!important;color:${MUTED}!important}
[data-kumo-qam-sec] div:has(>.unifideck-download-uninstall-btn){flex:1 0 100%!important;gap:8px!important}
[data-kumo-qam-sec] div:has(>.unifideck-download-uninstall-btn)>.DialogButton{--ku:var(--kq-danger);flex:1 1 0!important;min-height:34px!important;height:34px!important;padding:0 8px!important;border-radius:10px!important;font-size:13px!important;font-weight:700!important;
  filter:none!important;box-shadow:none!important;transform:none!important}
[data-kumo-qam-sec] .unifideck-download-play-btn.DialogButton{--ku:var(--kq-green)!important}
[data-kumo-qam-sec] .unifideck-download-update-btn.DialogButton{--ku:var(--kq-blue)!important}
[data-kumo-qam-sec] :is(.unifideck-download-play-btn,.unifideck-download-update-btn).DialogButton:not(.gpfocus):not(:hover){background:color-mix(in srgb,var(--ku) var(--kq-soft),transparent)!important;color:color-mix(in srgb,var(--ku) 78%,var(--kq-deep))!important}
[data-kumo-qam-sec] .unifideck-download-uninstall-btn.DialogButton:not(.gpfocus):not(:hover){background:var(--kq-btn)!important;color:${INK}!important}
[data-kumo-qam-sec] :is(.unifideck-download-play-btn,.unifideck-download-update-btn,.unifideck-download-uninstall-btn).DialogButton:hover:not(.gpfocus){background:var(--ku)!important;color:var(--kq-on)!important}
[data-kumo-qam-sec] :is(.unifideck-download-play-btn,.unifideck-download-update-btn,.unifideck-download-uninstall-btn,.unifideck-store-auth-button).DialogButton.gpfocus{background:${VIOLET}!important;color:#fff!important;box-shadow:0 0 0 3px var(--kq-ring)!important}
[data-kumo-qam-row] div{min-width:0!important}
[data-kumo-qam-card]{margin:0 18px 12px 6px!important;border-radius:22px!important;box-shadow:0 6px 16px var(--kq-shadow);overflow:hidden}
[data-kumo-qam-sec] .DialogButton{border-radius:14px!important;min-height:40px;transition:background-color .2s,color .2s,transform .2s}
[data-kumo-qam-sec] .DialogButton:not(.gpfocus){background:var(--kq-btn)!important;color:${INK}!important}
[data-kumo-qam-sec] .DialogButton.gpfocus{background:${VIOLET}!important;color:#fff!important;transform:scale(1.02)}
[data-kumo-qam-sec] .DialogButton.gpfocus *{color:#fff!important}
[data-kumo-qam-sec] .DialogButton>div:has(>svg),[data-kumo-qam-sec] .DialogButton>div:has(>img),[data-kumo-qam-sec] .DialogButton>div:has(>span:first-child>svg){justify-content:flex-start!important;gap:14px;width:100%}
[data-kumo-qam-row] .SliderControl+.Panel div div{font-size:11px!important;letter-spacing:0!important}
/* « Désactivé » en majuscules touchait le « 1 ». */
[data-kumo-qam-on="5"] [data-kumo-qam-row] .SliderControl+.Panel div div{text-transform:capitalize!important}
[class*="tab_"] .DialogButton:not([data-kumo-qam-sec] .DialogButton):not([data-kumo-qam-title] .DialogButton){margin-right:22px!important;width:auto!important;border-radius:14px!important;background:${WHITE}!important;color:${INK}!important;box-shadow:0 4px 12px var(--kq-shadow)}
/* Sélection / survol : même poids que la règle « fond blanc » ci-dessus (sinon le fond restait blanc et le texte, blanc aussi, disparaissait). */
[class*="tab_"] .DialogButton:is(.gpfocus,:hover):not([data-kumo-qam-sec] .DialogButton):not([data-kumo-qam-title] .DialogButton){background:${VIOLET}!important;color:#fff!important}
[class*="tab_"] .DialogButton:is(.gpfocus,:hover):not([data-kumo-qam-sec] .DialogButton):not([data-kumo-qam-title] .DialogButton) *{color:#fff!important}
[data-kumo-qam-sec] .DialogButton:hover:not(.gpfocus){background:${VIOLET}!important;color:#fff!important}
/* Leurs libellés et icônes portent une couleur en ligne (encre) : au survol, en blanc aussi (sinon encre sur violet). */
[data-kumo-qam-sec] .DialogButton:hover:not(.gpfocus) *{color:#fff!important}
.friendlist.GamepadMode{margin:10px 18px 10px 0!important;height:calc(100% - 20px)!important;width:auto!important;border:none!important;border-radius:22px;box-shadow:0 6px 16px var(--kq-shadow);overflow:hidden}
/* Liste d'amis / conversations : titre qui respire, séparateurs discrets, textes coupés proprement (…). */
.friendlist .FriendsListSteamDeckTopSection{container-type:inline-size;--kq-c:var(--kq-pink)}
/* Même titre que les autres rubriques, en rose comme sa tuile ; un peu plus petit quand Steam rétrécit la liste. */
.friendlist .TabPanelHeader{position:relative;justify-content:center!important;box-sizing:border-box;width:100%!important;height:53px!important;margin:0!important;padding:12px 0 8px!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:700!important;
  font-size:min(22px,8cqw)!important;line-height:28px!important;color:var(--kq-c)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.friendlist .FriendActionsContainer{position:absolute!important;right:14px;top:14px;margin:0!important}
.friendlist .FriendsListSteamDeckTopSection{border-bottom:1.5px solid var(--kq-line)!important;margin-bottom:6px}
.friendlist .friend{border-top:1.5px solid var(--kq-line)!important;padding-right:14px!important;box-sizing:border-box;max-width:100%}
.friendlist .friend:first-child,.friendlist [class*=TabList] .friend:first-of-type{border-top:none!important}
.friendlist .friend div:not(:has(img)){min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis}
/* Réglages rapides : icônes des lignes (son, micro, avion, wifi…) de la teinte de la rubrique. */
[data-kumo-qam-on="4"] [data-kumo-qam-row] :is(svg,svg *){color:var(--kq-c)!important}
/* Favoris, amis, groupes, conversations : une couleur chacun (les tracés portent une couleur en ligne), l'onglet ouvert sur un
   fond de sa teinte. */
.friendlist .FriendsListTab{--kq-c:var(--kq-mauve)}
.friendlist .FriendsListTab:has(.SVGIcon_FavoriteFriends){--kq-c:var(--kq-gold)}
.friendlist .FriendsListTab:has(.SVGIcon_FriendIcon){--kq-c:var(--kq-green)}
.friendlist .FriendsListTab:has(.SVGIcon_Group){--kq-c:var(--kq-blue)}
.friendlist .FriendsListTab:has(.SVGIcon_RecentChats){--kq-c:var(--kq-pink)}
.friendlist .FriendsListTab,.friendlist .FriendsListTab :is(svg,svg *){color:var(--kq-c)!important}
.friendlist .FriendsListTab.Active{position:relative;isolation:isolate}
.friendlist .FriendsListTab.Active::before{content:"";position:absolute;z-index:-1;inset:0 -5px -5px;border-radius:10px;background:color-mix(in srgb,var(--kq-c) var(--kq-soft),transparent)}
.friendlist .FriendsListTab:not(.Active):hover{position:relative;isolation:isolate}
.friendlist .FriendsListTab:not(.Active):hover::before{content:"";position:absolute;z-index:-1;inset:0 -5px -5px;border-radius:10px;background:color-mix(in srgb,var(--kq-c) 10%,transparent)}
/* LB et RB : Steam ne les montre que si la manette est sur la liste ; à la souris ils disparaissaient. Toujours là
   (quand on écrit, Steam estompe déjà toute la liste). */
#QuickAccess-Menu .friendlist .FriendsListSteamDeckTabs>:not(.FriendsListTab){opacity:1!important}
/* Dessins de touches de Steam, blancs : foncés en thème Clair (LB, RB, « Maintenez … appuyé »). */
html:not([data-kumo-theme=dark]) .friendsui-container img[src*="/steaminputglyphs/"]{filter:invert(.86)}
/* Ajouter un ami, créer un groupe : bouton rond, de la couleur de l'onglet. */
.friendlist .FriendActionsContainer>[role=button]{--kq-c:var(--kq-blue);border-radius:50%!important;background:var(--kq-btn)!important}
.friendlist .FriendActionsContainer>.AddFriendButton{--kq-c:var(--kq-green)}
.friendlist .FriendActionsContainer>[role=button]:not(.gpfocus) :is(svg,svg *){color:var(--kq-c)!important}
.friendlist .FriendActionsContainer>[role=button]:not(.gpfocus):hover{background:var(--kq-c)!important}
.friendlist .FriendActionsContainer>[role=button]:not(.gpfocus):hover :is(svg,svg *){color:var(--kq-on)!important}
.friendlist .FriendActionsContainer>[role=button].gpfocus{background:#6C4CF1!important;box-shadow:0 0 0 3px var(--kq-ring)!important}
.friendlist .FriendActionsContainer>[role=button].gpfocus :is(svg,svg *){color:#fff!important}
.friendlist .ChatRoomGroupAvatar_initials{color:${INK}!important;-webkit-text-fill-color:currentColor!important;background:none!important;text-shadow:none!important}
/* Trait entre les groupes comme les autres, icônes de tri et de téléphone en couleur (elles étaient grises ou trop pâles). */
.friendlist .friendGroup{border-color:var(--kq-line)!important}
.friendlist .SortByRecent svg [fill]:not([fill=none]){fill:var(--kq-mauve)!important}
.friendlist .SortByRecent svg :is(circle,line,polyline,path){stroke:var(--kq-mauve)!important}
.friendlist .SVGIcon_MobilePhone :is(path,rect){fill:var(--kq-green)!important}
/* Titres des groupes : vert en jeu, bleu en ligne (les couleurs d'état de Steam). */
.friendlist .friendGroup .groupName,.friendlist .friendGroup .groupName *{font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important}
.friendlist .gameGroup .groupName,.friendlist .gameGroup .groupName *{color:color-mix(in srgb,var(--kq-green) 78%,var(--kq-deep))!important}
.friendlist .onlineFriends .groupName,.friendlist .onlineFriends .groupName *{color:color-mix(in srgb,var(--kq-blue) 78%,var(--kq-deep))!important}
/* Dernier message : Steam le met sur 10 px de haut, le haut et le bas des lettres étaient coupés. */
.friendlist .RecentMessagesTabList .friend .labelHolder>:nth-child(2) div{height:auto!important;line-height:16px!important}
/* Date d'une conversation récente et 3e ligne d'un ami en jeu : lisibles (9 et 10 px chez Steam), avec un peu d'air entre les amis. */
.friendlist .RecentMessagesTabList .friend>.labelHolder+div{font-size:12px!important;line-height:12px!important;height:auto!important;font-weight:600!important;color:${MUTED}!important;text-transform:none!important;letter-spacing:0!important;transform:translate(-6px,1px)}
/* Ami en jeu : trois lignes sur 38 px chez Steam, elles se touchaient d'un ami à l'autre. */
.friendlist .gameGroup .friend{height:auto!important;min-height:50px;padding-top:4px!important;padding-bottom:4px!important}
.friendlist .gameGroup .friend .labelHolder{height:auto!important}
.friendlist .gameGroup .friend .labelHolder>:nth-child(2){height:auto!important}
.friendlist .gameGroup .friend .labelHolder>:nth-child(2)>div{position:static!important;height:auto!important;line-height:16px!important;font-size:12px!important}
/* Survol d'un ami à la souris : lavande plutôt que le voile noir de Steam ; cadres d'avatar animés masqués, comme dans les messages. */
.friendlist .friendStatusHover:is(:hover,.Friend_ContextMenuActive){background-color:${LAV}!important}
:is(.friendlist,.chatWindow .chatHeader) .avatarFrame{display:none!important}
/* « Créer un chat de groupe » : il se confondait avec la carte. */
#QuickAccess-Menu .friendlist .DialogButton{width:100%!important;margin:0!important;min-height:44px;background:var(--kq-btn)!important;color:${INK}!important;box-shadow:none!important;border-radius:999px!important}
#QuickAccess-Menu .friendlist .DialogButton:is(.gpfocus,:hover){background:#6C4CF1!important;color:#fff!important}
/* Mini-profil au survol d'un ami : une carte Kumo au lieu du bloc gris. */
.miniProfileHoverInner{background:${WHITE}!important;border:3px solid var(--kq-line)!important;border-radius:22px!important;box-shadow:0 18px 44px rgba(0,0,0,.35)!important;overflow:hidden!important}
.miniProfileHoverInner>div>:first-child:has(>:is(img,video):only-child){display:none!important}
.miniProfileHoverInner :not(img):not(video):not(.avatarStatus):not(.friendPlayerLevel){background-color:transparent!important;background-image:none!important}
.miniProfileHoverInner *{color:${INK}!important;font-family:"Kumo Nunito",sans-serif!important;text-shadow:none!important}
.miniProfileHoverInner .avatarHolder+div *{color:${MUTED}!important}
.miniProfileHoverInner .avatarHolder+div>div>div>:first-child *{color:${INK}!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important}
.miniProfileHoverInner .avatarHolder{box-shadow:none!important}
.miniProfileHoverInner .avatarHolder img{border-radius:18px!important}
.miniProfileHoverInner .avatarHolder .avatarStatus,.miniProfileHoverInner .avatarFrame{display:none!important}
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
/* ---------- Chat (maquette X-A) : une grille unique ----------
   16 px de marge de chaque côté, avatars dans une colonne de 28 px, texte, bulles, images et pastilles 40 px plus loin.
   Seul le .msg enfant direct d'un bloc est une bulle : Steam met aussi la classe « msg » sur des éléments intérieurs
   (messages vocaux), qui formaient des bulles emboîtées et un petit pavé vide qui dépassait. */
.chatWindow{--kc-g:16px;--kc-av:28px;--kc-ind:40px}
.chatWindow .chatHistory{margin:0!important;padding:8px var(--kc-g) 16px!important;box-sizing:border-box}
.chatWindow .chatHistoryScroll{-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 24px);mask-image:linear-gradient(to bottom,transparent 0,#000 24px)}
/* Ligne du nom : avatar 28 px, nom, heure ; plus de barre bleue de statut de Steam. */
.chatWindow .ChatSpeaker{margin:16px 0 4px!important}
.chatWindow .ChatSpeaker .speaker{display:flex!important;align-items:center;gap:8px;padding:0!important;margin:0!important}
.chatWindow .speakerHoverArea{display:flex!important;align-items:center;gap:12px}
.chatWindow .speakerHoverArea>div:first-child{width:auto!important;display:flex!important}
.chatWindow .speakerHoverArea .avatarHolder,.chatWindow .speakerHoverArea .avatarHolder img{width:var(--kc-av)!important;height:var(--kc-av)!important;margin:0!important}
.chatWindow .speakerHoverArea [class*=avatarFrame],.chatWindow .speakerStatus{display:none!important}
.chatWindow .speakerName{font-size:14px!important;line-height:20px!important;margin:0!important}
.chatWindow .speakerTimeStamp{font:600 12px/20px "Kumo Nunito",sans-serif!important;margin:0!important;font-variant-numeric:tabular-nums}
/* Mes messages : nom et avatar en miroir à droite (heure · nom · avatar). */
.chatWindow .ChatMessageBlock:has(>.isCurrentUser){display:flex!important;flex-direction:column;align-items:flex-end}
.chatWindow .ChatSpeaker.isCurrentUser .speaker,.chatWindow .ChatSpeaker.isCurrentUser .speakerHoverArea{flex-direction:row-reverse}
.chatWindow .ChatSpeaker.isCurrentUser .avatarHolder,.chatWindow .ChatSpeaker.isCurrentUser .speakerAvatar{display:flex!important}
/* Bulles */
.chatWindow .ChatMessageBlock>.msg{width:fit-content!important;max-width:calc(100% - 2 * var(--kc-ind))!important;box-sizing:border-box;margin:4px 0 0 var(--kc-ind)!important;padding:8px 14px!important;
  border-radius:18px!important;background:var(--kq-bubble)!important}
.chatWindow .ChatSpeaker+.msg{border-top-left-radius:6px!important}
.chatWindow .ChatMessageBlock>.msg .msgText{font-size:15px!important;line-height:22px!important}
.chatWindow .ChatMessageBlock>.msg .msgText,.chatWindow .ChatMessageBlock>.msg .msgText *{color:${INK}!important}
.chatWindow .ChatMessageBlock:has(>.isCurrentUser)>.msg{margin:4px var(--kc-ind) 0 0!important;background:linear-gradient(135deg,#4361EE,#7B4CF1)!important}
.chatWindow .ChatSpeaker.isCurrentUser+.msg{border-radius:18px 6px 18px 18px!important}
.chatWindow .ChatMessageBlock:has(>.isCurrentUser)>.msg .msgText,.chatWindow .ChatMessageBlock:has(>.isCurrentUser)>.msg .msgText *{color:#fff!important}
.chatWindow .ChatMessageBlock .msg .msg{float:none!important;width:auto!important;max-width:none!important;margin:0!important;padding:0!important;border-radius:0!important;background:none!important;box-shadow:none!important}
.chatWindow .voiceChannelInviteClear{display:none!important}
/* Images et vidéos : sans bulle autour, 320 px, coins arrondis (Steam les dimensionne en % : la bulle a une vraie largeur). */
.chatWindow .ChatMessageBlock>.msg:has(.chatImageContainer,.BBCodeImageWrapper,video){width:min(100% - 2 * var(--kc-ind),320px)!important;padding:0!important;background:none!important}
.chatWindow .ChatMessageBlock>.msg:has(.chatImageContainer,.BBCodeImageWrapper,video) .msgText{width:100%!important}
.chatWindow .ChatMessageBlock .msg .chatImageContainer{display:block!important;width:100%!important}
.chatWindow .msg :is(.chatImageContainer,.BBCodeImageWrapper){max-width:none!important;border-radius:16px!important;overflow:hidden}
.chatWindow .msg .BBCodeImageWrapper{width:100%!important}
.chatWindow .ChatMessageBlock .msg :is(img.chatImageFull,video){display:block;max-width:100%!important}
/* Messages système (vocal) : ligne d'événement centrée, traits fins, petite icône micro, texte gris droit. */
.chatWindow .ChatMessageBlock>.msg:has(>.voiceChannelInvite){align-self:stretch;display:flex!important;align-items:center;gap:12px;width:auto!important;max-width:none!important;margin:12px 0!important;padding:0!important;
  background:none!important;border-radius:0!important;box-shadow:none!important}
.chatWindow .ChatMessageBlock>.msg:has(>.voiceChannelInvite)::before,.chatWindow .ChatMessageBlock>.msg:has(>.voiceChannelInvite)::after{content:"";flex:1;height:1.5px;background:${TRACK}}
.chatWindow .msg .msg.voiceChannelInvite{position:relative;max-width:75%!important;padding-left:22px!important;font:700 12.5px/16px "Kumo Nunito",sans-serif!important;font-style:normal!important;color:${MUTED}!important;text-align:center}
.chatWindow .msg .msg.voiceChannelInvite *{font-style:normal!important;color:${MUTED}!important}
.chatWindow .msg .msg.voiceChannelInvite::before{content:"";position:absolute;left:0;top:0;width:16px;height:16px;background:var(--kq-accent);
  -webkit-mask:${MIC} center/contain no-repeat;mask:${MIC} center/contain no-repeat}
/* Image masquée : rectangle en pointillés « + Image masquée », sans majuscules, même style des deux côtés. */
.chatWindow .ChatMessageBlock>.msg:has(.BBCodeAlreadyCollapsed){background:none!important;padding:0!important;box-shadow:none!important}
.chatWindow .msg .BBCodeAlreadyCollapsed{display:inline-flex!important;align-items:center;gap:8px;height:36px;padding:0 14px 0 10px;box-sizing:border-box;border:1.5px dashed var(--kq-ring);border-radius:14px;background:none!important}
.chatWindow .msg .BBCodeAlreadyCollapsed .BBCodeCollapseControl{order:-1;position:static!important;width:20px;height:20px;display:flex;align-items:center;justify-content:center;background:none!important}
.chatWindow .msg .BBCodeAlreadyCollapsed .BBCodeCollapseControl svg{position:static!important;width:16px!important;height:16px!important;fill:var(--kq-accent)!important;color:var(--kq-accent)!important}
.chatWindow .msg .BBCodeAlreadyCollapsed .BBCodeCollapseControl svg *{fill:var(--kq-accent)!important;stroke:var(--kq-accent)!important}
.chatWindow .msg .BBCodeAlreadyCollapsed *:not(svg):not(path){margin:0!important;padding:0!important;background:none!important;text-transform:none!important;letter-spacing:0!important;font:700 13px/18px "Kumo Nunito",sans-serif!important;color:${MUTED}!important}
/* Mes images masquées : même gris que celles de l'ami (la règle des bulles blanches passait devant). */
/* Carte posée dans ma bulle (vidéo, lien) : son texte suit la carte, pas la bulle (il était blanc sur blanc en Clair). */
.chatWindow .ChatMessageBlock:has(>.isCurrentUser)>.msg .msgText [data-kumo-qam-surface],.chatWindow .ChatMessageBlock:has(>.isCurrentUser)>.msg .msgText [data-kumo-qam-surface] *{color:${INK}!important}
.chatWindow .ChatMessageBlock:has(>.isCurrentUser)>.msg .msgText .BBCodeAlreadyCollapsed .BBCodeAlreadyCollapsedText{color:${MUTED}!important}
.chatWindow .ChatMessageBlock.gpfocus .BBCodeAlreadyCollapsed{border-style:solid;border-color:#6C4CF1;background:${LAV}!important}
/* Aperçu de lien : carte Kumo (vignette à gauche, titre, 3 lignes, adresse en minuscules), sans le fond jaune flou. */
.chatWindow .ChatMessageBlock>.msg:has(.ChatMessageOpenGraph){padding:0!important;background:none!important;width:min(100% - 2 * var(--kc-ind),420px)!important}
.chatWindow .ChatMessageOpenGraph,.chatWindow .ChatMessageOpenGraph *{font-family:"Kumo Nunito",sans-serif!important;text-shadow:none!important}
.chatWindow .ChatMessageOpenGraph{margin:0!important;padding:0!important;border-radius:16px!important;overflow:hidden!important;background:${WHITE}!important;border:1.5px solid var(--kq-line)}
.chatWindow .OpenGraphImgBackground{display:none!important}
.chatWindow .OpenGraphContent{display:flex!important;gap:12px;padding:12px!important;align-items:flex-start;width:auto!important}
.chatWindow .OpenGraphImgContainer{float:none!important;flex:0 0 112px!important;width:112px!important;height:auto!important;margin:0!important;border-radius:12px!important;overflow:hidden}
.chatWindow .OpenGraphImgContainer img{width:100%!important;height:auto!important;display:block}
.chatWindow .ChatMessageOpenGraph_Body{flex:1 1 auto;min-width:0;padding:0!important;float:none!important;width:auto!important}
.chatWindow .ChatMessageOpenGraph_Title{display:block;font:600 15px/20px "Kumo Fredoka",sans-serif!important;color:${INK}!important;margin-bottom:4px}
.chatWindow .ChatMessageOpenGraph_Description{font-size:13px!important;line-height:18px!important;color:${MUTED}!important;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.chatWindow .OpenGraphFooter{display:flex!important;align-items:center;gap:8px;padding:8px 12px!important;border-top:1.5px solid var(--kq-line);background:none!important}
.chatWindow .OpenGraphMessageURL{flex:1;min-width:0;background:none!important;padding:0!important;text-transform:none!important;letter-spacing:0!important;font-size:12px!important;color:${MUTED}!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chatWindow .OpenGraphMessageURL *{text-transform:none!important;background:none!important;color:${MUTED}!important}
.chatWindow .OpenGraphURLButton :is(svg,svg *){color:${MUTED}!important}
.chatWindow .OpenGraphURLButton svg{width:16px!important;height:16px!important}
.chatWindow .speakerTimeStamp{align-self:center!important}
.chatWindow .OpenGraphURLButton{flex:none;width:28px;height:28px;margin:0!important;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--kq-btn)}
/* « X tape un message… » et l'aide « Maintenez … appuyé » : discrets, sans fond, sous le dernier message (place réservée). */
.chatWindow .FriendChatTypingNotification{background:transparent!important;box-shadow:none!important;padding:0 var(--kc-g)!important;box-sizing:border-box;
  font:600 12px/16px "Kumo Nunito",sans-serif!important;color:${MUTED}!important;display:flex;align-items:center;pointer-events:none}
.chatWindow .FriendChatTypingNotification *{color:${MUTED}!important;font-size:12px!important;background-color:transparent!important}
.chatWindow .chatHistory{padding-bottom:44px!important}
/* En-tête : trois boutons ronds de 40 px. */
.chatWindow .chatHeader .RightSideButtonContainer{display:flex!important;align-items:center;gap:8px;padding-right:var(--kc-g)!important}
.chatWindow .chatHeader :is(.FriendActionsButton,.oneOnOneVoiceChatButton,.inviteAnotherFriendButton){width:40px!important;height:40px!important;min-width:40px!important;padding:0!important;margin:0!important;
  display:flex!important;align-items:center;justify-content:center;border-radius:50%!important;background:var(--kq-btn)!important;color:${INK}!important}
.chatWindow .chatHeader :is(.FriendActionsButton,.oneOnOneVoiceChatButton,.inviteAnotherFriendButton) svg{width:20px!important;height:20px!important;fill:currentColor!important}
.chatWindow .chatHeader :is(.FriendActionsButton,.oneOnOneVoiceChatButton,.inviteAnotherFriendButton).gpfocus{background:#6C4CF1!important;color:#fff!important;box-shadow:0 0 0 3px var(--kq-ring)!important}
/* Boutons de la discussion, à deux ou en groupe : une couleur chacun ; au survol, le bouton se remplit de sa couleur ;
   sous la manette, violet comme partout. */
.chatWindow .chatHeader :is(.FriendActionsButton,.oneOnOneVoiceChatButton,.inviteAnotherFriendButton,.chatRoomGroupHeaderBottomRow [role=button]:not(.chatRoomGroupActiveChat)){--kq-c:var(--kq-gold);background:var(--kq-btn)!important;cursor:pointer;transition:background-color .18s,box-shadow .18s,transform .12s}
.chatWindow .chatHeader .oneOnOneVoiceChatButton,.chatWindow .chatHeader .chatRoomGroupHeaderBottomRow [role=button]:has(.SVGIcon_VoiceChannelMic){--kq-c:var(--kq-green)!important}
.chatWindow .chatHeader .inviteAnotherFriendButton,.chatWindow .chatHeader .chatRoomGroupHeaderBottomRow [role=button]:has(.SVGIcon_Group){--kq-c:var(--kq-blue)!important}
.chatWindow .chatHeader .chatRoomGroupHeaderBottomRow [role=button]:has(.SVGIcon_CommentThread){--kq-c:var(--kq-pink)!important}
.chatWindow .chatHeader .chatRoomGroupHeaderBottomRow [role=button]:has(.SVGIcon_Invite){--kq-c:var(--kq-orange)!important}
.chatWindow .chatHeader .chatRoomGroupHeaderBottomRow [role=button]:has(.SVGIcon_Bell){--kq-c:var(--kq-gold)!important}
.chatWindow .chatHeader .chatRoomGroupHeaderBottomRow [role=button]:not(:has([class*=SVGIcon])){--kq-c:var(--kq-mauve)!important}
.chatWindow .chatHeader :is(.FriendActionsButton,.oneOnOneVoiceChatButton,.inviteAnotherFriendButton,.chatRoomGroupHeaderBottomRow [role=button]:not(.chatRoomGroupActiveChat)) :is(svg,svg *){color:var(--kq-c)!important}
.chatWindow .chatHeader :is(.FriendActionsButton,.oneOnOneVoiceChatButton,.inviteAnotherFriendButton,.chatRoomGroupHeaderBottomRow [role=button]:not(.chatRoomGroupActiveChat)):hover{background:var(--kq-c)!important}
.chatWindow .chatHeader :is(.FriendActionsButton,.oneOnOneVoiceChatButton,.inviteAnotherFriendButton,.chatRoomGroupHeaderBottomRow [role=button]:not(.chatRoomGroupActiveChat)):hover :is(svg,svg *),.chatWindow .chatHeader .chatRoomGroupHeaderBottomRow [role=button]:not(.chatRoomGroupActiveChat):hover>div:not(.ChatUnreadMessageIndicator){color:var(--kq-on)!important}
.chatWindow .chatHeader :is(.FriendActionsButton,.oneOnOneVoiceChatButton,.inviteAnotherFriendButton,.chatRoomGroupHeaderBottomRow [role=button]:not(.chatRoomGroupActiveChat)).gpfocus{background:#6C4CF1!important;box-shadow:0 0 0 3px var(--kq-ring)!important}
.chatWindow .chatHeader :is(.FriendActionsButton,.oneOnOneVoiceChatButton,.inviteAnotherFriendButton,.chatRoomGroupHeaderBottomRow [role=button]:not(.chatRoomGroupActiveChat)).gpfocus :is(svg,svg *),.chatWindow .chatHeader .chatRoomGroupHeaderBottomRow [role=button]:not(.chatRoomGroupActiveChat).gpfocus>div:not(.ChatUnreadMessageIndicator){color:#fff!important}
.chatWindow .chatHeader :is(.FriendActionsButton,.oneOnOneVoiceChatButton,.inviteAnotherFriendButton,.chatRoomGroupHeaderBottomRow [role=button]:not(.chatRoomGroupActiveChat)):active{transform:scale(.93)}
/* Barre de réactions d'un message (émoji, « ⋮ »), au survol ou sous la manette : pastille Kumo au lieu du carré gris de Steam.
   Reconnue à ses dessins : l'heure, l'alerte d'envoi et les réactions déjà posées (des images) gardent leur mise en forme. */
.chatWindow .ChatMessageBlock>.msg>div:has(>svg,>*>svg):not(:has(img)):not(.msgText):not(.msg){align-items:center;gap:2px;padding:3px!important;border-radius:999px!important;
  background:${WHITE}!important;border:1.5px solid var(--kq-line)!important;box-shadow:0 6px 16px var(--kq-shadow)!important}
.chatWindow .ChatMessageBlock>.msg>div:has(>svg,>*>svg):not(:has(img)):not(.msgText):not(.msg)>*{display:flex;align-items:center;justify-content:center;width:30px!important;height:30px!important;border-radius:50%!important;background:transparent!important;flex:none}
.chatWindow .ChatMessageBlock>.msg>div:has(>svg,>*>svg):not(:has(img)):not(.msgText):not(.msg)>*:hover{background:${LAV}!important}
.chatWindow .ChatMessageBlock>.msg>div:has(>svg,>*>svg):not(:has(img)):not(.msgText):not(.msg) svg{width:18px!important;height:18px!important;fill:${MUTED}!important;color:${MUTED}!important}
.chatWindow .ChatMessageBlock>.msg>div:has(>svg,>*>svg):not(:has(img)):not(.msgText):not(.msg) svg *{fill:${MUTED}!important}
/* Sélection à la manette : sur la bulle, pas sur toute la rangée. */
.chatWindow .ChatMessageBlock.gpfocus{background:none!important;box-shadow:none!important;outline:none!important}
.chatWindow .ChatMessageBlock.gpfocus>.msg:not(:has(>.voiceChannelInvite)):not(:has(.BBCodeAlreadyCollapsed)),.chatWindow .ChatMessageBlock>.msg.gpfocus:not(:has(.BBCodeAlreadyCollapsed)){box-shadow:0 0 0 3px #6C4CF1!important}
/* Séparateur de date : centré, traits fins, libellé en Fredoka. */
.chatWindow .timeDivision{display:flex!important;align-items:center;gap:12px;margin:20px 0 8px!important;padding:0!important;width:auto!important}
.chatWindow .timeDivision :is(.preHorizDivider,.horizDivider){flex:1 1 0!important;width:auto!important;min-width:0;height:1.5px!important;margin:0!important;border:0!important;background:${TRACK}!important}
.chatWindow .timeDivision,.chatWindow .timeDivision *{color:${MUTED}!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:12px!important;letter-spacing:.04em;white-space:nowrap}
/* Zone de saisie : sans le cadre gris de Steam (fond translucide, ombre, fond plus clair sous la manette) ni le contour
   rectangulaire autour du bloc ; seuls le champ arrondi et le bouton rond restent. */
.GamepadMode .chatWindow .chatEntry>:not(.chatUploadContainer),.GamepadMode .chatWindow .chatEntry.ChatEntryFocusWithin>:not(.chatUploadContainer){background-color:transparent!important;box-shadow:none!important;animation:none!important;transform:none!important}
.chatWindow .chatEntry[data-kumo-qam-focus],.chatWindow .chatEntry [data-kumo-qam-focus],.chatWindow [data-kumo-qam-focus]:has(>.chatEntry){box-shadow:none!important;background-color:transparent!important}
.chatWindow .chatEntry,.chatWindow .chatEntry>*{outline:none!important}
.chatWindow .chatEntry form{display:flex;align-items:center;gap:10px}
.chatWindow .chatEntry textarea{background:var(--kq-input)!important;border:1.5px solid color-mix(in srgb,var(--kq-muted) 75%,var(--kq-input))!important;border-radius:22px!important;color:${INK}!important;padding:10px 18px!important;font-family:"Kumo Nunito",sans-serif!important;box-sizing:border-box}
.chatWindow .chatEntry textarea{min-height:44px!important;line-height:22px!important;font-size:15px!important;resize:none}
.chatWindow .chatEntry button{flex:0 0 44px!important;min-width:44px!important;max-width:44px!important}
.chatWindow .chatEntry>:not(.chatUploadContainer){margin:0 var(--kc-g) 12px!important}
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
/* Discussion : cartes OpenGraph et invitations sélectionnées/survolées en lavande, sans toucher aux bulles de texte. */
[data-kumo-qam-root] .gpfocus .msg div.ChatMessageOpenGraph,[data-kumo-qam-root] .ChatMessageInvite.gpfocus,[data-kumo-qam-root] .ChatMessageInvite:hover{background:${LAV}!important;border-radius:12px}
[data-kumo-qam-root] .ChatMessageInvite.gpfocus *,[data-kumo-qam-root] .ChatMessageInvite:hover *{color:${INK}!important}
/* Notifications : une carte blanche par notification, décollée du bord de l'écran, sans traits de séparation,
   texte encre/gris lisible ; la notification choisie passe en lavande cernée de violet (pas de gris sombre). */
[class*=tab_Notifications] *::before{display:none!important}
[class*=tab_Notifications] *{font-family:"Kumo Nunito",sans-serif!important}
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast):not([class*=tab_]){box-sizing:border-box;width:auto!important;margin:0 22px 12px 8px!important;border-radius:18px!important;overflow:hidden;
  background:${WHITE}!important;box-shadow:0 4px 12px var(--kq-shadow)!important;transition:background-color .18s,box-shadow .18s,transform .2s cubic-bezier(.2,.8,.2,1)}
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast):not([class*=tab_]) *{background-color:transparent!important;color:${MUTED}!important}
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast):not([class*=tab_]) [role=progressbar]{background:${TRACK}!important}
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast):not([class*=tab_]) [role=progressbar]>div{background:#6C4CF1!important}
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast):not([class*=tab_]) img{border-radius:10px!important}
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast):not([class*=tab_]) .Focusable{margin:0!important;width:auto!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;overflow:visible!important;transform:none!important}
/* Bloc de texte (colonne de lignes) : 1re ligne en gras, 2e en encre, le reste en gris. */
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast):not([class*=tab_]) div:has(>div+div):has(>div:first-child>div)>div:nth-child(1),
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast):not([class*=tab_]) div:has(>div+div):has(>div:first-child>div)>div:nth-child(1) *{color:${INK}!important;font-weight:800!important;font-size:13px!important;line-height:18px!important;height:auto!important}
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast):not([class*=tab_]) div:has(>div+div):has(>div:first-child>div)>div:nth-child(1){height:auto!important;line-height:18px!important;align-items:center}
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast):not([class*=tab_]) div:has(>div+div):has(>div:first-child>div)>div:nth-child(2){color:${INK}!important;font-weight:700!important;font-size:14px!important;line-height:19px!important}
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast):not([class*=tab_]) div:has(>div+div):has(>div:first-child>div)>div:nth-child(n+3){font-size:13px!important;line-height:18px!important}
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast):not([class*=tab_]) svg{color:var(--kq-head)!important;fill:var(--kq-head)!important}
[class*=tab_Notifications] :is(.Focusable,.DeckyGamepadUIQAMToast).gpfocus:not([class*=tab_]){background:${LAV}!important;box-shadow:inset 0 0 0 3px #6C4CF1,0 8px 18px rgba(75,47,214,.22)!important;transform:scale(1.02)}
/* Notifications des plugins Decky : même carte, au même bord que les autres ; l'heure en gris (presque invisible en Sombre). */
[class*=tab_Notifications] .DeckyGamepadUIQAMToast{margin:0 22px 12px 10px!important}
[class*=tab_Notifications] .DeckyGamepadUIQAMToast:not([class*=tab_]) div:has(>div+div):has(>div:first-child>div)>div:nth-child(1)>div:last-child:not(:first-child){color:${MUTED}!important;font-weight:700!important;font-size:12px!important}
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
  // Menu ou confirmation ouvert dans le volet : icônes, ligne « Annuler » avec sa pastille, en-tête (comme ailleurs).
  try { decorateMenus(doc); } catch { /* menu en cours de fermeture */ }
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
    for (const k of kids) {
      k.dataset.kumoQamTab = "";
      // « aria-selected » plutôt que le nombre de classes : l'onglet vocal et les onglets bloqués en portent aussi une de plus.
      const on = k.getAttribute("aria-selected") === "true";
      k.toggleAttribute("data-kumo-on", on);
      if (on) root.dataset.kumoQamOn = k.id.replace("quickaccess_tab_", ""); // teinte de la rubrique ouverte
    }
  }
  markLayout(root);
  // Couleurs. D'abord toutes les lectures (styles calculés, tailles), ensuite toutes les écritures :
  // alterner les deux forçait un recalcul complet de la page à chaque élément (10 s à l'ouverture du chat).
  const win = doc.defaultView!;
  const els = Array.from(root.querySelectorAll<HTMLElement>("*")).filter((el) => !(el instanceof SVGElement) && !el.closest("[data-kumo-qam-tab],[data-kumo-qam-title],[data-kumo-own]")); // data-kumo-own : dessiné par Kumo, déjà aux bonnes couleurs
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
    // (Une barre d'onglets de plugin, comme celle d'Unifideck, n'est pas un titre non plus.)
    const title = darkBg && !el.querySelector(":scope>.Panel") && !el.closest("[data-kumo-qam-sec],[data-kumo-qam-card],.DialogButton,.friendsui-container,.chatWindow") && r.top < 90 && r.height > 28 && r.height < 80 && r.width > 200 && (el.textContent ?? "").trim().length < 40;
    const st: Saved = title
      ? { bg: el.style.backgroundColor, color: el.style.color, kind: "none", textKind: "none", small: false }
      : {
        bg: el.style.backgroundColor,
        color: el.style.color,
        grad: darkGrad,
        // Ligne sélectionnée au moment où on la découvre : son voile blanc est la sélection de Steam, pas un rail de
        // curseur ; repeinte en « glass », elle gardait un fond lavande après le départ de la sélection.
        kind: glassBg ? (el.matches(".gpfocus,.gpfocuswithin") ? "focus" : "glass") : !darkBg ? "none" : el.classList.contains("gpfocus") ? "focus" : "surface",
        textKind: lightFg ? "ink" : greyFg ? "muted" : "none",
        // Rails de curseur, fonds d'interrupteur… : gris lavande plutôt que blanc, pour rester visibles.
        // (Sauf les fins séparateurs de la discussion, qui prennent la couleur du fond.)
        small: r.height > 0 && r.height < 40 && !(r.height < 12 && r.width > 200 && !!el.closest(".chatWindow")),
        // Fins éléments de la discussion (ombre de défilement sous l'en-tête…) : transparents (ils faisaient une bande blanche).
        thin: r.height > 0 && r.height < 12 && r.width > 200 && !!el.closest(".chatWindow"),
      };
    fresh.push([el, st, title]);
  }
  for (const [el, st, title] of fresh) {
    el.dataset.kumoOb = el.style.backgroundColor;
    el.dataset.kumoObi = el.style.backgroundImage;
    el.dataset.kumoOc = el.style.color;
    if (title) el.dataset.kumoQamTitle = "";
    saved.set(el, st);
    if (st.kind === "none" && st.textKind === "none" && !st.grad) continue;
    const set = (k: "backgroundColor" | "backgroundImage" | "color", v: string) => { if (el.style[k] !== v) el.style[k] = v; };
    if (st.grad) set("backgroundImage", "none");
    if (st.kind === "surface") {
      set("backgroundColor", st.thin ? "transparent" : st.small ? TRACK : WHITE);
      el.toggleAttribute("data-kumo-qam-surface", true);
    } else if (st.kind === "glass") {
      set("backgroundColor", TRACK);
    } else if (st.kind === "focus") {
      set("backgroundColor", st.bg);
      el.toggleAttribute("data-kumo-qam-focusable", true);
    }
    if (st.textKind === "ink") set("color", INK);
    else if (st.textKind === "muted") set("color", MUTED);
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
        if (k.hasAttribute("data-kumo-qam-head") || k.hasAttribute("data-kumo-qam-row") || k.hasAttribute("data-kumo-qam-sep")) continue;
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

// Fermeture du volet : Steam le cache 250 ms après la demande, même si le glissement est en retard (il redonne d'abord la
// sélection à la page, ~150 ms sur l'accueil). La fin coupée se jouait alors à l'ouverture suivante : le volet sortait à
// moitié, rentrait, puis ressortait. Le glissement est donc accéléré pour tenir dans le temps qu'il reste.
const SLIDE = 120;
let closedAt = 0;
let store: any = null;
function watchClose() {
  const m = menuStore();
  if (!m?.CloseSideMenus || m === store) return;
  unwatchClose();
  store = m;
  m.CloseSideMenus = function (this: any, ...a: any[]) {
    if (m.m_eOpenSideMenu) closedAt = performance.now();
    return Object.getPrototypeOf(m).CloseSideMenus.apply(this ?? m, a);
  };
}
function unwatchClose() {
  if (store) delete store.CloseSideMenus; // celle de Steam, sur le prototype, reprend sa place
  store = null;
}
const onSlide = (e: TransitionEvent) => {
  const el = e.target as HTMLElement;
  const since = performance.now() - closedAt;
  if (e.propertyName !== "transform" || el.parentElement?.id !== "browserview_target" || store?.m_eOpenSideMenu || since > 1000) return;
  const left = 250 - since;
  if (left >= SLIDE) return;
  const a = el.getAnimations().find((x: any) => x.transitionProperty === "transform");
  if (left > 40) a?.updatePlaybackRate(SLIDE / left); else a?.finish();
};

const QAM_BUILD = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); // propre à ce chargement du plugin
function attach() {
  watchClose();
  const tree = getGamepadNavigationTrees().find((t: any) => /^QuickAccess/.test(t?.m_ID ?? ""));
  const d: Document | undefined = tree?.m_Root?.m_element?.ownerDocument;
  if (!d || d === doc) return;
  detach();
  clean(d);
  doc = d;
  themeDoc(d);
  // Feuille laissée par un chargement précédent du plugin (arrêt raté) : remplacée par celle de ce chargement.
  const stale = d.getElementById(STYLE_ID) as HTMLElement | null;
  if (stale && stale.dataset.kumoBuild !== QAM_BUILD) stale.remove();
  if (!d.getElementById(STYLE_ID)) {
    const st = d.createElement("style");
    st.id = STYLE_ID;
    st.dataset.kumoBuild = QAM_BUILD;
    // Classes de Steam connues de Decky (elles changent à chaque mise à jour).
    const C: any = quickAccessControlsClasses ?? {};
    const G: any = gamepadDialogClasses ?? {};
    // Onglets d'un plugin Decky (Unifideck : Paramètres, Téléchargements), qui reprend ceux des pages de Steam.
    const T: any = findClassModule((m: any) => m.TabRowTabs && m.Tab && m.Selected) ?? {};
    const tab = `[data-kumo-qam-on="999"] .Panel>.${T.Tab}.Panel`;
    const TABS = !T.Tab || !T.Selected ? "" : `
[data-kumo-qam-on="999"] .Panel:has(>.${T.Tab}.Panel){box-sizing:border-box;width:268px;margin:4px 0 0 10px;padding:4px!important;gap:4px!important;border-radius:14px;background:${WHITE};box-shadow:0 6px 16px var(--kq-shadow)}
${tab}{box-sizing:border-box;height:36px!important;padding:0 4px!important;border-radius:10px!important;background:transparent!important;color:${MUTED}!important;box-shadow:none!important;
  font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:14px!important;line-height:36px!important;letter-spacing:0!important;text-transform:none!important;transition:background-color .15s,color .15s}
${tab}:hover{background:color-mix(in srgb,var(--kq-teal) var(--kq-soft),transparent)!important;color:${INK}!important}
${tab}.${T.Selected}{background:var(--kq-teal)!important;color:var(--kq-on)!important}
${tab}.gpfocus{background:${VIOLET}!important;color:#fff!important;box-shadow:0 0 0 3px var(--kq-ring)!important}
`;
    // Fermeture plus courte que celle de Steam (voir onSlide). Volet fermé : une seule classe, ou « Expanded » (chat en
    // grand) en dernier ; ouvert, Steam en ajoute une après.
    const X = (quickAccessMenuClasses as any)?.Expanded;
    const CLOSE = `#browserview_target>div:not([class*=" "])${X ? `,#browserview_target>div[class$="${X}"]` : ""}{transition-duration:${SLIDE}ms!important}`;
    // Menus et confirmations ouverts depuis le volet (chat, amis) : mêmes cartes que les menus Kumo de la fenêtre principale.
    st.textContent = CSS + CLOSE + TABS + menuCss() + (C.BatteryPercentageLabel ? `.${C.BatteryPercentageLabel}{font-size:26px!important;line-height:30px!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:700!important}` : "")
      // Ligne d'un plugin (Kumo, Unifideck…) : Steam éclaircit toute la ligne autour du bouton sélectionné,
      // qui est déjà violet ; ce voile gris faisait un deuxième cadre.
      + (G.HighlightOnFocus ? `[data-kumo-qam-root] .${G.HighlightOnFocus}.gpfocuswithin:has(.DialogButton.gpfocus){background:transparent!important}
[data-kumo-qam-root] .${G.HighlightOnFocus}.gpfocuswithin:has(.DialogButton.gpfocus)::after{opacity:0!important}` : "")
      // Ligne sélectionnée (interrupteur, liste…) : la lavande de Kumo plutôt que le voile gris de Steam.
      + (G.Field ? `[data-kumo-qam-sec] .${G.Field}:is(.gpfocus,.gpfocuswithin):not(:has(.DialogButton.gpfocus)){background-color:${LAV}!important;border-radius:16px!important}` : "")
      // Toutes les zones sélectionnées ou survolées ont les coins arrondis (seules certaines lignes l'étaient).
      + (G.HighlightOnFocus ? `[data-kumo-qam-sec] .${G.HighlightOnFocus}:is(.gpfocus,.gpfocuswithin,:hover),[data-kumo-qam-sec] .${G.HighlightOnFocus}:is(.gpfocus,.gpfocuswithin,:hover)::after{border-radius:16px!important}` : "")
      + (G.Field ? `[data-kumo-qam-sec] .${G.Field}:hover{border-radius:16px!important}
[data-kumo-qam-sec] .${G.Field}[role=button]:hover{background-color:${LAV}!important}` : "")
      // La zone colorée ne touche plus les traits ; tout en haut d'une carte, elle en suit l'arrondi (6 px de chaque côté).
      + (G.Field ? `[data-kumo-qam-row]>.${G.Field}{margin-top:4px!important;margin-bottom:4px!important;padding-top:8px!important;padding-bottom:8px!important}
[data-kumo-qam-sec]>[data-kumo-qam-row]:first-child>.${G.Field}[role=button]{margin-top:-6px!important;margin-bottom:6px!important}` : "");
    d.head.appendChild(st);
  }
  // Changer de rubrique ne fait qu'échanger « aria-selected » si son contenu est déjà chargé : sans le suivre, l'ancienne tuile
  // restait allumée et le contenu gardait les couleurs de Steam. Second passage une fois la rubrique en place.
  observer = new MutationObserver((list) => {
    schedule();
    if (list.some((m) => m.type === "attributes")) d.defaultView?.setTimeout(() => { if (doc === d) schedule(); }, 350);
  });
  d.addEventListener("transitionstart", onSlide);
  observer.observe(d.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-selected"] });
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
  for (const a of ["data-kumo-qam-card", "data-kumo-qam-sec", "data-kumo-qam-head", "data-kumo-qam-row", "data-kumo-qam-sep", "data-kumo-qam-surface", "data-kumo-qam-focus", "data-kumo-qam-focusable", "data-kumo-qam-tab", "data-kumo-qam-on", "data-kumo-qam-title", "data-kumo-qam-root", "data-kumo-qam-rail", "data-kumo-on", "data-kumo-badge", "data-kumo-blue"]) {
    d.querySelectorAll(`[${a}]`).forEach((e) => e.removeAttribute(a));
  }
}

function detach() {
  observer?.disconnect();
  observer = null;
  pending = false;
  saved = new WeakMap();
  if (doc) {
    doc.removeEventListener("transitionstart", onSlide);
    clean(doc);
    try { undecorateMenus(doc); } catch { /* menus déjà fermés */ }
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
  unwatchClose();
}
