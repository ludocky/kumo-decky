#!/usr/bin/env bash
# Construit out/Kumo.zip au format attendu par Decky (un dossier Kumo/ à la racine).
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build >/dev/null
STAGE="$(mktemp -d)"
mkdir -p "$STAGE/Kumo/dist" out
cp plugin.json package.json main.py LICENSE "$STAGE/Kumo/"
cp dist/index.js "$STAGE/Kumo/dist/"
rm -f out/Kumo.zip
(cd "$STAGE" && python3 -I -m zipfile -c "$OLDPWD/out/Kumo.zip" Kumo)
echo "out/Kumo.zip prêt ($(du -h out/Kumo.zip | cut -f1))"
