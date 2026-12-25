// Mises à jour de Kumo : la dernière release GitHub est comparée à la version installée.
// L'installation passe par Decky lui-même (même chemin que son magasin) : Decky télécharge
// le zip et demande confirmation avant de remplacer Kumo.
import { callable, toaster } from "@decky/api";
import { t } from "./i18n";
import { runningGame } from "./steam";
import { showUpdatePrompt } from "./ui/Notes";

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ReleaseInfo {
  latest: string;
  url?: string | null;
  sha256?: string;
  page?: string | null;
  notes?: string;
  prerelease?: boolean;
  newer?: boolean;
}

export interface UpdateInfo {
  current: string;
  currentBeta?: boolean;
  latest?: string;
  url?: string | null;
  sha256?: string;
  page?: string | null;
  notes?: string;
  prerelease?: boolean;
  newer?: boolean;
  stable?: ReleaseInfo | null;
  beta?: ReleaseInfo | null;
  error?: string;
}

const BETA_KEY = "kumo:beta";
export const betaChannelOn = (): boolean => {
  try { return localStorage.getItem(BETA_KEY) === "1"; } catch { return false; }
};
export const setBetaChannelOn = (on: boolean) => {
  try { localStorage.setItem(BETA_KEY, on ? "1" : "0"); } catch { /* stockage indisponible */ }
};

const check = callable<[force: boolean, beta: boolean], UpdateInfo>("update_check");
const UPDATE = 2; // InstallType.UPDATE de Decky

export const checkUpdate = (force = false, beta = betaChannelOn()): Promise<UpdateInfo | null> =>
  check(force, beta).catch(() => null);

// L'empreinte sha256 publiée par GitHub est transmise à Decky, qui refuse un zip différent.
export async function installUpdate(info: { url?: string | null; latest?: string; sha256?: string } | null | undefined): Promise<boolean> {
  if (!info?.url || !info.latest) return false;
  try {
    await (window as any).DeckyBackend.call("utilities/install_plugin", info.url, "Kumo", info.latest, info.sha256 || "", UPDATE);
    return true;
  } catch (e) {
    console.error("[Kumo] mise à jour", e);
    return false;
  }
}

// Au démarrage : une proposition centrée par nouvelle version (Oui / Non), pas à chaque lancement.
// Si un jeu est déjà en cours, on n'interrompt pas la partie : simple toast discret.
export async function notifyUpdate() {
  const info = await checkUpdate(false, betaChannelOn());
  if (!info?.newer || !info.latest || !info.url) return;
  try {
    if (localStorage.getItem("kumo:update-notified") === info.latest) return;
    localStorage.setItem("kumo:update-notified", info.latest);
  } catch { /* stockage indisponible : on prévient quand même */ }
  if (runningGame()) {
    toaster.toast({
      title: info.prerelease ? t("Kumo {v} (bêta) est disponible", { v: info.latest }) : t("Kumo {v} est disponible", { v: info.latest }),
      body: t("Ouvre Kumo dans le menu Decky pour mettre à jour."),
    });
    return;
  }
  showUpdatePrompt(info.latest, info.notes ?? "", !!info.prerelease, async () => {
    if (!(await installUpdate(info))) {
      toaster.toast({ title: "Kumo", body: t("La mise à jour n'a pas pu démarrer.") });
    }
  });
}
