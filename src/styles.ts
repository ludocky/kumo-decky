import { GLYPH_CSS } from "./ui/glyphs";
import { FONT_CSS } from "./fonts.generated";
import { NIGHT_CSS, nightOn } from "./ui/theme";
import { iconSvg, iconUri } from "./ui/iconset";
import { MENU_ANIM } from "./ui/menuTiles.generated";

// Feuille de style du panneau, injectée dans la vue du menu Steam.
// Toutes les classes commencent par « kumo- » pour ne jamais toucher au style de Steam.
export const PANEL_WIDTH = 640;
// Coche blanche en image de fond (sur une pastille de couleur : un masque effacerait la pastille).
const COCHE_BLANCHE = `url("data:image/svg+xml;utf8,${encodeURIComponent(iconSvg("coche", undefined, 'color="#fff"'))}")`;

/* Fond de la sélection manette, commun à tous les écrans (Dé et chasse aux succès gardent le leur, voir leurs maquettes).
   Déclaré dans les deux feuilles : le panneau et les pages vivent dans deux fenêtres de Steam différentes. */
const FOCUS_VARS = `html{--k-focus-bg:#4B2FD6;--k-focus-ring:#7B5CFF}
html[data-kumo-theme=dark]{--k-focus-bg:#6C4CF1;--k-focus-ring:#8E6BFF}`;

export const KUMO_CSS = `${FONT_CSS}
html,body{background:transparent!important}
${FOCUS_VARS}
.kumo-root{--ink:#2A1F3D;--muted:#625B78;--violet:#4B2FD6;--lav:#EFEAFF;
  position:fixed;inset:0;z-index:100;isolation:isolate;display:flex;width:${PANEL_WIDTH}px;height:100vh;box-sizing:border-box;
  background:#F6F4FB;border-radius:0 32px 32px 0;overflow:hidden;color:var(--ink);
  font-family:"Kumo Nunito",sans-serif;font-weight:700;
  /* Pas d'ombre portée : la fenêtre du panneau la couperait net à son bord (trait vertical, coin assombri).
     Steam assombrit déjà l'arrière-plan quand le panneau est ouvert. */
  animation:kumo-in .18s ease-out}
@keyframes kumo-in{from{transform:translateX(-24px);opacity:.4}}
@media (prefers-reduced-motion: reduce){.kumo-root{animation:none}}
.kumo-root *{box-sizing:border-box}
/* Colonne des rubriques */
.kumo-rail{width:132px;flex:none;padding:14px 10px;display:flex;flex-direction:column;align-items:center;gap:6px;
  background:#fff;border-right:1px solid #ECE8F5}
.kumo-logo{height:48px;display:flex;align-items:center;gap:6px;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:24px;color:var(--violet)}
.kumo-nav{width:112px;height:80px;border-radius:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;
  font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:12px;color:#5E5873;text-align:center;transition:background .12s}
/* Rubrique ouverte : fond teinté et icône colorée, sans anneau (l'anneau violet faisait croire que la sélection y restait) */
.kumo-nav.kumo-on{background:var(--lav);color:var(--violet)}
.kumo-nav.gpfocus{background:#F1EDFF;color:var(--violet)}
.kumo-nav.kumo-on.gpfocus{box-shadow:none}
.kumo-avatar{width:40px;height:40px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(60,40,120,.2);object-fit:cover;background:#FFD1DC}
.kumo-rail-bottom{margin-top:auto}
/* Contenu */
.kumo-main{flex:1;min-width:0;padding:16px 22px 14px;display:flex;flex-direction:column;gap:12px;overflow:hidden}
.kumo-scroll{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:18px;padding:12px;margin:-12px;scrollbar-width:none}
.kumo-scroll::-webkit-scrollbar{display:none}
.kumo-status-row{display:flex;justify-content:flex-end}
.kumo-status{height:38px;display:flex;align-items:center;gap:12px;padding:0 16px;border-radius:999px;background:#fff;
  box-shadow:0 4px 12px rgba(60,40,120,.12);font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15px}
.kumo-sep{width:2px;height:18px;background:#DDD7EC}
.kumo-card{background:#fff;border-radius:22px;box-shadow:0 6px 16px rgba(60,40,120,.10)}
.kumo-game{min-height:72px;display:flex;align-items:center;gap:12px;padding:10px 12px}
.kumo-game-act{display:flex;align-items:center;gap:8px;flex:none}
.kumo-cover{width:50px;height:50px;border-radius:14px;flex:none;object-fit:cover;background:linear-gradient(160deg,#3B2A7A,#E36C8E 70%,#FFB37A)}
.kumo-col{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.kumo-t1{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:18px;line-height:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kumo-t2{font-weight:700;font-size:13px;line-height:17px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kumo-pill{align-self:flex-start;margin:0;padding:6px 24px;border:3px solid #fff;border-radius:999px;
  background:linear-gradient(90deg,#4F7BFF,#8A5CFF);color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:24px;line-height:30px;
  box-shadow:0 6px 16px rgba(90,80,255,.32)}
.kumo-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.kumo-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
/* Tuiles */
.kumo-tile{border:4px solid #fff;border-radius:24px;box-shadow:0 8px 18px rgba(60,40,120,.16);padding:10px 14px;
  display:flex;flex-direction:column;gap:7px;position:relative;overflow:hidden;color:var(--ink);
  background-image:radial-gradient(rgba(255,255,255,.28) 1.5px,transparent 1.7px);background-size:14px 14px;transition:transform .1s}
.kumo-tile.gpfocus,.kumo-tile:focus-within{outline-color:transparent}
/* Tuiles violet et rose : texte blanc pour un contraste net (comme en Portable). */
.kumo-tile.kumo-light{color:#fff}
.kumo-th{display:flex;align-items:center;gap:10px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:19px;line-height:24px}
.kumo-ts{font-weight:800;font-size:13px;line-height:17px}
.kumo-right{margin-left:auto}
.kumo-yellow{background-color:#FFC531}.kumo-cyan{background-color:#34C3EE}.kumo-violet{background-color:#8E6BFF}
.kumo-green{background-color:#3FD07A}.kumo-pink{background-color:#E8407F}.kumo-orange{background-color:#FF9A4D}
/* Curseur */
/* Marge de la moitié du rond : à 0 % comme au maximum, le rond reste dans la tuile, à égale distance des bords */
.kumo-track{height:14px;border-radius:999px;background:rgba(255,255,255,.8);position:relative;margin:6px 13px}
.kumo-fill{position:absolute;inset:0 auto 0 0;border-radius:999px;background:var(--ink)}
.kumo-knob{position:absolute;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:#fff;border:4px solid var(--ink);box-shadow:0 2px 6px rgba(0,0,0,.2)}
/* Volume au-delà de 100 % (jusqu'à 150 %) : la part en trop en rouge, et un repère à 100 % */
.kumo-over{position:absolute;top:0;bottom:0;border-radius:0 999px 999px 0;background:#FF4D5E;transition:width .18s ease}
.kumo-mark{position:absolute;top:-3px;bottom:-3px;width:3px;margin-left:-1.5px;border-radius:2px;background:rgba(42,31,61,.4)}
/* Interrupteur */
.kumo-sw{width:58px;height:32px;flex:none;border-radius:999px;border:3px solid #fff;background:rgba(42,31,61,.28);position:relative}
.kumo-sw::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:left .15s}
.kumo-sw.kumo-on{background:var(--ink)}
.kumo-sw.kumo-on::after{left:29px}
.kumo-row{display:flex;align-items:center;gap:10px}
/* Boutons ronds */
.kumo-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:40px;padding:0 16px;border:3px solid #fff;border-radius:999px;
  font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15px;box-shadow:0 4px 10px rgba(60,40,120,.14);background:#fff;color:var(--ink);flex:none;white-space:nowrap}
.kumo-count{display:inline-flex;align-items:center;height:34px;padding:0 13px;border-radius:999px;background:rgba(42,31,61,.08);color:var(--muted);
  font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;flex:none;white-space:nowrap}
.kumo-count-on{background:rgba(47,184,102,.15);color:#1E7A45}
.kumo-btn.kumo-dark{background:var(--ink);color:#fff}
.kumo-btn.kumo-green{background:#3FD07A;color:#14301F}
.kumo-btn.kumo-red{background:#E8407F;color:#fff}
.kumo-btn.kumo-soft{background:var(--lav);color:var(--violet)}
.kumo-btn.kumo-icon{width:44px;height:44px;padding:0}
.kumo-btn.kumo-big{height:48px;font-size:17px}
/* Divers */
.kumo-stat{height:78px;padding:10px 14px;display:flex;flex-direction:column;justify-content:center;gap:2px;border-bottom:5px solid #8E6BFF}
.kumo-num{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:28px;line-height:32px}
.kumo-bar{height:16px;border-radius:999px;background:rgba(255,255,255,.8);overflow:hidden}
.kumo-bar>div{height:100%;border-radius:999px;background:var(--ink)}
.kumo-list-item{min-height:72px;display:flex;align-items:center;gap:14px;padding:10px 12px}
.kumo-av{width:48px;height:48px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(60,40,120,.2);flex:none;object-fit:cover;
  display:flex;align-items:center;justify-content:center;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:20px}
.kumo-dot{width:9px;height:9px;border-radius:50%;flex:none;display:inline-block}
.kumo-sub{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:17px;color:var(--muted)}
.kumo-empty{padding:22px;text-align:center;color:var(--muted);font-weight:800;font-size:15px}
.kumo-steam{position:relative;contain:layout paint;background:#1E1440;border-radius:22px;padding:8px 0;overflow:hidden}
.kumo-steam>*{width:100%!important;margin:0!important;background:transparent!important}
.kumo-steam>*>*{width:100%!important}
/* Le menu de Steam en tuiles (maquette BC1) : ses boutons gardent leur place dans la page, seul notre contenu se voit. */
.kumo-mgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.kumo-mgrid>div{min-width:0;width:auto;overflow:visible} /* Steam : 240 px de large et coupé */
.kumo-mlogo,.kumo-mgrid [role=menuitem]{position:relative;width:100%;height:auto;aspect-ratio:1;margin:0;padding:0;border:4px solid #fff;border-radius:24px;overflow:hidden;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;box-shadow:0 8px 18px rgba(20,10,60,.2);
  font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15.5px;line-height:19px;white-space:nowrap}
.kumo-mgrid>.kumo-mlogo{overflow:hidden}
.kumo-mlogo{background:linear-gradient(135deg,#4F7BFF,#8A5CFF);color:#fff;font-weight:700;font-size:46px;line-height:50px;padding-bottom:6px}
.kumo-mgrid [role=menuitem]{background-color:#fff;color:var(--ink);transition:transform .22s cubic-bezier(.2,.8,.2,1),box-shadow .22s cubic-bezier(.2,.8,.2,1),border-color .18s}
.kumo-mgrid .kumo-mt{background:radial-gradient(rgba(255,255,255,.28) 1.5px,transparent 1.7px) 0 0/14px 14px var(--c);color:var(--k)}
.kumo-mt>*{display:none}
.kumo-mt>:has(>.km-i){display:contents;color:inherit}
.kumo-mt .km-i{width:62px;height:62px;flex:none;overflow:visible}
.kumo-mgrid [role=menuitem].gpfocus{z-index:1;transform:scale(1.05);border-color:#fff;box-shadow:0 0 0 4px #7B5CFF,0 14px 26px rgba(123,92,255,.5)}
.kumo-mgrid [role=menuitem]:active{transform:scale(.97)}
html[data-kumo-theme=dark] .kumo-mlogo,html[data-kumo-theme=dark] .kumo-mgrid [role=menuitem]:not(.gpfocus){border-color:#2D2650}
.kumo-mx>*{max-width:100%;margin:0!important;width:auto!important;padding:0 8px;color:inherit!important;font:inherit!important;text-align:center}
.kumo-mx>:not(:has(svg,img)){overflow:hidden;text-overflow:ellipsis}
.kumo-mx svg,.kumo-mx img{width:50px;height:50px}
html[data-kumo-theme=dark] .kumo-mgrid [role=menuitem]:not(.kumo-mt){background-color:#231D3D}
${MENU_ANIM}
/* Aide manette */
.kumo-help{display:flex;align-items:center;gap:18px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;color:var(--muted)}
.kumo-help span{display:flex;align-items:center;gap:6px}
.kumo-gl{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;padding:0 7px;border-radius:999px;background:var(--ink);color:#fff;font-size:13px}
/* ---------- Animations du panneau ---------- */
@keyframes kumo-fade{from{opacity:0;transform:translateX(12px)}to{opacity:1;transform:none}}
.kumo-scroll>*{animation:kumo-fade .32s cubic-bezier(.2,.8,.2,1) backwards} /* backwards : à la fin, la transformation de sélection reprend la main */
.kumo-scroll>*:nth-child(2){animation-delay:.04s}.kumo-scroll>*:nth-child(3){animation-delay:.08s}
.kumo-scroll>*:nth-child(4){animation-delay:.12s}.kumo-scroll>*:nth-child(5){animation-delay:.16s}.kumo-scroll>*:nth-child(n+6){animation-delay:.2s}
.kumo-tile,.kumo-btn,.kumo-nav,.kumo-list-item,.kumo-card{transition:transform .22s cubic-bezier(.2,.8,.2,1),box-shadow .22s cubic-bezier(.2,.8,.2,1),background-color .2s,color .2s,border-color .18s,outline-color .18s}
.kumo-tile{outline:4px solid transparent;outline-offset:2px}
.kumo-tile.gpfocus,html[data-kumo-theme=dark] .kumo-tile.gpfocus{transform:scale(1.03);transform-origin:50% 100%;border-color:#fff;box-shadow:0 0 0 4px var(--k-focus-ring),0 14px 26px rgba(123,92,255,.38);outline-color:transparent;will-change:transform;
  animation:kumo-beat 2.6s ease-in-out .3s infinite}
/* Tuile choisie du panneau : double anneau signature blanc + violet et battement très doux. */
@keyframes kumo-beat{0%,100%{transform:scale(1.03)}50%{transform:scale(1.045)}} /* grandir depuis le bas plutôt que monter : l'élément reste sous le curseur */
.kumo-btn{outline:3px solid transparent;outline-offset:2px}
.kumo-btn.gpfocus{transform:scale(1.06)}
/* Boutons sélectionnés : ils changent de couleur au lieu d'être entourés. */
.kumo-btn.gpfocus,.kumo-btn.kumo-dark.gpfocus,.kumo-btn.kumo-soft.gpfocus{background:var(--k-focus-bg);color:#fff;outline-color:transparent;box-shadow:0 8px 18px rgba(75,47,214,.35)}
.kumo-btn.kumo-red.gpfocus{background:#B8235E;color:#fff}
.kumo-t2.kumo-warn{color:#E8407F}
html[data-kumo-theme=dark] .kumo-t2.kumo-warn{color:#FF7AB6}
.kumo-btn.kumo-red.kumo-armed{box-shadow:0 0 0 3px #fff,0 0 0 6px #E8407F}
.kumo-btn.kumo-green.gpfocus{background:#1F9D55;color:#fff}
.kumo-nav.gpfocus,.kumo-nav.kumo-on.gpfocus{background:var(--k-focus-bg);color:#fff}
.kumo-btn:active,.kumo-tile:active{transform:scale(.97)}
.kumo-nav.gpfocus{transform:scale(1.05)}
/* Alimentation : rouge quand on la sélectionne */
.kumo-nav.kumo-power.gpfocus,.kumo-nav.kumo-power:hover{background:#E5484D!important;color:#fff!important}
.kumo-nav svg{transition:transform .25s cubic-bezier(.2,.8,.2,1)}
.kumo-nav.gpfocus svg,.kumo-nav.kumo-on svg{transform:scale(1.12)}
.kumo-list-item{outline:3px solid transparent;outline-offset:2px}
.kumo-list-item.gpfocus,.kumo-list-item:has(.gpfocus){transform:translateX(4px) scale(1.015);outline-color:transparent;box-shadow:0 0 0 3px var(--k-focus-ring),0 10px 22px rgba(75,47,214,.26)}
.kumo-fill{transition:width .18s ease}.kumo-knob{transition:left .18s ease}
.kumo-tile[role=slider]{position:relative;padding-bottom:24px}
.kumo-tile .kumo-hint{display:flex;align-items:center;justify-content:center;gap:5px;bottom:5px}
.kumo-tile .kumo-hint .kg{margin:0!important;vertical-align:0!important}
.kumo-hint{position:absolute;left:14px;right:14px;bottom:3px;font-size:10px;font-weight:800;letter-spacing:.02em;text-align:center;opacity:0;transform:translateY(3px);transition:opacity .2s,transform .2s;pointer-events:none}
.kumo-tile.gpfocus .kumo-hint{opacity:.85;transform:none}
.kumo-knob{transition:left .18s ease,transform .2s cubic-bezier(.2,.8,.2,1),background-color .2s}
.kumo-tile.kumo-editing,html[data-kumo-theme=dark] .kumo-tile.kumo-editing{border-color:#fff;box-shadow:0 0 0 5px var(--k-focus-ring),0 0 0 9px rgba(123,92,255,.35),0 14px 26px rgba(60,40,120,.3)}
.kumo-tile.kumo-editing .kumo-knob{transform:scale(1.3);background:var(--violet,#7B5CFF);border-color:#fff}
.kumo-tile.kumo-editing .kumo-track{background:#fff}
.kumo-pill{animation:kumo-pop .4s cubic-bezier(.2,.8,.2,1) both}
@keyframes kumo-pop{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){.kumo-root *,.kumo-root *::before,.kumo-root *::after{animation:none!important;transition:none!important}}
/* Tuile indisponible sur cet écran : grisée, sans action. */
.kumo-tile.kumo-off{background-color:#E4E0EE;color:#5F5878;box-shadow:none;justify-content:center}
html[data-kumo-theme=dark] .kumo-tile.kumo-off{background-color:#2D2650;color:#AEA4D4}
/* Choix (apparence, manette) : le choix en cours est lavande, cerné de violet. */
.kumo-btn.kumo-picked{box-shadow:inset 0 0 0 3px #6C4CF1,0 4px 10px rgba(60,40,120,.14)}
.kumo-btn.kumo-pad{justify-content:flex-start;gap:10px;padding:0 14px 0 10px;width:100%;height:42px}
.kumo-grid2:has(>.kumo-pad){gap:12px}
/* Intitulé de rubrique collé à ce qu'il présente ; un peu d'air avant l'aide du bas. */
.kumo-scroll>.kumo-sub+*{margin-top:-8px}
.kumo-scroll{padding-bottom:16px}
.kumo-pad-name{overflow:hidden;text-overflow:ellipsis}
.kumo-btn.gpfocus .kg{box-shadow:0 0 0 2px rgba(255,255,255,.55)}
/* ---------- Apparence sombre ---------- */
html[data-kumo-theme=dark] .kumo-root{--ink:#EEEAFB;--muted:#A9A1C6;--violet:#7B5CFF;--lav:#33295F;background:#15112A}
html[data-kumo-theme=dark] .kumo-rail{background:#1C1735;border-right-color:#2D2650}
html[data-kumo-theme=dark] .kumo-logo{color:#B9A6FF}
html[data-kumo-theme=dark] .kumo-nav{color:#A9A1C6}
html[data-kumo-theme=dark] .kumo-nav.kumo-on{background:#2D2650;color:#C9B8FF}
/* Sombre : la règle de la rubrique ouverte passait devant celle du focus (rubrique sous la manette invisible). */
html[data-kumo-theme=dark] .kumo-nav.gpfocus,html[data-kumo-theme=dark] .kumo-nav.kumo-on.gpfocus{background:var(--k-focus-bg);color:#fff}
html[data-kumo-theme=dark] .kumo-avatar,html[data-kumo-theme=dark] .kumo-av{border-color:#2D2650}
html[data-kumo-theme=dark] .kumo-status,html[data-kumo-theme=dark] .kumo-card,html[data-kumo-theme=dark] .kumo-btn:not(.kumo-red):not(.kumo-green){background:#231D3D;color:var(--ink);box-shadow:0 4px 12px rgba(0,0,0,.35)}
html[data-kumo-theme=dark] .kumo-btn{border-color:#2D2650}
/* Sombre : la règle du fond sombre ci-dessus passait devant la sélection, le bouton choisi ne se distinguait plus */
html[data-kumo-theme=dark] .kumo-btn.gpfocus:not(.kumo-red):not(.kumo-green){background:var(--k-focus-bg);color:#fff;border-color:#fff;box-shadow:0 8px 18px rgba(108,76,241,.45)}
html[data-kumo-theme=dark] .kumo-count{background:rgba(238,234,251,.09);color:var(--muted)}
html[data-kumo-theme=dark] .kumo-count-on{background:rgba(63,208,122,.16);color:#5BD18B}
/* Sombre : le fond sombre des boutons (:not(.kumo-red):not(.kumo-green)) passait aussi devant l'option choisie (Clair / Sombre,
   boutons affichés) et les boutons foncés (« Reprendre », « Pause ») ; même poids ici, sauf sous la manette où le violet plein
   de la sélection doit gagner. */
html[data-kumo-theme=dark] .kumo-btn.kumo-dark:not(.kumo-red):not(.kumo-green):not(.gpfocus){background:#0E0B1E;color:#fff}
html[data-kumo-theme=dark] .kumo-btn.kumo-soft:not(.kumo-red):not(.kumo-green):not(.gpfocus){background:#33295F;color:#D9CCFF}
html[data-kumo-theme=dark] .kumo-btn.kumo-picked:not(.kumo-red):not(.kumo-green):not(.gpfocus){box-shadow:inset 0 0 0 3px #8E6BFF,0 4px 12px rgba(0,0,0,.35)}
/* Option choisie sous la manette : anneau blanc dans le violet, sinon on ne sait plus laquelle est choisie. */
.kumo-btn.kumo-picked.gpfocus{box-shadow:inset 0 0 0 3px #fff,0 8px 18px rgba(75,47,214,.35)}
html[data-kumo-theme=dark] .kumo-btn.kumo-picked.gpfocus:not(.kumo-red):not(.kumo-green){box-shadow:inset 0 0 0 3px #fff,0 8px 18px rgba(108,76,241,.45)}
html[data-kumo-theme=dark] .kumo-btn.kumo-red.gpfocus{background:#B8235E;color:#fff}
html[data-kumo-theme=dark] .kumo-btn.kumo-green.gpfocus{background:#1F9D55;color:#fff}
html[data-kumo-theme=dark] .kumo-sep{background:#3A3160}
html[data-kumo-theme=dark] .kumo-pill{border-color:#2D2650}
html[data-kumo-theme=dark] .kumo-tile{border-color:#2D2650;color:#2A1F3D}
html[data-kumo-theme=dark] .kumo-tile.kumo-light{color:#fff}
html[data-kumo-theme=dark] :is(.kumo-fill,.kumo-bar>div,.kumo-sw.kumo-on){background:#2A1F3D}
html[data-kumo-theme=dark] .kumo-knob{border-color:#2A1F3D}
html[data-kumo-theme=dark] .kumo-gl{background:#0E0B1E}
html[data-kumo-theme=dark] .kg{box-shadow:0 0 0 1.5px #3A3160}
html[data-kumo-theme=dark] .kumo-num[style*="rgb(75, 47, 214)"]{color:#B9A6FF!important}
/* Statuts des amis (couleurs en ligne pensées pour le Clair) : plus clairs sur la carte sombre. */
html[data-kumo-theme=dark] .kumo-t2[style*="rgb(31, 95, 191)"]{color:#8FB4FF!important}
html[data-kumo-theme=dark] .kumo-t2[style*="rgb(168, 32, 74)"]{color:#FF9DBA!important}
html[data-kumo-theme=dark] .kumo-t2[style*="rgb(138, 90, 0)"]{color:#FFD15A!important}
html[data-kumo-theme=dark] .kumo-t2[style*="rgb(30, 122, 69)"]{color:#5BD18B!important}
html[data-kumo-theme=dark] .kumo-num[style*="rgb(15, 111, 143)"]{color:#6FD3F2!important}
html[data-kumo-theme=dark] .kumo-num[style*="rgb(168, 74, 10)"]{color:#FFB37A!important}
${nightOn(".kumo-root")}
${GLYPH_CSS}
`;

