// Notes ProtonDB : demandées au backend une fois par jeu, puis gardées en mémoire pendant la session.
import { callable } from "@decky/api";
import { t } from "./i18n";

export type Tier = "platinum" | "gold" | "silver" | "bronze" | "borked";
export const TIERS: Record<Tier, string> = { platinum: t("Platine"), gold: t("Or"), silver: t("Argent"), bronze: t("Bronze"), borked: t("Injouable") };

const get = callable<[appid: number, name: string, steam: boolean], { tier?: string; total?: number; error?: string }>("protondb_get");
const known = new Map<number, { tier: Tier | null; total: number }>();
const waiting = new Map<number, Promise<{ tier: Tier | null; total: number } | null>>();

export const cachedTier = (appid: number) => known.get(appid);

export function loadTier(appid: number, name: string, steam: boolean) {
  const k = known.get(appid);
  if (k) return Promise.resolve(k);
  let p = waiting.get(appid);
  if (!p) {
    p = get(appid, name, steam)
      .then((r) => {
        if (!r || r.error) return null; // site injoignable : on réessaiera plus tard
        const v = { tier: (r.tier && r.tier in TIERS ? r.tier : null) as Tier | null, total: r.total ?? 0 };
        known.set(appid, v);
        return v;
      })
      .catch(() => null)
      .finally(() => waiting.delete(appid));
    waiting.set(appid, p);
  }
  return p;
}
