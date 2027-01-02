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

# 4 bis. Jeux du même nom : l'année départage, même quand la fiche de la machine n'a pas de durée.
def _life_year_test():
    ts = lambda y: int(__import__("calendar").timegm((y, 6, 1, 0, 0, 0)))
    n = "Need for Speed: Most Wanted"
    g = lambda i, y, name=n: {"id": i, "name": name, "first_release_date": ts(y)}
    wide = [g(1, 2012), g(2, 2005), g(3, 2005), g(5, 2005, n + " 2"), g(4, 2005)]
    olds = M._igdb_search, M._igdb_times
    hours = {1: 50, 2: 9, 3: 400, 5: 7}
    M._igdb_times = lambda ids: {i: {"hastily": 3600 * i, "count": hours[i]} for i in ids if i in hours}
    try:
        M._igdb_search = lambda name, console="", fields="": [g(4, 2005)] if console else wide
        assert [x["id"] for x in M._life_find(0, n, "gc")] == [3, 2], "même année, la plus renseignée d'abord"
        M._igdb_search = lambda name, console="", fields="": [{"id": 4, "name": n}] if console else wide
        assert M._life_find(0, n, "gc") == [], "année inconnue : rien plutôt qu'un autre jeu"
        assert [x["id"] for x in M._life_find(0, n, "gc", 2012)] == [1], "année de ScreenScraper"
        M._igdb_search = lambda name, console="", fields="": wide
        assert [x["id"] for x in M._life_find(0, n, "gc", 2012)][0] == 1, "la bonne année passe devant"
        assert [x["id"] for x in M._life_find(0, n, "")] == [1, 2, 3], "jeu de PC sans année : ordre d'IGDB"
    finally:
        M._igdb_search, M._igdb_times = olds


_life_year_test()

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
    # Ligne de lancement : gardée si Steam est en train de réécrire le fichier (vide ou coupé), relue s'il a changé.
    _lg = lambda: M._shortcut_launch(vdf, (-1000) & 0xFFFFFFFF)
    assert _lg() == "/x/unifideck-launcher -L core.so rom.iso" and M._shortcut_launch(vdf, 5) == ""
    _full = open(vdf, "rb").read()
    for _cut in (b"", _full[:90]):
        open(vdf, "wb").write(_cut)
        assert _lg().endswith("rom.iso")
    open(vdf, "wb").write(_full.replace(b"rom.iso", b"jeu2.iso"))
    assert _lg().endswith("jeu2.iso") and M._shortcut_launch(d + "/absent.vdf", 5) == ""
    assert M._ufd_steam_ids(meta) == {"epic:2a86": 1607680, "gog:2": 42}
    with open(meta, "w") as f:
        f.write("{pas du json")
    assert M._ufd_cached("t-meta", meta, M._ufd_steam_ids) == {}
assert M._store_steam_id(367520) == 0  # vrai jeu Steam : pas de recherche
# Place demandée (Unifideck) : téléchargement chez Epic, disque chez GOG, inconnue sinon.
_old = {k: getattr(M, k) for k in ("_ufd_cached", "_shortcuts_file")}
M._shortcuts_file = lambda a: "x"
M._ufd_cached = lambda tag, path, build: {"launch": {3000000001: "epic:a", 3000000002: "gog:b", 3000000003: "epic:c"}, "sizes": {"epic:a": 5, "gog:b": 7}}[tag]
try:
    assert [M._store_size(i) for i in (3000000001, 3000000002, 3000000003, 3000000004, 367520)] == [[5, True], [7, False], [0, False], [0, False], [0, False]]
finally:
    for k, v in _old.items():
        setattr(M, k, v)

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


def _fake_http(url, key=None, limit=0, timeout=20):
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


def _busy_http(url, key=None, limit=0, timeout=20):
    if "wikipedia.org" in url:
        _asked.append(url)
        raise M.urllib.error.HTTPError("x", 429, "Too Many Requests", {"Retry-After": "13"}, None)
    return _fake_http(url, key, limit)


M._http = _busy_http
assert _srcs() == {x for x in _all if x[0] != "wiki"} and len(_asked) == 1, _asked
assert 10 < M._wiki_wait[0] - M.time.time() <= 13
# Recherche automatique (À propos) : même pause après un refus, même si Wikipédia est muette (délai dépassé).
for _hush in (_busy_http, None):
    def _mute_http(url, key=None, limit=0, timeout=20):
        _asked.append(timeout)
        raise M.urllib.error.URLError(TimeoutError("délai dépassé"))
    M._http, M._wiki_wait[0] = _hush or _mute_http, 0.0
    _asked.clear()
    assert M._wiki_about("Crazy Taxi: High Roller", ["fr", "en"]) is None and len(_asked) == 1, _asked
assert _asked == [M.QUICK] and 50 < M._wiki_wait[0] - M.time.time() <= M.QUIET
# « À propos » d'un titre long inconnu : au plus huit demandes ; la pause demandée est attendue, sans annoncer de panne.
assert M._name_tails("Dungeons of Infinity and Beyond") == ["Dungeons of Infinity and Beyond", "Dungeons of Infinity"]
_slept, _sleep, _sid_by, _igdb_ab = [], M.time.sleep, M._steam_about_by_name, M._igdb_about


def _once_http(url, key=None, limit=0, timeout=20):
    _asked.append(url)
    if len(_asked) == 3:
        raise M.urllib.error.HTTPError("x", 429, "Too Many Requests", {"Retry-After": "50"}, None)
    return b'{"query": {}}', ""


def _fast_sleep(s):
    _slept.append(s)
    M._wiki_wait[0] = 0.0


M._http, M._wiki_wait[0], M.time.sleep = _once_http, 0.0, _fast_sleep
M._steam_about_by_name = M._igdb_about = lambda *a, **k: None
_asked.clear()
assert M._game_about("Dungeons of Infinity and Beyond", "fr|en", False) == {"src": ""} and len(_asked) == 9, _asked
assert len(_slept) == 1 and 48 < _slept[0] < 52, _slept
M.time.sleep, M._steam_about_by_name, M._igdb_about = _sleep, _sid_by, _igdb_ab
# Réseau coupé (échec immédiat) : pas de pause, tout repart dès le retour de la connexion.
M._wiki_wait[0] = 0.0
_down = {"wiki"}
M._http = _fake_http
assert M._wiki_about("Crazy Taxi", ["fr"]) is None and M._wiki_wait[0] == 0.0
_down = set()
# IGDB muet : une seule attente, puis une pause.
_uo, _tok = M.urllib.request.urlopen, dict(M._igdb)
M._igdb.update(token="t", until=M.time.time() + 999, down=0.0)
M._igdb_dev = lambda: {"client_id": "x", "client_secret": "y"}


def _mute_open(req, timeout=0, context=None):
    _asked.append(timeout)
    raise TimeoutError("délai dépassé")


M.urllib.request.urlopen = _mute_open
_asked.clear()
for _ in range(3):
    try:
        M._igdb_q("games", "x")
        raise AssertionError("IGDB muet : une erreur est attendue")
    except (OSError, M.IGDBError):
        pass
assert _asked == [M.QUICK], _asked
M.urllib.request.urlopen = _uo
M._igdb.clear()
M._igdb.update(_tok)
M._igdb_dev = lambda: ("x", "y")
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

