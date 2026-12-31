// Dessins animés des trois premières tuiles de « Mes collections » en TV : le dé, les barres et le chat.
// Immobiles au repos ; ils ne bougent que sur la tuile sélectionnée (.gpfocus), et seulement par transform.
import type { CSSProperties, FC } from "react";

const INK = "#3A1B33";
const line = { stroke: INK, strokeWidth: 4.5, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** Le dé : il se balance, avec un petit saut toutes les 9 secondes. */
export const DieArt: FC = () => (
  <svg className="kp-art-die" aria-hidden="true" width="32" height="32" viewBox="0 0 34 34">
    <rect x="3" y="3" width="28" height="28" rx="8" fill="#fff" stroke={INK} strokeWidth="2.6" />
    <g fill="#6C4CF1">
      {[[11.5, 11.5], [22.5, 11.5], [17, 17], [11.5, 22.5], [22.5, 22.5]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3" />)}
    </g>
  </svg>
);

/** Les barres : plus longues que le cadre, elles glissent derrière la ligne du bas. */
export const BarsArt: FC = () => (
  <svg className="kp-art-bars" aria-hidden="true" width="34" height="34" viewBox="0 0 100 100">
    <svg x="0" y="0" width="100" height="86" viewBox="0 0 100 86" overflow="hidden" fill="#fff" stroke={INK} strokeWidth="7.5">
      {[[10, 54], [40, 36], [70, 16]].map(([x, y]) => <rect key={x} x={x} y={y} width="20" height="90" rx="8" />)}
    </svg>
    <path d="M7 86h86" stroke={INK} strokeWidth="7.5" strokeLinecap="round" />
  </svg>
);

/** Le chat au casque : la tête et le visage bougent séparément, d'où le hochement. */
export const CatArt: FC = () => (
  <svg className="kp-art-cat" aria-hidden="true" width="40" height="40" viewBox="0 0 100 100">
    <g className="kp-art-head">
      <path d="M12.5 52C11 24 27 9.5 50 9.5S89 24 87.5 52" fill="none" stroke={INK} strokeWidth="12" />
      <path d="M12.5 52C11 24 27 9.5 50 9.5S89 24 87.5 52" fill="none" stroke="#8A5CFF" strokeWidth="5.5" />
      <path d="M17 46 20 13c.4-4 4.4-5.5 7.4-3L46 25Z" fill="#FFF7EE" {...line} />
      <path d="M83 46 80 13c-.4-4-4.4-5.5-7.4-3L54 25Z" fill="#FFF7EE" {...line} />
      <path d="M24.5 32 26.5 18.5 36 26.5Z M75.5 32 73.5 18.5 64 26.5Z" fill="#FF9DBF" />
      <path d="M50 22c23 0 38 15 38 36S71 90 50 90 12 79 12 58s15-36 38-36Z" fill="#FFF7EE" {...line} />
      <path d="M24 80c7 5 16 7.5 26 7.5S69 85 76 80c-7 1.5-16 2.5-26 2.5S31 81.5 24 80Z" fill="#F0D9D2" />
      <rect x="3" y="44" width="17" height="29" rx="8" fill="#6C4CF1" {...line} />
      <rect x="80" y="44" width="17" height="29" rx="8" fill="#6C4CF1" {...line} />
      <g className="kp-art-face">
        <ellipse cx="29" cy="67" rx="6.5" ry="4" fill="#FFB3CC" /><ellipse cx="71" cy="67" rx="6.5" ry="4" fill="#FFB3CC" />
        <path d="M27 57c3.5 4.5 10 4.5 13.5 0M59.5 57c3.5 4.5 10 4.5 13.5 0" fill="none" {...line} />
        <path d="M46 64.5h8L50 69Z" fill="#FF6F9F" stroke="#FF6F9F" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M50 70.5c-1 5-8 5.5-9.5 1.5M50 70.5c1 5 8 5.5 9.5 1.5" fill="none" {...line} strokeWidth={3.4} />
      </g>
    </g>
  </svg>
);

/** Notes qui s'envolent à droite du texte du Jukebox. */
export const NotesArt: FC = () => (
  <>
    {[[150, 30, 13, 0], [172, 34, 16, 1.2], [190, 28, 12, 2.4]].map(([left, top, size, d]) => (
      <span key={left} className="kp-art-note" aria-hidden="true" style={{ left, top, width: size, height: size, animationDelay: `${d}s` } as CSSProperties}>
        <svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" fill="currentColor" /><circle cx="16.5" cy="16" r="2.5" fill="currentColor" />
        </svg>
      </span>
    ))}
  </>
);
