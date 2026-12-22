// Mesure d'écran : en mode Jeu, Steam applique sa propre échelle ; on écrit dans le journal de Kumo
// la surface réellement reçue (une fois par taille et par endroit), pour adapter la mise en page.
import { callable } from "@decky/api";

const send = callable<[where: string, info: string], boolean>("screen_log");
const seen = new Set<string>();

export function logScreen(where: string, el: Element | null | undefined) {
  try {
    const doc = el?.ownerDocument;
    const win = doc?.defaultView as any;
    if (!win) return;
    const r = (sel: string) => {
      const e = doc!.querySelector(sel);
      if (!e) return "-";
      const b = e.getBoundingClientRect();
      return `${Math.round(b.width)}x${Math.round(b.height)}@${Math.round(b.left)},${Math.round(b.top)}`;
    };
    const cs = win.getComputedStyle(doc!.documentElement);
    const info = [
      `fenêtre ${win.innerWidth}x${win.innerHeight}`,
      `dpr ${win.devicePixelRatio}`,
      `écran ${win.screen?.width}x${win.screen?.height}`,
      `extérieur ${win.outerWidth}x${win.outerHeight}`,
      `zoom ${cs.zoom || "-"} police ${cs.fontSize}`,
      `vv ${win.visualViewport ? `${Math.round(win.visualViewport.width)}x${Math.round(win.visualViewport.height)} s${win.visualViewport.scale}` : "-"}`,
      `page ${r(".kp-page")}`,
      `reprendre ${r(".kp-hero")}`,
      `jaquette ${r(".kp-game .kp-cover")}`,
      `panneau ${r(".kumo-root")}`,
      `titre ${String(doc!.title).slice(0, 40)}`,
    ].join(" | ");
    const key = `${where}|${win.innerWidth}x${win.innerHeight}|${win.devicePixelRatio}`;
    if (seen.has(key)) return;
    seen.add(key);
    send(where, info).catch(() => undefined);
  } catch { /* la mesure ne doit jamais gêner l'interface */ }
}
