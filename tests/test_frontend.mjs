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
  const code = ts.transpileModule(fs.readFileSync(path.join(ROOT, file), "utf8"), { compilerOptions: { module: "commonjs", target: "es2022" } }).outputText;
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
}, { window: { SteamUIStore: steam, setInterval, clearInterval, setTimeout }, document: doc, localStorage: { getItem: () => null, setItem: () => {} }, fetch });
const sounding = () => players.some((a) => !a.paused);
let ticket = music.previewTicket();
check(await music.previewUrl("u", ticket) && sounding(), "extrait joué sur la page Musique");
music.stopMusic(0);
check(!sounding(), "extrait arrêté");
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

console.log("test_frontend.mjs: ALL PASSED");
process.exit(0); // fondus en cours
