// Menus de Steam (Marche/arrêt, menu « Options » d'un jeu…) aux couleurs de Kumo, en Clair comme en Sombre.
// Les classes viennent de Decky (elles changent à chaque mise à jour de Steam). Les actions connues
// du menu Marche/arrêt reçoivent une icône, reconnue d'après leur libellé en français ou en anglais.
import { gamepadContextMenuClasses } from "@decky/ui";
import { getGlyphStyle } from "./ui/glyphs";

/* eslint-disable @typescript-eslint/no-explicit-any */
const C: any = gamepadContextMenuClasses ?? {};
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
${head ? `${head}[data-kmn-hidden]{visibility:hidden}` : ""}
.kmn-head{display:flex;align-items:center;gap:11px;padding:4px 8px 12px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:21px;color:var(--kmn-ink)}
.kmn-head i{width:37px;height:37px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#4F7BFF,#8A5CFF);color:#fff;flex:none}
.kmn-head i svg{width:22px;height:22px}
/* Fenêtres de confirmation de Steam (passage au bureau, etc.) : même carte que les menus Kumo. */
.GenericConfirmDialog{background:var(--kmn-card)!important;border:3px solid var(--kmn-line)!important;border-radius:28px!important;box-shadow:0 22px 56px rgba(0,0,0,.5)!important;padding:26px 30px 24px!important;overflow:hidden}
.GenericConfirmDialog .DialogHeader{display:flex!important;align-items:center;gap:12px;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:24px!important;color:var(--kmn-ink)!important;text-transform:none!important;letter-spacing:0!important}
.GenericConfirmDialog :is(.DialogBodyText,.DialogBody){color:var(--kmn-muted)!important;font-family:"Kumo Nunito",sans-serif!important;font-weight:700!important;font-size:17px!important}
.GenericConfirmDialog .DialogFooter{margin-top:22px!important}
.GenericConfirmDialog .DialogButton{min-height:50px;border:none!important;border-radius:999px!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:18px!important;
  box-shadow:none!important;transition:transform .15s,box-shadow .15s,background-color .15s!important}
.GenericConfirmDialog .DialogButton.Primary{background:linear-gradient(90deg,#4F7BFF,#8A5CFF)!important;color:#fff!important}
.GenericConfirmDialog .DialogButton.Secondary{background:var(--kmn-line)!important;color:var(--kmn-ink)!important}
.GenericConfirmDialog .DialogButton:is(.gpfocus,:hover){transform:scale(1.03);box-shadow:0 0 0 3px var(--kmn-card),0 0 0 6px #6C4CF1!important}
.GenericConfirmDialog:is([data-kmn-dlg=desktop],[data-kmn-dlg=danger]) .DialogButton.Primary{background:#E5484D!important}
.GenericConfirmDialog:is([data-kmn-dlg=desktop],[data-kmn-dlg=danger]) .DialogButton.Primary:is(.gpfocus,:hover){box-shadow:0 0 0 3px var(--kmn-card),0 0 0 6px #E5484D!important}
/* Menus de l'interface des amis (chat du volet de droite) : mêmes cartes et lignes que les menus Kumo. */
.contextMenuContents{background:var(--kmn-card)!important;border:3px solid var(--kmn-line)!important;border-radius:22px!important;padding:8px!important;box-shadow:0 18px 44px rgba(0,0,0,.45)!important;box-sizing:border-box}
/* Menu d'un ami : Steam pose un drop-shadow sur le bloc transparent des lignes, qui faisait un halo gris autour du texte
   (la carte autour a déjà son ombre). */
.friendsContextMenu{filter:none!important}
.contextMenuContents .contextMenuItem{display:flex!important;align-items:center;gap:12px;min-height:44px;margin:1px 0!important;padding:0 16px!important;border-radius:999px!important;border:none!important;
  background:transparent!important;color:var(--kmn-ink)!important;font-family:"Kumo Fredoka",sans-serif!important;font-weight:600!important;font-size:16px!important;text-transform:none!important;letter-spacing:0!important;box-shadow:none!important;text-shadow:none!important}
.contextMenuContents .contextMenuItem:is(.gpfocus,:hover){background:var(--kmn-fbg)!important;color:var(--kmn-fink)!important}
.contextMenuContents .contextMenuItem.Destructive{color:#E5484D!important}
html[data-kumo-theme=dark] .contextMenuContents .contextMenuItem.Destructive{color:#FF6B78!important}
.contextMenuContents .contextMenuItem.Destructive:is(.gpfocus,:hover){background:#E5484D!important;color:#fff!important}
.contextMenuContents .contextMenuSeparator{height:1.5px!important;background:var(--kmn-line)!important;margin:6px 14px!important;border:none!important}
.kmn-dlg-ic{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none;color:#fff;background:linear-gradient(135deg,#4F7BFF,#8A5CFF)}
.kmn-dlg-ic svg{width:22px;height:22px}
.GenericConfirmDialog[data-kmn-dlg=desktop] .kmn-dlg-ic{background:#E5484D}
.kmn-b{flex:none;width:20px;height:20px;border-radius:50%;background:#14101F;display:flex;align-items:center;justify-content:center;font-family:"Kumo Fredoka",sans-serif;font-size:10px;font-weight:700;color:#E85A5E}
.kmn-b svg{width:9px;height:9px}
`;
}

const svg = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS: [RegExp, string, string][] = [
  [/veille|^sleep|suspend/i, "sleep", '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'],
  [/^arrêter$|^éteindre|shut ?down|power off/i, "off", '<path d="M12 3v9M6.5 6.5a8 8 0 1 0 11 0"/>'],
  [/redémarrer|restart|reboot/i, "restart", '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/>'],
  [/bureau|desktop/i, "desktop", '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'],
  [/compte|account|switch user/i, "account", '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M17 8h4M19 6l2 2-2 2"/>'],
  [/déconnexion|se déconnecter|sign out|log ?out/i, "logout", '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 8l-4 4 4 4M5 12h11"/>'],
  [/réduire|minimi/i, "minimize", '<path d="M5 19h14"/>'],
  [/big picture/i, "exitbp", '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 21h6M8 11h8"/>'],
  [/quitter steam|exit steam|quit steam/i, "quit", '<path d="M6 6l12 12M18 6L6 18"/>'],
];
const POWER = '<path d="M12 3v9M6.5 6.5a8 8 0 1 0 11 0"/>';
const isCancel = (s: string) => /^(annuler|cancel)$/i.test(s);
const B_LABEL: Record<string, string> = { xbox: "B", steam: "B", playstation: "", nintendo: "A" };
const bGlyph = () => {
  const s = getGlyphStyle();
  return s === "playstation"
    ? '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.1" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
    : B_LABEL[s] ?? "B";
};

// Ajoute icônes et en-tête aux menus ouverts (appelé quand la page change).
export function decorateMenus(doc: Document) {
  const item = C.contextMenuItem, box = C.BasicContextMenuContainer, head = C.BasicContextMenuHeader;
  if (!item || !box) return;
  for (const el of Array.from(doc.querySelectorAll<HTMLElement>(`.${item}:not([data-kmn])`))) {
    const label = (el.textContent ?? "").trim();
    if (isCancel(label)) {
      el.dataset.kmn = "cancel";
      const b = doc.createElement("span"); b.className = "kmn-b"; b.innerHTML = bGlyph(); el.prepend(b);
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
  // En-tête dans la carte : titre de Steam repris, avec une pastille pour le menu Marche/arrêt.
  for (const b of Array.from(doc.querySelectorAll<HTMLElement>(`.${box}:not([data-kmn-box])`))) {
    b.dataset.kmnBox = "";
    const h = head ? b.parentElement?.querySelector<HTMLElement>(`.${head}`) : null;
    const title = (h?.textContent ?? "").trim();
    if (!h || !title) continue;
    const power = /marche|power/i.test(title) || !!b.querySelector('[data-kmn="sleep"],[data-kmn="off"]');
    const div = doc.createElement("div");
    div.className = "kmn-head";
    div.innerHTML = (power ? `<i>${svg(POWER)}</i>` : "") + `<span></span>`;
    div.querySelector("span")!.textContent = title;
    b.prepend(div);
    h.dataset.kmnHidden = "";
  }
}

export function undecorateMenus(doc: Document | undefined) {
  if (!doc) return;
  doc.querySelectorAll(".kmn-ic,.kmn-b,.kmn-head,.kmn-dlg-ic").forEach((e) => e.remove());
  doc.querySelectorAll("[data-kmn],[data-kmn-box],[data-kmn-hidden],[data-kmn-dlg]").forEach((e) => { e.removeAttribute("data-kmn"); e.removeAttribute("data-kmn-box"); e.removeAttribute("data-kmn-hidden"); e.removeAttribute("data-kmn-dlg"); });
}
