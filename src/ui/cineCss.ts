// Fiche « Cinéma » (maquette I1 de la planche) : styles TV, puis Portable (.kp-pcine).
// L'image du jeu reste sombre dans les deux thèmes (logo et boutons blancs dessus) :
// en Sombre elle se fond dans la page, en Clair c'est un grand bloc aux coins du bas arrondis.
const DOTS = "background-image:radial-gradient(rgba(255,255,255,.2) 1.6px,transparent 1.8px);background-size:14px 14px";
const FR = 'font-family:"Kumo Fredoka",sans-serif';
const EASE = "cubic-bezier(.2,.8,.2,1)";

export const CINE_CSS = `
.kp-cine{--cine-fade:rgba(26,20,54,.92)}
html[data-kumo-theme=dark] .kp-cine{--cine-fade:#15112A}
.kp-cine>:is(.kp-top,.kp-cine-zone,.kp-cine-tiles,.kp-card){position:relative;z-index:1}

/* Image du jeu, du haut de l'écran jusqu'aux tuiles */
.kp-cine-bg{position:absolute;left:0;right:0;top:0;height:calc(100vh - 276px);min-height:450px;z-index:0;overflow:hidden;pointer-events:none;
  background:#1A0F33;border-radius:0 0 32px 32px}
html[data-kumo-theme=dark] .kp-cine-bg{border-radius:0}
.kp-cine-bg>img,.kp-cine-none{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%;animation:kp-zoom 1.2s ${EASE} both}
.kp-cine-none{background:linear-gradient(150deg,#3B2A7A,#E36C8E 65%,#FFB37A)}
/* Pendant l'ouverture, l'image est agrandie (kp-zoom) dans sa propre couche : le bord de la découpe (overflow:hidden)
   laissait passer une rangée de pixels sous la zone, hors du dégradé sombre, en ligne claire entre les boutons et les
   tuiles. Un masque sur la zone entière découpe aussi cette couche ; le fond est celui de la page en Sombre. */
.kp-cine-bg{-webkit-mask-image:linear-gradient(180deg,#000 calc(100% - 2px),transparent);mask-image:linear-gradient(180deg,#000 calc(100% - 2px),transparent)}
html[data-kumo-theme=dark] .kp-cine-bg{background:#15112A}
.kp-cine-bg::after{content:"";position:absolute;inset:0;
  background:linear-gradient(90deg,rgba(20,15,46,.92) 0,rgba(20,15,46,.6) 34%,rgba(20,15,46,0) 60%),
    linear-gradient(180deg,rgba(20,15,46,.45) 0,rgba(20,15,46,0) 20%,rgba(20,15,46,0) 55%,var(--cine-fade) 100%)}

/* Console, boutique ou compatibilité Steam Deck : en haut à droite, avec son nom */
.kp-cine-mark{position:absolute;z-index:2;right:32px;top:66px;display:flex;align-items:center;gap:10px;padding:4px 4px 4px 15px;border-radius:999px;
  background:rgba(20,14,45,.66);border:1.5px solid rgba(255,255,255,.16);backdrop-filter:blur(8px);color:#fff;animation:kp-in .6s ${EASE} .25s both}
.kp-cine-mark-t{display:flex;flex-direction:column;line-height:1.12}
.kp-cine-mark-t b{${FR};font-weight:600;font-size:15px}
.kp-cine-mark-t span{display:flex;align-items:center;font-size:11px;color:#C9BEEA}
.kp-cine-mark-dot{width:8px;height:8px;flex:none;border-radius:50%;margin-right:5px}
.kp-cine-ring{position:relative;display:flex;flex:none}
.kp-cine-mark .kp-pcmark{box-shadow:0 0 0 2.5px #fff}
.kp-cine-badge{position:absolute;right:-3px;bottom:-3px;width:42%;height:42%;border-radius:50%;box-shadow:0 0 0 2.5px #1E1838;display:flex;align-items:center;justify-content:center}
.kp-cine-badge svg{width:70%;height:70%}
.kp-cine-deck{background:#8C84A8!important;color:#fff}

/* Logo, pastilles, actions : à gauche, posés en bas de l'image */
.kp-cine-zone{height:calc(100vh - 346px);min-height:320px;flex:none;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;
  gap:20px;padding:0 0 24px 24px}
.kp-cine-logo{display:block;max-width:min(560px,40vw);max-height:min(190px,24vh);width:auto;height:auto;object-fit:contain;object-position:left bottom;
  filter:drop-shadow(0 6px 14px rgba(0,0,0,.55));animation:kp-in .6s ${EASE} .2s both}
.kp-cine-logo.kp-logo-dark{filter:drop-shadow(0 0 1px rgba(238,234,251,.9)) drop-shadow(0 0 1px rgba(238,234,251,.9)) drop-shadow(0 6px 14px rgba(0,0,0,.5))}
.kp-cine-title{margin:0;max-width:56%;${FR};font-weight:700;font-size:64px;line-height:1.15;color:#fff;text-shadow:0 4px 14px rgba(0,0,0,.5);
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;animation:kp-in .6s ${EASE} .2s both}
.kp-cine-chips{display:flex;flex-wrap:wrap;gap:10px;max-width:calc(100% - 24px);margin-top:2px;animation:kp-in .6s ${EASE} .3s both}
.kp-cine-has-shots .kp-cine-chips{max-width:calc(100% - 380px)}
.kp-cine-chip{display:inline-flex;align-items:center;gap:9px;padding:4px 15px 4px 4px;border-radius:999px;background:rgba(20,14,45,.66);
  border:1.5px solid rgba(255,255,255,.16);backdrop-filter:blur(8px);color:#fff;font-weight:800;font-size:14.5px;line-height:20px;white-space:nowrap}
.kp-cine-chip-new{background:rgba(232,64,127,.88)}
.kp-cine-mi{width:28px;height:28px;flex:none;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px rgba(255,255,255,.35)}
.kp-ci-ink,.kp-ci-vio,.kp-ci-orange,.kp-ci-mint,.kp-ci-pink{display:flex}
.kp-ci-ink{color:#2A1F3D}.kp-ci-vio{color:#6A4FD8}.kp-ci-orange{color:#E8A11A}.kp-ci-mint{color:#1F8A4A}.kp-ci-pink{color:#E8407F}
.kp-cine-pdb{width:14px;height:14px;border-radius:50%;background:radial-gradient(circle at 35% 30%,var(--c1),var(--c2))}

.kp-cine-dock{display:flex;align-items:flex-start;gap:14px;padding:8px;margin:-8px;animation:kp-in .6s ${EASE} .35s both}
.kp-cine-play{height:64px;flex:none;display:inline-flex;align-items:center;gap:12px;padding:0 30px 0 11px;margin-right:12px;border-radius:999px;
  background:#3FD07A;color:#0F2E1C;${FR};font-weight:600;font-size:25px;box-shadow:0 8px 0 #1F8A4A;transition:transform .15s,box-shadow .15s}
.kp-cine-play.gpfocus{outline:3px solid #fff;outline-offset:3px;box-shadow:0 8px 0 #1F8A4A,0 0 0 7px rgba(123,92,255,.75),0 14px 26px rgba(123,92,255,.45);transform:scale(1.03)}
.kp-cine-pc{width:42px;height:42px;flex:none;border-radius:50%;background:#14101F;color:#7BE08F;display:flex;align-items:center;justify-content:center}
.kp-cine-play.kp-off{background:#3A3156;color:rgba(255,255,255,.6);box-shadow:0 8px 0 #241D3A}
.kp-cine-play.kp-off.gpfocus{box-shadow:0 8px 0 #241D3A,0 0 0 7px rgba(123,92,255,.75),0 14px 26px rgba(123,92,255,.45)}
.kp-cine-play.kp-off .kp-cine-pc{color:rgba(255,255,255,.5)}
.kp-cine-rb{display:flex;flex-direction:column;align-items:center;gap:8px;width:74px;flex:none}
.kp-cine-rb-c{width:64px;height:64px;border-radius:50%;background:rgba(35,29,61,.9);border:2px solid rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center;transition:transform .12s,box-shadow .15s,border-color .15s}
.kp-cine-rb-l{font-size:12.5px;line-height:16px;color:#D6D0EA;white-space:nowrap;text-shadow:0 1px 4px rgba(0,0,0,.6)}
.kp-cine-rb.gpfocus .kp-cine-rb-c{outline:none;border-color:#fff;box-shadow:0 0 0 4px var(--k-focus-ring),0 10px 22px rgba(123,92,255,.45);background:#2D2650;transform:scale(1.05)}
.kp-cine-rb.gpfocus .kp-cine-rb-l{color:#fff}
.kp-cine-rb-soft .kp-cine-rb-c{background:rgba(20,14,45,.6);border-style:dashed}
/* Favori (maquette T) : cœur gris, rose plein quand le jeu est dans les Favoris de Steam */
.kp-cine-fav.kp-on .kp-cine-rb-c{border-color:#FF5FA2;box-shadow:0 0 16px rgba(255,95,162,.55)}
.kp-cine-fav.kp-on .kp-cine-rb-l{color:#FF9CC8}
.kp-cine-fav.kp-on.gpfocus .kp-cine-rb-l{color:#fff}
.kp-cine-fav.kp-on.gpfocus .kp-cine-rb-c{border-color:#fff;box-shadow:0 0 0 4px var(--k-focus-ring),0 10px 22px rgba(123,92,255,.45)}
.kp-ci-star{color:#FFC531;display:flex}
.kp-cine-rb-soft .kp-cine-rb-l{color:#A99FC9}

/* Captures en éventail, sous la console */
.kp-cine-shots{position:absolute;right:8px;top:calc(50% - 150px);width:340px;height:210px;z-index:1;animation:kp-in .6s ${EASE} .3s both}
.kp-cine-fan img{position:absolute;width:200px;aspect-ratio:16/9;object-fit:cover;border-radius:12px;border:3px solid #fff;box-shadow:0 8px 20px rgba(0,0,0,.4);background:#231D3D}
.kp-cine-fan .f0{right:70px;top:10px;transform:rotate(-2deg);z-index:2}
.kp-cine-fan .f1{right:0;top:26px;transform:rotate(7deg);z-index:1}
.kp-cine-fan .f2{right:136px;top:30px;transform:rotate(-9deg)}
.kp-cine-shots-cap{position:absolute;right:100px;top:160px;z-index:3}
.kp-cine-shots.gpfocus .kp-cine-shots-cap{background:var(--k-focus-bg);border-color:#fff;box-shadow:0 0 0 3px var(--k-focus-ring)}
.kp-cine-shots.gpfocus .kp-cine-fan img{border-color:#fff;box-shadow:0 0 0 3px var(--k-focus-ring),0 10px 24px rgba(123,92,255,.45)}

/* Tuiles du bas */
.kp-cine-tiles{display:flex;gap:16px;height:172px;flex:none}
/* TV : tuiles centrées dans la place libre entre le bas de l'image et le pied de page (42 px) : 50 px en bas,
   mesuré pour un même écart au-dessus et en dessous. Avec la carte « fichier introuvable », plus de place libre :
   les marges retombent à 0. */
.kp-cine:not(.kp-pcine){padding-bottom:50px}
.kp-cine:not(.kp-pcine)>.kp-cine-tiles{margin-block:auto}
.kp-cine-tile{flex:1 1 0;min-width:0;border-radius:24px;border:4px solid #fff;box-shadow:0 8px 18px rgba(60,40,120,.16);padding:16px 18px;
  display:flex;flex-direction:column;justify-content:space-between;gap:8px;position:relative;overflow:hidden;${DOTS};transition:transform .15s,box-shadow .15s,border-color .15s}
html[data-kumo-theme=dark] .kp-cine-tile{border-color:#2D2650;box-shadow:0 8px 18px rgba(0,0,0,.3)}
.kp-cine-tile.gpfocus,html[data-kumo-theme=dark] .kp-cine-tile.gpfocus{outline:none;border-color:#fff;box-shadow:0 0 0 4px var(--k-focus-ring),0 14px 28px rgba(123,92,255,.42);transform:scale(1.012);transform-origin:50% 100%} /* grandit depuis le bas : couvre toujours sa place, le survol ne clignote plus */
.kp-cine-life{flex:1.3 1 0;justify-content:flex-start;gap:7px}
.kp-cine-about{flex:2.1 1 0;justify-content:flex-start;gap:10px}
.kp-cine-sun{background-color:#FFC531;color:#3A2600}.kp-cine-sky{background-color:#34C3EE;color:#08303D}.kp-cine-vio{background-color:#734DF2;color:#fff}
.kp-cine-card{background-color:#fff;background-image:none;color:var(--ink)}
html[data-kumo-theme=dark] .kp-cine-card{background-color:#231D3D}
.kp-cine-tl{display:flex;align-items:center;gap:10px;font-size:14px;font-weight:800;line-height:18px;min-width:0}
.kp-cine-ti{width:42px;height:42px;flex:none;border-radius:50%;background:rgba(255,255,255,.85);display:flex;align-items:center;justify-content:center}
.kp-cine-ti-lav{width:36px;height:36px;background:#B9A6FF;color:#241A55}
.kp-cine-ti-w{color:#5A3FD0;${FR};font-weight:700;font-size:20px}
/* Durée de vie (maquette K, option B, puis S-A) : le sigle IGDB en Fredoka dans le rond lavande */
.kp-cine-hltb-ic{${FR};font-weight:700;font-size:10px;letter-spacing:.02em;line-height:1;color:#2A1F5C}
.kp-pcine .kp-cine-hltb-ic{font-size:10px}
.kp-ci-green{display:flex;color:#1FA85A}
.kp-pads{display:inline-flex;gap:3px;margin-left:3px}
.kp-pcine .kp-pads{gap:2px}
.kp-pcine .kp-pads svg{width:13px;height:13px}
.kp-flag{flex:none;margin-left:6px;border-radius:2px;box-shadow:0 0 0 1px rgba(255,255,255,.4)}
.kp-flag-wor{box-shadow:none;border-radius:50%}
.kp-cine-ti-game{position:relative;padding:3px;box-sizing:border-box;background:#fff}
.kp-cine-ti-game img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.kp-cine-ti-badge{position:absolute;right:-5px;bottom:-4px;width:19px;height:19px;border-radius:50%;background:#6C4CF1;color:#fff;box-shadow:0 0 0 2.5px #fff;display:flex;align-items:center;justify-content:center}
.kp-cine-ti-badge .kp-cine-ss-ic{color:#fff}
.kp-pcine .kp-cine-ti-badge{width:15px;height:15px;right:-4px;bottom:-3px;box-shadow:0 0 0 2px #fff}
.kp-cine-ss-ic{${FR};font-weight:700;font-size:15px;letter-spacing:-.02em;line-height:1;color:#6C4CF1}
.kp-pcine .kp-cine-ss-ic{font-size:11.5px}
.kp-cine-tl2{display:flex;flex-direction:column;line-height:1.15;min-width:0}
.kp-cine-tl2 b{font-size:18px;font-weight:600}
.kp-cine-tl2 span{font-size:11.5px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-cine-v{${FR};font-weight:700;font-size:44px;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-bottom:.2em;margin-bottom:-.2em} /* place pour les jambages (y, j, g) */
.kp-cine-v2{font-size:28px;line-height:1.05}
.kp-cine-vv{display:flex;flex-direction:column;min-width:0}
.kp-cine-vv>span{font-size:13px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-cine-hl{display:flex;justify-content:space-between;align-items:center;padding:3px 12px;border-radius:999px;font-size:14px;line-height:20px}
.kp-cine-hl b{font-size:15px}
.kp-hl-a{background:#FFF1C7;color:#7A5200}.kp-hl-b{background:#DDF4FC;color:#0B5A73}.kp-hl-c{background:#EFEAFF;color:#4B2FD6}
html[data-kumo-theme=dark] .kp-hl-a{background:#3E3320;color:#FFD15A}
html[data-kumo-theme=dark] .kp-hl-b{background:#1E3346;color:#7FDBFF}
html[data-kumo-theme=dark] .kp-hl-c{background:#30264F;color:#C9B8FF}
.kp-cine-wait{font-size:13px;opacity:.7}
.kp-cine-hltb{display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* Nom trop long (Marquee) : défilement en boucle, bords fondus ; sans animation (réglage du système), points de suspension. */
.kp-mq{display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* La règle « .kp-cine-tl2 span » (opacité .75) touchait aussi les span internes : 0,75³ ≈ 0,42, presque illisible. */
.kp-cine-tl2 .kp-mq span{opacity:1;overflow:visible;text-overflow:clip}
/* Portable : le nom ne passe plus sous la flèche › de la tuile ; durées, la dernière se coupe avec « … ». */
.kp-pcine .kp-cine-life .kp-cine-tl2{padding-right:22px}
.kp-pcine .kp-cine-hls>span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis}
/* Portable · fichier introuvable : la carte tient au-dessus du pied de page. */
.kp-pcine:has(.kp-missing){overflow-y:auto}
.kp-pcine .kp-missing-txt b{font-size:15px;line-height:18px}
.kp-pcine .kp-missing-act{flex-direction:row;align-self:center}
.kp-pcine .kp-missing .kp-tab{height:36px;font-size:14px}
.kp-pcine>.kp-missing{padding:8px 12px}
.kp-mq-dup{display:none}
.kp-mq.kp-mq-on{text-overflow:clip;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 6px,#000 calc(100% - 14px),transparent);mask-image:linear-gradient(90deg,transparent 0,#000 6px,#000 calc(100% - 14px),transparent)}
.kp-mq.kp-mq-on .kp-mq-in{display:inline-block;animation:kp-marquee var(--kp-dur,8s) linear 1.5s infinite}
.kp-mq.kp-mq-on .kp-mq-dup{display:inline;padding-left:40px}
@media (prefers-reduced-motion: reduce){.kp-mq.kp-mq-on{text-overflow:ellipsis;-webkit-mask-image:none;mask-image:none}.kp-mq.kp-mq-on .kp-mq-dup{display:none}}
.kp-cine-go{position:absolute;right:14px;top:14px;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:rgba(108,76,241,.14);color:#4B2FD6;opacity:.78;transition:opacity .15s}
html[data-kumo-theme=dark] .kp-cine-go{background:rgba(185,166,255,.18);color:#D9CCFF}
.kp-cine-vio .kp-cine-go{background:rgba(255,255,255,.22);color:#fff}
.kp-cine-tile.gpfocus .kp-cine-go{opacity:0}
.kp-cine-hint{position:absolute;right:14px;top:14px;font-size:11px;line-height:16px;padding:2px 9px;border-radius:999px;background:#EFEAFF;color:#4B2FD6;opacity:0;transition:opacity .15s;pointer-events:none}
html[data-kumo-theme=dark] .kp-cine-hint{background:#33295F;color:#D9CCFF}
.kp-cine-vio .kp-cine-hint,html[data-kumo-theme=dark] .kp-cine-vio .kp-cine-hint{background:rgba(255,255,255,.92);color:#4B2FD6}
.kp-cine-tile.gpfocus .kp-cine-hint{opacity:1}
.kp-cine-txt{font-size:14.5px;line-height:1.45;color:rgba(255,255,255,.94);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.kp-cine-txt2{-webkit-line-clamp:2}
.kp-cine-rev{display:flex;gap:16px;font-size:12.5px;margin-top:auto}
.kp-cine-rev span{display:flex;align-items:center;gap:6px}
.kp-cine-rev i{width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.75)}
.kp-cine>.kp-missing{margin-top:4px}

/* ---------- Portable ---------- */
.kp-pcine .kp-cine-bg{height:300px;min-height:0;border-radius:0 0 22px 22px}
html[data-kumo-theme=dark] .kp-pcine .kp-cine-bg{border-radius:0}
.kp-page.kp-pcine>.kp-pband{z-index:3}
.kp-pcine .kp-cine-mark{top:52px;right:12px;gap:7px;padding:3px 3px 3px 10px}
.kp-pcine .kp-cine-mark-t b{font-size:11px}
.kp-pcine .kp-cine-mark-t span{font-size:10px}
.kp-pcine .kp-cine-mark-dot{width:6px;height:6px;margin-right:4px}
.kp-pcine .kp-cine-mark .kp-pcmark{box-shadow:0 0 0 2px #fff}
.kp-pcine .kp-cine-badge{right:-2px;bottom:-2px;box-shadow:0 0 0 2px #1E1838}
.kp-pcine .kp-cine-zone{position:relative;z-index:1;height:252px;min-height:0;gap:9px;padding:0 12px 14px 22px}
.kp-pcine .kp-cine-logo{max-width:340px;max-height:92px}
.kp-pcine .kp-cine-title{font-size:32px;max-width:58%}
.kp-pcine .kp-cine-chips{gap:6px;max-width:100%;margin-top:1px}
.kp-pcine .kp-cine-has-shots .kp-cine-chips{max-width:calc(100% - 250px)}
.kp-pcine .kp-cine-chip{gap:6px;padding:3px 10px 3px 3px;font-size:11px;line-height:15px}
.kp-pcine .kp-cine-mi{width:20px;height:20px;box-shadow:0 0 0 1.5px rgba(255,255,255,.35)}
.kp-pcine .kp-cine-mi svg{width:12px;height:12px}
.kp-pcine .kp-cine-pdb{width:10px;height:10px}
.kp-pcine .kp-cine-dock{gap:6px;padding:6px;margin:-6px}
.kp-pcine .kp-cine-play{height:42px;padding:0 18px 0 7px;margin-right:8px;gap:8px;font-size:17px;box-shadow:0 5px 0 #1F8A4A}
.kp-pcine .kp-cine-play.gpfocus{outline-width:2.5px;outline-offset:2px;box-shadow:0 5px 0 #1F8A4A,0 0 0 5px rgba(123,92,255,.75),0 10px 20px rgba(123,92,255,.45)}
.kp-pcine .kp-cine-play.kp-off{box-shadow:0 5px 0 #241D3A}
.kp-pcine .kp-cine-play.kp-off.gpfocus{box-shadow:0 5px 0 #241D3A,0 0 0 5px rgba(123,92,255,.75),0 10px 20px rgba(123,92,255,.45)}
.kp-pcine .kp-cine-pc{width:28px;height:28px}
.kp-pcine .kp-cine-rb{width:60px;gap:4px}
.kp-pcine .kp-cine-rb-c{width:40px;height:40px}
.kp-pcine .kp-cine-rb.gpfocus .kp-cine-rb-c{box-shadow:0 0 0 3px var(--k-focus-ring),0 8px 16px rgba(123,92,255,.45)}
.kp-pcine .kp-cine-rb-l{font-size:10px;line-height:13px}
.kp-pcine .kp-cine-shots{right:16px;top:62px;width:226px;height:132px}
.kp-pcine .kp-cine-fan img{width:132px;border-width:2px;border-radius:9px}
.kp-pcine .kp-cine-fan .f0{right:46px;top:6px}
.kp-pcine .kp-cine-fan .f1{right:0;top:16px}
.kp-pcine .kp-cine-fan .f2{right:90px;top:20px}
.kp-pcine .kp-cine-shots-cap{right:62px;top:100px}
.kp-pcine .kp-cine-tiles{height:68px;gap:10px;margin:12px 12px 0}
.kp-pcine .kp-cine-tile{border-width:0;border-radius:16px;box-shadow:0 4px 12px rgba(60,40,120,.12);background-size:11px 11px;padding:0 12px}
html[data-kumo-theme=dark] .kp-pcine .kp-cine-tile{box-shadow:none}
.kp-pcine .kp-cine-tile.gpfocus,html[data-kumo-theme=dark] .kp-pcine .kp-cine-tile.gpfocus{box-shadow:0 0 0 2.5px #fff,0 0 0 5.5px var(--k-focus-ring),0 10px 20px rgba(123,92,255,.4)}
.kp-pcine .kp-cine-card{border:2px solid var(--pv-edge);background-color:var(--pv-card)}
.kp-pcine :is(.kp-cine-stat,.kp-cine-life){display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:9px;align-content:center;font-size:10.5px;line-height:14px}
.kp-pcine :is(.kp-cine-stat,.kp-cine-life,.kp-cine-about) .kp-cine-tl{display:contents}
.kp-pcine .kp-cine-ti{grid-row:1/3;width:32px;height:32px}
.kp-pcine .kp-cine-v{font-size:22px;line-height:26px}
.kp-pcine .kp-cine-v2{font-size:17px;line-height:22px}
.kp-pcine .kp-cine-life{flex:1.25 1 0}
.kp-pcine .kp-cine-tl2{flex-direction:row;align-items:baseline;gap:5px}
.kp-pcine .kp-cine-tl2 b{font-size:12px}
/* Portable : titre et nom IGDB sur une ligne ; le titre ne se coupe jamais, le nom prend la place qui reste (et défile). */
.kp-pcine .kp-cine-tl2 b{flex:none;white-space:nowrap}
.kp-pcine .kp-cine-tl2>.kp-mq{flex:1 1 0;min-width:0;align-self:center}
.kp-pcine .kp-cine-tl2 span{font-size:10px}
.kp-pcine .kp-cine-hls{display:flex;gap:7px;font-size:11px;line-height:16px;white-space:nowrap;overflow:hidden}
.kp-pcine .kp-cine-hls span{background:none!important}
.kp-pcine .kp-cine-hls b{${FR};font-weight:700;font-size:12px;margin-right:3px}
.kp-pcine .kp-cine-wait{font-size:10.5px}
.kp-pcine .kp-cine-go{top:7px;right:8px;width:18px;height:18px}
.kp-pcine .kp-cine-go svg{width:12px;height:12px}
.kp-pcine .kp-cine-hint{top:6px;right:8px;font-size:10px;line-height:13px;padding:1px 7px}
.kp-pcine .kp-cine-about{flex:none;margin:10px 12px 0;height:84px;display:grid;grid-template-columns:auto minmax(0,1fr);grid-auto-rows:auto;column-gap:12px;row-gap:2px;
  align-content:center;padding:8px 14px}
.kp-pcine .kp-cine-about .kp-cine-ti{grid-row:1/4;width:34px;height:34px;font-size:17px}
.kp-pcine .kp-cine-txt{font-size:11px;line-height:1.38;-webkit-line-clamp:2}
.kp-pcine .kp-cine-rev{gap:12px;font-size:10.5px;margin-top:1px}
.kp-pcine .kp-cine-rev i{width:8px;height:8px}
.kp-pcine>.kp-missing{margin:10px 12px 0;padding:10px 14px;gap:12px}

/* ---------- Style Cinéma (façon Plex — juste milieu gaming) ---------- */
html[data-kumo-style=cinema] .kp-cine{background:#0A0C18!important}
html[data-kumo-style=cinema] .kp-cine:not(.kp-pcine){height:100vh;padding-bottom:54px;gap:14px}
html[data-kumo-style=cinema] .kp-cine-bg{height:100vh!important;border-radius:0!important;-webkit-mask-image:none!important;mask-image:none!important;background:#0A0C18!important}
html[data-kumo-style=cinema] .kp-cine-bg::after{background:
  linear-gradient(90deg,rgba(10,12,24,.95) 0%,rgba(10,12,24,.80) 38%,rgba(10,12,24,.22) 68%,rgba(10,12,24,.06) 100%),
  linear-gradient(180deg,rgba(10,12,24,.72) 0%,rgba(10,12,24,0) 18%,rgba(10,12,24,0) 60%,rgba(10,12,24,.95) 100%)!important}
html[data-kumo-style=cinema] .kp-cine-mark{background:rgba(14,17,30,.62);border:1px solid rgba(255,255,255,.15);backdrop-filter:blur(16px)}
html[data-kumo-style=cinema] .kp-cine:not(.kp-pcine) .kp-cine-zone{height:auto;flex:1 1 0;min-height:260px;gap:12px;padding:0 0 8px 24px}
html[data-kumo-style=cinema] .kp-cine:not(.kp-pcine) .kp-cine-logo{max-height:min(165px,20vh)}
html[data-kumo-style=cinema] .kp-cine-chip:not(.kp-cine-chip-new){background:rgba(14,17,30,.56);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(14px);font-size:13.5px}
html[data-kumo-style=cinema] .kp-cine-play:not(.kp-off){height:58px;background:linear-gradient(135deg,#2EE07A,#16A358);color:#062112;box-shadow:0 10px 26px rgba(34,211,116,.34)}
html[data-kumo-style=cinema] .kp-cine-play:not(.kp-off).gpfocus{box-shadow:0 0 0 3px #fff,0 0 24px rgba(139,92,246,.75),0 12px 28px rgba(34,211,116,.4)}
html[data-kumo-style=cinema] .kp-cine-play.kp-off{height:58px;background:rgba(42,36,68,.78);color:rgba(255,255,255,.55);box-shadow:none;border:1.5px solid rgba(255,255,255,.12)}
html[data-kumo-style=cinema] .kp-cine-rb-c{width:56px;height:56px;background:rgba(16,19,34,.58);border:1.5px solid rgba(255,255,255,.16);backdrop-filter:blur(16px)}
html[data-kumo-style=cinema] .kp-cine-rb.gpfocus .kp-cine-rb-c{background:rgba(108,76,241,.45);border-color:#fff;box-shadow:0 0 0 3px rgba(139,92,246,.75),0 10px 22px rgba(0,0,0,.5)}
/* Captures alignées en bas à droite avec le dock et le synopsis */
html[data-kumo-style=cinema] .kp-cine:not(.kp-pcine) .kp-cine-shots{top:auto;bottom:10px}
html[data-kumo-style=cinema] .kp-cine:not(.kp-pcine) .kp-cine-has-shots .kp-plex-syn{max-width:min(640px,calc(100% - 380px))}
/* Synopsis direct façon Plex (strictement scopé sous data-kumo-style=cinema) */
html[data-kumo-style=cinema] .kp-plex-syn{max-width:min(640px,56vw);display:flex;flex-direction:column;gap:4px;padding:10px 14px;margin:-4px 0 0 -14px;border-radius:16px;
  border:1.5px solid transparent;text-align:left;cursor:pointer;transition:background .15s,border-color .15s,box-shadow .15s;animation:kp-in .6s ${EASE} .38s both}
html[data-kumo-style=cinema] .kp-plex-syn-t{font-size:14.5px;line-height:1.45;font-weight:700;color:rgba(242,240,250,.88);text-shadow:0 1px 8px rgba(0,0,0,.85);
  display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
html[data-kumo-style=cinema] .kp-plex-syn-m{${FR};font-size:11.5px;font-weight:600;color:rgba(199,184,255,.82)}
html[data-kumo-style=cinema] .kp-plex-syn.gpfocus{background:rgba(16,19,34,.74);backdrop-filter:blur(16px);border-color:#fff;box-shadow:0 0 0 3px rgba(139,92,246,.75),0 10px 24px rgba(0,0,0,.45)}
html[data-kumo-style=cinema] .kp-plex-syn.gpfocus .kp-plex-syn-t,html[data-kumo-style=cinema] .kp-plex-syn.gpfocus .kp-plex-syn-m{color:#fff}
/* Ruban bas gaming en verre dépoli (remplace les grosses tuiles opaques jaune/cyan/violette) */
html[data-kumo-style=cinema] .kp-cine:not(.kp-pcine)>.kp-cine-tiles{height:108px;gap:12px;margin-block:0;flex:none}
html[data-kumo-style=cinema] .kp-cine-tile{background:rgba(14,17,30,.64)!important;background-image:none!important;backdrop-filter:blur(18px);
  border:1.5px solid rgba(255,255,255,.12)!important;border-radius:20px;box-shadow:0 10px 26px rgba(0,0,0,.35)!important;color:#F2F0FA!important;padding:12px 16px;gap:4px}
html[data-kumo-style=cinema] .kp-cine-tile.gpfocus{background:rgba(24,28,50,.84)!important;border-color:#fff!important;box-shadow:0 0 0 3px rgba(139,92,246,.75),0 14px 28px rgba(0,0,0,.55)!important}
html[data-kumo-style=cinema] .kp-cine-ti{width:34px;height:34px;background:rgba(255,255,255,.10);color:#F2F0FA}
html[data-kumo-style=cinema] .kp-cine-sun .kp-cine-ti{color:#FFC531}
html[data-kumo-style=cinema] .kp-cine-sky .kp-cine-ti{color:#38BDF8}
html[data-kumo-style=cinema] .kp-cine-ti-lav{background:rgba(167,139,250,.22);color:#C4B5FD}
html[data-kumo-style=cinema] .kp-cine-hltb-ic{color:#C4B5FD}
html[data-kumo-style=cinema] .kp-cine-v{font-size:25px;line-height:29px;color:#fff}
html[data-kumo-style=cinema] .kp-cine-v2{font-size:21px;line-height:25px}
html[data-kumo-style=cinema] .kp-cine-vv>span{color:rgba(220,215,245,.65)}
html[data-kumo-style=cinema] .kp-cine-tl2>span{color:rgba(220,215,245,.62)}
/* Durée de vie TV : les 3 durées sur une rangée horizontale (aucun rognage dans 108 px) */
html[data-kumo-style=cinema] .kp-cine:not(.kp-pcine) .kp-cine-life{flex:1.6 1 0;flex-direction:row;flex-wrap:wrap;align-content:space-between;align-items:center;column-gap:8px;row-gap:6px}
html[data-kumo-style=cinema] .kp-cine:not(.kp-pcine) .kp-cine-life>:is(.kp-cine-tl,.kp-cine-wait){flex:1 0 100%}
html[data-kumo-style=cinema] .kp-cine:not(.kp-pcine) .kp-cine-life>.kp-cine-hl{flex:1 1 0;min-width:0;padding:4px 10px;gap:6px;line-height:18px;background:rgba(255,255,255,.07)!important;color:#E6E2F8!important;font-size:12.5px}
html[data-kumo-style=cinema] .kp-cine-hl b{color:#fff}
/* Portable Cinéma */
html[data-kumo-style=cinema] .kp-pcine .kp-cine-zone{height:auto;flex:1 1 0;min-height:0;gap:7px;padding:0 14px 8px}
html[data-kumo-style=cinema] .kp-pcine .kp-cine-shots{top:auto;bottom:8px}
html[data-kumo-style=cinema] .kp-pcine .kp-plex-syn{max-width:74vw;padding:6px 10px;margin:-2px 0 0 -10px;border-radius:12px}
html[data-kumo-style=cinema] .kp-pcine .kp-cine-has-shots .kp-plex-syn{max-width:calc(100% - 260px)}
html[data-kumo-style=cinema] .kp-pcine .kp-plex-syn-t{font-size:11.5px;line-height:1.35;-webkit-line-clamp:2}
html[data-kumo-style=cinema] .kp-pcine .kp-plex-syn-m{font-size:10px}
html[data-kumo-style=cinema] .kp-pcine .kp-cine-tiles{height:72px;margin:0 12px 6px;flex:none}
html[data-kumo-style=cinema] .kp-pcine .kp-cine-tile{padding:8px 11px;border-radius:15px}
html[data-kumo-style=cinema] .kp-pcine .kp-cine-life{column-gap:9px;row-gap:2px}
html[data-kumo-style=cinema] .kp-pcine .kp-hl-a{color:#FFD15A}
html[data-kumo-style=cinema] .kp-pcine .kp-hl-b{color:#7FDBFF}
html[data-kumo-style=cinema] .kp-pcine .kp-hl-c{color:#C9B8FF}
html[data-kumo-style=cinema] .kp-pcine .kp-cine-v{font-size:17px;line-height:20px}
html[data-kumo-style=cinema] .kp-pcine .kp-cine-v2{font-size:14px;line-height:17px}
`;
