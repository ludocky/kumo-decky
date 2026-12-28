#!/usr/bin/env python3
"""Tests unitaires rapides pour main.py (correspondance À propos / Durée de vie / Wikipédia / ScreenScraper)."""
import ast
import os
import sys
import types

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

# 1. Vérification AST : aucune fonction ou méthode dupliquée.
src = open(os.path.join(ROOT, "main.py"), encoding="utf-8").read()
tree = ast.parse(src)
top_defs = [n.name for n in tree.body if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))]
dups = [x for x in set(top_defs) if top_defs.count(x) > 1]
assert not dups, f"Fonctions dupliquées dans main.py : {dups}"
cls = next(n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == "Plugin")
m_defs = [n.name for n in cls.body if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))]
m_dups = [x for x in set(m_defs) if m_defs.count(x) > 1]
assert not m_dups, f"Méthodes Plugin dupliquées dans main.py : {m_dups}"

# 2. Import de main.py avec un faux module decky.
decky = types.ModuleType("decky")
decky.DECKY_PLUGIN_SETTINGS_DIR = "/tmp/kumo-test-settings"
decky.DECKY_PLUGIN_DIR = ROOT
decky.logger = types.SimpleNamespace(info=lambda *a, **k: None, warning=lambda *a, **k: None, error=lambda *a, **k: None)
sys.modules["decky"] = decky

import main as M  # noqa: E402

# 3. Correspondance stricte des titres (_match_rank) : jamais de suites numérotées confondues.
assert M._match_rank("Mario Kart Arcade GP", "Mario Kart Arcade GP") == 1
assert M._match_rank("Mario Kart Arcade GP 2", "Mario Kart Arcade GP") == 0
assert M._match_rank("Mario Kart Arcade GP", "Mario Kart Arcade GP 2") == 0
assert M._match_rank("Street Fighter 6", "Street Fighter 5") == 0
assert M._match_rank("The Legend of Zelda: Wind Waker", "Legend of Zelda: Wind Waker") in (1, 2)
assert M._match_rank("Ridge Racer V: Arcade Battle", "Ridge Racer V") == 3
assert M._match_rank("Batman: Arkham Asylum", "Batman") == 0

# 4. Durée de vie (_life_rank) : rééditions acceptées (rang 4), suites numérotées refusées (0).
assert M._life_rank("Mario Kart Arcade GP 2", "Mario Kart Arcade GP") == 0
assert M._life_rank("Persona 5 Royal", "Persona 5") == 4
assert M._life_rank("Game DX Plus", "Game DX") == 4
assert M._life_rank("Hollow Knight", "Hollow Knight") == 1

# 5. Nettoyage de nom de ROM (_title_from_rom) et détection de ROM générique (_ss_rom_usable).
assert M._title_from_rom("Legend of Zelda, The - The Wind Waker (USA) (En,Fr)") == "The Legend of Zelda - The Wind Waker"
assert not M._ss_rom_usable("game.iso")
assert not M._ss_rom_usable("disc1.chd")
assert M._ss_rom_usable("Mario Kart Arcade GP.iso")

# 6. Filtre Wikipédia (_wiki_is_game, _wiki_bad_paren).
assert M._wiki_is_game("fr", "Mario Kart Arcade GP est un jeu de course développé par Namco et Nintendo sorti sur borne d'arcade.", "")
assert not M._wiki_is_game("fr", "Super Mario Bros. est un film américain sorti en 1993.", "film de 1993")
assert M._wiki_bad_paren("Batman (film)")
assert not M._wiki_bad_paren("Mario Kart Arcade GP (jeu vidéo)")

# 7. Méthodes attendues exposées au front.
for name in ("steam_reviews", "game_about", "about_search", "about_pick", "about_reset", "about_known", "life_get", "life_search", "life_pick", "life_reset", "life_known"):
    assert name in m_defs, f"Méthode manquante : {name}"

# 8. _ss_lock réentrant (évite tout interblocage si une fonction imbriquée appelle _ss_call).
with M._ss_lock:
    assert M._ss_lock.acquire(blocking=False), "_ss_lock doit être réentrant (RLock)"
    M._ss_lock.release()

# 9. Lien Unifideck (jeu Epic, GOG… → numéro Steam) : options de lancement lues dans shortcuts.vdf, cache lu
#    sans erreur même mal formé, numéros invalides ignorés.
import json as _json  # noqa: E402
import struct as _struct  # noqa: E402
import tempfile as _tmp  # noqa: E402


def _vdf_shortcut(idx, appid, name, opts):
    s = lambda k, v: b"\x01" + k.encode() + b"\x00" + v.encode() + b"\x00"
    return (b"\x00" + str(idx).encode() + b"\x00" + b"\x02appid\x00" + _struct.pack("<i", appid)
            + s("AppName", name) + s("Exe", "/x/unifideck-launcher") + s("LaunchOptions", opts) + b"\x08")


with _tmp.TemporaryDirectory() as d:
    vdf = os.path.join(d, "shortcuts.vdf")
    with open(vdf, "wb") as f:
        f.write(b"\x00shortcuts\x00" + _vdf_shortcut(0, -265147, "Bread and Fred", "epic:2a86")
                + _vdf_shortcut(1, -1000, "Jeu émulé", "-L core.so rom.iso") + b"\x08\x08")
    keys = M._ufd_launch_keys(vdf)
    assert keys == {(-265147) & 0xFFFFFFFF: "epic:2a86"}, keys
    meta = os.path.join(d, "metadata_cache.json")
    with open(meta, "w") as f:
        _json.dump({"data": {"epic:2a86": {"steam_appid": 1607680}, "gog:1": {"steam_appid": None},
                             "gog:2": {"steam_appid": "42"}, "gog:3": {"steam_appid": -5}, "gog:4": "x"}}, f)
    assert M._ufd_steam_ids(meta) == {"epic:2a86": 1607680, "gog:2": 42}
    with open(meta, "w") as f:
        f.write("{pas du json")
    assert M._ufd_cached("t-meta", meta, M._ufd_steam_ids) == {}
assert M._store_steam_id(367520) == 0  # vrai jeu Steam : pas de recherche

print("test_backend.py: ALL PASSED")
