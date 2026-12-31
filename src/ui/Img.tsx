// Image avec repli : si elle ne se charge pas (réseau coupé, avatar ou succès disparu, capture effacée), un fond
// violet léger prend sa place au lieu de l'icône d'image cassée. L'élément reste un <img> : tailles et arrondis des
// styles s'appliquent toujours. Une nouvelle adresse est essayée normalement.
import { FC, ImgHTMLAttributes, useEffect, useState } from "react";
import { Game, iconImage, ownIcons } from "../library";

const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
export const Img: FC<ImgHTMLAttributes<HTMLImageElement>> = ({ src, style, onError, ...rest }) => {
  const [bad, setBad] = useState<string | undefined>();
  const ko = src === "" || (!!src && bad === src); // vide : succès caché dont Steam ne donne pas l'image
  return <img {...rest} src={ko ? BLANK : src} style={ko ? { ...style, background: "rgba(124,92,255,.22)" } : style} onError={ko ? undefined : (e) => { setBad(src); onError?.(e); }} />;
};

// Icône d'un jeu : celle de Steam, sinon celle du dossier d'images personnalisées, essayée hors écran avant d'être
// montrée (un jeu sans icône garde son repli, sans image cassée). À rappeler si l'image de Steam est illisible.
const found = new Map<string, string>(); // première adresse essayée → adresse qui répond
const loads = (u: string) => new Promise<boolean>((ok) => { const i = new Image(); i.onload = () => ok(true); i.onerror = () => ok(false); i.src = u; });
export function useGameIcon(g: Game | null): [string | null, () => void] {
  const steam = g ? iconImage(g) : null;
  const [bad, setBad] = useState<string | null>(null);
  const [, redraw] = useState(0);
  const need = !!g && (!steam || bad === steam);
  const own = need ? ownIcons(g!) : [];
  const key = own[0] ?? "";
  useEffect(() => {
    if (!key || found.has(key)) return;
    let live = true;
    (async () => {
      for (const u of own) if (await loads(u)) { found.set(key, u); if (live) redraw((n) => n + 1); return; }
    })();
    return () => { live = false; };
  }, [key]);
  return [need ? found.get(key) ?? null : steam, () => { if (steam) setBad(steam); }];
}