# 12 bis. Jukebox : durées lues dans les fichiers, chemins relatifs, fichiers absents ou hors dossier.
with _tmp.TemporaryDirectory() as d:
    _dirs = M._music_dir
    M._music_dir = lambda appid=None: os.path.join(d, "music", *([str(appid)] if appid else []))
    os.makedirs(os.path.join(d, "music", "7"))
    _frame = bytes([0xFF, 0xFB, 0x90, 0x00]) + bytes(413)  # MPEG 1 couche 3, 128 kb/s, 44,1 kHz : 417 octets
    _xing = _frame[:36] + b"Xing" + (1).to_bytes(4, "big") + (10000).to_bytes(4, "big") + _frame[48:]
    _mvhd = b"mvhd" + bytes(12) + (1000).to_bytes(4, "big") + (90500).to_bytes(4, "big") + bytes(80)
    _mvhd = (len(_mvhd) + 4).to_bytes(4, "big") + _mvhd
    _files = {"fixe.mp3": b"ID3\x04\x00\x00\x00\x00\x01\x00" + bytes(128) + _frame * 1000, "variable #1.mp3": _xing + _frame * 20,
              "son.m4a": (8).to_bytes(4, "big") + b"free" + (len(_mvhd) + 8).to_bytes(4, "big") + b"moov" + _mvhd,
              "abime.mp3": b"\xff" * 50, "vide.m4a": b"", "autre.ogg": b"OggS"}
    for _n, _b in _files.items():
        open(os.path.join(d, "music", "7", _n), "wb").write(_b)
    _sec = {n: M._audio_seconds(os.path.join(d, "music", "7", n)) for n in _files}
    assert abs(_sec["fixe.mp3"] - 26.1) < 0.2 and abs(_sec["variable #1.mp3"] - 261.2) < 0.2 and _sec["son.m4a"] == 90.5, _sec
    assert _sec["abime.mp3"] == _sec["vide.m4a"] == _sec["autre.ogg"] == M._audio_seconds(d + "/absent.mp3") == 0
    open(os.path.join(d, "ailleurs.mp3"), "wb").write(_frame * 3)
    _lib = M._music_library({"7": {"path": os.path.join(d, "music", "7", "variable #1.mp3"), "title": "T"}, "8": {"path": d + "/absent.mp3"},
                             "9": {"path": os.path.join(d, "ailleurs.mp3")}, "x": {"path": os.path.join(d, "music", "7", "son.m4a")}})
    assert [(t["appid"], t["file"]) for t in _lib] == [(7, "7/variable #1.mp3"), (9, "")] and _lib[0]["title"] == "T", _lib
    M._music_dir = _dirs

# 12 ter. Nouvelle musique : l'ancienne n'est retirée qu'après l'enregistrement ; copie trop lente abandonnée : rien n'est perdu.
with _tmp.TemporaryDirectory() as d:
    import asyncio as _aio
    _keep = {k: getattr(M, k) for k in ("_music_dir", "_in_home", "_load", "_save", "_fbg")}
    _set = {"music": {}}
    _mdir = os.path.join(d, "music", "7")
    os.makedirs(_mdir)
    M._music_dir = lambda appid=None: os.path.join(d, "music", *([str(appid)] if appid else []))
    M._in_home, M._load = lambda p: True, lambda: _set
    _seen = []
    M._save = lambda data: _seen.append(sorted(os.listdir(_mdir)))
    for _n in ("ancien.mp3", "nouveau.mp3"):
        open(os.path.join(d, _n), "wb").write(_n.encode())
    _plug = M.Plugin()
    assert _aio.run(_plug.music_set_file(7, os.path.join(d, "ancien.mp3"))) and os.listdir(_mdir) == ["ancien.mp3"]

    async def _slow(secs, fn, *args):  # la copie finit, mais trop tard : l'attente est déjà abandonnée
        fn(*args)
        raise TimeoutError

    M._fbg = _slow
    assert _aio.run(_plug.music_set_file(7, os.path.join(d, "nouveau.mp3"))) == ""
    assert os.path.isfile(_set["music"]["7"]["path"]) and _set["music"]["7"]["path"].endswith("ancien.mp3"), "ancienne musique perdue"
    M._fbg = _keep["_fbg"]
    assert _aio.run(_plug.music_set_file(7, os.path.join(d, "nouveau.mp3")))
    assert _seen[-1] == ["ancien.mp3", "nouveau.mp3"] and os.listdir(_mdir) == ["nouveau.mp3"] and _set["music"]["7"]["path"].endswith("nouveau.mp3")
    # Le même fichier choisi de nouveau, depuis le dossier de Kumo : gardé.
    assert _aio.run(_plug.music_set_file(7, os.path.join(_mdir, "nouveau.mp3"))) and os.listdir(_mdir) == ["nouveau.mp3"]
    # Renommer : le fichier ne change pas ; un nom vide remet celui d'origine, une autre musique aussi.
    assert _aio.run(_plug.music_rename(7, "  Mon   titre  ")) == "Mon titre" and os.listdir(_mdir) == ["nouveau.mp3"]
    _lib = M._music_library(_set["music"])
    assert _lib[0]["title"] == "Mon titre" and _lib[0]["named"] is True, _lib
    assert len(_aio.run(_plug.music_rename(7, "x" * 500))) == 120
    assert _aio.run(_plug.music_rename(7, " ")) == "nouveau" and "name" not in _set["music"]["7"]
    assert _aio.run(_plug.music_rename(7, "Mon titre")) and _aio.run(_plug.music_set_file(7, os.path.join(d, "ancien.mp3"))) == "ancien"
    assert M._track_name(_set["music"]["7"]) == "ancien" and _aio.run(_plug.music_rename(99, "x")) == ""
    assert M._track_video("/a/Un titre [dQw4w9WgXcQ].m4a") == "dQw4w9WgXcQ" and M._track_video("/a/Un titre [Live].mp3") == ""
    for _k, _v in _keep.items():
        setattr(M, _k, _v)

# 13. ScreenScraper en panne : une pause, sans nouvelle demande ; quota épuisé : fiches et images s'arrêtent.
import asyncio  # noqa: E402

_real = {k: getattr(M, k) for k in ("_http", "_ss_dev", "_load", "_igdb_dev", "_igdb_search", "_run", "_shortcuts_file", "_python", "_store_steam_id")}
_n = []


def _dead(url, key=None, limit=0, timeout=20):
    _n.append(url)
    raise ConnectionRefusedError("hors ligne")


def _ss_err(want, fn, *a):
    try:
        fn(*a)
    except M.SSError as e:
        assert str(e) == want and "secret" not in repr(e), repr(e)
        return
    raise AssertionError(f"SSError({want}) attendue")


M._ss_quota.clear()
M._ss_down[0] = 0.0
M._http = _dead
_ss_err("net", M._ss_fetch, "https://x/?devpassword=secret")
_ss_err("net", M._ss_fetch, "https://x/?devpassword=secret")
assert len(_n) == 1, "ScreenScraper redemandé pendant la pause"
_ss_err("net", M._ss_fetch, "https://x/", 10, True)  # connexion d'un compte : toujours essayée
assert len(_n) == 2
M._ss_down[0] = 0.0


# Une recherche trop longue pour le site ne met pas les autres jeux en pause ; deux d'affilée, si.
def _late(url, key=None, limit=0, timeout=20):
    _n.append(1)
    raise TimeoutError("trop long")


_n.clear()
M._http = _late
_keep_auth, M._ss_auth = M._ss_auth, lambda creds=None: {"ssid": "x"}
_keep_cached, M._ss_cached = M._ss_cached, lambda key: None
_ss_err("net", M._ss_game, "dos", "", "Titre sans réponse")
assert M._ss_down[0] == 0.0 and len(_n) == 1, "un titre trop long : pas de pause"
_ss_err("net", M._ss_game, "dos", "", "Titre sans réponse")
assert len(_n) == 1, "même titre : pas redemandé tout de suite"
_ss_err("net", M._ss_game, "dos", "", "Autre titre")
assert M._ss_down[0] > 0 and len(_n) == 2, "deux d'affilée : le site est en panne, pause"
M._ss_auth, M._ss_cached = _keep_auth, _keep_cached
M._ss_down[0], M._ss_slow[0] = 0.0, 0
M._ss_late.clear()


def _over(url, key=None, limit=0, timeout=20):
    _n.append(url)
    raise M.urllib.error.HTTPError(url, 430, "quota", {}, None)


M._http = _over
_n.clear()
_ss_err("quota", M._ss_fetch, "https://x/mediaJeu.php")
_ss_err("quota", M._ss_fetch, "https://x/mediaJeu.php")
assert len(_n) == 1, "image demandée malgré le quota épuisé"
M._ss_quota.clear()

