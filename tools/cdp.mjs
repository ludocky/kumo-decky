// Évalue une expression JS dans un onglet du client Steam (débogueur CEF sur le port 8080).
// Usage : node tools/cdp.mjs "<titre de l'onglet>" "<expression>"   (expression lue sur stdin si "-")
import { readFileSync } from "node:fs";

const [title = "SharedJSContext", exprArg = "1+1"] = process.argv.slice(2);
const expr = exprArg === "-" ? readFileSync(0, "utf8") : exprArg;

const targets = await (await fetch("http://127.0.0.1:8080/json")).json();
const t = targets.find((x) => x.title === title) ?? targets.find((x) => x.title.replace(/\s/g, " ").includes(title));
if (!t) {
  console.error("Onglet introuvable. Onglets :", targets.map((x) => x.title).join(" | "));
  process.exit(1);
}
const ws = new WebSocket(t.webSocketDebuggerUrl);
ws.onopen = () =>
  ws.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: expr, awaitPromise: true, returnByValue: true } }));
ws.onmessage = (m) => {
  const r = JSON.parse(m.data);
  if (r.id !== 1) return;
  const res = r.result?.result;
  if (r.result?.exceptionDetails) console.error("Erreur :", JSON.stringify(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails));
  else console.log(typeof res?.value === "string" ? res.value : JSON.stringify(res?.value ?? res, null, 2));
  ws.close();
};
ws.onerror = (e) => { console.error("WebSocket :", e.message); process.exit(1); };
