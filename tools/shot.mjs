// Capture d'écran d'un onglet du client Steam : node tools/shot.mjs "<titre>" sortie.png
import { writeFileSync } from "node:fs";

const [title, out = "shot.png"] = process.argv.slice(2);
const targets = await (await fetch("http://127.0.0.1:8080/json")).json();
const t = targets.find((x) => x.title === title) ?? targets.find((x) => x.title.replace(/\s/g, " ").includes(title));
if (!t) {
  console.error("Onglet introuvable :", targets.map((x) => x.title).join(" | "));
  process.exit(1);
}
const ws = new WebSocket(t.webSocketDebuggerUrl);
ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: "Page.captureScreenshot", params: { format: "png" } }));
ws.onmessage = (m) => {
  const r = JSON.parse(m.data);
  if (r.id !== 1) return;
  if (r.error) console.error(r.error);
  else { writeFileSync(out, Buffer.from(r.result.data, "base64")); console.log("OK", out); }
  ws.close();
};