# 14. Coupure de réseau : jamais gardée comme « aucune description » ou « note 0 », et les autres sources sont essayées.
with _tmp.TemporaryDirectory() as d:
    decky.DECKY_PLUGIN_SETTINGS_DIR = d
    M._json_mem.clear()
    plug = M.Plugin()
    M._ss_dev, M._load, M._igdb_dev = (lambda: {"devid": "x", "devpassword": "secret"}), (lambda: {"ss_user": "x"}), (lambda: ("x", "y"))
    M._store_steam_id = lambda appid: 0
    about = lambda: asyncio.run(plug.game_about(5, "Crazy Taxi", "fr|en", True, _console, "Crazy Taxi.zip"))
    seen = lambda f, k: M._json_file(f).get(k)

    def _net(up):
        """up : sources qui répondent (ScreenScraper et IGDB en panne dans tous les cas)."""
        def http(url, key=None, limit=0, timeout=20):
            if "wikipedia" in url and "wiki" in up:
                ok = "titles=" in url and url.startswith("https://fr.")
                page = {"title": "Crazy Taxi (jeu vidéo)", "extract": "Crazy Taxi est un jeu vidéo développé par Hitmaker."}
                return _json.dumps({"query": {"pages": {"1": page} if ok else {}, "search": []}}).encode(), ""
            raise OSError("hors ligne")
        return http

    def _igdb_dead(*a):
        raise OSError("hors ligne")

    M._igdb_search = _igdb_dead
    M._http, M._ss_down[0] = _net(()), 0.0
    r = about()
    assert r.get("error") == "net" and not seen("about.json", "sc:5:fr|en"), r
    M._http = _net(("wiki",))
    r = about()
    assert r["src"] == "wiki" and r["retry"] == "net", r  # ScreenScraper muet : Wikipédia prend le relais
    assert M._keep_for(r, True, 99999999) == 3600 and M._keep_for({"src": "ss"}, True, 5) == 5 and M._keep_for({}, "", 5) == 86400
    # Bonne description trop ancienne, puis panne : elle reste, sans être remplacée.
    M._json_store("about.json", "sc:5:fr|en", {"src": "ss", "text": "Prends le volant.", "v": 12, "at": 1}, 10)
    for up in ((), ("wiki",)):
        M._http = _net(up)
        assert about()["src"] == "ss" and seen("about.json", "sc:5:fr|en")["at"] == 1
    M._json_store("rating.json", "5", {"name": "Crazy Taxi", "ss": 16, "igdb": 81, "votes": 40, "at": 1}, 10)
    rate = lambda a: asyncio.run(plug.rating_get(a, "Crazy Taxi", _console, "Crazy Taxi.zip"))
    r = rate(5)
    assert (r["ss"], r["igdb"], r["votes"], r["retry"]) == (16, 81, 40, "net"), r
    assert rate(6)["ss"] == 0 and not seen("rating.json", "6")

    # 15. Ménage d'un cache : les choix faits à la main restent, même les plus anciens.
    M._json_store("x.json", "main", {"at": 1, "manual": True}, 3)
    for i in range(6):
        M._json_store("x.json", str(i), {"at": 10 + i}, 3)
    assert set(M._json_file("x.json")) == {"main", "4", "5"}

    # 16. shortcuts.vdf lu pendant que Steam l'écrit : la dernière liste complète est gardée.
    def _vdf(*names):
        body = b"".join(b"\x00%d\x00\x02appid\x00%s\x01Exe\x00%s\x00\x08" % (i, (7 + i).to_bytes(4, "little"), n) for i, n in enumerate(names))
        return b"\x00shortcuts\x00" + body + b"\x08\x08"

    vp = os.path.join(d, "shortcuts.vdf")
    M._shortcuts_file = lambda account="": vp if os.path.exists(vp) else None
    put = lambda raw: open(vp, "wb").write(raw)
    src_of = lambda: asyncio.run(plug.shortcut_sources("1"))
    two = {"7": ["un", ""], "8": ["deux", ""]}
    put(_vdf(b"un", b"deux"))
    assert src_of() == two
    put(b"")
    assert src_of() == two
    os.remove(vp)
    assert src_of() == two
    put(_vdf(b"un"))
    assert src_of() == {"7": ["un", ""]}
    put(_vdf())
    assert src_of() == {}  # vraiment vidé par l'utilisateur

    # 17. yt-dlp : mis à jour (empreinte vérifiée) après un échec, puis une seconde chance ; jamais pendant qu'il sert.
    import hashlib
    decky.DECKY_PLUGIN_RUNTIME_DIR = d
    own = os.path.join(M._yt_dir(), "yt-dlp")
    open(own, "wb").write(b"ancien")
    M._python = lambda: "/usr/bin/python3"
    good = [hashlib.sha256(b"nouveau").hexdigest()]
    M._http = lambda url, key=None, limit=0, timeout=20: ((good[0] + "  yt-dlp\nabc  yt-dlp_linux\n").encode() if url == M.YTDLP_SUMS else b"nouveau", "")
    runs = []

    async def _fake_run(cmd, env, timeout):
        v = open(own, "rb").read()
        runs.append(v)
        return (0, "ok", "") if v == b"nouveau" else (1, "", "trop vieux")

    M._run = _fake_run
    M._yt_state.update(tried=0.0, busy=0, lock=None)
    assert asyncio.run(M._yt_run(["x"], 5))[1] == "ok" and runs == [b"ancien", b"nouveau"]
    open(own, "wb").write(b"ancien")
    good[0] = "0" * 64  # fichier différent de l'empreinte publiée : refusé, la version en place reste
    M._yt_state.update(tried=0.0, busy=0, lock=None)
    assert asyncio.run(M._yt_run(["x"], 5))[0] == 1 and open(own, "rb").read() == b"ancien"
    M._yt_state.update(tried=0.0, busy=1, lock=None)
    assert asyncio.run(M._yt_fresh(failed=True)) is False

    # Seulement la copie d'un autre plugin : rien tant qu'elle marche, celle de Kumo est installée au premier échec.
    os.remove(own)
    good[0] = hashlib.sha256(b"nouveau").hexdigest()
    _tool, runs2 = M._yt_tool, []
    M._yt_tool = lambda: (["kumo" if os.path.isfile(own) else "themedeck"], {}, "")

    async def _run2(cmd, env, timeout):
        runs2.append(cmd[0])
        return (0, "ok", "") if cmd[0] == "kumo" or len(runs2) == 1 else (1, "", "trop vieux")

    M._run = _run2
    M._yt_state.update(tried=0.0, busy=0, lock=None)
    assert asyncio.run(M._yt_run(["x"], 5))[1] == "ok" and not os.path.exists(own)
    assert asyncio.run(M._yt_run(["x"], 5))[1] == "ok" and runs2 == ["themedeck", "themedeck", "kumo"], runs2
    M._yt_tool = _tool

    # Adresse bridée par YouTube (403 au-delà du premier Mo) : l'écoute joue le début, le téléchargement redemande (cinq fois au plus).
    def _box(kind, n):
        return (n + 8).to_bytes(4, "big") + kind + b"x" * n
    head = _box(b"ftyp", 4) + _box(b"moov", 9) + _box(b"moof", 5) + _box(b"mdat", 30)
    assert M._yt_trim(head + _box(b"moof", 5) + _box(b"mdat", 30)[:20]) == head and M._yt_trim(head) == head
    _run_yt, _get, asked, spans = M._yt_run, M._yt_get, [], []

    async def _urls(args, timeout):
        return 0, "https://x/1\n", ""

    def _half(url, span, limit):
        spans.append(span)
        if span == "0-":
            raise M.urllib.error.HTTPError(url, 403, "Forbidden", {}, None)
        return head

    async def _deny(args, timeout):
        asked.append(args)
        return 1, "", "ERROR: unable to download video data: HTTP Error 403: Forbidden"

    async def _gone(args, timeout):
        asked.append(args)
        return 1, "", "ERROR: Video unavailable"

    M._yt_run, M._yt_get = _urls, lambda *a: b"x"
    assert asyncio.run(M.Plugin().yt_stream("abc")) == {"url": "https://x/1"}
    M._yt_get = _half
    r = asyncio.run(M.Plugin().yt_stream("abc"))
    assert M.base64.b64decode(r["data"]) == head and spans == ["0-", "0-999999"]
    for fn, n in ((_deny, M.YT_TRIES), (_gone, 2)):
        asked.clear()
        M._yt_run = fn
        assert asyncio.run(M.Plugin().yt_download(1, "abc")) == {"error": "net"} and len(asked) == n
        assert asked[0][:2] == M.YT_FAST and "--extractor-args" not in asked[1]

    def _none(url, span, limit):
        raise M.urllib.error.HTTPError(url, 403, "Forbidden", {}, None)

    async def _third(args, timeout):  # la 3e adresse est la bonne
        asked.append(args)
        M._yt_get = (lambda *a: b"x") if len(asked) == 3 else _none
        return 0, f"https://x/{len(asked)}\n", ""

    asked.clear()
    M._yt_run = _third
    assert asyncio.run(M.Plugin().yt_stream("abc")) == {"url": "https://x/3"}
    M._yt_run, M._yt_get = _run_yt, _get

    # Jukebox : un disque réseau endormi ne cache plus les musiques rangées par Kumo.
    _ml, _fb, _md = M._music_library, M._fbg, M._music_dir

    async def _asleep(timeout, fn, *a):
        raise asyncio.TimeoutError()

    M._music_library, M._fbg, M._music_dir = (lambda m: sorted(m)), _asleep, (lambda: d + "/m")
    M._load = lambda: {"music": {"1": {"path": d + "/m/1/a.mp3"}, "2": {"path": "/nas/b.mp3"}}}
    assert asyncio.run(M.Plugin().music_library()) == ["1"]
    M._music_library, M._fbg, M._music_dir = _ml, _fb, _md

    # 18. Disque endormi : la réponse est abandonnée, le reste de Kumo continue.
    async def _sleepy():
        ev = M.threading.Event()
        try:
            await M._fbg(0.05, ev.wait, 5)
        except asyncio.TimeoutError:
            return True
        finally:
            ev.set()

    assert asyncio.run(_sleepy())

