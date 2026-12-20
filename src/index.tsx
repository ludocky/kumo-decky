import { t } from "./i18n";
import { ButtonItem, DropdownItem, PanelSection, PanelSectionRow, staticClasses, ToggleField } from "@decky/ui";
import { definePlugin } from "@decky/api";
import { useState } from "react";
import { startPages, stopPages } from "./pages";
import { startPatcher, stopPatcher } from "./patcher";
import { startQuickAccessTheme, stopQuickAccessTheme } from "./quickaccess";
import { menuStore } from "./steam";
import { KumoMark } from "./ui/icons";
import { GLYPH_STYLES, GlyphStyle, setGlyphStyle, useGlyphStyle } from "./ui/glyphs";

// Chaque partie de Kumo peut être coupée séparément depuis le menu Decky.
const PARTS = {
  menu: { label: t("Remplacer le menu Steam"), desc: t("Le bouton Steam ouvre le panneau Kumo."), start: startPatcher, stop: stopPatcher },
  pages: { label: t("Remplacer l'accueil"), desc: t("Accueil et collections aux couleurs de Kumo."), start: startPages, stop: stopPages },
  qam: { label: t("Habiller le volet de droite"), desc: t("Le menu d'accès rapide (···) aux couleurs de Kumo."), start: startQuickAccessTheme, stop: stopQuickAccessTheme },
} as const;
type Part = keyof typeof PARTS;

const isOn = (p: Part) => {
  try { return localStorage.getItem(`kumo:${p}`) !== "0"; } catch { return true; }
};
const setOn = (p: Part, on: boolean) => {
  try { localStorage.setItem(`kumo:${p}`, on ? "1" : "0"); } catch { /* stockage indisponible */ }
  if (on) PARTS[p].start(); else PARTS[p].stop();
};

// Ancien réglage (version 0.1) : « kumo:enabled » pilotait le menu.
try {
  const old = localStorage.getItem("kumo:enabled");
  if (old !== null) { localStorage.setItem("kumo:menu", old); localStorage.removeItem("kumo:enabled"); }
} catch { /* rien */ }

function Content() {
  const glyphs = useGlyphStyle();
  const [state, setState] = useState(() => Object.fromEntries((Object.keys(PARTS) as Part[]).map((p) => [p, isOn(p)])) as Record<Part, boolean>);
  return (
    <PanelSection title="Kumo">
      {(Object.keys(PARTS) as Part[]).map((p) => (
        <PanelSectionRow key={p}>
          <ToggleField label={PARTS[p].label} description={PARTS[p].desc} checked={state[p]}
            onChange={(v) => { setState({ ...state, [p]: v }); setOn(p, v); }} />
        </PanelSectionRow>
      ))}
      <PanelSectionRow>
        <DropdownItem label={t("Boutons affichés")} description={t("Selon ta manette. Xbox par défaut.")}
          rgOptions={GLYPH_STYLES} selectedOption={glyphs} onChange={(o) => setGlyphStyle(o.data as GlyphStyle)} />
      </PanelSectionRow>
      <PanelSectionRow>
        <ButtonItem layout="below" disabled={!state.menu} onClick={() => { menuStore()?.CloseSideMenus(); setTimeout(() => menuStore()?.OpenMainMenu(), 150); }}>
          {t("Ouvrir le panneau Kumo")}
        </ButtonItem>
      </PanelSectionRow>
    </PanelSection>
  );
}

export default definePlugin(() => {
  (Object.keys(PARTS) as Part[]).forEach((p) => { if (isOn(p)) PARTS[p].start(); });
  return {
    name: "Kumo",
    titleView: <div className={staticClasses.Title}>Kumo · Breathe. Play.</div>,
    content: <Content />,
    icon: <KumoMark size={20} face={false} />,
    onDismount() {
      (Object.keys(PARTS) as Part[]).forEach((p) => PARTS[p].stop());
    },
  };
});