// Feuille de style des pages (accueil, collections), injectée dans la fenêtre principale de Steam.
export const PAGE_CSS = `${FONT_CSS}
${FOCUS_VARS}
.kp-page{--ink:#2A1F3D;--muted:#625B78;--violet:#4B2FD6;--lav:#EFEAFF;
  position:absolute;inset:0;overflow-y:auto;box-sizing:border-box;padding:22px 32px 90px;display:flex;flex-direction:column;gap:18px;
  background:#F6F4FB;background-image:radial-gradient(rgba(124,92,255,.07) 2px,transparent 2.2px);background-size:22px 22px;
  color:var(--ink);font-family:"Kumo Nunito",sans-serif;font-weight:700;scrollbar-width:none}
.kp-page::-webkit-scrollbar{display:none}
/* Pages où Steam garde sa barre du haut : on laisse la place. */
.kp-under-header{padding-top:72px;scroll-padding:96px 0 250px}
.kp-page *{box-sizing:border-box}
.kp-f{font-family:"Kumo Fredoka",sans-serif}
.kp-top{min-height:52px;display:flex;align-items:center;gap:16px;flex-wrap:wrap}
/* Bibliothèque : 6 onglets, repères LT/RT, le nombre de jeux et 3 tris sur une seule ligne (sinon « Installés » passait à la ligne) */
/* Pastilles de gâchette LT / RT (L2 / R2, ZL / ZR) : navigation dans les sous-rubriques */
.kp-trig.kg.kg-bump{min-width:28px;height:22px;padding:0 6px;font-size:10.5px;border-radius:6px 6px 11px 11px!important;flex:none;cursor:pointer;
  background:#2A1F3D!important;color:#fff!important;box-shadow:0 3px 8px rgba(60,40,120,.18);transition:transform .12s,box-shadow .15s}
html[data-kumo-theme=dark] .kp-trig.kg.kg-bump{background:#2D2650!important;box-shadow:inset 0 0 0 1.5px rgba(185,166,255,.42),0 3px 8px rgba(0,0,0,.35)!important}
.kp-trig.kg.kg-bump:hover{transform:scale(1.08);box-shadow:0 0 0 2px var(--k-focus-ring)!important}
.kp-trig.kg.kg-bump:active{transform:scale(.94)}
.kp-dice-bar .kp-dice-trig.kg.kg-bump{box-sizing:border-box;min-width:32px;height:24px;padding:0 7px;font-size:12px}
.kp-tab{height:44px;padding:0 20px;border:4px solid #fff;border-radius:999px;background:#fff;color:var(--ink);font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:17px;
  box-shadow:0 4px 10px rgba(60,40,120,.12);display:inline-flex;align-items:center;gap:8px;white-space:nowrap;flex:none}
.kp-tab.kp-on{background:var(--ink);color:#fff}
.kp-tab.kp-green{background:#3FD07A}
.kp-tab.kp-big{height:48px;font-size:18px}
/* Un seul cadre de 4 px pour tous les blocs (cartes, boutons, tuiles, jaquettes) : leurs bords colorés tombent pile les uns sous les autres. */
.kp-card{background:#fff;border:4px solid #fff;border-radius:24px;box-shadow:0 6px 16px rgba(60,40,120,.10)}
.kp-hero-row{display:flex;gap:20px;min-height:236px}
/* Tuile « Reprendre » : image coupée en diagonale,
   pastille Vérifié Deck en haut à gauche, logo (ou nom) et boutons centrés dans la zone de droite. */
.kp-hero{flex:1 1 760px;min-width:0;position:relative;display:flex;overflow:hidden}
.kp-hero-pic{position:absolute;left:0;top:0;bottom:0;width:56%;clip-path:polygon(0 0,100% 0,70% 100%,0 100%)}
.kp-hero-img{display:block;width:100%;height:100%;object-fit:cover;background:linear-gradient(150deg,#3B2A7A,#E36C8E 65%,#FFB37A)}
.kp-hero-info{position:relative;z-index:1;margin-left:auto;width:48%;min-width:0;box-sizing:border-box;padding:18px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px}
.kp-hero-logo{display:block;flex:0 1 auto;min-height:0;max-width:100%;max-height:108px;width:auto;height:auto;object-fit:contain}
.kp-h1.kp-hero-title{text-align:center;font-size:34px;line-height:42px}
.kp-hero-act{display:flex;align-items:center;gap:10px;padding:6px;margin:2px -6px -6px}
.kp-hero-act .kp-tab{height:42px;box-sizing:border-box}
/* Jouer : discret au repos comme les boutons ronds voisins, vert une fois sélectionné ; la taille ne change pas (bord compris) */
.kp-hero-act .kp-tab.kp-green,html[data-kumo-theme=dark] .kp-hero-act .kp-tab.kp-green{padding:0 18px 0 6px;font-size:17px;background:transparent;color:var(--ink);border:2px solid color-mix(in srgb,var(--ink) 22%,transparent);box-shadow:none}
.kp-hero-act .kp-tab.kp-green.gpfocus,html[data-kumo-theme=dark] .kp-hero-act .kp-tab.kp-green.gpfocus{background:#3FD07A;color:#14301F;border-color:#128044;box-shadow:0 8px 18px rgba(23,163,82,.4)}
html[data-kumo-theme=dark] .kp-hero-act .kp-tab.kp-green.gpfocus{border-color:#fff;box-shadow:0 8px 18px rgba(63,208,122,.4)}
.kp-tab.kp-hero-round,html[data-kumo-theme=dark] .kp-tab.kp-hero-round{width:42px;padding:0;justify-content:center;background:transparent;border:2px solid color-mix(in srgb,var(--ink) 22%,transparent);box-shadow:none}
.kp-tab.kp-hero-round.gpfocus{border-color:var(--violet)}
/* Musique sur l'Accueil : bouton vert avec égaliseur quand elle joue, titre du morceau sous le logo */
.kp-tab.kp-hero-round.kp-on-music,html[data-kumo-theme=dark] .kp-tab.kp-hero-round.kp-on-music{background:#3FD07A;border-color:#fff}
html[data-kumo-theme=dark] .kp-tab.kp-hero-round.kp-on-music.gpfocus{background:#3FD07A;border-color:#fff;box-shadow:0 0 0 3px #6C4CF1}
.kp-tab.kp-hero-round.kp-on-music.gpfocus{box-shadow:0 0 0 3px #6C4CF1}
.kp-music-eq{display:flex;align-items:flex-end;gap:2.5px;height:16px}
.kp-music-eq i{width:3.5px;height:100%;border-radius:2px;background:#0F2E1C;transform-origin:bottom;animation:kp-launch-eq 1s ease-in-out infinite}
.kp-music-eq i:nth-child(2){animation-duration:1.17s;animation-delay:.13s}.kp-music-eq i:nth-child(3){animation-duration:1.34s;animation-delay:.26s}.kp-music-eq i:nth-child(4){animation-duration:1.51s;animation-delay:.39s}
.kp-hero-now{display:inline-flex;align-items:center;gap:7px;margin:-4px 0 -2px;font-size:12.5px;line-height:16px;color:color-mix(in srgb,var(--ink) 70%,transparent);max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-hero-now svg{color:#3FD07A;flex:none}
.kp-hero-now .kp-mq{flex:0 1 auto;min-width:0}
/* Titre trop long : il défile (Marquee) ; la marge garde la première lettre hors du fondu de gauche. Musique coupée : arrêté. */
.kp-hero-now .kp-mq.kp-mq-on{max-width:none;margin-left:-6px;padding-left:6px}
.kp-hero-now.kp-off .kp-mq-in{animation:none!important}
.kp-hero-now.kp-off{visibility:hidden} /* place gardée : les boutons ne bougent pas quand on coupe */
html[data-kumo-theme=dark] .kp-tab.kp-hero-round.gpfocus{background:var(--k-focus-bg);border-color:#fff;color:#fff}
html:not([data-kumo-theme=dark]) .kp-hero-logo.kp-logo-light{filter:drop-shadow(0 0 1px rgba(42,31,61,.95)) drop-shadow(0 0 1px rgba(42,31,61,.95)) drop-shadow(0 3px 8px rgba(42,31,61,.35))}
html[data-kumo-theme=dark] .kp-hero-logo.kp-logo-dark{filter:drop-shadow(0 0 1px rgba(238,234,251,.9)) drop-shadow(0 0 1px rgba(238,234,251,.9)) drop-shadow(0 3px 8px rgba(0,0,0,.4))}
.kp-h1{margin:0;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:28px;line-height:32px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.kp-muted{font-weight:700;font-size:14px;color:var(--muted)}
.kp-widgets{flex:0 1 436px;display:flex;flex-direction:column;gap:16px}
.kp-widget{flex:1;padding:14px 18px;display:flex;align-items:center;gap:14px}
.kp-widget-btn{cursor:pointer;transition:transform .22s cubic-bezier(.2,.8,.2,1),box-shadow .22s cubic-bezier(.2,.8,.2,1),border-color .18s}
.kp-widget-btn.gpfocus,html[data-kumo-theme=dark] .kp-widget-btn.gpfocus{transform:scale(1.02);transform-origin:50% 100%;border-color:#fff;box-shadow:0 0 0 4px var(--k-focus-ring),0 12px 24px rgba(123,92,255,.38)}
.kp-widget-go{margin-left:auto;flex:none;color:var(--muted);opacity:.65;display:flex;transition:transform .18s,color .18s,opacity .18s}
.kp-widget-btn.gpfocus .kp-widget-go{color:var(--violet);opacity:1;transform:translateX(2px)}
.kp-sec{margin:0;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:20px;line-height:24px;color:var(--muted)}
.kp-row{display:flex;gap:16px;overflow-x:auto;padding:6px;margin:-6px;scrollbar-width:none}
.kp-row::-webkit-scrollbar{display:none}
.kp-game{width:176px;flex:none;display:flex;flex-direction:column;gap:6px;border-radius:22px}
.kp-cover{position:relative;width:100%;aspect-ratio:2/3;border:2px solid #fff;border-radius:16px;overflow:hidden;box-shadow:0 8px 18px rgba(60,40,120,.16);
  background:linear-gradient(160deg,#3B2A7A,#E36C8E);display:flex;align-items:flex-end;padding:10px;color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px}
.kp-cover img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.kp-game.gpfocus .kp-cover{transform:translateY(-3px)}
.kp-cap{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* Boutique d'origine : logo blanc à droite du filet du bas de la jaquette. */
.kp-strip .kp-store{margin-left:auto;flex:none;width:16px;height:16px;display:inline-flex;align-items:center;justify-content:center;color:#fff}
.kp-strip .kp-store svg{width:15px;height:15px;fill:currentColor}
.kp-strip .kp-store-linux svg{flex:none;width:18px;height:18px} /* étroit : un peu plus grand que les logos ronds */
.kp-strip .kp-store-cons{width:20px;height:20px;background:#fff;border-radius:50%}
.kp-strip .kp-store-cons svg{width:13px;height:13px}
/* Filet du bas de la jaquette : compatibilité Deck et note ProtonDB, sur fond sombre translucide. */
.kp-strip{position:absolute;left:0;right:0;bottom:0;z-index:1;height:28px;display:flex;align-items:center;gap:7px;padding:0 9px;box-sizing:border-box;
  background:linear-gradient(to top,rgba(14,10,32,.9),rgba(14,10,32,.72));color:#fff}
.kp-strip:not(:has(.kp-deck,.kp-store,.kp-pdbtag:not(.kp-pdb-none))){display:none}
/* Grande tuile du dernier jeu joué (TV et Portable) : les mêmes badges, à la même taille, en pastille. */
.kp-strip.kp-strip-top{left:14px;right:auto;top:14px;bottom:auto;z-index:2;padding:0 8px;border-radius:14px;background:rgba(14,10,32,.8)}
.kp-strip-top .kp-store{margin-left:0}
.kp-strip-top .kp-pdb-none{position:absolute}
.kp-deck{flex:none;width:16px;height:16px;border-radius:50%;display:flex;align-items:center;justify-content:center}
.kp-deck svg{width:10px;height:10px}
/* Jeu non installé : jaquette grisée. */
.kp-uninst{display:none}
.kp-cover:has(.kp-uninst) img{filter:saturate(.35) brightness(.72)}
.kp-legend{position:absolute!important;left:0;right:0;top:0;bottom:0;margin:auto!important;width:max-content;z-index:1;height:25px;padding:0 13px;border-radius:999px;background:rgba(20,14,45,.28);display:flex;align-items:center;gap:17px;
  font-family:"Kumo Nunito",sans-serif;font-weight:800;font-size:11.5px;color:rgba(255,255,255,.78);white-space:nowrap;pointer-events:none}
/* Panneau Kumo ouvert : la légende de la barre du bas est masquée (elle passait sous le panneau) */
html[data-kumo-panel] .kp-legend{visibility:hidden!important}
.kp-legend span{display:flex;align-items:center;gap:6px}
/* Légende des icônes : un trait fin entre deux, à 11 px du texte et de l'icône. Pas pour les touches du jukebox. */
.kp-legend:not(.kp-legend-juke){gap:11px}
.kp-legend:not(.kp-legend-juke)>span+span::before{content:"";flex:none;width:1.5px;height:13px;margin-right:5px;border-radius:1px;background:rgba(255,255,255,.34)}
.kp-legend i{display:flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;flex:none;font-style:normal}
.kp-legend svg{width:10px;height:10px;fill:none;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
.kp-lg-deck{background:#3FD07A;box-shadow:0 0 0 1.5px #fff}
.kp-legend .kp-lg-pdb{width:auto;height:17px;padding:0 6px 0 4px;gap:4px;border-radius:9px;background:rgba(20,14,40,.75);color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:9.5px;letter-spacing:.3px;text-transform:uppercase}
.kp-lg-pdb b{width:8px;height:8px;border-radius:50%;background:linear-gradient(135deg,var(--c1),var(--c2))}
.kp-deck-ok{background:#3FD07A;color:#fff}.kp-deck-play{background:#FFC531;color:#3A2600}.kp-deck-no{background:#8A8499;color:#fff}
.kp-deck-no svg{stroke-width:3}
/* Icônes « Arcade néon » (classe ki) : épaisseur du jeu, jamais celle des anciennes règles ci-dessus. */
svg.ki{stroke-width:2.5px!important}
.kp-coll{width:230px;height:140px;flex:none;border:4px solid #fff;border-radius:24px;box-shadow:0 8px 18px rgba(60,40,120,.16);padding:14px 16px;
  display:flex;flex-direction:column;justify-content:space-between;background-image:radial-gradient(rgba(255,255,255,.28) 1.5px,transparent 1.7px);background-size:14px 14px;color:var(--ink)}
.kp-coll.kp-light{color:#fff}
.kp-coll svg{flex:none;width:30px;height:30px}
.kp-coll-name{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:19px;line-height:23px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.kp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px}
.kp-grid .kp-game{width:auto}
.kp-collgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px}
.kp-coll-count{display:flex;align-items:center;gap:8px;font-weight:800;font-size:13px;min-width:0}
/* Vignette d'un jeu de la collection (écrin givré, coin haut droit). */
.kp-coll{position:relative}
.kp-coll-art{position:absolute;top:12px;right:12px;width:54px;height:54px;padding:5px;border-radius:16px;background:rgba(255,255,255,.46);
  box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.65),0 6px 14px rgba(20,10,60,.25);pointer-events:none}
.kp-coll-art img{width:100%;height:100%;object-fit:cover;border-radius:11px;display:block}
.kp-colls-fit [data-rows="4"] .kp-coll-art{width:46px;height:46px;top:10px;right:10px;padding:4px;border-radius:14px}
.kp-colls-fit [data-rows="5"] .kp-coll-art{width:38px;height:38px;top:8px;right:8px;padding:3px;border-radius:12px}
.kp-colls-fit [data-rows="5"] .kp-coll-art img{border-radius:9px}
.kp-colls-title{margin-bottom:10px!important}
.kp-collgrid .kp-coll{width:auto}
.kp-colls-fit{gap:14px}
.kp-colls-fit .kp-pill{font-size:20px;line-height:26px;padding:4px 20px}
.kp-pill-count{font-size:14px;font-weight:600;background:rgba(255,255,255,.25);border-radius:999px;padding:0 10px;line-height:22px}
.kp-colls-fit>.kp-collgrid{flex:1 1 0;min-height:0;gap:14px;padding:10px;margin:-10px;container-type:size}
.kp-colls-fit .kp-coll{width:auto;height:auto;min-height:0;padding:12px 16px;border-width:4px;border-radius:22px;position:relative}
.kp-colls-fit .kp-coll svg{width:26px;height:26px}
.kp-colls-fit .kp-coll-name{font-size:18px;line-height:22px}
.kp-colls-fit [data-rows="4"] .kp-coll,.kp-colls-fit [data-rows="5"] .kp-coll{padding:8px 14px}
.kp-colls-fit [data-rows="4"] .kp-coll-name,.kp-colls-fit [data-rows="5"] .kp-coll-name{font-size:16px;line-height:19px;-webkit-line-clamp:1}
.kp-colls-fit [data-rows="5"] .kp-coll svg{width:20px;height:20px}
.kp-pill{margin:0;padding:6px 24px;border:4px solid #fff;border-radius:999px;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:24px;line-height:30px;display:flex;align-items:center;gap:10px}
.kp-sel{min-height:40px;display:flex;align-items:center;gap:12px;padding:4px 16px;border:2px solid #fff;border-radius:999px;background:#fff;box-shadow:0 4px 12px rgba(60,40,120,.09);position:sticky;bottom:0}
.kp-cchips{display:flex;align-items:center;gap:8px;overflow-x:auto;scrollbar-width:none;padding:6px 4px;margin:-6px -4px;flex:none}
.kp-cchips::-webkit-scrollbar{display:none}
.kp-cchip{height:36px;flex:none;padding:0 12px 0 8px;border-radius:999px;background:#fff;border:2px solid #fff;box-shadow:0 4px 10px rgba(60,40,120,.10);box-sizing:border-box;
  display:inline-flex;align-items:center;gap:7px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;color:var(--ink);white-space:nowrap;transition:transform .15s,box-shadow .15s,background .15s,color .15s}
.kp-cchip:has(.kp-pcmark){padding-left:5px}
.kp-cchip i{font-style:normal;font-size:12px;opacity:.65}
.kp-cchip .kp-pcmark{box-shadow:0 0 0 1.5px rgba(42,31,61,.15)}
.kp-cchip.kp-on{background:var(--ink);border-color:var(--ink);color:#fff}
.kp-cchip.gpfocus,html[data-kumo-theme=dark] .kp-cchip.gpfocus{background:var(--k-focus-bg);border-color:#fff;color:#fff;box-shadow:0 0 0 3px var(--k-focus-ring),0 8px 16px rgba(123,92,255,.38);transform:scale(1.05)}
html[data-kumo-theme=dark] .kp-cchip{background:#231D3D;border-color:#2D2650;color:#EEEAFB;box-shadow:0 4px 10px rgba(0,0,0,.35)}
html[data-kumo-theme=dark] .kp-cchip.kp-on:not(.gpfocus){background:#EEEAFB;border-color:#EEEAFB;color:#15112A}
.kp-gl{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;padding:0 7px;border-radius:999px;background:var(--ink);color:#fff;font-size:13px}
/* Défilement : rien ne se tasse, et le cadre de sélection a la place de s'afficher. */
.kp-page>*{flex-shrink:0}
/* Le défilement laisse la place à la barre du bas de Steam. */
.kp-page{scroll-padding:24px 0 96px}
.kp-page [class*=gpfocus],.kp-page .Focusable{scroll-margin:28px}
.kp-row{padding:14px 32px!important;margin:-14px -32px!important;scroll-behavior:auto}
.kp-grid,.kp-collgrid{padding:8px;margin:-8px}
.kp-tab.kp-soft{background:var(--lav,#EFEAFF);color:var(--violet,#4B2FD6)}
/* En haut à gauche : en bas, elle couvrait le bouton « Jouer » de la page Steam en portable (retour Reddit). */
.kp-back-kumo{position:fixed;left:24px;top:16px;z-index:50;display:flex;align-items:center;gap:8px;height:46px;padding:0 18px 0 12px;border:3px solid #fff;border-radius:999px;
  background:#F6F4FB;color:#4B2FD6;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:17px;box-shadow:0 6px 18px rgba(20,10,50,.4)}
.kp-back-kumo.gpfocus{background:var(--k-focus-bg);color:#fff}
.kp-cyan{background-color:#34C3EE}.kp-green{background-color:#3FD07A}
.kp-fixed{overflow:hidden;padding-bottom:58px;gap:12px}
.kp-page.kp-fixed>.kp-grid-scroll{flex:1 1 0;min-height:0;overflow-y:auto;padding:18px 12px 24px;margin:0 -12px -12px;scrollbar-width:none}
.kp-grid-scroll::-webkit-scrollbar{display:none}
/* Les jaquettes s'effacent en douceur aux bords de la zone qui défile. */
.kp-grid-scroll{-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 8px,#000 calc(100% - 16px),transparent 100%);mask-image:linear-gradient(to bottom,transparent 0,#000 8px,#000 calc(100% - 16px),transparent 100%)}
.kp-fixed .kp-sel{position:static}
/* ---------- Accueil sur un seul écran (pas de défilement vertical) ---------- */
.kp-page.kp-home{gap:10px;padding-top:16px}
.kp-home .kp-top{min-height:48px}
[data-kumo-hdr=search]{background-color:transparent!important}
[data-kumo-hdr=time]{visibility:hidden!important}
[data-kumo-hdr=bar]::before{opacity:0!important}
/* Steam rend parfois sa barre invisible (après une recherche) : sur Kumo, elle reste affichée. */
html[data-kumo-onpage] [data-kumo-hdr=bar],html[data-kumo-search] [data-kumo-hdr=bar]{opacity:1!important}
/* Icônes de Steam (loupe, réseau, batterie, profil) centrées dans le bandeau Kumo, plus haut qu'elles. */
html[data-kumo-onpage] [data-kumo-hdr=bar],html[data-kumo-search] [data-kumo-hdr=bar]{transform:translateY(7px)}
/* Recherche : ouverte dès que le champ a la main (sans attendre Kumo), en pastille à droite entre
   l'horloge et la loupe (qui ne bouge pas), sans les animations de Steam (le fond blanc qui s'étire depuis la droite). */
[data-kumo-hdr=search]>*{transition:none!important}
[data-kumo-hdr=search]:not([data-kumo-open]):not(:focus-within)>:is(div,svg:first-of-type){opacity:0!important}
[data-kumo-hdr=search]:not([data-kumo-open]):not(:focus-within)>svg:last-of-type:not(:first-of-type){opacity:1!important}
/* Fermée, la recherche de Steam reste un champ invisible étalé sur toute la gauche de l'en-tête : il prenait
   le clic des onglets Kumo (Accueil, Bibliothèque…). Seul le bout du champ, sous la loupe, reste cliquable
   (c'est le champ qui ouvre la recherche au clic, pas l'icône). */
[data-kumo-hdr=search]:not([data-kumo-open]):not(:focus-within){pointer-events:none!important}
[data-kumo-hdr=search]:not([data-kumo-open]):not(:focus-within)>svg{pointer-events:none!important}
[data-kumo-hdr=search]:not([data-kumo-open]):not(:focus-within) input{pointer-events:auto!important;clip-path:inset(0 0 0 calc(100% - 52px))}
[data-kumo-hdr=search]:is([data-kumo-open],:focus-within){padding-left:calc(50vw + 122px)!important;padding-right:40px!important}
[data-kumo-hdr=search]:is([data-kumo-open],:focus-within)>div{left:calc(50vw + 100px)!important;right:0!important;width:auto!important;top:3px!important;bottom:auto!important;height:34px!important;border-radius:999px!important;transform:none!important;opacity:1!important;
  background:rgba(255,255,255,.96)!important;box-shadow:0 6px 16px rgba(40,20,120,.28),inset 0 0 0 2px #C9B8FF!important;animation:kp-search-in .18s ease-out both}
[data-kumo-hdr=search]:is([data-kumo-open],:focus-within) input{flex:1 1 auto!important;opacity:1!important;width:auto!important;min-width:0;font-family:"Kumo Fredoka",sans-serif!important;font-weight:500;font-size:15px!important;color:#2A1F5C!important;position:relative;z-index:1;animation:kp-search-fade .18s ease-out both}
[data-kumo-hdr=search]:is([data-kumo-open],:focus-within) input::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none;width:20px;height:20px;margin:0 4px 0 8px;cursor:pointer;background:#6C4CF1;-webkit-mask:${iconUri("effacer")} center/20px no-repeat;mask:${iconUri("effacer")} center/20px no-repeat}
[data-kumo-hdr=search]:is([data-kumo-open],:focus-within) input::placeholder{color:#8F84BC!important;font-style:normal!important}
[data-kumo-hdr=search]:is([data-kumo-open],:focus-within)>svg{z-index:1;color:#6C4CF1!important;fill:#6C4CF1!important;animation:kp-search-fade .18s ease-out both}
[data-kumo-hdr=search]:is([data-kumo-open],:focus-within)>svg :is(path,circle,line){fill:#6C4CF1!important}
[data-kumo-hdr=search]:is([data-kumo-open],:focus-within)>svg:first-of-type{left:auto!important;right:12px!important;opacity:1!important;transform:none!important}
[data-kumo-hdr=search]:is([data-kumo-open],:focus-within)>svg:last-of-type:not(:first-of-type){left:auto!important;right:12px!important}
/* Résultats de recherche Steam aux couleurs de Kumo (le bandeau Kumo reste visible au-dessus) */
[data-kumo-sr=root]{background:none!important;isolation:isolate;color:#2A1F3D!important}
.kp-band.kp-sr-band{position:absolute;top:0;left:0;right:0;height:54px;z-index:3;display:flex;align-items:center;padding:0 32px;
  background:linear-gradient(90deg,#4F7BFF,#8A5CFF);border-radius:0 0 26px 26px;box-shadow:0 8px 22px rgba(90,80,255,.28)}
[data-kumo-sr=root]::before{content:"";position:absolute;inset:0;z-index:-1;background:#F6F4FB;background-image:radial-gradient(rgba(124,92,255,.07) 2px,transparent 2.2px);background-size:22px 22px;animation:kp-sr-in .25s ease-out both}
[data-kumo-sr=body]{margin-top:30px!important}
[data-kumo-sr=tabs]{gap:10px}
[data-kumo-sr=tab],[data-kumo-sr=tab-on]{background:#fff!important;color:#2A1F3D!important;border-radius:999px!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;text-transform:none!important;letter-spacing:0!important;
  box-shadow:0 4px 12px rgba(60,40,120,.12)!important;padding-left:18px!important;padding-right:18px!important;transition:transform .2s cubic-bezier(.2,.8,.2,1),background-color .2s,color .2s}
[data-kumo-sr=tab] *,[data-kumo-sr=tab-on] *{color:inherit!important;font-family:inherit!important;text-transform:none!important;letter-spacing:0!important}
[data-kumo-sr=tab] span+span,[data-kumo-sr=tab-on] span+span,[data-kumo-sr=tab]>*:last-child:not(:first-child){opacity:.6}
[data-kumo-sr=tab-on]{background:#2A1F3D!important;color:#fff!important}
[data-kumo-sr=tab].gpfocus,[data-kumo-sr=tab-on].gpfocus{background:var(--k-focus-bg)!important;color:#fff!important;transform:scale(1.06);box-shadow:0 8px 18px rgba(75,47,214,.35)!important}
[data-kumo-sr=card]{color:#625B78!important;border-radius:18px;transition:transform .24s cubic-bezier(.2,.8,.2,1)}
[data-kumo-cardbox] *,[data-kumo-sr=card] *{color:#625B78!important;font-family:"Kumo Fredoka",sans-serif!important;letter-spacing:.02em!important}
[data-kumo-cardbox] svg,[data-kumo-sr=card] svg{fill:#8E6BFF!important}
[data-kumo-sr=card].gpfocus{transform:scale(1.03);transform-origin:50% 100%}
/* Sélection : léger grossissement et ombre plus marquée, sans cadre. */
[data-kumo-sr=card].gpfocus{outline:none!important}
/* Ombre et contour de Steam retirés de la carte : seul son visuel (arrondi 16 px) porte liseré et ombre. */
[data-kumo-sr=card]{box-shadow:none!important;background:transparent!important;animation:none!important;overflow:visible!important}
[data-kumo-media]{border-radius:16px!important;overflow:hidden!important;box-shadow:0 0 0 3px #fff,0 8px 18px rgba(60,40,120,.18)!important;transition:box-shadow .24s}
[data-kumo-sr=card].gpfocus[data-kumo-media],[data-kumo-sr=card].gpfocus [data-kumo-media]{box-shadow:0 0 0 3px #fff,0 16px 30px rgba(60,40,120,.32)!important}
[data-kumo-sr=card].gpfocus *,[data-kumo-cardbox]:has(.gpfocus) *{color:#2A1F3D!important}
/* Jeu sans visuel (nom sur fond bleu nuit) et carte « En voir + » (fond gris) : texte blanc (thème clair comme sombre). */
:is([data-kumo-sr=card] [data-kumo-media],[data-kumo-sr=card][data-kumo-media])[data-kumo-media][data-kumo-media] *{color:#fff!important;text-shadow:0 1px 3px rgba(0,0,0,.55)}
/* Touches pour changer d'onglet : à la manette, Steam dessine un bumper blanc illisible sur fond clair ;
   on le remplace par celui de la manette choisie dans Kumo (au clavier, F6/F7 restent ceux de Steam). */
:is([data-kumo-sr=lb],[data-kumo-sr=rb]){position:relative}
:is([data-kumo-sr=lb],[data-kumo-sr=rb]):is(:has(svg,img),[data-kumo-pad])>*{visibility:hidden}
:is([data-kumo-sr=lb],[data-kumo-sr=rb]):is(:has(svg,img),[data-kumo-pad])::after{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;
  min-width:38px;height:26px;padding:0 8px;box-sizing:border-box;border-radius:15px 15px 5px 5px / 12px 12px 5px 5px;background:#14101F;color:#fff;
  font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:13px;letter-spacing:.02em;box-shadow:0 4px 10px rgba(40,20,90,.25);content:"LB"}
[data-kumo-sr=rb]:is(:has(svg,img),[data-kumo-pad])::after{content:"RB"}
html:is([data-kumo-glyph=steam],[data-kumo-glyph=playstation]) [data-kumo-sr=lb]:is(:has(svg,img),[data-kumo-pad])::after{content:"L1"}
html:is([data-kumo-glyph=steam],[data-kumo-glyph=playstation]) [data-kumo-sr=rb]:is(:has(svg,img),[data-kumo-pad])::after{content:"R1"}
html[data-kumo-glyph=nintendo] [data-kumo-sr=lb]:is(:has(svg,img),[data-kumo-pad])::after{content:"L"}
html[data-kumo-glyph=nintendo] [data-kumo-sr=rb]:is(:has(svg,img),[data-kumo-pad])::after{content:"R"}
@keyframes kp-sr-in{from{opacity:0}}
@keyframes kp-search-in{from{opacity:0;transform:scale(.96)}}
@keyframes kp-search-fade{from{opacity:0}}
.kp-home .kp-sec{font-size:18px;line-height:22px;margin-top:2px}
.kp-home .kp-hero-row{flex:1.05 1 0;min-height:176px;max-height:300px}
.kp-home .kp-hero-info{padding:14px 18px;gap:8px}
/* Alignée sur les jaquettes : 4 pour le dernier jeu joué, 1 pour la case libre, le reste pour Amis et Batterie. */
.kp-home .kp-hero-row{--t:var(--kp-tile,12.05vw);gap:16px}
.kp-home .kp-hero{flex:0 1 calc(4 * var(--t) + 48px);min-width:560px;box-sizing:border-box}
.kp-home .kp-home-slot{flex:0 0 var(--t);box-sizing:border-box;min-width:0}
.kp-home .kp-widgets{flex:1 1 0;min-width:300px}
/* Tuile à deux infos (maquette AO2). Tout se mesure en --u, un pixel de la maquette (tuile de 173 × 215 px à l'intérieur) :
   la tuile garde ses proportions quelle que soit la télé. */
.kp-ht{position:relative;display:flex;flex-direction:column;overflow:hidden;container-type:size;padding:0;--rail:#E7E0F7;--pill:#fff}
html[data-kumo-theme=dark] .kp-ht{--rail:#362D5C;--pill:#201A3A}
.kp-ht>*{--u:min(100cqw / 173,100cqh / 215)}
.kp-ht-half{position:relative;flex:1 1 0;min-height:0;box-sizing:border-box;border-radius:20px 20px 8px 8px;transition:background-color .18s;cursor:pointer}
.kp-ht-half+.kp-ht-half{border-radius:8px 8px 20px 20px}
.kp-ht-half.gpfocus{background:rgba(124,92,255,.16);box-shadow:none}
.kp-ht-half.gpfocus::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 3px var(--k-focus-ring);pointer-events:none}
html[data-kumo-theme=dark] .kp-ht-half.gpfocus{background:rgba(142,107,255,.24)}
.kp-ht-in{box-sizing:border-box;height:100%;display:flex;flex-direction:column;animation:kp-ht-in .28s ease-out}
/* Titres en bande de couleur (maquette AU2) : en haut pour la première info, tout en bas pour la seconde, loin de LT / RT */
.kp-ht-half+.kp-ht-half .kp-ht-in{flex-direction:column-reverse}
@keyframes kp-ht-in{from{opacity:0;transform:translateX(8px)}to{opacity:1;transform:none}}
.kp-ht-t{flex:none;box-sizing:border-box;height:calc(21 * var(--u));margin:calc(7 * var(--u)) calc(8 * var(--u)) 0;border-radius:calc(10 * var(--u));background:color-mix(in srgb,var(--ring) 20%,transparent);display:flex;align-items:center;justify-content:center;gap:calc(5 * var(--u));font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:calc(12.5 * var(--u));line-height:calc(16 * var(--u));color:var(--c);white-space:nowrap}
.kp-ht-half+.kp-ht-half .kp-ht-t{margin:0 calc(8 * var(--u)) calc(7 * var(--u))}
.kp-ht-t svg{flex:none;width:calc(14 * var(--u));height:calc(14 * var(--u))}
.kp-ht-b{flex:1;min-height:0;display:flex;align-items:center;gap:calc(9 * var(--u))}
:is(.kp-ht-b,.kp-ht-none){padding:0 calc(10 * var(--u)) calc(7 * var(--u))}
.kp-ht-half+.kp-ht-half :is(.kp-ht-b,.kp-ht-none){padding:calc(7 * var(--u)) calc(10 * var(--u)) 0}
.kp-ht-vis{flex:none;width:calc(52 * var(--u));height:calc(60 * var(--u));display:flex;align-items:center;justify-content:center}
.kp-ht-txt{flex:1;min-width:0;display:block;font-size:calc(11.5 * var(--u));line-height:calc(14 * var(--u));color:var(--muted)}
.kp-ht-txt>b{display:block;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:calc(var(--s) * var(--u));line-height:calc((var(--s) + 2) * var(--u));color:var(--ink);margin-bottom:calc(2 * var(--u))}
.kp-ht-2l{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word;hyphens:auto}
.kp-ht-mq.kp-mq-on{margin-left:-6px;padding-left:6px}
.kp-ht-none{flex:1;display:flex;align-items:center;justify-content:center;font-size:calc(12 * var(--u));color:var(--muted)}
.kp-ht-art{width:calc(42 * var(--u));height:calc(60 * var(--u));object-fit:cover;border-radius:calc(7 * var(--u));box-shadow:0 0 0 1.5px rgba(255,255,255,.55),0 2px 6px rgba(20,12,50,.25)}
.kp-ht-ach{width:calc(50 * var(--u));height:calc(50 * var(--u));object-fit:cover;border-radius:calc(12 * var(--u));box-shadow:0 0 0 2px #FF8FC0}
.kp-ht-epic{width:calc(50 * var(--u));height:calc(56 * var(--u));fill:var(--ink)}
.kp-ht-ring{position:relative;width:calc(52 * var(--u));height:calc(52 * var(--u))}
.kp-ht-ring svg{display:block;width:100%;height:100%;transform:rotate(-90deg);fill:none;stroke-width:6;stroke-linecap:round;stroke:var(--rail)}
.kp-ht-ring circle+circle{stroke:var(--ring)}
.kp-ht-ring>i{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-style:normal;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:calc(14 * var(--u));color:var(--ink);white-space:nowrap}
/* Séparation : un trait et les points des paires ; quand la tuile est choisie, LT et RT encadrent les points dans une pastille. */
.kp-ht-sep{position:absolute;left:calc(12 * var(--u));right:calc(12 * var(--u));top:50%;height:0;display:flex;align-items:center;justify-content:center;gap:calc(6 * var(--u));pointer-events:none}
.kp-ht-sep::before,.kp-ht-sep::after{content:"";flex:1;height:2px;border-radius:1px;background:var(--rail)}
.kp-ht-pager{display:flex;align-items:center;gap:calc(6 * var(--u));pointer-events:auto}
.kp-ht-dots{display:flex;gap:calc(4 * var(--u));cursor:pointer}
.kp-ht-dots i{width:calc(5 * var(--u));height:calc(5 * var(--u));border-radius:99px;background:color-mix(in srgb,var(--ink) 28%,transparent);transition:width .2s,background-color .2s}
.kp-ht-dots i.on{width:calc(13 * var(--u));background:var(--violet)}
html[data-kumo-theme=dark] .kp-ht-dots i.on{background:#A98BFF}
.kp-ht-pager .kg.kg-bump{display:none;min-width:0;width:calc(22 * var(--u));height:calc(10.5 * var(--u));padding:0;font-size:calc(7.5 * var(--u));line-height:1;align-items:center;justify-content:center;cursor:pointer}
/* La souris sur la pastille la garde ouverte : sinon elle se referme sous le curseur, la case reprend le survol, et tout clignote. */
.kp-ht:has(:is(.gpfocus,.kp-ht-pager:hover)) .kp-ht-pager .kg.kg-bump{display:inline-flex}
.kp-ht:has(:is(.gpfocus,.kp-ht-pager:hover)) .kp-ht-sep::before,.kp-ht:has(:is(.gpfocus,.kp-ht-pager:hover)) .kp-ht-sep::after{display:none}
.kp-ht:has(:is(.gpfocus,.kp-ht-pager:hover)) .kp-ht-pager{height:calc(14 * var(--u));box-sizing:border-box;padding:0 calc(4 * var(--u));border-radius:99px;background:var(--pill);box-shadow:0 0 0 2px var(--k-focus-ring)}
.kp-ht-mint{--c:#1E7A45;--ring:#3FD07A}.kp-ht-pink{--c:#C0185A;--ring:#FF8FC0}.kp-ht-sun{--c:#8F6200;--ring:#FFC531}
.kp-ht-orange{--c:#B4560F;--ring:#FFA95E}.kp-ht-sky{--c:#12759A;--ring:#5CD0F5}.kp-ht-lav{--c:#6C4CF1;--ring:#B79BFF}.kp-ht-red{--c:#C4203B;--ring:#FF5C72}
html[data-kumo-theme=dark] .kp-ht-mint{--c:#7BE3A6}html[data-kumo-theme=dark] .kp-ht-pink{--c:#FF9FC9}html[data-kumo-theme=dark] .kp-ht-sun{--c:#FFC531}
html[data-kumo-theme=dark] .kp-ht-orange{--c:#FFA95E}html[data-kumo-theme=dark] .kp-ht-sky{--c:#5CD0F5}html[data-kumo-theme=dark] .kp-ht-lav{--c:#C9A6FF}html[data-kumo-theme=dark] .kp-ht-red{--c:#FF8A9A}
/* Jamais deux fois la même couleur dans une page, même quand une info absente décale les paires */
.kp-ht-half:has(.kp-ht-lav)+.kp-ht-half .kp-ht-lav{--c:#1E7A45;--ring:#3FD07A}html[data-kumo-theme=dark] .kp-ht-half:has(.kp-ht-lav)+.kp-ht-half .kp-ht-lav{--c:#7BE3A6}
.kp-ht-half:has(.kp-ht-orange)+.kp-ht-half .kp-ht-orange{--c:#8F6200;--ring:#FFC531}html[data-kumo-theme=dark] .kp-ht-half:has(.kp-ht-orange)+.kp-ht-half .kp-ht-orange{--c:#FFC531}
.kp-home .kp-hero-info{min-width:312px} /* les quatre boutons tiennent, même en 1280 × 720 */
.kp-home .kp-hero-info .kp-h1{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kp-home .kp-widgets{gap:12px}
.kp-home .kp-widget{min-height:0;padding:10px 16px}
.kp-home .kp-home-covers{padding-top:18px!important;margin-top:-10px!important;flex:1.5 1 0;min-height:150px;container-type:size;align-items:flex-start}
.kp-home-covers .kp-game{gap:12px!important;width:calc((100cqh - 48px) * 2 / 3);height:100%}
.kp-home-covers .kp-cover{height:calc(100cqh - 48px);width:100%;aspect-ratio:auto}
.kp-home-covers .kp-cap{font-size:13px!important;line-height:17px!important;padding:4px 10px}
.kp-home .kp-home-colls{flex:0 0 auto;padding-top:20px!important;margin-top:-12px!important}
.kp-home-colls .kp-coll{width:220px;height:auto;min-height:0;padding:10px 14px;flex-direction:row;align-items:center;justify-content:flex-start;gap:12px}
.kp-home-colls .kp-coll>span:first-child{flex:none;position:static}
.kp-home-colls .kp-coll-tag{position:absolute;top:-10px;right:12px;font-size:11px;padding:1px 8px;background:#fff}
.kp-home-colls .kp-coll{position:relative}
.kp-coll.kp-dice-tile{background:linear-gradient(135deg,#4F7BFF,#8A5CFF)!important;color:#fff}
.kp-dice-tile .kp-coll-name,.kp-dice-tile .kp-coll-count{color:#fff}
.kp-coll-pic.kp-dice-pic{background:linear-gradient(140deg,#DCE7FF,#7FA0FF)}
.kp-coll.kp-stats-tile{background:linear-gradient(135deg,#1FA85A,#0EA5C6)!important;color:#fff}
.kp-stats-tile .kp-coll-name,.kp-stats-tile .kp-coll-count{color:#fff}
.kp-coll-pic.kp-stats-pic{background:linear-gradient(140deg,#C4F6E0,#2FBF95)}
/* Dé, barres et chat (TileArt.tsx) : immobiles au repos, animés sur la tuile sélectionnée */
.kp-home-colls :is(.kp-dice-tile,.kp-stats-tile,.kp-juke-tile)>span:first-child{position:relative!important;margin:-3px 0 -3px -3px}
.kp-home-colls .kp-coll-pic:is(.kp-dice-pic,.kp-stats-pic,.kp-juke-pic){box-sizing:border-box;width:46px;height:46px}
.kp-art-die,.kp-art-bars{position:absolute;display:block;left:7px;top:7px;transform:rotate(-10deg);transform-origin:50% 50%;overflow:visible}
.kp-art-bars{left:6px;top:5px}
.kp-art-cat{position:absolute;display:block;left:1px;top:3px;overflow:visible}
.kp-coll svg.kp-art-die{width:32px;height:32px}.kp-coll svg.kp-art-bars{width:34px;height:34px}.kp-coll svg.kp-art-cat{width:40px;height:40px} /* sinon 30 px par « .kp-coll svg » */
.kp-coll .kp-art-bars svg{width:100px;height:86px}.kp-coll .kp-art-note svg{display:block;width:100%;height:100%}
.kp-art-head{transform-origin:50px 84px}
.kp-art-note{position:absolute!important;display:none;color:#fff;opacity:0}
.kp-juke-tile.gpfocus .kp-art-note{display:block;animation:kp-art-note 3.6s ease-in-out infinite}
.gpfocus .kp-art-die{animation:kp-art-roll 9s cubic-bezier(.37,0,.63,1) infinite,kp-art-hop 9s cubic-bezier(.37,0,.63,1) infinite}
.gpfocus .kp-art-bars rect{animation:kp-art-b1 7s cubic-bezier(.37,0,.63,1) infinite}
.gpfocus .kp-art-bars rect:nth-child(2){animation-name:kp-art-b2}
.gpfocus .kp-art-bars rect:nth-child(3){animation-name:kp-art-b3}
.gpfocus .kp-art-head{animation:kp-art-nod 1.1s cubic-bezier(.37,0,.63,1) infinite alternate}
.gpfocus .kp-art-face{animation:kp-art-look 1.1s cubic-bezier(.37,0,.63,1) infinite alternate}
@keyframes kp-art-roll{0%{rotate:0deg}14%{rotate:-6deg}30%{rotate:5deg}46%{rotate:-3deg}56%{rotate:0deg}80%,100%{rotate:90deg}}
@keyframes kp-art-hop{0%,56%{translate:0 0}68%{translate:0 -5px}80%,100%{translate:0 0}}
@keyframes kp-art-b1{0%,100%{transform:none}30%{transform:translateY(-20px)}65%{transform:translateY(8px)}}
@keyframes kp-art-b2{0%,100%{transform:none}35%{transform:translateY(16px)}70%{transform:translateY(-14px)}}
@keyframes kp-art-b3{0%,100%{transform:none}28%{transform:translateY(22px)}62%{transform:translateY(8px)}}
@keyframes kp-art-nod{from{transform:translate(-1.5px,-3px) rotate(-4.5deg)}to{transform:translate(2px,4px) rotate(3.5deg)}}
@keyframes kp-art-look{from{transform:translate(-.5px,-5px) scaleY(.95)}to{transform:translate(.5px,4px)}}
@keyframes kp-art-note{0%{opacity:0;transform:translate(0,10px) rotate(-10deg) scale(.6)}25%,70%{opacity:1}100%{opacity:0;transform:translate(6px,-20px) rotate(14deg) scale(1.1)}}
.kp-dice{--kd-bg:#FFFFFF;--kd-bd:#FFFFFF;--kd-band:#F6F4FB;--kd-line:#E4DDF5;
  --kd-ink:#2A1F3D;--kd-ink2:#4A4166;--kd-muted:#625B78;--kd-lab:#625B78;--kd-tag:#E7E0F8;--kd-tag-ink:#2A1F3D;--kd-cov-bd:#E4DDF5;--kd-cov-bg:#EFEAFF;--kd-bar:#F1EDFB;--kd-pane:#F6F4FB;--kd-cell:#FFFFFF;
  --kd-focus-bg:#4B2FD6;--kd-focus-ink:#FFFFFF;--kd-warn-bg:rgba(232,64,127,.14);--kd-warn-ink:#C42460;
  position:relative;display:flex;flex-direction:column;align-items:stretch;width:min(1000px,92vw);height:min(653px,86vh);box-sizing:border-box;overflow:hidden;
  background:var(--kd-bg);border:4px solid var(--kd-bd);border-radius:30px;box-shadow:0 20px 54px rgba(35,20,85,.35);color:var(--kd-ink);font-family:"Kumo Nunito",sans-serif}
html[data-kumo-theme=dark] .kp-dice{--kd-bg:#231D3D;--kd-bd:#3A3160;--kd-band:#1C1733;--kd-line:#2E2650;
  --kd-ink:#EEEAFB;--kd-ink2:#D9D3F0;--kd-muted:#A9A1C6;--kd-lab:#A9A1C6;--kd-tag:#2E2650;--kd-tag-ink:#EEEAFB;--kd-cov-bd:#3A3160;--kd-cov-bg:#2E2650;--kd-bar:#1A1530;--kd-pane:#1A1530;--kd-cell:#231D3D;
  --kd-focus-bg:var(--k-focus-bg,#6C4CF1);--kd-focus-ink:#FFFFFF;--kd-warn-bg:rgba(255,122,182,.2);--kd-warn-ink:#FFB4D4;border-width:3px;box-shadow:0 20px 54px rgba(0,0,0,.6)}
.kp-dice-head{flex:none;box-sizing:content-box;display:flex;align-items:center;justify-content:space-between;gap:14px;height:39px;padding:20px 28px 0}
.kp-dice-title{display:flex;align-items:center;gap:11px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:23px;white-space:nowrap}
.kp-dice-ic{width:39px;height:39px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#4F7BFF,#8A5CFF);color:#fff;flex:none}
/* Barre unique : source, temps, jeux, options, puis le nombre de jeux en jaune. */
.kp-dice-bar{flex:none;height:66px;box-sizing:border-box;margin:14px 28px 0;padding:5px;border-radius:22px;background:var(--kd-bar);border:1.5px solid var(--kd-line);display:flex;align-items:center;gap:3px;font-family:"Kumo Fredoka",sans-serif;font-weight:600}
.kp-dice-bar .kp-dice-trig{margin:0 3px 0 8px}.kp-dice-src+.kp-dice-trig{margin:0 9px 0 3px!important}
.kp-dice-set{flex:none;min-width:0;height:100%;box-sizing:border-box;padding:0 14px;border-radius:17px;display:flex;align-items:center;gap:11px;color:var(--kd-muted);cursor:pointer;transition:background .12s,color .12s}
.kp-dice-set>svg{flex:none}
/* La source prend toute la place libre : son nom peut être long. */
.kp-dice-src{flex:1 1 auto}
.kp-dice-set-txt{flex:1 1 auto;min-width:0;padding-right:2px;display:flex;flex-direction:column}
.kp-dice-set-txt small{font-size:12.5px;line-height:15px;white-space:nowrap}
.kp-dice-set-txt b{font-family:inherit;font-weight:600;font-size:17px;line-height:21px;color:var(--kd-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-dice-set.on{background:#6C4CF1;color:#E4DCFF}.kp-dice-set.on b{color:#fff}
.kp-dice-set.gpfocus{background:var(--kd-focus-bg)!important;color:#E4DCFF!important;box-shadow:0 0 0 2px #fff,0 0 0 4px var(--k-focus-ring)}
.kp-dice-set.gpfocus b{color:var(--kd-focus-ink)}
.kp-dice-sep{width:1.5px;height:32px;flex:none;background:var(--kd-cov-bd)}
.kp-dice-caret{display:flex;flex:none}
.kp-dice-fan{display:flex;flex:none}
.kp-dice-fan img{width:26px;height:38px;box-sizing:border-box;object-fit:cover;display:block;border-radius:6px;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)}
.kp-dice-fan img+img{margin-left:-13px}
.kp-dice-count{flex:none;height:100%;box-sizing:border-box;padding:0 18px;border-radius:17px;background:#FFC531;color:#2A1F3D;display:flex;align-items:center;gap:8px}
.kp-dice-tight .kp-dice-set{padding:0 10px;gap:8px}.kp-dice-tight .kp-dice-count{padding:0 14px}.kp-dice-tight .kp-dice-src b{font-size:16px}
.kp-dice-count b{font-family:inherit;font-weight:700;font-size:27px;line-height:30px;white-space:nowrap}
.kp-dice-count span{width:min-content;font-size:13px;line-height:14px}
/* Choix du réglage ouvert. */
.kp-dice-pane{flex:none;box-sizing:border-box;margin:8px 28px 0;padding:12px;border-radius:20px;background:var(--kd-pane);border:1.5px solid var(--kd-line);display:flex;flex-direction:column;gap:8px}
.kp-dice-pane-src{flex:0 1 auto;min-height:0;margin-bottom:20px;padding:13px 14px 14px;overflow-y:auto;scrollbar-width:none;scroll-padding:40px 0 14px}
.kp-dice-lab{flex:none;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;line-height:16px;color:var(--kd-lab)}
.kp-dice-lab2{margin-top:9px}
.kp-dice-cells{flex:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.kp-dice-cells.kp-dice-n3{grid-template-columns:repeat(3,minmax(0,1fr))}
.kp-dice-cell{height:36px;box-sizing:border-box;min-width:0;padding:0 12px;border-radius:12px;display:flex;align-items:center;justify-content:center;gap:9px;background:var(--kd-cell);color:var(--kd-ink);font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;white-space:nowrap;cursor:pointer;transition:background .12s,color .12s}
.kp-dice-pane-src .kp-dice-cells{gap:9px 6px}
.kp-dice-pane-src .kp-dice-cell{height:44px;padding:0 10px 0 7px;gap:8px;justify-content:flex-start}
.kp-dice-cell-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.kp-dice-cell small{font-size:13px;color:var(--kd-muted)}
.kp-dice-cell.on:not(.kp-dice-box){background:#6C4CF1;color:#fff}
.kp-dice-cell.on:not(.kp-dice-box) small,.kp-dice-cell.gpfocus small{color:#E4DCFF}
.kp-dice-cell.gpfocus{background:var(--kd-focus-bg)!important;color:var(--kd-focus-ink)!important;box-shadow:0 0 0 2px #fff,0 0 0 4px var(--k-focus-ring)}
.kp-dice-cell>i{width:18px;height:18px;flex:none;box-sizing:border-box;border-radius:6px;border:1.5px solid var(--kd-lab);display:flex;align-items:center;justify-content:center}
.kp-dice-cell.on>i{background:#3FD07A;border-color:#3FD07A;color:#10301C}
.kp-dice-src-ic{width:26px;height:26px;flex:none;border-radius:7px;object-fit:cover;display:flex;align-items:center;justify-content:center}
span.kp-dice-src-ic{background:var(--kd-cov-bg);color:var(--kd-muted)}
.kp-dice-close{display:flex;align-items:center;gap:7px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;color:var(--kd-muted);white-space:nowrap;cursor:pointer}
/* Portable (zoom 0,666) : zone de clic de « Fermer » agrandie sans rien déplacer. */
html[data-kumo-compact] :is(.kp-h-close,.kp-dice-close,.kp-shotv-close){padding:12px;margin:-12px}
.kp-dice-close .kg{width:21px!important;height:21px!important;min-width:0!important;font-size:10.5px!important}
.kp-dice-reel{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:13px}
.kp-dice-cover{flex:none;display:block;border-radius:15px;overflow:hidden;border:3px solid var(--kd-cov-bd);background:var(--kd-cov-bg);aspect-ratio:2/3;transition:transform .12s}
.kp-dice-cover img{width:100%;height:100%;object-fit:cover;display:block}
.kp-dice-name{display:flex;height:100%;align-items:center;justify-content:center;text-align:center;padding:8px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px}
.kp-dice-noart{background:linear-gradient(150deg,#3B2A7A,#E36C8E 65%,#FFB37A)}
.kp-dice-noart .kp-dice-name{color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.45);font-size:16px;line-height:20px}
.kp-dice-cover.s2.kp-dice-noart .kp-dice-name{font-size:22px;line-height:27px}
.kp-dice-cover.s0,.kp-dice-cover.s4{height:min(150px,22vh);opacity:.4}
.kp-dice-cover.s1,.kp-dice-cover.s3{height:min(180px,26vh);opacity:.65}
.kp-dice-cover.s0{transform:rotate(-6deg) translateY(9px)}.kp-dice-cover.s4{transform:rotate(6deg) translateY(9px)}
.kp-dice-cover.s1{transform:rotate(-3deg) translateY(5px)}.kp-dice-cover.s3{transform:rotate(3deg) translateY(5px)}
.kp-dice-cover.s2{height:min(255px,37vh);border:4px solid #fff;box-shadow:0 0 0 5px #6C4CF1,0 16px 40px rgba(108,76,241,.45);margin:0 5px}
/* Réglage ouvert au-dessus : la jaquette du centre se réduit un peu pour ne toucher ni le panneau ni le bas. */
.kp-dice .kp-dice-pane~.kp-dice-reel .kp-dice-cover.s2{height:min(236px,34vh)}
html[data-kumo-compact] .kp-dice .kp-dice-pane~.kp-dice-reel .kp-dice-cover.s2{height:230px}
.kp-dice-reel.spin .kp-dice-cover.s2{box-shadow:0 0 0 5px var(--kd-cov-bd)}
.kp-dice-reel.none .kp-dice-cover{opacity:.18!important;filter:grayscale(1)}
.kp-dice-reel.none .kp-dice-cover.s2{border-color:var(--kd-cov-bd);box-shadow:none}
.kp-dice-band{flex:none;height:150px;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:0 32px;background:var(--kd-band);border-top:1.5px solid var(--kd-line)}
.kp-dice-info{min-width:0;display:flex;flex-direction:column;gap:9px}
.kp-dice-game{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:29px;line-height:35px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-dice-tags{display:flex;flex-wrap:wrap;gap:7px;min-height:24px}
.kp-dice-tag{display:inline-flex;align-items:center;gap:6px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;padding:5px 12px;border-radius:999px;background:var(--kd-tag);color:var(--kd-tag-ink)}
.kp-dice-tag-warn{background:var(--kd-warn-bg);color:var(--kd-warn-ink)}
.kp-dice-tag i{width:11px;height:11px;border-radius:50%;display:inline-block}
.kp-dice-none{font-weight:700;font-size:18px;color:var(--kd-ink2)}
.kp-dice-btns{flex:none;display:flex;gap:12px;align-items:center}
.kp-dice-btns .kp-tab{height:42px;font-size:16px}
.kp-dice-btns .kp-tab:not(.kp-dice-play):not(.kp-dice-round){background:var(--kd-tag);border-color:var(--kd-tag);color:var(--kd-ink);box-shadow:none}
.kp-dice-btns .kp-tab.kp-dice-play{height:46px;font-size:17px}
/* Le rond A de « Jouer » s'éteint quand la manette est sur un autre bouton : A n'y lance pas le jeu. */
.kp-dice-btns:has(.gpfocus) .kp-dice-play:not(.gpfocus) .kg{opacity:.35}
.kp-dice-btns .kp-tab.kp-dice-round{width:42px;padding:0!important;justify-content:center;background:transparent;border:1.5px solid var(--kd-cov-bd);color:var(--kd-ink2)}
.kp-dice-btns .kp-tab.gpfocus:not(.kp-dice-play){background:var(--kd-focus-bg)!important;color:var(--kd-focus-ink)!important;border-color:#fff!important;box-shadow:0 0 0 3px var(--k-focus-ring)}
.kp-dice-btns .kp-tab.kp-dice-play.gpfocus{background:#3FD07A!important;color:#14301F!important;border-color:#fff!important;box-shadow:0 0 0 3px var(--k-focus-ring)}
.kp-shotv{width:100vw;height:calc(100vh - 130px);box-sizing:border-box;padding:10px 40px 4px;color:#EEEAFB;background:rgba(10,8,25,.6);backdrop-filter:blur(14px);font-family:"Kumo Nunito",sans-serif;
  display:grid;grid-template-columns:auto;grid-template-rows:auto minmax(0,1fr) auto auto auto;justify-content:center;row-gap:20px}
/* Grille : barre du haut, miniatures et aide prennent exactement la largeur de l'image (sans l'élargir). */
.kp-shotv>.kp-shotv-top,.kp-shotv>.kp-shotv-date,.kp-shotv>.kp-shotv-thumbs,.kp-shotv>.kp-shotv-hints{grid-column:1/-1;width:0;min-width:100%;box-sizing:border-box}
.kp-shotv-top{display:flex;align-items:center;gap:11px}
.kp-shotv-pill{flex:none;display:flex;align-items:center;gap:8px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:19px;line-height:24px;padding:4px 16px;border-radius:999px;border:2px solid #fff;color:#fff;background:linear-gradient(90deg,#4F7BFF,#8A5CFF)}
.kp-shotv-count{min-width:0;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15px;color:#D9D3F0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-shotv-close{margin-left:auto;flex:none;display:flex;align-items:center;gap:6px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;color:#A9A1C6;white-space:nowrap;cursor:pointer}
.kp-shotv-close .kg{width:21px!important;height:21px!important;min-width:0!important;font-size:10.5px!important}
.kp-shotv-big{grid-row:2;grid-column:1;align-self:center;height:min(100%,calc(min(1280px,64vw) * 9 / 16));width:auto;aspect-ratio:16/9;object-fit:contain;background:#0D0A1F;border-radius:19px;border:3px solid #fff;box-sizing:border-box;box-shadow:0 16px 40px rgba(0,0,0,.6)}
/* Touches LB / RB de l'aide : forme de gâchette avec un liseré, comme dans le panneau Kumo. */
.kp-shotv .kg.kg-bump{box-shadow:0 0 0 2px #3A3160}
.kp-shotv-hints .kg{margin:0 1px}
.kp-shotv-date{text-align:center;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15px;color:#D9D3F0}
.kp-shotv-thumbs{margin:-6px 0;display:flex;justify-content:safe center;gap:12px;overflow-x:auto;padding:6px;scrollbar-width:none}
.kp-shotv-thumb{flex:none;width:147px;aspect-ratio:16/9;border-radius:11px;border:3px solid #3A3160;box-sizing:border-box;overflow:hidden;opacity:.6;transition:opacity .15s,box-shadow .15s}
.kp-shotv-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.kp-shotv-thumb.on,.kp-shotv-thumb.gpfocus{opacity:1;border-color:#fff;box-shadow:0 0 0 4px #6C4CF1}
.kp-shotv-hints{display:flex;justify-content:center;gap:23px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;color:#A9A1C6}
.kp-shotv-hints span{display:flex;align-items:center;gap:6px}
/* Le cadre des fenêtres Steam a 24 px de marge intérieure : la visionneuse plein écran débordait à droite. */
.kp-shots-modal:has(.kp-shotv){padding:0!important}
.kp-shots-modal .DialogContent{background:transparent!important;box-shadow:none!important;padding:0!important;width:auto!important;max-width:none!important;min-width:0!important;border:0!important}
.kp-shots-modal .DialogContent_InnerWidth{width:auto!important;max-width:none!important}
/* Fenêtres (Succès, tirage, captures, fin de session, à propos) : mêmes couleurs que les pages, sinon les boutons sélectionnés n'ont pas de fond. */
/* Fenêtres ouvertes hors de .kp-page (showModal) : leurs propres jetons de couleur. .kp-aboutc manquait (bouton
   « Voir sur la boutique » blanc sur blanc au survol en Clair : var(--violet) indéfinie). */
:is(.kp-hunt,.kp-dice,.kp-shotv,.kp-session-card,.kp-aboutm,.kp-aboutc,.kp-pickm){--ink:#2A1F3D;--muted:#625B78;--violet:#4B2FD6;--lav:#EFEAFF;--k-m-bg:#FFFFFF;--k-m-bd:#FFFFFF;--k-m-panel:#F6F4FB;--k-m-line:#E4DDF5;--k-m-ink:#2A1F3D;--k-m-muted:#625B78}
html[data-kumo-theme=dark] :is(.kp-hunt,.kp-dice,.kp-shotv,.kp-session-card,.kp-aboutm,.kp-aboutc,.kp-pickm){--ink:#EEEAFB;--muted:#A9A1C6;--violet:#7B5CFF;--lav:#33295F;--k-m-bg:#231D3D;--k-m-bd:#2D2650;--k-m-panel:#1C1733;--k-m-line:#2E2650;--k-m-ink:#EEEAFB;--k-m-muted:#A9A1C6}
.kp-hunt{--kh-card:#FFFFFF;--kh-side:#F6F4FB;--kh-row:#F3EFFC;--kh-focus:#E7DFFC;--kh-line:#E4DDF5;--kh-ink:#2A1F3D;--kh-muted:#6E6488;--kh-lab:#6E6590;--kh-track:#E4DDF5;
  width:min(1080px,94vw);height:min(620px,calc(100vh - 120px));box-sizing:border-box;padding:20px 29px 20px;display:flex;flex-direction:column;
  background:var(--kh-card);border:4px solid #fff;border-radius:28px;box-shadow:0 20px 54px rgba(0,0,0,.45);color:var(--kh-ink);font-family:"Kumo Nunito",sans-serif}
html[data-kumo-theme=dark] .kp-hunt{--kh-card:#231D3D;--kh-side:#1C1733;--kh-row:#2E2650;--kh-focus:#3B3166;--kh-line:#2E2650;--kh-ink:#EEEAFB;--kh-muted:#A9A1C6;--kh-lab:#8C83AE;--kh-track:#3A3160;border-color:#2D2650}
.kp-h-head{flex:none;display:flex;align-items:center;gap:11px}
.kp-h-title{display:flex;align-items:center;gap:11px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:23px;white-space:nowrap}
.kp-h-ic{width:39px;height:39px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#FFC531,#FF9A4D);color:#2A1F3D;flex:none}
.kp-h-game{min-width:0;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;color:var(--kh-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-h-meta{margin-left:auto;flex:none;display:flex;align-items:center;gap:16px}
.kp-hunt .kp-h-link{height:36px;font-size:14px;padding:0 14px}
.kp-h-close{display:flex;align-items:center;gap:6px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;color:var(--kh-muted);white-space:nowrap;cursor:pointer}
.kp-h-close .kg{width:21px!important;height:21px!important;min-width:0!important;font-size:10.5px!important}
.kp-h-main{flex:1;min-height:0;display:flex;flex-direction:column}
.kp-h-main>.kp-h-body{flex:1}
.kp-h-chip,.kp-h-ptspill{flex:none;padding:3px 9px;border-radius:999px;background:var(--lav);color:var(--violet);font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:12px;line-height:15px;white-space:nowrap}
html[data-kumo-theme=dark] :is(.kp-h-chip,.kp-h-ptspill){background:#33295F;color:#D9CCFF}
.kp-h-tier i.kp-h-pts{background:#8F6BFF}
.kp-h-wait{margin:auto;color:var(--kh-muted);font-weight:700}
.kp-h-body{flex:1;min-height:0;margin-top:16px;display:grid;grid-template-columns:260px minmax(0,1fr) minmax(0,1fr);column-gap:18px}
.kp-h-side{display:flex;flex-direction:column;gap:8px;padding:15px 18px;border-radius:19px;background:var(--kh-side);border:2px solid var(--kh-line);box-sizing:border-box;min-height:0}
.kp-h-ring{width:min(138px,100%);aspect-ratio:1;align-self:center;flex:0 1 auto;min-height:0}
.kp-h-big{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:22px;fill:var(--kh-ink);font-variant-numeric:tabular-nums}
.kp-h-small{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:8.5px;fill:var(--kh-muted)}
.kp-h-lab{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:12px;line-height:15px;letter-spacing:.4px;text-transform:uppercase;color:var(--kh-lab)}
.kp-h-side .kp-h-lab{margin-top:4px}
.kp-h-tier{display:flex;align-items:center;gap:8px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px}
.kp-h-tier i{width:11px;height:11px;border-radius:50%;flex:none}
.kp-h-tier b{margin-left:auto;font-size:16px;font-variant-numeric:tabular-nums}
.kp-h-brag{margin-top:auto;padding:10px 12px;border-radius:13px;background:var(--kh-row);font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:12px;line-height:16px;color:var(--kh-ink)}
.kp-h-brag b{color:#8F6200}
html[data-kumo-theme=dark] .kp-h-brag b{color:#FFC531}
.kp-h-col{display:flex;flex-direction:column;gap:8px;min-height:0;min-width:0}
.kp-h-rows{flex:1;min-height:0;display:flex;flex-direction:column;gap:7px;overflow-y:auto;scrollbar-width:none;padding:4px;margin:-4px}
.kp-h-row{flex:none;min-height:50px;box-sizing:border-box;display:flex;align-items:center;gap:11px;padding:6px 11px;border-radius:15px;background:var(--kh-row);border:2px solid transparent;overflow:hidden;cursor:pointer;transition:background .12s,border-color .12s,box-shadow .12s}
.kp-h-row.kp-h-sel{border-color:rgba(123,92,255,.38)}
.kp-h-row.gpfocus{background:var(--kh-focus);border-color:#fff;box-shadow:0 0 0 3px var(--k-focus-ring)}
.kp-h-row img{width:38px;height:38px;border-radius:9px;flex:none;object-fit:cover}
.kp-h-row img.kp-h-lock,.kp-h-detail img.kp-h-lock{filter:grayscale(1) brightness(.6)}
.kp-h-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.kp-h-name{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-h-sub{font-weight:700;font-size:12px;line-height:15px;color:var(--kh-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-h-pill{flex:none;min-width:52px;box-sizing:border-box;text-align:center;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:12px;line-height:15px;padding:4px 9px;border-radius:999px;color:#2A1F3D}
.kp-h-gold{background:#FFC531}.kp-h-vio{background:#7B4ED4}.kp-h-com{background:#6E6880}
.kp-h-pill.kp-h-vio,.kp-h-pill.kp-h-com{color:#fff}
.kp-h-empty{margin:0;color:var(--kh-muted);font-weight:700;font-size:13px}
.kp-h-detail{flex:none;margin-top:14px;padding:11px 16px;border-radius:17px;background:var(--kh-side);border:2px solid var(--kh-line);display:flex;align-items:center;gap:13px;min-height:66px;box-sizing:border-box}
.kp-h-detail img{width:44px;height:44px;border-radius:10px;flex:none;object-fit:cover}
.kp-h-detail-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.kp-h-detail-top{display:flex;align-items:center;gap:9px;min-width:0;flex-wrap:wrap}
.kp-h-detail-name{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:15px;line-height:19px}
.kp-h-detail-date{font-size:12px;font-weight:700;color:var(--kh-muted)}
.kp-h-detail-desc{margin:0;font-size:13px;line-height:18px;font-weight:700;color:var(--kh-muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kp-hunt .kp-h-rev{flex:none;height:36px;font-size:13.5px;padding:0 13px}
/* « Mes stats » façon vitrine (maquette AD2), dans le cadre de la fenêtre Succès. */
.kp-hunt.kp-st{width:min(1230px,94vw);height:min(680px,calc(100vh - 110px))}
.kp-st-ic{background:linear-gradient(135deg,#1FA85A,#0EA5C6)!important;color:#fff!important}
.kp-st-hero{flex:none;position:relative;height:170px;margin-top:14px;border-radius:20px;overflow:hidden;border:2px solid var(--kh-line);background:linear-gradient(135deg,#2A1F55,#140F2E)}
.kp-st-hero-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.kp-st-hero-veil{position:absolute;inset:0;background:linear-gradient(90deg,rgba(20,15,46,.96) 0%,rgba(20,15,46,.82) 38%,rgba(20,15,46,.25) 70%,rgba(20,15,46,.55) 100%)}
.kp-st-hero-in{position:absolute;inset:16px 18px;display:flex;align-items:center;gap:18px}
.kp-st-hero-game{flex:1;min-width:0;display:flex;align-items:center;gap:18px;padding:4px 12px 4px 4px;margin:-4px;border-radius:16px;cursor:pointer;transition:background .12s,box-shadow .12s}
.kp-st-hero-game.gpfocus{background:rgba(255,255,255,.08);box-shadow:0 0 0 3px #fff,0 0 0 6px var(--k-focus-ring)}
.kp-st-hero-txt{min-width:0;display:flex;flex-direction:column;gap:6px}
.kp-st-chip{align-self:flex-start;padding:3px 10px;border-radius:999px;background:#FFC531;color:#2A1F3D;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:12px;line-height:15px}
.kp-st-hero-name{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:30px;line-height:34px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-st-hero-l1{font-weight:700;font-size:14px;line-height:18px;color:#E6E0FA;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-st-hero-l1 b{color:#FFD15A}
.kp-st-hero-l2{font-weight:700;font-size:13px;line-height:17px;color:#C9C1E6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-st-hero-empty{flex:1;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:16px;color:#E6E0FA}
.kp-st-box{position:relative;width:104px;height:138px;flex:none;perspective:1500px}
.kp-st-box .kp-box-3d{left:12px}
.kp-st-box .kp-box-front{border-radius:3px 7px 7px 3px;box-shadow:0 14px 28px rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center}
.kp-st-box-init{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:40px;color:#fff}
.kp-st-box-spine{position:absolute;left:-12px;top:0;width:12px;height:100%;transform-origin:right center;transform:rotateY(-90deg);border-radius:4px 0 0 4px;background:#1A1430}
.kp-st-kpis{margin-left:auto;flex:none;display:grid;grid-template-columns:172px 172px;gap:10px}
.kp-st-kpi{width:172px;height:62px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:1px;padding:8px 14px;border-radius:15px;background:rgba(20,15,46,.62);border:1.5px solid rgba(255,255,255,.14);min-width:0}
.kp-st-kpi b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:22px;line-height:26px;font-variant-numeric:tabular-nums;white-space:nowrap}
.kp-st-kpi span{font-weight:700;font-size:11.5px;line-height:14px;color:#D6CFF0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-st-k1 b{color:#C9B8FF}.kp-st-k2 b{color:#FFD15A}.kp-st-k3 b{color:#FFB36B}.kp-st-k4 b{color:#6AD2F5}
.kp-st-cards{flex:1;min-height:0;display:flex;gap:16px;margin-top:14px}
.kp-st-card{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;gap:10px;padding:14px 16px;border-radius:19px;background:var(--kh-side);border:2px solid var(--kh-line);box-sizing:border-box}
.kp-st-achs{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-evenly;gap:5px}
:is(.kp-st-ach,.kp-st-top,.kp-st-dice){flex:none;display:flex;align-items:center;box-sizing:border-box;border:2px solid transparent;cursor:pointer;transition:background .12s,border-color .12s,box-shadow .12s}
:is(.kp-st-ach,.kp-st-top,.kp-st-dice).gpfocus{background:var(--kh-focus);border-color:#fff;box-shadow:0 0 0 3px var(--k-focus-ring)}
.kp-st-ach{gap:11px;padding:3px 8px;border-radius:12px}
.kp-st-achimg{width:34px;height:34px;border-radius:9px;object-fit:cover;flex:none;box-shadow:0 0 0 2px var(--kh-side),0 0 0 4px #6E6880}
.kp-st-achimg.kp-h-gold{box-shadow:0 0 0 2px var(--kh-side),0 0 0 4px #FFC531}
.kp-st-achimg.kp-h-vio{box-shadow:0 0 0 2px var(--kh-side),0 0 0 4px #7B4ED4}
.kp-st-detail{flex:none;display:flex;flex-direction:column;gap:3px;padding:9px 12px;border-radius:14px;background:var(--kh-row)}
.kp-st-detail-top{display:flex;align-items:center;gap:10px;min-width:0}
.kp-st-detail-brag{font-weight:700;font-size:12px;line-height:15px;color:var(--kh-ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kp-st-detail-brag b{color:#8F6200}
html[data-kumo-theme=dark] .kp-st-detail-brag b{color:#FFC531}
.kp-st-tops{display:flex;flex-direction:column;gap:7px}
.kp-st-top{gap:10px;min-height:49px;padding:0 6px;margin:0 -6px;border-radius:12px}
.kp-st-rank{width:16px;flex:none;text-align:center;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;color:var(--kh-lab)}
.kp-st-hours{flex:none;padding:4px 10px;border-radius:999px;background:#EFEAFF;color:#4B2FD6;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:12.5px;line-height:15px;white-space:nowrap}
.kp-st-hours.kp-st-gold{background:#FFF1C9;color:#8F6200}
html[data-kumo-theme=dark] .kp-st-hours{background:#33295F;color:#D9CCFF}
html[data-kumo-theme=dark] .kp-st-hours.kp-st-gold{background:#4A3A12;color:#FFD15A}
.kp-st-dice{margin-top:auto;gap:10px;padding:9px 12px;border-radius:14px;background:var(--kh-row)}
.kp-st-dice-ic{width:34px;height:34px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#FFC531,#FF9A4D);color:#2A1F3D}
.kp-st-go{flex:none;padding:5px 12px;border-radius:999px;background:#6C4CF1;color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:12.5px;line-height:15px}
.kp-st-added{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,104px);justify-content:space-between;align-content:space-evenly}
.kp-st-add{position:relative;width:104px;height:156px;border-radius:12px;cursor:pointer;transition:box-shadow .12s,transform .12s}
.kp-st-add.gpfocus{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--k-focus-ring);transform:scale(1.03)}
.kp-st-cov{display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none;background:linear-gradient(160deg,#6C4CF1,#2A2350);color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:700}
.kp-st-cov img{width:100%;height:100%;object-fit:cover;display:block}
.kp-st-cov-s{width:30px;height:45px;border-radius:6px;font-size:14px}
.kp-st-cov-l{width:100%;height:100%;border-radius:12px;font-size:32px}
.kp-st-date{position:absolute;left:6px;right:6px;bottom:6px;text-align:center;padding:3px 6px;border-radius:999px;background:rgba(20,15,46,.82);color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:11px;line-height:14px}
.kp-aboutm,.kp-pickm{--ka-bg:var(--k-m-bg);--ka-bd:var(--k-m-bd);--ka-panel:var(--k-m-panel);--ka-line:var(--k-m-line);--ka-ink:var(--k-m-ink);--ka-muted:var(--k-m-muted);
  width:min(760px,90vw);max-height:min(560px,calc(100vh - 130px));box-sizing:border-box;padding:22px 28px 24px;display:flex;flex-direction:column;gap:14px;
  background:var(--ka-bg);border:4px solid var(--ka-bd);border-radius:28px;box-shadow:0 20px 54px rgba(35,20,85,.38);color:var(--ka-ink);font-family:"Kumo Nunito",sans-serif}
html[data-kumo-theme=dark] :is(.kp-aboutm,.kp-pickm){box-shadow:0 20px 54px rgba(0,0,0,.6)}
.kp-aboutm-head{flex:none;display:flex;align-items:center;gap:12px}
.kp-aboutm-ic{width:40px;height:40px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#6C4CF1,#8A5CFF);color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:18px}
.kp-aboutm-titles{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.kp-aboutm-title{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:21px;line-height:25px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-aboutm-src{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:12.5px;color:var(--ka-muted)}
.kp-aboutm-tags{flex:none;display:flex;flex-wrap:wrap;gap:8px}
.kp-aboutm-tag{display:inline-flex;align-items:center;gap:7px;padding:5px 12px;border-radius:999px;background:var(--ka-panel);border:1.5px solid var(--ka-line);font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px}
.kp-aboutm-tag i{width:9px;height:9px;border-radius:50%;flex:none}
.kp-aboutm-body{flex:1;min-height:0;overflow-y:auto;padding:14px 18px;border-radius:18px;background:var(--ka-panel);border:1.5px solid var(--ka-line)}
.kp-aboutm-body p{margin:0;font-size:15.5px;line-height:24px;font-weight:700;color:var(--ka-ink);white-space:pre-line}
.kp-aboutm-hints{margin-left:auto;display:flex;align-items:center;gap:14px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:12.5px;color:var(--ka-muted)}
.kp-aboutm-hints>span{display:inline-flex;align-items:center;gap:6px}
.kp-aboutm-hints .kp-aboutc-sep{background:var(--ka-line)}
.kp-aboutm-body.gpfocus{border-color:#8E6BFF;box-shadow:0 0 0 3px rgba(143,107,255,.35)}
.kp-aboutm-act{flex:none;display:flex;align-items:center;gap:10px;padding:4px;margin:-4px}
.kp-aboutm-act .kp-tab{height:40px;font-size:15px}
.kp-pickm{width:min(820px,92vw);height:min(580px,calc(100vh - 120px))}
.kp-pickm-bar{flex:none;display:flex;align-items:center;gap:10px;padding:4px;margin:-4px}
.kp-pickm-bar .kp-art-field{flex:1;min-width:0}
.kp-pickm-bar .kp-tab{flex:none;height:42px;font-size:15px}
.kp-pickm-list{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:4px;margin:-4px}
.kp-pickm-empty{margin:24px auto;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15px;color:var(--ka-muted);text-align:center}
.kp-pickm-row{display:flex;flex-direction:column;gap:5px;padding:12px 16px;border-radius:18px;background:var(--ka-panel);border:2px solid var(--ka-line);cursor:pointer;text-align:left}
.kp-pickm-row.gpfocus{background:var(--k-focus-bg,#4B2FD6);border-color:var(--k-focus-ring,#7B5CFF);color:#fff;box-shadow:0 0 0 3px var(--k-focus-ring,#7B5CFF)}
.kp-pickm-top{display:flex;align-items:center;gap:8px;min-width:0}
.kp-pickm-top b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.kp-pickm-yr{margin-left:auto;flex:none;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;color:var(--ka-muted)}
.kp-pickm-row.gpfocus .kp-pickm-yr,.kp-pickm-row.gpfocus .kp-pickm-txt,.kp-pickm-row.gpfocus .kp-pickm-hrs{color:rgba(255,255,255,.88)}
.kp-pickm-badge{flex:none;padding:2px 9px;border-radius:999px;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:11.5px;background:var(--lav);color:var(--violet)}
.kp-pickm-b-ss{background:#E5F6EE;color:#157A44}
.kp-pickm-b-steam{background:#E3F2FD;color:#0B63A6}
.kp-pickm-b-igdb{background:#F3E8FF;color:#6C3CE9}
html[data-kumo-theme=dark] .kp-pickm-b-ss{background:#183C2B;color:#7AE3A8}
html[data-kumo-theme=dark] .kp-pickm-b-steam{background:#19344E;color:#7CCBFF}
html[data-kumo-theme=dark] .kp-pickm-b-igdb{background:#34255E;color:#CDB8FF}
.kp-pickm-row.gpfocus .kp-pickm-badge{background:rgba(255,255,255,.22);color:#fff}
.kp-pickm-txt{font-size:13.5px;line-height:19px;font-weight:700;color:var(--ka-muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kp-pickm-hrs{display:flex;flex-wrap:wrap;gap:14px;font-size:13.5px;font-weight:700;color:var(--ka-muted)}
.kp-pickm-hrs b{font-family:"Kumo Fredoka",sans-serif;font-weight:700;color:var(--ka-ink);margin-left:4px}
.kp-pickm-row.gpfocus .kp-pickm-hrs b{color:#fff}
.kp-aboutc{--kc-bg:linear-gradient(160deg,#FFFFFF 0%,#F4F0FF 75%);--kc-bd:#FFFFFF;--kc-ink:#2A1F3D;--kc-muted:#625B78;--kc-box:#FFFFFF;--kc-boxbd:#E6DEFF;
  --kc-chip:#EEE8FF;--kc-chipink:#5B3FD6;--kc-fade:#FBF9FF;--kc-ring:#E6DEFF;--kc-art:.35;
  position:relative;width:min(1200px,92vw);height:min(608px,calc(100vh - 140px));box-sizing:border-box;border-radius:34px;background:var(--kc-bg);
  border:4px solid var(--kc-bd);box-shadow:0 30px 70px rgba(60,40,120,.28);color:var(--kc-ink);font-family:"Kumo Nunito",sans-serif}
html[data-kumo-theme=dark] .kp-aboutc{--kc-bg:linear-gradient(160deg,#2A2350 0%,#1C1738 70%);--kc-bd:#4A3E85;--kc-ink:#EEEAFB;--kc-muted:#A99FC9;--kc-box:rgba(20,15,46,.55);
  --kc-boxbd:#3A3170;--kc-chip:#30264F;--kc-chipink:#C9B8FF;--kc-fade:#211B44;--kc-ring:#6C4CF1;--kc-art:.55;box-shadow:0 30px 70px rgba(0,0,0,.55)}
.kp-aboutc-art{position:absolute;left:0;top:0;bottom:0;width:39%;border-radius:30px 0 0 30px;overflow:hidden}
.kp-aboutc-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:30% center;opacity:var(--kc-art)}
.kp-aboutc-art::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,0) 40%,var(--kc-fade) 100%)}
.kp-aboutc-card{position:absolute;z-index:1;left:20.4%;top:8.5%;width:64%;aspect-ratio:2/3;max-height:74%;transform:rotate(-7deg)}
.kp-aboutc-card>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;box-sizing:border-box;border:7px solid #fff;border-radius:22px;box-shadow:0 26px 50px rgba(0,0,0,.5),0 4px 0 rgba(0,0,0,.08)}
.kp-aboutc-shine{position:absolute;inset:7px;border-radius:15px;background:linear-gradient(115deg,rgba(255,255,255,.28) 0%,rgba(255,255,255,0) 38%);pointer-events:none}
.kp-aboutc-stk{position:absolute;right:-22px;top:-22px;transform:rotate(11deg);border-radius:50%;box-shadow:0 8px 18px rgba(0,0,0,.35),0 0 0 5px #fff;display:flex}
.kp-box{position:absolute;z-index:1;left:22.2%;top:12.2%;height:70%;perspective:1500px}
/* Notes sous la boîte 3D (maquette AA) : centrées dans la colonne, sur une ou deux lignes ; la boîte et les notes
   forment un bloc centré en hauteur (positions calculées par Box3D). */
.kp-box-below{position:absolute;z-index:2;left:6%;right:6%;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;animation:kp-box-in .35s ease-out both}
.kp-aboutc .kp-box-below .kp-aboutc-score{box-shadow:0 6px 14px rgba(40,24,90,.18)}
html[data-kumo-theme=dark] .kp-aboutc .kp-box-below .kp-aboutc-score{background:rgba(20,15,46,.72)!important;box-shadow:0 6px 14px rgba(0,0,0,.35)}
.kp-box-3d{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateZ(-5deg) rotateY(34deg)}
.kp-box-front{position:absolute;inset:0;border-radius:4px 9px 9px 4px;overflow:hidden;background:#120E28}
/* Pas de liseré sur la face avant ; avec une image, pas de fond sombre non plus (il apparaissait en contour noir
   sur les bords lissés de la boîte inclinée). */
.kp-box-front:has(>img){background:transparent}
.kp-box-front>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.kp-box-gloss{position:absolute;inset:0;background:linear-gradient(118deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,0) 34%,rgba(255,255,255,0) 72%,rgba(255,255,255,.12) 100%);pointer-events:none}
.kp-box-hinge{position:absolute;left:0;top:0;bottom:0;width:10px;background:linear-gradient(90deg,rgba(0,0,0,.35),rgba(0,0,0,0));pointer-events:none}
.kp-box-spine{position:absolute;left:calc(-1 * var(--kd));top:0;width:var(--kd);height:100%;transform-origin:right center;transform:rotateY(-90deg);border-radius:6px 0 0 6px;overflow:hidden;
  display:flex;flex-direction:column;align-items:center;padding:12px 0 14px;box-sizing:border-box;gap:14px;background:#120E28}
.kp-box-spine>img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;display:block}
.kp-box-sp-badge{flex:none;display:flex;border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.85),0 1px 5px 2px rgba(0,0,0,.35)}
.kp-box-sp-title{flex:1;min-height:0;writing-mode:vertical-rl;transform:rotate(180deg);font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:17px;letter-spacing:.035em;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left}
.kp-box-sp-title.two{white-space:normal;line-height:1.12;text-wrap:balance}
.kp-box-sp-icon{flex:none;width:26px;height:26px;border-radius:50%;overflow:hidden;background:#fff;box-shadow:0 0 0 2px rgba(255,255,255,.85),0 1px 5px 2px rgba(0,0,0,.35)}
.kp-box-sp-icon>img{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%}
.kp-box-spine:has(>.kp-box-sp-icon){padding-bottom:12px}
.kp-box-sp-dot{flex:none;width:16px;height:16px;border-radius:50%;background:#EFEAE2;box-shadow:0 0 0 2px rgba(255,255,255,.85)}
.kp-box-sp-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.42),rgba(0,0,0,.12) 45%,rgba(255,255,255,.1) 85%,rgba(0,0,0,.25));pointer-events:none}
/* Tranche dessinée, dans la couleur de la jaquette : une seule arête nette. Les ombres des deux côtés du pli faisaient
   une bande grise en trop sur les jaquettes claires ; la tranche est juste un peu plus sombre que la face. */
.kp-box-gen .kp-box-hinge{display:none}
.kp-box-gen .kp-box-front{border-radius:0 9px 9px 0}
.kp-box-gen .kp-box-sp-shade{background:linear-gradient(90deg,rgba(0,0,0,.26),rgba(0,0,0,.1) 40%,rgba(0,0,0,.1))}
.kp-box-shadow{position:absolute;left:-10%;right:2%;bottom:-26px;height:46px;border-radius:50%;background:rgba(40,25,90,.35);filter:blur(16px);transform:rotate(-5deg)}
html[data-kumo-theme=dark] .kp-box-shadow{background:rgba(0,0,0,.6)}
.kp-box>.kp-aboutc-stk{right:-4%;top:-7%;z-index:3}
.kp-box{animation:kp-box-in .35s ease-out both}
@keyframes kp-box-in{from{opacity:0}to{opacity:1}}
.kp-aboutc-main{position:absolute;left:41.7%;top:44px;right:46px;bottom:40px;display:flex;flex-direction:column;gap:18px;min-width:0}
.kp-aboutc-nocover .kp-aboutc-main{left:46px}
.kp-aboutc-head{flex:none;display:flex;align-items:center;gap:18px;min-width:0}
.kp-aboutc-ic{width:78px;height:78px;flex:none;border-radius:50%;background:#fff;padding:4px;box-sizing:border-box;box-shadow:0 6px 16px rgba(0,0,0,.3),0 0 0 3px var(--kc-ring);display:flex;align-items:center;justify-content:center;color:#5A3FD0}
.kp-aboutc-ic img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.kp-aboutc-titles{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:0}
.kp-aboutc-title{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:30px;line-height:1.18;color:var(--kc-ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kp-aboutc-src{display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 14px 0 4px;border-radius:999px;background:var(--kc-chip);color:var(--kc-chipink);font-weight:800;font-size:13px;white-space:nowrap}
.kp-aboutc-src-ic{width:22px;height:22px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;color:#6C4CF1}
.kp-aboutc-src-ic .kp-cine-ss-ic{color:#6C4CF1}
.kp-aboutc-body{flex:1;min-height:0;overflow-y:auto;border-radius:22px;background:var(--kc-box);border:2px solid var(--kc-boxbd);padding:22px 26px}
.kp-aboutc-bodywrap{position:relative;flex:1;min-height:0;display:flex}
.kp-aboutc-bodywrap>.kp-aboutc-body{flex:1;scrollbar-width:none}
.kp-aboutc-body{position:relative;transition:border-color .2s,box-shadow .2s}
.kp-aboutc-body::-webkit-scrollbar{display:none}
.kp-aboutc-over p{padding-right:14px}
.kp-aboutc-rail{position:absolute;right:9px;top:18px;bottom:18px;width:4px;border-radius:999px;background:rgba(143,107,255,.18);pointer-events:none}
.kp-aboutc-thumb{position:absolute;left:0;top:0;width:4px;border-radius:999px;background:#8F6BFF;box-shadow:0 0 8px rgba(143,107,255,.55);transition:transform .12s linear}
.kp-aboutc-more{-webkit-mask-image:linear-gradient(180deg,#000 calc(100% - 56px),transparent);mask-image:linear-gradient(180deg,#000 calc(100% - 56px),transparent)}
.kp-aboutc-body.gpfocus{border-color:#8F6BFF;box-shadow:0 0 0 3px rgba(143,107,255,.35)}
.kp-aboutc-hints{margin-left:auto;align-self:flex-start;flex:none;display:flex;align-items:center;gap:14px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:13px;color:var(--kc-muted);white-space:nowrap}
.kp-aboutc-hints>span{display:inline-flex;align-items:center;gap:6px}
.kp-aboutc-sep{width:2px;height:18px;border-radius:2px;background:var(--kc-boxbd);flex:none}
.kp-aboutc-x{cursor:pointer}
.kp-aboutc-x .kg{width:21px!important;height:21px!important;min-width:0!important;font-size:10.5px!important}
.kp-aboutc-body:not(.kp-aboutc-over).gpfocus{border-color:var(--kc-boxbd);box-shadow:none}
.kp-aboutc-body p{margin:0;font-weight:700;font-size:17px;line-height:1.55;color:var(--kc-ink);white-space:pre-line}
.kp-aboutc .kp-aboutc-foot{flex:none;display:flex!important;flex-direction:column!important;gap:12px;width:100%}
.kp-aboutc .kp-aboutc-meta{display:flex!important;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;width:100%;min-width:0}
.kp-aboutc .kp-aboutc-facts{flex:1 1 auto;min-width:0;display:flex!important;flex-wrap:wrap;align-items:center;gap:6px 10px;font-size:13.5px;line-height:1.35;font-weight:700;color:var(--kc-muted)}
.kp-aboutc .kp-aboutc-fact{display:inline-flex!important;align-items:center;gap:6px;white-space:nowrap;flex:none}
.kp-aboutc .kp-aboutc-dot{opacity:.42;font-weight:900;user-select:none;flex:none}
.kp-aboutc .kp-aboutc-fi{display:inline-flex!important;align-items:center;justify-content:center;flex:none}
.kp-aboutc .kp-aboutc-fi svg{width:15px;height:15px;display:block}
/* Genre en icône « Autocollant » (maquette AC2) : plus grande, le bord blanc prend de la place. */
.kp-aboutc .kp-aboutc-fi svg.kg-art{width:24px;height:24px;margin:-4px -2px;filter:drop-shadow(0 2px 2.5px rgba(0,0,0,.32))}
.kp-aboutc .kp-aboutc-fi .kp-pcmark{display:inline-flex!important}
.kp-aboutc .kp-aboutc-fi-mark{border-radius:50%;overflow:hidden}
.kp-aboutc .kp-aboutc-fact .kp-flag{margin-left:2px}
.kp-aboutc .kp-aboutc-fact .kp-pads svg{width:13px;height:13px}
.kp-aboutc .kp-aboutc-scores{flex:none;display:inline-flex!important;align-items:center;gap:8px;margin-left:auto}
.kp-aboutc .kp-aboutc-score{display:inline-flex!important;align-items:center;gap:7px;height:28px;padding:0 11px 0 4px!important;border-radius:999px;background:var(--kc-box)!important;border:1.5px solid var(--kc-boxbd)!important;color:var(--kc-ink)!important;font-weight:800;font-size:12.5px;white-space:nowrap;box-sizing:border-box}
.kp-aboutc .kp-aboutc-mc{width:22px;height:22px;border-radius:50%;display:inline-flex!important;align-items:center;justify-content:center;flex:none;color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:11.5px}
.kp-aboutc .kp-aboutc-mc.kp-mc-dark{color:#3A2A00}
.kp-aboutc .kp-aboutc-acts{flex:none;display:flex!important;flex-direction:row!important;align-items:center;justify-content:space-between;gap:12px;width:100%;box-sizing:border-box;padding:12px 6px 6px;margin:0 -6px -6px;border-top:1.5px solid var(--kc-boxbd)}
.kp-aboutc .kp-aboutc-acts .kp-tab.kp-aboutc-btn{flex:none;border-radius:999px;box-sizing:border-box}
.kp-aboutc .kp-aboutc-acts .kp-tab.kp-aboutc-btn-sec{height:38px!important;padding:0 16px!important;font-size:14px!important;background:transparent!important;border:1.5px solid var(--kc-boxbd)!important;color:var(--kc-muted)!important;box-shadow:none!important}
.kp-aboutc .kp-aboutc-acts .kp-tab.kp-aboutc-btn-pri{height:40px!important;padding:0 20px!important;font-size:15px!important;margin-left:auto!important;background:#6C4CF1!important;border:1.5px solid rgba(255,255,255,.35)!important;color:#fff!important;box-shadow:0 6px 18px rgba(108,76,241,.35)!important}
html[data-kumo-theme=dark] .kp-aboutc .kp-aboutc-acts .kp-tab.kp-aboutc-btn-sec{background:rgba(255,255,255,.06)!important;border-color:rgba(185,166,255,.24)!important;color:#CFC7EC!important}
.kp-aboutc .kp-aboutc-acts .kp-tab.kp-aboutc-btn.gpfocus,
html[data-kumo-theme=dark] .kp-aboutc .kp-aboutc-acts .kp-tab.kp-aboutc-btn.gpfocus{background:var(--k-focus-bg)!important;border-color:#fff!important;color:#fff!important;box-shadow:0 0 0 2.5px #fff,0 8px 20px rgba(124,92,255,.55)!important}
.kp-dice-modal .DialogContent{background:transparent!important;box-shadow:none!important;padding:0!important;width:auto!important;max-width:none!important;min-width:0!important;border:0!important}
.kp-dice-modal .DialogContent_InnerWidth{width:auto!important;max-width:none!important}
.kp-legend.kp-legend-hide{opacity:0}
/* Survol à la souris (maquette Y-A) : la légende du pied de page laisse la place au nom de l'action du bouton survolé. */
.kp-hoverhint{position:absolute!important;left:0;right:0;top:0;bottom:0;margin:auto!important;width:max-content;height:30px;z-index:2;display:none;align-items:center;gap:8px;
  padding:0 16px 0 4px;border-radius:999px;background:#fff;box-shadow:0 4px 12px rgba(26,21,48,.25);box-sizing:border-box;
  font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;color:#2A1F3D!important;white-space:nowrap;pointer-events:none}
.kp-hoverhint i{display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#4B2FD6;color:#fff;flex:none}
.kp-hoverhint svg{width:13px;height:13px}
.kp-hoverhint[data-src=pad] svg{width:16px;height:16px}
[data-kumo-hint] > .kp-hoverhint{display:flex}
[data-kumo-hint] .kp-legend{visibility:hidden!important}
html[data-kumo-panel] .kp-hoverhint,html[data-kumo-compact] .kp-hoverhint{display:none!important}
.kp-coll-pic{flex:none;display:block;width:40px;height:40px;border:2px solid #fff;border-radius:11px;overflow:hidden;transform:rotate(-10deg);box-shadow:0 4px 10px rgba(20,10,50,.35);background:#fff}
.kp-coll-pic img{width:100%;height:100%;object-fit:cover;display:block}
.kp-home-colls .kp-coll-name{font-size:16px;line-height:19px;-webkit-line-clamp:1}
/* ---------- Horloge à segments (style écran de calculatrice) ---------- */
.kp-clock{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:10px;padding:4px 12px;border-radius:999px;background:rgba(20,14,45,.20)}
.kp-clock-digits{display:flex;align-items:center;gap:3px;filter:drop-shadow(0 1px 4px rgba(40,20,120,.35))}
.kp-seg{width:15px;height:25px;transform:skewX(-7deg)}
.kp-seg rect{fill:#fff;transition:opacity .25s}
.kp-seg rect.kp-off{opacity:.06}
.kp-colon{display:flex;flex-direction:column;gap:5px;margin:0 2px;animation:kp-blink 2s steps(1) infinite}
.kp-colon i{width:4px;height:4px;border-radius:1px;background:#fff;display:block}
@keyframes kp-blink{50%{opacity:.15}}
.kp-clock-date{display:flex;flex-direction:column;align-items:flex-start;line-height:1;padding-left:12px;border-left:2px solid rgba(255,255,255,.3)}
.kp-clock-date b{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:11px;color:rgba(255,255,255,.8);text-transform:capitalize}
.kp-clock-date span{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:14px;color:#fff;margin-top:2px}
/* ---------- Bandeau du haut ---------- */
.kp-page,.kp-under-header,.kp-page.kp-home{padding-top:70px}
/* Accueil TV : la vitrine respire sous l'en-tête autant que les collections au-dessus du pied de page */
.kp-page.kp-home:not(.kp-portable) .kp-hero-row{margin-top:8px}
.kp-page>.kp-band{position:sticky;top:-70px;margin:-70px -32px 0;flex:none;height:54px;z-index:2;display:flex;align-items:center;gap:14px;padding:0 32px;
  background:linear-gradient(90deg,#4F7BFF,#8A5CFF);border-radius:0 0 26px 26px;box-shadow:0 8px 22px rgba(90,80,255,.28);animation:kp-band-in .45s cubic-bezier(.2,.8,.2,1) both}
.kp-band::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
  background-image:radial-gradient(rgba(255,255,255,.18) 1.5px,transparent 1.8px);background-size:16px 16px}
@keyframes kp-band-in{from{transform:translateY(-100%)}to{transform:none}}
.kp-band-logo{display:flex;align-items:center;gap:7px;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:22px;color:#fff;position:relative;z-index:1;flex:none}
.kp-band-logo svg{filter:drop-shadow(0 2px 4px rgba(40,20,120,.3))}
/* Écart assez large pour l'anneau de focus (jusqu'à 8 px autour de l'onglet actif) : il ne touche plus LB / RB ni l'onglet voisin. */
.kp-band-tabs{display:flex;align-items:center;gap:12px;position:relative;z-index:1}
.kp-btab{height:32px;padding:0 12px;border-radius:999px;color:#fff;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14.5px;display:inline-flex;align-items:center;white-space:nowrap;cursor:pointer;transition:background .15s,color .15s,transform .15s,box-shadow .15s}
.kp-btab.kp-on{background:#fff;color:#2A1F3D;padding:0 14px;box-shadow:0 3px 10px rgba(20,10,55,.2)}
.kp-btab.gpfocus{background:rgba(255,255,255,.26);box-shadow:0 0 0 2px #fff;transform:scale(1.05)}
.kp-btab.kp-on.gpfocus{background:#fff;color:#4B2FD6;box-shadow:0 0 0 3px #fff,0 0 0 6px rgba(20,14,45,.45)}
.kp-band-bump.kg.kg-bump{min-width:28px;height:21px;padding:0 6px;font-size:10.5px;background:rgba(20,14,45,.52)!important;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.38)!important;flex:none;margin:0 3px}
@media (max-width:1460px){.kp-band-nav .kp-band-logo span{display:none}.kp-band-nav .kp-btab{font-size:13.5px;padding:0 10px}.kp-band-nav .kp-btab.kp-on{padding:0 12px}}
.kp-band .kp-clock{z-index:1}
.kp-top{min-height:48px}
.kp-art-grid>.kp-empty{grid-column:1/-1}
.kp-empty{padding:26px;text-align:center;color:var(--muted);font-size:16px}
.kp-norecent{display:flex;flex-direction:column;align-items:center;gap:14px}
/* ---------- Animations des pages ---------- */
@keyframes kp-in{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.kp-page>*{animation:kp-in .42s cubic-bezier(.2,.8,.2,1) backwards} /* backwards : ne gèle pas la transformation des éléments une fois entrés */
.kp-page>*:nth-child(2){animation-delay:.05s}.kp-page>*:nth-child(3){animation-delay:.1s}.kp-page>*:nth-child(4){animation-delay:.15s}
.kp-page>*:nth-child(5){animation-delay:.2s}.kp-page>*:nth-child(n+6){animation-delay:.25s}
.kp-page>.kp-launch,.kp-page>.kp-session{animation-delay:0s} /* ils couvrent la page : tout de suite */
.kp-tab,.kp-coll,.kp-cover,.kp-back-kumo,.kp-sel{transition:transform .24s cubic-bezier(.2,.8,.2,1),box-shadow .24s cubic-bezier(.2,.8,.2,1),background-color .2s,color .2s,border-color .18s,outline-color .18s}
.kp-tab,.kp-coll{outline:3px solid transparent;outline-offset:2px}
.kp-tab.gpfocus{transform:scale(1.06)}
/* Boutons sélectionnés : changement de couleur, sans contour. */
.kp-tab.gpfocus,.kp-tab.kp-on.gpfocus,.kp-tab.kp-soft.gpfocus{background:var(--k-focus-bg);color:#fff;outline-color:transparent;box-shadow:0 8px 18px rgba(75,47,214,.35)}
.kp-tab.kp-green.gpfocus{background:#128044;color:#fff;box-shadow:0 8px 18px rgba(23,163,82,.4)}
.kp-tab.gpfocus .kp-gl{background:#fff;color:var(--violet)}
.kp-coll.gpfocus,html[data-kumo-theme=dark] .kp-coll.gpfocus{transform:scale(1.04);transform-origin:50% 100%;border-color:#fff;box-shadow:0 0 0 4px var(--k-focus-ring),0 16px 28px rgba(123,92,255,.42);outline:none;will-change:transform;
  animation:kp-coll-beat 2.6s ease-in-out .3s infinite}
/* Tuile de collection sélectionnée : double anneau signature blanc + violet et battement très doux. */
@keyframes kp-coll-beat{0%,100%{transform:scale(1.04)}50%{transform:scale(1.055)}}
.kp-cover{outline:none}
.kp-game.gpfocus .kp-cover,html[data-kumo-theme=dark] .kp-game.gpfocus .kp-cover{transform:translateY(-2px) scale(1.025);border-color:#fff;box-shadow:0 0 0 2px #fff,0 0 0 5px var(--k-focus-ring),0 18px 32px rgba(123,92,255,.42)}
.kp-cover img{transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.kp-game.gpfocus .kp-cover img{transform:scale(1.05)}
/* Titre des jaquettes : pastille discrète, qui s'allume en violet quand la jaquette est choisie. */
.kp-game{gap:14px!important}
.kp-cap{position:relative;display:block;padding:5px 12px;border-radius:999px;text-align:center;font-size:14px!important;line-height:18px!important;color:var(--ink);
  background:rgba(255,255,255,.72);box-shadow:inset 0 0 0 1.5px rgba(124,92,255,.14),0 2px 6px rgba(60,40,120,.06);
  transition:background-color .25s,color .25s,box-shadow .25s,transform .3s cubic-bezier(.2,.8,.2,1)}
.kp-cap::before{content:"";position:absolute;left:50%;top:-5px;width:10px;height:10px;margin-left:-5px;border-radius:2px;background:#5B3CE8;transform:rotate(45deg) scale(0);transition:transform .25s cubic-bezier(.2,.8,.2,1)}
.kp-game.gpfocus .kp-cap{background:linear-gradient(90deg,#6C4CF1,#4B2FD6);color:#fff;transform:translateY(2px);
  box-shadow:0 8px 18px rgba(75,47,214,.35)}
/* Titre long : il défile doucement d'un bout à l'autre tant que la jaquette est sélectionnée. */
.kp-cap-win{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.kp-game.gpfocus .kp-cap-win.kp-long{text-overflow:clip;text-align:left;
  -webkit-mask-image:linear-gradient(90deg,transparent 0,#000 8px,#000 calc(100% - 8px),transparent);mask-image:linear-gradient(90deg,transparent 0,#000 8px,#000 calc(100% - 8px),transparent)}
.kp-dup{display:none}
.kp-game.gpfocus .kp-long .kp-cap-in{display:inline-block;padding-left:6px;animation:kp-marquee var(--kp-dur,6s) linear .8s infinite}
.kp-game.gpfocus .kp-long .kp-dup{display:inline;padding-left:40px}
@keyframes kp-marquee{from{transform:translateX(0)}to{transform:translateX(calc(-1 * var(--kp-shift,0px)))}}
.kp-game.gpfocus .kp-cap::before{transform:rotate(45deg) scale(1)}
.kp-tab:active,.kp-coll:active,.kp-game:active .kp-cover{transform:scale(.97)}
@keyframes kp-zoom{from{transform:scale(1.08);opacity:.6}to{transform:none;opacity:1}}
.kp-hero-row [style*="width"]{transition:width .6s cubic-bezier(.2,.8,.2,1)}
.kp-coll-tag{padding:2px 9px;border-radius:999px;background:rgba(255,255,255,.55);color:var(--ink);font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px}
@media (prefers-reduced-motion: reduce){:is([class^="kp-"],[class*=" kp-"]),:is([class^="kp-"],[class*=" kp-"]) *,
  :is([class^="kp-"],[class*=" kp-"])::before,:is([class^="kp-"],[class*=" kp-"])::after,
  :is([class^="kp-"],[class*=" kp-"]) *::before,:is([class^="kp-"],[class*=" kp-"]) *::after{animation:none!important;transition:none!important}
  .kp-game.gpfocus .kp-cap-win.kp-long{text-overflow:ellipsis;-webkit-mask-image:none;mask-image:none}
  .kp-game.gpfocus .kp-long .kp-dup{display:none}}
/* Écran de lancement : tient jusqu'à ce que la fenêtre du jeu s'affiche */
.kp-session{position:fixed;inset:0;z-index:49;display:flex;align-items:center;justify-content:center;background:rgba(20,15,46,.72);animation:kp-launch-in .25s ease-out both}
.kp-session-bg{position:absolute;inset:-20px;background-size:cover;background-position:center;filter:blur(12px) brightness(.5) saturate(1.1);opacity:.6}
.kp-session-card{--ks-bg:#FFFFFF;--ks-bd:#FFFFFF;--ks-ink:#2A1F3D;--ks-kicker:#6C4CF1;--ks-muted:#625B78;--ks-bar:#E4DDF5;
  position:relative;width:880px;max-width:calc(100vw - 48px);box-sizing:border-box;border-radius:32px;background:var(--ks-bg);border:4px solid var(--ks-bd);box-shadow:0 30px 80px rgba(35,20,85,.35);
  padding:28px 34px;display:flex;flex-direction:column;gap:18px;color:var(--ks-ink);font-family:"Kumo Nunito",Nunito,sans-serif;font-weight:700}
html[data-kumo-theme=dark] .kp-session-card{--ks-bg:#231D3D;--ks-bd:#2D2650;--ks-ink:#FFFFFF;--ks-kicker:#C9B8FF;--ks-muted:rgba(255,255,255,.65);--ks-bar:rgba(255,255,255,.15);box-shadow:0 30px 80px rgba(0,0,0,.5)}
.kp-session-head{display:flex;align-items:center;gap:22px}
.kp-session-cover{width:92px;aspect-ratio:2/3;object-fit:cover;border-radius:14px;flex:none}
.kp-session-title{display:flex;flex-direction:column;gap:7px;min-width:0}
.kp-session-kicker{font-family:"Kumo Fredoka",sans-serif;font-size:14px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:var(--ks-kicker)}
.kp-session-logo{height:58px;max-width:420px;object-fit:contain;object-position:left center}
html:not([data-kumo-theme=dark]) .kp-session-logo.kp-logo-light{filter:drop-shadow(0 0 1px rgba(42,31,61,.85)) drop-shadow(0 0 1px rgba(42,31,61,.85)) drop-shadow(0 2px 6px rgba(42,31,61,.28))}
.kp-session-name{font-family:"Kumo Fredoka",sans-serif;font-size:30px}
.kp-session-when{font-size:14px;color:var(--ks-muted)}
.kp-session-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.kp-session-tiles .kp-launch-tile{height:68px}
.kp-session-tiles .kp-launch-tile-t b{font-size:22px}
.kp-session-more{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.kp-session-col{display:flex;flex-direction:column;gap:8px;min-width:0}
.kp-session-sub{font-size:13px;color:var(--ks-kicker);letter-spacing:.06em;text-transform:uppercase}
.kp-session-ach{display:flex;align-items:center;gap:10px;font-size:15px;min-width:0}
.kp-session-ach-n{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kp-session-ach img{width:30px;height:30px;border-radius:8px;flex:none}
.kp-session-ach i{margin-left:auto;flex:none;font-style:normal;font-size:12px;color:var(--ks-muted);padding-left:8px}
.kp-session-plus{font-size:13px;color:var(--ks-muted)}
.kp-session-shots{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.kp-session-shots img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:10px}
.kp-session-act{display:flex;align-items:center;gap:12px}
.kp-session-act .kp-tab.kp-cyan{background:#34C3EE;color:#08303D}
.kp-session-act .kp-tab.kp-cyan.gpfocus{background:var(--k-focus-bg);color:#fff}
.kp-session-left{font-size:13px;color:var(--ks-muted)}
.kp-session-bar{width:90px;height:5px;border-radius:3px;background:var(--ks-bar);position:relative;overflow:hidden}
.kp-session-bar i{position:absolute;inset:0;background:#8A5CFF;border-radius:3px;transform-origin:left;animation:kp-session-bar linear both}
.kp-session-paused .kp-session-bar i{animation-play-state:paused;opacity:.55}
@keyframes kp-session-bar{from{transform:scaleX(1)}to{transform:scaleX(0)}}
.kp-portable .kp-session-compact .kp-session-card{zoom:.72}
.kp-launch{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:#140F2E;animation:kp-launch-in .25s ease-out both;overflow:hidden}
.kp-launch-bg{position:absolute;inset:-12px;background-size:cover;background-position:center;filter:blur(3px) saturate(1.15);transform:scale(1.04);animation:kp-launch-fade 1s ease-out both}
.kp-launch::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(20,15,46,.25),rgba(20,15,46,.88) 78%)}
.kp-launch-main{position:relative;z-index:1;width:min(860px,88vw);display:flex;flex-direction:column;gap:16px;margin-top:-4vh}
.kp-launch-box{display:flex;align-items:center;gap:36px;padding:30px 40px;border-radius:32px;background:rgba(255,255,255,.1);
  border:1px solid rgba(255,255,255,.18);box-shadow:0 30px 80px rgba(0,0,0,.45);backdrop-filter:blur(12px);animation:kp-launch-pop .4s cubic-bezier(.2,.8,.2,1) both}
.kp-launch-cover{width:140px;flex:none;aspect-ratio:2/3;object-fit:cover;border-radius:18px;box-shadow:0 16px 36px rgba(0,0,0,.5);animation:kp-launch-breathe 2.4s ease-in-out infinite}
.kp-launch-txt{display:flex;flex-direction:column;gap:10px;min-width:0;flex-grow:1;color:#fff;font-family:"Kumo Fredoka",sans-serif}
.kp-launch-kicker{font-size:14px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#C9B8FF}
.kp-launch-logo{height:70px;max-width:100%;object-fit:contain;object-position:left center;filter:drop-shadow(0 4px 14px rgba(0,0,0,.45))}
.kp-launch-logo.kp-logo-dark,html[data-kumo-theme=dark] .kp-session-logo.kp-logo-dark{filter:drop-shadow(0 0 1px rgba(238,234,251,.9)) drop-shadow(0 0 1px rgba(238,234,251,.9)) drop-shadow(0 4px 14px rgba(0,0,0,.45))}
.kp-launch-name{font-size:34px;font-weight:700;line-height:1.2;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.kp-launch-step{display:flex;align-items:center;gap:12px;font-size:18px;font-weight:500;color:rgba(255,255,255,.9);min-height:26px}
.kp-launch-time{margin-left:auto;font-family:"Kumo Nunito",Nunito,sans-serif;font-weight:800;font-size:15px;color:#C9B8FF;font-variant-numeric:tabular-nums;white-space:nowrap}
.kp-launch-spin{width:20px;height:20px;border-radius:50%;border:3px solid rgba(255,255,255,.22);border-top-color:#8FB4FF;animation:kp-spin .8s linear infinite;flex:none;box-sizing:border-box}
.kp-launch-bar{position:relative;height:6px;width:100%;border-radius:6px;background:rgba(255,255,255,.14);overflow:hidden}
.kp-launch-bar i{position:absolute;top:0;bottom:0;left:0;width:40%;will-change:transform;border-radius:6px;background:linear-gradient(90deg,#4F7BFF,#8A5CFF,#FF7AD9);animation:kp-launch-slide 1.3s ease-in-out infinite}
.kp-launch-done{display:flex;flex-wrap:wrap;gap:8px;font-family:"Kumo Nunito",Nunito,sans-serif;font-weight:700;font-size:12.5px;color:rgba(255,255,255,.6)}
.kp-launch-done span+span::before{content:"·";margin-right:8px}
.kp-launch-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;animation:kp-launch-fade .6s ease-out both}
.kp-launch-tile{height:58px;border-radius:18px;display:flex;align-items:center;gap:10px;padding:0 14px;min-width:0;background-image:radial-gradient(rgba(255,255,255,.2) 1.6px,transparent 1.8px);background-size:14px 14px}
.kp-launch-tile-ic{width:34px;height:34px;flex:none;border-radius:50%;background:rgba(255,255,255,.85);display:flex;align-items:center;justify-content:center}
.kp-launch-tile-t{display:flex;flex-direction:column;min-width:0;font-family:"Kumo Nunito",Nunito,sans-serif}
.kp-launch-tile-t span{font-size:11.5px;font-weight:700;opacity:.8;line-height:1.25}
.kp-launch-tile-t b{font-family:"Kumo Fredoka",sans-serif;font-size:17px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-lt-sun{background-color:#FFC531;color:#3A2600}.kp-lt-sky{background-color:#34C3EE;color:#08303D}.kp-lt-mint{background-color:#3FD07A;color:#14301F}
.kp-lt-lav{background-color:#B9A6FF;color:#231A4A}.kp-lt-pink{background-color:#FF7AB6;color:#3D0A24}

.kp-launch-dots{display:flex;justify-content:center;gap:6px}
.kp-launch-dots i{width:6px;height:6px;border-radius:3px;background:rgba(255,255,255,.35);transition:width .3s}.kp-launch-dots i.on{width:16px;background:#fff}
.kp-launch-shots{position:absolute;z-index:1;top:72px;right:26px;display:flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;background:rgba(20,15,46,.55);
  font-family:"Kumo Nunito",Nunito,sans-serif;font-weight:700;font-size:12.5px;color:rgba(255,255,255,.8)}
.kp-launch-foot{position:absolute;z-index:1;left:28px;right:28px;bottom:62px;display:flex;align-items:center;gap:10px;font-family:"Kumo Nunito",Nunito,sans-serif;font-weight:700;font-size:13px;color:rgba(255,255,255,.75)}
.kp-launch-eq{display:flex;align-items:flex-end;gap:3px;height:16px}
.kp-launch-eq i{width:4px;height:100%;border-radius:2px;background:#8A5CFF;transform-origin:bottom;animation:kp-launch-eq 1s ease-in-out infinite}
.kp-launch-eq i:nth-child(2){animation-duration:1.17s;animation-delay:.13s}.kp-launch-eq i:nth-child(3){animation-duration:1.34s;animation-delay:.26s}.kp-launch-eq i:nth-child(4){animation-duration:1.51s;animation-delay:.39s}
.kp-portable .kp-launch-compact .kp-launch-main,.kp-portable .kp-launch-compact .kp-launch-foot,.kp-portable .kp-launch-compact .kp-launch-shots{zoom:.82}
.kp-portable .kp-launch-compact .kp-launch-main{width:min(860px,104vw)}
.kp-launch-fail .kp-launch-kicker{color:#FF9A9A}.kp-launch-fail .kp-launch-bar{display:none}.kp-launch-fail .kp-launch-cover{animation:none;filter:grayscale(.6)}
@keyframes kp-launch-in{from{opacity:0}}
@keyframes kp-launch-fade{from{opacity:0}}
@keyframes kp-launch-pop{from{opacity:0;transform:translateY(18px) scale(.96)}}
@keyframes kp-launch-breathe{50%{transform:translateY(-4px) scale(1.02)}}
@keyframes kp-launch-slide{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
@keyframes kp-launch-eq{50%{transform:scaleY(.35)}}
@keyframes kp-spin{to{transform:rotate(360deg)}}
/* ---------- Apparence sombre ---------- */
html[data-kumo-theme=dark] .kp-page{--ink:#EEEAFB;--muted:#A9A1C6;--violet:#7B5CFF;--lav:#33295F;background-color:#15112A;background-image:radial-gradient(rgba(160,140,255,.09) 2px,transparent 2.2px)}
html[data-kumo-theme=dark] .kp-tab{background:#231D3D;border-color:#2D2650;color:var(--ink);box-shadow:0 4px 12px rgba(0,0,0,.35)}
html[data-kumo-theme=dark] .kp-tab.kp-on{background:#EEEAFB;color:#15112A}
html[data-kumo-theme=dark] .kp-tab.kp-green{background:#3FD07A;color:#14301F}
html[data-kumo-theme=dark] .kp-tab.kp-soft{background:#33295F;color:#D9CCFF}
html[data-kumo-theme=dark] .kp-tab.gpfocus,html[data-kumo-theme=dark] .kp-tab.kp-on.gpfocus,html[data-kumo-theme=dark] .kp-tab.kp-soft.gpfocus{background:var(--k-focus-bg);color:#fff;border-color:#fff;box-shadow:0 8px 18px rgba(108,76,241,.45)}
html[data-kumo-theme=dark] .kp-tab.kp-green.gpfocus{background:#128044;color:#fff}
html[data-kumo-theme=dark] :is(.kp-card,.kp-sel){background:#231D3D;box-shadow:0 6px 16px rgba(0,0,0,.35)}
html[data-kumo-theme=dark] :is(.kp-cover,.kp-coll,.kp-pill,.kp-card,.kp-sel){border-color:#2D2650}
html[data-kumo-theme=dark] .kp-coll{color:#2A1F3D}
html[data-kumo-theme=dark] .kp-coll.kp-light{color:#fff}
html[data-kumo-theme=dark] .kp-pill{color:#2A1F3D}
html[data-kumo-theme=dark] .kp-cap{background:rgba(35,29,61,.9);color:var(--ink);box-shadow:inset 0 0 0 1.5px rgba(160,140,255,.18)}
html[data-kumo-theme=dark] .kp-game.gpfocus .kp-cap{color:#fff}
html[data-kumo-theme=dark] .kp-coll-tag{color:#2A1F3D}
html[data-kumo-theme=dark] .kp-home-colls .kp-coll-tag{background:#231D3D;color:#EEEAFB}
html[data-kumo-theme=dark] .kp-gl{background:#0E0B1E}
html[data-kumo-theme=dark] .kp-page .kg{box-shadow:0 0 0 1.5px #3A3160}
html[data-kumo-theme=dark] .kp-back-kumo{background:#231D3D;color:#C9B8FF;border-color:#2D2650}
html[data-kumo-theme=dark] .kp-back-kumo.gpfocus{background:var(--k-focus-bg);color:#fff}
html[data-kumo-theme=dark] .kp-page [style*="rgb(75, 47, 214)"]{color:#B9A6FF!important}
html[data-kumo-theme=dark] .kp-page [style*="rgb(30, 122, 69)"]{color:#5BD18B!important}
html[data-kumo-theme=dark] .kp-page [style*="rgb(239, 234, 255)"]{background:#33295F!important}
html[data-kumo-theme=dark] .kp-page [style*="rgb(230, 222, 255)"]{background:#33295F!important;border-color:#231D3D!important}
html[data-kumo-theme=dark] .kp-page [style*="3px solid rgb(255, 255, 255)"]{border-color:#231D3D!important}
html[data-kumo-theme=dark] [data-kumo-sr=root]{color:#EEEAFB!important}
html[data-kumo-theme=dark] [data-kumo-sr=root]::before{background-color:#15112A;background-image:radial-gradient(rgba(160,140,255,.09) 2px,transparent 2.2px)}
html[data-kumo-theme=dark] :is([data-kumo-sr=tab],[data-kumo-sr=tab-on]){background:#231D3D!important;color:#EEEAFB!important;box-shadow:0 4px 12px rgba(0,0,0,.35)!important}
html[data-kumo-theme=dark] [data-kumo-sr=tab-on]{background:#EEEAFB!important;color:#15112A!important}
html[data-kumo-theme=dark] :is([data-kumo-sr=tab],[data-kumo-sr=tab-on]).gpfocus{background:var(--k-focus-bg)!important;color:#fff!important}
html[data-kumo-theme=dark] :is([data-kumo-sr=card],[data-kumo-cardbox]) *{color:#A9A1C6!important}
html[data-kumo-theme=dark] :is([data-kumo-sr=card].gpfocus,[data-kumo-cardbox]:has(.gpfocus)) *{color:#EEEAFB!important}
html[data-kumo-theme=dark] [data-kumo-media]{box-shadow:0 0 0 3px #2D2650,0 8px 18px rgba(0,0,0,.4)!important}
html[data-kumo-theme=dark] :is([data-kumo-sr=card].gpfocus[data-kumo-media],[data-kumo-sr=card].gpfocus [data-kumo-media]){box-shadow:0 0 0 3px #2D2650,0 16px 30px rgba(0,0,0,.55)!important}
html[data-kumo-theme=dark] :is([data-kumo-sr=lb],[data-kumo-sr=rb]):is(:has(svg,img),[data-kumo-pad])::after{background:#EEEAFB;color:#15112A}
html[data-kumo-theme=dark] [data-kumo-hdr=search]:is([data-kumo-open],:focus-within)>div{background:rgba(28,23,53,.96)!important;box-shadow:0 6px 16px rgba(0,0,0,.4),inset 0 0 0 2px #4B3C8A!important}
html[data-kumo-theme=dark] [data-kumo-hdr=search]:is([data-kumo-open],:focus-within) input{color:#EEEAFB!important}
html[data-kumo-theme=dark] [data-kumo-hdr=search]:is([data-kumo-open],:focus-within) input::placeholder{color:#8F84BC!important}
html[data-kumo-theme=dark] [data-kumo-hdr=search]:is([data-kumo-open],:focus-within)>svg :is(path,circle,line){fill:#B9A6FF!important}
/* ---------- Illustrations d'un jeu ---------- */
.kp-art-head{display:flex;align-items:center;gap:18px}
.kp-art-pill{background:linear-gradient(90deg,#4F7BFF,#8A5CFF);color:#fff!important;box-shadow:0 6px 16px rgba(90,80,255,.32)}
.kp-art-game{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:20px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kp-art-tools{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:8px;margin:-8px}
.kp-art-field{min-width:280px}
.kp-art-field input{background:#fff!important;border:3px solid #E6DEFF!important;border-radius:999px!important;color:var(--ink)!important;font-family:"Kumo Fredoka",sans-serif!important;font-size:16px!important;padding:8px 18px!important;box-shadow:0 4px 10px rgba(60,40,120,.08)}
.kp-art-field input:focus{border-color:var(--k-focus-ring)!important}
.kp-art-key{padding:18px 22px;display:flex;flex-direction:column;gap:10px}
.kp-art-key p{margin:0;line-height:1.4}
.kp-art-h{margin:0;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:22px}
.kp-art-keyrow{display:flex;align-items:center;gap:12px;padding:8px;margin:-8px}
.kp-art-keyrow .kp-art-field{flex:1}
.kp-art-grid{display:grid;gap:18px;padding:12px;margin:-12px}
.kp-art-capsule{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.kp-art-hero{grid-template-columns:repeat(auto-fill,minmax(340px,1fr))}
.kp-art-header{grid-template-columns:repeat(auto-fill,minmax(270px,1fr))}
.kp-art-logo{grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}
.kp-art-icon{grid-template-columns:repeat(auto-fill,minmax(130px,1fr))}
.kp-art-item{display:flex;flex-direction:column;gap:6px;border-radius:18px}
.kp-art-img{position:relative;display:block;border:4px solid #fff;border-radius:18px;overflow:hidden;background:#E6DEFF;box-shadow:0 8px 18px rgba(60,40,120,.16);
  transition:transform .24s cubic-bezier(.2,.8,.2,1),box-shadow .24s,border-color .2s}
.kp-art-img img{display:block;width:100%;height:100%;object-fit:cover}
.kp-art-wait{display:block;width:100%;height:100%;animation:kp-yt-pulse 1.2s ease-in-out infinite}
.kp-art-capsule .kp-art-img{aspect-ratio:2/3}
.kp-art-hero .kp-art-img{aspect-ratio:96/31}
.kp-art-header .kp-art-img{aspect-ratio:460/215}
.kp-art-logo .kp-art-img{height:130px;background:linear-gradient(150deg,#3B2A7A,#8A5CFF 60%,#E36C8E)}
.kp-art-logo .kp-art-img img{object-fit:contain;padding:12px;box-sizing:border-box}
.kp-art-icon .kp-art-img{aspect-ratio:1;background:linear-gradient(150deg,#3B2A7A,#8A5CFF 60%,#E36C8E)}
.kp-art-icon .kp-art-img img{object-fit:contain;padding:14px;box-sizing:border-box}
.kp-art-item.gpfocus .kp-art-img,html[data-kumo-theme=dark] .kp-art-item.gpfocus .kp-art-img{transform:translateY(-3px) scale(1.04);border-color:#fff;box-shadow:0 0 0 4px var(--k-focus-ring),0 18px 32px rgba(123,92,255,.42)}
.kp-art-on .kp-art-img,html[data-kumo-theme=dark] .kp-art-on .kp-art-img{border-color:#3FD07A}
.kp-art-on .kp-art-img::after{content:"";position:absolute;top:8px;right:8px;width:28px;height:28px;border-radius:50%;background:#3FD07A ${COCHE_BLANCHE} center/16px no-repeat;
  box-shadow:0 3px 8px rgba(20,10,60,.3)}
.kp-art-grid.kp-art-r169{grid-template-columns:repeat(auto-fill,minmax(330px,1fr))}
.kp-art-r169 .kp-art-img{aspect-ratio:16/9}
.kp-art-grid.kp-art-r43{grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.kp-art-r43 .kp-art-img{aspect-ratio:4/3}
.kp-art-by{font-size:12px;font-weight:700;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px}
.kp-art-more{grid-column:1/-1;justify-self:center}
.kp-page .kp-art-status{position:fixed;left:50%;bottom:96px;z-index:20;transform:translateX(-50%);width:max-content;max-width:min(720px,80vw);min-height:0;justify-content:center;padding:14px 26px;border-radius:999px;
  font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:17px;text-align:center;box-shadow:0 12px 28px rgba(60,40,120,.22);animation:kp-toast-in .25s ease-out both;pointer-events:none}
.kp-page .kp-art-toast{animation:kp-toast 3.5s ease-out both}
@keyframes kp-toast-in{from{opacity:0;transform:translate(-50%,12px)}}
@keyframes kp-toast{0%{opacity:0;transform:translate(-50%,12px)}7%,88%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,8px)}}
.kp-art-ok{color:#1E7A45}
html[data-kumo-theme=dark] .kp-art-img{border-color:#2D2650;background:#231D3D}
html[data-kumo-theme=dark] .kp-art-field input{background:#231D3D!important;border-color:#3A3160!important}
html[data-kumo-theme=dark] .kp-art-field input:focus{border-color:var(--k-focus-ring)!important}
html[data-kumo-theme=dark] .kp-art-ok{color:#5BD18B}
/* ---------- Musique d'un jeu ---------- */
.kp-mus-card{padding:18px 22px;display:flex;flex-direction:column;gap:10px}
.kp-mus-label{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:14px;letter-spacing:.04em;color:#6C4CF1;text-transform:uppercase}
.kp-mus-title{font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:22px;line-height:28px}
.kp-mus-vol{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:8px;margin:-8px}
.kp-mus-vol .kp-tab{min-width:48px;justify-content:center}
.kp-mus-bar{flex:0 1 180px;min-width:110px;height:12px;border-radius:999px;background:var(--lav);overflow:hidden;cursor:pointer;position:relative}
.kp-mus-bar>i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#4F7BFF,#8A5CFF);transition:width .18s cubic-bezier(.2,.8,.2,1)}
.kp-mus-pct{min-width:54px;text-align:center;font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:18px;font-variant-numeric:tabular-nums}
.kp-mus-warn{padding:0 6px}
html[data-kumo-theme=dark] .kp-mus-label{color:#B9A6FF}
/* ---------- Fenêtre de choix de fichier de Decky (ouverte depuis Kumo) aux couleurs de Kumo ---------- */
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker){background:#F6F4FB!important;border-radius:28px!important;box-shadow:0 30px 80px rgba(20,10,50,.5)!important;color:#2A1F3D!important;font-family:"Kumo Nunito",sans-serif!important;
  background-image:radial-gradient(rgba(124,92,255,.07) 2px,transparent 2.2px)!important;background-size:22px 22px!important;animation:kp-launch-pop .3s cubic-bezier(.2,.8,.2,1) both}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) *{font-family:inherit}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) *{text-shadow:none!important}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .Focusable:not(.DialogButton):has(>div:empty+div:empty:last-child)>div:first-child{background-color:#DDD7EC!important}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .Focusable:not(.DialogButton):has(>div:empty+div:empty:last-child)>div:last-child{box-shadow:0 1px 4px rgba(42,31,61,.35)!important}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogButton{background:#fff!important;color:#2A1F3D!important;border:none!important;border-radius:16px!important;box-shadow:0 3px 10px rgba(60,40,120,.08)!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;
  transition:background-color .18s,color .18s,transform .2s cubic-bezier(.2,.8,.2,1)}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogButton *{color:inherit!important}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogButton svg{fill:currentColor}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogButton.gpfocus{background:var(--k-focus-bg)!important;color:#fff!important;box-shadow:0 8px 18px rgba(75,47,214,.3)!important}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogButton.Primary{background:#6C4CF1!important;color:#fff!important;border-radius:999px!important;height:48px;font-size:17px!important}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogButton.Primary.gpfocus{background:var(--k-focus-bg)!important}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogButton>div+div,html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogButton>div+div *{color:#8A82A6!important;font-family:"Kumo Nunito",sans-serif!important;font-weight:700!important}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogButton.gpfocus>div+div,html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogButton.gpfocus>div+div *{color:rgba(255,255,255,.8)!important}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogInput{background:#fff!important;color:#2A1F3D!important;border:3px solid #E6DEFF!important;border-radius:999px!important;padding-left:18px!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600}
/* Filtres (fichiers cachés, tri, types) : sur une ligne centrée qui passe à la ligne proprement. */
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogControlsSection>div:nth-child(2){display:flex!important;flex-wrap:wrap!important;justify-content:center!important;align-items:center!important;gap:12px!important;margin:4px 0 8px!important;width:100%!important}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogControlsSection>div:nth-child(2)>div{flex:0 1 auto!important;width:auto!important;margin:0!important;max-width:100%}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogControlsSection>div:nth-child(2)>div>div:not(.DialogButton){background:#fff!important;border-radius:16px!important;box-shadow:0 3px 10px rgba(60,40,120,.08)!important;color:#2A1F3D!important}
html[data-kumo-onpage] .DialogContent:has(.deckyFilePicker) .DialogControlsSection>div:nth-child(2) *{color:#2A1F3D}
html[data-kumo-onpage][data-kumo-theme=dark] .DialogContent:has(.deckyFilePicker){background-color:#15112A!important;background-image:radial-gradient(rgba(160,140,255,.09) 2px,transparent 2.2px)!important;color:#EEEAFB!important}
html[data-kumo-onpage][data-kumo-theme=dark] .DialogContent:has(.deckyFilePicker) .DialogButton:not(.Primary),html[data-kumo-onpage][data-kumo-theme=dark] .DialogContent:has(.deckyFilePicker) .DialogInput,html[data-kumo-onpage][data-kumo-theme=dark] .DialogContent:has(.deckyFilePicker) .DialogControlsSection>div:nth-child(2)>div>div:not(.DialogButton){background:#231D3D!important;color:#EEEAFB!important}
html[data-kumo-onpage][data-kumo-theme=dark] .DialogContent:has(.deckyFilePicker) .DialogControlsSection>div:nth-child(2) *{color:#EEEAFB}
html[data-kumo-onpage][data-kumo-theme=dark] .DialogContent:has(.deckyFilePicker) .DialogInput{border-color:#3A3160!important}
html[data-kumo-onpage][data-kumo-theme=dark] .DialogContent:has(.deckyFilePicker) .DialogButton.gpfocus{background:var(--k-focus-bg)!important;color:#fff!important}
/* ---------- Barre d'aide du bas (touches) : même bandeau violet que le haut, arrondi vers le haut ---------- */
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=foot]{background:linear-gradient(90deg,#4F7BFF,#8A5CFF)!important;border-radius:26px 26px 0 0;
  box-shadow:0 -8px 22px rgba(90,80,255,.28);backdrop-filter:none!important;overflow:hidden}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=foot]::before{content:"";position:absolute;inset:0;pointer-events:none;
  background-image:radial-gradient(rgba(255,255,255,.18) 1.5px,transparent 1.8px);background-size:16px 16px}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=foot]{color:#fff!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=foot] *{font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=foot]>*{position:relative}
/* ---------- Icônes du bandeau (réseau, notifications, batterie, profil) ---------- */
/* L'heure de Steam est remplacée par l'horloge Kumo en TV : en Portable elle reste visible. */
html:is([data-kumo-onpage],[data-kumo-search]):not([data-kumo-portable]) [data-kumo-hdr=time]{display:none!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > :not([data-kumo-hdr=search]),html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > :not([data-kumo-hdr=search]) > :not([class*=avatarStatus]){background-color:transparent!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > :not([data-kumo-hdr=search])::before,html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > :not([data-kumo-hdr=search])::after{opacity:0!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > :not([data-kumo-hdr=search]){color:#fff!important;border-radius:999px!important;transition:background-color .18s,box-shadow .18s,transform .2s cubic-bezier(.2,.8,.2,1)}
/* Survol et sélection : pastille blanche translucide arrondie, au lieu du carré blanc de Steam. */
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > :not([data-kumo-hdr=search]):is(.gpfocus,:hover,:has(.gpfocus)){background-color:rgba(255,255,255,.22)!important;box-shadow:inset 0 0 0 2px rgba(255,255,255,.55);transform:scale(1.05)}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > :not([data-kumo-hdr=search]):is(.gpfocus,:hover,:has(.gpfocus)) *{color:#fff!important}
/* Conversation vocale (maquette V-A) : le bloc de Steam devient une pastille verte arrondie, avatar rond cerclé de blanc,
   halo lumineux autour de l'avatar de celui qui parle ; le fond vert carré de Steam (qui débordait sous le profil) est masqué. */
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice]{display:flex!important;align-items:center;width:auto!important;padding:0 2px!important;margin:0 4px;background:none!important;box-shadow:none!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friendsui-container{width:auto!important;height:auto!important;background:none!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friendsui-container>div{position:relative!important;display:flex!important;align-items:center;gap:8px;width:auto!important;height:40px;box-sizing:border-box;
  padding:0 14px 0 7px;border-radius:999px;background:linear-gradient(135deg,#3FD07A,#1FA85A)!important;box-shadow:0 0 0 2px rgba(255,255,255,.55),0 6px 16px rgba(20,90,50,.35);
  transition:box-shadow .18s,transform .2s cubic-bezier(.2,.8,.2,1)}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friendsui-container>div>div:not(.friend){display:none!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend{position:relative!important;flex:none;width:32px!important;height:32px!important;margin:0!important;padding:0!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend [class*=avatarFrame],html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend [class*=avatarStatus],html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend>span{display:none!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend [class*=avatarHolder]{position:relative;width:32px!important;height:32px!important;border-radius:50%}
/* Fond noir de l'indicateur d'état que Steam dessine à droite de l'avatar (pseudo-élément) : masqué avec l'indicateur. */
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend [class*=avatarHolder]::before,html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend [class*=avatarHolder]::after{display:none!important;content:none!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend img.avatar{width:32px!important;height:32px!important;border-radius:50%!important;box-shadow:0 0 0 2.5px #fff}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend.speaking img.avatar{animation:kp-voice 1.4s ease-out infinite}
@keyframes kp-voice{0%{box-shadow:0 0 0 2.5px #fff,0 0 0 2.5px rgba(157,245,191,.95)}100%{box-shadow:0 0 0 2.5px #fff,0 0 0 7px rgba(157,245,191,0)}}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] svg{width:20px!important;height:20px!important;color:#fff!important;flex:none}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] svg path{fill:#fff!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice]:is(.gpfocus,:hover,:has(.gpfocus)){background:none!important;box-shadow:none!important;transform:none!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice]:is(.gpfocus,:hover,:has(.gpfocus)) .friendsui-container>div{box-shadow:0 0 0 3px #fff,0 0 0 6px rgba(255,255,255,.3),0 8px 18px rgba(20,90,50,.45);transform:scale(1.05)}
@media (prefers-reduced-motion: reduce){html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=voice] .friend.speaking img.avatar{animation:none;box-shadow:0 0 0 2.5px #fff,0 0 0 5px rgba(157,245,191,.7)}}
/* Profil : pseudo à gauche de l'avatar. */
/* Ton avatar : sans la bande noire de l'indicateur d'état de Steam (à droite), comme dans la pastille vocale. */
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=me] > *::after,html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=me] [class*=avatarHolder]::after,html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=me] [class*=avatarStatus]{display:none!important}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=me]{display:flex!important;align-items:center;gap:10px;width:auto!important;padding:0 6px 0 14px!important;margin-right:8px}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=me]::before{content:attr(data-kumo-name);opacity:1!important;display:block;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15px;line-height:20px;color:#fff;text-shadow:0 1px 3px rgba(40,20,120,.3)}
html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=me][data-kumo-long]::before{text-overflow:clip;animation:kp-name 9s ease-in-out infinite alternate;
  -webkit-mask-image:linear-gradient(90deg,transparent 0,#000 8px,#000 calc(100% - 8px),transparent);mask-image:linear-gradient(90deg,transparent 0,#000 8px,#000 calc(100% - 8px),transparent)}
@keyframes kp-name{0%,18%{text-indent:0}82%,100%{text-indent:calc(-1 * var(--kumo-shift,0px))}}
@media (prefers-reduced-motion: reduce){html:is([data-kumo-onpage],[data-kumo-search]) [data-kumo-hdr=bar] > [data-kumo-hdr=me][data-kumo-long]::before{animation:none;text-overflow:ellipsis;-webkit-mask-image:none;mask-image:none}}
/* Pastilles de messages non lus : rouges, comme une notification. */
[data-kumo-badge]{background:#E8304F!important;color:#fff!important;border-radius:999px!important;min-width:18px;padding:0 6px!important;box-sizing:border-box;text-align:center;height:auto!important;min-height:18px;line-height:18px!important;font-size:12px!important;display:inline-flex!important;align-items:center;justify-content:center;
  font-weight:800!important;box-shadow:0 2px 6px rgba(232,48,79,.45)!important;text-shadow:none!important}
[data-kumo-badge] *{color:#fff!important}
/* Recherche YouTube (page Musique) */
.kp-mus-q{flex:1;min-width:280px}
.kp-yt-list{display:flex;flex-direction:column;gap:10px;padding:8px;margin:-8px;max-height:none}
.kp-yt-item{display:flex;align-items:center;gap:14px;padding:10px 18px 10px 10px;border-radius:18px;background:#F6F4FB;transition:background-color .18s,transform .2s cubic-bezier(.2,.8,.2,1)}
.kp-yt-item:has(.gpfocus){background:#EFEAFF}
.kp-yt-play{box-shadow:inset 0 0 0 3px #6C4CF1}
.kp-yt-on{box-shadow:inset 0 0 0 3px #3FD07A}
.kp-yt-btn{height:38px!important;font-size:15px!important;padding:0 16px!important}
.kp-yt-thumb{width:128px;height:72px;border-radius:12px;object-fit:cover;flex:none;background:#E6DEFF}
.kp-yt-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.kp-yt-title{font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:16px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-yt-sub{font-size:13px;font-weight:700;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html[data-kumo-theme=dark] .kp-yt-item{background:#2D2650}
html[data-kumo-theme=dark] .kp-yt-item:has(.gpfocus){background:#33295F}
/* ---------- Fiche d'un jeu sur un seul écran ---------- */
.kp-gp{gap:12px}

.kp-pdb-platinum{--c1:#F2F7FF;--c2:#9DB3D3}.kp-pdb-gold{--c1:#FFE680;--c2:#D6A21E}.kp-pdb-silver{--c1:#F4F4F8;--c2:#A3A3B3}.kp-pdb-bronze{--c1:#F5B985;--c2:#B5652A}.kp-pdb-borked{--c1:#FF8A8A;--c2:#D62828}
.kp-pdbtag{position:static;display:inline-flex;align-items:center;gap:5px;min-width:0;padding:0;border-radius:0;background:none;color:#fff;box-shadow:none!important;
  font:700 11px/1 "Kumo Fredoka",sans-serif;letter-spacing:.06em;text-transform:uppercase;animation:kp-pdb-in .3s ease-out}
.kp-pdbtag.kp-pdb-none{padding:0;width:1px;height:1px;background:none;box-shadow:none;backdrop-filter:none;animation:none}
.kp-pdbtag i{width:10px;height:10px;border-radius:50%;background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:0 0 0 1.5px rgba(255,255,255,.9)}
@keyframes kp-pdb-in{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
/* RetroAchievements */
.kp-ra-page .kp-art-keyrow .kp-art-field{flex:1}
/* Touches de la barre d'aide : dessin Kumo de la manette choisie (rond sombre, symbole de couleur). */
[data-kumo-g]{position:relative}
[data-kumo-g]>img{opacity:0!important}
[data-kumo-g]::after{content:var(--kg-t);position:absolute;left:50%;top:50%;width:26px;height:26px;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;border-radius:50%;background:#14101F var(--kg-img,none) center/62% no-repeat;
  color:var(--kg-c,#fff);font-family:"Kumo Fredoka",sans-serif;font-weight:700;font-size:14px;line-height:1;box-shadow:0 0 0 1.5px rgba(255,255,255,.35)}
[data-kumo-g=lb]::after,[data-kumo-g=rb]::after{width:36px;height:22px;border-radius:12px 12px 5px 5px / 10px 10px 5px 5px;font-size:11px}
/* Téléchargement en cours : bouton qui tourne, ligne parcourue par une barre animée. */
.kp-yt-item{position:relative;overflow:hidden}
.kp-yt-dl{box-shadow:inset 0 0 0 3px #3FD07A}
.kp-yt-dl::after{content:"";position:absolute;left:0;bottom:0;width:50%;height:5px;background:linear-gradient(90deg,transparent,#3FD07A,#8A5CFF,transparent);will-change:transform;animation:kp-yt-bar 1.2s ease-in-out infinite}
@keyframes kp-yt-bar{from{transform:translate3d(-100%,0,0)}to{transform:translate3d(200%,0,0)}}
.kp-tab.kp-yt-busy{background:#3FD07A!important;color:#14301F!important;gap:10px}
.kp-tab.kp-yt-dlbtn{width:52px;padding:0!important;justify-content:center}
.kp-yt-spin{width:16px;height:16px;border-radius:50%;border:3px solid rgba(20,48,31,.25);border-top-color:#14301F;animation:kp-spin .8s linear infinite;flex:none}
.kp-yt-dl .kp-yt-thumb{animation:kp-yt-pulse 1.2s ease-in-out infinite}
@keyframes kp-yt-pulse{50%{opacity:.6}}
/* Tuile Alimentation de l'accueil TV (maquette AY3) : la pile mascotte devant, les raccourcis au dos (touche X). */
/* 28 px : bords et marges de la tuile Amis, pour que les deux gardent la même hauteur. */
.kp-pw-box{position:relative;flex:1 1 28px;min-height:0}
.kp-pw-side{position:absolute;inset:0;container-type:size}
.kp-pw-turning{perspective:900px}
.kp-pw-turning>.kp-pw-side{backface-visibility:hidden;will-change:transform;transition:transform .55s cubic-bezier(.3,.9,.3,1)}
.kp-pw-back{transform:rotateX(-180deg)}
.kp-pw-turned>.kp-pw-side{transform:rotateX(180deg)}
.kp-pw-turned>.kp-pw-back{transform:none}
.kp-pw,.kp-pw-k{box-sizing:border-box;width:100%;height:100%;overflow:hidden}
.kp-pw{display:flex;align-items:center;padding:0 13px 0 18px;--ct:#1C8A4C;--fill:#6FE39C;--p1:#C9F7DC;--p2:#2FBF95}
.kp-pw-mid{--ct:#8F6200;--fill:#FFD35A;--p1:#FFF0C2;--p2:#F2B21B}.kp-pw-low{--ct:#B4560F;--fill:#FFB070;--p1:#FFE2CB;--p2:#F2843A}.kp-pw-crit{--ct:#C0185A;--fill:#FF7AB6;--p1:#FFD3E6;--p2:#E8407F}
html[data-kumo-theme=dark] .kp-pw{--ct:#3FD07A}html[data-kumo-theme=dark] .kp-pw-mid{--ct:#FFC531}html[data-kumo-theme=dark] .kp-pw-low{--ct:#FF9A4D}html[data-kumo-theme=dark] .kp-pw-crit{--ct:#FF7AB6}
.kp-pw-pic{box-sizing:border-box;flex:none;width:70px;height:70px;border:3px solid #fff;border-radius:19px;background:linear-gradient(140deg,var(--p1),var(--p2));transform:rotate(-8deg);display:grid;place-items:center;box-shadow:0 0 0 1.5px #D9D0F0,0 4px 10px rgba(20,10,50,.2)}
html[data-kumo-theme=dark] .kp-pw-pic{box-shadow:0 4px 10px rgba(20,10,50,.35)}
.kp-pw-ms{display:block}.kp-pw-fill{fill:var(--fill)}.kp-pw-face{transform-box:fill-box;transform-origin:center}
/* Immobile au repos, comme le dé et le chat : elle se balance et cligne des yeux une fois sélectionnée. */
.kp-pw.gpfocus .kp-pw-pic{animation:kp-pw-bob 4.5s ease-in-out infinite}.kp-pw.gpfocus .kp-pw-face{animation:kp-pw-blink 5s infinite}
@keyframes kp-pw-bob{50%{transform:rotate(-5deg) translateY(-1.5px)}}
@keyframes kp-pw-blink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
.kp-pw-r{flex:1;min-width:0;margin-left:14px;display:flex;flex-direction:column;gap:9px}
.kp-pw-t{display:flex;align-items:baseline;gap:8px;white-space:nowrap}
.kp-pw-t>b{font:700 32px/34px "Kumo Fredoka",sans-serif;color:var(--ct);font-variant-numeric:tabular-nums}
.kp-pw-t>span{display:flex;align-items:center;gap:3px;min-width:0;font:600 18px/24px "Kumo Fredoka",sans-serif;color:var(--ink)}
.kp-pw-c{display:flex;flex-wrap:wrap;gap:7px;height:26px;overflow:hidden}
.kp-pw-c>i{box-sizing:border-box;display:flex;align-items:center;gap:5px;height:26px;padding:0 9px;border-radius:99px;background:#EEE8FF;color:var(--ink);font:800 13px/26px "Kumo Nunito",sans-serif;white-space:nowrap}
html[data-kumo-theme=dark] .kp-pw-c>i{background:#332A5E}
/* Joueurs J1 à J4 (maquette AZ1) : case pleine et quatre petits carrés de charge si la manette est là. */
.kp-pw-sep{flex:none;width:2px;height:69px;border-radius:2px;margin:0 13px;background:#DDD3F7}
.kp-pw-js{flex:none;display:grid;grid-template-columns:37px 37px;grid-auto-rows:34px;gap:5px}
.kp-pw-j{border-radius:10px;background:#EEE8FF;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;--ov:#CDBFF5;--lv:#1FA65A}
.kp-pw-l2{--lv:#E09A00}.kp-pw-l1{--lv:#E8407F}
.kp-pw-j>b{font:700 15px/15px "Kumo Fredoka",sans-serif;color:var(--ink)}
.kp-pw-j>span{display:flex;gap:2.5px}.kp-pw-j i{width:5px;height:5px;border-radius:1.5px;background:var(--ov)}.kp-pw-j .kp-pw-x{background:var(--lv)}
.kp-pw-j.kp-pw-off{background:none;box-shadow:inset 0 0 0 2px #EEE8FF}.kp-pw-off>b{color:var(--muted);opacity:.55}
html[data-kumo-theme=dark] .kp-pw-sep{background:#3D3368}html[data-kumo-theme=dark] .kp-pw-j{background:#332A5E;--ov:#574A8F;--lv:#3FD07A}
html[data-kumo-theme=dark] .kp-pw-l2{--lv:#FFC531}html[data-kumo-theme=dark] .kp-pw-l1{--lv:#FF7AB6}
html[data-kumo-theme=dark] .kp-pw-j.kp-pw-off{background:none;box-shadow:inset 0 0 0 2px #332A5E}
.kp-pw-g{display:block;max-width:130px;overflow:hidden;text-overflow:ellipsis}
.kp-pw-k{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:9px 10px;padding:9px 12px}
.kp-pw-o{box-sizing:border-box;min-width:0;display:flex;align-items:center;gap:9px;padding:0 10px 0 5px;border-radius:12px;background:#F4F0FF;color:var(--ink);white-space:nowrap;cursor:pointer;transition:box-shadow .18s}
html[data-kumo-theme=dark] .kp-pw-o{background:#1A1534}
.kp-pw-o.gpfocus{box-shadow:0 0 0 3px var(--k-focus-ring),0 0 0 6px #CFC0FF}
html[data-kumo-theme=dark] .kp-pw-o.gpfocus{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--k-focus-ring)}
.kp-pw-o>u{text-decoration:none;width:27px;height:27px;border-radius:8px;display:grid;place-items:center;flex:none;color:#1B1433;background:#B9A2FF}
.kp-pw-min>u{background:#FFC531}.kp-pw-lim>u{background:#4FD98A}.kp-pw-eco>u{background:#43C6F0}
.kp-pw-o>b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font:600 15.5px/20px "Kumo Fredoka",sans-serif}
.kp-pw-o>small{flex:none;display:flex;font:800 14px/20px "Kumo Nunito",sans-serif;color:var(--muted)}
.kp-pw-o.kp-pw-ask,html[data-kumo-theme=dark] .kp-pw-o.kp-pw-ask{background:#B9A2FF;color:#1B1433}.kp-pw-ask>u{background:#1B1433;color:#B9A2FF}.kp-pw-ask>small{color:#1B1433}
.kp-pw-on>small{margin-right:-4px;padding:0 9px;border-radius:99px;background:#3FD07A;color:#0F2F1D}
/* Petite TV (1280 × 720) : la tuile est plus basse. */
@container (max-height:94px){.kp-pw-pic{width:58px;height:58px;border-radius:16px}.kp-pw-ms{width:48px;height:48px}.kp-pw-r{gap:6px}.kp-pw-t>b{font-size:28px;line-height:30px}.kp-pw-c,.kp-pw-c>i{height:24px;line-height:24px}.kp-pw-sep{height:56px}.kp-pw-js{grid-auto-rows:27px;gap:4px 5px}.kp-pw-j{gap:2px;border-radius:8px}.kp-pw-j>b{font-size:13px;line-height:13px}
.kp-pw-k{gap:8px 10px;padding:7px 12px}.kp-pw-o{gap:8px;padding-left:4px;border-radius:10px}.kp-pw-o>u{width:22px;height:22px;border-radius:7px}.kp-pw-o>u svg{width:17px;height:17px}}
/* Pastille « Nouveau patch » en bas de la jaquette, entre la compatibilité et la boutique. */
.kp-patch{position:absolute;top:0;right:0;z-index:2;width:44px;height:44px;background:#E8407F;clip-path:polygon(0 0,100% 0,100% 100%);color:#fff}
.kp-patch svg{position:absolute;top:6px;right:6px}
/* Encadré « Nouveautés » de la fiche d'un jeu. */
.kp-missing{display:flex;align-items:flex-start;gap:20px;padding:22px 26px;background:#FFE8EF;border:3px solid #F25F8B;color:#4A1630}
.kp-missing-ic{width:52px;height:52px;flex:none;border-radius:50%;background:#F25F8B;display:flex;align-items:center;justify-content:center}
.kp-missing-txt{display:flex;flex-direction:column;gap:7px;min-width:0;flex:1;font-size:15px}
.kp-missing-txt b{font-size:24px}
.kp-missing-path{font-family:ui-monospace,"DejaVu Sans Mono",monospace;font-size:14px;padding:7px 12px;border-radius:12px;background:rgba(74,22,48,.08);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-missing-ok{background:rgba(63,208,122,.18);color:#145A32}
.kp-missing-msg{font-size:14px;color:#B0244F}
.kp-missing-act{display:flex;flex-direction:column;gap:10px;flex:none}
html[data-kumo-theme=dark] .kp-missing{background:#3A1730;color:#fff;border-color:#F25F8B}
html[data-kumo-theme=dark] .kp-missing-path{background:rgba(0,0,0,.3);color:#FFC6D8}
html[data-kumo-theme=dark] .kp-missing-ok{background:rgba(63,208,122,.16);color:#9FF0BF}
html[data-kumo-theme=dark] .kp-missing-msg{color:#FF9DBA}
.kp-tab.kp-off,.kp-pplay.kp-off{background:#DCD6EA;color:#7D7495}
html[data-kumo-theme=dark] :is(.kp-tab.kp-off,.kp-pplay.kp-off){background:#3A3156;color:rgba(255,255,255,.55)}
.kp-portable .kp-missing{flex:1;min-height:0;gap:14px;padding:14px 16px;border-radius:22px}
.kp-portable .kp-missing-ic{width:38px;height:38px}
.kp-portable .kp-missing-txt{gap:5px;font-size:12.5px}
.kp-portable .kp-missing-txt b{font-size:18px}
.kp-portable .kp-missing-path{font-size:11.5px;padding:5px 9px;border-radius:9px}
@media (prefers-reduced-motion: reduce){.kp-pw-pic,.kp-pw-face{animation:none!important}.kp-pw-side{transition:none!important}}
/* Reflet de lumière qui traverse la jaquette sélectionnée, une fois. Il a sa propre couche graphique
   (will-change) et ne bouge que par transform : la jaquette n'est pas redessinée pendant le passage. */
.kp-cover::after{content:"";position:absolute;top:-10%;bottom:-10%;left:0;width:60%;z-index:3;pointer-events:none;opacity:0;
  background:linear-gradient(105deg,transparent 0%,rgba(255,255,255,.12) 32%,rgba(255,255,255,.42) 50%,rgba(255,255,255,.12) 68%,transparent 100%);
  transform:translate3d(-110%,0,0);backface-visibility:hidden}
/* Pendant la sélection, la jaquette et son image ont leur propre couche : le zoom et le reflet ne redessinent rien. */
.kp-game.gpfocus .kp-cover,.kp-game.gpfocus .kp-cover img,.kp-game.gpfocus .kp-cover::after{will-change:transform}
.kp-game.gpfocus .kp-cover::after{animation:kp-shine .95s cubic-bezier(.4,0,.2,1) .1s 1 both}
@keyframes kp-shine{0%{opacity:1;transform:translate3d(-110%,0,0)}100%{opacity:1;transform:translate3d(190%,0,0)}}
/* Carte retournée (Accueil TV, maquette AN1) : les deux faces tournent chacune sur elle-même. Le dos est mesuré en
   largeurs de carte (cqw), pour garder les proportions de la maquette quelle que soit la télé. */
.kp-turn{position:relative;width:100%}
.kp-flipping .kp-turn{perspective:900px}
.kp-flipping .kp-cover{backface-visibility:hidden;transition:transform .55s cubic-bezier(.3,.9,.3,1)!important}
.kp-flipping.kp-flipped .kp-cover{transform:translateY(-2px) scale(1.025) rotateY(180deg)!important}
.kp-cb{position:absolute;inset:0;box-sizing:border-box;border:2px solid #fff;border-radius:16px;container-type:size;overflow:hidden;backface-visibility:hidden;will-change:transform;
  transform:translateY(-2px) scale(1.025) rotateY(-180deg);transition:transform .55s cubic-bezier(.3,.9,.3,1);
  background-image:radial-gradient(rgba(255,255,255,.10) 1.2px,transparent 1.4px),linear-gradient(160deg,#6C4CF1,#3B2597);background-size:14px 14px,100% 100%;
  box-shadow:0 0 0 2px #fff,0 0 0 5px var(--k-focus-ring),0 18px 32px rgba(123,92,255,.42)}
.kp-flipped .kp-cb{transform:translateY(-2px) scale(1.025)}
.kp-cb-in{position:absolute;inset:3.3cqw;box-sizing:border-box;border:1.5px solid rgba(255,255,255,.3);border-radius:10px;padding:1cqw 3.8cqw;display:flex;flex-direction:column;justify-content:center;gap:4.8cqw;color:#fff}
.kp-cb-cat{display:flex;flex-direction:column;gap:2.75cqw}
.kp-cb-t{display:flex;align-items:center;gap:3.9cqw;font:600 6.9cqw/8.3cqw "Kumo Fredoka",sans-serif;color:var(--cb);white-space:nowrap}
.kp-cb-t::after{content:"";flex:1;height:1.5px;border-radius:1px;background:rgba(255,255,255,.22)}
.kp-cb-row{display:flex;align-items:center;gap:3.3cqw;height:11cqw}
.kp-cb-row>i{width:11cqw;height:11cqw;border-radius:3.3cqw;background:var(--cb);color:#1B1433;display:flex;align-items:center;justify-content:center;flex:none}
.kp-cb-row>i svg{width:7.7cqw;height:7.7cqw}
.kp-cb-row>span{flex:1;min-width:0;font-family:"Kumo Nunito",sans-serif;font-weight:700;font-size:6.6cqw;line-height:11cqw;color:#DCD3FF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-cb-row>b{font:600 7.7cqw/11cqw "Kumo Fredoka",sans-serif;white-space:nowrap}
.kp-cb-sun{--cb:#FFC531}.kp-cb-pink{--cb:#FF9FC9}.kp-cb-mint{--cb:#7BE3A6}
/* Légende du bas : nouveaux repères. */
.kp-legend .kp-lg-store{box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.6)}
.kp-legend .kp-lg-store svg{width:9px;height:9px;fill:#fff;stroke:none}
.kp-legend .kp-lg-patch{border-radius:0;width:12px;height:12px;background:#E8407F;clip-path:polygon(0 0,100% 0,100% 100%)}
.kp-legend .kp-lg-tux{width:15px;border-radius:0}
.kp-legend .kp-lg-tux svg{flex:none;width:17px;height:17px;fill:#fff;stroke:none}

${NIGHT_CSS}
${GLYPH_CSS}
`;
