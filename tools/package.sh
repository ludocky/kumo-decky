#!/usr/bin/env bash
# Construit out/Kumo.zip au format attendu par Decky (un dossier Kumo/ à la racine).
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build >/dev/null
STAGE="$(mktemp -d)"
mkdir -p "$STAGE/Kumo/dist" out
cp plugin.json package.json main.py LICENSE "$STAGE/Kumo/"
cp dist/index.js "$STAGE/Kumo/dist/"
# Identifiants développeur ScreenScraper (gardés hors du dépôt, voir tools/screenscraper-dev.sh) : chiffrés dans le zip
# avec une clé tirée au hasard à chaque construction, écrite dans la copie de main.py du zip (jamais dans le dépôt).
SSDEV="$HOME/.config/kumo-dev/screenscraper.json"
if [ -f "$SSDEV" ]; then
  python3 -I - "$SSDEV" "$STAGE/Kumo/ssdev.dat" "$STAGE/Kumo/main.py" <<'PY'
import base64, hashlib, hmac, json, os, sys
d = json.load(open(sys.argv[1]))
raw = json.dumps({"devid": d["devid"], "devpassword": d["devpassword"]}).encode()
key, nonce = os.urandom(32), os.urandom(16)
stream = b"".join(hashlib.sha256(key + nonce + i.to_bytes(4, "big")).digest() for i in range(len(raw) // 32 + 1))
body = bytes(a ^ b for a, b in zip(raw, stream))
tag = hmac.new(key, nonce + body, hashlib.sha256).digest()[:16]
open(sys.argv[2], "w").write(base64.b64encode(nonce + body + tag).decode())
src = open(sys.argv[3], encoding="utf-8").read()
assert '\n_SS_K = ""\n' in src, "ligne _SS_K introuvable dans main.py"
open(sys.argv[3], "w", encoding="utf-8").write(src.replace('\n_SS_K = ""\n', f'\n_SS_K = "{key.hex()}"\n', 1))
PY
else
  echo "(sans identifiants ScreenScraper : lance tools/screenscraper-dev.sh pour les ajouter)"
fi
rm -f out/Kumo.zip
(cd "$STAGE" && python3 -I -m zipfile -c "$OLDPWD/out/Kumo.zip" Kumo)
echo "out/Kumo.zip prêt ($(du -h out/Kumo.zip | cut -f1))"
