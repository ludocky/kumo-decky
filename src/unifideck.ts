// Installer un jeu Epic, GOG ou Amazon sans quitter la fiche : Kumo passe la demande à Unifideck, comme son propre bouton.
// Les autres boutiques, et tout ce que Kumo ne sait pas demander (anti-triche…), gardent la page de Steam.
import { locale, t } from "./i18n";

/* eslint-disable @typescript-eslint/no-explicit-any */
const w = window as any;
const STORES = new Set(["epic", "gog", "amazon"]);
export interface Choice { id: string; label: string }
type Ask = (title: string, list: Choice[], pick: (id: string) => void) => void;
export type Outcome = "ok" | "page" | "place" | "refus"; // page : à finir sur la page de Steam

// Réponse d'Unifideck ({ success, error, data }) ; muet après « ms » : erreur.
async function ask(method: string, ms: number, ...args: unknown[]): Promise<any> {
  let late: number | undefined;
  const r = await Promise.race([
    w.DeckyBackend.call("loader/call_plugin_method", "Unifideck", method, ...args),
    new Promise<never>((_, no) => { late = window.setTimeout(() => no(new Error("Unifideck muet")), ms); }),
  ]).finally(() => window.clearTimeout(late));
  return r;
}
const data = (r: any) => { if (!r || r.success !== true) throw new Error(String(r?.error ?? "réponse illisible")); return r.data; };

const langName = (id: string): string => { try { return new Intl.DisplayNames([locale], { type: "language" }).of(id) ?? id; } catch { return id; } };

// Disques proposés par Unifideck, celui par défaut en tête.
export function diskChoices(d: any, free: (gb: number) => string): Choice[] {
  return ((d?.locations ?? []) as any[]).filter((l) => l?.available && l.id && l.id !== "custom")
    .sort((a, b) => Number(b.id === d.default) - Number(a.id === d.default))
    .map((l) => ({ id: String(l.id), label: `${l.id === "internal" ? t("Disque interne") : /\((.+)\)/.exec(l.label)?.[1] ?? l.label} · ${free(Number(l.free_space_gb) || 0)}` }));
}

let busy = false;
// Rend « false » si la page de Steam doit s'ouvrir tout de suite. Sinon « done » reçoit la suite ; rien si on ferme un menu.
export function installOther(appid: number, menu: Ask, free: (gb: number) => string, done: (o: Outcome) => void): boolean {
  if (!w.DeckyBackend?.call || !w.DeckyPluginLoader?.plugins?.some?.((p: any) => p.name === "Unifideck")) return false;
  if (busy) return true;
  busy = true;
  const end = (o: Outcome) => { busy = false; done(o); };
  (async () => {
    const g = data(await ask("get_game_info", 6000, appid));
    if (!STORES.has(g?.store) || !g.store_game_id || g.installed || (g.tags ?? []).includes("claim_required")) { end("page"); return; }
    const [anti, disks, lang] = await Promise.all([
      ask("get_anticheat_status", 8000, g.store, g.store_game_id).then(data),
      ask("get_storage_locations", 8000).then(data),
      ask(...(g.store === "gog" ? ["get_gog_game_languages", 15000, g.store_game_id] : ["get_install_languages", 15000, g.store, g.store_game_id]) as [string, number, ...unknown[]]).then(data),
    ]);
    const list = diskChoices(disks, free);
    if (anti?.applies || !list.length) { end("page"); return; }
    const go = async (storage: string, language?: string) => {
      busy = true;
      try {
        const r = await ask("install_game", 30000, g.store, g.store_game_id, { storage, title: g.title, ...(language ? { language } : {}) });
        const err = String(r?.error ?? "");
        end(r?.success === true || /^already_(queued|running)/.test(err) ? "ok" : /space|place/i.test(err) ? "place" : "refus");
      } catch { end("refus"); }
    };
    const langs = ((lang?.languages ?? []) as unknown[]).map(String);
    const speak = (storage: string) => {
      if (langs.length < 2) { go(storage, langs[0] ?? (lang?.follow_ui ? locale : undefined)); return; }
      const names = langs.map((id) => ({ id, label: String(lang.labels?.[id] ?? langName(id)) }));
      menu(t("Langue du jeu"), names, (id) => go(storage, id));
    };
    busy = false; // un menu fermé sans choix ne bloque pas le bouton
    if (list.length > 1) menu(t("Où l'installer ?"), list, speak); else speak(list[0].id);
  })().catch((e) => { console.warn("[Kumo] installation par Unifideck", e); end("page"); });
  return true;
}
