// Image avec repli : si elle ne se charge pas (réseau coupé, avatar ou succès disparu, capture effacée), un fond
// violet léger prend sa place au lieu de l'icône d'image cassée. L'élément reste un <img> : tailles et arrondis des
// styles s'appliquent toujours. Une nouvelle adresse est essayée normalement.
import { FC, ImgHTMLAttributes, useState } from "react";

const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
export const Img: FC<ImgHTMLAttributes<HTMLImageElement>> = ({ src, style, ...rest }) => {
  const [bad, setBad] = useState<string | undefined>();
  const ko = !!src && bad === src;
  return <img {...rest} src={ko ? BLANK : src} style={ko ? { ...style, background: "rgba(124,92,255,.22)" } : style} onError={ko ? undefined : () => setBad(src)} />;
};
