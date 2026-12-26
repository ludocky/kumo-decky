// Sélection de la manette rendue quand une couche disparaît (écran de lancement, carte de fin de partie…) :
// l'élément sélectionné avant l'ouverture est resélectionné à la fermeture ; s'il n'existe plus, le premier
// élément de la page. Rien n'est fait si quelque chose d'autre a déjà pris la sélection (une fenêtre ouverte).
import { RefObject, useEffect } from "react";

export function restoreFocus(el: HTMLElement | null, doc: Document | undefined) {
  if (!doc) return;
  window.setTimeout(() => {
    const a = doc.activeElement as HTMLElement | null;
    if (a && a !== doc.body && a.isConnected) return;
    if (el?.isConnected) { try { el.focus(); return; } catch { /* élément devenu inactif */ } }
    const first = doc.querySelector<HTMLElement>(".kp-page [data-kumo-autofocus]")
      ?? doc.querySelector<HTMLElement>(".kp-page [tabindex]:not(.kp-btab):not(.kp-ptab)");
    try { first?.focus(); } catch { /* page en cours de changement */ }
  }, 80);
}

// active : la couche est affichée ; ref : un élément de la couche (pour trouver sa fenêtre et l'exclure).
export function useFocusReturn(active: boolean, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!active) return;
    const doc = ref.current?.ownerDocument ?? (window as any).SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance?.BrowserWindow?.document;
    const prev = doc?.activeElement as HTMLElement | null;
    const saved = prev && prev !== doc?.body && !ref.current?.contains(prev) ? prev : null;
    return () => restoreFocus(saved, doc);
  }, [active]);
}