# 19. Nouvelle icône : si l'écriture échoue, l'ancienne reste ; sinon elle est remplacée sans reste.
with _tmp.TemporaryDirectory() as _d:
    _grid = os.path.join(_d, "grid")
    os.makedirs(_grid)
    _old = os.path.join(_grid, "42_icon.jpg")
    open(_old, "wb").write(b"ancienne")
    _keep = {k: getattr(M, k) for k in ("_shortcuts_file", "_load", "_save", "_shortcut_icon")}
    M._shortcuts_file = lambda account="": os.path.join(_d, "shortcuts.vdf")
    M._load = lambda: {"icons_orig": {"42": ""}}
    M._save = lambda st: None

    class _Icon(M.Plugin):
        async def image_b64(self, src=""):
            return {"data": "bm91dmVsbGU=", "ext": "png"}

    def _full(a, b):
        raise OSError("disque plein")

    _replace = os.replace
    os.replace = _full
    try:
        assert asyncio.run(_Icon().icon_save(42, "x")) == {"error": "write"}
    finally:
        os.replace = _replace
    assert os.listdir(_grid) == ["42_icon.jpg"] and open(_old, "rb").read() == b"ancienne"
    assert asyncio.run(_Icon().icon_save(42, "x"))["path"].endswith("42_icon.png")
    assert os.listdir(_grid) == ["42_icon.png"] and open(os.path.join(_grid, "42_icon.png"), "rb").read() == b"nouvelle"
    for k, v in _keep.items():
        setattr(M, k, v)
for k, v in _real.items():
    setattr(M, k, v)

# 20. Raccourci renommé, images ScreenScraper limitées, mise à jour sans empreinte.
with _tmp.TemporaryDirectory() as _d20:
    _olds = {k: getattr(M, k) for k in ("_game_about", "_store_steam_id", "_ss_media_dir", "SS_MEDIA_MAX", "_http", "_load", "_update", "_plugin_version", "_igdb_dev", "_life_find")}
    decky.DECKY_PLUGIN_SETTINGS_DIR = _d20
    M._json_mem.clear()
    p20, asked = M.Plugin(), []
    M._store_steam_id = lambda appid: 0

    def _ga(name, *a):
        asked.append(name)
        return {"src": "wiki", "text": f"Texte de {name}"}

    M._game_about = _ga
    ab = lambda name: asyncio.run(p20.game_about(9, name, "fr"))
    assert ab("Celeste")["text"] == ab("Celeste")["text"] == "Texte de Celeste" and asked == ["Celeste"]
    assert ab("Hades")["text"] == "Texte de Hades", "raccourci renommé : le texte de l'ancien jeu reste"

    def _ga_down(*a):
        raise OSError("hors ligne")

    M._game_about = _ga_down
    assert ab("Tunic") == {"error": "net"}, "renommé pendant une panne : pas le texte d'un autre jeu"
    assert ab("Hades")["text"] == "Texte de Hades"
    asyncio.run(p20.about_pick(9, "fr", {"src": "wiki", "text": "Choisi", "title": "X"}))
    assert ab("Encore un nom")["text"] == "Choisi", "un choix fait à la main survit au changement de nom"

    M._igdb_dev, M._life_find = (lambda: True), (lambda i, name, console, year=None: [{"id": len(name), "name": name, "year": None, "main": 5, "plus": 0, "full": 0}])
    lf = lambda name: asyncio.run(p20.life_get(9, name))["items"][0]["name"]
    assert (lf("Celeste"), lf("Hades")) == ("Celeste", "Hades"), "durée de vie de l'ancien nom"

    _img = os.path.join(_d20, "img")
    os.makedirs(_img)
    M._ss_media_dir, M.SS_MEDIA_MAX = (lambda: _img), 1000
    now20 = M.time.time()

    def _put(n, size, age):
        q = os.path.join(_img, n)
        open(q, "wb").write(b"x" * size)
        os.utime(q, (now20 - age, now20 - age))
        return q

    for i in range(10):
        _put(f"a{i}", 100, 1000 - i)
    M._ss_media_prune()
    assert len(os.listdir(_img)) == 10, "sous la limite : rien n'est effacé"
    _put("perime", 1, M.SS_MEDIA_TTL + 10)
    _put("b", 150, 500)
    _put("neuf", 900, 0)
    M._ss_media_prune(_put("garde", 10, 2000))
    left = set(os.listdir(_img))
    assert {"garde", "neuf", "b", "a9"} <= left and not {"perime", "a0", "a1"} & left, left
    assert sum(os.path.getsize(os.path.join(_img, f)) for f in left - {"garde", "neuf"}) <= 800

    _st, _hits = {}, []
    _rel = {"tag_name": "v9.9.9", "assets": [{"name": "Kumo.zip", "browser_download_url": "https://x/Kumo.zip"}]}

    def _gh(url, *a):
        _hits.append(url)
        return _json.dumps(_rel).encode(), ""

    M._http, M._load, M._update, M._plugin_version = _gh, (lambda: dict(_st)), (lambda f: f(_st)), (lambda: "0.4.60")
    up = lambda **k: asyncio.run(p20.update_check(**k))
    r20 = up()
    assert r20["latest"] == "9.9.9" and r20["newer"] and not r20["sha256"]
    _rel["assets"][0]["digest"] = "sha256:" + "ab" * 32
    assert up()["sha256"] == "ab" * 32 and len(_hits) == 2, "empreinte absente : redemandée"
    assert up()["sha256"] and len(_hits) == 2, "empreinte connue : GitHub n'est pas redemandé avant 6 h"
    _rel["tag_name"] = "v0.4.59"
    assert not up(force=True)["newer"], "version plus ancienne : pas proposée"

    def _gh_down(*a):
        raise OSError("hors ligne")

    M._http = _gh_down
    assert up(force=True)["error"] == "net" and _st["update"]["latest"] == "0.4.59"
    for k, v in _olds.items():
        setattr(M, k, v)

