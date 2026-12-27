import { FC, useState } from "react";
import { IconId, iconSvg } from "./iconset";

// Icônes de l'interface : jeu « Arcade néon » de iconset.tsx (currentColor). Les noms et props restent ceux d'avant.
// L'icône se comporte comme un <svg> enfant direct (enveloppe en display: contents) ; une couleur passée la teinte.
const Ic: FC<{ n: IconId; size: number; color?: string }> = ({ n, size, color }) => (
  <span style={{ display: "contents", color }} dangerouslySetInnerHTML={{ __html: iconSvg(n, size) }} />
);
const make = (n: IconId, def = 26): FC<{ size?: number; color?: string }> => ({ size = def, color }) => <Ic n={n} size={size} color={color} />;

export const IcSliders = make("reglages");
export const IcGauge = make("performance");
export const IcDownload = make("telechargement");
export const IcFriends = make("amis");
export const IcPower = make("alimentation");
export const IcGrid = make("grille");
export const IcSun = make("luminosite");
export const IcVolume = make("volume");
export const IcWifi = make("wifi");
export const IcPlane = make("avion");
export const IcBluetooth = make("bluetooth");
export const IcMoon = make("nuit");
export const IcBellOff = make("ne-pas-deranger");
export const IcLeaf = make("eco");
export const IcPause = make("pause");
export const IcPlay = make("jouer", 16);
export const IcUp = make("monter");
export const IcChat = make("discussion");
export const IcClose = make("fermer");
export const IcBolt = make("eclair");
export const IcChevron = make("aller");
export const IcDisk = make("stockage");

// Fiche d'un jeu : temps, dates, succès, durée de vie, boutons ronds de la tuile « Reprendre ».
export const IcClock = make("temps");
export const IcCalendar = make("calendrier");
export const IcTrophy = make("trophee");
export const IcStats = make("statistiques");
export const IcHourglass = make("duree");
export const IcSparkle = make("nouveau");
export const IcSheet = make("fiche");
export const IcGear = make("options");
export const IcInfo = make("info");
export const IcStar = make("note-vide");
export const IcDeck = make("steam-deck");
export const IcDice = make("de");
export const IcCamera = make("captures");
export const IcCheck = make("coche");
export const IcPad = make("manette");

// Batterie : trois segments selon le niveau, éclair quand elle charge ; rose sous 20 % (sinon couleur du texte).
export const BatteryIcon: FC<{ level: number; charging: boolean; size?: number }> = ({ level, charging, size = 26 }) => {
  const n: IconId = charging ? "batterie-charge" : level < 0.2 ? "batterie-faible" : level < 0.7 ? "batterie-moyenne" : "batterie-pleine";
  return <Ic n={n} size={size} color={level < 0.2 ? "#E8407F" : undefined} />;
};

// Logo Kumo : le petit nuage dans sa tuile.
let kumoMarkSeq = 0;
export const KumoMark: FC<{ size?: number; face?: boolean }> = ({ size = 32, face = true }) => {
  const [gid] = useState(() => `kumo-g-${++kumoMarkSeq}`);
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 120 120">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4F7BFF" />
          <stop offset="1" stopColor="#8A5CFF" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="112" height="112" rx="34" fill={`url(#${gid})`} />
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
};

