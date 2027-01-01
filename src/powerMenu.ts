// Menu Marche/arrêt : la liste de Steam à droite, et à gauche le nuage de Kumo qui mime la ligne choisie (maquette BG2).
// Les lignes restent celles de Steam (actions, ordre, libellés) ; une ligne inconnue garde son texte, avec le nuage seul.
import { siSteam } from "simple-icons";
import { t } from "./i18n";
import { POWER_ICONS, POWER_SCENES } from "./powerArt.generated";

const draw = (s: string) => s.split("%STEAM%").join(siSteam.path);
// Petite phrase sous le titre.
const NOTES: Record<string, () => string> = {
  sleep: () => t("Ta partie t’attend au réveil"),
  off: () => t("Bonne nuit, à bientôt"),
  restart: () => t("On repart à neuf"),
  account: () => t("À qui le tour ?"),
  logout: () => t("Ton compte sort de ce Deck"),
  minimize: () => t("Steam reste ouvert derrière"),
  exitbp: () => t("Retour à la petite fenêtre de Steam"),
  quit: () => t("Steam se ferme pour de bon"),
  desktop: () => t("Cap sur le bureau du Deck"),
  cancel: () => t("Tu restes ici"),
};

// box : carte du menu ; item : ligne ; sep : séparateur (classes de Steam). La ligne choisie porte data-kmn-cur : la dernière
// atteinte à la manette ou à la souris, toujours la même que la scène.
export function powerCss(box: string, item: string, sep: string | null): string {
  const P = `${box}[data-kmn-power]`, I = `${P} ${item}`;
  const on = "[data-kmn-cur]";
  const S = ".kmn-art>[data-on] ";
  return `
${P}{--kmw-li:#E4DDF5;--kmw-in:#2A1F3D;--kmw-mu:#6B6187;flex-direction:row!important;gap:14px;width:530px!important;min-width:0!important;max-width:calc(100vw - 24px)!important}
html[data-kumo-theme=dark] ${P}{--kmw-li:#3A3160;--kmw-in:#F1ECFF;--kmw-mu:#B5ABD6}
${P}>[role=menu]{flex:1 1 0!important;width:auto!important;min-width:0!important;margin:0!important;padding:4px 0 0!important;overflow:visible!important}
${P}:has(>[role=menu]+[role=menu]){flex-direction:column!important;gap:0}
${P}:has(>[role=menu]+[role=menu])>.kmn-art{display:none}
${I}{--kmw-f:var(--kmn-card);min-width:0!important;min-height:41px!important;height:41px!important;margin:0!important;padding:0 13px!important;border-radius:13px!important;font-size:16px!important;line-height:20px!important;letter-spacing:-.1px;white-space:nowrap;background:transparent!important;color:var(--kmw-in)!important}
${I} .kmn-ic{width:25px;height:25px;color:var(--c2)}
html[data-kumo-theme=dark] ${I} .kmn-ic{color:var(--c1)}
${I} .kmn-ic svg{overflow:visible}
${I}${on}${on}{--kmw-f:#6C4CF1;position:relative;z-index:1;background:#6C4CF1!important;color:#fff!important;box-shadow:0 0 0 2px #fff,0 0 0 5px #7B5CFF!important}
html ${I}${on} .kmn-ic{color:#fff!important}
${sep ? `${P} ${sep}{height:2px!important;background:var(--kmw-li)!important;margin:6px 12px!important;border-radius:2px}
${P} ${sep}:has(+[data-kmn=cancel]){margin:6px 0 2px!important}` : ""}
${I}[data-kmn=cancel]{min-height:38px!important;height:38px!important;gap:8px;font-size:15.5px!important}
${I}[data-kmn=cancel]:not(${on}){color:var(--kmw-mu)!important}
${P} .kmn-b{width:24px;height:24px;font-size:14px}
${P} .kmn-b svg{width:14px;height:14px}
.kmn-art{position:relative;flex:none;width:218px!important;border-radius:19px;overflow:hidden;background:linear-gradient(170deg,#4B3FB8,#221A5C)!important;font-family:"Kumo Fredoka",sans-serif;color:#fff}
.kmn-art>div{position:absolute;inset:0;opacity:0;transition:opacity .35s;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 12px;
  background:radial-gradient(rgba(255,255,255,.1) 1.5px,transparent 1.7px) 0 0/14px 14px,linear-gradient(170deg,var(--h),var(--b))}
.kmn-art>[data-on]{opacity:1}
.kmn-art svg{flex:none;width:206px;margin-bottom:22px;overflow:visible}
.kmn-art b{font:600 20px/24px "Kumo Fredoka",sans-serif;text-wrap:balance}
.kmn-art span{font:700 14px/19px "Kumo Nunito",sans-serif;margin-top:6px;opacity:.88;text-wrap:balance}
/* Animations douces, seulement sur l'action choisie. */
@keyframes kmw-tour{to{transform:rotate(360deg)}}@keyframes kmw-resp{50%{transform:translateY(3px) scale(1.035,.975)}}@keyframes kmw-bal{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
@keyframes kmw-zz{0%,100%{opacity:.3;transform:translateY(2px)}50%{opacity:1;transform:translateY(-1.5px)}}@keyframes kmw-et{50%{opacity:.35}}@keyframes kmw-main{50%{transform:rotate(13deg)}}
@keyframes kmw-rid{50%{transform:translateY(6px)}}@keyframes kmw-sort{50%{transform:translateX(7px)}}@keyframes kmw-desc{50%{transform:translateY(9px) scale(.94)}}
@keyframes kmw-va{50%{transform:translate(9px,-6px)}}@keyframes kmw-vb{50%{transform:translate(-9px,6px)}}
.kmn-art g[class]{transform-box:fill-box;transform-origin:50% 60%}.kmn-art g.tour{transform-box:view-box}.kmn-art .main{transform-origin:0 100%}
${S}.tour{animation:kmw-tour 12s linear infinite}${S}.resp{animation:kmw-resp 4.6s ease-in-out infinite}${S}.bal{animation:kmw-bal 5s ease-in-out infinite}
${S}:is(.z1,.z2){animation:kmw-zz 4.2s ease-in-out infinite}${S}.z2{animation-delay:.8s}${S}.et{animation:kmw-et 3.8s ease-in-out infinite}${S}.main{animation:kmw-main 1.9s ease-in-out infinite}
${S}.rid{animation:kmw-rid 4.4s ease-in-out infinite}${S}.sort{animation:kmw-sort 4.4s ease-in-out infinite}${S}.desc{animation:kmw-desc 4s ease-in-out infinite}
${S}.va{animation:kmw-va 4.6s ease-in-out infinite}${S}.vb{animation:kmw-vb 4.6s ease-in-out infinite}
${I} .kmn-ic .tour{transform-origin:12px 12px}
${I}${on} .kmn-ic .tour{animation:kmw-tour 7s linear infinite}${I}${on} .kmn-ic .zz{animation:kmw-zz 3.4s ease-in-out infinite}
/* Écran du Deck (533 px de haut) : lignes un peu plus basses, sinon « Annuler » est rogné. */
@media (max-height:600px){${I}{min-height:38px!important;height:38px!important}${I}[data-kmn=cancel]{min-height:36px!important;height:36px!important}}
@media (prefers-reduced-motion:reduce){.kmn-art *,${I} .kmn-ic *{animation:none!important}}
`;
}