assert M._match_rank("FINAL FANTASY VII REMAKE INTERGRADE", "Final Fantasy VII Remake") == 2 and not M._match_rank("FINAL FANTASY VII", "Final Fantasy VII Remake")
# 20 bis. Vidéos de la borne : sources, choix de la version SD, liens vers ES-DE, réponse gardée, identifiants jamais notés.
def _videos_test():
    import asyncio
    import io
    import json
    import tempfile
    _names = ("_shortcuts_file", "_ufd_cached", "_http", "_ss_call", "_ss_dev", "_load", "_ss_fetch", "_ss_game", "_in_home")
    olds = {k: getattr(M, k) for k in _names}
    with tempfile.TemporaryDirectory() as tmp:
        decky.DECKY_PLUGIN_RUNTIME_DIR, decky.DECKY_USER_HOME = os.path.join(tmp, "data"), tmp
        old_set, decky.DECKY_PLUGIN_SETTINGS_DIR = decky.DECKY_PLUGIN_SETTINGS_DIR, os.path.join(tmp, "set")
        os.makedirs(decky.DECKY_PLUGIN_SETTINGS_DIR)
        try:
            media = os.path.join(tmp, "Emulation", "tools", "downloaded_media", "gc", "videos")
            os.makedirs(media)
            open(os.path.join(media, "SSX 3 (Europe).mp4"), "wb").write(b"0000ftypmp42")
            rom = os.path.join(tmp, "Emulation", "roms", "gc", "OK", "SSX 3 (Europe).rvz")
            M._shortcuts_file, M._ufd_cached = (lambda a: "x"), (lambda *a: {"3000000001": rom})
            M._load, M._ss_dev = (lambda: {"ss_user": "u"}), (lambda: {"devid": "D", "devpassword": "P"})
            pl = M.Plugin()
            run = lambda f, *a: asyncio.run(f(*a))
            g1 = {"appid": 3000000001, "name": "SSX 3", "console": "gc", "rom": "SSX 3 (Europe).rvz"}
            g2 = {"appid": 3000000002, "name": "Autre", "console": "gc", "rom": "Autre.rvz"}
            g3 = {"appid": 3000000003, "name": "Jeu X", "console": "consoleinconnue", "rom": ""}
            r = run(pl.video_library, [g1, g2, g3, {"appid": 620, "name": "Portal 2"}])["items"]
            assert (r["3000000001"]["state"], r["3000000001"]["src"]) == ("ready", "es"), "vidéo d'ES-DE retrouvée même si le jeu a changé de dossier"
            assert os.path.islink(os.path.join(tmp, "data", "videos", r["3000000001"]["file"]))
            assert r["3000000002"]["state"] == "new" and r["3000000003"]["state"] == "none" and r["620"]["src"] == "steam"
            url = "https://x/mediaVideoJeu.php?devid=D&devpassword=P&ssid=u&sspassword=S&systemeid=13&jeuid=7&media="
            jeu = {"id": "7", "medias": [{"type": "video", "url": url + "video", "size": "13300000", "parent": "jeu"},
                                          {"type": "video-normalized", "url": url + "video-normalized", "size": "3400000", "parent": "jeu"}]}
            v = M._ss_video(jeu)
            assert v["size"] == 3400000 and ["media", "video-normalized"] in [list(x) for x in v["q"]], "version SD d'abord"
            assert not M._ss_video({"medias": [{"type": "video", "url": url, "size": str(M.VIDEO_MAX + 1)}]}), "vidéo trop lourde refusée"
            # Fiche gardée d'avant les vidéos : relue par son numéro, une seule fois.
            asks = []
            M._ss_game = lambda *a: {"id": "7", "sys": 13, "name": "Autre"}
            M._ss_call = lambda ep, q, **k: (asks.append(q), {"jeu": jeu})[1]
            assert run(pl.video_find, g2) == {"state": "found", "src": "ss", "size": 3400000}
            run(pl.video_find, g2)
            assert len(asks) == 1 and asks[0]["gameid"] == "7", "réponse gardée"
            note = open(os.path.join(tmp, "set", "videos.json"), encoding="utf-8").read()
            assert not any(k in note for k in ("devid", "devpassword", "ssid", "sspassword")), "identifiants notés avec la vidéo"
            assert not any("sspassword" in x or "devid" in x for x in json.dumps(run(pl.video_library, [g2])).split('"'))

            def _gone(*a, **k):
                raise M.SSError("notfound")
            M._ss_fetch = _gone
            assert run(pl.video_get, g2)["state"] == "none" and not M._vid["appid"], "vidéo retirée : notée comme absente"
            # Bande-annonce récente, sans court extrait : on prend ses 12 premières secondes, en petite taille.
            _old = M._http, M._head_size, M.urllib.request.urlopen
            base = "https://video.akamai.steamstatic.com/t/"
            pages = {base + "m.m3u8?t=1": "#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=5800000,RESOLUTION=1920x1080\nbig.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=1000000,RESOLUTION=640x360\nsmall.m3u8\n",
                     base + "small.m3u8": '#EXTM3U\n#EXT-X-MAP:URI="d/init.m4s"\n' + "".join(f"#EXTINF:3\nd/{i}.m4s\n" for i in range(1, 9))}
            def _page(url, *a):
                if "appdetails" in url:
                    return json.dumps({"3000": {"data": {"movies": [{"id": 5, "hls_h264": base + "m.m3u8?t=1"}]}}}).encode(), ""
                return pages[url].encode(), ""
            def _size(url):
                if "microtrailer" in url:
                    raise M.urllib.error.HTTPError(url, 404, "", {}, None)
                return 10
            bouts = []
            def _open(req, **k):
                bouts.append(req.full_url)
                r = io.BytesIO(b"\0\0\0\x20ftypisom"[:10] if "init" in req.full_url else b"y" * 10)
                r.headers = {"Content-Length": "10"}
                return r
            try:
                M._http, M._head_size, M.urllib.request.urlopen = _page, _size, _open
                g3k = {"appid": 3000, "name": "Récent"}
                assert run(pl.video_find, g3k) == {"state": "found", "src": "steam", "size": 50}
                assert run(pl.video_get, g3k)["file"] == "3000.mp4" and bouts == [base + "d/init.m4s"] + [f"{base}d/{i}.m4s" for i in range(1, 5)]
                assert os.path.getsize(os.path.join(tmp, "data", "videos", "3000.mp4")) == 50
                assert M._steam_start("https://ailleurs.example/m.m3u8") == [], "adresse hors de Steam refusée"
            finally:
                M._http, M._head_size, M.urllib.request.urlopen = _old
            os.remove(os.path.join(tmp, "data", "videos", "3000.mp4"))
            # Sans NAS : EmuDeck en mémoire interne ou sur la carte SD, et dossier choisi dans ES-DE.
            sd = "/run/media/mmcblk0p1/Emulation"
            assert sd + "/tools/downloaded_media" in M._es_media_roots(sd) and M._in_home(sd + "/tools/downloaded_media/gc/videos/a.mp4")
            os.makedirs(os.path.join(tmp, "ES-DE", "settings"))
            open(os.path.join(tmp, "ES-DE", "settings", "es_settings.xml"), "w").write('<string name="MediaDirectory" value="~/Médias" />')
            assert M._es_media_roots(sd)[0] == os.path.join(tmp, "Médias")
            # Effacer ne touche ni aux vidéos d'ES-DE, ni à leurs liens.
            open(os.path.join(tmp, "data", "videos", "620.webm"), "wb").write(b"x" * 10)
            assert run(pl.video_library, [])["used"] == 10 and run(pl.video_clear)
            assert sorted(os.listdir(os.path.join(tmp, "data", "videos"))) == ["es-3000000001.mp4"] and os.listdir(media) == ["SSX 3 (Europe).mp4"]
        finally:
            for k, v in olds.items():
                setattr(M, k, v)
            decky.DECKY_PLUGIN_SETTINGS_DIR = old_set
            del decky.DECKY_PLUGIN_RUNTIME_DIR, decky.DECKY_USER_HOME


_videos_test()


