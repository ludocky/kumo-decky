// Menus de Steam (Marche/arrêt, menu « Options » d'un jeu…) aux couleurs de Kumo, en Clair comme en Sombre.
// Les classes viennent de Decky (elles changent à chaque mise à jour de Steam). Les actions connues
// du menu Marche/arrêt reçoivent une icône, reconnue d'après leur libellé en français ou en anglais.
import { focusRingClasses, gamepadContextMenuClasses } from "@decky/ui";
import { getGlyphStyle } from "./ui/glyphs";
import { IconId, iconSvg, PAD_COLORS } from "./ui/iconset";
import { decoratePower, powerCss } from "./powerMenu";

/* eslint-disable @typescript-eslint/no-explicit-any */
const C: any = gamepadContextMenuClasses ?? {};
const RING: string | undefined = (focusRingClasses as any)?.FocusRing;
const sel = (k: string) => (C[k] ? `.${C[k]}` : null);

export function menuCss(): string {
  const box = sel("BasicContextMenuContainer"), item = sel("contextMenuItem"), sep = sel("ContextMenuSeparator"), head = sel("BasicContextMenuHeader"), focused = sel("Focused");
  if (!box || !item) return "";
  const foc = [focused ? `${item}${focused}` : "", `${item}.gpfocus`, `${item}:hover`].filter(Boolean).join(",");
  return `
:root{--kmn-card:#FFFFFF;--kmn-line:#E4DDF5;--kmn-ink:#2A1F3D;--kmn-muted:#7A7092;--kmn-ic:#8A7FB0;--kmn-fbg:var(--k-focus-bg,#4B2FD6);--kmn-fink:#FFFFFF;--kmn-fic:#FFFFFF}
html[data-kumo-theme=dark]{--kmn-card:#231D3D;--kmn-line:#3A3160;--kmn-ink:#E2DCF5;--kmn-muted:#A9A1C6;--kmn-ic:#A9A1C6;--kmn-fbg:var(--k-focus-bg,#6C4CF1);--kmn-fink:#FFFFFF;--kmn-fic:#FFFFFF}
${box}{display:flex!important;flex-direction:column!important;align-items:stretch!important;background:var(--kmn-card)!important;border:3px solid var(--kmn-line)!important;border-radius:28px!important;padding:12px!important;box-sizing:border-box;min-width:min(400px,calc(100vw - 24px));
  box-shadow:0 22px 56px rgba(0,0,0,.5)!important;overflow:hidden}
${box} > *{background:transparent!important;width:100%!important;max-width:none!important;box-sizing:border-box}
${item}{display:flex!important;align-items:center;gap:12px;min-height:43px;height:auto!important;margin:1px 0!important;padding:0 16px!important;border-radius:999px!important;border:none!important;
  background:transparent!important;color:var(--kmn-ink)!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:17px!important;box-shadow:none!important}
${item} .kmn-ic{flex:none;display:flex;width:20px;height:20px;color:var(--kmn-ic)}
${item} .kmn-ic svg{width:100%;height:100%}
${foc}{background:var(--kmn-fbg)!important;color:var(--kmn-fink)!important}
${[focused ? `${item}${focused} .kmn-ic` : "", `${item}.gpfocus .kmn-ic`, `${item}:hover .kmn-ic`].filter(Boolean).join(",")}{color:var(--kmn-fic)}
/* Quitter vers le bureau (Basculer vers le bureau, ou Quitter le mode Big Picture) : en rouge quand on le sélectionne */
${["desktop", "exitbp"].flatMap((k) => [focused ? `${item}${focused}[data-kmn=${k}]` : "", `${item}.gpfocus[data-kmn=${k}]`, `${item}[data-kmn=${k}]:hover`]).filter(Boolean).join(",")}{background:#E5484D!important;color:#fff!important}
${["desktop", "exitbp"].flatMap((k) => [focused ? `${item}${focused}[data-kmn=${k}] .kmn-ic` : "", `${item}.gpfocus[data-kmn=${k}] .kmn-ic`, `${item}[data-kmn=${k}]:hover .kmn-ic`]).filter(Boolean).join(",")}{color:#fff}
${item}[data-kmn=cancel]:not(.gpfocus${focused ? `):not(${focused}` : ""}):not(:hover){color:var(--kmn-muted)!important}
${sep ? `${sep}{height:1.5px!important;background:var(--kmn-line)!important;margin:7px 14px!important;border:none!important}` : ""}
${item} .SVGIcon_DownArrowContextMenu,${item} .SVGIcon_DownArrowContextMenu *{color:var(--kmn-ic)!important}
${head ? `${head}[data-kmn-hidden]{visibility:hidden}` : ""}
.kmn-head{display:flex;align-items:center;gap:11px;padding:4px 8px 12px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:21px;color:var(--kmn-ink)}
/* Fenêtres de confirmation de Steam (passage au bureau, etc.) : même carte que les menus Kumo. */
.GenericConfirmDialog{background:var(--kmn-card)!important;border:3px solid var(--kmn-line)!important;border-radius:28px!important;box-shadow:0 22px 56px rgba(0,0,0,.5)!important;padding:26px 30px 24px!important;overflow:hidden}
.GenericConfirmDialog .DialogHeader{display:flex!important;align-items:center;gap:12px;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:24px!important;color:var(--kmn-ink)!important;text-transform:none!important;letter-spacing:0!important}
.GenericConfirmDialog .DialogBody{color:var(--kmn-ink)!important;font-family:"Kumo Nunito",sans-serif!important;font-weight:700!important;font-size:17px!important}
.GenericConfirmDialog .DialogBodyText{color:var(--kmn-muted)!important;font-family:"Kumo Nunito",sans-serif!important;font-weight:700!important;font-size:17px!important}
.GenericConfirmDialog .DialogFooter{margin-top:22px!important}
.GenericConfirmDialog .DialogButton{min-height:50px;border:none!important;border-radius:999px!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:18px!important;
  box-shadow:none!important;transition:transform .15s,box-shadow .15s,background-color .15s!important}
.GenericConfirmDialog .DialogButton.Primary{background:linear-gradient(90deg,#4F7BFF,#8A5CFF)!important;color:#fff!important}
.GenericConfirmDialog .DialogButton.Secondary{background:var(--kmn-line)!important;color:var(--kmn-ink)!important}
.GenericConfirmDialog .DialogButton.Secondary:is(.gpfocus,:hover){background:#6C4CF1!important;color:#fff!important}
.GenericConfirmDialog .DialogButton:is(.gpfocus,:hover){transform:scale(1.03);box-shadow:0 0 0 3px var(--kmn-card),0 0 0 6px #6C4CF1!important}
.GenericConfirmDialog:is([data-kmn-dlg=desktop],[data-kmn-dlg=danger]) .DialogButton.Primary{background:#E5484D!important}
.GenericConfirmDialog:is([data-kmn-dlg=desktop],[data-kmn-dlg=danger]) .DialogButton.Primary:is(.gpfocus,:hover){box-shadow:0 0 0 3px var(--kmn-card),0 0 0 6px #E5484D!important}
/* Membres d'un groupe, canaux de texte et vocaux : Steam écrit en blanc ou en pastel, illisible sur la carte claire. */
.GenericConfirmDialog :is(.friend,.chatRoomTextChannel,.chatRoomVoiceChannel) :not(img):not(.avatarStatus){color:var(--kmn-ink)!important}
/* Raccourcis du bouton Steam : le bloc presque noir de Steam prend le violet de la carte sombre, dans les deux thèmes
   (ses dessins de boutons sont blancs, ils disparaîtraient sur la carte claire). */
.GenericConfirmDialog .Panel[class*=" controller_"]{background:#231D3D!important}
.GenericConfirmDialog .Panel[class*=" controller_"] *{border-bottom-color:#3A3160!important}
/* Inviter des contacts, créer un chat de groupe : fenêtre à part chez Steam, même carte Kumo. */
.CreateChatDialog{background:var(--kmn-card)!important;border:3px solid var(--kmn-line)!important;border-radius:28px!important;box-shadow:0 22px 56px rgba(0,0,0,.5)!important;overflow:hidden}
.CreateChatDialog *{font-family:"Kumo Nunito",sans-serif!important}
.CreateChatDialog .DialogHeader{font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:24px!important;color:var(--kmn-ink)!important;text-transform:none!important;letter-spacing:0!important}
.CreateChatDialog :is(.DialogBodyText,.DialogBodyText *,.DialogLabel){color:var(--kmn-muted)!important;font-weight:700!important;text-transform:none!important;letter-spacing:0!important}
.CreateChatDialog .DialogLabel{font-size:14px!important}
.CreateChatDialog .DialogBodyText .DialogHighlight{color:var(--kmn-ic)!important}
.CreateChatDialog ._DialogInputContainer{background:transparent!important;border:2px solid var(--kmn-line)!important;border-radius:16px!important;box-shadow:none!important}
.CreateChatDialog ._DialogInputContainer:focus-within{border-color:#6C4CF1!important}
.CreateChatDialog .DialogListBuilderInput_Input{color:var(--kmn-ink)!important;font-size:16px!important}
.CreateChatDialog .DialogListBuilderInput_Input::placeholder{color:var(--kmn-muted)!important}
.CreateChatDialog .FriendPicker_ChosenFriend{background:#6C4CF1!important;border-radius:999px!important}
.CreateChatDialog .FriendPicker_ChosenFriend *{color:#fff!important}
.CreateChatDialog .insetShadow{display:none!important}
.CreateChatDialog .friend{border-radius:14px;padding:3px 8px!important;animation:none!important}
.CreateChatDialog .friend img{border-radius:50%!important}
.CreateChatDialog .friend .labelHolder *{color:var(--kmn-muted)!important}
.CreateChatDialog .friend .labelHolder>:first-child *{color:var(--kmn-ink)!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important}
.CreateChatDialog .FriendPicker_SuggestedFriend{background:none!important}
.CreateChatDialog .FriendPicker_SuggestedFriend:is(.Hover,:hover,.Focus,.gpfocus) .friend{background:var(--kmn-fbg)!important}
.CreateChatDialog .FriendPicker_SuggestedFriend:is(.Hover,:hover,.Focus,.gpfocus) .friend .labelHolder *{color:var(--kmn-fink)!important}
.CreateChatDialog .DialogButton{min-height:48px;border:none!important;border-radius:999px!important;background:var(--kmn-line)!important;color:var(--kmn-ink)!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:18px!important;box-shadow:none!important}
.CreateChatDialog .DialogButton.Primary:not(.Disabled):not([disabled]){background:linear-gradient(90deg,#4F7BFF,#8A5CFF)!important;color:#fff!important}
.CreateChatDialog .DialogButton:is(.Disabled,[disabled]){opacity:.5}
.CreateChatDialog .DialogButton:not(.Primary,.Disabled,[disabled]):is(.gpfocus,:hover){background:#6C4CF1!important;color:#fff!important}
.CreateChatDialog .DialogButton:is(.gpfocus,:hover):not([disabled]){box-shadow:0 0 0 3px var(--kmn-card),0 0 0 6px #6C4CF1!important}
/* Menus de l'interface des amis (chat du volet de droite) : mêmes cartes et lignes que les menus Kumo. */
.contextMenuContents{background:var(--kmn-card)!important;border:3px solid var(--kmn-line)!important;border-radius:22px!important;padding:8px!important;box-shadow:0 18px 44px rgba(0,0,0,.45)!important;box-sizing:border-box}
/* Menu d'un ami : Steam pose un drop-shadow sur le bloc transparent des lignes, qui faisait un halo gris autour du texte
   (la carte autour a déjà son ombre). */
.friendsContextMenu,.BasicUIContextMenu [role=menu]{filter:none!important}
.contextMenuContents .contextMenuItem{display:flex!important;align-items:center;gap:12px;min-height:44px;margin:1px 0!important;padding:0 16px!important;border-radius:999px!important;border:none!important;
  background:transparent!important;color:var(--kmn-ink)!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:16px!important;text-transform:none!important;letter-spacing:0!important;box-shadow:none!important;text-shadow:none!important}
.contextMenuContents .contextMenuItem:is(.gpfocus,:hover){background:var(--kmn-fbg)!important;color:var(--kmn-fink)!important}
.contextMenuContents .contextMenuItem.Destructive{color:#E5484D!important}
html[data-kumo-theme=dark] .contextMenuContents .contextMenuItem.Destructive:not(.gpfocus,:hover){color:#FF6B78!important}
.contextMenuContents .contextMenuItem.Destructive:is(.gpfocus,:hover){background:#E5484D!important;color:#fff!important}
.contextMenuContents .contextMenuSeparator{height:1.5px!important;background:var(--kmn-line)!important;margin:6px 14px!important;border:none!important}
/* Sous-menu (« Gérer », « Réagir »…) : il prend la place du menu d'où il vient, dont il ne reste que « Annuler », en bas. */
${box}:has(>[role=menu]+[role=menu]){display:flex!important;flex-direction:column}
${box}>[role=menu]:has(+[role=menu]){order:2;height:auto!important;padding:4px 0 0!important;margin:0!important}
${box}>[role=menu]:has(+[role=menu])>*:not([data-kmn=cancel]):not([role=separator]:has(+[data-kmn=cancel])){display:none!important}
/* Émoticônes d'une réaction : la carte Kumo à la place du bloc gris, trois onglets colorés, cases rondes. */
[role=menu]:has([data-kmn-emo]){height:auto!important;margin:0!important;padding:0!important;filter:none!important}
[data-kmn-emo]{--e1:#B87400;--e2:#DB2F73;--e3:#1279B8;--es:16%;background:transparent!important;box-shadow:none!important;border:none!important;font-family:"Kumo Nunito",sans-serif!important;color:var(--kmn-ink)!important}
html[data-kumo-theme=dark] [data-kmn-emo]{--e1:#FFD057;--e2:#FF8FBD;--e3:#6AD2F5;--es:24%}
[data-kmn-emo]>:first-child{display:flex!important;justify-content:center!important;align-items:center;gap:14px;height:50px!important;box-sizing:border-box;padding:0 0 6px!important;border:none!important;border-bottom:1.5px solid var(--kmn-line)!important;background:none!important;box-shadow:none!important}
[data-kmn-emo]>:first-child>*{--e:var(--e1);flex:none;display:flex!important;align-items:center;justify-content:center;width:56px!important;height:42px!important;margin:0!important;padding:0!important;border:none!important;border-radius:14px!important;background:none!important;box-shadow:none!important;cursor:pointer}
[data-kmn-emo]>:first-child>:nth-child(2){--e:var(--e2)}[data-kmn-emo]>:first-child>:nth-child(3){--e:var(--e3)}
[data-kmn-emo]>:first-child>*::before,[data-kmn-emo]>:first-child>*::after{display:none!important}
[data-kmn-emo]>:first-child>* :is(div,span){display:flex!important;align-items:center;justify-content:center;width:auto!important;height:auto!important;margin:0!important;padding:0!important;border:none!important;opacity:1!important;background:none!important}
[data-kmn-emo]>:first-child :is(svg,svg *){color:var(--e)!important}
[data-kmn-emo]>:first-child svg{fill:var(--e)!important}
[data-kmn-emo]>:first-child>.gpfocus svg{fill:#fff!important}
[data-kmn-emo]{height:auto!important;min-height:0!important;margin:0!important}
[data-kmn-emo]>:nth-child(2){flex:none!important;height:auto!important;min-height:130px;max-height:314px}
[data-kmn-emo]>:first-child svg{width:26px!important;height:26px!important}
[data-kmn-emo]>:first-child>:hover{background:color-mix(in srgb,var(--e) 12%,transparent)!important}
[data-kmn-emo]>:first-child>[data-kmn-emo-on]{background:color-mix(in srgb,var(--e) var(--es),transparent)!important}
[data-kmn-emo]>:first-child>.gpfocus{background:#6C4CF1!important}
[data-kmn-emo]>:first-child>.gpfocus :is(svg,svg *){color:#fff!important}
[data-kmn-emo]>:nth-child(2)>*>:first-child{font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:15px!important;letter-spacing:0!important;text-transform:none!important;color:var(--kmn-muted)!important}
[data-kmn-emo]>:nth-child(2) [role=button]{border-radius:10px!important;transition:background-color .15s,transform .15s}
[data-kmn-emo]>:nth-child(2) [role=button]:hover{background:var(--kmn-line)!important}
[data-kmn-emo]>:nth-child(2) [role=button].gpfocus{background:#6C4CF1!important;transform:scale(1.12)}
[data-kmn-emo]>:nth-child(2) div{font-style:normal!important}
[data-kmn-emo] a{color:var(--e3)!important;font-weight:700;border-radius:6px}
[data-kmn-emo] a.gpfocus{background:#6C4CF1!important;color:#fff!important}
/* Infobulle d'une émoticône (nom, jeu d'où elle vient). */
[data-kmn-emo] [popover]>div{background:var(--kmn-card)!important;color:var(--kmn-ink)!important;border:1.5px solid var(--kmn-line);border-radius:12px}
${RING ? `.FullModalOverlay:has([data-kmn-emo]) .${RING}{display:none!important}` : ""}
.kmn-dlg-ic{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none;color:#fff;background:linear-gradient(135deg,#4F7BFF,#8A5CFF)}
.kmn-dlg-ic svg{width:22px;height:22px}
.GenericConfirmDialog[data-kmn-dlg=desktop] .kmn-dlg-ic{background:#E5484D}
.kmn-b{flex:none;width:20px;height:20px;border-radius:50%;background:#14101F;display:flex;align-items:center;justify-content:center;font-family:"Kumo Fredoka",sans-serif;font-size:12px;font-weight:700;color:#E85A5E}
.kmn-b svg{width:12px;height:12px}
${powerCss(box, item, sep)}`;
}

