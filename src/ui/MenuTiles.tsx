import { Children, cloneElement, FC, isValidElement, ReactElement, ReactNode } from "react";
import { siSteam } from "simple-icons";
import { hoverIn, hoverOut } from "./controls";
import { MENU_ART, MENU_COLORS } from "./menuTiles.generated";

/* eslint-disable @typescript-eslint/no-explicit-any */

// Un objet fixe par dessin : le panneau se redessine chaque seconde (heure, batterie), et React réécrit le SVG dès que
// cet objet change, même à contenu égal ; les animations repartaient alors de zéro et n'allaient jamais au bout.
const ART: Record<string, { __html: string }> = Object.fromEntries(
  Object.entries(MENU_ART).map(([k, v]) => [k, { __html: v.split("%STEAM%").join(siSteam.path) }]),
);

// Contenu d'une tuile : grosse icône et nom. Marche/arrêt n'a que son symbole, sur des halos qui dérivent.
const Face: FC<{ id: string; label: string }> = ({ id, label }) => (
  <>
    {id === "power" && <span className="km-hz"><i className="km-h1" /><i className="km-h2" /><i className="km-h3" /></span>}
    <svg className="km-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" dangerouslySetInnerHTML={ART[id]} />
    {id !== "power" && <span className="km-n">{label}</span>}
  </>
);

// Le menu de Steam en tuiles. Ce sont toujours ses propres boutons (actions, page en cours, contrôle parental) :
// seuls l'icône et l'habillage changent. Une ligne inconnue (nouveauté de Steam, autre plugin) devient une tuile
// neutre avec son icône et son nom. Null si le menu n'a plus la forme attendue : il s'affiche alors en liste.
export function menuTiles(menu: ReactNode, runningAppid: number | null): ReactElement | null {
  if (!isValidElement(menu)) return null;
  let known = 0;
  const tiles = Children.map((menu as ReactElement<any>).props.children, (c: any) => {
    if (!isValidElement<any>(c)) return null;
    // Séparateurs et pied du menu : des blocs vides, sans place dans la grille.
    if (typeof c.type === "string" && !c.props.children) return null;
    // Jeu en cours : déjà sur la carte au-dessus (Reprendre, Manette, Quitter). Sa ligne ouvrait en plus un
    // calque de Steam qui débordait sur la colonne de Kumo.
    if (c.props.app && runningAppid !== null && Number(c.props.app.appid) >>> 0 === runningAppid >>> 0) return null;
    const id = String(c.key ?? "");
    const hover = { onMouseEnter: hoverIn, onMouseLeave: hoverOut, noFocusRing: true };
    if (!Object.prototype.hasOwnProperty.call(ART, id)) return typeof c.type === "string" ? c : cloneElement(c, { className: "kumo-mx", ...hover });
    known++;
    const [bg, ink] = MENU_COLORS[id];
    return cloneElement(c, {
      className: "kumo-mt", style: { "--c": bg, "--k": ink }, icon: <Face id={id} label={String(c.props.label ?? "")} />, ...hover,
    });
  });
  if (known < 4) return null;
  return cloneElement(menu as ReactElement<any>, {
    className: "kumo-mgrid", "flow-children": "grid",
    children: [<div key="kumo" className="kumo-mlogo" aria-hidden="true">kumo</div>, ...(tiles ?? [])],
  });
}
