// Installe (ou réinstalle) out/Kumo.zip via Decky, confirme la fenêtre d'installation, puis ouvre le menu.
// À lancer après tools/package.sh, avec Big Picture ouvert.
import { resolve } from "node:path";

// --quiet : ne rouvre pas le panneau après l'installation (moins de sons « direction bloquée » de Steam pendant les tests).
const quiet = process.argv.includes("--quiet");
const zip = "file://" + resolve(new URL("../out/Kumo.zip", import.meta.url).pathname);
const targets = await (await fetch("http://127.0.0.1:8080/json")).json();
const t = targets.find((x) => x.title === "SharedJSContext");
const expr = `(async()=>{const W=SteamUIStore.WindowStore.GamepadUIMainWindowInstance; W.MenuStore.CloseSideMenus();
  DeckyBackend.call("utilities/install_plugin", ${JSON.stringify(zip)}, "Kumo");
  const d=W.BrowserWindow.document; let b=null;
  for(let i=0;i<40 && !b;i++){ await new Promise(r=>setTimeout(r,250)); b=[...d.querySelectorAll(".DialogButton")].find(e=>/^(Installer|Install)/.test(e.textContent.trim())); }
  if(!b) return "fenêtre d'installation introuvable"; b.click();
  for(let i=0;i<40;i++){ await new Promise(r=>setTimeout(r,250)); if(DeckyPluginLoader.plugins.some(p=>p.name==="Kumo")) break; }
  await new Promise(r=>setTimeout(r,1500));${quiet ? "" : " W.MenuStore.OpenSideMenu(1); await new Promise(r=>setTimeout(r,1200));"} return ${quiet ? '"Kumo réinstallé"' : '"Kumo réinstallé, menu ouvert"'};})()`;
const ws = new WebSocket(t.webSocketDebuggerUrl);
ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: expr, awaitPromise: true, returnByValue: true } }));
ws.onmessage = (m) => { const r = JSON.parse(m.data); if (r.id === 1) { console.log(r.result?.result?.value ?? JSON.stringify(r)); ws.close(); } };
