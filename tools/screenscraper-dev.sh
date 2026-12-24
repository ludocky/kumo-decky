#!/usr/bin/env bash
# Enregistre les identifiants développeur ScreenScraper de Kumo sur ce Deck, hors du dépôt
# (~/.config/kumo-dev/screenscraper.json, lisible par toi seul). tools/package.sh les ajoute,
# brouillés, dans Kumo.zip. Ils ne doivent jamais être commités.
set -euo pipefail
DIR="$HOME/.config/kumo-dev"
mkdir -p "$DIR" && chmod 700 "$DIR"
read -rp "Dev Pseudo ScreenScraper : " DEVID
read -rsp "Password (développeur, pas le DebugPassword) : " DEVPW; echo
[ -n "$DEVID" ] && [ -n "$DEVPW" ] || { echo "Rien d'enregistré (champ vide)."; exit 1; }
umask 077
DEVID="$DEVID" DEVPW="$DEVPW" python3 -I -c 'import json,os;json.dump({"devid":os.environ["DEVID"],"devpassword":os.environ["DEVPW"]},open(os.path.expanduser("~/.config/kumo-dev/screenscraper.json"),"w"))'
chmod 600 "$DIR/screenscraper.json"
echo "Enregistré dans $DIR/screenscraper.json"
