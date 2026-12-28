#!/usr/bin/env bash
# Construit out/Kumo.zip au format attendu par Decky (un dossier Kumo/ à la racine).
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build >/dev/null
STAGE="$(mktemp -d)"
# Le dossier de préparation contient la clé et les identifiants chiffrés : supprimé à la fin, même en cas d'erreur.
trap 'rm -rf "$STAGE"' EXIT
mkdir -p "$STAGE/Kumo/dist" out
# Licences : celles des polices et des bibliothèques embarquées doivent accompagner le plugin.
cp plugin.json package.json main.py LICENSE THIRD_PARTY.md "$STAGE/Kumo/"
cp -r licenses "$STAGE/Kumo/"
cp dist/index.js "$STAGE/Kumo/dist/"
# Identifiants développeur ScreenScraper et clés Twitch d'IGDB (gardés hors du dépôt, voir tools/screenscraper-dev.sh et
# tools/igdb-dev.sh) : chiffrés dans le zip avec une clé tirée au hasard à chaque construction, écrite dans la copie de
# main.py du zip (jamais dans le dépôt).
python3 -I - "$HOME/.config/kumo-dev" "$STAGE/Kumo" <<'PY'
import base64, hashlib, hmac, json, os, sys
src_dir, out = sys.argv[1], sys.argv[2]
files = {"screenscraper.json": ("ssdev.dat", ("devid", "devpassword")), "igdb.json": ("igdbdev.dat", ("client_id", "client_secret"))}
key, done = os.urandom(32), []
for name, (dat, fields) in files.items():
    p = os.path.join(src_dir, name)
    if not os.path.isfile(p):
        print(f"(sans {name} : voir tools/{'screenscraper' if dat == 'ssdev.dat' else 'igdb'}-dev.sh)")
        continue
    d = json.load(open(p))
    raw = json.dumps({k: d[k] for k in fields}).encode()
    nonce = os.urandom(16)
    stream = b"".join(hashlib.sha256(key + nonce + i.to_bytes(4, "big")).digest() for i in range(len(raw) // 32 + 1))
    body = bytes(a ^ b for a, b in zip(raw, stream))
    tag = hmac.new(key, nonce + body, hashlib.sha256).digest()[:16]
    open(os.path.join(out, dat), "w").write(base64.b64encode(nonce + body + tag).decode())
    done.append(dat)
if done:
    mp = os.path.join(out, "main.py")
    src = open(mp, encoding="utf-8").read()
    assert '\n_SS_K = ""\n' in src, "ligne _SS_K introuvable dans main.py"
    open(mp, "w", encoding="utf-8").write(src.replace('\n_SS_K = ""\n', f'\n_SS_K = "{key.hex()}"\n', 1))
PY
rm -f out/Kumo.zip
(cd "$STAGE" && python3 -I -m zipfile -c "$OLDPWD/out/Kumo.zip" Kumo)
echo "out/Kumo.zip prêt ($(du -h out/Kumo.zip | cut -f1))"