// Dessins du jeu d'icônes (src/ui/iconset.tsx), en currentColor : la ligne décide de la couleur.
const svg = (id: IconId) => iconSvg(id);
const ICONS: [RegExp, string, IconId][] = [
  [/veille|^sleep|suspend/i, "sleep", "nuit"],
  [/^arrêter$|^éteindre|shut ?down|power off/i, "off", "alimentation"],
  [/redémarrer|restart|reboot/i, "restart", "redemarrer"],
  [/bureau|desktop/i, "desktop", "bureau"],
  [/compte|account|switch user/i, "account", "changer-compte"],
  [/déconnexion|se déconnecter|sign out|log ?out/i, "logout", "deconnexion"],
  [/réduire|minimi/i, "minimize", "reduire"],
  [/big picture/i, "exitbp", "quitter-bp"],
  [/quitter steam|exit steam|quit steam/i, "quit", "fermer"],
];
const POWER: IconId = "alimentation";
const isCancel = (s: string) => /^(annuler|cancel)$/i.test(s);
// Touche Retour (east) de la plateforme choisie dans Kumo : lettre ou symbole, couleur de la table PAD_COLORS.
const cancelKey = () => {
  const s = getGlyphStyle();
  const k: { couleur: string; libelle?: string; symbole?: string } = PAD_COLORS[s === "steam" ? "steamdeck" : s]?.east ?? PAD_COLORS.xbox.east;
  return { color: k.couleur, html: k.symbole ? iconSvg(k.symbole as IconId) : k.libelle ?? "B" };
};

