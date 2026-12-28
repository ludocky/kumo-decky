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

# 10. Aucun nom inexistant dans main.py : caché par un « except », il éteignait une source sans rien dire.
import builtins as _bi  # noqa: E402
import dis as _dis  # noqa: E402


def _globals_used(code):
    for ins in _dis.get_instructions(code):
        if ins.opname in ("LOAD_GLOBAL", "LOAD_NAME"):
            yield ins.argval
    for c in code.co_consts:
        if hasattr(c, "co_code"):
            yield from _globals_used(c)


_unknown = {n for n in _globals_used(compile(src, "main.py", "exec")) if not hasattr(M, n) and not hasattr(_bi, n)}
_unknown -= {"__module__", "__qualname__"} | set(m_defs) | {t.id for n in cls.body if isinstance(n, ast.Assign) for t in n.targets if isinstance(t, ast.Name)}
assert not _unknown, f"Noms inexistants dans main.py : {_unknown}"

# 11. « Pas le bon jeu ? » (À propos) : les quatre sources répondent, chacune peut tomber seule.
_keep = {k: getattr(M, k) for k in ("_http", "_ss_call", "_ss_dev", "_load", "_igdb_dev", "_igdb_search")}
_down = set()


def _fake_http(url, key=None, limit=0):
    if "wikipedia.org" in url:
        if "wiki" in _down:
            raise OSError("hors ligne")
        wl = url.split("//")[1][:2]
        text = "Crazy Taxi est un jeu vidéo développé par Hitmaker." if wl == "fr" else "Crazy Taxi is a video game developed by Hitmaker."
        return _json.dumps({"query": {"pages": {
            "3": {"index": 1, "title": "Hitmaker", "extract": "Hitmaker est un studio de jeu vidéo."},
            "2": {"index": 2, "title": "Crazy Taxi (film)", "extract": "Crazy Taxi est un film."},
            "4": {"index": 4, "title": "Crazy Taxi 2", "extract": text},
            "1": {"index": 3, "title": "Crazy Taxi (jeu vidéo)", "extract": text}}}}).encode(), ""
    if "steam" in _down:
        raise OSError("hors ligne")
    if "storesearch" in url:
        return _json.dumps({"items": [{"id": 71230, "name": "Crazy Taxi"}]}).encode(), ""
    assert "l=french" in url, url
    return _json.dumps({"71230": {"data": {"name": "Crazy Taxi", "short_description": "Conduis ton taxi."}}}).encode(), ""


def _fake_ss(endpoint, params, creds=None, skip_quota=False):
    if "ss" in _down:
        raise M.SSError("net")
    return {"jeux": [{"id": "1", "noms": [{"region": "eu", "text": "Crazy Taxi"}], "synopsis": [{"langue": "fr", "text": "Prends le volant."}]}]}


def _fake_igdb(name, console="", fields=""):
    if "igdb" in _down:
        raise OSError("hors ligne")
    return [{"name": "Crazy Taxi", "summary": "Drive a taxi.", "url": "x"}]


M._http, M._ss_call, M._igdb_search = _fake_http, _fake_ss, _fake_igdb
M._ss_dev, M._load, M._igdb_dev = (lambda: ("x", "y")), (lambda: {"ss_user": "x"}), (lambda: ("x", "y"))
_console = next(iter(M.SS_SYSTEMS))
_srcs = lambda: {(x["src"], x.get("lang", "")) for x in M._about_search("Crazy Taxi", "fr|en", True, _console)}
_all = {("ss", "fr"), ("wiki", "fr"), ("wiki", "en"), ("steam", ""), ("igdb", "en")}
assert _srcs() == _all, _srcs()
_wk = [x["title"] for x in M._about_search("Crazy Taxi", "fr|en", True, _console) if (x["src"], x["lang"] if "lang" in x else "") == ("wiki", "fr")]
assert _wk == ["Crazy Taxi (jeu vidéo)", "Crazy Taxi 2"], _wk  # ni film, ni studio, dans l'ordre de la recherche
# Wikipédia demande d'attendre (429) : une seule demande, puis plus rien jusqu'à l'heure indiquée.
_asked = []


def _busy_http(url, key=None, limit=0):
    if "wikipedia.org" in url:
        _asked.append(url)
        raise M.urllib.error.HTTPError("x", 429, "Too Many Requests", {"Retry-After": "13"}, None)
    return _fake_http(url, key, limit)


M._http = _busy_http
assert _srcs() == {x for x in _all if x[0] != "wiki"} and len(_asked) == 1, _asked
assert 10 < M._wiki_wait[0] - M.time.time() <= 13
M._http, M._wiki_wait[0] = _fake_http, 0.0
for one in ("ss", "wiki", "steam", "igdb"):
    _down = {one}
    assert _srcs() == {x for x in _all if x[0] != one}, (one, _srcs())
_down = {"ss", "wiki", "steam", "igdb"}
try:
    _srcs()
    raise AssertionError("toutes les sources en panne : une erreur est attendue, pas une liste vide")
except M.SSError:
    pass
for k, v in _keep.items():
    setattr(M, k, v)

# 12. Réglages : un fichier abîmé ou illisible une fois n'efface jamais les comptes et les clés.
import builtins  # noqa: E402

with _tmp.TemporaryDirectory() as d:
    decky.DECKY_PLUGIN_SETTINGS_DIR = d
    cfg = os.path.join(d, "kumo.json")
    M._settings_mem = None
    assert M._load() == {}
    M._save({"sgdb_key": "k", "music": {"1": {}}})
    assert _json.load(open(cfg + ".bak")) == M._load() and os.stat(cfg + ".bak").st_mode & 0o077 == 0
    # Abîmé, sans rien en mémoire : copie de secours, et le fichier est réparé.
    open(cfg, "w").write("{coupé")
    M._settings_mem = None
    assert M._load()["sgdb_key"] == "k" and _json.load(open(cfg))["sgdb_key"] == "k"
    # Illisible pour le moment (trop de fichiers ouverts…), ni mémoire ni copie : rien n'est enregistré par-dessus.
    os.remove(cfg + ".bak")
    M._settings_mem = None
    _open = builtins.open

    def _bad_open(f, *a, **k):
        if str(f).startswith(cfg):
            raise OSError(24, "Too many open files")
        return _open(f, *a, **k)

    builtins.open = _bad_open
    try:
        assert M._load() == {}
        try:
            M._update(lambda x: x.update({"about_lang": "fr"}))
            raise AssertionError("enregistrement attendu refusé")
        except RuntimeError:
            pass
    finally:
        builtins.open = _open
    assert M._load()["sgdb_key"] == "k"
    M._update(lambda x: x.update({"about_lang": "fr"}))
    assert M._load() == {"sgdb_key": "k", "music": {"1": {}}, "about_lang": "fr"}
    # Un compte retiré l'est aussi de la copie de secours.
    M._update(lambda x: x.pop("sgdb_key"))
    assert "sgdb_key" not in _json.load(open(cfg + ".bak"))
    # Abîmé et sans copie : mis de côté, pas effacé.
    os.remove(cfg + ".bak")
    open(cfg, "w").write("{coupé")
    M._settings_mem = None
    assert M._load() == {} and os.path.exists(cfg + ".illisible") and not os.path.exists(cfg)

print("test_backend.py: ALL PASSED")
