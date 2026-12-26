// Petits drapeaux des régions ScreenScraper (date de sortie), dessinés en SVG : Big Picture n'affiche pas
// toujours les drapeaux en emoji. « wor » (monde) : un globe.
import { FC, ReactNode, useId } from "react";
import { t } from "../i18n";

const W = 18, H = 12;
const tri = (a: string, b: string, c: string, vertical = true) => vertical
  ? <><rect width={6} height={H} fill={a} /><rect x={6} width={6} height={H} fill={b} /><rect x={12} width={6} height={H} fill={c} /></>
  : <><rect width={W} height={4} fill={a} /><rect y={4} width={W} height={4} fill={b} /><rect y={8} width={W} height={4} fill={c} /></>;
const stars = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  return <circle key={i} cx={9 + Math.cos(a) * 3.6} cy={6 + Math.sin(a) * 3.6} r={0.62} fill="#FFDD00" />;
});
const FLAGS: Record<string, ReactNode> = {
  fr: tri("#0055A4", "#FFFFFF", "#EF4135"),
  it: tri("#009246", "#FFFFFF", "#CE2B37"),
  de: tri("#000000", "#DD0000", "#FFCE00", false),
  nl: tri("#AE1C28", "#FFFFFF", "#21468B", false),
  es: <><rect width={W} height={H} fill="#AA151B" /><rect y={3} width={W} height={6} fill="#F1BF00" /></>,
  sp: <><rect width={W} height={H} fill="#AA151B" /><rect y={3} width={W} height={6} fill="#F1BF00" /></>,
  pt: <><rect width={W} height={H} fill="#FF0000" /><rect width={7} height={H} fill="#006600" /><circle cx={7} cy={6} r={2.2} fill="#FFCC00" /></>,
  eu: <><rect width={W} height={H} fill="#003399" />{stars}</>,
  jp: <><rect width={W} height={H} fill="#FFFFFF" /><circle cx={9} cy={6} r={3.4} fill="#BC002D" /></>,
  us: <><rect width={W} height={H} fill="#FFFFFF" />{[0, 2, 4, 6, 8, 10].map((y) => <rect key={y} y={y} width={W} height={1} fill="#B22234" />)}<rect width={8} height={6} fill="#3C3B6E" /></>,
  uk: <><rect width={W} height={H} fill="#012169" /><path d="M0 0L18 12M18 0L0 12" stroke="#FFFFFF" strokeWidth={2.4} /><path d="M0 0L18 12M18 0L0 12" stroke="#C8102E" strokeWidth={0.9} />
    <path d="M9 0V12M0 6H18" stroke="#FFFFFF" strokeWidth={3.6} /><path d="M9 0V12M0 6H18" stroke="#C8102E" strokeWidth={2} /></>,
  br: <><rect width={W} height={H} fill="#009C3B" /><path d="M9 1.5L16 6L9 10.5L2 6z" fill="#FFDF00" /><circle cx={9} cy={6} r={2.3} fill="#002776" /></>,
  kr: <><rect width={W} height={H} fill="#FFFFFF" /><circle cx={9} cy={6} r={3} fill="#CD2E3A" /><path d="M6 6a3 3 0 0 0 6 0z" fill="#0047A0" /></>,
  au: <><rect width={W} height={H} fill="#012169" /><circle cx={13} cy={7} r={0.9} fill="#FFFFFF" /><circle cx={4.5} cy={9} r={1.2} fill="#FFFFFF" /></>,
};
const NAMES: Record<string, string> = { fr: t("France"), eu: t("Europe"), us: t("États-Unis"), jp: t("Japon"), de: t("Allemagne"), it: t("Italie"),
  es: t("Espagne"), sp: t("Espagne"), nl: t("Pays-Bas"), pt: t("Portugal"), uk: t("Royaume-Uni"), br: t("Brésil"), kr: t("Corée"), au: t("Australie"), wor: t("Monde") };

export const Flag: FC<{ r?: string; size?: number }> = ({ r, size = 18 }) => {
  const cid = useId();
  if (!r) return null;
  const label = NAMES[r] ?? r;
  if (r === "wor" || !FLAGS[r]) return (
    <svg className="kp-flag kp-flag-wor" width={size * 0.75} height={size * 0.75} viewBox="0 0 24 24" role="img" aria-label={label}>
      <circle cx={12} cy={12} r={9.5} fill="#3B82F6" /><path d="M2.5 12h19M12 2.5c3 3 3 16 0 19M12 2.5c-3 3-3 16 0 19" stroke="#fff" strokeWidth={1.6} fill="none" />
    </svg>
  );
  return (
    <svg className="kp-flag" width={size} height={(size * H) / W} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <clipPath id={cid}><rect width={W} height={H} rx={2} /></clipPath>
      <g clipPath={`url(#${cid})`}>{FLAGS[r]}</g>
    </svg>
  );
};