# 20 ter. Notices : versions gardées sans identifiants, meilleure langue, suppression respectée, PDF à la main, pages.
def _manuals_test():
    import asyncio
    import io
    import json
    import tempfile
    _names = ("_ss_call", "_ss_dev", "_load", "_ss_fetch", "_ss_game", "_man_pages")
    olds = {k: getattr(M, k) for k in _names}
    with tempfile.TemporaryDirectory() as tmp:
        decky.DECKY_PLUGIN_RUNTIME_DIR, decky.DECKY_USER_HOME = os.path.join(tmp, "data"), tmp
        old_set, decky.DECKY_PLUGIN_SETTINGS_DIR = decky.DECKY_PLUGIN_SETTINGS_DIR, os.path.join(tmp, "set")
        os.makedirs(decky.DECKY_PLUGIN_SETTINGS_DIR)
        try:
            url = "https://x/mediaJeu.php?devid=D&devpassword=P&ssid=u&sspassword=S&systemeid=13&jeuid=7&media=manuel"
            med = lambda r, s, **k: {"type": "manuel", "format": "pdf", "region": r, "url": f"{url}({r})", "size": str(s), "parent": "jeu", **k}
            jeu = {"id": "7", "medias": [med("us", 8300000), med("de", 5000000), med("fr", 900), med("eu", 6000000), med("jp", 4000000), med("kr", M.MANUAL_MAX + 1)]}
            lst = M._ss_manuals(jeu)
            assert [m["region"] for m in lst] == ["us", "de", "eu", "jp"], "notice vide ou énorme écartée"
            assert not any(k in json.dumps(lst) for k in ("devid", "devpassword", "ssid", "sspassword")), "identifiants gardés avec la notice"
            assert (M._man_pick(lst, "fr")["region"], M._man_pick(lst, "en")["region"]) == ("eu", "us")
            assert M._man_pick([m for m in lst if m["region"] in ("de", "jp")], "fr")["region"] == "de", "japonais en dernier"
            M._load, M._ss_dev = (lambda: {"ss_user": "u"}), (lambda: {"devid": "D", "devpassword": "P"})
            pl = M.Plugin()
            run = lambda f, *a: asyncio.run(f(*a))
            g, pc = {"appid": 3000000001, "name": "Jeu", "console": "gc", "rom": "Jeu.rvz"}, {"appid": 620, "name": "Portal 2"}
            old = {"id": "7", "sys": 13, "name": "Jeu"}  # fiche d'avant les notices
            key = f"v8|{M.SS_SYSTEMS['gc']}|Jeu.rvz|Jeu"
            M._json_store("screenscraper.json", key, {"at": M.time.time(), "game": old}, 3000)
            M._ss_game = lambda *a: M._json_file("screenscraper.json")[key]["game"]
            asks = []
            M._ss_call = lambda ep, q, **k: (asks.append(q), {"jeu": jeu})[1]
            assert run(pl.manual_info, g, "fr", False)["state"] == "new" and not asks, "rien n'est demandé sans accord"
            r = run(pl.manual_info, g, "fr", True)
            assert (r["state"], r["size"], [x["region"] for x in r["list"]][0], r["error"]) == ("found", 6000000, "eu", "")
            run(pl.manual_info, g, "fr", True)
            assert len(asks) == 1 and run(pl.manual_info, pc, "fr", True)["state"] == "none", "une seule demande par jeu"
            body = [b"%PDF-1.4 notice"]
            def fetch(u, get=None):
                class R(io.BytesIO):
                    headers = {"Content-Length": str(len(body[0]))}
                old_open, M.urllib.request.urlopen = M.urllib.request.urlopen, lambda *a, **k: R(body[0])
                try:
                    return get(u)
                finally:
                    M.urllib.request.urlopen = old_open
            M._ss_fetch, M._man_pages = fetch, lambda p: [0.7, 0.7, 1.4]
            r = run(pl.manual_get, g, "fr", "")
            assert (r["state"], r["region"], r["pages"], r["src"]) == ("ready", "eu", 3, "ss") and not M._man["appid"]
            assert run(pl.manual_get, g, "fr", "us")["region"] == "us", "autre langue choisie"
            body[0] = b"<html>erreur</html>"
            r = run(pl.manual_get, g, "fr", "de")
            assert r["error"] and r["region"] == "us" and os.listdir(os.path.join(tmp, "data", "manuals")) == ["3000000001.pdf"], "fichier qui n'est pas un PDF : l'ancienne notice reste"
            run(pl.manual_close, 3000000001, 2)
            assert run(pl.manual_open, 3000000001) == {"pages": [0.7, 0.7, 1.4], "page": 2}
            r = run(pl.manual_remove, g, "fr")
            assert (r["state"], r["skip"]) == ("found", True) and run(pl.manual_library, [g], "fr")["items"]["3000000001"]["skip"], "supprimée : laissée de côté"
            # PDF à la main : copié, l'original reste ; « Tout supprimer » n'y touche pas.
            mine = os.path.join(tmp, "Ma notice.PDF")
            open(mine, "wb").write(b"%PDF-1.7 abc")
            r = run(pl.manual_set_file, pc, "fr", mine)
            assert (r["state"], r["src"], r["title"], r["skip"]) == ("ready", "file", "Ma notice", False) and os.path.exists(mine)
            bad = os.path.join(tmp, "faux.pdf")
            open(bad, "wb").write(b"pas un pdf")
            assert run(pl.manual_set_file, pc, "fr", bad)["error"] == "format" and run(pl.manual_set_file, pc, "fr", "/etc/passwd")["error"] == "format"
            body[0] = b"%PDF-1.4 notice"
            run(pl.manual_get, g, "fr", "")
            assert run(pl.manual_clear) and run(pl.manual_library, [g, pc], "fr")["items"]["620"]["state"] == "ready" and not os.path.exists(os.path.join(tmp, "data", "manuals", "3000000001.pdf"))
            assert run(pl.manual_library, [g, pc], "fr")["hand"] > 0
            # Notice illisible : on passe à une autre langue la fois d'après, puis elle est laissée de côté.
            st = M._json_file("manuals.json").get("3000000001") or {}
            M._json_store("manuals.json", "3000000001", {**st, "bad": {}}, 5000)
            body[0] = b"<html>erreur</html>"
            tried = []
            while run(pl.manual_info, g, "fr", False)["state"] == "found":
                tried.append(run(pl.manual_info, g, "fr", False)["list"][0]["region"])
                assert run(pl.manual_get, g, "fr", "")["error"] == "notfound" and len(tried) < 9
            assert tried == ["eu", "us", "de", "jp"], tried
            M._json_store("manuals.json", "3000000001", {"bad": {r: M.time.time() - 8 * 86400 for r in tried}}, 5000)
            assert run(pl.manual_info, g, "fr", False)["state"] == "found", "une semaine plus tard : proposée à nouveau"
            # Une notice reçue n'efface pas les pages d'un autre jeu en cours de lecture.
            body[0] = b"%PDF-1.4 notice"
            pages = M._man_dir(True)
            for f in ("620-1-1-700.jpg", "3000000001-1-1-700.jpg"):
                open(os.path.join(pages, f), "wb").close()
            run(pl.manual_get, g, "fr", "")
            assert os.listdir(pages) == ["620-1-1-700.jpg"]
            # Arrêtée pendant la lecture du PDF : rien n'est remplacé.
            os.remove(M._man_path(3000000001))
            M._man_pages = lambda p: (M._man.update(stop=True), [0.7])[1]
            assert run(pl.manual_get, g, "fr", "")["error"] == "stop" and not os.path.exists(M._man_path(3000000001))
            M._man_pages = lambda p: [0.7]
            # Recherche trop longue : « late », pour passer au jeu suivant ; fichier choisi trop lent : pas la faute de ScreenScraper.
            keep = M._man_find
            def slow(_g):
                err = M.SSError("net")
                err.late = True
                raise err
            M._man_find = slow
            assert run(pl.manual_get, g, "fr", "")["error"] == "late"
            M._man_find = keep
            M.MANUAL_COPY = -1
            assert run(pl.manual_set_file, pc, "fr", mine)["error"] == "lent" and not [f for f in os.listdir(M._man_dir()) if f.endswith(".new")]
            M.MANUAL_COPY = 110
            # Notes perdues : une notice sans origine connue n'est pas effacée par « Tout supprimer ».
            os.remove(os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "manuals.json"))
            M._json_mem.pop("manuals.json", None) if hasattr(M, "_json_mem") else None
            assert run(pl.manual_clear) and os.path.exists(M._man_path(620))
            # Forme des pages : largeur / hauteur, page tournée comprise.
            M._man_pages = olds["_man_pages"]
            import subprocess
            real, subprocess.run = subprocess.run, lambda *a, **k: types.SimpleNamespace(stdout=b"Pages: 2\nPage    1 size: 300 x 600 pts\nPage    1 rot:  0\nPage    2 size: 300 x 600 pts\nPage    2 rot:  90\n")
            try:
                assert M._man_pages("x") == [0.5, 2.0]
            finally:
                subprocess.run = real
        finally:
            for k, v in olds.items():
                setattr(M, k, v)
            decky.DECKY_PLUGIN_SETTINGS_DIR = old_set
            del decky.DECKY_PLUGIN_RUNTIME_DIR, decky.DECKY_USER_HOME


_manuals_test()