// Pose le panneau et les icônes de couleur ; sans effet si c'est déjà fait.
export function decoratePower(box: HTMLElement): void {
  const doc = box.ownerDocument;
  for (const el of Array.from(box.querySelectorAll<HTMLElement>("[data-kmn]:not([data-kmn-pw])"))) {
    el.dataset.kmnPw = "";
    const ic = POWER_ICONS[el.dataset.kmn!], i = el.querySelector<HTMLElement>(".kmn-ic");
    if (!ic || !i) continue;
    i.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${draw(ic[0]).replace("var(--fond,#231D3D)", "var(--kmw-f)")}</svg>`;
    el.style.setProperty("--c1", ic[1]); el.style.setProperty("--c2", ic[2]);
  }
  if (box.querySelector(":scope>.kmn-art")) return;
  box.dataset.kmnPower = "";
  const art = doc.createElement("div");
  art.className = "kmn-art";
  art.setAttribute("aria-hidden", "true"); // décor : la ligne choisie est déjà lue
  const scene = (k: string) => {
    const [h, b, svg] = POWER_SCENES[k] ?? POWER_SCENES.cancel, d = doc.createElement("div");
    d.dataset.s = k;
    d.style.setProperty("--h", h); d.style.setProperty("--b", b);
    d.innerHTML = `<svg viewBox="0 0 220 190">${draw(svg)}</svg><b></b><span></span>`;
    d.querySelector("span")!.textContent = NOTES[k]?.() ?? "";
    art.append(d);
    return d;
  };
  // La dernière ligne atteinte, à la manette ou à la souris, donne la scène. Le titre est le libellé de Steam.
  const show = (target: EventTarget | null) => {
    const row = (target as HTMLElement | null)?.closest?.<HTMLElement>("[data-kmn]");
    if (!row || !box.contains(row)) return;
    const k = row.dataset.kmn!, d = art.querySelector<HTMLElement>(`:scope>[data-s="${k}"]`) ?? scene(k);
    const title = Array.from(row.childNodes).filter((n) => !(n as HTMLElement).className?.toString().startsWith("kmn-")).map((n) => n.textContent ?? "").join("").trim();
    const b = d.querySelector("b")!;
    if (b.textContent !== title) b.textContent = title;
    for (const x of Array.from(art.children)) x.toggleAttribute("data-on", x === d);
    for (const x of Array.from(box.querySelectorAll("[data-kmn]"))) x.toggleAttribute("data-kmn-cur", x === row);
  };
  box.prepend(art);
  show(box.querySelector(".gpfocus[data-kmn]") ?? doc.activeElement);
  if (!art.childElementCount) show(box.querySelector("[data-kmn]"));
  box.addEventListener("focusin", (e) => show(e.target));
  box.addEventListener("mouseover", (e) => show(e.target));
}
