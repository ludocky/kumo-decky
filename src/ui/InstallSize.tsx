// Place demandée par un jeu, dans le bouton « Installer » (maquette BB2). Steam la donne avant l'installation ; pour une
// autre boutique, Unifideck garde la place (GOG) ou seulement le poids du téléchargement (Epic, Amazon) : flèche au lieu
// du disque. Taille inconnue : rien, le bouton reste simple.
import { callable } from "@decky/api";
import { FC, useEffect, useState } from "react";
import { t } from "../i18n";
import * as L from "../library";
import { KIcon } from "./iconset";

/* eslint-disable @typescript-eslint/no-explicit-any */
const storeSize = callable<[appid: number], [number, boolean]>("store_size");
// Plus grande place libre parmi les disques branchés (on choisit le disque à l'installation) ; null si inconnue.
export function mostFree(folders: any[] | null | undefined): number | null {
  const l = (folders ?? []).filter((f) => f?.bIsMounted !== false && Number(f?.nCapacity) > 0).map((f) => Number(f.nFreeSpace) || 0);
  return l.length ? Math.max(...l) : null;
}
export const SizePill: FC<{ g: L.Game; d: any }> = ({ g, d }) => {
  const steam = g.raw?.app_type !== L.SHORTCUT_TYPE;
  const [other, setOther] = useState<[number, boolean]>([0, false]);
  const [free, setFree] = useState<number | null>(null);
  useEffect(() => {
    let on = true;
    setOther([0, false]);
    if (!steam) storeSize(g.appid).then((x) => on && x && setOther(x)).catch(() => {});
    (async () => { try { const f = mostFree(await (window as any).SteamClient.InstallFolder.GetInstallFolders()); if (on) setFree(f); } catch { /* place libre inconnue */ } })();
    return () => { on = false; };
  }, [g.appid, steam]);
  const [need, load] = steam ? [Number(d?.lDiskSpaceRequiredBytes) || 0, false] : other;
  if (need <= 0) return null;
  const lack = free !== null && need > free;
  return <span className={`kp-cine-sz${lack ? " kp-no" : ""}`}><KIcon n={load ? "telechargement" : "stockage"} />
    {!lack ? L.sizeText(need) : load ? t("Pas assez de place") : t("Il manque {s}", { s: L.sizeText(need - free!) })}</span>;
};