def _autre_jeu_test():
    """Fiche au bon nom à un sous-titre près : refusée si IGDB y voit un autre jeu, et sa vidéo avec ; secours par Steam."""
    import json, tempfile, time as _t
    noms = ("_ss_call", "_igdb_dev", "_igdb_search", "_igdb_steam", "_igdb_q", "_steam_id_by_name", "_video_find_steam", "_wiki_fetch_extracts", "_wiki_api")
    olds = {k: getattr(M, k) for k in noms}
    old_set = decky.DECKY_PLUGIN_SETTINGS_DIR
    fiche = lambda n: {"id": "9", "noms": [{"region": "wor", "text": n}], "medias": []}
    base = {"pvz": [{"id": 1, "name": "Plants vs. Zombies"}, {"id": 2, "name": "Plants vs. Zombies: Garden Warfare"}],
            "mm9": [{"id": 3, "name": "Mega Man 9"}, {"id": 4, "name": "Mega Man 9: Hero Mode"}],
            "tr": [{"id": 5, "name": "Tomb Raider"}]}
    with tempfile.TemporaryDirectory() as tmp:
        try:
            decky.DECKY_PLUGIN_SETTINGS_DIR = os.path.join(tmp, "set"); decky.DECKY_PLUGIN_RUNTIME_DIR = os.path.join(tmp, "data")
            os.makedirs(os.path.join(tmp, "set")); os.makedirs(os.path.join(tmp, "data", "videos"))
            M._json_mem.clear()
            asks = []
            M._ss_call = lambda ep, q, **k: (asks.append(q), {"jeux": [fiche("Plants vs Zombies : Garden Warfare" if "lants" in q["recherche"] else "Mega Man 9 : The Ambition's Revival")]})[1]
            M._igdb_dev = lambda: {"client_id": "x"}
            M._igdb_search = lambda n, c="", f="": [] if "Ambition" in n else base["pvz" if "lants" in n else "tr" if "Tomb" in n else "mm9"]
            # Fiche gardée d'avant la vérification : relue, refusée, et la vidéo de l'autre jeu effacée.
            key, ici = "v8|33||Plants Vs Zombies", lambda n: os.path.join(tmp, "set", n)
            json.dump({key: {"at": _t.time(), "game": {"id": "9", "name": "Plants vs Zombies : Garden Warfare", "sys": 33}}}, open(ici("screenscraper.json"), "w"))
            json.dump({"3000000009": {"at": _t.time(), "nm": "Plants Vs Zombies", "src": "ss", "ep": "e", "q": [], "size": 4},
                       "3000000010": {"at": _t.time(), "nm": "Autre", "src": "ss", "ep": "e", "q": [], "size": 4}}, open(ici("videos.json"), "w"))
            for a in ("3000000009", "3000000010"):
                open(os.path.join(tmp, "data", "videos", a + ".mp4"), "wb").write(b"abcd")
            assert M._ss_game("xbox360", "", "Plants Vs Zombies") is None, "Garden Warfare est un autre jeu"
            assert os.listdir(os.path.join(tmp, "data", "videos")) == ["3000000010.mp4"] and list(M._json_file("videos.json")) == ["3000000010"], "seule sa vidéo est effacée"
            n = len(asks)
            assert M._ss_game("xbox360", "", "Plants Vs Zombies") is None and len(asks) == n, "réponse gardée"
            assert M._ss_game("xbox360", "", "Mega Man 9")["id"] == "9", "un simple autre nom reste accepté"
            n = len(asks)
            assert M._ss_game("xbox360", "", "Mega Man 9") and len(asks) == n, "fiche vérifiée une seule fois"
            # IGDB muet : fiche gardée un jour seulement.
            def _muet(*a, **k):
                raise M.IGDBError("pause")
            bon, M._igdb_search = M._igdb_search, _muet
            assert M._ss_game("xbox360", "", "Mega Man  9")["id"] == "9"
            c = M._json_file("screenscraper.json")["v8|33||Mega Man  9"]
            assert "doubt" not in c["game"] and abs(c["at"] + M.SS_TTL - _t.time() - 86400) < 60
            # Wikipédia : même vérification, l'article de l'autre jeu est écarté.
            M._igdb_search, vus = bon, []
            M._wiki_fetch_extracts = lambda wl, t, target, max_rank=2: (vus.append(t), {"title": t[0]} if max_rank == 3 else None)[1]
            M._wiki_api = lambda wl, p: {"list": 1, "search": [{"title": "Plants vs. Zombies: Garden Warfare"}] if "lants" in p["srsearch"] else [{"title": "Mega Man 9: The Ambition's Revival"}]}
            assert M._wiki_about("Plants Vs Zombies", ["fr"], console="xbox360") is None, vus
            assert M._wiki_about("Mega Man 9", ["fr"], console="xbox360")["title"].startswith("Mega Man 9")
            # Vidéo de Steam en secours : même jeu (ou son édition), jamais un homonyme.
            M._igdb_search, M._steam_id_by_name = bon, lambda n, **k: {"P": "3590", "T": "203160"}[n[0]]
            M._igdb_steam = lambda sid: {3590: 7, 203160: 8}[sid]
            M._igdb_q = lambda ep, q: [{"id": 7, "version_parent": 1}] if "= 7" in q else [{"id": 8}]
            assert M._steam_same_game("Plants Vs Zombies", "xbox360") == 3590, "édition GOTY du même jeu"
            assert M._steam_same_game("Tomb Raider", "psx") == 0, "Tomb Raider de 2013 refusé pour la PlayStation"
            g = {"appid": 3000000009, "name": "Plants Vs Zombies", "console": "xbox360", "emu": True, "rom": ""}
            M._video_find_steam = lambda g: {"src": "steam", "url": "u", "size": 5}
            M._video_find(g)
            assert M._video_state(g, {}, {}) == {"state": "found", "src": "steam", "size": 5}
            M._json_delete("videos.json", "3000000009")
            M._video_find_steam = _muet
            c = M._video_find(g)
            assert not c["src"] and M._video_known({**g}) and _t.time() - c["at"] > M.VIDEO_NONE - 86400 - 60, "Steam muet : redemandée demain"
            assert M._match_rank("Plants vs. Zombies GOTY Edition", "Plants Vs Zombies") == 2
        finally:
            for k, v in olds.items():
                setattr(M, k, v)
            decky.DECKY_PLUGIN_SETTINGS_DIR = old_set
            del decky.DECKY_PLUGIN_RUNTIME_DIR
            M._json_mem.clear()


_autre_jeu_test()

# 20 bis. Tuile de l'accueil : jeux offerts par Epic (à 0 € et en cours seulement) et joueurs en ligne.
def _tuile_test():
    def el(title, pct, start, end, **k):
        return {"title": title, "promotions": {"promotionalOffers": [{"promotionalOffers": [{"startDate": start, "endDate": end, "discountSetting": {"discountPercentage": pct}}]}]}, **k}
    data = {"data": {"Catalog": {"searchStore": {"elements": [
        el("Offert", 0, "2020-01-01T16:00:00.000Z", "2099-01-01T16:00:00.000Z", productSlug="offert-1/home"),
        el("Fini", 0, "2020-01-01T16:00:00.000Z", "2020-01-08T16:00:00.000Z"),
        el("En promo", 50, "2020-01-01T16:00:00.000Z", "2099-01-01T16:00:00.000Z"),
        {"title": "Bientôt", "promotions": None}, {"title": "Sans page", "promotions": {"promotionalOffers": []}}]}}}}
    items = M._epic_parse(data, "fr")
    assert [i["title"] for i in items] == ["Offert", "Fini"], items
    assert items[0]["url"] == "https://store.epicgames.com/fr/p/offert-1" and items[1]["url"].endswith("/fr/free-games")
    assert M._iso_time("2026-12-31T16:00:00.000Z") == 1798732800 and M._iso_time("?") == 0
    assert M._epic_parse({}, "fr") == [] and M._epic_parse({"data": None}, "fr") == []
    old = M._epic_fetch, M._players_fetch
    calls = []
    try:
        plug = M.Plugin()
        def boom(*a):
            raise OSError("réseau")
        M._epic_fetch = boom
        assert asyncio.run(plug.epic_free(True)) is None  # panne : pas « aucun jeu »
        M._epic_fetch = lambda fr: calls.append(fr) or items
        assert [i["title"] for i in asyncio.run(plug.epic_free(True))] == ["Offert"]
        assert asyncio.run(plug.epic_free(True)) and len(calls) == 1  # gardé en mémoire
        M._players_fetch = lambda a: 7625
        assert asyncio.run(plug.players_now(1364780)) == 7625
        M._players_fetch = boom
        assert asyncio.run(plug.players_now(1364780)) == 7625 and asyncio.run(plug.players_now(5)) == 0
    finally:
        M._epic_fetch, M._players_fetch = old
        M._epic_free.clear()
        M._players.clear()


_tuile_test()

