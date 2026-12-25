#!/usr/bin/env bash
# Enregistre les clés de l'application Twitch de Kumo (accès à IGDB, durée de vie des jeux) sur ce Deck, hors du dépôt
# (~/.config/kumo-dev/igdb.json, lisible par toi seul). tools/package.sh les ajoute, chiffrées, dans Kumo.zip.
# Elles ne doivent jamais être commitées.
set -euo pipefail
DIR="$HOME/.config/kumo-dev"
mkdir -p "$DIR" && chmod 700 "$DIR"
read -rp "Client ID de l'application Twitch : " CID
read -rsp "Client Secret (ne s'affiche pas) : " CSEC; echo
[ -n "$CID" ] && [ -n "$CSEC" ] || { echo "Rien d'enregistré (champ vide)."; exit 1; }
umask 077
CID="$CID" CSEC="$CSEC" python3 -I -c 'import json,os;json.dump({"client_id":os.environ["CID"],"client_secret":os.environ["CSEC"]},open(os.path.expanduser("~/.config/kumo-dev/igdb.json"),"w"))'
chmod 600 "$DIR/igdb.json"
# Vérification : un jeton Twitch est demandé, sans rien afficher d'autre que le résultat.
if CID="$CID" CSEC="$CSEC" python3 -I -c '
import json, os, urllib.parse, urllib.request, sys
q = urllib.parse.urlencode({"client_id": os.environ["CID"], "client_secret": os.environ["CSEC"], "grant_type": "client_credentials"}).encode()
try:
    r = json.load(urllib.request.urlopen(urllib.request.Request("https://id.twitch.tv/oauth2/token", data=q), timeout=20))
    sys.exit(0 if r.get("access_token") else 1)
except Exception:
    sys.exit(1)
'; then echo "Clés acceptées par Twitch. Enregistrées dans $DIR/igdb.json"
else echo "Enregistrées dans $DIR/igdb.json, mais Twitch les refuse : vérifie le Client ID et le Client Secret."; fi
