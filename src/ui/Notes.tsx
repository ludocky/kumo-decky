// Notes de version : le texte de la release GitHub, dans la langue de Steam, affiché dans une fenêtre
// ouverte depuis le menu Decky de Kumo. Seules les puces sont gardées (pas les consignes d'installation).
import { ConfirmModal } from "@decky/ui";
import { Fragment, ReactNode, useEffect, useRef, useState } from "react";
import { isFr, t } from "../i18n";
import { Glyph } from "./glyphs";
import { openModal } from "./Safe";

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

// **gras**, *italique* (y compris dans du gras) et `code` du texte GitHub.
const inline = (s: string): ReactNode[] => s.split(/(`[^`]+`|\*[^*]+\*)/).map((p, i) =>
  p.startsWith("`") ? <code key={i}>{p.slice(1, -1)}</code>
    : p.startsWith("*") && p.endsWith("*") && p.length > 2 ? <em key={i}>{p.slice(1, -1)}</em>
    : <Fragment key={i}>{p}</Fragment>);
const rich = (s: string) => s.split(/(\*\*.*?\*\*)/).map((p, i) =>
  p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <b key={i}>{inline(p.slice(2, -2))}</b>
    : <Fragment key={i}>{inline(p)}</Fragment>);

const NotesList = ({ items, maxHeight }: { items: Item[]; maxHeight: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  const scrollBy = (dy: number) => {
    const el = ref.current;
    if (!el) return false;
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 2) return false;
    if ((dy < 0 && el.scrollTop <= 1) || (dy > 0 && el.scrollTop >= max - 1)) return false;
    el.scrollBy({ top: dy, behavior: "smooth" });
    return true;
  };
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const win = el.ownerDocument.defaultView ?? window;
    const check = () => setOver(el.scrollHeight > el.clientHeight + 4);
    check();
    const t1 = win.setTimeout(check, 80);
    // Le texte ne prend jamais la sélection : elle reste, visible, sur Fermer / Oui. LT / RT (boutons 7 / 8), haut et bas (9 / 10)
    // le font défiler de là.
    const dlg = el.closest(".DialogContent") ?? el.ownerDocument;
    const onBtn = (evt: any) => {
      const b = evt?.detail?.button;
      if (b === 7 || b === 8) scrollBy(b === 7 ? -220 : 220);
    };
    const onDir = (evt: any) => {
      const b = evt?.detail?.button;
      if ((b === 9 || b === 10) && scrollBy(b === 9 ? -110 : 110)) { evt.preventDefault(); evt.stopPropagation(); }
    };
    dlg.addEventListener("vgp_onbuttondown", onBtn);
    dlg.addEventListener("vgp_ondirection", onDir);
    return () => { win.clearTimeout(t1); dlg.removeEventListener("vgp_onbuttondown", onBtn); dlg.removeEventListener("vgp_ondirection", onDir); };
  }, [items]);
  return (
    <div>
      <div ref={ref} style={{ maxHeight, overflowY: "auto", paddingRight: 8 }}>
        <ul style={{ margin: 0, paddingLeft: "1.2em", lineHeight: 1.45 }}>
          {items.map((it, i) => (
            <li key={i} style={{ marginLeft: it.sub ? "1.2em" : 0, marginBottom: ".45em", listStyle: it.sub ? "circle" : "disc" }}>{rich(it.text)}</li>
          ))}
        </ul>
      </div>
      {over && (
        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 6, marginTop: 8, fontSize: 12.5, opacity: 0.78 }}>
          <span>{t("Défiler")}</span><Glyph b="lt" /><Glyph b="rt" />
        </div>
      )}
    </div>
  );
};

export function showNotes(version: string, body: string) {
  const items = parseNotes(body);
  openModal("fenêtre des nouveautés", () => (
    <ConfirmModal strTitle={t("Kumo {v} · Nouveautés", { v: version })} strOKButtonText={t("Fermer")} bAlertDialog>
      {items.length === 0 ? t("Pas de notes pour cette version.") : <NotesList items={items} maxHeight="50vh" />}
    </ConfirmModal>
  ));
}

// Fenêtre centrée proposant la mise à jour au démarrage (Oui / Non, en français et en anglais).
export function showUpdatePrompt(version: string, body: string, prerelease: boolean, onConfirm: () => void) {
  const items = parseNotes(body);
  const title = prerelease ? t("Kumo {v} (bêta) est disponible", { v: version }) : t("Kumo {v} est disponible", { v: version });
  openModal("fenêtre des nouveautés", () => (
    <ConfirmModal
      strTitle={title}
      strOKButtonText={t("Oui, mettre à jour")}
      strCancelButtonText={t("Non, plus tard")}
      onOK={onConfirm}>
      <p style={{ margin: "0 0 12px" }}>{t("Voulez-vous mettre à jour Kumo maintenant ?")}</p>
      {items.length > 0 && <NotesList items={items} maxHeight="38vh" />}
    </ConfirmModal>
  ));
}