# 20 bis. Tuile Alimentation : santé, manettes dans l'ordre des places, réglages bornés, machine sans SteamOS Manager.
def _alim_test():
    import tempfile
    old = M.POWER_SUPPLY, M._run
    with tempfile.TemporaryDirectory() as d:
        def dev(name, **k):
            os.makedirs(os.path.join(d, name))
            for f, v in k.items():
                with open(os.path.join(d, name, f), "w", encoding="ascii") as h:
                    h.write(f"{v}\n")
        M.POWER_SUPPLY = d
        try:
            assert M._bat_read() is None and M._pad_batteries() == []
            def pad(name, n, ev, v, p, **k):
                dev(name, type="Battery", scope="Device", **k)
                os.makedirs(os.path.join(d, name, f"device/input/input{n}/id"))
                os.makedirs(os.path.join(d, name, f"device/input/input{n}/event{ev}"))
                for f, x in (("vendor", v), ("product", p)):
                    with open(os.path.join(d, name, f"device/input/input{n}/id", f), "w", encoding="ascii") as h:
                        h.write(f"{x}\n")
            dev("AAA0", type="Battery", scope="Device", capacity_level="Normal")  # sans identifiant : ignoré
            assert M._bat_read() is None and M._pad_batteries() == []
            dev("BAT1", type="Battery", status="Discharging", charge_full=5968000, charge_full_design=6490000, charge_now=3000000, voltage_now=8000000, current_now=1000000)
            b = M._bat_read()
            assert b["health"] == 92 and b["w"] == 8.0 and b["wh"] == 24.0 and b["discharging"], b
            pad("gip0.0", 269, 29, "045e", "02d1", capacity_level="High")
            pad("gip0.1", 400, 26, "045e", "02d1", capacity_level="Low")  # rallumée après l'autre : elle a repris sa place
            pad("ps-controller-battery-1", 300, 30, "054c", "0ce6", capacity=40)
            pads = [{"v": 0x45E, "p": 0x2D1, "lvl": 1}, {"v": 0x45E, "p": 0x2D1, "lvl": 3}, {"v": 0x54C, "p": 0xCE6, "pct": 40}]
            assert M._pad_batteries() == pads, M._pad_batteries()
            sent = []
            cur = {"MaxChargeLevel": 80, "TdpLimit": 15, "TdpLimitMin": 3, "TdpLimitMax": 15}
            async def run(cmd, env, timeout):
                assert env["DBUS_SESSION_BUS_ADDRESS"]
                i = cmd.index("set-property") if "set-property" in cmd else 0
                if i:
                    cur[cmd[-3]] = int(cmd[-1])
                    sent.append(cmd[-3:])
                    return 0, "", ""
                return 0, "".join(f"u {cur[p]}\n" for p in cmd if p in cur), ""
            M._run = run
            plug = M.Plugin()
            assert asyncio.run(plug.power_state()) == {"health": 92, "pads": pads, "limit": 80, "tdp": {"w": 15, "min": 3, "max": 15}}
            assert asyncio.run(plug.power_set("limit", 100))["limit"] == 100 and asyncio.run(plug.power_set("tdp", 8))["tdp"]["w"] == 8
            assert sent == [["MaxChargeLevel", "i", "100"], ["TdpLimit", "u", "8"]], sent
            for what, v in (("limit", 10), ("limit", 101), ("tdp", 2), ("tdp", 40), ("autre", 50)):
                asyncio.run(plug.power_set(what, v))
            assert len(sent) == 2, sent  # hors limites : rien n'est envoyé
            async def absent(cmd, env, timeout):
                raise FileNotFoundError("busctl")
            M._run = absent
            r = asyncio.run(plug.power_state())
            assert r["limit"] is None and r["tdp"] is None and r["health"] == 92
        finally:
            M.POWER_SUPPLY, M._run = old


_alim_test()

# 20 ter. « Lire les notes » : le lien de Steam, jamais une adresse construite avec le numéro de la liste d'actualités.
def _notes_test():
    import json
    import time
    ext = "https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1842212951307238"
    assert M._news_url(5, ext) == ext and M._news_url(5, ext.replace("https:", "http:")) == ext
    for bad in ("", None, "javascript:alert(1)", "https://exemple.com/x", "https://faux-steampowered.com/x"):
        assert M._news_url(5, bad) == "https://store.steampowered.com/news/app/5", bad
    old = M._http, M._json_file, M._json_store
    kept = {}
    try:
        news = {"appnews": {"newsitems": [{"gid": "18", "title": "1.2", "url": ext, "date": int(time.time()) - 60, "tags": ["patchnotes"], "contents": "Ok"}]}}
        calls = []
        M._http = lambda *a, **k: (calls.append(1) or json.dumps(news).encode(), "")
        M._json_file = lambda name: kept
        M._json_store = lambda name, key, value, cap: kept.__setitem__(key, value)
        kept["5"] = {"at": time.time(), "item": {"gid": "18", "url": "https://store.steampowered.com/news/app/5/view/18"}}
        plug = M.Plugin()
        assert asyncio.run(plug.patch_news(5))["url"] == ext  # ancienne adresse gardée : relue
        assert asyncio.run(plug.patch_news(5))["url"] == ext and len(calls) == 1
    finally:
        M._http, M._json_file, M._json_store = old


_notes_test()

# 21. Noms jamais définis dans main.py (faute de frappe, constante oubliée) : invisibles jusqu'à l'appel de la fonction.
import builtins  # noqa: E402
_known = set(dir(builtins)) | {"__file__"}
for n in ast.walk(tree):
    if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
        _known.add(n.name)
    elif isinstance(n, ast.arg):
        _known.add(n.arg)
    elif isinstance(n, ast.alias):
        _known.add((n.asname or n.name).split(".")[0])
    elif isinstance(n, ast.ExceptHandler) and n.name:
        _known.add(n.name)
    elif isinstance(n, ast.Name) and not isinstance(n.ctx, ast.Load):
        _known.add(n.id)
_unknown = sorted({n.id for n in ast.walk(tree) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load)} - _known)
assert not _unknown, f"Noms jamais définis dans main.py : {_unknown}"
_used = {n.id for n in ast.walk(tree) if isinstance(n, ast.Name)}
_imports = {(a.asname or a.name).split(".")[0] for n in tree.body if isinstance(n, (ast.Import, ast.ImportFrom)) for a in n.names}
assert not _imports - _used, f"Imports inutiles dans main.py : {_imports - _used}"

# Succès : la console vient du dossier, sinon de l'émulateur, jamais du titre ; la Wii n'est pas la GameCube.
for _l, _c in (('"/l/dolphin-emu.sh" -e "/e/roms/wii/Resident Evil 4.wbfs"', 19), ('"/l/dolphin-emu.sh" -e "/e/roms/gc/Resident Evil 4.rvz"', 16),
               ('"/l/retroarch.sh" "/e/roms/atarilynx/Klax.lnx"', 13), ('"/l/retroarch.sh" "/e/roms/inconnu/Ecco the Dolphin.md"', None),
               ('"/l/dolphin-emu.sh" -e "/jeux/Wii Sports.wbfs"', 19), ('"/l/pcsx2-qt.sh" "/jeux/SSX 3.iso"', 21)):
    assert (M._ra_console(_l)[0] or (None,))[0] == _c, _l
# Fichier du jeu : ni le cœur RetroArch, ni ses réglages.
assert M._rom_path('run org.libretro.RetroArch -L "/var/config/retroarch/cores/snes9x_libretro.so" --appendconfig "/x/a.cfg" "/e/roms/snes/Foo.zip"') == "/e/roms/snes/Foo.zip"
import tempfile, time  # noqa: E402,E401
# Vignettes RetroArch : la liste gardée 14 jours est relue si une image a été renommée sur le site, au plus une fois par heure.
with tempfile.TemporaryDirectory() as _d:
    _keep = (M._retro_dir, M._gh_json, dict(M._retro_mem))
    _calls, _long = [], False
    def _tree(url):
        _calls.append(url)
        if _long and url.endswith("?recursive=1"):
            return {"truncated": True, "tree": []}
        if _long:
            return {"tree": [{"type": "tree", "path": "Named_Boxarts", "url": "sub"}]} if url != "sub" else {"tree": [{"path": "Neuf.png", "sha": "1"}]}
        return {"tree": [{"type": "tree", "path": "Named_Boxarts", "url": "sub"}, {"type": "blob", "path": "Named_Boxarts/Neuf.png", "sha": "1"},
                         {"type": "blob", "path": "Named_Snaps/Lien.png", "sha": "2", "mode": "120000"}, {"type": "blob", "path": "README.md", "sha": "3"}]}
    M._retro_dir, M._gh_json = (lambda: _d), _tree
    _f = os.path.join(_d, "Essai.json")
    with open(_f, "w") as _h:
        _h.write('{"Named_Boxarts": [["Ancien", "0", 0]]}')
    os.utime(_f, (time.time() - 7200,) * 2)
    assert M._retro_index("Essai")["Named_Boxarts"][0][0] == "Ancien" and not _calls, "liste récente : gardée"
    assert M._retro_index("Essai", True)["Named_Boxarts"][0][0] == "Neuf" and len(_calls) == 1, "image disparue : liste relue, en une demande"
    assert M._retro_index("Essai")["Named_Snaps"] == [["Lien", "2", 1]], "dossiers et liens de la liste unique"
    M._retro_index("Essai", True)
    assert len(_calls) == 1, "relue il y a moins d'une heure : pas de nouvelle demande"
    _long = True; _calls.clear()
    assert M._retro_index("Long") == {"Named_Boxarts": [["Neuf", "1", 0]]} and len(_calls) == 3, "liste trop longue : un dossier à la fois"
    M._retro_dir, M._gh_json = _keep[:2]; M._retro_mem.clear(); M._retro_mem.update(_keep[2])

print("test_backend.py: ALL PASSED")
