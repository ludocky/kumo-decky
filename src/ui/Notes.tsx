// Notes de version : le texte de la release GitHub, dans la langue de Steam, affiché dans une fenêtre
// ouverte depuis le menu Decky de Kumo. Seules les puces sont gardées (pas les consignes d'installation).
import { ConfirmModal, showModal } from "@decky/ui";
import { Fragment } from "react";
import { isFr, t } from "../i18n";

interface Item { text: string; sub: boolean }

// Section 🇫🇷 ou 🇬🇧 de la release (la première si la langue manque), puces « - » et sous-puces.
export function parseNotes(body: string): Item[] {
  const parts = body.split(/^##\s+/m).filter((x) => x.trim());
  const flag = isFr ? "🇫🇷" : "🇬🇧";
  const part = parts.find((x) => x.startsWith(flag)) ?? parts.find((x) => /^(🇫🇷|🇬🇧)/.test(x)) ?? parts[0] ?? "";
  return part.split("\n")
    .map((l) => /^(\s*)[-*]\s+(.*)$/.exec(l.replace(/\r$/, "")))
    .filter((m): m is RegExpExecArray => !!m && !!m[2].trim())
    .map((m) => ({ text: m[2].trim(), sub: m[1].length >= 2 }));
}

// **gras** et `code` du texte GitHub, le reste tel quel.
const rich = (s: string) => s.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((p, i) =>
  p.startsWith("**") ? <b key={i}>{p.slice(2, -2)}</b>
    : p.startsWith("`") ? <code key={i}>{p.slice(1, -1)}</code>
    : <Fragment key={i}>{p}</Fragment>);

export function showNotes(version: string, body: string) {
  const items = parseNotes(body);
  showModal(
    <ConfirmModal strTitle={t("Kumo {v} · Nouveautés", { v: version })} strOKButtonText={t("Fermer")} bAlertDialog>
      {items.length === 0 ? t("Pas de notes pour cette version.") : (
        <ul style={{ margin: 0, paddingLeft: "1.2em", lineHeight: 1.45, maxHeight: "50vh", overflowY: "auto" }}>
          {items.map((it, i) => (
            <li key={i} style={{ marginLeft: it.sub ? "1.2em" : 0, marginBottom: ".45em", listStyle: it.sub ? "circle" : "disc" }}>{rich(it.text)}</li>
          ))}
        </ul>
      )}
    </ConfirmModal>,
  );
}

// Fenêtre centrée proposant la mise à jour au démarrage (Oui / Non, en français et en anglais).
export function showUpdatePrompt(version: string, body: string, prerelease: boolean, onConfirm: () => void) {
  const items = parseNotes(body);
  const title = prerelease ? t("Kumo {v} (bêta) est disponible", { v: version }) : t("Kumo {v} est disponible", { v: version });
  showModal(
    <ConfirmModal
      strTitle={title}
      strOKButtonText={t("Oui, mettre à jour")}
      strCancelButtonText={t("Non, plus tard")}
      onOK={onConfirm}>
      <p style={{ margin: "0 0 12px" }}>{t("Voulez-vous mettre à jour Kumo maintenant ?")}</p>
      {items.length > 0 && (
        <ul style={{ margin: 0, paddingLeft: "1.2em", lineHeight: 1.45, maxHeight: "38vh", overflowY: "auto" }}>
          {items.map((it, i) => (
            <li key={i} style={{ marginLeft: it.sub ? "1.2em" : 0, marginBottom: ".4em", listStyle: it.sub ? "circle" : "disc" }}>{rich(it.text)}</li>
          ))}
        </ul>
      )}
    </ConfirmModal>,
  );
}
