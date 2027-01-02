#!/usr/bin/env node
// Tests unitaires rapides côté front : classification des bulles (padtoasts.ts) et couverture i18n.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

// 1. Vérifie les motifs de classification de src/padtoasts.ts (extraits du source réel).
const padSrc = fs.readFileSync(path.join(ROOT, "src/padtoasts.ts"), "utf8");
const extract = (name) => {
  const m = padSrc.match(new RegExp(`const ${name}\\s*=\\s*([^;]+);`));
  if (!m) throw new Error(`Constante introuvable dans padtoasts.ts : ${name}`);
  return Function(`return (${m[1]})`)();
};
const ONLINE_FB = extract("ONLINE_FB");
const GAME_FB = extract("GAME_FB");
const NON_MSG_FRIEND = extract("NON_MSG_FRIEND");

const classify = (title, body, avatar) => {
  const full = title && body ? `${title} ${body}` : title || body;
  const gameMatch = GAME_FB.map((r) => (body ? r.exec(body) : null) ?? r.exec(full)).find(Boolean);
  const onlineMatch = !gameMatch && ONLINE_FB.some((r) => (body && r.test(body)) || r.test(full));
  if (gameMatch || onlineMatch) return gameMatch ? `on:game:${gameMatch[1] || ""}` : "on:online";
  if (avatar && title && body && !NON_MSG_FRIEND.test(body) && !NON_MSG_FRIEND.test(title)) return "msg";
  return "other";
};

const toastCases = [
  ["", "", true, "other"],
  ["Ludocky", "", true, "other"],
  ["Ludocky", "est maintenant en ligne", true, "on:online"],
  ["Ludocky", "En ligne", true, "on:online"],
  ["Ludocky", "is now online", true, "on:online"],
  ["Ludocky", "joue maintenant à Street Fighter 6", true, "on:game:Street Fighter 6"],
  ["Ludocky", "is now playing Street Fighter 6", true, "on:game:Street Fighter 6"],
  ["Ludocky", "En jeu", true, "on:game:"],
  ["Ludocky", "vous invite à jouer à Street Fighter 6", true, "other"],
  ["Ludocky", "Demande d'ami", true, "other"],
  ["Ludocky", "Salut, on se fait un match ?", true, "msg"],
];
for (const [title, body, avatar, expected] of toastCases) {
  const got = classify(title, body, avatar);
  if (got !== expected) throw new Error(`padtoasts FAIL (${title} | ${body}): got ${got}, expected ${expected}`);
}

// 2. Vérifie que toutes les nouvelles clés t("...") de nos modules ont une traduction dans src/i18n.ts.
const i18nSrc = fs.readFileSync(path.join(ROOT, "src/i18n.ts"), "utf8");
const keys = new Set();
for (const m of i18nSrc.matchAll(/^\s*"([^"]+)":\s*"/gm)) keys.add(m[1]);
const IDENTICAL = new Set(["Canada", "France", "Steam", "IGDB", "ScreenScraper", "Wikipédia"]);

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? walk(p) : /\.tsx?$/.test(e.name) ? [p] : [];
});
const missing = [];
for (const file of walk(path.join(ROOT, "src"))) {
  if (file.endsWith("i18n.ts") || file.endsWith("fonts.generated.ts")) continue;
  const txt = fs.readFileSync(file, "utf8");
  for (const m of txt.matchAll(/\bt\(\s*"([^"]+)"/g)) {
    const k = m[1];
    if (!keys.has(k) && !IDENTICAL.has(k)) missing.push(`${path.relative(ROOT, file)}: ${k}`);
  }
}
if (missing.length) {
  throw new Error(`Traductions EN manquantes dans src/i18n.ts :\n  - ${missing.join("\n  - ")}`);
}