// Ajoute icônes et en-tête aux menus ouverts (appelé quand la page change).
export function decorateMenus(doc: Document) {
  const item = C.contextMenuItem, box = C.BasicContextMenuContainer, head = C.BasicContextMenuHeader;
  if (!item || !box) return;
  for (const el of Array.from(doc.querySelectorAll<HTMLElement>(`.${item}:not([data-kmn])`))) {
    const label = (el.textContent ?? "").trim();
    if (isCancel(label)) {
      el.dataset.kmn = "cancel";
      const k = cancelKey();
      const b = doc.createElement("span"); b.className = "kmn-b"; b.style.color = k.color; b.innerHTML = k.html; el.prepend(b);
      continue;
    }
    const hit = ICONS.find(([re]) => re.test(label));
    el.dataset.kmn = hit ? hit[1] : "";
    if (hit) { const i = doc.createElement("span"); i.className = "kmn-ic"; i.innerHTML = svg(hit[2]); el.prepend(i); }
  }
  // Fenêtre de confirmation de Steam : pastille devant le titre ; rouge pour le passage au bureau.
  for (const d of Array.from(doc.querySelectorAll<HTMLElement>(".GenericConfirmDialog:not([data-kmn-dlg])"))) {
    const h = d.querySelector<HTMLElement>(".DialogHeader");
    const title = (h?.textContent ?? "").trim();
    const desk = /bureau|desktop/i.test(title);
    // Retirer un ami, bloquer, supprimer : bouton principal rouge, comme le passage au bureau.
    const danger = !desk && /retirer|bloquer|supprimer|remove|block|delete/i.test(title);
    d.dataset.kmnDlg = desk ? "desktop" : danger ? "danger" : "";
    if (!h || !title) continue;
    const i = doc.createElement("i");
    i.className = "kmn-dlg-ic";
    i.innerHTML = svg(desk ? ICONS.find(([, k]) => k === "desktop")![2] : POWER);
    if (desk || /veille|arrêt|redémarr|déconnex|sleep|shut|restart|sign out/i.test(title)) h.prepend(i);
  }
  // En-tête dans la carte : titre de Steam repris.
  for (const b of Array.from(doc.querySelectorAll<HTMLElement>(`.${box}:not([data-kmn-box])`))) {
    b.dataset.kmnBox = "";
  }
  // Sélecteur d'émoticônes (réagir à un message) : reconnu aux dessins titrés de ses onglets (deux seulement, sans horloge,
  // tant qu'aucune émoticône n'a servi). L'onglet ouvert a une classe de plus, sur son bloc intérieur.
  const bars = new Set(Array.from(doc.querySelectorAll(".BasicUIContextMenu [role=menu] [role=button]>div>span[title]>svg")).map((c) => c.closest("[role=button]")?.parentElement));
  for (const bar of bars) {
    const emo = bar?.parentElement;
    if (!bar || !emo) continue;
    emo.dataset.kmnEmo = "";
    const size = (x: Element) => x.firstElementChild?.classList.length ?? 0;
    const tabs = Array.from(bar.children), most = Math.max(...tabs.map(size));
    for (const x of tabs) x.toggleAttribute("data-kmn-emo-on", size(x) === most);
  }
  // Un sous-menu (« Réagir ») pose son titre après coup, hors de la carte : on suit le titre du moment.
  for (const b of Array.from(doc.querySelectorAll<HTMLElement>(`.${box}[data-kmn-box]`))) {
    const h = head ? b.parentElement?.querySelector<HTMLElement>(`.${head}`) : null;
    // Marche/arrêt : pas d'en-tête, le nuage occupe la gauche de la carte.
    if (b.querySelector('[data-kmn="sleep"],[data-kmn="off"]')) { decoratePower(b); if (h) h.dataset.kmnHidden = ""; continue; }
    const title = (h?.textContent ?? "").trim();
    const old = b.querySelector<HTMLElement>(":scope>.kmn-head");
    if ((old?.textContent ?? "") === title) { if (h && title) h.dataset.kmnHidden = ""; continue; }
    old?.remove();
    if (!h || !title) continue;
    const div = doc.createElement("div");
    div.className = "kmn-head";
    div.innerHTML = "<span></span>";
    div.querySelector("span")!.textContent = title;
    b.prepend(div);
    h.dataset.kmnHidden = "";
  }
}

export function undecorateMenus(doc: Document | undefined) {
  if (!doc) return;
  doc.querySelectorAll(".kmn-ic,.kmn-b,.kmn-head,.kmn-dlg-ic,.kmn-art").forEach((e) => e.remove());
  for (const a of ["data-kmn", "data-kmn-box", "data-kmn-power", "data-kmn-pw", "data-kmn-cur", "data-kmn-hidden", "data-kmn-dlg", "data-kmn-emo", "data-kmn-emo-on"]) doc.querySelectorAll(`[${a}]`).forEach((e) => e.removeAttribute(a));
}
