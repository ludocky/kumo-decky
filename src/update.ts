// Mises à jour de Kumo : la dernière release GitHub est comparée à la version installée.
// L'installation passe par Decky lui-même (même chemin que son magasin) : Decky télécharge
// le zip et demande confirmation avant de remplacer Kumo.
import { callable, toaster } from "@decky/api";
import { t } from "./i18n";
import { every } from "./playing";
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

// Mise à jour en attente (stable, ou bêta si le canal est activé) : pastille sur l'icône de Kumo dans Decky
// (maquette AB2). Recalculée à chaque vérification, quelle qu'en soit l'origine.
let pending = false;
const pendingListeners = new Set<(v: boolean) => void>();
export const updatePending = () => pending;
export const onUpdatePending = (l: (v: boolean) => void) => { pendingListeners.add(l); return () => { pendingListeners.delete(l); }; };
const setPending = (v: boolean) => { if (v === pending) return; pending = v; pendingListeners.forEach((l) => l(v)); };

export const checkUpdate = (force = false, beta = betaChannelOn()): Promise<UpdateInfo | null> =>
  check(force, beta).then((r) => {
    if (r && !r.error) setPending(!!(r.stable?.newer || (beta && r.beta?.newer)));
    return r;
  }).catch(() => null);

// L'empreinte sha256 publiée par GitHub est transmise à Decky, qui refuse un zip différent.
export async function installUpdate(info: { url?: string | null; latest?: string; sha256?: string } | null | undefined): Promise<boolean> {
  if (!info?.url || !info.latest) return false;
  // Sans empreinte, Decky installerait le fichier sans le contrôler : on refuse (elle est redemandée à GitHub ensuite).
  if (!/^[0-9a-f]{64}$/i.test(info.sha256 ?? "")) { console.warn("[Kumo] mise à jour sans empreinte : refusée"); return false; }
  try {
    await (window as any).DeckyBackend.call("utilities/install_plugin", info.url, "Kumo", info.latest, info.sha256 || "", UPDATE);
    return true;
  } catch (e) {
    console.error("[Kumo] mise à jour", e);
    return false;
  }
}

// Au démarrage : une proposition centrée par nouvelle version (Oui / Non), pas à chaque lancement.
// Si un jeu est déjà en cours, ou pour une vérification faite plus tard (quiet), on n'interrompt rien : simple toast.
export async function notifyUpdate(quiet = false) {
  lastCheck = Date.now();
  const info = await checkUpdate(false, betaChannelOn());
  if (!info?.newer || !info.latest || !info.url || !info.sha256) return;
  try {
    if (localStorage.getItem("kumo:update-notified") === info.latest) return;
    localStorage.setItem("kumo:update-notified", info.latest);
  } catch { /* stockage indisponible : on prévient quand même */ }
  if (quiet || runningGame()) {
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

// 15 s après le démarrage (sans ralentir Steam), puis toutes les 6 heures si Steam reste ouvert.
const CHECK_MS = 6 * 3600 * 1000;
let lastCheck = 0;
let firstTimer: number | undefined;
let stopWatch: (() => void) | null = null;
export const checkDue = (now = Date.now()) => lastCheck > 0 && now - lastCheck >= CHECK_MS;
export function startUpdateWatch() {
  stopUpdateWatch();
  firstTimer = window.setTimeout(() => { notifyUpdate(); }, 15000);
  stopWatch = every(10 * 60 * 1000, () => { if (checkDue()) notifyUpdate(true); });
}
export function stopUpdateWatch() {
  window.clearTimeout(firstTimer);
  stopWatch?.();
  stopWatch = null;
}
