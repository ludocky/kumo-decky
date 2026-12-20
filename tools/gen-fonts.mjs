// Embarque les polices (licence OFL) dans le plugin : le client Steam peut être hors ligne.
import { readFileSync, writeFileSync } from "node:fs";

const b64 = (p) => readFileSync(new URL(`../node_modules/${p}`, import.meta.url)).toString("base64");
const fredoka = b64("@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2");
const nunito = b64("@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2");

writeFileSync(
  new URL("../src/fonts.generated.ts", import.meta.url),
  `// Fichier généré par tools/gen-fonts.mjs – ne pas modifier.\n` +
    `export const FONT_CSS = \`@font-face{font-family:"Kumo Fredoka";font-weight:300 700;font-display:block;src:url(data:font/woff2;base64,${fredoka}) format("woff2")}` +
    `@font-face{font-family:"Kumo Nunito";font-weight:200 1000;font-display:block;src:url(data:font/woff2;base64,${nunito}) format("woff2")}\`;\n`
);
console.log("Polices embarquées :", Math.round((fredoka.length + nunito.length) / 1024), "Ko");
