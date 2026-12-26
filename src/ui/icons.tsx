import { FC, ReactNode } from "react";

// Icônes au trait, reprises de la maquette.
const Stroke: FC<{ size?: number; children: ReactNode; color?: string }> = ({ size = 26, children, color = "currentColor" }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

export const IcSliders: FC<{ size?: number }> = (p) => (
  <Stroke {...p}><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></Stroke>
);
export const IcGauge: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M4 18a8 8 0 1 1 16 0" /><path d="M12 18l4-6" /></Stroke>;
export const IcDownload: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></Stroke>;
export const IcFriends: FC<{ size?: number }> = (p) => (
  <Stroke {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .6 3.5 2.2 3.5 5.2" /></Stroke>
);
export const IcPower: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M12 3v9M6.5 6.5a8 8 0 1 0 11 0" /></Stroke>;
export const IcGrid: FC<{ size?: number }> = (p) => (
  <Stroke {...p}><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></Stroke>
);
export const IcSun: FC<{ size?: number }> = (p) => (
  <Stroke {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" /></Stroke>
);
export const IcVolume: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M4 10v4h4l5 4V6L8 10H4z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" /></Stroke>;
export const IcWifi: FC<{ size?: number }> = (p) => (
  <Stroke {...p}><path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" /><circle cx="12" cy="19.5" r="1" /></Stroke>
);
export const IcPlane: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M10.5 3.5c0-1 .7-1.5 1.5-1.5s1.5.5 1.5 1.5V9l7 4v2l-7-2v4.5l2 1.5v1.5l-3.5-1-3.5 1V19l2-1.5V13l-7 2v-2l7-4z" /></Stroke>;
export const IcBluetooth: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M7 7l10 10-5 4V3l5 4L7 17" /></Stroke>;
export const IcMoon: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></Stroke>;
export const IcBellOff: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M6 16V11a6 6 0 0 1 9.5-4.9M18 11v5l2 2H6M10 20a2 2 0 0 0 4 0M3 3l18 18" /></Stroke>;
export const IcLeaf: FC<{ size?: number; color?: string }> = (p) => <Stroke {...p}><path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15" /><path d="M5 19l7-7" /></Stroke>;
export const IcPause: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M9 5v14M15 5v14" /></Stroke>;
export const IcPlay: FC<{ size?: number }> = ({ size = 16 }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg>
);
export const IcUp: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M12 19V5M6 11l6-6 6 6" /></Stroke>;
export const IcChat: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M4 5h16v11H9l-5 4z" /></Stroke>;
export const IcClose: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M6 6l12 12M18 6L6 18" /></Stroke>;
export const IcBolt: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></Stroke>;
export const IcChevron: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M9 6l6 6-6 6" /></Stroke>;
export const IcDisk: FC<{ size?: number }> = (p) => <Stroke {...p}><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6" /></Stroke>;

export const BatteryIcon: FC<{ level: number; charging: boolean }> = ({ level, charging }) => (
  <svg aria-hidden="true" width="26" height="20" viewBox="0 0 26 20" fill="none">
    <rect x="1.5" y="3.5" width="20" height="13" rx="3.5" stroke="#2A1F3D" strokeWidth="2.2" />
    <rect x="4" y="6" width={Math.max(1, 15 * level)} height="8" rx="1.5" fill={level < 0.2 ? "#E8407F" : "#2FB866"} />
    <path d="M24 8v4" stroke="#2A1F3D" strokeWidth="2.4" strokeLinecap="round" />
    {charging && <path d="M12.5 4.5L9 10.5h3.5L10.5 15.5" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />}
  </svg>
);

// Logo Kumo : le petit nuage dans sa tuile.
export const KumoMark: FC<{ size?: number; face?: boolean }> = ({ size = 32, face = true }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 120 120">
    <defs>
      <linearGradient id="kumo-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#4F7BFF" />
        <stop offset="1" stopColor="#8A5CFF" />
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="112" height="112" rx="34" fill="url(#kumo-g)" />
    <g fill="#FFFFFF">
      <circle cx="42" cy="66" r="17" /><circle cx="60" cy="52" r="22" /><circle cx="79" cy="66" r="16" />
      <rect x="34" y="62" width="54" height="20" rx="10" />
    </g>
    {face && (
      <>
        <circle cx="52" cy="63" r="4.5" fill="#2A1F3D" /><circle cx="70" cy="63" r="4.5" fill="#2A1F3D" />
      </>
    )}
  </svg>
);

// Fiche d'un jeu : temps, dates, succès, durée de vie.
export const IcClock: FC<{ size?: number }> = (p) => <Stroke {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Stroke>;
export const IcCalendar: FC<{ size?: number }> = (p) => <Stroke {...p}><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></Stroke>;
export const IcTrophy: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v3.5M8.5 21h7M9.5 17.5h5" /></Stroke>;
export const IcHourglass: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M6.5 3h11M6.5 21h11M7.5 3c0 5 4.5 6 4.5 9s-4.5 4-4.5 9M16.5 3c0 5-4.5 6-4.5 9s4.5 4 4.5 9" /></Stroke>;
export const IcBook: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" /></Stroke>;
export const IcSparkle: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" /></Stroke>;
// Fiche du jeu (cadre, image, lignes de texte) et options (engrenage) : boutons ronds de la tuile « Reprendre ».
export const IcSheet: FC<{ size?: number }> = (p) => (
  <Stroke {...p}><rect x="4" y="2.8" width="16" height="18.4" rx="2.6" /><rect x="7.4" y="6" width="9.2" height="5.4" rx="1" /><path d="M7.4 14.6h9.2M7.4 17.8h5.6" /></Stroke>
);
export const IcGear: FC<{ size?: number }> = (p) => (
  <Stroke {...p}>
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
    <circle cx="12" cy="12" r="3" />
  </Stroke>
);
export const IcInfo: FC<{ size?: number }> = (p) => <Stroke {...p}><circle cx="12" cy="12" r="9.5" /><path d="M12 11v6M12 7.5v.2" /></Stroke>;
export const IcThumb: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M7 10v11H3V10zM7 10l4-8c1.7 0 2.8 1.3 2.4 3L13 9h6a2 2 0 0 1 2 2.3l-1.4 7.4A3 3 0 0 1 16.7 21H7" /></Stroke>;
export const IcStar: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" /></Stroke>;
export const IcUser: FC<{ size?: number }> = (p) => <Stroke {...p}><circle cx="12" cy="8" r="4" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></Stroke>;
export const IcDeck: FC<{ size?: number }> = (p) => <Stroke {...p}><rect x="2.5" y="6" width="19" height="12" rx="4" /><rect x="8" y="9" width="8" height="6" rx="1" /><circle cx="5.5" cy="12" r=".8" /><circle cx="18.5" cy="12" r=".8" /></Stroke>;
export const IcLayers: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 13l9 5 9-5" /></Stroke>;
export const IcDice: FC<{ size?: number }> = (p) => <Stroke {...p}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor" /></Stroke>;
export const IcCamera: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></Stroke>;
export const IcCheck: FC<{ size?: number }> = (p) => <Stroke {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></Stroke>;
export const IcPad: FC<{ size?: number }> = (p) => (
  <Stroke {...p}><path d="M7.5 8h9a4 4 0 0 1 3.9 3.2l.8 4.3a2.4 2.4 0 0 1-4.2 2L15.5 16h-7L7 17.5a2.4 2.4 0 0 1-4.2-2l.8-4.3A4 4 0 0 1 7.5 8z" /><path d="M8 10.8v3.4M6.3 12.5h3.4" /></Stroke>
);
export const IcStats: FC<{ size?: number }> = (p) => (
  <Stroke {...p}><path d="M5 19v-5M10 19V9M15 19v-7M20 19V5" /></Stroke>
);
