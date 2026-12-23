// Mises à jour de Kumo : la dernière release GitHub est comparée à la version installée.
// L'installation passe par Decky lui-même (même chemin que son magasin) : Decky télécharge
// le zip et demande confirmation avant de remplacer Kumo.
import { callable, toaster } from "@decky/api";
import { t } from "./i18n";

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface UpdateInfo { current: string; latest?: string; url?: string | null; page?: string | null; notes?: string; newer?: boolean; error?: string }

const check = callable<[force: boolean], UpdateInfo>("update_check");
const UPDATE = 2; // InstallType.UPDATE de Decky

export const checkUpdate = (force = false): Promise<UpdateInfo | null> => check(force).catch(() => null);

export async function installUpdate(info: UpdateInfo): Promise<boolean> {
  if (!info.url || !info.latest) return false;
  try {
    await (window as any).DeckyBackend.call("utilities/install_plugin", info.url, "Kumo", info.latest, false, UPDATE);
    return true;
  } catch (e) {
    console.error("[Kumo] mise à jour", e);
    return false;
  }
}

// Au démarrage : une notification par nouvelle version, pas à chaque lancement.
export async function notifyUpdate() {
  const info = await checkUpdate(false);
  if (!info?.newer || !info.latest) return;
  try {
    if (localStorage.getItem("kumo:update-notified") === info.latest) return;
    localStorage.setItem("kumo:update-notified", info.latest);
  } catch { /* stockage indisponible : on prévient quand même */ }
  toaster.toast({
    title: t("Kumo {v} est disponible", { v: info.latest }),
    body: t("Ouvre Kumo dans le menu Decky pour mettre à jour."),
  });
}
