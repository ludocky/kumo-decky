// Clarté d'un logo de jeu : un logo presque blanc disparaît sur la carte blanche (thème Clair),
// un logo presque noir sur la carte sombre (thème Sombre). On mesure une fois la luminance moyenne
// des pixels opaques ; la tuile ajoute alors un fin contour seulement dans le thème où il le faut.
import { useEffect, useState } from "react";

export type LogoTone = "light" | "dark" | "";
const cache = new Map<string, LogoTone>();

function measure(url: string): Promise<LogoTone> {
  return new Promise((done) => {
    const im = new Image();
    im.crossOrigin = "anonymous"; // sans en-têtes CORS, le canevas est bloqué : on renonce (pas de contour)
    im.onload = () => {
      try {
        const W = 48, H = Math.max(1, Math.round((48 * im.naturalHeight) / Math.max(1, im.naturalWidth)));
        const c = document.createElement("canvas");
        c.width = W; c.height = H;
        const ctx = c.getContext("2d");
        if (!ctx) return done("");
        ctx.drawImage(im, 0, 0, W, H);
        const px = ctx.getImageData(0, 0, W, H).data;
        let sum = 0, n = 0;
        for (let i = 0; i < px.length; i += 4) {
          if (px[i + 3] < 128) continue;
          sum += (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
          n++;
        }
        if (n < 20) return done("");
        const avg = sum / n;
        done(avg > 0.68 ? "light" : avg < 0.22 ? "dark" : ""); // Hollow Knight (argenté) 0,70 ; Slay the Spire 2 (doré) 0,64 ; Drawful 2 (noir) 0,08
      } catch { done(""); }
    };
    im.onerror = () => done("");
    im.src = url;
  });
}

export function useLogoTone(url: string | null | undefined): LogoTone {
  const [tone, setTone] = useState<LogoTone>(url ? cache.get(url) ?? "" : "");
  useEffect(() => {
    if (!url) { setTone(""); return; }
    const known = cache.get(url);
    if (known !== undefined) { setTone(known); return; }
    let alive = true;
    measure(url).then((r) => { cache.set(url, r); if (alive) setTone(r); });
    return () => { alive = false; };
  }, [url]);
  return tone;
}
