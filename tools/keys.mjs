// Envoie des touches à un onglet du client (les flèches pilotent la navigation comme la croix) :
// node tools/keys.mjs "<titre>" ArrowRight ArrowDown Enter …
const [title, ...keys] = process.argv.slice(2);
const targets = await (await fetch("http://127.0.0.1:8080/json")).json();
const t = targets.find((x) => x.title.replace(/\s/g, " ").includes(title));
const ws = new WebSocket(t.webSocketDebuggerUrl);
const codes = { ArrowRight: 39, ArrowLeft: 37, ArrowUp: 38, ArrowDown: 40, Enter: 13, Escape: 27 };
let id = 0;
const send = (method, params) => new Promise((res) => { const my = ++id; const h = (m) => { const r = JSON.parse(m.data); if (r.id === my) { ws.removeEventListener("message", h); res(r); } }; ws.addEventListener("message", h); ws.send(JSON.stringify({ id: my, method, params })); });
ws.onopen = async () => {
  for (const k of keys) {
    for (const type of ["rawKeyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: codes[k], nativeVirtualKeyCode: codes[k] });
    await new Promise((r) => setTimeout(r, 250));
  }
  ws.close();
};
