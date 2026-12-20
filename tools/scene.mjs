// Scénario de test sur un onglet du client Steam, dans une seule session du débogueur
// (la taille d'écran simulée ne tient que pendant la session).
// node tools/scene.mjs "<titre>" 1280x720 key:ArrowDown wait:400 shot:/chemin.png eval:"expr" …
import { writeFileSync } from "node:fs";

const [title, size, ...steps] = process.argv.slice(2);
const targets = await (await fetch("http://127.0.0.1:8080/json")).json();
const t = targets.find((x) => x.title.replace(/\s/g, " ").includes(title));
if (!t) { console.error("Onglet introuvable"); process.exit(1); }
const ws = new WebSocket(t.webSocketDebuggerUrl);
let id = 0;
const send = (method, params = {}) => new Promise((res) => {
  const my = ++id;
  const h = (m) => { const r = JSON.parse(m.data); if (r.id === my) { ws.removeEventListener("message", h); res(r); } };
  ws.addEventListener("message", h);
  ws.send(JSON.stringify({ id: my, method, params }));
});
const codes = { ArrowRight: 39, ArrowLeft: 37, ArrowUp: 38, ArrowDown: 40, Enter: 13, Escape: 27 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

ws.onopen = async () => {
  if (size && size !== "-") {
    const [w, h] = size.split("x").map(Number);
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await sleep(700);
  }
  for (const s of steps) {
    const i = s.indexOf(":");
    const kind = s.slice(0, i), arg = s.slice(i + 1);
    if (kind === "key") {
      for (const type of ["rawKeyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: arg, code: arg, windowsVirtualKeyCode: codes[arg], nativeVirtualKeyCode: codes[arg] });
      await sleep(300);
    } else if (kind === "wait") await sleep(Number(arg));
    else if (kind === "shot") {
      const r = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(arg, Buffer.from(r.result.data, "base64"));
      console.log("capture", arg);
    } else if (kind === "eval") {
      const r = await send("Runtime.evaluate", { expression: arg, awaitPromise: true, returnByValue: true });
      console.log("→", JSON.stringify(r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description));
    }
  }
  if (size && size !== "-") await send("Emulation.clearDeviceMetricsOverride");
  ws.close();
};
