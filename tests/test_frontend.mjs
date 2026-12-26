#!/usr/bin/env node
// Tests unitaires rapides côté front : classification des bulles (padtoasts.ts) et couverture i18n.
import fs from "node:fs";
import path from "node:path";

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

console.log("test_frontend.mjs: ALL PASSED");