// 3. Vrais modules, avec un faux Steam : musique et jaquette visée par Y.
const ts = createRequire(import.meta.url)("typescript");
const loadTs = (file, deps, globals) => {
  const code = ts.transpileModule(fs.readFileSync(path.join(ROOT, file), "utf8"), { compilerOptions: { module: "commonjs", target: "es2022", jsx: ts.JsxEmit.React } }).outputText;
  const mod = { exports: {} };
  const names = Object.keys(globals);
  Function("require", "module", "exports", ...names, code)((n) => deps[n] ?? {}, mod, mod.exports, ...names.map((n) => globals[n]));
  return mod.exports;
};
const check = (cond, what) => { if (!cond) throw new Error(`FAIL : ${what}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const steam = { RunningApps: [] };
const players = [];
const doc = { createElement: () => { const a = { paused: true, volume: 0, ownerDocument: doc, play: async () => { a.paused = false; }, pause: () => { a.paused = true; } }; players.push(a); return a; } };
const bw = { document: doc, URL: { createObjectURL: () => "blob:x", revokeObjectURL: () => {} }, Blob };
const music = loadTs("src/music.ts", {
  "@decky/api": { callable: (n) => async () => (n === "music_state" ? { enabled: true, volume: 0.6, tracks: { 7: { volume: 1 } } } : { data: "AAAA", mime: "audio/mpeg", volume: 1, offset: 0 }) },
  "./steam": { mainWindow: () => ({ BrowserWindow: bw }) },
}, { window: { SteamUIStore: steam, setInterval, clearInterval, setTimeout, clearTimeout }, document: doc, localStorage: { getItem: () => null, setItem: () => {} }, fetch });
const sounding = () => players.some((a) => !a.paused);
let ticket = music.previewTicket();
check(await music.previewUrl("u", ticket) && sounding(), "extrait joué sur la page Musique");
music.stopMusic(0);
check(!sounding(), "extrait arrêté");
const player = players[players.length - 1], playOk = player.play;
player.play = async () => { throw new Error("403"); }; // adresse refusée par YouTube
check(!(await music.previewUrl("u", music.previewTicket())) && !sounding(), "extrait refusé par YouTube : le bouton ne montre pas « pause »");
player.play = playOk;
check(await music.previewUrl("u", music.previewTicket()) && sounding(), "nouvel essai après un refus");
music.stopMusic(0);
ticket = music.previewTicket();
music.stopMusic(0); // page quittée avant la réponse de YouTube
check(!(await music.previewUrl("u", ticket)) && !sounding(), "extrait refusé après avoir quitté la page");
const first = music.previewTicket();
ticket = music.previewTicket();
check(!(await music.previewUrl("a", first)) && (await music.previewUrl("b", ticket)), "seule la dernière écoute demandée joue");
music.stopMusic(0);
steam.RunningApps = [{}];
check(!(await music.previewUrl("u", music.previewTicket())) && !sounding(), "extrait refusé pendant un jeu");
await music.playFor(7, false);
await wait(20);
check(!sounding(), "pas de musique d'Accueil pendant un jeu");
steam.RunningApps = [];
await music.playFor(7, false);
await wait(20);
check(sounding(), "musique d'Accueil hors jeu");
music.stopMusic(0);
check(/onHomeMusic\(\(enabled\)[\s\S]{0,400}?playFor\(src, false,/.test(fs.readFileSync(path.join(ROOT, "src/ui/Pages.tsx"), "utf8")), "le réglage de l'Accueil ne force pas la lecture");

const { keptSelection } = loadTs("src/ui/gridMemory.ts", { "./controls": { isHovering: () => false } }, { window: {} });
const cover = {}, rail = {};
const grid = (active) => ({ ownerDocument: { activeElement: active }, contains: (x) => x === cover });
const games = [{ appid: 1 }, { appid: 2 }];
check(keptSelection(grid(cover), 2, games) === 2, "Y garde la jaquette encore sélectionnée");
check(keptSelection(grid(cover), 3, games) === null, "Y oublie un jeu qui n'est plus affiché");
check(keptSelection(grid(rail), 2, games) === null, "Y oublie le jeu si la manette est sur les rubriques");
check(keptSelection(null, 2, games) === null, "pas de grille");

// Veille du Deck : l'horloge « éveillée » avance de 10 min pendant que l'heure avance de 2 h.
let life = null, up = 0, clock = 1e12;
const FakeDate = class extends Date { static now() { return clock; } };
const session = loadTs("src/session.ts", { "./playtime": { startPlaytimes() {}, playtimeAfter() {}, stopPlaytimes() {} }, "./library": { gameById: () => ({ minutes: 60 }), watchGhost: () => {} }, "./rarity": {}, "./music": { stopForGame: () => {} } },
  { window: { SteamClient: { GameSessions: { RegisterForAppLifetimeNotifications: (f) => { life = f; return {}; } } } }, performance: { now: () => up }, Date: FakeDate });
session.startSessions();
const play = (awakeMs, realMs) => { life({ unAppID: 7, bRunning: true }); up += awakeMs; clock += realMs; life({ unAppID: 7, bRunning: false }); return session.endedSession(); };
check(play(600000, 7200000)?.played === 600000, "la veille n'est pas comptée comme du temps de jeu");
session.dismissSession();
check(play(20000, 7200000) === null, "20 s de jeu et 2 h de veille : pas de résumé");

// Jeu devant, ou laissé en arrière-plan.
let focus = null, t0 = 0;
const playingMod = loadTs("src/playing.ts", { react: {}, "./steam": { runningGame: () => ({ appid: 7 }) } },
  { window: { SteamClient: { System: { UI: { RegisterForFocusChangeEvents: (f) => { focus = f; return {}; } } } } }, Date: class extends Date { static now() { return (t0 += 2000); } } });
check(playingMod.playing(), "premier plan inconnu : le jeu est supposé devant");
playingMod.startFront();
focus({ focusedApp: { appid: 7 } });
check(playingMod.playing(), "jeu devant : Kumo en veille");
focus({ focusedApp: { appid: 769 } });
check(!playingMod.playing(), "Steam devant : Kumo vivant");

// Mes stats : une lecture ratée ne remplace pas les succès connus, et les anciens « 0 » sont relus une fois.
const store = { "kumo:achstats:fr": JSON.stringify({ 1: { lp: 5, done: 3, total: 9, recent: [] }, 2: { lp: 5, done: 0, total: 0, recent: [] } }) };
let answer = () => ({ result: 2 });
const asked = [];
const stats = loadTs("src/achStats.ts", { "./i18n": { locale: "fr" } }, {
  window: { appStore: { allApps: [1, 2].map((appid) => ({ appid, app_type: 1, visible_in_game_list: true, rt_last_time_played: appid === 1 ? 6 : 5 })) },
    SteamClient: { Apps: { GetMyAchievementsForApp: async (id) => { asked.push(id); return answer(id); } } } },
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } });
let sum = await stats.refreshAchievements();
check(sum.done === 3 && sum.total === 9 && asked.length === 2, "hors ligne : succès connus gardés");
answer = (id) => ({ result: 1, data: { rgAchievements: id === "1" ? [{ bAchieved: true, rtUnlocked: 1 }] : [] } });
await stats.refreshAchievements();
sum = await stats.refreshAchievements();
check(sum.total === 1 && asked.length === 4, "de retour en ligne : relus une fois, pas à chaque ouverture");

// Écran de lancement : retiré si le lancement est annulé dans Steam, gardé si le jeu arrive.
let steamApps, ended7 = 0;
const on = {}, reg = (k) => (f) => { on[k] = f; return {}; };
const ui = { RunningApps: [] };
const app = { appid: 7, gameid: "7", display_name: "Jeu", app_type: 1 };
const fast = (f, ms) => setTimeout(f, ms > 60000 ? 1e6 : ms / 100);
const i18n = { t: (x) => x, tn: (_, x) => x, locale: "fr" };
const any = new Proxy({}, { get: (_, k) => (k === "__esModule" ? false : () => undefined) });
const PT = { shortcutMinutes: () => 0 };
const lib = loadTs("src/library.ts", { "./unifideck": {}, "./playtime": PT, "./i18n": new Proxy(i18n, { get: (o, k) => o[k] ?? ((x) => x) }), "./music": any, "./stores": any, "./steam": any, "./rarity": any, react: any, "@decky/api": any, "@decky/ui": any }, {
  window: { SteamUIStore: ui, setTimeout: fast, setInterval: () => 0, clearTimeout, appStore: { GetAppOverviewByAppID: () => app, allApps: [app] },
    SteamClient: { Apps: steamApps = { TerminateApp: () => { ended7++; }, RunGame: () => {}, RegisterForGameActionTaskChange: reg("task"), RegisterForGameActionEnd: reg("end"), RegisterForGameActionShowError: reg("error") },
      System: { UI: { RegisterForFocusChangeEvents: reg("focus") } }, GameSessions: { RegisterForAppLifetimeNotifications: reg("life") } } },
  localStorage: { getItem: () => null, setItem: () => {} }, document: {}, setTimeout: fast });
const game = { appid: 7, gameid: "7", name: "Jeu" };
lib.playGame(game);
on.task(3, "7", "LaunchApp", "ShowLaunchOption");
on.end(9);
await wait(60);
check(lib.currentLaunch(), "fin d'une autre action de Steam : sans effet");
on.end(3);
await wait(60);
check(!lib.currentLaunch(), "lancement annulé : l'écran d'attente se retire");
lib.playGame(game);
on.task(4, "7", "LaunchApp", "Completed");
on.end(4);
await wait(60);
check(lib.currentLaunch(), "jeu lancé : l'écran attend sa fenêtre");
lib.hideLaunch();

// Temps de jeu des jeux hors Steam : demandé à Steam, relu après une partie ; les jeux Steam gardent le leur.
{
  const apps = [{ appid: 1, app_type: 1, minutes_playtime_forever: 9 }, { appid: 2, app_type: 1073741824 }, { appid: 3, app_type: 1073741824, minutes_playtime_forever: 50 }];
  const time = { 1: 99, 2: 6, 3: 40 }, asked = [];
  const env = { window: { setTimeout: fast, clearTimeout, appStore: { allApps: apps, GetAppOverviewByAppID: (id) => apps.find((x) => x.appid === id) },
    SteamClient: { Apps: { GetPlaytime: async (id) => { asked.push(id); return { nPlaytimeForever: time[id] }; } } } }, localStorage: { getItem: () => null, setItem: () => {} }, document: {}, setTimeout: fast };
  const pt = loadTs("src/playtime.ts", {}, env);
  const l4 = loadTs("src/library.ts", { "./unifideck": {}, "./playtime": pt, "./i18n": i18n, "./music": any, "./stores": any, "./steam": any, "./rarity": any, react: any, "@decky/api": any, "@decky/ui": any }, env);
  pt.startPlaytimes(); await wait(10);
  check([1, 2, 3].map((id) => l4.gameById(id).minutes).join() === "9,6,50" && asked.join() === "2,3", "temps des jeux hors Steam");
  time[2] = 31; pt.playtimeAfter(1); pt.playtimeAfter(2); await wait(40);
  check(l4.gameById(2).minutes === 31 && !asked.includes(1), "relu après la partie");
  apps.length = 0; pt.startPlaytimes(1); await wait(80); pt.stopPlaytimes();
}

// Téléchargement : un seul passage de 0 à 100 %, compté sur le jeu et non sur les shaders ; jamais de recul.
{
  const env = { window: { setTimeout, setInterval: () => 0, clearTimeout, SteamUIStore: ui }, localStorage: { getItem: () => null, setItem: () => {} }, document: {}, setTimeout };
  const d3 = loadTs("src/library.ts", { "./unifideck": {}, "./playtime": PT, "./i18n": { ...i18n, dec: (x) => String(Math.round(x * 10) / 10).replace(".", ","), minutesText: (m) => `${m} min`, pctSign: (n) => `${n}\u00a0%`, t: (x, v) => x.replace(/\{(\w+)\}/g, (_, k) => v?.[k]) }, "./music": any, "./stores": any, "./steam": any, "./rarity": any, react: any, "@decky/api": any, "@decky/ui": any }, env);
  const w3 = env.window, me = { display_status: 7 };
  let it = null, ov = {};
  const app3 = { appid: 7, app_type: 1, local_per_client_data: me };
  w3.appStore = { GetAppOverviewByAppID: () => app3 };
  w3.downloadsStore = { GetDownloadItem: () => it, get LocalDownloadOverview() { return ov; } };
  const item = (a, b, o = {}) => ({ appid: 7, queue_index: 0, deferred_time: 0, completed: false, paused: false, buildid: 0,
    update_type_info: [{ has_update: true, completed: false, progress: [{}, {}, { bytes_in_progress: a, bytes_total: b }] }], ...o });
  const txt = () => { const d = d3.downloadOf(7); return d && d3.downloadText(d); };
  it = item(0, 0); ov = { update_appid: 7, update_is_shader: true, overall_percent_complete: 90 };
  check(txt() === "Préparation…", "shaders avant le jeu : préparation, pas 90 %");
  it = item(480, 1000); ov = { update_appid: 7, overall_percent_complete: 48 };
  check(txt() === "Installation · 48 %", "avancement du jeu");
  const lines = (o) => d3.downloadLines({ pct: 48, paused: false, phase: "run", update: false, total: 7.79e9, left: 1, ...o }).join(" | ").replace(/\u00a0/g, " ");
  check(lines({}) === "48 % | 3,7 sur 7,8 Go · 1 min", "bouton BI2 : quantité et temps restant");
  check(lines({ pct: 5 }) === "5 % | 390 Mo sur 7,8 Go · 1 min", "bouton BI2 : unités différentes");
  check(lines({ phase: "pause", left: 0 }) === "En pause | 48 % · 3,7 sur 7,8 Go", "bouton BI2 : en pause");
  check(lines({ pct: 97, total: 107.8e9, left: 0 }) === "97 % | 105 sur 108 Go", "bouton BI2 : gros jeu sans décimale");
  check(lines({ total: 0, left: 0 }) === "48 % | ", "bouton BI2 : taille inconnue");
  check(d3.downloadOf(7).total === 1000 && d3.downloadOf(7).left === 0, "taille lue, temps restant inconnu");
  ov = { update_appid: 7, overall_estimated_time_remaining_sec: 90 };
  check(d3.downloadOf(7).left === 2, "temps restant en minutes");
  it = item(20, 1000);
  check(txt() === "Installation · 48 %", "jamais de recul");
  ov = { update_appid: 7, paused: true };
  check(txt() === "Pause · 48 %" && d3.downloadOf(7).paused, "pause générale de Steam");
  ov = { update_appid: 9 }; it = item(480, 1000, { queue_index: 1 });
  check(txt() === "En attente · 48 %", "un autre jeu passe avant");
  it = null; ov = {}; me.display_status = 23;
  check(d3.downloadOf(7)?.paused === true, "sorti de la file sans être installé : encore à finir");
  it = item(1000, 1000, { completed: true, queue_index: -1 }); me.display_status = 3;
  check(txt() === "Installation · 99 %", "mise en place finale : pas encore Jouer");
  check(d3.downloadOf(7).phase === "end", "mise en place finale : A n'arrête pas les autres téléchargements");
  me.display_status = 11;
  check(d3.downloadOf(7) === null, "installé : Jouer");
  it = item(0, 0);
  check(d3.downloadOf(7) === null, "jouable avec des shaders en file : Jouer");
  me.display_status = 7; it = item(10, 1000); ov = { update_appid: 7 };
  check(txt() === "Installation · 1 %", "nouvelle installation : repart de zéro");
  it = item(300, 1000, { buildid: 55 });
  check(txt() === "Mise à jour · 30 %", "jeu déjà installé : mise à jour");
  // Relevé du 02/01/2027 (jeu Steam de 751 Mo) : la ligne tombe à 0 sur 0 pendant tout le téléchargement.
  app3.appid = 12; me.display_status = 7;
  const d12 = () => { const d = d3.downloadOf(12); return d && `${d.phase} ${d.pct} ${d.total}`; };
  it = item(0, 751); ov = { update_appid: 12 };
  check(d12() === "prep 0 751", "jeu Steam : départ");
  it = item(0, 0); ov = { update_appid: 12, update_is_shader: true, overall_percent_complete: 80, progress: [{}, {}, { bytes_in_progress: 8, bytes_total: 10 }] };
  check(d12() === "prep 0 751", "jeu Steam : les shaders ne comptent pas");
  ov = { update_appid: 12, overall_percent_complete: 31 };
  check(d12() === "run 31 751", "jeu Steam : avancement lu dans le résumé de Steam");
  ov = { update_appid: 12, overall_percent_complete: 40, progress: [{}, {}, { bytes_in_progress: 375.5, bytes_total: 751 }] };
  check(d12() === "run 50 751", "jeu Steam : octets du résumé, s'il les donne");
  ov = { update_appid: 12, update_is_shader: true, overall_percent_complete: 5 };
  check(d12() === "run 50 751", "jeu Steam : shaders au milieu, pas de retour à 0");
  ov = { update_appid: 0, paused: true };
  check(d12() === "pause 50 751", "jeu Steam : en pause, avancement et taille gardés");
  ov = { update_appid: 12, progress: [{}, {}, { bytes_in_progress: 751, bytes_total: 751 }] };
  check(d3.downloadLines(d3.downloadOf(12))[1] === "Mise en place…", "jeu Steam : tout reçu");
  // Jeux Epic, GOG… : lignes d'Unifideck.
  app3.app_type = 1073741824; me.display_status = 11;
  const uni = (p, b, o) => { const x = item(0, b, o); x.update_type_info[0].overall_percent_complete = p; return x; };
  it = uni(0, 0, { appid: 8 });
  const t8 = () => { const d = d3.downloadOf(8); return d && d3.downloadText(d); };
  ov = { update_appid: 9 }; it = uni(35, 0, { queue_index: 1 });
  check(t8() === "Installation · 35 %", "Unifideck : taille inconnue, et pas « En attente » s'il avance");
  it = uni(35, 0, { queue_index: -1, paused: true });
  check(t8() === "Pause · 35 %", "Unifideck : en pause hors de la file");
  it = item(1000, 1000);
  check(d3.downloadOf(8)?.phase === "end" && d3.downloadLines(d3.downloadOf(8))[1] === "Mise en place…", "Unifideck : tout reçu, mise en place en cours");
  it = uni(100, 0, { queue_index: -1, completed: true });
  check(d3.downloadOf(8)?.phase === "end", "Unifideck : fini, sa liste est relue avant « Jouer »");
  app3.app_type = 1073741824; me.display_status = 9; w3.SteamClient = { Installs: { OpenInstallWizard: () => {} } };
  check(d3.installGame(8) === false, "jeu Epic dit « à installer » par Steam : pas sa commande, qui ne fait rien");
  const wiz = { nDiskSpaceRequired: 5, nDiskSpaceAvailable: 9, iUnmountedFolder: -1, strPeerContentServer: "" };
  check(d3.installIsPlain(wiz, 1) && !d3.installIsPlain(wiz, 2) && !d3.installIsPlain(wiz, 0) && !d3.installIsPlain({ ...wiz, nDiskSpaceAvailable: 4 }, 1) && !d3.installIsPlain({}, 1),
    "fenêtre de Steam gardée s'il y a un choix ou pas assez de place");
}

// Installer un jeu Epic, GOG… par Unifideck.
{
  const run = async (o = {}) => {
    const calls = [], menus = [], out = [];
    const rep = { get_game_info: { store: "epic", store_game_id: "x", title: "Jeu", installed: false, tags: [] }, get_anticheat_status: { applies: false },
      get_storage_locations: { default: "internal", locations: [{ id: "ext:1", label: "External Drive (HDD)", available: true, free_space_gb: 20 }, { id: "internal", available: true, free_space_gb: 10 }, { id: "custom", available: true }, { id: "ext:2", available: false }] },
      get_install_languages: { languages: [] }, get_gog_game_languages: { languages: ["fr-FR", "en-US"], labels: { "fr-FR": "Français" } }, install_game: null, ...o };
    const win = { setTimeout, clearTimeout, DeckyPluginLoader: { plugins: [{ name: "Unifideck" }] },
      DeckyBackend: { call: async (_r, _p, m, ...a) => { calls.push([m, ...a]); const v = rep[m]; return v instanceof Error ? { success: false, error: v.message } : { success: true, data: v }; } } };
    const u = loadTs("src/unifideck.ts", { "./i18n": i18n }, { window: win, setTimeout, console: { warn() {} } });
    const started = u.installOther(5, (title, list, pick) => { menus.push([title, ...list.map((x) => x.label)]); pick(list[list.length - 1].id); }, (gb) => `${gb} Go`, (x) => out.push(x));
    await new Promise((r) => setTimeout(r, 20));
    return { started, menus, out: out.join(), last: calls.find((c) => c[0] === "install_game") };
  };
  let r = await run();
  check(r.started && r.out === "ok" && r.menus.length === 1 && r.menus[0].join("|") === "Où l'installer ?|Disque interne · 10 Go|HDD · 20 Go", "Epic : choix du disque");
  check(JSON.stringify(r.last) === JSON.stringify(["install_game", "epic", "x", { storage: "ext:1", title: "Jeu" }]), "Epic : demande passée à Unifideck");
  r = await run({ get_game_info: { store: "gog", store_game_id: "9", title: "G", tags: [] }, get_storage_locations: { locations: [{ id: "internal", available: true }] } });
  check(r.menus.length === 1 && r.menus[0][0] === "Langue du jeu" && r.last[3].language === "en-US", "GOG : langue demandée, un seul disque");
  check((await run({ get_game_info: { store: "ubisoft", store_game_id: "1" } })).out === "page", "autre boutique : page de Steam");
  check((await run({ get_anticheat_status: { applies: true } })).out === "page", "anti-triche : page de Steam");
  r = await run({ get_storage_locations: new Error("non") });
  check(r.out === "page" && !r.last, "Unifideck en erreur : page de Steam, rien de lancé");
  check((await run({ install_game: new Error("insufficient_space:need=9GB,free=1GB") })).out === "place", "pas assez de place");
  check((await run({ install_game: new Error("already_queued") })).out === "ok", "déjà dans la file");
}

// Panneau « Téléchargements » : lu sur ce Deck, même si la page de Steam montre un autre ordinateur.
{
  const sent = [], row = (appid, q, a, b) => ({ appid, queue_index: q, deferred_time: 0, active: q === 0, paused: false, update_type_info: [{ progress: [{}, {}, { bytes_in_progress: a, bytes_total: b }] }] });
  const env = { window: { appStore: { GetAppOverviewByAppID: (id) => ({ appid: id, display_name: `J${id}`, app_type: id === 8 ? 1073741824 : 1 }) },
    downloadsStore: { m_DownloadItems: new Map([["0", [row(5, 1, 0, 50), row(7, 0, 40, 100), row(6, -1, 0, 9)]]]), QueuedTransfers: [row(99, 0, 1, 1)],
      LocalDownloadOverview: { update_appid: 7, update_network_bytes_per_second: 12, overall_estimated_time_remaining_sec: 30 } },
    SteamClient: { Downloads: new Proxy({}, { get: (_, k) => (...a) => sent.push([k, ...a].join(" ")) }) } }, localStorage: { getItem: () => null }, document: {}, setTimeout };
  const s3 = loadTs("src/steam.ts", { "./i18n": i18n, react: any, "@decky/ui": any }, env), d = s3.downloads();
  check(d.current?.appid === 7 && d.current.done === 40 && d.current.total === 100 && d.queue.length === 1 && d.speed === 12 && d.secondsLeft === 30, "panneau : avancement, débit et temps restant");
  s3.pauseDownload(7); s3.pauseDownload(8); s3.resumeDownload(7); s3.resumeDownload(8);
  check(sent.join("|") === "EnableAllDownloads false 0|PauseAppUpdate 8 0|ResumeAppUpdate 7 0|EnableAllDownloads true 0|ResumeAppUpdate 8 0", "pause et reprise, jeu Steam et jeu Unifideck");
}

// Échec de lancement : carte seulement si le jeu s'arrête vite, sans avoir montré sa fenêtre ni été quitté.
{
  const run = (appid, yes) => { ui.RunningApps = yes ? [{ appid }] : []; on.life({ unAppID: appid, bRunning: yes }); };
  const start = () => { lib.playGame(game); on.task(5, "7", "LaunchApp", "Completed"); run(7, true); };
  start(); run(7, false); await wait(40);
  check(lib.failOf(7)?.kind === "closed" && lib.failOf(7).secs === 1 && !lib.failOf(8), "fermé avant de s'afficher : carte");
  lib.playGame(game);
  check(!lib.failOf(7), "« Réessayer » retire la carte");
  lib.hideLaunch(); run(7, true); run(7, false); await wait(40);
  check(lib.failOf(7)?.kind === "closed", "écran masqué avec B : l'échec est vu quand même");
  lib.dismissFail();
  check(!lib.failOf(7), "« Ignorer » retire la carte");
  start(); on.focus({ focusedApp: { appid: 7 } }); run(7, false); await wait(40);
  check(!lib.failOf(7), "fenêtre apparue : pas de carte");
  start(); app.local_per_client_data = { display_status: 36 }; run(7, false); await wait(40);
  check(!lib.failOf(7), "jeu quitté par le joueur : pas de carte");
  app.local_per_client_data = undefined;
  start(); steamApps.TerminateApp("7", false); run(7, false); await wait(40);
  check(!lib.failOf(7) && ended7 === 1, "« Quitter » du menu de Steam : transmis, pas de carte");
  start(); run(7, false); run(7, true); await wait(40);
  check(!lib.failOf(7), "un lanceur passe la main au jeu : pas de carte");
  run(7, false); await wait(40); lib.dismissFail();
  lib.playGame(game); on.error(6, "7", "LaunchApp", "AppError_12", "85 Go");
  check(!lib.failOf(7), "autre erreur de Steam : sa fenêtre suffit"); lib.hideLaunch();
  lib.playGame(game); on.error(6, "8", "LaunchApp", "AppError_16", "");
  check(!lib.failOf(7) && !lib.failOf(8), "erreur d'un autre jeu : ignorée");
  on.error(6, "7", "LaunchApp", "AppError_16", "");
  check(lib.failOf(7)?.kind === "open" && !lib.currentLaunch(), "déjà ouvert : carte jaune, écran d'attente retiré");
  lib.closeAndPlay(game);
  check(lib.failOf(7)?.busy && !lib.currentLaunch(), "fermeture avant la relance");
  await wait(120);
  check(!lib.failOf(7) && lib.currentLaunch(), "jeu fermé : relancé");
  on.error(7, "7", "LaunchApp", "AppError_16", ""); lib.closeAndPlay(game); lib.dismissFail();
  await wait(120);
  check(!lib.currentLaunch(), "carte ignorée pendant la fermeture : pas de relance");
}

// Jeu ouvert, en fermeture, en cours de lancement : mêmes gestes que Steam.
{
  const did = [];
  const o = { appid: 7, m_gameid: "700", local_per_client_data: { display_status: 0 } };
  const win = { BrowserWindow: { location: { href: "https://x/index.html?IS_STEAMOS=true" } }, NavigateToRunningApp: () => did.push("nav") };
  const store = { RunningApps: [], WindowStore: { GamepadUIMainWindowInstance: win, GetOverlayInstances: () => [], RemoveRunningAppWindowIDs: () => did.push("ghost") }, ScopeRunningApps: () => {}, SetRunningApp: (id) => did.push(`devant ${id}`) };
  const apps = { TerminateApp: (id) => did.push(`ferme ${id}`), CancelLaunch: (id) => did.push(`annule ${id}`), RaiseWindowForGame: (id) => did.push(`montre ${id}`), RunGame: (id) => did.push(`lance ${id}`), RegisterForGameActionTaskChange: () => ({}), RegisterForGameActionEnd: () => ({}) };
  const window = { SteamUIStore: store, SteamClient: { Apps: apps, System: { UI: { RegisterForFocusChangeEvents: () => ({}) } }, GameSessions: { RegisterForAppLifetimeNotifications: () => ({}) } }, downloadsStore: { QueuedTransfers: [] },
    appStore: { GetAppOverviewByAppID: () => o, allApps: [] }, setTimeout: () => 0, setInterval: () => 0, clearTimeout: () => {} };
  const env = { window, localStorage: { getItem: () => null, setItem: () => {} }, document: {}, setTimeout: () => 0, clearInterval: () => {}, clearTimeout: () => {}, performance };
  const steamTs = loadTs("src/steam.ts", { "@decky/ui": any, react: any, "./i18n": i18n }, env);
  const l2 = loadTs("src/library.ts", { "./unifideck": {}, "./playtime": PT, "./i18n": new Proxy(i18n, { get: (x, k) => x[k] ?? ((v) => v) }), "./music": any, "./stores": any, "./steam": steamTs, "./rarity": any, react: any, "@decky/api": any, "@decky/ui": any }, env);
  const jeu = { appid: 7, gameid: "700", name: "Jeu" };
  const status = (n, open) => { o.local_per_client_data.display_status = n; store.RunningApps = open ? [{ appid: 7, m_gameid: "700" }] : []; did.length = 0; };
  status(4, true); steamTs.quitGame(7);
  check(did.join() === "ferme 700", "« Quitter » un jeu ouvert : fermé avec son identifiant complet");
  status(1, true); steamTs.quitGame(7);
  check(did.join() === "annule 700", "« Quitter » pendant le lancement : lancement annulé");
  status(4, true); window.downloadsStore.QueuedTransfers = [{ appid: 7 }]; l2.playGame(jeu);
  check(did.join() === "devant 7,montre 700" && !l2.currentLaunch(), `« Reprendre » : retour au jeu, sans le relancer, même avec une mise à jour en attente (${did})`);
  window.downloadsStore.QueuedTransfers = [];
  win.BrowserWindow.location.href += "&IN_GAMESCOPE=true"; did.length = 0; steamTs.resumeGame(7);
  check(did.join() === "nav,devant 7,montre 700", "« Reprendre » en mode Jeu : la page du jeu est ouverte");
  status(36, true); l2.playGame(jeu);
  check(l2.isClosing(jeu) && !did.length && !l2.currentLaunch(), "jeu en train de se fermer : pas relancé");
  status(0, false); l2.playGame(jeu);
  check(did.join() === "lance 700,devant 7" && l2.currentLaunch(), "deuxième jeu lancé : il passe devant");
}

// Tranche de la boîte 3D : couleur dominante de la jaquette ; titre dans sa teinte, toujours lisible.
const { tonesOf } = loadTs("src/ui/box3d.tsx", { react: any, "./Portable": any }, { window: {}, document: {}, localStorage: {} });
const cover3 = (...parts) => parts.flatMap(([n, ...rgb]) => Array.from({ length: n }, () => [...rgb, 255]).flat());
const rgbOf = (c) => c.match(/\d+/g).map(Number);
const lum3 = (c) => { const [r, g, b] = rgbOf(c).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio3 = (a, b) => (Math.max(lum3(a), lum3(b)) + 0.05) / (Math.min(lum3(a), lum3(b)) + 0.05);
const near3 = (c, want) => rgbOf(c).every((v, i) => Math.abs(v - want[i]) <= 12);
let tone = tonesOf(cover3([90, 235, 232, 230], [8, 10, 10, 10], [4, 255, 0, 200]));
check(near3(tone.bg1, [235, 232, 230]) && lum3(tone.ink) < 0.05, `jaquette blanche : tranche blanche, titre foncé (${JSON.stringify(tone)})`);
tone = tonesOf(cover3([80, 255, 208, 0], [20, 200, 50, 20]));
check(near3(tone.bg1, [255, 208, 0]) && lum3(tone.ink) < 0.1, `jaquette jaune : tranche jaune, titre foncé (${JSON.stringify(tone)})`);
tone = tonesOf(cover3([50, 120, 20, 25], [40, 125, 25, 20], [8, 140, 80, 255]));
check(near3(tone.bg1, [122, 22, 23]), `jaquette rouge avec un détail violet : tranche rouge (${tone.bg1})`);
check(rgbOf(tone.ink)[0] > rgbOf(tone.ink)[2] + 15, `titre rouge clair, pas violet (${tone.ink})`);
tone = tonesOf(cover3([70, 2, 2, 2], [30, 220, 220, 220]));
check(lum3(tone.bg1) < 0.01 && lum3(tone.ink) > 0.7, `jaquette noire : tranche noire, titre ivoire (${JSON.stringify(tone)})`);
let worst = 99, worstAt = "";
for (let r = 0; r <= 255; r += 51) for (let g = 0; g <= 255; g += 51) for (let b = 0; b <= 255; b += 51) {
  const u = tonesOf(cover3([60, r, g, b], [20, 255 - r, g, 255 - b]));
  const c = Math.min(ratio3(u.ink, u.bg1), ratio3(u.ink, u.bg2));
  if (c < worst) { worst = c; worstAt = `${r},${g},${b}`; }
}
check(worst >= 4.4, `titre de la tranche toujours lisible (pire contraste ${worst.toFixed(2)} pour ${worstAt})`);

// Dernière partie : l'année n'est écrite que si ce n'est pas la nôtre.
const at = (y, m, d) => ({ lastPlayed: new Date(y, m, d, 12).getTime() / 1000 });
const now29 = new Date(2026, 11, 29);
check(/2025/.test(lib.lastPlayedDay(at(2025, 10, 7), now29)), "partie de l'an dernier : année affichée");
check(!/2026/.test(lib.lastPlayedDay(at(2026, 10, 7), now29)) && lib.lastPlayedDay({ lastPlayed: 0 }, now29) === "", "partie de cette année : sans l'année");

// Patchs déjà vus : la pastille ne revient pas, même avec beaucoup de jeux ; les vieux souvenirs partent.
const box = new Map([["kumo:patch-seen", JSON.stringify({ 5: "g5" })]]); // « g5 » : noté par une version d'avant
const DAY = 86400000;
let patchClock = 1000 * DAY;
class PatchDate extends Date { static now() { return patchClock; } }
const pat = loadTs("src/patches.ts", { react: any, "@decky/api": { callable: () => async (id) => ({ gid: `g${id}`, date: 1000 * 86400, title: "", url: "", lines: [] }) } },
  { Date: PatchDate, localStorage: { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) } });
for (let id = 1; id <= 400; id++) pat.loadPatch(id);
await new Promise((r) => setTimeout(r, 60));
check(pat.showBadge(1) && !pat.showBadge(5), "patch non vu : pastille ; vu avec une version d'avant : pas de pastille");
for (let id = 1; id <= 400; id++) pat.markSeen(id);
check(Array.from({ length: 400 }, (_, i) => i + 1).every((id) => !pat.showBadge(id)), "400 patchs vus : aucune pastille ne revient");
check(pat.showCard(1), "patch vu mais pas masqué : l'encadré reste");
patchClock += 6 * DAY; pat.hidePatch(7);
check(!pat.showBadge(1) && !pat.showCard(7), "six jours après : toujours vu et masqué");

// Logos des consoles : aucun rond vide (les cinq dessins Kumo l'étaient après l'allègement du jeu d'icônes).
const iconset = loadTs("src/ui/iconset.tsx", { react: any }, {});
const { CONSOLE_LOGOS } = loadTs("src/consoleLogos.ts", { "./ui/iconset": iconset }, {});
const platformLogos = loadTs("src/platformLogos.ts", {}, {});
for (const [id, l] of Object.entries(platformLogos.PLATFORMS)) check(!!l.label && /<(path|circle|rect)\b/.test(l.inner) && !/currentColor|<image|href=/.test(l.inner) && !(id in CONSOLE_LOGOS), `logo de plateforme : ${id}`);
for (const [id, l] of Object.entries(CONSOLE_LOGOS)) check(/<(path|circle|rect|g|svg)\b[\s\S]*\bd="|<(circle|rect)\b/.test(l.inner), `logo de console vide : ${id}`);
check(/stroke-width="2.5"/.test(CONSOLE_LOGOS.arcade.inner) && !/currentColor|class=/.test(CONSOLE_LOGOS.arcade.inner), "logo Arcade : trait et couleur du dessin");

// Patchs : chaque jeu est redemandé au bout de 6 h (Steam reste parfois ouvert des jours).
let asks = 0;
patchClock = 2000 * DAY;
const pat2 = loadTs("src/patches.ts", { react: any, "@decky/api": { callable: () => async () => { asks++; return null; } } }, { Date: PatchDate, localStorage: { getItem: () => null, setItem: () => {} } });
pat2.loadPatch(1); await wait(5); pat2.loadPatch(1); await wait(5);
check(asks === 1, "patch redemandé trop tôt");
patchClock += 6 * 3600000; pat2.loadPatch(1); await wait(5);
check(asks === 2, "patch jamais redemandé");

// Mise à jour de Kumo : refusée sans empreinte, cherchée de nouveau au bout de 6 h, une seule annonce par version.
const SHA = "ab".repeat(32), installs = [], toasts = [], modals = [], updStore = new Map();
let updClock = 1e12, updInfo = { latest: "9.0.0", url: "u", newer: true, sha256: "" };
class UpdDate extends Date { static now() { return updClock; } }
const upd = loadTs("src/update.ts", { "@decky/api": { callable: () => async () => updInfo, toaster: { toast: (x) => toasts.push(x) } }, "./i18n": { t: (s) => s }, "./playing": { every: () => () => {} },
  "./steam": { runningGame: () => null }, "./ui/Notes": { showUpdatePrompt: (v) => modals.push(v) } },
{ window: { DeckyBackend: { call: async (...a) => { installs.push(a); } }, setTimeout: () => 0, clearTimeout: () => {} }, Date: UpdDate, console: { warn() {}, error() {} },
  localStorage: { getItem: (k) => updStore.get(k) ?? null, setItem: (k, v) => updStore.set(k, v) } });
check(!(await upd.installUpdate(updInfo)) && !installs.length, "mise à jour sans empreinte installée");
await upd.notifyUpdate();
check(!modals.length && !updStore.has("kumo:update-notified"), "mise à jour sans empreinte annoncée");
updInfo = { ...updInfo, sha256: SHA };
check((await upd.installUpdate(updInfo)) && installs[0][4] === SHA, "empreinte transmise à Decky");
check(!upd.checkDue(), "nouvelle vérification trop tôt"); updClock += 6 * 3600000;
check(upd.checkDue(), "aucune nouvelle vérification après 6 h");
await upd.notifyUpdate(true); await upd.notifyUpdate(true);
check(toasts.length === 1 && !modals.length, "vérification tardive : une seule bulle, pas de fenêtre au milieu de l'écran");

// Bulles : tournures de Steam reconnues, messages d'amis laissés tranquilles.
const pad = loadTs("src/padtoasts.ts", { "@decky/ui": { toastClasses: {} }, "./i18n": { t: (s) => s, isFr: true }, "./dots": loadTs("src/dots.ts", {}, {}), "./playing": { every: () => () => {} }, "./toasts": { toastDoc: () => null }, "./diag": { logScreen: () => {} }, "./ui/theme": {}, "./fonts.generated": {} },
  { window: {}, localStorage: { getItem: () => null, setItem: () => {} } });
for (const s of ["vous a invité à jouer à Celeste", "vous a envoyé une proposition d'échange", "Offre d’échange", "Demande de chat vocal", "Vous avez reçu un cadeau !", "invited you to play Celeste", "sent you a trade offer"])
  check(pad.isSystemNote(s), `notification prise pour un message : ${s}`);
for (const s of ["je te fais un cadeau ?", "on échange nos jeux ?", "tu as vu la diffusion ?", "j'ai rejoint mon frère", "En jeu, je reviens", "nice gift!", "voice or text?", "je t'ai invité hier"])
  check(!pad.isSystemNote(s), `message pris pour une notification : ${s}`);
check(pad.gameOf("En jeu : Celeste") === "Celeste" && pad.gameOf("joue maintenant à Hades") === "Hades" && pad.gameOf("in-game: Hades") === "Hades" && pad.gameOf("en jeu") === "", "ami en jeu reconnu");
check(pad.fitScale(321) === 1 && pad.fitScale(160) === 0.5 && pad.fitScale(0) === 1 && pad.fitScale(642) === 1, "échelle de la fenêtre des notifications");
{ // Phrases des manettes en points : une ou deux lignes, jamais coupées.
  const D = loadTs("src/dots.ts", {}, {}), said = [...padSrc.matchAll(/const (?:FR|EN)_(?:ON|OFF) = (\[[\s\S]*?\]);/g)].flatMap((m) => Function(`return ${m[1]}`)());
  check(said.length === 56, `phrases des manettes : ${said.length}`);
  for (const s of said) { const l = pad.splitDots(s, 172); check(l.length <= 2 && l.join(" ") === s && l.every((x) => D.dots(x).w <= 172), `phrase coupée : ${s}`); }
  const long = pad.splitDots("Un titre de succès beaucoup trop long pour tenir sur deux lignes de la petite bulle de Kumo", 172);
  check(long.length === 2 && long[1].endsWith("…") && long.every((x) => D.dots(x).w <= 172) && pad.splitDots("Anticonstitutionnellementimpossible", 90).length === 1, "titre trop long : deux lignes puis « … »");
}
check(loadTs("src/dots.ts", {}, {}).dots("« oui »").w === loadTs("src/dots.ts", {}, {}).dots("\"oui\"").w, "guillemets en points : pas d'espace à l'intérieur");
check(pad.gameOf("En jeu, je reviens") === null && pad.gameOf("in game brb") === null, "message pris pour « En jeu »");

// Musique : en pause quand Big Picture est réduit, reprise au retour, sauf si la page a changé.
const vis = {}; doc.addEventListener = (n, f) => { vis[n] = f; }; doc.removeEventListener = (n) => { delete vis[n]; };
const reduce = async (h) => { doc.hidden = h; vis.visibilitychange?.(); await wait(420); };
await music.playFor(7, false); await wait(20);
check(sounding() && vis.visibilitychange, "musique lancée");
await reduce(true); check(!sounding(), "fenêtre réduite : la musique continue");
await reduce(false); check(sounding(), "retour : la musique ne reprend pas");
await reduce(true); music.stopMusic(0); await reduce(false);
check(!sounding(), "musique arrêtée entre-temps : elle ne doit pas repartir");
music.stopMusicWatch(); check(!vis.visibilitychange, "écouteur retiré à l'arrêt de Kumo");

// Page Musique quittée : sa lecture s'arrête, pas celle que la page suivante vient de lancer.
const mine = music.newClaim();
await music.playFor(7, true, mine); await wait(20);
await music.playFor(7, false); music.releaseMusic(mine, 0);
check(sounding(), "la page quittée coupe la musique de la suivante");
await music.playFor(7, true, mine); await wait(20); music.releaseMusic(mine, 0);
check(!sounding(), "la page quittée garde sa musique");

// Jukebox : seul à jouer, enchaîne sans répéter, saute les fichiers illisibles, se tait pour un jeu et rend la musique.
{
  const js = {}; // réglages enregistrés
  let halted = 0;
  const boxes = [];
  const bad = new Set(["data:,"]);
  const jdoc = { hidden: false, addEventListener: (n, f) => { jdoc[n] = f; }, removeEventListener: (n) => { delete jdoc[n]; },
    createElement: () => { const a = { paused: true, volume: 0, currentTime: 0, duration: 100, src: "", addEventListener: () => {}, removeEventListener: () => {}, removeAttribute: () => {}, load: () => {},
      play: async () => { if (bad.has(a.src)) { setTimeout(() => a.onerror?.(), 0); throw new Error("illisible"); } a.paused = false; }, pause: () => { a.paused = true; } }; boxes.push(a); return a; } };
  const overview = { 1: { app_type: 1 }, 2: { app_type: 1 }, 3: { app_type: 1 }, 4: { app_type: 4 }, 5: { app_type: 2 } };
  const track = (appid, file = `${appid}/A # ${appid} [100%].mp3`) => ({ appid, title: `Jeu ${appid} - Main Theme`, volume: 1, offset: 0, file, seconds: 60 });
  const ears = new Set(), hist = { location: { pathname: "/library/home" }, action: "PUSH", listen: (f) => { ears.add(f); return () => ears.delete(f); }, go: (p, a) => { hist.location = { pathname: p }; hist.action = a; [...ears].forEach((f) => f()); } };
  const juke = loadTs("src/jukebox.ts", {
    "./library": { gameById: (id) => (overview[id] ? { appid: id, name: `Jeu ${id}`, minutes: 1, raw: overview[id] } : undefined), isPlayable: (r) => r?.app_type !== 4 },
    "./music": { ...music, load: async () => null, musicLibrary: async () => [1, 2, 3, 4, 5, 6].map((i) => track(i)) },
    "./steam": { mainWindow: () => ({ BrowserWindow: { document: jdoc }, m_history: hist }), navigate: (p) => hist.go(p, "PUSH") }, "./stores": { cleanTitle: (n) => n, emuInfo: () => null }, "./videos": { stopVideos: () => { halted++; } },
  }, { window: { setInterval, clearInterval }, document: jdoc, localStorage: { getItem: (k) => js[k] ?? null, setItem: (k, v) => { js[k] = v; } } });
  const loud = () => boxes.filter((a) => !a.paused).length;
  steam.RunningApps = [];
  await music.playFor(7, false); await wait(20);
  check(sounding(), "musique de la page avant le jukebox");
  await juke.openJukebox(); await wait(350);
  const st = juke.jukeState;
  check(!sounding() && loud() === 1, "jukebox ouvert : une seule musique à la fois");
  check(st().list.length === 3 && st().list.every((x) => x.appid <= 3), "outils, logiciels et jeux disparus écartés");
  check(boxes[0].src.endsWith(`/${st().now.appid}/A%20%23%20${st().now.appid}%20%5B100%25%5D.mp3`), "nom de fichier avec #, % et crochets");
  check(st().now.title === "Main Theme", "nom du jeu retiré du titre");
  await music.playFor(7, false); await wait(20);
  check(!sounding(), "une page derrière la fenêtre ne lance pas sa musique");
  const heard = [st().now.appid];
  for (let i = 0; i < 2; i++) { boxes[0].onended(); await wait(5); heard.push(st().now.appid); }
  check(new Set(heard).size === 3, "enchaîné sans répéter");
  juke.setRepeat(true); const same = st().now.appid; boxes[0].onended(); await wait(5);
  check(st().now.appid === same && loud() === 1, "« Répéter » rejoue le même morceau");
  juke.setRepeat(false); juke.setShuffle(false);
  check(st().list.map((x) => x.appid).join() === "1,2,3" && st().now.appid === same, "de A à Z sans couper le morceau");
  juke.play(st().list[0]); bad.add(st().list[1].url); await wait(5); juke.next(); await wait(40);
  check(st().now.appid === 3 && st().playing && loud() === 1, "fichier illisible : morceau suivant");
  st().list.forEach((x) => bad.add(x.url)); juke.next(); await wait(120);
  check(st().failed && !st().playing && !loud(), "tout est illisible : arrêt, sans tourner en boucle");
  bad.clear(); bad.add("data:,"); juke.toggle(); await wait(5);
  check(st().playing && loud() === 1 && !st().failed, "« Reprendre » après une panne");
  juke.toggle(); check(!loud() && !st().playing, "pause"); juke.toggle(); await wait(5);
  jdoc.hidden = true; jdoc.visibilitychange(); await wait(380); check(!loud(), "fenêtre réduite : silence");
  jdoc.hidden = false; jdoc.visibilitychange(); await wait(5); check(loud() === 1, "fenêtre rétablie : reprise");
  steam.RunningApps = [{}]; music.stopForGame(); await wait(900);
  check(!loud() && !st().playing, "jeu lancé : le jukebox se tait");
  check(halted > 0, "jeu lancé : les téléchargements de vidéos s'arrêtent");
  steam.RunningApps = [];
  juke.setVolume(0.35); check(js["kumo:juke-vol"] === "0.35", "volume retenu");
  await music.playFor(7, false); juke.closeJukebox(0); await wait(20);
  check(!loud() && sounding(), "fermeture : la musique de la page reprend");
  music.stopMusic(0);
  await juke.openJukebox(); await wait(5); juke.closeJukebox(0); await wait(20);
  check(!loud() && !sounding(), "rien ne jouait avant : rien ne repart après");
  steam.RunningApps = [{}]; await juke.openJukebox(); await wait(5);
  check(!loud() && st().list.length === 3, "jeu ouvert : la liste s'affiche, rien ne démarre");
  juke.closeJukebox(0); steam.RunningApps = [];
  {
    // Fiche ouverte depuis le jukebox (A), puis B : même morceau, même endroit, et jamais deux musiques ensemble.
    let both = 0, opened = 0;
    const ear = setInterval(() => { if (loud() + (sounding() ? 1 : 0) > 1) both++; }, 4);
    const reopen = () => { opened++; juke.openJukebox(); };
    await music.playFor(7, false); await wait(20);
    await juke.openJukebox(); await wait(10); juke.setShuffle(false); juke.next(); await wait(5);
    const it = st().now, box = () => boxes[boxes.length - 1];
    box().currentTime = 42;
    juke.visitGame(reopen);
    check(hist.location.pathname === `/library/app/${it.appid}` && !st().now, "A sur la pochette : la fiche s'ouvre, le jukebox se ferme");
    const sheet = music.newClaim(); await music.playFor(7, false, sheet); await wait(420);
    check(!loud() && sounding(), "la musique de la fiche attend la fin de celle du jukebox");
    hist.go("/library/home", "POP"); await wait(270); music.releaseMusic(sheet, 600); await wait(800);
    check(opened === 1 && loud() === 1 && !sounding() && st().now.appid === it.appid && box().currentTime === 42 && !st().shuffle, "B : le jukebox revient au même morceau, au même endroit");
    juke.toggle(); juke.visitGame(reopen); hist.go("/library/home", "POP"); await wait(420);
    check(opened === 2 && !loud() && !st().playing && st().now?.appid === it.appid, "laissé en pause, il revient en pause");
    juke.toggle(); await wait(5); check(loud() === 1, "et « Reprendre » le relance");
    juke.visitGame(reopen); hist.go("/library/home", "REPLACE"); await wait(420);
    check(opened === 2 && !loud() && !ears.size, "accueil choisi par son onglet : le jukebox ne se rouvre pas");
    await juke.openJukebox(); await wait(10); juke.visitGame(reopen);
    steam.RunningApps = [{}]; hist.go("/library/home", "POP"); await wait(420); steam.RunningApps = [];
    check(opened === 2 && !loud(), "jeu lancé depuis la fiche : le jukebox reste fermé");
    clearInterval(ear);
    check(both === 0, `jamais deux musiques en même temps (${both})`);
    music.stopMusic(0); juke.closeJukebox(0); await wait(5);
  }
  for (const [raw, game, want] of [["Clair Obscur - Expedition 33 - Main Menu Theme (Clair Obscur Expedition 33)", "Clair Obscur: Expedition 33", "Main Menu Theme (Clair Obscur Expedition 33)"],
    ["Celeste", "Celeste", "Celeste"], ["Main Theme - Celeste OST", "Celeste", "Main Theme"], ["Celeste OST", "Celeste", "Celeste OST"], ["Celeste - OST Voyage of Promise", "Celeste", "Voyage of Promise"], ["Resurrections", "Celeste", "Resurrections"], ["Hades II - Moonlight Guide Us", "Hades II", "Moonlight Guide Us"]])
    check(juke.trackTitle(raw, game) === want, `titre : ${raw} → ${juke.trackTitle(raw, game)}`);
}

// Écrire à un ami : volet de droite en grand ; la fenêtre à part de Steam seulement si le volet manque.
{
  const vu = [];
  const winC = { params: { browserInfo: { m_unPID: 7 } }, MenuStore: { OpenQuickAccessMenu: (x) => vu.push(["volet", x]) } };
  const ui = { SetQAMFriendsChatExpanded: (x) => vu.push(["grand", x]), ShowFriendChatDialog: (c, id) => vu.push(["fenetre", c, id]) };
  const fen = { SteamUIStore: { WindowStore: { GamepadUIMainWindowInstance: winC } }, g_FriendsUIApp: { UIStore: ui }, location: { origin: "o" }, parent: { postMessage: (m, o) => vu.push(["msg", m, o]) } };
  const deckyUi = new Proxy({}, { get: (_, k) => (k === "QuickAccessTab" ? { Friends: 3 } : () => null) });
  const autre = new Proxy({}, { get: () => () => null });
  const ch = loadTs("src/steam.ts", { "@decky/ui": deckyUi, "@decky/api": autre, react: autre, "./i18n": { t: (x) => x } }, { window: fen, document: {}, localStorage: { getItem: () => null, setItem: () => {} } });
  ch.openChat(42);
  check(JSON.stringify(vu) === '[["volet",3],["grand",true],["msg",{"message":"FriendChatOpen","pid":7,"accountID":42},"o"]]', `discussion dans le volet de droite : ${JSON.stringify(vu)}`);
  vu.length = 0;
  delete ui.SetQAMFriendsChatExpanded;
  ch.openChat(42);
  check(JSON.stringify(vu) === '[["fenetre",{"m_unPID":7},42]]', `discussion sans volet : ${JSON.stringify(vu)}`);
}

// « ‹ Retour » : revient en arrière quand on vient de cette page, sinon remplace la page (jamais une de plus).
{
  const log = [];
  const win = { m_history: { location: { pathname: "/library/app/7" } }, Navigate: (r, rep) => { log.push(rep ? `remplace ${r}` : `ouvre ${r}`); win.m_history.location.pathname = r; }, NavigateBack: () => { log.push("arrière"); } };
  const any2 = new Proxy({}, { get: (_, k) => (k === "__esModule" ? false : () => undefined) });
  const store2 = { WindowStore: { GamepadUIMainWindowInstance: win }, MenuStore: { CloseSideMenus: () => {} } };
  const nav = loadTs("src/steam.ts", { "@decky/ui": any2, "@decky/api": any2, react: any2, "./i18n": { t: (x) => x } }, { window: { SteamUIStore: store2, SteamClient: {} }, document: {}, localStorage: { getItem: () => null, setItem: () => {} } });
  nav.navigate("/kumo/musique/7"); nav.backTo("/library/app/7");
  win.m_history.location.pathname = "/kumo/musique/7"; nav.backTo("/library/app/7");
  check(log.join(" | ") === "ouvre /kumo/musique/7 | arrière | remplace /library/app/7", `retour : ${log.join(" | ")}`);
}

// Succès : Steam muet n'est pas « aucun succès ». Confirmations et bandeau Portable en place.
{
  const src = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
  const load = src("src/ui/Hunt.tsx").match(/if \(!Array\.isArray\(j\?\.data\?\.rgAchievements\)\) throw/);
  check(/className="kp-h-body" flow-children="row"/.test(src("src/ui/Hunt.tsx")) && src("src/ui/Hunt.tsx").split("navEntryPreferPosition={3}").length === 3, "succès : gauche / droite passent d'une colonne à l'autre, à la même hauteur");
  check(/\.kp-h-rows\{[^}]*padding:6px;margin:-6px;scroll-padding:6px/.test(src("src/styles.ts")) && /onButtonDown=\{onTrig\}/.test(src("src/ui/Hunt.tsx")), "succès : contour entier en défilant, LT / RT dans la liste");
  check(load && !/catch\(\(\) => live && setList\(\[\]\)\)/.test(src("src/ui/Hunt.tsx")), "panne de Steam distinguée d'une liste vide");
  check(/if \(has && arm !== it\.id\)/.test(src("src/ui/Music.tsx")), "remplacer une musique demande confirmation");
  check(/kp-mu-main2" flow-children="column"/.test(src("src/ui/Music.tsx")), "page Musique : Haut et Bas atteignent le crayon");
  check(/if \(arm !== kind\) \{ setArm\(kind\); return; \}/.test(src("src/ui/Artwork.tsx")), "revenir à l'original demande confirmation");
  check(/querySelector<HTMLElement>\("\.kp-dice-play"\)/.test(src("src/ui/Dice.tsx")), "dé : départ sur « Jouer »");
  const de = src("src/ui/Dice.tsx");
  check(/if \(pane\) closePane\(\); else close\(\);/.test(de), "dé : B ferme d'abord le réglage ouvert");
  check(/8: t\("Changer de source"\)/.test(de) && !/Source précédente/.test(de), "dé : pied de page sur une seule ligne en Portable");
  check(!/kp-dice-(filters|scopes|scope-btn)/.test(de + src("src/styles.ts")), "dé : ancienne barre retirée");
  const own = lib.ownIcons({ appid: 42, raw: { app_type: 1073741824 } });
  check(own.length === 3 && own[0].startsWith("/customimages/42_icon.png?v=") && !lib.ownIcons({ appid: 42, raw: { app_type: 1 } }).length, "icône d'un jeu hors Steam : cherchée aussi dans le dossier d'images personnalisées");
  check((src("src/ui/Pages.tsx").match(/useGameIcon\(g\)/g) ?? []).length === 2 && !/L\.iconImage\(/.test(src("src/ui/Pages.tsx") + src("src/ui/Artwork.tsx")), "À propos et Illustrations : même recherche d'icône");
  const jk = src("src/ui/Jukebox.tsx");
  const cab = loadTs("src/ui/Cabinet.tsx", { "../library": any, "../i18n": any, "./box3d": any, "./Img": any, react: any }, {});
  {
    // Une image posée par matrix3d tombe exactement sur les quatre coins demandés.
    const q = [[-80, 10], [90, 12], [110, 150], [-95, 140]], m = cab.matrixFor(800, 560, q).slice(9, -1).split(",").map(Number);
    const put = (x, y) => { const k = m[3] * x + m[7] * y + m[15]; return [(m[0] * x + m[4] * y + m[12]) / k, (m[1] * x + m[5] * y + m[13]) / k]; };
    const ok = [[0, 0], [800, 0], [800, 560], [0, 560]].every(([x, y], i) => Math.hypot(put(x, y)[0] - q[i][0], put(x, y)[1] - q[i][1]) < 0.1);
    const half = (y, z) => cab.project([0.46, y, z])[0];
    check(ok && half(0, 0.3) > half(1.71, 0.49) && cab.project([0, 1, 0])[0] === 0, "borne du jukebox : images bien posées, vue d'en bas (plus étroite en haut)");
  }
  {
    // Ce que la fenêtre utilise : chaque animation et chaque dégradé de la borne existe bien.
    const cb = src("src/ui/Cabinet.tsx"), css = cab.CAB_CSS, made = new Set([...(css + jk).matchAll(/@keyframes (kp-[\w-]+)/g)].map((m) => m[1]));
    const used = [...css.matchAll(/animation:(kp-[\w-]+)/g)].map((m) => m[1]).concat(["kp-cab-amp", "kp-cab-ray1", "kp-cab-ray2", "kp-cab-keya", "kp-cab-keyb", "kp-cab-keyc"]);
    check(used.every((n) => made.has(n)) && !/NaN|undefined/.test(css), "borne du jukebox : toutes ses animations sont définies");
    check(/kp-cab-paused \.kp-cab-scene\{filter:grayscale\(1\)/.test(css) && /t\("PAUSE"\)/.test(cb) && !/kp-cab-ring/.test(cb), "borne du jukebox : image en gris et « PAUSE » à l'arrêt, pas de cadre autour de l'écran");
    check(/onPress=\{prev\}/.test(jk) && /b === 5\) prev\(\); else if \(b === 6\) skip\(\)/.test(jk), "borne du jukebox : le joystick suit le sens du changement de jeu");
  }
  check(/\{tv && <Cabinet /.test(jk) && /tv \? <CabSun \/> : <>\s*<Neon \/>/.test(jk), "jukebox : borne en TV, arche en Portable");
  check(/<Marquee key=\{g\.appid\} text=\{music\.track\.title\} \/>/.test(fs.readFileSync(path.join(ROOT, "src/ui/Pages.tsx"), "utf8")) && /kp-hero-now\.kp-off \.kp-mq-in\{animation:none!important\}/.test(fs.readFileSync(path.join(ROOT, "src/styles.ts"), "utf8")), "vitrine : le titre de la musique défile s'il est trop long, arrêté quand elle est coupée");
  const js = fs.readFileSync(path.join(ROOT, "src/ui/JukeScreen.tsx"), "utf8"), vd = fs.readFileSync(path.join(ROOT, "src/ui/Videos.tsx"), "utf8");
  check(/\{tv \? <JukeScreen /.test(jk) && /: <Focusable className="kp-jb-desk"/.test(jk), "jukebox : écran arcade en TV, barre d'origine en Portable");
  check(/<Marquee key=\{center\.appid\} className="kp-jb-title"/.test(jk) && !/kp-jb-next:not\(\.gpfocus,:hover\) \.kp-mq/.test(jk), "jukebox Portable : un titre trop long défile, « À suivre » aussi");
  check(/seg=\{!browsing\}/.test(jk) && /s\.volume < 0\.005 \? "mute"/.test(jk) && /s\.volume < 0\.005 \? "mute"/.test(js) && /\.kp-jb \.kp-mq svg\.kp-lcd\{display:inline-block/.test(jk), "jukebox : haut-parleur barré à 0 %, en TV comme en Portable");
  check(/<PlayPanel playing=\{s\.playing\}/.test(js) && /kp-jq-go\{border-color:#3FD07A/.test(js) && /kp-jq-play\{[^}]*border-color:#FF4D5E/.test(js) && /play: \[\[34, 178, 98\], \[63, 208, 122\]/.test(js) && /cancelAnimationFrame\(id\)/.test(js), "écran du jukebox : panneau de points, vert en lecture ; l'animation s'arrête avec lui");
  check(["prev", "next", "play", "shuffle", "repeat"].every((b) => js.includes(`kp-jq-b-${b}`)) && /onOptionsButton: press\.play, onSecondaryButton: press\.shuffle/.test(jk) && /onMenuButton: press\.repeat/.test(jk), "écran du jukebox : chaque bouton rebondit, avec sa touche aussi");
  check(/if \(!tv \|\| !pick \|\| !s\.now\) return; const id = setTimeout\(\(\) => setPick\(null\), 10000\)/.test(jk) && /touched\(\);\s+if \(b !== 5/.test(jk), "jukebox TV : retour au jeu qui joue après 10 s sans appui");
  check(/\{browsing \? <Line text=\{t\("À écouter"\)\}/.test(js), "écran du jukebox : « À écouter » sur un jeu affiché qui ne joue pas");
  check(/v\.state === "ready" \? "ready"/.test(vd) && /mode === "get" \? " kp-jq-dl"/.test(vd), "écran du jukebox : le témoin TV suit l'état de la vidéo");
  {
    const load = async (f) => import(`data:text/javascript,${encodeURIComponent(createRequire(import.meta.url)("typescript").transpileModule(fs.readFileSync(path.join(ROOT, f), "utf8"), { compilerOptions: { module: 99, target: 99 } }).outputText)}`);
    const { segments } = await load("src/segments.ts"), D = await load("src/dots.ts");
    check(segments("Été").on === segments("ETE").on && segments("A").width === 10 && segments("ゼルダ") === null && segments("") === null, "segments : accents retirés, écriture normale si un caractère manque");
    check([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"].every((c, i, l) => l.every((d, k) => k === i || segments(d).on !== segments(c).on || "5S".includes(c))), "segments : chaque lettre et chaque chiffre se distinguent");
    const one = (c) => JSON.stringify(D.dots(c)?.on);
    const all = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!?&%+-:"];
    check(all.every((c, i) => one(c) && all.every((d, k) => k === i || one(d) !== one(c) || "0O".includes(c))), "points : chaque lettre et chaque chiffre se distinguent");
    check(D.dots("É").on.some(([, y]) => y < 0) && D.dots("p").on.some(([, y]) => y === 8) && D.dots("Œuvre™").w === D.dots("OEuvre").w && D.dots("ゼルダ") === null && D.dots("") === null, "points : accents, jambages, écriture normale si un caractère manque");
    check(D.fitDots("Court", 99) === "Court" && /…$/.test(D.fitDots("The Jackbox Party Pack 9", 60)) && D.dots(D.fitDots("The Jackbox Party Pack 9", 60)).w <= 60, "points : un texte trop long est coupé à sa place");
    // Une seule ligne défile à la fois : le départ de la suivante vient après l'arrivée de la précédente.
    const css = D.turns("z", [{ w: 400, room: 279, gap: 30, p: 3 }, { w: 100, room: 279, gap: 30, p: 2 }, { w: 300, room: 214, gap: 30, p: 1.5 }]);
    const pc = (k) => [...css.match(new RegExp(`@keyframes z${k}\\{0%,([\\d.]+)%.*?steps\\(\\d+,end\\)\\}([\\d.]+)%`)).slice(1)].map(Number);
    check(!/z1\{/.test(css) && pc(0)[0] < pc(0)[1] && pc(0)[1] < pc(2)[0] && pc(2)[1] < 100, "points : une seule ligne défile à la fois, un texte court ne bouge pas");
  }
  check(/onMoveDown: toPlay/.test(jk) && /onUp=\{toPlay\}/.test(jk), "jukebox : en descendant de la borne, la manette arrive sur Lecture");
  check(/onMenuButton: press\.repeat/.test(jk) && /b="menu"[^\n]*t\("Répéter"\)/.test(jk), "jukebox : « Répéter » à la manette et dans le pied de page");
  check(/>\.kp-legend:not\(\.kp-legend-juke\)\{display:none!important\}/.test(jk), "jukebox : la légende des jaquettes laisse sa place");
  const ix = src("src/index.tsx");
  check(/<PanelSection title="Kumo">\s*<BackRow \/>/.test(ix) && /closeActivePlugin\(\)/.test(ix), "menu Decky : « Retour » sous le nom de Kumo");
  check(/kumo-upd-main">\{main\}<\/span>\s*<span style=[^>]*>\s*<span className="kumo-upd-ver">[^\n]*\s*<span className="kumo-upd-new">/.test(ix), "mise à jour : « Nouveau » à côté de la version, l'action garde toute sa ligne");
  check(/TopBar[^\n]*useCompact\(\) \? <PBand/.test(src("src/ui/Pages.tsx")), "Portable : bandeau Portable sur toutes les pages");
}

// Fenêtre des notifications : retrouvée une fois, pas rouverte toutes les 5 s (« Habiller le volet » coupé).
let opens = 0;
const toastWin = { closed: false, location: { href: "x" } };
toastWin.document = { title: "notificationtoasts_uid0", defaultView: toastWin };
const toastMod = loadTs("src/toasts.ts", { "@decky/ui": { toastClasses: {}, getGamepadNavigationTrees: () => [{ m_ID: "QuickAccess", m_Root: { m_element: { ownerDocument: { title: "QuickAccess_uid0" } } } }] }, "./fonts.generated": {}, "./playing": {}, "./ui/theme": {} },
  { window: { open: () => { opens++; return toastWin; } } });
for (let i = 0; i < 4; i++) toastMod.toastDoc();
check(opens === 1, `fenêtre des notifications demandée ${opens} fois`);

// Kumo désactivé ou désinstallé : le voile de rechargement part ; pendant une mise à jour, il reste.
// Vidéos de la borne : une à la fois, panne et quota respectés, rien sans demande, arrêt à la fermeture.
{
  const store = {}, calls = [];
  const lib = { 1: { state: "ready", src: "es", size: 0, file: "es-1.mp4" }, 2: { state: "new", src: "steam", size: 0 }, 3: { state: "new", src: "ss", size: 0 }, 4: { state: "found", src: "steam", size: 2e6 }, 5: { state: "none", src: "ss", size: 0 }, 6: { state: "new", src: "ss", size: 0 } };
  let active = 0, most = 0, answer = (g) => ({ state: "ready", src: lib[g.appid].src, size: 1e6, file: `${g.appid}.mp4` });
  const api = {
    video_library: async () => ({ items: JSON.parse(JSON.stringify(lib)), used: 0, ss: true, nas: true }),
    video_find: async (g) => { calls.push(`find${g.appid}`); return { state: "found", src: lib[g.appid].src, size: 3e6 }; },
    video_get: async (g) => { calls.push(`get${g.appid}`); most = Math.max(most, ++active); await wait(5); active--; return answer(g); },
    video_progress: async () => ({ appid: 0, got: 0, size: 0 }), video_stop: async () => { calls.push("stop"); return true; }, video_clear: async () => { calls.push("clear"); return true; },
  };
  const V = loadTs("src/videos.ts", { "@decky/api": { callable: (n) => api[n] }, "./stores": { emuInfo: () => null, romFile: () => "" } }, { localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } });
  const list = [1, 2, 3, 4, 5, 6].map((appid) => ({ appid, name: `Jeu ${appid}`, g: { name: `Jeu ${appid}`, raw: {} } }));
  await V.openVideos(list);
  check(calls.length === 0 && V.videoUrl(1)?.endsWith("/videos/es-1.mp4") && !V.videoUrl(2), "vidéos : rien n'est cherché ni téléchargé sans demande");
  const c = V.videoCount();
  check(c.ready === 1 && c.have.es === 1 && c.todo === 4 && c.none === 1 && c.size === 2e6 + V.GUESS.steam + 2 * V.GUESS.ss, "vidéos : nombres et poids annoncés");
  await V.findVideo(list[1]); await V.findVideo(list[1]);
  check(calls.join() === "find2" && V.vidState().items[2].size === 3e6, "vidéos : un jeu n'est cherché qu'une fois");
  V.getAllVideos(list); V.getVideo(list[5]); await wait(80);
  check(calls.slice(1).join() === "get2,get6,get3,get4" && most === 1, "vidéos : une à la fois, le jeu demandé passe devant");
  check(V.videoCount().ready === 5 && JSON.stringify(V.videoCount().have) === '{"steam":2,"ss":2,"es":1}' && V.vidState().used === 4e6 && !V.vidState().run && !V.vidState().cur, "vidéos : tout est prêt, le compteur s'arrête");
  V.brokenVideo(list[0]);
  check(V.vidState().items[1].state === "new" && !V.videoUrl(1), "vidéo illisible : l'image revient");
  V.setVideosOn(false); check(!V.videoUrl(2) && store["kumo:juke-video"] === "0", "vidéos coupées : réglage retenu"); V.setVideosOn(true);
  calls.length = 0; answer = (g) => (lib[g.appid].src === "ss" ? { error: "quota" } : { state: "ready", src: "steam", size: 1e6, file: "x.webm" });
  await V.openVideos(list); V.getAllVideos([list[2], list[5], list[3]]); await wait(60);
  check(calls.join() === "get3,get4" && V.vidState().error === "quota", "quota ScreenScraper atteint : les jeux Steam continuent");
  calls.length = 0; await V.openVideos(list); V.getAllVideos(list); await wait(1); V.closeVideos(); await wait(40);
  check(calls.join() === "get2,stop" && !V.vidState().run, "jukebox fermé : le téléchargement s'arrête");
  // ScreenScraper en panne : une attente (sa pause de 60 s, ici accélérée), un nouvel essai, puis les jeux Steam continuent.
  let down = 1;
  answer = (g) => (lib[g.appid].src === "ss" && down-- > 0 ? { error: "net" } : { state: "ready", src: lib[g.appid].src, size: 1e6, file: "x.mp4" });
  const V2 = loadTs("src/videos.ts", { "@decky/api": { callable: (n) => api[n] }, "./stores": { emuInfo: () => null, romFile: () => "" } }, { localStorage: { getItem: () => null, setItem: () => {} }, setTimeout: (f, ms) => setTimeout(f, ms >= 1000 ? 1 : ms) });
  calls.length = 0; await V2.openVideos(list); V2.getAllVideos([list[2], list[5], list[3]]); await wait(300);
  check(calls.join() === "get3,get3,get6,get4" && !V2.vidState().error, `panne courte de ScreenScraper : tout est téléchargé (${calls})`);
  down = 99; calls.length = 0; await V2.openVideos(list); V2.getAllVideos([list[2], list[5], list[3]]); await wait(300);
  check(calls.join() === "get3,get3,get4" && V2.vidState().error === "ss", `ScreenScraper reste muet : les jeux Steam continuent (${calls})`);
  calls.length = 0; await V2.openVideos(list); V2.getAllVideos([list[2], list[3]]); await wait(15); V2.stopVideos(); await wait(120);
  check(calls.join() === "get3,stop" && !V2.vidState().run && !V2.vidState().cur, `arrêt pendant l'attente : respecté (${calls})`);
}
// Notices : une à la fois, le jeu demandé passe devant, pause pendant un jeu, notice supprimée laissée de côté.
{
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const calls = []; let playing = false, lib, stopped = false, slow = 5, answer = (g) => ({ state: "ready", src: "ss", size: 1e6, skip: false });
  const fresh = () => { lib = { 1: ["ready"], 2: ["new"], 3: ["found", 4e6], 4: ["found", 5e6, true], 5: ["none"], 6: ["found", 2e6] }; for (const k in lib) lib[k] = { state: lib[k][0], src: "ss", size: lib[k][1] ?? 0, skip: !!lib[k][2] }; };
  fresh();
  const api = {
    manual_info: async (g) => { calls.push(`info${g.appid}`); return { ...lib[g.appid], list: [] }; },
    manual_library: async () => ({ items: JSON.parse(JSON.stringify(lib)), used: 1e6, ss: true }),
    manual_get: async (g, l, r) => { calls.push(`get${g.appid}${r}`); stopped = false; for (let i = 0; i < slow && !stopped; i++) await wait(1); return stopped ? { ...lib[g.appid], error: "stop" } : answer(g); },
    manual_progress: async () => ({ appid: 0, got: 0, size: 0 }), manual_stop: async () => { calls.push("stop"); stopped = true; return true; },
    manual_set_file: async () => ({}), manual_remove: async () => ({}), manual_clear: async () => true, manual_open: async () => ({}), manual_page: async () => "", manual_close: async () => true,
  };
  const quick = { setTimeout: (f, ms) => setTimeout(f, ms >= 1000 ? 2 : ms), setInterval: (f) => setInterval(f, 3) };
  const N = loadTs("src/notices.ts", { "@decky/api": { callable: (n) => api[n] }, "./i18n": { isFr: true }, "./music": { gameRunning: () => playing }, "./stores": { emuInfo: () => null, romFile: () => "" } }, quick);
  const games = [1, 2, 3, 4, 5, 6].map((appid) => ({ appid, name: `Jeu ${appid}`, raw: {} }));
  await N.openLibrary(games);
  const c = N.noteCount(games);
  check(!calls.length && c.ready === 1 && c.todo === 3 && c.fresh === 1 && c.skip === 1 && c.none === 1 && c.size === 6e6 + N.GUESS, "notices : nombres et poids, sans rien demander");
  N.getAllNotes(games); N.getNote(games[5], "us"); await wait(120);
  check(calls.join() === "get2,get6us,get3" && !N.noteState().run && !N.noteState().cur, `notices : le jeu demandé passe devant, la supprimée reste de côté (${calls})`);
  calls.length = 0; fresh(); await N.openLibrary(games); slow = 400; N.getAllNotes(games); await wait(15); playing = true; await wait(60);
  check(calls[0] === "get2" && calls.includes("stop") && N.noteState().paused && N.noteState().run.total === 3, `notices : en pause pendant un jeu (${calls})`);
  slow = 5; playing = false; await wait(150);
  check(calls.filter((x) => x.startsWith("get")).join() === "get2,get2,get3,get6" && !N.noteState().paused, `notices : le téléchargement reprend au même jeu (${calls})`);
  calls.length = 0; fresh(); answer = () => ({ state: "found", src: "ss", size: 1, error: "quota" }); await N.openLibrary(games); N.getAllNotes(games); await wait(60);
  check(calls.join() === "get2" && N.noteState().error === "quota", "notices : quota atteint, tout s'arrête");
  calls.length = 0; fresh(); answer = (g) => (g.appid === 2 ? { ...lib[2], error: "late" } : { state: "ready", src: "ss", size: 1, skip: false }); await N.openLibrary(games); N.getAllNotes(games); await wait(80);
  check(calls.join() === "get2,get3,get6" && N.noteState().error === "" && !N.noteState().run, `notices : un jeu trop long à chercher n'arrête pas le lot (${calls})`);
  calls.length = 0; fresh(); answer = () => ({ state: "ready", src: "ss", size: 1, skip: false }); await N.openLibrary(games); slow = 20; N.getAllNotes(games); await wait(5);
  await N.addNote(games[2], "/x.pdf"); await N.removeNote(games[5]); await wait(150);
  check(calls.filter((x) => x.startsWith("get")).join() === "get2" && !N.noteState().run, `notices : un PDF ajouté ou une notice supprimée pendant le lot n'est pas écrasé (${calls})`);
  slow = 5; calls.length = 0; fresh(); answer = (g) => ({ ...lib[g.appid], error: "net" }); await N.openLibrary(games); N.getAllNotes(games); let seenNull = false; for (let i = 0; i < 60; i++) { seenNull ||= !!N.noteState().run && !N.noteState().cur; await wait(2); } await wait(200);
  check(calls.join() === "get2,get2" && seenNull && N.noteState().error === "net" && !N.noteState().run, `notices : panne, une pause puis un seul nouvel essai (${calls})`);
  check(/safeStop\("notices", stopNotes\)/.test(fs.readFileSync(path.join(ROOT, "src/index.tsx"), "utf8")), "notices : le lot s'arrête quand Kumo est rechargé");
  check(JSON.stringify(N.spreads([0.7, 0.7, 0.7, 1.4, 0.7, 0.7, 0.7])) === "[[1],[2,3],[4],[5,6],[7]]", "notices : couverture seule, puis deux pages, page double seule");
  const nx = fs.readFileSync(path.join(ROOT, "src/ui/Notices.tsx"), "utf8"), pg = fs.readFileSync(path.join(ROOT, "src/ui/Pages.tsx"), "utf8");
  check(/\{tv && <NoticeButton/.test(pg) && (pg.match(/ic=\{27\} tv/g) ?? []).length === 1, "notices : en TV seulement");
  check(/stopPropagation\(\); go\(d\)/.test(nx) && !/kp-nr-t[^\n]*onClick=\{\(\) => go/.test(nx), "lecteur : LT / RT à la souris tournent la page sans zoomer");
  check(["press)}", "manage)}", "back)}", "go(-1)} />", "go(1)} />"].every((x) => nx.slice(nx.indexOf('className="kp-nr-keys"')).split("</Page>")[0].includes(x)), "lecteur : la barre du bas se clique à la souris");
  check(/autoFocus label=\{no\}/.test(nx), "supprimer une notice : « Non » choisi à l'ouverture");
}
{
  const cb = fs.readFileSync(path.join(ROOT, "src/ui/Cabinet.tsx"), "utf8");
  check(/v\.muted = true/.test(cb) && /muted loop playsInline/.test(cb) && /if \(paused\) v\.pause\(\)/.test(cb), "vidéo de la borne : sans le son, en boucle, figée en pause");
}

const reload = loadTs("src/reload.ts", { "./fonts.generated": {}, "./i18n": {}, "./steam": {} }, { window: {}, localStorage: {}, performance });
check(reload.kumoGone({ disabledPlugins: [{ name: "Kumo" }] }, null) && reload.kumoGone({ disabledPlugins: [] }, ["Unifideck"]), "Kumo parti : voile gardé");
check(!reload.kumoGone({ disabledPlugins: [] }, ["Kumo"]) && !reload.kumoGone(null, null) && !reload.kumoGone({ disabledPlugins: [{ name: "Unifideck" }] }, null), "Kumo présent : voile retiré");

// Unifideck pas encore prêt : une réponse vide ne fait pas passer ses jeux pour installés.
let ufd = { success: true, data: [{ app_id: 5, store: "epic", installed: false }] };
const later = [];
const sto = loadTs("src/stores.ts", { "@decky/api": { callable: () => async () => ({}) }, "./playing": { every: () => () => {} }, react: any, "./i18n": { t: (s) => s }, "simple-icons": new Proxy({}, { get: () => ({}) }), "./platformLogos": platformLogos, "./consoleLogos": { CONSOLE_LOGOS: new Proxy({}, { get: () => ({}) }) } },
  { window: { DeckyPluginLoader: { plugins: [{ name: "Unifideck" }] }, DeckyBackend: { call: async () => ufd }, setTimeout: (f) => { later.push(f); return f; }, clearTimeout: (f) => { if (later.includes(f)) later.splice(later.indexOf(f), 1); } }, localStorage: { getItem: () => null, setItem: () => {} } });
sto.startStores(); await wait(5);
check(sto.installedOverride(5) === false, "jeu Unifideck non installé");
ufd = { success: true, data: [] }; sto.startStores(); await wait(5);
check(sto.installedOverride(5) === false && later.length === 1, "réponse vide : état gardé, et redemandé vite");
while (later.length) { later.shift()(); await wait(5); }
check(sto.installedOverride(5) === undefined, "vide plusieurs fois de suite : c'est vrai");
sto.startStores(); await wait(5);
check(!later.length, "Unifideck sans jeu : pas de demandes en boucle");
// Reconnaissance des raccourcis : ni une ROM prise pour un jeu de boutique, ni un jeu PC pris pour un jeu émulé.
const storesWith = (shortcuts, plugins = [], call = async () => null, saved = null) => {
  const soon = []; const kept = { v: saved };
  const st = loadTs("src/stores.ts", { "@decky/api": { callable: () => async () => shortcuts }, "./playing": { every: () => () => {} }, react: any, "./i18n": { t: (s) => s }, "simple-icons": new Proxy({}, { get: () => ({}) }), "./platformLogos": platformLogos, "./consoleLogos": { CONSOLE_LOGOS: new Proxy({}, { get: () => ({}) }) } },
    { window: { DeckyPluginLoader: { plugins }, DeckyBackend: { call }, setTimeout: (f) => { soon.push(f); return f; }, clearTimeout: (f) => { if (soon.includes(f)) soon.splice(soon.indexOf(f), 1); } }, localStorage: { getItem: () => kept.v, setItem: (_, v) => { kept.v = v; } } });
  return { st, soon, kept };
};
{
  const R = "/run/media/deck/SD/Emulation/roms", T = "/home/deck/Emulation/tools/launchers";
  const cases = [
    ['"/usr/bin/flatpak"', `run org.libretro.RetroArch -L "/x/cores/melonds_libretro.so" "${R}/nds/Legendary Starfy, The (USA).nds"`, "nds"],
    [`"${T}/rpcs3.sh"`, `--no-gui "${R}/ps3/Skyrim Legendary Edition/PS3_GAME/USRDIR/EBOOT.BIN"`, "ps3"],
    [`"${T}/dolphin-emu.sh"`, `-b -e "${R}/wii/Rockstar Games Presents Table Tennis.wbfs"`, "wii"],
    [`"${T}/retroarch.sh"`, `-L "/x/genesis_plus_gx_libretro.so" "${R}/megadrive/Ecco the Dolphin.md"`, "megadrive"],
    ['"/usr/bin/flatpak"', 'run org.DolphinEmu.dolphin-emu -b -e "/home/deck/jeux/Luigi.gcz"', "gc"],
    [`"${T}/dolphin-emu.sh"`, '-b -e "/home/deck/jeux/WiiWare.wad"', "wii"],
    ['"/home/deck/Applications/Eden-Linux-v0.0.3-x86_64.AppImage"', '-f -g "/home/deck/jeux/Mario.nsp"', "switch"],
    [`"${T}/eden.sh"`, `-f -g "${R}/switch/Mario.nsp"`, "switch"],
    ['"/home/deck/Applications/yuzu.AppImage"', "", "switch"], ['"/usr/bin/ares"', '--system n64 "/home/deck/jeux/Mario.z64"', "n64"],
    [`"${T}/model-2-emulator.sh"`, '"daytona"', "segaarcade"],
    [`"${T}/retroarch.sh"`, `-L "/x/prboom_libretro.so" "${R}/doom/DOOM.WAD"`, "doom"], [`"${T}/retroarch.sh"`, '-L "/x/prboom_libretro.so" "/home/deck/jeux/DOOM.WAD"', "doom"],
    [`"${T}/retroarch.sh"`, `-L "/x/mame_libretro.so" "${R}/cdimono1/Hotel Mario.chd"`, "cdi"], [`"${T}/retroarch.sh"`, `-L "/x/px68k_libretro.so" "${R}/x68000/Akumajou.m3u"`, "x68000"],
    [`"${T}/retroarch.sh"`, `-L "/x/zzz.so" "${R}/trs-80/Zaxxon.dsk"`, "trs80"], [`"${T}/retroarch.sh"`, `-L "/x/zzz.so" "${R}/sgb/Kirby.gb"`, "gb"],
    [`"${T}/retroarch.sh"`, `-L "/x/zzz.so" "${R}/gamate/Tetris.bin"`, "retroarch"], [`"${R}/ports/Celeste Classic.sh"`, "", "ports"],
    ['"/home/deck/pico-8/pico8"', "", null], ['"/home/deck/Games/Quake II/quake2.exe"', "", null], ['"/home/deck/Games/Flashback/fb.exe"', "", null],
    ['"/home/deck/Games/Little Nightmares/LittleNightmares.exe"', "", null], ['/home/deck/Games/Antares/Antares.exe', "", null],
    ['"/home/deck/Games/Eden Crafters/Eden.exe"', "", null], ['"/home/deck/Games/Garden of Eden/game.exe"', "", null], ['"/usr/bin/dolphin"', "", null],
    ['"/home/deck/Games/Yuzusoft/Senren.exe"', "", null], ['"/home/deck/Games/Heroes-Demo/Game.exe"', "", null],
    ['"/home/deck/Games/Mass Effect Legendary Edition/me.exe"', "", null], ['"/home/deck/Games/Death on the Nile/game.exe"', "", null],
    ['"/home/deck/.local/bin/legendary"', "launch Fortnite", "epic"], ['"/usr/bin/lutris"', "lutris:rungameid/3", "lutris"],
  ];
  const { st } = storesWith(Object.fromEntries(cases.map(([e, o], i) => [i + 1, [e, o]])));
  st.startStores(); await wait(5);
  const nameOf = (rom) => st.emuInfo({ appid: cases.findIndex(([e, o]) => `${e} ${o}`.includes(rom)) + 1, app_type: 1073741824 })?.console;
  check(nameOf("/cdimono1/") === "CD-i" && nameOf("/sgb/") === "Super Game Boy" && nameOf("/gamate/") === "Gamate", "nom des plateformes rares");
  // Les listes de l'écran suivent celles du moteur : sinon une machine reliée n'a jamais ses images à la page Illustrations.
  const py = fs.readFileSync(path.join(ROOT, "main.py"), "utf8"), keysOf = (n) => { const b = py.slice(py.indexOf(`\n${n} = {`)); return Array.from(b.slice(0, b.indexOf("\n}\n")).matchAll(/"([a-z0-9]+)": *[[\d]/g), (m) => m[1]).sort().join(); };
  check(keysOf("LIBRETRO") === [...st.RETRO_CONSOLES].sort().join(), "machines RetroArch : écran et moteur différents");
  check(keysOf("SS_SYSTEMS") === [...st.SS_CONSOLES].sort().join(), "machines ScreenScraper : écran et moteur différents");
  check(Object.keys(platformLogos.PLATFORMS).every((id) => st.EMU_STORES.has(id) && st.STORES[id].inner), "plateforme sans logo ou hors émulation");
  cases.forEach(([e, o, want], i) => { const got = st.storeOf({ appid: i + 1, app_type: 1073741824 }); check(got === want, `raccourci mal reconnu : ${e} ${o} → ${got} (attendu ${want})`); });
}
// Unifideck retiré, absent au démarrage ou lent : ses jeux ne passent pas tous pour installés.
{
  const U = '"/home/deck/homebrew/plugins/Unifideck/bin/unifideck-launcher"', sc = { 5: [U, "epic:a"], 6: [U, "epic:b"], 7: ['"/x/jeu.exe"', ""] };
  const gone = storesWith(sc); gone.st.startStores(); await wait(5);
  check(gone.st.installedUnknown(5) && !gone.st.installedUnknown(7) && gone.soon.length === 1, "Unifideck pas encore là : ses jeux ne sont pas comptés, et il est redemandé vite");
  for (let i = 0; gone.soon.length; i++) { check(i < 4, "Unifideck absent : demandes en boucle"); if (i >= 4) break; gone.soon.shift()(); await wait(5); }
  check(gone.st.installedOverride(5) === false && gone.st.installedOverride(7) === undefined, "Unifideck retiré : ses jeux ne sont plus installés, les autres raccourcis si");
  const list = { success: true, data: [{ app_id: 5, store: "epic", installed: true }, { app_id: "6", store: "epic", installed: false }] };
  const ok = storesWith(sc, [{ name: "Unifideck" }], async () => list); ok.st.startStores(); await wait(5);
  check(ok.st.installedOverride(5) === true && ok.st.installedOverride(6) === false && !!ok.kept.v, "liste d'Unifideck lue et gardée");
  const slow = storesWith(sc, [{ name: "Unifideck" }], async () => { throw new Error("muet"); }, ok.kept.v); slow.st.startStores(); await wait(5);
  check(slow.st.installedOverride(5) === true && slow.st.installedOverride(6) === false && slow.soon.length === 1, "Unifideck muet : dernière liste connue, et redemandé vite");
}
// Unifideck bloqué : la lecture des raccourcis se termine quand même (la fiche l'attend).
const mute = [];
const stoMute = loadTs("src/stores.ts", { "@decky/api": { callable: () => async () => ({}) }, "./playing": { every: () => () => {} }, react: any, "./i18n": { t: (s) => s }, "simple-icons": new Proxy({}, { get: () => ({}) }), "./platformLogos": platformLogos, "./consoleLogos": { CONSOLE_LOGOS: new Proxy({}, { get: () => ({}) }) } },
  { window: { DeckyPluginLoader: { plugins: [{ name: "Unifideck" }] }, DeckyBackend: { call: () => new Promise(() => {}) }, setTimeout: (f, ms) => { mute.push([f, ms]); return f; }, clearTimeout: () => {} }, localStorage: { getItem: () => null, setItem: () => {} } });
stoMute.startStores(); await wait(5);
check(!stoMute.shortcutsReady() && mute.some(([, ms]) => ms === 5000), "Unifideck bloqué : attente limitée à 5 s");
mute.filter(([, ms]) => ms === 5000).forEach(([f]) => f()); await wait(5);
check(stoMute.shortcutsReady(), "Unifideck bloqué : le reste de Kumo continue");

// Illustrations automatiques : arrêtées quand on coupe le réglage, en attente pendant une partie.
const artStore = new Map([["kumo:auto-art", "1"]]); let searched = 0, inGame = false;
const appStore = { allApps: Array.from({ length: 5 }, (_, i) => ({ appid: i + 1, app_type: 1073741824, display_name: `Jeu ${i}` })), GetCustomVerticalCapsuleURLs: () => [], GetCustomHeroImageURLs: () => ["x"], GetCustomLogoImageURLs: () => ["x"] };
const art = loadTs("src/autoart.ts", { "@decky/api": { callable: (n) => async () => (n === "sgdb_has_key" ? true : (searched++, { games: [] })), toaster: { toast() {} } }, "./i18n": { tn: () => "" }, "./playing": { playing: () => inGame }, "./ui/Artwork": { applyArt: async () => true } },
  { window: { appStore }, localStorage: { getItem: (k) => artStore.get(k) ?? null, setItem: (k, v) => artStore.set(k, v) }, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 20)) });
inGame = true; const artRun = art.runAutoArt(false); await wait(60);
check(searched === 0, "recherche d'illustrations pendant un jeu");
inGame = false; while (searched < 2) await wait(5);
art.setAutoArtOn(false); await artRun;
check(searched <= 3 && !art.autoArtState().running, `réglage coupé : la recherche continue (${searched})`);

// Pourcentages selon la langue, et animations réduites partout.
const i18src = fs.readFileSync(path.join(ROOT, "src/i18n.ts"), "utf8");
check(/pctSign = [^\n]*`\$\{n\}\\u00a0%` : `\$\{n\}%`/.test(i18src), "signe % selon la langue");
for (const f of fs.readdirSync(path.join(ROOT, "src/ui")).filter((x) => x.endsWith(".tsx"))) check(!/\} %[`<]/.test(fs.readFileSync(path.join(ROOT, "src/ui", f), "utf8")), `« x % » écrit à la main dans ${f}`);
check(/prefers-reduced-motion: reduce\)\{:is\(\[class\^="kp-"\]/.test(fs.readFileSync(path.join(ROOT, "src/styles.ts"), "utf8")), "animations réduites : toutes les fenêtres de Kumo");

// Tuiles de lancement : le nom de leur couleur est composé (kp-lt-…), une recherche de styles inutilisés ne le voit pas.
const stylesSrc = fs.readFileSync(path.join(ROOT, "src/styles.ts"), "utf8");
for (const [, c] of fs.readFileSync(path.join(ROOT, "src/ui/Pages.tsx"), "utf8").matchAll(/<LTile [^>]*?c="(\w+)"/g)) check(stylesSrc.includes(`.kp-lt-${c}{background-color:`), `tuile de lancement sans couleur : ${c}`);

// Carte retournée de l'Accueil (X) : demi-tour, retour par X, B ou un autre jeu, et valeurs affichées.
{
  const slots = []; let at = 0; const timers = new Map(); let tid = 0;
  const react = { useState: (v) => { const i = at++; if (!(i in slots)) slots[i] = v; return [slots[i], (n) => { slots[i] = typeof n === "function" ? n(slots[i]) : n; }]; }, useRef: (v) => { const i = at++; return (slots[i] ??= { current: v }); }, useEffect: () => { at++; }, createElement: (c) => ({ c }) };
  const cb = loadTs("src/ui/CardBack.tsx", { react, "@decky/api": { callable: () => async () => null }, "../i18n": { t: (x) => x, minutesText: (m) => `${m} min`, locale: "fr-FR", dec: String, pctSign: String } },
    { React: react, window: { setTimeout: (f) => { timers.set(++tid, f); return tid; }, clearTimeout: (i) => timers.delete(i) } });
  const run = () => { at = 0; return cb.useCardFlip({ appid: 1, minutes: 5 }, true, () => ""); };
  const tick = () => { const l = [...timers.values()]; timers.clear(); l.forEach((f) => f()); };
  let c = run();
  check(!c.back && c.cls === "" && !c.pad.onCancel, "carte : au repos, B garde son rôle");
  c.pad.onGamepadBlur(); check(!timers.size && !run().back, "carte : quitter une jaquette normale ne fait rien");
  for (const [how, back] of [["X", (x) => x.pad.onSecondaryButton()], ["B", (x) => check(x.pad.onCancel() === true, "carte : B ne quitte pas l'accueil")], ["autre jeu", (x) => x.pad.onGamepadBlur()]]) {
    run().pad.onSecondaryButton(); check(run().back && !run().cls.includes("kp-flipped"), "carte : dos posé avant de tourner");
    tick(); c = run(); check(c.cls.includes("kp-flipped") && c.pad.onCancel, "carte retournée");
    back(c); check(run().back && !run().cls.includes("kp-flipped"), `carte : ${how} la remet`);
    tick(); check(!run().back && run().cls === "", `carte : dos retiré après ${how}`);
  }
  check(cb.rarest([8.5, null, 1.3, 0]) === 1.3 && cb.rarest([null]) === null, "succès le plus rare");
  check(/^2.743 h$/.test(cb.bigHours(164561)), `heures avec milliers : ${cb.bigHours(164561)}`);
  check(cb.bigHours(90) === "90 min", "moins de 10 h : durée habituelle");
}

// Tuile à deux infos de l'Accueil : choix des jeux, dates et paires.
{
  const fr = { t: (x, v) => x.replace(/\{(\w+)\}/g, (_, k) => v?.[k] ?? ""), locale: "fr-FR", pctSign: String };
  const ht = loadTs("src/ui/HomeTile.tsx", { react: any, "@decky/api": { callable: () => async () => null }, "@decky/ui": {}, "../i18n": fr, "../stores": { installedOverride: () => undefined, emuInfo: () => null, STORES: { epic: {} } }, "./Dice": { isLauncherApp: (g) => g.name === "ES-DE" } }, { window: {} });
  const now = 2e9, day = 86400;
  const G = (appid, o) => ({ appid, name: `j${appid}`, minutes: 600, lastPlayed: now - day, installed: true, raw: { app_type: 1, minutes_playtime_last_two_weeks: o?.two ?? 0 }, ...o });
  check(ht.mainGame([G(1), G(2, { two: 90 }), G(3, { two: 900, raw: { app_type: 2, minutes_playtime_last_two_weeks: 900 } })]).appid === 2, "en ligne : le jeu Steam le plus joué ces deux semaines");
  check(ht.mainGame([G(1, { lastPlayed: 5 }), G(2, { lastPlayed: 9 })]).appid === 2 && ht.mainGame([]) === null, "en ligne : sinon le dernier lancé");
  const old = { lastPlayed: now - 300 * day };
  check(ht.forgotten([G(1), G(2, old), G(3, { ...old, installed: false }), G(4, { ...old, name: "ES-DE" })], now).map((g) => g.appid).join() === "2", "jeu délaissé : installé, sans les lanceurs");
  check(ht.forgotten([G(3, { ...old, installed: false })], now).length === 1, "jeu délaissé : à défaut, un jeu désinstallé");
  const cap = ht.nextCap([G(1, { minutes: 164561 }), G(2, { minutes: 5316 }), G(3, { minutes: 1152 })], now);
  check(cap.g.appid === 2 && cap.cap === 100, "prochain cap : le plus proche, à moins de 30 h");
  check(ht.almostDone({ 1: [31, 43], 2: [11, 12], 3: [5, 5], 4: [1, 2] }).appid === 2 && ht.almostDone({ 3: [5, 5] }) === null, "presque fini");
  const l = [5, 3, 9, 7].map((appid) => ({ appid }));
  check(ht.ofDay(l, 10) === ht.ofDay([...l].reverse(), 10) && ht.ofDay([], 10) === null && new Set([...Array(12)].map((_, d) => ht.ofDay(l, d).appid)).size === 4, "jeu du jour : stable dans la journée, change ensuite");
  const at = (d, h, m = 0) => new Date(2026, 11, d, h, m);
  check(ht.until(at(31, 17) / 1000, at(31, 1)) === "jusqu'à 17 h" && ht.until(at(31, 17, 30) / 1000, at(31, 1)) === "jusqu'à 17 h 30" && /^jusqu'au 31 déc/.test(ht.until(at(31, 17) / 1000, at(28, 1))), "fin de l'offre Epic");
  const F = (free, o) => ({ nCapacity: 1000, nFreeSpace: free, bIsMounted: true, ...o });
  check(ht.diskOf([F(300), F(40, { bIsDefaultFolder: true })]).free === 40 && ht.diskOf([F(40, { bIsDefaultFolder: true, bIsMounted: false }), F(300)]).free === 300, "espace disque : le disque des installations, s'il est branché");
  check(ht.diskOf([]) === null && ht.diskOf(null) === null && ht.diskOf([F(1, { nCapacity: 0 })]) === null, "espace disque : inconnu");
  const is = loadTs("src/ui/InstallSize.tsx", { react: any, "@decky/api": { callable: () => async () => null }, "../i18n": fr, "../library": {}, "./iconset": {} }, { window: {} });
  check(is.mostFree([F(300), F(40, { bIsDefaultFolder: true }), F(900, { bIsMounted: false })]) === 300 && is.mostFree([F(0)]) === 0 && is.mostFree([]) === null && is.mostFree(null) === null, "place libre : le disque branché qui en a le plus");
  check([300, 149, 49].map((x) => ht.diskColor({ free: x, total: 1000 })).join() === "lav,orange,red", "espace disque : couleur d'alerte");
  check(JSON.stringify(ht.pairs([1, 2, 3, 4, 5])) === "[[1,2],[3,4]]", "toujours deux infos par paire");
  check(!/getBoundingClientRect/.test(fs.readFileSync(path.join(ROOT, "src/ui/Pages.tsx"), "utf8").match(/function useTileWidth[\s\S]*?\n\}/)[0]), "largeur des tuiles du haut : jamais mesurée à l'écran (animation d'entrée)");
  {
    // LT / RT sur l'Accueil : faux éléments, mêmes sélecteurs que la page.
    const pg = fs.readFileSync(path.join(ROOT, "src/ui/Pages.tsx"), "utf8"), i = pg.indexOf("export const stepHome"), body = pg.slice(pg.indexOf("=> {", i) + 4, pg.indexOf("\n};", i)).replace(/<HTMLElement>/g, "").replace(/ as HTMLElement \| null/g, "");
    const HOME_TOP = pg.match(/const HOME_TOP = "([^"]+)"/)[1], step = new Function("HOME_TOP", "d", "evt", body).bind(null, HOME_TOP);
    let got = null;
    const el = (id) => ({ id, contains(x) { return x?.id === id; }, querySelector: () => null, focus() { got = id; } });
    const items = ["a", "b", "c"].map(el), box = { querySelectorAll: () => items };
    const at = (id, row, d) => { got = null; step(d, { target: { id, closest: (s) => ((s === ".kp-row") === row && id ? box : null) } }); return got; };
    check([at("a", true, 1), at("b", true, -1), at("c", true, 1), at("a", true, -1), at("b", false, 1), at("z", true, 1)].join() === "b,a,,,c,", "accueil : LT / RT, tuile voisine de la même rangée, arrêt aux bouts");
    check((pg + fs.readFileSync(path.join(ROOT, "src/ui/Portable.tsx"), "utf8")).match(/triggers=\{stepHome\}/g)?.length === 2, "accueil : LT / RT en TV et en Portable");
  }
  check(/b !== 7 && b !== 8/.test(fs.readFileSync(path.join(ROOT, "src/ui/HomeTile.tsx"), "utf8")), "LT / RT changent de paire");
  check(/querySelector\("\.DialogContent"\)\) return;/.test(fs.readFileSync(path.join(ROOT, "src/ui/Pages.tsx"), "utf8")), "arrivée sur une page : la sélection n'est pas reprise à une fenêtre ouverte");
  check((fs.readFileSync(path.join(ROOT, "src/styles.ts"), "utf8").match(/\.kp-ht:has\(:is\(\.gpfocus,\.kp-ht-pager:hover\)\)/g) ?? []).length === 4, "pastille LT / RT : reste ouverte sous la souris (pas de clignotement)");
  const nt = fs.readFileSync(path.join(ROOT, "src/ui/Notes.tsx"), "utf8");
  check(!/Focusable/.test(nt) && /"vgp_ondirection", onDir/.test(nt), "nouveautés : la sélection reste sur Fermer, le texte ne la prend pas");
}

// Tuile Alimentation : humeur de la pile, limite, mode éco ; minuteur de veille.
{
  const pw = loadTs("src/ui/PowerTile.tsx", { react: any, "@decky/api": { callable: () => async () => null }, "@decky/ui": {}, "../i18n": { t: (x) => x, pct: (x) => `${Math.round(x * 100)} %` } }, { React: { createElement: () => null, Fragment: "f" }, window: {} });
  const B = (level, o) => ({ level, present: true, plugged: false, charging: false, full: false, secondsLeft: 0, ...o });
  check([B(0.9), B(0.4), B(0.2), B(0.1), B(0.1, { plugged: true }), B(0.1, { plugged: true, charging: true }), B(0, { present: false })].map((b) => `${pw.batLevel(b)}/${pw.mood(b)}`).join()
    === "ok/calm,mid/calm,low/sad,crit/panic,ok/smile,ok/laugh,ok/smile", "pile : couleur et humeur");
  check(pw.nextLimit(80, 0) === 100 && pw.nextLimit(100, 0) === 80 && pw.nextLimit(100, 90) === 90 && pw.nextLimit(100, 100) === 80, "limite de charge : 100 % puis retour à celle d'avant");
  check(pw.ecoWatts({ min: 3, max: 15 }) === 8 && pw.ecoWatts({ min: 5, max: 30 }) === 16 && pw.ecoWatts({ min: 10, max: 12 }) === 10, "mode éco");
  const C = (x, i, v, p, o) => ({ eControllerType: 32, nXInputIndex: x, nControllerIndex: i, unVendorID: v, unProductID: p, ucBatteryLevel: 100, ...o });
  const X = [0x45e, 0x2d1], PS = [0x54c, 0xce6], deck = C(0, 15, 0x28de, 0x1205, { eControllerType: 4 }), L = ([v, p], o) => ({ v, p, ...o });
  const who = (list, linux) => pw.players(pw.steamPads(list), linux).join("");
  check(who([deck], []) === "" && who([deck, C(1, 0, ...X)], [L([0x46d, 0xb01d], { lvl: 2 }), L(X, { lvl: 3 })]) === "3", "joueurs : J1 est la première manette, ni le Deck ni la souris");
  check(who([deck, C(1, 1, ...X), C(2, 0, ...X), C(3, 2, ...PS)], [L(X, { lvl: 1 }), L(X, { lvl: 4 }), L(PS, { pct: 51 })]) === "413", "joueurs : deux manettes identiques, suivies par leur place");
  const two = [L(X, { lvl: 1 }), L(X, { lvl: 4 })];
  check(who([deck, C(1, 0, ...X), C(2, 1, ...X)], two) === "14" && who([deck, C(2, 0, ...X), C(1, 1, ...X)], two) === "41", "joueurs : J1 et J2 inversés dans Steam, la charge suit la manette");
  check(who([C(1, 0, 0x45e, 0xb13)], [L([0x45e, 0x28e], { pct: 0 })]) === "1", "joueurs : même fabricant si le pilote change le modèle");
  check(who([C(1, 0, ...X), C(2, 1, 0x28de, 0x1102, { ucBatteryLevel: 60 })], []) === "03", "joueurs : charge inconnue, et manette de Valve lue dans Steam");
  check(pw.steamPads([1, 2, 3, 4, 5].map((n) => C(n, n, ...X))).length === 4 && [1, 2, 3, 4].map(pw.levelText).join() === "Faible,Moyenne,Bonne,Pleine", "joueurs : quatre au plus");

  let now = 1e12, tick = null, slept = 0; const toasts = [];
  const st = loadTs("src/sleeptimer.ts", { "@decky/api": { toaster: { toast: (x) => toasts.push(x) } }, "./i18n": { t: (x) => x } },
    { Date: { now: () => now }, window: { setInterval: (f) => { tick = f; return 1; }, clearInterval: () => { tick = null; }, SteamClient: { System: { SuspendPC: () => { slept++; } } } } });
  const go = (min) => { for (let i = 0; i < min * 6 && tick; i++) { now += 10_000; tick(); } };
  check(st.sleepLeft() === 0, "minuteur : arrêté au départ");
  st.setSleep(30); check(st.sleepLeft() === 30 && st.sleepStep() === 30, "minuteur : 30 min");
  go(28); check(st.sleepLeft() === 2 && !toasts.length, "minuteur : rien avant la dernière minute");
  go(1); check(toasts.length === 1 && !slept, "minuteur : une bulle, une minute avant");
  go(5); check(slept === 1 && toasts.length === 1 && st.sleepLeft() === 0 && !tick, "minuteur : une seule mise en veille");
  st.setSleep(60); go(5); now += 3 * 3600e3; tick(); check(slept === 1 && st.sleepLeft() === 0 && !tick, "minuteur : annulé si le Deck a dormi entre-temps");
  st.setSleep(30); st.setSleep(0); check(!tick && st.sleepLeft() === 0, "minuteur : annulé");
}

// Menu de Steam en tuiles : clés reconnues, jeu en cours retiré, ligne inconnue gardée, repli en liste.
{
  const React = { Children: { map: (c, f) => [c].flat(9).map((x) => f(x)).filter((x) => x != null) }, isValidElement: (x) => !!x?.type,
    cloneElement: (e, p) => ({ ...e, props: { ...e.props, ...p } }) };
  const gen = loadTs("src/ui/menuTiles.generated.ts", {}, {});
  const { menuTiles } = loadTs("src/ui/MenuTiles.tsx", { react: React, "react/jsx-runtime": { jsx: () => ({ type: "x", props: {} }), jsxs: () => ({ type: "x", props: {} }), Fragment: "f" },
    "simple-icons": { siSteam: { path: "M0 0" } }, "./controls": { hoverIn() {}, hoverOut() {} }, "./menuTiles.generated": gen }, { React: { createElement: () => ({ type: "x", props: {} }), Fragment: "f" } });
  const it = (key, props = {}) => ({ type: () => null, key, props: { label: key, ...props } });
  const KEYS = ["home", "library", "store", "chat", "media", "downloads", "settings", "power"];
  const menu = (kids) => ({ type: () => null, key: null, props: { children: [kids, { type: "div", key: null, props: {} }] } });
  check(KEYS.every((k) => gen.MENU_ART[k] && gen.MENU_COLORS[k]?.length === 2), "menu : un dessin et deux couleurs par rubrique");
  const r = menuTiles(menu([it("app", { app: { appid: -5 } }), it("home"), { type: "div", key: "divider-1", props: {} }, ...KEYS.slice(1).map((k) => it(k)), it("plugin")]), 4294967291).props;
  check(r["flow-children"] === "grid" && r.children.length === 10 && !r.children.some((c) => c.key === "app"), "menu : le jeu en cours et les séparateurs sont retirés");
  check(r.children[1].props.className === "kumo-mt" && r.children[9].props.className === "kumo-mx", "menu : une ligne inconnue devient une tuile neutre");
  check(menuTiles(menu([it("app", { app: { appid: 7 } }), ...KEYS.map((k) => it(k))]), 8).props.children.length === 10, "menu : un autre jeu ouvert garde sa tuile");
  check(!/dangerouslySetInnerHTML=\{\{/.test(fs.readFileSync(path.join(ROOT, "src/ui/MenuTiles.tsx"), "utf8")), "menu : dessins fixes, sinon les animations repartent chaque seconde");
  check(menuTiles(menu([it("a"), it("b")]), null) === null && menuTiles(null, null) === null, "menu méconnaissable : liste de Steam");
  // Menu Marche/arrêt : chaque action connue a sa scène, sa phrase et ses deux couleurs ; rien ne bouge hors de la ligne choisie.
  const pw = loadTs("src/powerArt.generated.ts", {}, {}), pm = fs.readFileSync(path.join(ROOT, "src/powerMenu.ts"), "utf8");
  const acts = [...fs.readFileSync(path.join(ROOT, "src/menus.ts"), "utf8").matchAll(/^  \[\/.*\/i, "(\w+)", "/gm)].map((m) => m[1]);
  check(acts.length === 9 && acts.every((k) => pw.POWER_SCENES[k]?.length === 3 && pw.POWER_ICONS[k]?.length === 3 && new RegExp(`^  ${k}: \\(\\) => t\\("`, "m").test(pm)) && !!pw.POWER_SCENES.cancel, "marche/arrêt : une scène, une icône et une phrase par action");
  check(pm.split(/\$\{[SI]\}/).filter((x) => /infinite/.test(x)).every((x) => /^(\$\{on\}|[.:])/.test(x)) && /const S = "\.kmn-art>\[data-on\] "/.test(pm), "marche/arrêt : seule la scène affichée bouge");
  check(!/infinite/.test(gen.MENU_ANIM.replace(/\.kumo-mt\.gpfocus [^{]*\{[^}]*\}/g, "")), "menu : rien ne bouge hors de la tuile choisie");
}

// Guillemets et ponctuation double : insécables en français.
{
  const fr = loadTs("src/i18n.ts", {}, { localStorage: { getItem: () => "fr" }, window: {}, navigator: {} });
  check(fr.t("Pastille « Nouveau patch »") === "Pastille «\u00a0Nouveau patch\u00a0»" && fr.t("Jouer à {n} ?", { n: "A : B" }) === "Jouer à A : B\u00a0?", "espaces insécables en français");
  const en = loadTs("src/i18n.ts", {}, { localStorage: { getItem: () => "en" }, window: {}, navigator: {} });
  check(en.t("Pastille « Nouveau patch »") === "\u201cNew patch\u201d badge", "anglais inchangé");
}

// Jukebox : bulle des nouveaux morceaux.
{
  const mem = new Map(); let tracks = { 1: { title: "A" }, 2: { title: "B" } };
  const mu = loadTs("src/music.ts", { "@decky/api": { callable: (n) => async (id, name) => (n === "music_state" ? { enabled: null, volume: 1, tracks, themedeck: 0 } : n === "music_rename" ? (tracks = { ...tracks, [id]: { title: name } }, name) : null) }, "./steam": any, "./playing": any },
    { window: {}, localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) } });
  await mu.refreshMusic();
  check(mu.newTrackIds().length === 0, "jukebox : les morceaux déjà là ne sont pas nouveaux");
  let told = 0; mu.onTracks(() => told++);
  tracks = { 1: { title: "A" }, 2: { title: "B2" }, 3: { title: "C" } }; await mu.refreshMusic();
  check(told === 1, "jukebox : la tuile est prévenue quand la liste change");
  check(mu.newTrackIds().join() === "2,3", "jukebox : morceau ajouté ou remplacé compté");
  mu.markTracksSeen(); check(mu.newTrackIds().length === 0, "jukebox ouvert : plus de bulle");
  tracks = { 3: { title: "C" } }; await mu.refreshMusic(); mu.markTracksSeen(); tracks = { 1: { title: "A" }, 3: { title: "C" } }; await mu.refreshMusic();
  check(mu.newTrackIds().length === 0, "jukebox : un fichier revenu (NAS) n'est pas nouveau");
  await mu.renameTrack(1, "Mon titre"); await mu.refreshMusic();
  check(mu.trackOf(1).title === "Mon titre" && mu.newTrackIds().length === 0, "morceau renommé : pas compté comme nouveau");
  tracks = { ...tracks, 4: { title: "D" } }; await mu.refreshMusic(); await mu.renameTrack(4, "D2"); await mu.refreshMusic();
  check(mu.newTrackIds().join() === "4", "nouveau morceau renommé : toujours nouveau");
}

// Ruban sans fin (consoles, collections) et carrés d'infos de la rangée des filtres.
{
  const rb = loadTs("src/ui/Ribbon.tsx", { "@decky/ui": any, react: any }, {});
  check(rb.wrapAround(950, 1000, 400) === -50 && rb.wrapAround(-150, 1000, 400) === 850 && rb.wrapAround(400, 1000, 400) === 400, "ruban : chaque élément reste autour de la zone visible");
  check(rb.ribbonShift(400, 100, 800, 30, false) === 0 && rb.ribbonShift(20, 100, 800, 30, false) === -60 && rb.ribbonShift(780, 100, 800, 30, false) === 60, "ruban : il glisse juste assez pour montrer l'élément choisi");
  check(rb.ribbonShift(700, 100, 800, 0, true) === 300, "ruban : carte ouverte au milieu");
  for (let n = 1; n < 40; n++) for (let i = 0; i < n; i++) if (n > 1) check(rb.collTone(i, n) !== rb.collTone((i + 1) % n, n), `collections voisines de même couleur : ${i + 1} sur ${n}`);
  const fb = loadTs("src/ui/FilterBar.tsx", { "@decky/api": { callable: () => async () => null }, react: any, "../i18n": { ...i18n, t: (x, v) => x.replace(/\{n\}/g, v?.n ?? "") }, "../library": any, "../smartFilters": any, "../stores": any, "./iconset": any, "./Pages": any, "./Portable": any, "./Ribbon": any }, {});
  check([0, 45, 740, 20400].map(fb.shortTime).join() === "0 h,45 min,12 h,340 h", "carré du temps de jeu");
  const now = new Date(2027, 0, 1, 9), ago = (d) => new Date(2027, 0, 1 - d, 22).getTime() / 1000;
  check([0, ago(0) - 50000, ago(1), ago(3), ago(65), ago(400), ago(900)].map((x) => fb.shortSince(x, now)).join() === "Jamais,Auj.,Hier,3 j,2 mois,1 an,2 ans", "carré de la dernière partie");
  check([0, 850e6, 8.3e9, 120e9].map(fb.shortSize).join() === "–,850 Mo,8 Go,120 Go", "carré de la place");
}

console.log("test_frontend.mjs: ALL PASSED");
process.exit(0); // fondus en cours
