import asyncio
import base64
import functools
import glob
import http.client
import json
import os
import re
import shutil
import ssl
import struct
import threading
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

import decky


def _read_vdf(data: bytes):
    """Lit un fichier VDF binaire de Steam (shortcuts.vdf) et renvoie un dictionnaire."""
    pos = 0

    def cstr():
        nonlocal pos
        end = data.index(b"\x00", pos)
        s = data[pos:end].decode("utf-8", "replace")
        pos = end + 1
        return s

    def obj():
        nonlocal pos
        out = {}
        while pos < len(data):
            t = data[pos]
            pos += 1
            if t == 0x08:  # fin d'objet
                return out
            key = cstr()
            if t == 0x00:
                out[key] = obj()
            elif t == 0x01:
                out[key] = cstr()
            elif t == 0x02:
                out[key] = struct.unpack_from("<i", data, pos)[0]
                pos += 4
            elif t == 0x07:
                out[key] = struct.unpack_from("<Q", data, pos)[0]
                pos += 8
            else:  # type inconnu : on s'arrête proprement
                return out
        return out

    return obj()


def _shortcut_list(raw):
    """{ appid: [exécutable, options de lancement] } des jeux hors Steam."""
    out = {}
    for sc in (_read_vdf(raw).get("shortcuts") or {}).values():
        if not isinstance(sc, dict):
            continue
        appid = sc.get("appid") or sc.get("AppID")
        if appid is None:
            continue
        out[str(appid & 0xFFFFFFFF)] = [sc.get("Exe") or sc.get("exe") or "", sc.get("LaunchOptions") or sc.get("launchoptions") or ""]
    return out


STEAM_ROOTS = [".local/share/Steam", ".steam/steam", ".var/app/com.valvesoftware.Steam/.local/share/Steam"]


def _shortcuts_file(account: str = ""):
    home = decky.DECKY_USER_HOME if hasattr(decky, "DECKY_USER_HOME") else os.path.expanduser("~")
    files = []
    for root in STEAM_ROOTS:
        files += glob.glob(os.path.join(home, root, "userdata", account or "*", "config", "shortcuts.vdf"))
    if not files and account:
        return _shortcuts_file("")
    files = list({os.path.realpath(f) for f in files})
    files = [f for f in files if "/userdata/0/" not in f] or files
    def mtime(f):
        try:
            return os.path.getmtime(f)
        except OSError:
            return 0
    return max(files, key=mtime) if files else None


# ---------- Illustrations : SteamGridDB (clé de l'utilisateur) et fichiers locaux ----------
SGDB = "https://www.steamgriddb.com/api/v2"
UA = "Kumo/0.1 (plugin Decky)"
MAX_IMAGE = 25 * 1024 * 1024
# Formats demandés à SteamGridDB pour chaque emplacement de Steam.
KINDS = {
    "capsule": ("grids", {"dimensions": "600x900,342x482,660x930"}),
    "header": ("grids", {"dimensions": "460x215,920x430"}),
    "hero": ("heroes", {}),
    "logo": ("logos", {}),
    "icon": ("icons", {}),
}


def _shortcut_icon(vdf, appid):
    """Icône actuelle d'un raccourci dans shortcuts.vdf ("" si aucune)."""
    try:
        with open(vdf, "rb") as f:
            root = _read_vdf(f.read())
        for sc in (root.get("shortcuts") or {}).values():
            if isinstance(sc, dict) and ((sc.get("appid") or sc.get("AppID") or 0) & 0xFFFFFFFF) == appid:
                return sc.get("icon") or sc.get("Icon") or ""
    except Exception:
        pass
    return ""


RELEASES_API = "https://api.github.com/repos/ludocky/kumo-decky/releases/latest"
RELEASES_LIST_API = "https://api.github.com/repos/ludocky/kumo-decky/releases?per_page=15"


def _plugin_version():
    v = getattr(decky, "DECKY_PLUGIN_VERSION", None)
    if v:
        return str(v)
    try:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "package.json")) as f:
            return str(json.load(f).get("version", "0"))
    except Exception:
        return "0"


def _is_prerelease(v):
    return "-" in str(v or "")


def _version_key(v):
    """Clé de comparaison SemVer gérant les pré-versions (0.4.0-beta.1 < 0.4.0-beta.2 < 0.4.0)."""
    import re
    s = str(v or "").strip().lstrip("vV")
    base, _, pre = s.partition("-")
    nums = []
    for part in base.split("."):
        try:
            nums.append(int(part))
        except ValueError:
            nums.append(0)
    while len(nums) < 3:
        nums.append(0)
    if not pre:
        return (tuple(nums), 1, ())
    tokens = []
    for tok in re.split(r"[.\-]", pre.lower()):
        if tok.isdigit():
            tokens.append((0, int(tok)))
        elif tok:
            tokens.append((1, tok))
    return (tuple(nums), 0, tuple(tokens))


def _extract_release(rel):
    if not isinstance(rel, dict) or rel.get("draft"):
        return None
    asset = next((a for a in rel.get("assets") or [] if str(a.get("name", "")).lower() == "kumo.zip"), None) or {}
    zip_url = asset.get("browser_download_url")
    # Empreinte publiée par GitHub (« sha256:… ») : Decky refuse un zip qui ne lui correspond pas.
    digest = str(asset.get("digest") or "")
    sha = digest[7:].lower() if digest.startswith("sha256:") and re.fullmatch(r"[0-9a-fA-F]{64}", digest[7:]) else ""
    ver = str(rel.get("tag_name", "")).lstrip("vV")
    if not ver:
        return None
    return {
        "latest": ver,
        "url": zip_url,
        "sha256": sha,
        "page": rel.get("html_url"),
        "notes": str(rel.get("body") or "")[:8000],
        "prerelease": bool(rel.get("prerelease")),
    }


# ---------- RetroAchievements (compte et clé Web API de l'utilisateur) ----------
RA_API = "https://retroachievements.org/API/"
RA_MEDIA = "https://media.retroachievements.org"
# Dossier de ROM (EmuDeck, RetroDECK, ES-DE…) → console RetroAchievements (numéro, nom).
RA_FOLDERS = {
    "megadrive": (1, "Mega Drive"), "genesis": (1, "Mega Drive"), "n64": (2, "Nintendo 64"), "snes": (3, "Super Nintendo"),
    "sfc": (3, "Super Nintendo"), "gb": (4, "Game Boy"), "gba": (5, "Game Boy Advance"), "gbc": (6, "Game Boy Color"),
    "nes": (7, "NES"), "famicom": (7, "NES"), "pcengine": (8, "PC Engine"), "tg16": (8, "PC Engine"), "segacd": (9, "Mega-CD"),
    "megacd": (9, "Mega-CD"), "sega32x": (10, "32X"), "mastersystem": (11, "Master System"), "psx": (12, "PlayStation"),
    "ps1": (12, "PlayStation"), "lynx": (13, "Atari Lynx"), "atarilynx": (13, "Atari Lynx"), "wii": (19, "Wii"), "ngp": (14, "Neo Geo Pocket"), "ngpc": (14, "Neo Geo Pocket"),
    "gamegear": (15, "Game Gear"), "gc": (16, "GameCube"), "gamecube": (16, "GameCube"), "atarijaguar": (17, "Jaguar"),
    "nds": (18, "Nintendo DS"), "ps2": (21, "PlayStation 2"), "atari2600": (25, "Atari 2600"), "arcade": (27, "Arcade"),
    "fbneo": (27, "Arcade"), "mame": (27, "Arcade"), "virtualboy": (28, "Virtual Boy"), "msx": (29, "MSX"), "sg-1000": (33, "SG-1000"),
    "saturn": (39, "Saturn"), "dreamcast": (40, "Dreamcast"), "psp": (41, "PSP"), "3do": (43, "3DO"), "colecovision": (44, "ColecoVision"),
    "atari7800": (51, "Atari 7800"), "wonderswan": (53, "WonderSwan"), "wonderswancolor": (53, "WonderSwan"), "pcenginecd": (76, "PC Engine CD"),
    "odyssey2": (23, "Odyssey²"), "videopac": (23, "Odyssey²"), "pc88": (47, "PC-88"), "pcfx": (49, "PC-FX"), "channelf": (57, "Channel F"),
    "supervision": (63, "Supervision"), "megaduck": (69, "Mega Duck"), "arduboy": (71, "Arduboy"), "wasm4": (72, "WASM-4"), "arcadia": (73, "Arcadia 2001"),
    "uzebox": (80, "Uzebox"),
}
# Sans dossier reconnaissable, l'émulateur suffit pour quelques consoles.
RA_EMULATORS = [("dolphin", (16, "GameCube")), ("pcsx2", (21, "PlayStation 2")), ("ppsspp", (41, "PSP")),
                ("duckstation", (12, "PlayStation")), ("swanstation", (12, "PlayStation")), ("melonds", (18, "Nintendo DS"))]


def _ra_norm(name):
    """Nom comparable : sans (Europe), [!], extension, ponctuation ni articles déplacés."""
    import re
    import unicodedata
    n = os.path.basename(str(name))
    n = re.sub(r"\.(zip|7z|rvz|iso|chd|cso|bin|cue|nds|gba|gbc|gb|sfc|smc|n64|z64|v64|nes|md|gen|sms|gg|pbp|m3u|rom|wbfs|gcz)$", "", n, flags=re.I)
    n = re.sub(r"\([^)]*\)|\[[^\]]*\]", " ", n)
    n = unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode().lower()
    n = re.sub(r",\s*the\b", "", n)
    n = re.sub(r"^the\s+", "", n)
    n = re.sub(r"[^a-z0-9]+", " ", n)
    return " ".join(n.split())


def _ra_call(endpoint, key, **params):
    params["y"] = key
    data, _ = _http(RA_API + endpoint + "?" + urllib.parse.urlencode(params), None, 8 * 1024 * 1024)
    return json.loads(data)


_launch_mem = {}  # fichier → (date et taille, {numéro du raccourci: ligne de lancement})


def _shortcut_launch(vdf, appid):
    """Exe et options de lancement d'un raccourci (pour trouver la console de la ROM). Le fichier n'est relu que s'il a
    changé ; surpris pendant que Steam l'écrit (coupé, vide), la dernière lecture complète sert encore."""
    old = _launch_mem.get(vdf)
    try:
        st = os.stat(vdf)
        sig = (st.st_mtime_ns, st.st_size)
        if not old or old[0] != sig:
            with open(vdf, "rb") as f:
                raw = f.read()
            if not old or raw.endswith(b"\x08\x08"):
                rows = {}
                for sc in (_read_vdf(raw).get("shortcuts") or {}).values():
                    if isinstance(sc, dict):
                        rows.setdefault((sc.get("appid") or sc.get("AppID") or 0) & 0xFFFFFFFF, (sc.get("Exe") or sc.get("exe") or "") + " " + (sc.get("LaunchOptions") or sc.get("launchoptions") or ""))
                old = (sig if raw.endswith(b"\x08\x08") else None, rows)
                _launch_mem[vdf] = old
    except Exception:
        pass
    return old[1].get(appid, "") if old else ""


# ---------- Jeux des boutiques PC ajoutés par Unifideck (Epic, GOG, Amazon, Ubisoft) ----------
# Unifideck lance ses raccourcis avec « epic:<id> », « gog:<id> »… et garde pour chacun, dans son cache, le numéro
# Steam du même jeu (trouvé par PCGamingWiki). Ce lien est plus sûr que la recherche par nom (« Bread and Fred »
# chez Epic, « Bread & Fred » chez Steam). Fichier d'un autre plugin, lu sans y toucher : s'il manque ou change de
# format, pas de lien, et Kumo garde la recherche par nom.
_UFD_STORES = ("epic", "gog", "amazon", "ubisoft")
_ufd_mem = {}


def _ufd_cached(tag, path, build):
    """Résultat de build(path), recalculé seulement si le fichier a changé."""
    try:
        st = os.stat(path)
    except OSError:
        return {}
    sig = (st.st_mtime_ns, st.st_size)
    hit = _ufd_mem.get(tag)
    if hit and hit[0] == (path, sig):
        return hit[1]
    try:
        val = build(path)
    except Exception as e:
        decky.logger.info(f"Unifideck ({tag}) illisible : {type(e).__name__}")
        val = {}
    _ufd_mem[tag] = ((path, sig), val)
    return val


def _ufd_steam_ids(path):
    with open(path, encoding="utf-8") as f:
        data = (json.load(f) or {}).get("data") or {}
    out = {}
    for k, v in data.items():
        sid = v.get("steam_appid") if isinstance(v, dict) else None
        if isinstance(sid, int) and 0 < sid < 0x80000000:
            out[str(k)] = sid
        elif isinstance(sid, str) and sid.isdigit() and 0 < int(sid) < 0x80000000:
            out[str(k)] = int(sid)
    return out


def _ufd_launch_keys(path):
    """Raccourci (numéro) → « boutique:identifiant » d'après ses options de lancement."""
    with open(path, "rb") as f:
        root = _read_vdf(f.read())
    out = {}
    for sc in (root.get("shortcuts") or {}).values():
        if not isinstance(sc, dict):
            continue
        appid = sc.get("appid") or sc.get("AppID")
        opts = str(sc.get("LaunchOptions") or sc.get("launchoptions") or "").strip()
        m = re.match(r"^(epic|gog|amazon|ubisoft):(\S+)", opts)
        if appid is not None and m:
            out[appid & 0xFFFFFFFF] = f"{m.group(1)}:{m.group(2)}"
    return out


def _store_steam_id(appid):
    """Numéro Steam d'un jeu Epic, GOG… ajouté par Unifideck, ou 0."""
    appid = int(appid or 0) & 0xFFFFFFFF
    if appid < 0x80000000:  # vrai jeu Steam : rien à chercher
        return 0
    home = getattr(decky, "DECKY_USER_HOME", None) or os.path.expanduser("~")
    vdf = _shortcuts_file("")
    if not vdf:
        return 0
    key = _ufd_cached("launch", vdf, _ufd_launch_keys).get(appid)
    if not key:
        return 0
    meta = os.path.join(home, "homebrew", "data", "Unifideck", "cache", "metadata_cache.json")
    return int(_ufd_cached("meta", meta, _ufd_steam_ids).get(key) or 0)


def _ufd_sizes(path):
    with open(path, encoding="utf-8") as f:
        sizes = (json.load(f) or {}).get("sizes") or {}
    return {str(k): v for k, v in sizes.items() if type(v) is int and v > 0}


def _store_size(appid):
    """[octets, téléchargement ?] d'un jeu ajouté par Unifideck ; [0, False] si inconnu. Il garde la place sur le
    disque pour GOG, mais le poids du téléchargement pour les autres boutiques."""
    appid = int(appid or 0) & 0xFFFFFFFF
    vdf = _shortcuts_file("") if appid >= 0x80000000 else ""
    key = _ufd_cached("launch", vdf, _ufd_launch_keys).get(appid) if vdf else None
    if not key:
        return [0, False]
    home = getattr(decky, "DECKY_USER_HOME", None) or os.path.expanduser("~")
    path = os.path.join(home, ".local", "share", "unifideck", "game_sizes.json")
    n = _ufd_cached("sizes", path, _ufd_sizes).get(key) or 0
    return [n, bool(n) and not key.startswith("gog:")]


def _ra_console(launch):
    import re
    low = launch.lower()
    for m in re.finditer(r"/roms/([^/\s\"']+)/", low):
        if m.group(1) in RA_FOLDERS:
            return RA_FOLDERS[m.group(1)], m
    # L'émulateur seulement : ni le dossier des jeux, ni leur titre (« Ecco the Dolphin »). Un jeu Wii a ses extensions.
    prog = re.sub(r"/roms/[^\"']*", "", low)
    for emu, cons in RA_EMULATORS:
        if emu in prog:
            return ((19, "Wii"), None) if emu == "dolphin" and re.search(r"\.(wbfs|wad)\b", low) else (cons, None)
    return None, None


def _settings_path():
    d = getattr(decky, "DECKY_PLUGIN_SETTINGS_DIR", None) or os.path.expanduser("~/homebrew/settings/Kumo")
    os.makedirs(d, exist_ok=True)
    return os.path.join(d, "kumo.json")


_settings_lock = threading.Lock()
_settings_mem = None  # (path, (st_mtime_ns, st_size), data)


class _Unreadable(dict):
    """Réglages illisibles pour le moment : vides à la lecture, mais jamais enregistrés (ils effaceraient les vrais)."""


def _read_settings(p):
    with open(p, encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, dict):
        raise ValueError("réglages mal formés")
    return data


def _load():
    global _settings_mem
    p = _settings_path()
    try:
        st = os.stat(p)
        sig = (st.st_mtime_ns, st.st_size)
        mem = _settings_mem
        if mem and mem[0] == p and mem[1] == sig:
            return dict(mem[2])
        data = _read_settings(p)
        _settings_mem = (p, sig, data)
        return dict(data)
    except FileNotFoundError:
        return {}  # première utilisation
    except Exception as e:
        why = type(e).__name__
        broken = isinstance(e, ValueError)
    # Fichier abîmé ou illisible : la dernière version lue, sinon la copie de secours.
    mem = _settings_mem
    if mem and mem[0] == p:
        return dict(mem[2])
    try:
        data = _read_settings(p + ".bak")
        decky.logger.warning(f"réglages illisibles ({why}) : copie de secours utilisée")
        if broken:
            try:
                _write_json(p, data, sync=True, indent=2)  # fichier abîmé réparé
            except OSError:
                pass
        return data
    except Exception:
        pass
    if broken:
        # Abîmé et sans copie : mis de côté (rien n'est perdu), Kumo repart de réglages vides.
        try:
            os.replace(p, p + ".illisible")
            decky.logger.warning("réglages abîmés : fichier mis de côté (kumo.json.illisible)")
            return {}
        except OSError:
            pass
    decky.logger.warning(f"réglages illisibles pour le moment ({why})")
    return _Unreadable()


def _update(fn):
    with _settings_lock:
        data = _load()
        out = fn(data)
        _save(data)
        return out


# Écriture d'un fichier JSON : fichier temporaire unique (deux écritures en même temps ne se mélangent pas),
# lisible par ce compte seul (mots de passe, clés), puis remplacement d'un coup.
# sync : écrit vraiment sur le disque avant de remplacer (coupure de courant juste après).
def _write_json(p, data, sync=False, **kw):
    import tempfile
    fd, tmp = tempfile.mkstemp(prefix=os.path.basename(p) + ".", suffix=".tmp", dir=os.path.dirname(p))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(json.dumps(data, ensure_ascii=False, **kw))  # json.dump écrit par petits bouts : 2 à 4 fois plus lent
            if sync:
                f.flush()
                os.fsync(f.fileno())
        os.chmod(tmp, 0o600)
        os.replace(tmp, p)
    except BaseException:
        try:
            os.remove(tmp)
        except OSError:
            pass
        raise


def _save(data):
    if isinstance(data, _Unreadable):
        raise RuntimeError("réglages illisibles pour le moment : rien n'est enregistré")
    p = _settings_path()
    _write_json(p, data, sync=True, indent=2)
    _save_backup(p, data)


# Copie de secours des réglages (kumo.json.bak), toujours égale au dernier enregistrement : un compte retiré l'est aussi ici.
def _save_backup(p, data):
    try:
        _write_json(p + ".bak", data, sync=True, indent=2)
    except Exception as e:
        decky.logger.warning(f"copie de secours des réglages : {type(e).__name__}")


# Le Python de Decky n'embarque pas de certificats : on prend ceux du système (SteamOS, Arch, Fedora…).
def _ssl_context():
    for ca in ("/etc/ssl/certs/ca-certificates.crt", "/etc/pki/tls/certs/ca-bundle.crt", "/etc/ssl/cert.pem", "/etc/ssl/ca-bundle.pem"):
        if os.path.exists(ca):
            return ssl.create_default_context(cafile=ca)
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


SSL_CTX = _ssl_context()


def _http(url, key=None, limit=MAX_IMAGE, timeout=20):
    req = urllib.request.Request(url, headers={"User-Agent": UA, **({"Authorization": f"Bearer {key}"} if key else {})})
    with urllib.request.urlopen(req, timeout=timeout, context=SSL_CTX) as r:
        data = r.read(limit + 1)
        if len(data) > limit:
            raise ValueError("image trop lourde")
        return data, r.headers.get("Content-Type", "")


def _sgdb(path, key, params=None):
    url = SGDB + path + (("?" + urllib.parse.urlencode(params)) if params else "")
    data, _ = _http(url, key, 4 * 1024 * 1024)
    j = json.loads(data.decode("utf-8"))
    if not j.get("success", False):
        raise ValueError("; ".join(j.get("errors") or ["réponse refusée"]))
    return j.get("data")


QUICK = 8       # secondes laissées à Wikipédia et IGDB, demandés plusieurs fois de suite pour un même jeu
QUIET = 60      # service muet : secondes sans nouvelle demande, au lieu d'attendre à chaque fois


def _mute(e):
    """Le service ne répond plus (délai dépassé) ? Une coupure de réseau, elle, échoue tout de suite : pas de pause."""
    return isinstance(e, TimeoutError) or isinstance(getattr(e, "reason", None), TimeoutError)


async def _bg(fn, *args, **kwargs):
    import functools
    return await asyncio.get_running_loop().run_in_executor(None, functools.partial(fn, *args, **kwargs))


# Fils réservés à ce qui peut attendre longtemps (créés au premier usage, arrêtés avec Kumo) :
# - « ss » : ScreenScraper ne répond qu'à une demande à la fois ; une réponse lente occupait tous les fils de Kumo ;
# - « fichiers » : un disque réseau endormi ne bloque plus images, résumés et ProtonDB.
_pools = {}
_POOL_SIZE = {"ss": 4, "fichiers": 4}


def _pool(kind):
    if kind not in _pools:
        import concurrent.futures
        _pools[kind] = concurrent.futures.ThreadPoolExecutor(max_workers=_POOL_SIZE[kind], thread_name_prefix=f"kumo-{kind}")
    return _pools[kind]


async def _sbg(fn, *args):
    return await asyncio.get_running_loop().run_in_executor(_pool("ss"), lambda: fn(*args))


async def _fbg(timeout, fn, *args):
    """Accès à un fichier choisi par l'utilisateur (peut-être sur le NAS) : abandonné après « timeout » secondes."""
    return await asyncio.wait_for(asyncio.get_running_loop().run_in_executor(_pool("fichiers"), lambda: fn(*args)), timeout)


# ---------- ScreenScraper (images et résumés des jeux émulés) ----------
# Identifiants développeur de Kumo : ajoutés, brouillés, dans Kumo.zip par tools/package.sh (jamais dans le dépôt).
# Chaque utilisateur se connecte avec son propre compte screenscraper.fr (quota par jour et par compte).
SS_API = "https://api.screenscraper.fr/api2/"
SS_SYSTEMS = {
    "megadrive": 1, "mastersystem": 2, "nes": 3, "snes": 4, "gb": 9, "gbc": 10, "virtualboy": 11, "gba": 12, "gc": 13, "n64": 14,
    "nds": 15, "wii": 16, "n3ds": 17, "wiiu": 18, "sega32x": 19, "megacd": 20, "gamegear": 21, "saturn": 22, "dreamcast": 23,
    "ngp": 82, "atari": 26, "jaguar": 27, "lynx": 28, "threedo": 29, "pcengine": 31, "xboxog": 32, "xbox360": 33, "atarist": 42,
    "wonderswan": 46, "colecovision": 48, "psx": 57, "ps2": 58, "ps3": 59, "ps4": 60, "psp": 61, "psvita": 62, "amiga": 64, "amstradcpc": 65,
    "commodore": 66, "arcade": 75, "zxspectrum": 76, "vectrex": 102, "msx": 113, "intellivision": 115, "scummvm": 123, "dos": 135,
    "neogeo": 142, "switch": 225, "segaarcade": 56, "capcom": 75,
    "pico8": 234, "doom": 135, "quake": 135, "cavestory": 135, "cdi": 133, "x68000": 79, "x1": 220, "pc98": 208, "pc88": 221, "fmtowns": 253, "pcfx": 72,
    "odyssey2": 104, "gameandwatch": 52, "channelf": 80, "bbcmicro": 37, "trs80": 144, "coco": 144, "ti99": 205, "dragon32": 91, "oric": 131,
    "thomson": 141, "samcoupe": 213, "vsmile": 120, "j2me": 302, "ngage": 30, "arduboy": 263, "uzebox": 216, "megaduck": 90, "supervision": 207,
    "gamecom": 121, "astrocde": 44, "arcadia": 94, "crvision": 241, "pv1000": 74, "spectravideo": 218, "palm": 219, "tic80": 222, "wasm4": 262,
    "love": 206, "openbor": 214, "easyrpg": 231, "solarus": 223, "windows": 138, "vpinball": 198,
}
# Médias ScreenScraper proposés pour chaque emplacement de Steam (dans cet ordre).
SS_KINDS = {"capsule": ["box-2D"], "hero": ["fanart", "ss", "sstitle"], "header": ["screenmarquee", "fanart", "ss"],
            "logo": ["wheel-hd", "wheel"], "icon": ["wheel", "wheel-hd"]}
# Types de médias gardés dans le cache : ceux des illustrations, plus la tranche de la boîte 3D.
SS_USED = {t for ts in SS_KINDS.values() for t in ts} | {"box-2D-side"}
SS_LANGS = ("fr", "en", "de", "es", "it", "pt", "nl", "ja")
ABOUT_TTL = 90 * 24 * 3600  # résumés et fiches ScreenScraper : ils ne changent presque jamais
SS_TTL = ABOUT_TTL
_ss_lock = threading.RLock()  # un seul fil autorisé pour un compte de base (réentrant par sécurité)
_ss_quota = {}
_ss_dev_cache = []
# Clé de déchiffrement des identifiants développeur : tirée au hasard à chaque construction de Kumo.zip et
# écrite à cette ligne par tools/package.sh (vide dans le dépôt public : ScreenScraper y est alors indisponible).
_SS_K = ""


class SSError(Exception):
    pass


def _ss_open(blob, key):
    """ssdev.dat = nonce (16) + données chiffrées + contrôle (16) ; flux SHA-256 et HMAC (bibliothèque standard)."""
    import hashlib
    import hmac
    nonce, body, tag = blob[:16], blob[16:-16], blob[-16:]
    if not hmac.compare_digest(hmac.new(key, nonce + body, hashlib.sha256).digest()[:16], tag):
        raise ValueError("contrôle")
    stream = b"".join(hashlib.sha256(key + nonce + i.to_bytes(4, "big")).digest() for i in range(len(body) // 32 + 1))
    return json.loads(bytes(a ^ b for a, b in zip(body, stream)).decode())


def _ss_dev():
    if not _ss_dev_cache:
        val = None
        if _SS_K:
            for d in (getattr(decky, "DECKY_PLUGIN_DIR", None), os.path.dirname(os.path.abspath(__file__))):
                try:
                    with open(os.path.join(d or "", "ssdev.dat")) as f:
                        val = _ss_open(base64.b64decode(f.read()), bytes.fromhex(_SS_K))
                    break
                except Exception:
                    continue
        _ss_dev_cache.append(val)
    return _ss_dev_cache[0]


def _ss_soft():
    try:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "package.json"), encoding="utf-8") as f:
            return "Kumo-" + json.load(f).get("version", "0")
    except Exception:
        return "Kumo"


def _ss_auth(user=True, creds=None):
    dev = _ss_dev()
    if not dev:
        raise SSError("nodev")
    q = {"devid": dev["devid"], "devpassword": dev["devpassword"], "softname": _ss_soft()}
    if creds is not None:
        if creds[0]:
            q["ssid"] = creds[0]
            q["sspassword"] = creds[1]
        return q
    d = _load()
    if user and d.get("ss_user"):
        q["ssid"] = d["ss_user"]
        q["sspassword"] = d.get("ss_pass", "")
    return q


SS_HTTP = {400: "url", 401: "closed", 403: "login", 404: "notfound", 423: "closed", 426: "soft", 429: "threads", 430: "quota", 431: "quotako"}


SS_PAUSE = 60  # ScreenScraper injoignable : secondes sans nouvelle demande (les autres sources prennent le relais)
_ss_down = [0.0]  # fin de cette pause (horloge monotone)
_ss_slow = [0]  # demandes sans réponse à temps, d'affilée : une seule peut venir du titre cherché (« Doom II »), deux du site
_ss_late = {}  # recherche restée sans réponse → (heure monotone avant laquelle elle n'est pas refaite, nombre d'échecs)


def _ss_check():
    if time.monotonic() < _ss_down[0]:
        raise SSError("net")
    today = time.strftime("%Y-%m-%d")
    if _ss_quota.get("max") and _ss_quota.get("today", 0) >= _ss_quota["max"] and _ss_quota.get("day") == today:
        raise SSError("quota")
    # Quota du jour épuisé (430 / 431) : plus aucune demande avant le lendemain (chaque refus compte aussi).
    if _ss_quota.get("stop") == today:
        raise SSError("quota")


def _ss_fetch(url, limit=MAX_IMAGE, login=False, get=None):
    """Toutes les demandes à ScreenScraper (fiches et images) : une à la fois, quota et pannes respectés.
    login : vérification d'un compte à la demande de l'utilisateur, toujours tentée. L'adresse contient les
    identifiants : elle ne sort jamais d'ici, même dans une erreur. get : autre façon de lire l'adresse (vidéos)."""
    if not login:
        _ss_check()
    with _ss_lock:
        if not login:
            _ss_check()  # l'état a pu changer pendant l'attente du verrou
        for attempt in (0, 1):
            try:
                data = get(url) if get else _http(url, None, limit)[0]
                _ss_slow[0] = 0
                return data
            except urllib.error.HTTPError as e:
                code = SS_HTTP.get(e.code, "net")
                if code in ("quota", "quotako") and not login:
                    _ss_quota["stop"] = time.strftime("%Y-%m-%d")
                # Trop de fils en même temps (429) : une seconde chance après une courte pause.
                if code == "threads" and attempt == 0:
                    time.sleep(1.5)
                    continue
                if e.code >= 500 and not login:
                    _ss_down[0] = time.monotonic() + SS_PAUSE
                raise SSError(code) from None
            except (OSError, http.client.HTTPException) as e:  # réseau coupé, serveur muet, délai dépassé
                late = isinstance(e, TimeoutError) or isinstance(getattr(e, "reason", None), TimeoutError)
                _ss_slow[0] = _ss_slow[0] + 1 if late else 0
                if not login and (not late or _ss_slow[0] >= 2):
                    _ss_down[0] = time.monotonic() + SS_PAUSE
                err = SSError("net")
                err.late = late
                raise err from None


def _ss_call(endpoint, params, creds=None, skip_quota=False):
    q = _ss_auth(creds=creds)
    # Jamais de demande sans le compte de l'utilisateur : chaque demande compte sur son propre quota,
    # et des identifiants développeur extraits de Kumo ne servent à rien seuls.
    if not q.get("ssid"):
        raise SSError("nouser")
    q.update({"output": "json", **params})
    data = _ss_fetch(SS_API + endpoint + "?" + urllib.parse.urlencode(q), 8 * 1024 * 1024, skip_quota)
    txt = data.decode("utf-8", "replace").strip()
    if not txt.startswith("{"):
        low = txt.lower()
        raise SSError("login" if "login" in low or "identifiant" in low else "notfound" if "trouv" in low else "net")
    try:
        resp = json.loads(txt).get("response") or {}
    except ValueError:
        raise SSError("net") from None
    if creds is None:
        _ss_note_user(resp.get("ssuser"))
    return resp


def _ss_note_user(u):
    if not u:
        return
    def num(k):
        try:
            return int(u.get(k) or 0)
        except Exception:
            return 0
    _ss_quota.update({"user": str(u.get("id") or ""), "today": num("requeststoday"), "max": num("maxrequestsperday"),
                      "ko": num("requestskotoday"), "maxko": num("maxrequestskoperday"), "threads": num("maxthreads"),
                      "day": time.strftime("%Y-%m-%d")})


def _ss_media_query(url):
    """Adresse d'un média sans les identifiants (remis à chaque usage : le compte peut changer)."""
    parts = urllib.parse.urlsplit(url)
    keep = [(k, v) for k, v in urllib.parse.parse_qsl(parts.query) if k not in ("devid", "devpassword", "softname", "ssid", "sspassword")]
    return parts.path.rsplit("/", 1)[-1], keep


def _ss_media_url(ep, keep, extra=None):
    q = _ss_auth()
    return SS_API + ep + "?" + urllib.parse.urlencode(list(q.items()) + list(keep) + list((extra or {}).items()))


def _ss_ref(ep, keep):
    return "ss:" + base64.urlsafe_b64encode(json.dumps([ep, keep], separators=(",", ":")).encode()).decode("ascii")


SS_MEDIA_TTL = 30 * 24 * 3600


SS_MEDIA_MAX = 150 * 1024 * 1024  # place maximale des images ScreenScraper gardées sur le Deck


def _ss_media_prune(keep=""):
    """Efface les images périmées, puis les plus anciennes au-delà de SS_MEDIA_MAX (jusqu'à 80 %)."""
    try:
        now, files = time.time(), []
        with os.scandir(_ss_media_dir()) as it:
            for e in it:
                if e.is_file(follow_symlinks=False) and e.path != keep:
                    st = e.stat(follow_symlinks=False)
                    # Fichier tout juste écrit : une autre demande est peut-être en train de le lire.
                    if now - st.st_mtime > 60:
                        files.append((st.st_mtime, st.st_size, e.path))
        total = sum(f[1] for f in files)
        limit = SS_MEDIA_MAX * 0.8 if total > SS_MEDIA_MAX else SS_MEDIA_MAX
        for mtime, size, path in sorted(files):
            if now - mtime < SS_MEDIA_TTL and total <= limit:
                break
            os.remove(path)
            total -= size
    except OSError as e:
        decky.logger.info(f"ménage des images ScreenScraper : {type(e).__name__}")


def _ss_media_dir():
    base = getattr(decky, "DECKY_PLUGIN_RUNTIME_DIR", None) or os.path.expanduser("~/homebrew/data/Kumo")
    d = os.path.join(base, "ssmedia")
    os.makedirs(d, exist_ok=True)
    return d


def _img_size(raw):
    """Largeur et hauteur d'une image PNG ou JPEG, lues dans l'en-tête (0, 0 sinon)."""
    try:
        if raw[:8] == b"\x89PNG\r\n\x1a\n":
            return struct.unpack(">II", raw[16:24])
        if raw[:3] == b"\xff\xd8\xff":
            i = 2
            while i + 9 < len(raw):
                if raw[i] != 0xFF:
                    i += 1
                    continue
                mk = raw[i + 1]
                if mk in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    h, w = struct.unpack(">HH", raw[i + 5:i + 9])
                    return w, h
                if mk in (0xD8, 0x01) or 0xD0 <= mk <= 0xD7:
                    i += 2
                    continue
                i += 2 + struct.unpack(">H", raw[i + 2:i + 4])[0]
    except Exception:
        pass
    return 0, 0


def _ss_media_get(ref, full):
    import hashlib
    if not ref.startswith("ss:"):
        raise ValueError("référence")
    ep, keep = json.loads(base64.urlsafe_b64decode(ref[3:].encode("ascii")))
    # Seuls les médias de ScreenScraper : la référence vient de l'interface, elle ne choisit pas l'adresse.
    if not isinstance(ep, str) or not re.fullmatch(r"media[A-Za-z]*\.php", ep) or not isinstance(keep, list):
        raise ValueError("référence")
    keep = [(str(k), str(v)) for k, v in keep if str(k) not in ("devid", "devpassword", "softname", "ssid", "sspassword")]
    # Vignette : 400 px de large. Les fonds et bannières sont demandés en entier par l'interface (leur taille est
    # affichée), et ce même fichier sert ensuite à poser l'image, sans second téléchargement.
    extra = None if full else {"maxwidth": 400}
    tag = hashlib.sha1((ref + ("|full" if extra is None else "|400")).encode()).hexdigest()[:20]
    p = os.path.join(_ss_media_dir(), tag)
    if not (os.path.isfile(p) and time.time() - os.path.getmtime(p) < SS_MEDIA_TTL):
        data = _ss_fetch(_ss_media_url(ep, keep, extra))
        if not (data[:4] == b"\x89PNG" or data[:3] == b"\xff\xd8\xff"):
            low = data[:200].decode("utf-8", "replace").lower()
            raise SSError("quota" if "quota" in low or "maximum" in low else "notfound")
        with open(p + ".tmp", "wb") as f:
            f.write(data)
        os.replace(p + ".tmp", p)
        _ss_media_prune(p)
    with open(p, "rb") as f:
        raw = f.read()
    png = raw[:4] == b"\x89PNG"
    w, h = _img_size(raw)
    b64 = base64.b64encode(raw).decode("ascii")
    return {"data": b64, "ext": "png" if png else "jpg", "uri": f"data:image/{'png' if png else 'jpeg'};base64,{b64}", "w": w, "h": h}


def _ss_video(jeu):
    """Vidéo d'une fiche ScreenScraper : la version normalisée (SD, 30 s, environ 3 Mo) d'abord, sans identifiants."""
    best = None
    for m in jeu.get("medias") or []:
        kind = {"video-normalized": 0, "video": 1}.get(m.get("type"))
        if kind is None or m.get("parent") not in (None, "jeu") or not m.get("url") or (best and best[0] <= kind):
            continue
        ep, keep = _ss_media_query(m["url"])
        size = str(m.get("size") or "")
        best = (kind, {"ep": ep, "q": keep, "size": int(size) if size.isdigit() else 0})
    return best[1] if best and best[1]["size"] <= VIDEO_MAX else None


def _ss_manuals(jeu):
    """Notices (PDF) d'une fiche ScreenScraper, une par région, sans identifiants."""
    out = {}
    for m in jeu.get("medias") or []:
        if m.get("type") != "manuel" or m.get("parent") not in (None, "jeu") or not m.get("url") or str(m.get("format") or "pdf").lower() != "pdf":
            continue
        size = str(m.get("size") or "")
        size = int(size) if size.isdigit() else 0
        region = str(m.get("region") or "wor").lower()
        # Quelques notices sont des fichiers vides ou presque : elles ne sont pas proposées.
        if not 20000 <= size <= MANUAL_MAX or region in out:
            continue
        ep, keep = _ss_media_query(m["url"])
        out[region] = {"region": region, "ep": ep, "q": keep, "size": size}
    return list(out.values())


def _ss_filled(g, game, want):
    """Fiche gardée d'avant les vidéos ou les notices : relue par son numéro (une seule demande), le reste ne change pas."""
    if want in game:
        return game
    try:
        jeu = _ss_call("jeuInfos.php", {"systemeid": game["sys"], "gameid": game["id"]}).get("jeu") or {}
    except SSError as e:
        if str(e) != "notfound":
            raise
        jeu = {}
    game = {**game, "video": _ss_video(jeu), "manuals": _ss_manuals(jeu)}
    key = f"v8|{SS_SYSTEMS[g['console']]}|{g['rom']}|{g['name']}"
    old = _json_file("screenscraper.json").get(key)
    if old and old.get("game"):
        _json_store("screenscraper.json", key, {**old, "game": game}, 3000)
    return game


def _ss_pack(jeu, sysid):
    names = jeu.get("noms") or []
    name = next((n.get("text") for n in names if n.get("region") in ("wor", "eu", "fr", "us")), None) or (names[0].get("text") if names else "")
    syn = {}
    for x in jeu.get("synopsis") or []:
        if x.get("langue") and x.get("text"):
            syn[x["langue"]] = _clean_text(x["text"], 1200)
    medias = []
    for m in jeu.get("medias") or []:
        # Empreintes, cartes… ne servent pas à Kumo : elles alourdissaient screenscraper.json (vidéo et notices : à part).
        if m.get("parent") not in (None, "jeu") or not m.get("url") or m.get("type") not in SS_USED:
            continue
        ep, keep = _ss_media_query(m["url"])
        medias.append({"type": m.get("type", ""), "region": m.get("region") or "", "ep": ep, "q": keep, "format": m.get("format", "")})
    # Année (la plus ancienne date de sortie), genres (par langue) et nombre de joueurs, pour la fenêtre À propos.
    years = sorted(str(x.get("text", ""))[:4] for x in (jeu.get("dates") or []) if str(x.get("text", ""))[:4].isdigit())
    dates = {}
    for x in jeu.get("dates") or []:
        y = str(x.get("text", ""))[:4]
        if y.isdigit() and x.get("region"):
            dates[x["region"]] = min(y, dates.get(x["region"], y))
    genres = []
    for gn in (jeu.get("genres") or [])[:3]:
        names = {n.get("langue"): n.get("text") for n in (gn.get("noms") or []) if n.get("langue") and n.get("text")}
        # Genres fourre-tout (« Divers ») : rien n'est affiché plutôt qu'un mot vide de sens.
        if names and str(names.get("en", "")).lower() not in ("various", "misc", "miscellaneous", "other"):
            genres.append(names)
    players = str((jeu.get("joueurs") or {}).get("text") or "")
    # Note des membres de ScreenScraper, sur 20 (propre à chaque machine).
    note = str((jeu.get("note") or {}).get("text") or "")
    return {"id": str(jeu.get("id") or ""), "name": name, "syn": syn, "medias": medias, "sys": sysid, "video": _ss_video(jeu), "manuals": _ss_manuals(jeu),
            "year": years[0] if years else "", "dates": dates, "genres": genres, "players": players,
            "note": int(note) if note.isdigit() and 0 < int(note) <= 20 else 0}


_ARTICLES = r"The|A|An|Les|Le|La|L'|Die|Der|Das|El|Los|Las|Il|Lo"


def _title_from_rom(name):
    """Titre lisible d'un nom de fichier No-Intro / Redump : sans « (USA, Brazil) (En,Fr,Es) » ni « [!] », et l'article
    remis devant (« Ico & Shadow of the Colossus Collection, The » → « The Ico & Shadow of the Colossus Collection »)."""
    t = re.sub(r"\s*[\(\[][^)\]]*[\)\]]", "", name or "").strip(" -")
    # L'article peut aussi précéder un sous-titre : « Legend of Zelda, The - Twilight Princess ».
    t = re.sub(rf"^(.+?),\s*({_ARTICLES})(\s*(?:-|:|–).*)?$", lambda m: f"{m.group(2)} {m.group(1)}{m.group(3) or ''}", t, flags=re.I)
    return re.sub(r"\s+", " ", t).strip()


def _ss_queries(name):
    """Noms essayés dans la recherche ScreenScraper : tel quel, sans ponctuation, sans sous-titre ni « édition »."""
    out = []
    def add(x):
        x = re.sub(r"\s+", " ", x).strip(" -:")
        if len(x) >= 3 and x.lower() not in (o.lower() for o in out):
            out.append(x)
    base = _title_from_rom(name)
    add(base)
    # Sans l'article remis devant (ScreenScraper range parfois « The … » sans lui).
    add(re.sub(rf"^({_ARTICLES})\s+", "", base, flags=re.I))
    add(re.sub(r"[^\w\s']", " ", base))
    extra = r"\b(the game|complete edition|definitive edition|game of the year( edition)?|goty|remastered|hd|deluxe edition)\b"
    add(re.sub(r"[^\w\s']", " ", re.sub(extra, " ", base, flags=re.I)))
    # En dernier : sans le sous-titre (« Scott Pilgrim vs. The World: The Game » → « Scott Pilgrim vs The World »).
    add(re.sub(r"[^\w\s']", " ", re.split(r"\s*(?::| - | – )\s*", base)[0]))
    return out[:5]


_SS_FALLBACK = {"segaarcade": 75}  # Triforce, Model 2/3, Atomiswave… parfois classés sous Arcade (75) plutôt que Naomi (56)
_GENERIC_ROM = re.compile(r"^(game|rom|disc\d*|disk\d*|cd\d*|dvd\d*|main|boot|eboot|data|default|install|update|patch|dlc|index|start|play|track\d*)$", re.I)


def _ss_rank(jeu, name):
    """Rang de correspondance ScreenScraper (1 = exact, 2 = souple/édition, 3 = sous-titre, 0 = autre jeu).
    On compare uniquement au vrai titre du jeu (jamais au titre amputé de son sous-titre), pour qu'un épisode
    ne prenne pas un autre épisode de la même série."""
    clean = _title_from_rom(name)
    best = 0
    for n in (x.get("text", "") for x in (jeu.get("noms") or [])):
        r = _match_rank(n, clean)
        if r and (best == 0 or r < best):
            best = r
    return best


def _ss_name_ok(jeu, name):
    return _ss_rank(jeu, name) > 0


_ss_game_locks = {}
_ss_game_guard = threading.Lock()


def _ss_cached(key):
    c = _json_file("screenscraper.json").get(key)
    if c and time.time() - c.get("at", 0) < (SS_TTL if c.get("game") else 3 * 24 * 3600):
        # Fiche d'avant la vérification d'IGDB, au bon nom à un sous-titre près : cherchée de nouveau, une fois.
        if c.get("game") and not c.get("ok") and _match_rank(c["game"].get("name", ""), _title_from_rom(key.split("|", 3)[-1])) == 3:
            return None
        return c
    return None


@functools.lru_cache(maxsize=256)
def _other_game(titles, name, console):
    """Fiche ou article (ses titres) au bon nom à un sous-titre près : est-ce un autre jeu de la série ? Oui si IGDB connaît les deux
    titres comme deux jeux (« Plants vs. Zombies » et « … Garden Warfare ») ; non si le sous-titre n'est qu'un autre nom
    (« Mega Man 9 : The Ambition's Revival »)."""
    if not _igdb_dev():
        return False
    want = _title_from_rom(name)
    rows = _igdb_search(want, console)
    same = {r["id"] for r in rows if 0 < _match_rank(r.get("name", ""), want) <= 2}
    if not same:
        return False
    for full in dict.fromkeys(titles):
        if _match_rank(full, want) != 3:
            continue
        for r in rows + _igdb_search(full, console):
            if r["id"] not in same and 0 < _match_rank(r.get("name", ""), full) <= 2:
                return True
    return False


def _ss_drop_video(name):
    """Fiche refusée : la vidéo de l'autre jeu, déjà prise pour ce nom, est effacée (elle sera cherchée de nouveau)."""
    for a, c in list(_json_file("videos.json").items()):
        if c.get("nm") == name and c.get("src") == "ss":
            f = _video_files().get(a)
            if f:
                os.remove(os.path.join(_video_dir(), f[0]))
            _json_delete("videos.json", a)


def _ss_migrate():
    """Cache v6/v7 → v8 : fiches dont le nom passe la vérification stricte gardées (quota préservé),
    les correspondances douteuses oubliées pour être recherchées proprement."""
    c = _json_file("screenscraper.json")
    if not any(not k.startswith("v8|") for k in c):
        return
    out = {}
    for k, v in c.items():
        if k.startswith("v8|"):
            out[k] = v
            continue
        g = v.get("game") if k.startswith(("v6|", "v7|")) else None
        parts = k.split("|", 3)
        if not g or len(parts) < 4 or not _ss_name_ok({"noms": [{"text": g.get("name", "")}]}, parts[3]):
            continue
        g["medias"] = [m for m in g.get("medias") or [] if m.get("type") in SS_USED]
        out["v8|" + k[3:]] = v
    with _json_lock("screenscraper.json"):
        _write_json(os.path.join(os.path.dirname(_settings_path()), "screenscraper.json"), out)
        _json_mem.pop("screenscraper.json", None)


def _ss_game(console, rom, name):
    """Fiche ScreenScraper du jeu : par nom de fichier, puis par recherche du titre. Gardée 90 jours (3 si introuvable).
    Résumé, note et boîte la demandent en même temps à l'ouverture d'une fiche : une seule recherche à la fois par
    jeu, les autres attendent puis lisent le cache."""
    sysid = SS_SYSTEMS.get(console)
    if not sysid:
        raise SSError("console")
    key = f"v8|{sysid}|{rom}|{name}"  # v8 : classement des résultats ScreenScraper, garde anti-mauvais épisode
    c = _ss_cached(key)
    if c:
        return c.get("game")
    with _ss_game_guard:
        lock = _ss_game_locks.setdefault(key, threading.Lock())
    with lock:
        c = _ss_cached(key)
        if c:
            return c.get("game")
        until, fails = _ss_late.get(key, (0, 0))
        if time.monotonic() < until:
            err = SSError("net")
            err.late = True
            raise err
        try:
            return _ss_game_fetch(sysid, key, rom, name, console)
        except SSError as e:
            if getattr(e, "late", False):
                # Peut-être le Wi-Fi qui se réveille : cinq minutes la première fois, une heure si ça recommence.
                _ss_late[key] = (time.monotonic() + (3600 if fails else 300), fails + 1)
            raise
        finally:
            with _ss_game_guard:
                _ss_game_locks.pop(key, None)


def _ss_rom_usable(rom):
    stem = os.path.splitext(os.path.basename(rom or ""))[0].strip()
    return len(stem) >= 3 and not _GENERIC_ROM.match(stem)


def _ss_search_sys(sysid, rom, name, max_q=5, console=""):
    if _ss_rom_usable(rom):
        try:
            resp = _ss_call("jeuInfos.php", {"systemeid": sysid, "romtype": "rom", "romnom": rom})
            if resp.get("jeu"):
                return _ss_pack(resp["jeu"], sysid)
        except SSError as e:
            if str(e) != "notfound":
                raise
    best = None  # (rank, -has_syn, jeu)
    for q in _ss_queries(name)[:max_q]:
        try:
            resp = _ss_call("jeuRecherche.php", {"systemeid": sysid, "recherche": q[:80]})
            jeux = [j for j in (resp.get("jeux") or []) if j and str(j.get("id") or "0") != "0"]
            for j in jeux:
                r = _ss_rank(j, name)
                if not r:
                    continue
                has_syn = 1 if any(x.get("text") for x in (j.get("synopsis") or [])) else 0
                cand = (r, -has_syn, j)
                if best is None or cand[:2] < best[:2]:
                    best = cand
            if best and best[0] <= 2:
                break
        except SSError as e:
            if str(e) != "notfound":
                raise
    if not best:
        return None
    game = _ss_pack(best[2], sysid)
    if best[0] == 3:
        try:
            if _other_game(tuple(x.get("text", "") for x in (best[2].get("noms") or [])), name, console):
                _ss_drop_video(name)
                return None
        except Exception as e:
            decky.logger.warning(f"vérification IGDB « {name} » : {type(e).__name__}")
            game["doubt"] = True  # IGDB muet : fiche gardée un jour seulement
    return game


def _ss_game_fetch(sysid, key, rom, name, console=""):
    game = _ss_search_sys(sysid, rom, name, console=console)
    fb = _SS_FALLBACK.get(console)
    if not game and fb and fb != sysid:
        game = _ss_search_sys(fb, rom, name, max_q=2, console=console)
    doubt = bool(game and game.pop("doubt", False))
    _json_store("screenscraper.json", key, {"at": time.time() - (SS_TTL - 24 * 3600 if doubt else 0), "game": game, "ok": 1}, 3000)
    return game


# ---------- Illustrations : vignettes libres de RetroArch (libretro-thumbnails, sur GitHub, sans clé) ----------
# Un dépôt par machine ; chaque dépôt a un dossier par type d'image, nommé d'après les listes No-Intro / Redump.
LIBRETRO = {
    "nes": ["Nintendo_-_Nintendo_Entertainment_System", "Nintendo_-_Family_Computer_Disk_System"],
    "snes": ["Nintendo_-_Super_Nintendo_Entertainment_System", "Nintendo_-_Satellaview"], "n64": ["Nintendo_-_Nintendo_64", "Nintendo_-_Nintendo_64DD"],
    "virtualboy": ["Nintendo_-_Virtual_Boy"], "gb": ["Nintendo_-_Game_Boy"], "gbc": ["Nintendo_-_Game_Boy_Color"],
    "gba": ["Nintendo_-_Game_Boy_Advance"], "gc": ["Nintendo_-_GameCube"], "wii": ["Nintendo_-_Wii"], "wiiu": ["Nintendo_-_Wii_U"],
    "nds": ["Nintendo_-_Nintendo_DS", "Nintendo_-_Nintendo_DSi"], "n3ds": ["Nintendo_-_Nintendo_3DS", "Nintendo_-_Nintendo_3DS_Digital"],
    "psx": ["Sony_-_PlayStation"], "ps2": ["Sony_-_PlayStation_2"], "ps3": ["Sony_-_PlayStation_3", "Sony_-_PlayStation_3_Downloadable"],
    "ps4": ["Sony_-_PlayStation_4"], "psp": ["Sony_-_PlayStation_Portable"], "psvita": ["Sony_-_PlayStation_Vita"],
    "xboxog": ["Microsoft_-_Xbox"], "xbox360": ["Microsoft_-_Xbox_360"],
    "megadrive": ["Sega_-_Mega_Drive_-_Genesis"], "mastersystem": ["Sega_-_Master_System_-_Mark_III", "Sega_-_SG-1000"],
    "gamegear": ["Sega_-_Game_Gear"], "megacd": ["Sega_-_Mega-CD_-_Sega_CD"], "sega32x": ["Sega_-_32X"], "saturn": ["Sega_-_Saturn"],
    "dreamcast": ["Sega_-_Dreamcast"], "neogeo": ["SNK_-_Neo_Geo", "SNK_-_Neo_Geo_CD"], "ngp": ["SNK_-_Neo_Geo_Pocket_Color", "SNK_-_Neo_Geo_Pocket"],
    "wonderswan": ["Bandai_-_WonderSwan_Color", "Bandai_-_WonderSwan"],
    "pcengine": ["NEC_-_PC_Engine_-_TurboGrafx_16", "NEC_-_PC_Engine_CD_-_TurboGrafx-CD", "NEC_-_PC_Engine_SuperGrafx"],
    "threedo": ["The_3DO_Company_-_3DO"], "colecovision": ["Coleco_-_ColecoVision"], "intellivision": ["Mattel_-_Intellivision"],
    "vectrex": ["GCE_-_Vectrex"], "atari": ["Atari_-_2600", "Atari_-_7800", "Atari_-_5200"], "lynx": ["Atari_-_Lynx"],
    "jaguar": ["Atari_-_Jaguar", "Atari_-_Jaguar_CD"], "atarist": ["Atari_-_ST"], "commodore": ["Commodore_-_64", "Commodore_-_VIC-20"],
    "amstradcpc": ["Amstrad_-_CPC"], "msx": ["Microsoft_-_MSX", "Microsoft_-_MSX2"], "zxspectrum": ["Sinclair_-_ZX_Spectrum"],
    "amiga": ["Commodore_-_Amiga", "Commodore_-_CD32"], "arcade": ["MAME", "FBNeo_-_Arcade_Games"], "capcom": ["FBNeo_-_Arcade_Games", "MAME"],
    "segaarcade": ["Sega_-_Naomi", "Sega_-_Naomi_2", "Atomiswave"], "dos": ["DOS"], "scummvm": ["ScummVM"],
    "doom": ["DOOM"], "cdi": ["Philips_-_CD-i"], "x68000": ["Sharp_-_X68000"], "x1": ["Sharp_-_X1"], "pc98": ["NEC_-_PC-98"], "pc88": ["NEC_-_PC-88"],
    "fmtowns": ["Fujitsu_-_FM_Towns"], "pcfx": ["NEC_-_PC-FX"], "odyssey2": ["Magnavox_-_Odyssey2", "Philips_-_Videopac"],
    "gameandwatch": ["Handheld_Electronic_Game"], "channelf": ["Fairchild_-_Channel_F"], "thomson": ["Thomson_-_MOTO"], "vsmile": ["VTech_-_V.Smile"],
    "arduboy": ["Arduboy_Inc_-_Arduboy"], "supervision": ["Watara_-_Supervision"], "gamecom": ["Tiger_-_Game.com"], "arcadia": ["Emerson_-_Arcadia_2001"],
    "crvision": ["VTech_-_CreatiVision"], "pv1000": ["Casio_-_PV-1000"], "spectravideo": ["Spectravideo_-_SVI-318_-_SVI-328"], "tic80": ["TIC-80"],
    "wasm4": ["WASM-4"], "love": ["Lutro", "ChaiLove"], "easyrpg": ["RPG_Maker"], "cavestory": ["Cave_Story"], "quake": ["Quake", "Quake_II", "Quake_III"],
}
RETRO_DIRS = ("Named_Boxarts", "Named_Titles", "Named_Snaps", "Named_Logos")
# Dossiers proposés pour chaque emplacement de Steam (dans cet ordre).
RETRO_KINDS = {"capsule": ["Named_Boxarts"], "hero": ["Named_Titles", "Named_Snaps"], "header": ["Named_Titles", "Named_Snaps"],
               "logo": ["Named_Logos"], "icon": ["Named_Logos"]}
RETRO_TTL = 14 * 24 * 3600
_retro_mem = {}
_retro_links = {}


def _retro_dir():
    d = os.path.join(os.path.dirname(_settings_path()), "retroarch")
    os.makedirs(d, exist_ok=True)
    return d


def _gh_json(url):
    data, _ = _http(url, None, 30 * 1024 * 1024)
    return json.loads(data.decode("utf-8"))


def _retro_entry(name, x):
    return [name[:-4], x.get("sha", ""), 1 if x.get("mode") == "120000" else 0]


def _retro_index(repo, fresh=False):
    """Noms des images d'un dépôt, par dossier : [nom, empreinte, lien symbolique]. Gardé 14 jours sur le Deck.
    fresh : une image de la liste n'existe plus (renommée sur le site) → liste relue si elle a plus d'une heure."""
    path = os.path.join(_retro_dir(), repo + ".json")
    ttl = 3600 if fresh else RETRO_TTL
    if repo in _retro_mem and not fresh:
        return _retro_mem[repo]
    old = None
    try:
        with open(path, encoding="utf-8") as f:
            old = json.load(f)
        if time.time() - os.path.getmtime(path) < ttl:
            _retro_mem[repo] = old
            return old
    except Exception:
        pass
    try:
        # GitHub n'accepte que 60 demandes par heure sans compte : une seule par machine, avec tous les dossiers.
        api = f"https://api.github.com/repos/libretro-thumbnails/{repo}/git/trees/HEAD"
        root = _gh_json(api + "?recursive=1")
        cut = bool(root.get("truncated"))  # liste trop longue (Commodore 64) : un dossier à la fois
        if cut:
            root = _gh_json(api)
        out = {}
        for e in root.get("tree", []):
            if e.get("type") == "tree" and e.get("path") in RETRO_DIRS:
                files = _gh_json(e["url"]).get("tree", []) if cut else []
                out.setdefault(e["path"], []).extend(_retro_entry(x["path"], x) for x in files if x.get("path", "").lower().endswith(".png"))
                continue
            folder, _, name = e.get("path", "").partition("/")
            if folder in RETRO_DIRS and "/" not in name and name.lower().endswith(".png"):
                out.setdefault(folder, []).append(_retro_entry(name, e))
        with open(path + ".tmp", "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False)
        os.replace(path + ".tmp", path)
        _retro_mem[repo] = out
        return out
    except Exception as e:
        decky.logger.warning(f"vignettes RetroArch {repo} : {e}")
        if old is not None:
            return old
        raise


def _retro_norm(s):
    s = re.sub(r"\([^)]*\)|\[[^\]]*\]", " ", s or "")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii").lower()
    s = re.sub(r"\b(the|and)\b", " ", s)
    return re.sub(r"[^a-z0-9]+", "", s)


def _retro_url(repo, folder, name):
    return f"https://raw.githubusercontent.com/libretro-thumbnails/{repo}/HEAD/{folder}/" + urllib.parse.quote(name + ".png")


def _retro_resolve(repo, folder, name, sha):
    """Un lien symbolique du dépôt contient le nom de l'image visée : on le lit une fois."""
    key = (repo, sha)
    if key not in _retro_links:
        try:
            data, _ = _http(_retro_url(repo, folder, name), None, 4096)
            target = data.decode("utf-8").strip()
            sub, _, base = target.rpartition("/")
            _retro_links[key] = (os.path.basename(sub) or folder, base[:-4] if base.lower().endswith(".png") else base)
        except Exception:
            _retro_links[key] = None
    return _retro_links[key]


def _retro_tags(name):
    return [t.strip() for g in re.findall(r"\(([^)]*)\)", name) for t in g.split(",")]


def _retro_find(console, rom, name, fresh=False):
    """Titre retrouvé dans les dépôts de la machine : par nom de fichier exact, puis par titre (sans régions)."""
    repos = LIBRETRO.get(console) or []
    queries = [q for q in (_retro_norm(rom), _retro_norm(name)) if q]
    for repo in repos:
        idx = _retro_index(repo, fresh)
        names = {n for d in RETRO_DIRS for n, _, _ in idx.get(d, [])}
        if rom and rom in names:
            base = _retro_norm(rom)
            return repo, idx, base
        by = {}
        for n in names:
            by.setdefault(_retro_norm(n), []).append(n)
        for q in queries:
            if q in by:
                return repo, idx, q
        for q in queries:
            if len(q) >= 4:
                near = sorted((b for b in by if b.startswith(q) or (len(q) >= 6 and q in b)), key=len)
                if near:
                    return repo, idx, near[0]
    return None, None, None



def _game(g):
    y = g.get("release_date")
    try:
        import datetime
        y = datetime.datetime.fromtimestamp(int(y), datetime.timezone.utc).year if y else None
    except Exception:
        y = None
    return {"id": g.get("id"), "name": g.get("name", ""), "year": y}


# Fichiers locaux : seulement ceux de l'utilisateur (dossier personnel, cartes SD et disques montés).
def _in_home(path):
    home = os.path.realpath(getattr(decky, "DECKY_USER_HOME", None) or os.path.expanduser("~"))
    return any(path.startswith(p + os.sep) for p in (home, "/run/media", "/media", "/mnt"))


# ---------- Musique des jeux ----------
AUDIO = {"mp3": "audio/mpeg", "m4a": "audio/mp4", "aac": "audio/aac", "ogg": "audio/ogg", "opus": "audio/ogg", "flac": "audio/flac", "wav": "audio/wav", "webm": "audio/webm"}
MAX_AUDIO = 60 * 1024 * 1024


def _music_dir(appid=None):
    base = getattr(decky, "DECKY_PLUGIN_RUNTIME_DIR", None) or os.path.expanduser("~/homebrew/data/Kumo")
    d = os.path.join(base, "music", str(appid)) if appid is not None else os.path.join(base, "music")
    os.makedirs(d, exist_ok=True)
    return d


# Fichier rangé dans le dossier de Kumo : lien physique quand c'est possible (aucune place en plus
# sur le disque), sinon copie. L'ancienne musique n'est retirée qu'ensuite (_clean_audio), une fois la nouvelle
# enregistrée : une copie trop lente, abandonnée, ne laisse pas le jeu sans musique.
def _store_audio(appid, src):
    src = os.path.realpath(os.path.expanduser(src))
    ext = os.path.splitext(src)[1].lower().lstrip(".")
    if not _in_home(src) or ext not in AUDIO or not os.path.isfile(src) or os.path.getsize(src) > MAX_AUDIO:
        raise ValueError("format")
    d = os.path.realpath(_music_dir(appid))
    dst = os.path.join(d, os.path.basename(src))
    # Copiée à côté, puis renommée. Un nom par copie : une copie abandonnée ne se mêle pas à la suivante.
    tmp = os.path.join(d, f".kumo-new-{threading.get_ident()}")
    if src != dst:
        try:
            if os.path.exists(tmp):
                os.remove(tmp)
            try:
                os.link(src, tmp)
            except OSError:
                shutil.copy2(src, tmp)
            os.replace(tmp, dst)
        finally:  # échec, ou même fichier déjà rangé (le système ne renomme alors rien)
            try:
                os.remove(tmp)
            except OSError:
                pass
    return dst


# Une seule musique par jeu : tout le reste de son dossier est retiré.
def _clean_audio(appid, keep):
    d = os.path.realpath(_music_dir(appid))
    for f in os.listdir(d):
        p = os.path.join(d, f)
        if p != keep:
            try:
                os.remove(p)
            except OSError:
                pass


# Durée d'un morceau (secondes), lue dans l'en-tête du fichier : mp3 (nombre d'images annoncé, sinon débit) et
# m4a (bloc mvhd). 0 si elle est inconnue : le lecteur la donnera au moment de jouer.
_MP3_KBPS = {1: (0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320), 2: (0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160)}
_MP3_HZ = {3: (44100, 48000, 32000), 2: (22050, 24000, 16000), 0: (11025, 12000, 8000)}


def _mp3_seconds(f, size):
    head = f.read(10)
    start = 0
    if len(head) == 10 and head[:3] == b"ID3":
        start = 10 + ((head[6] & 127) << 21 | (head[7] & 127) << 14 | (head[8] & 127) << 7 | (head[9] & 127))
    f.seek(start)
    buf = f.read(65536)
    for i in range(len(buf) - 4):
        if buf[i] != 0xFF or buf[i + 1] & 0xE0 != 0xE0:
            continue
        ver, layer = (buf[i + 1] >> 3) & 3, (buf[i + 1] >> 1) & 3
        rate, hz, mono = buf[i + 2] >> 4, (buf[i + 2] >> 2) & 3, (buf[i + 3] >> 6) == 3
        if ver == 1 or layer != 1 or rate in (0, 15) or hz == 3:
            continue
        kbps, freq = _MP3_KBPS[1 if ver == 3 else 2][rate], _MP3_HZ[ver][hz]
        samples = 1152 if ver == 3 else 576
        # Une vraie image est suivie d'une autre : évite un faux départ dans une pochette ou du remplissage.
        after = i + samples // 8 * kbps * 1000 // freq + ((buf[i + 2] >> 1) & 1)
        if after + 1 < len(buf) and (buf[after] != 0xFF or buf[after + 1] & 0xE0 != 0xE0):
            continue
        tag = i + 4 + ((17 if mono else 32) if ver == 3 else (9 if mono else 17))
        frames = 0
        if buf[tag:tag + 4] in (b"Xing", b"Info") and len(buf) >= tag + 12 and buf[tag + 7] & 1:
            frames = int.from_bytes(buf[tag + 8:tag + 12], "big")
        elif buf[i + 36:i + 40] == b"VBRI" and len(buf) >= i + 54:
            frames = int.from_bytes(buf[i + 50:i + 54], "big")
        return frames * samples / freq if frames else (size - start - i) * 8 / (kbps * 1000)
    return 0


def _mp4_seconds(f, size):
    # Blocs du fichier : on descend dans « moov » jusqu'à « mvhd », sans lire le son.
    pos, end = 0, size
    while pos + 8 <= end:
        f.seek(pos)
        head = f.read(16)
        if len(head) < 8:
            return 0
        n, kind, skip = int.from_bytes(head[:4], "big"), head[4:8], 8
        if n == 1 and len(head) == 16:
            n, skip = int.from_bytes(head[8:16], "big"), 16
        elif n == 0:
            n = end - pos
        if n < skip:
            return 0
        if kind == b"moov":
            pos, end = pos + skip, min(end, pos + n)
            continue
        if kind == b"mvhd":
            f.seek(pos + skip)
            b = f.read(32)
            if len(b) < 32:
                return 0
            scale, dur = ((int.from_bytes(b[20:24], "big"), int.from_bytes(b[24:32], "big")) if b[0] == 1
                          else (int.from_bytes(b[12:16], "big"), int.from_bytes(b[16:20], "big")))
            return dur / scale if scale else 0
        pos += n
    return 0


def _audio_seconds(path):
    ext = os.path.splitext(path)[1].lower()
    read = _mp3_seconds if ext == ".mp3" else _mp4_seconds if ext == ".m4a" else None
    if not read:
        return 0
    try:
        with open(path, "rb") as f:
            s = read(f, os.path.getsize(path))
        return round(s, 1) if 0 < s < 86400 else 0
    except (OSError, IndexError, ValueError):
        return 0


# ---------- Vidéos de l'écran de la borne (jukebox en TV) ----------
# Trois sources : les vidéos déjà récupérées par ES-DE (lues là où elles sont, souvent sur le NAS), ScreenScraper pour
# les jeux émulés (version SD) et les courts extraits du magasin Steam pour les autres. Rien n'est téléchargé sans que
# l'utilisateur le demande.
VIDEO_EXT = (".mp4", ".webm")
VIDEO_MAX = 40 * 1024 * 1024   # une vidéo plus lourde n'est pas prise
VIDEO_FREE = 500 * 1024 * 1024  # place toujours laissée libre sur le Deck
VIDEO_TTL = 90 * 24 * 3600
VIDEO_NONE = 14 * 24 * 3600    # jeu sans vidéo : redemandé au bout de deux semaines
STEAM_TRAILERS = "https://video.akamai.steamstatic.com/store_trailers/"
_vid = {"appid": 0, "got": 0, "size": 0, "stop": False}


class VideoError(Exception):
    pass


def _video_dir():
    base = getattr(decky, "DECKY_PLUGIN_RUNTIME_DIR", None) or os.path.expanduser("~/homebrew/data/Kumo")
    d = os.path.join(base, "videos")
    os.makedirs(d, exist_ok=True)
    return d


def _video_files():
    """Vidéos téléchargées : numéro du jeu → (fichier, poids). Les liens vers les vidéos d'ES-DE ne comptent pas."""
    out = {}
    with os.scandir(_video_dir()) as it:
        for e in it:
            stem, ext = os.path.splitext(e.name)
            if ext in VIDEO_EXT and stem.isdigit() and e.is_file(follow_symlinks=False):
                out[stem] = (e.name, e.stat(follow_symlinks=False).st_size)
    return out


def _vdf_roms(path):
    """Raccourci (numéro) → chemin complet du jeu émulé."""
    with open(path, "rb") as f:
        root = _read_vdf(f.read())
    out = {}
    for sc in (root.get("shortcuts") or {}).values():
        if isinstance(sc, dict):
            rom = _rom_path(str(sc.get("Exe") or sc.get("exe") or "") + " " + str(sc.get("LaunchOptions") or sc.get("launchoptions") or ""))
            if rom and "/roms/" in rom.lower():
                out[str((sc.get("appid") or sc.get("AppID") or 0) & 0xFFFFFFFF)] = rom
    return out


def _es_media_roots(rom_base):
    """Dossiers de médias d'ES-DE : celui de ses réglages, celui d'EmuDeck (à côté de « roms »), celui par défaut."""
    home = getattr(decky, "DECKY_USER_HOME", None) or os.path.expanduser("~")
    out = []
    try:
        with open(os.path.join(home, "ES-DE", "settings", "es_settings.xml"), encoding="utf-8") as f:
            m = re.search(r'name="MediaDirectory"\s+value="([^"]+)"', f.read())
        if m:
            import html
            out.append(re.sub(r"^~(?=/|$)", home, html.unescape(m.group(1))))
    except OSError:
        pass
    out += [os.path.join(rom_base, "tools", "downloaded_media"), os.path.join(home, "ES-DE", "downloaded_media")]
    return list(dict.fromkeys(os.path.normpath(p) for p in out))


_es_mem = {}


def _es_index(folder):
    """Vidéos d'une console, par nom de fichier sans extension (relu au plus toutes les 10 minutes)."""
    hit = _es_mem.get(folder)
    if hit and time.monotonic() - hit[0] < 600:
        return hit[1]
    out = {}
    for d, dirs, files in os.walk(folder):
        if d[len(folder):].count(os.sep) >= 3:
            dirs[:] = []
        for f in files:
            stem, ext = os.path.splitext(f)
            if ext.lower() in VIDEO_EXT and not f.startswith("."):
                out.setdefault(stem.lower(), os.path.join(d, f))
    _es_mem[folder] = (time.monotonic(), out)
    return out


def _es_video(rom):
    """Vidéo d'ES-DE pour ce fichier de jeu : même nom, où qu'il soit rangé dans le dossier de sa console."""
    m = re.match(r"(.*)/roms/([^/]+)/(.+)$", rom, re.I)
    if not m:
        return None
    stem = os.path.splitext(os.path.basename(m.group(3)))[0].lower()
    parent = m.group(3).split("/")[0].lower() if "/" in m.group(3) else ""  # jeu en dossier (PS3…) : ES-DE le nomme d'après lui
    for root in _es_media_roots(m.group(1)):
        idx = _es_index(os.path.join(root, m.group(2), "videos"))
        hit = idx.get(stem) or (idx.get(parent) if parent and _GENERIC_ROM.match(stem) else None)
        if hit and _in_home(os.path.realpath(hit)):
            return hit
    return None


def _es_link(appid, path):
    """Lien dans le dossier de Kumo : Decky peut servir la vidéo du NAS sans la copier."""
    name = f"es-{appid}{os.path.splitext(path)[1].lower()}"
    p = os.path.join(_video_dir(), name)
    if not (os.path.islink(p) and os.readlink(p) == path):
        if os.path.lexists(p):
            os.remove(p)
        os.symlink(path, p)
    return name


def _on_network(path):
    """Ce fichier est-il sur un partage réseau (NAS) ?"""
    try:
        with open("/proc/mounts", encoding="utf-8") as f:
            mounts = [x.split()[1:3] for x in f]
        real = os.path.realpath(path)
        best, kind = 0, ""
        for m, k in mounts:
            m = m.replace("\\040", " ").rstrip("/") + "/"
            if real.startswith(m) and len(m) >= best:  # à égalité, le dernier monté (autofs, puis le vrai partage)
                best, kind = len(m), k
        return kind.startswith(("cifs", "smb", "nfs", "fuse.sshfs", "fuse.kio"))
    except (OSError, ValueError):
        return False


def _video_es(appids):
    """Jeux dont ES-DE a déjà la vidéo : numéro → nom du lien."""
    vdf = _shortcuts_file("")
    roms = _ufd_cached("roms", vdf, _vdf_roms) if vdf else {}
    out = {}
    for a in appids:
        rom = roms.get(str(a))
        hit = _es_video(rom) if rom else None
        if hit:
            out[str(a)] = _es_link(a, hit)
    return out


def _video_known(g):
    """Réponse gardée pour ce jeu, si elle est encore bonne (un raccourci renommé est cherché de nouveau)."""
    c = _json_file("videos.json").get(str(g["appid"]))
    if c and c.get("nm") == g["name"] and time.time() - c.get("at", 0) < (VIDEO_TTL if c.get("src") else VIDEO_NONE):
        return c
    return None


def _video_state(g, files, es):
    """État affiché : ready (à lire), found (à télécharger), none (aucune vidéo), new (pas encore cherchée)."""
    c = _video_known(g)
    a, src = str(g["appid"]), (c or {}).get("src") or ("ss" if g["console"] else "steam")
    if a in files:
        return {"state": "ready", "src": src, "file": files[a][0], "size": files[a][1]}
    if a in es:
        return {"state": "ready", "src": "es", "file": es[a], "size": 0}
    if g["emu"] and not g["console"]:  # console inconnue de ScreenScraper
        return {"state": "none", "src": src, "size": 0}
    if not c:
        return {"state": "new", "src": src, "size": 0}
    return {"state": "found" if c.get("src") else "none", "src": src, "size": c.get("size", 0)}


def _video_game(g):
    g = g if isinstance(g, dict) else {}
    console = str(g.get("console") or "")
    return {"appid": int(g.get("appid") or 0) & 0xFFFFFFFF, "name": str(g.get("name") or "").strip()[:120],
            "console": console if console in SS_SYSTEMS else "", "emu": bool(console), "rom": str(g.get("rom") or "").strip()[:200]}


def _video_find_ss(g):
    game = _ss_game(g["console"], g["rom"], g["name"])
    if not game:
        return None
    game = _ss_filled(g, game, "video")
    v = game["video"]
    return {"src": "ss", "ep": v["ep"], "q": v["q"], "size": v["size"]} if v else None


def _head_size(url):
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=12, context=SSL_CTX) as r:
        return int(r.headers.get("Content-Length") or 0)


def _steam_start(url):
    """Début (12 s environ, sans le son) d'une bande-annonce Steam récente, dans sa plus petite taille : adresses des morceaux à mettre bout à bout."""
    ok = lambda u: urllib.parse.urlsplit(u).scheme == "https" and (urllib.parse.urlsplit(u).hostname or "").endswith(".steamstatic.com")
    if not ok(url):
        return []
    text = _http(url, None, 65536)[0].decode("utf-8", "replace")
    sizes = re.findall(r"#EXT-X-STREAM-INF:[^\n]*?BANDWIDTH=(\d+)[^\n]*\n([^#\s]+)", text)
    if not sizes:
        return []
    page = urllib.parse.urljoin(url, min(sizes, key=lambda x: int(x[0]))[1])
    if not ok(page):
        return []
    text = _http(page, None, 262144)[0].decode("utf-8", "replace")
    head = re.search(r'#EXT-X-MAP:URI="([^"]+)"', text)
    parts, secs = [head.group(1)] if head else [], 0.0
    for d, u in re.findall(r"#EXTINF:([\d.]+)[^\n]*\n([^#\s]+)", text):
        if secs >= 12:
            break
        parts.append(u)
        secs += float(d)
    parts = [urllib.parse.urljoin(page, u) for u in parts]
    return parts if head and len(parts) > 1 and all(map(ok, parts)) else []


def _steam_same_game(name, console):
    """Numéro Steam d'un jeu émulé : même titre, et même jeu pour IGDB (le « Tomb Raider » de 1996 n'est pas celui de 2013)."""
    sid = int(_steam_id_by_name(name, allow_tails=False, allow_sub=False) or 0) if _igdb_dev() else 0
    gid = _igdb_steam(sid) if sid else None
    if not gid:
        return 0
    want = _title_from_rom(name)
    same = {r["id"] for r in _igdb_search(want, console) if 0 < _match_rank(r.get("name", ""), want) <= 2}
    if gid not in same:  # édition (« GOTY ») : comparée par son jeu d'origine
        gid = next((r.get("version_parent") for r in _igdb_q("games", f"fields version_parent; where id = {gid};")), None)
    return sid if gid in same else 0


def _video_find_steam(g):
    sid = _steam_same_game(g["name"], g["console"]) if g["console"] else g["appid"] if g["appid"] < 0x80000000 else _store_steam_id(g["appid"]) or int(_steam_id_by_name(g["name"], allow_sub=False) or 0)
    if not sid:
        return None
    # « movies » seul revient parfois vide alors que le jeu a des bandes-annonces.
    data, _ = _http(f"https://store.steampowered.com/api/appdetails?appids={sid}&filters=basic,movies", None, 4 * 1024 * 1024)
    d = ((json.loads(data) or {}).get(str(sid)) or {}).get("data")
    films = [x for x in ((d.get("movies") if isinstance(d, dict) else None) or []) if str(x.get("id", "")).isdigit()]
    movies = [int(x["id"]) for x in films]
    # Les bandes-annonces récentes n'ont plus de court extrait : on regarde aussi les plus anciennes du jeu.
    for mid in list(dict.fromkeys(movies[:3] + movies[-4:])):
        url = f"{STEAM_TRAILERS}{mid}/microtrailer.webm"
        try:
            size = _head_size(url)
            if 0 < size <= VIDEO_MAX:
                return {"src": "steam", "url": url, "size": size}
        except urllib.error.HTTPError as e:
            if e.code not in (403, 404):
                raise
    # Toujours rien : le début de la bande-annonce elle-même.
    for x in films[:2]:
        try:
            parts = _steam_start(str(x.get("hls_h264") or ""))
            size = sum(_head_size(u) for u in parts)
            if 0 < size <= VIDEO_MAX:
                return {"src": "steam", "parts": parts, "size": size}
        except urllib.error.HTTPError as e:
            if e.code not in (403, 404):
                raise
    return None


def _video_find(g):
    """Cherche la vidéo d'un jeu (sans la télécharger) ; la réponse est gardée, sauf en cas de panne."""
    c = _video_known(g)
    if c:
        return c
    # Console inconnue de ScreenScraper : pas de vidéo, plutôt que celle d'un autre jeu sur Steam.
    hit = _video_find_ss(g) if g["console"] else None if g["emu"] else _video_find_steam(g)
    at = time.time()
    if g["console"] and not hit:
        # ScreenScraper n'en a pas : l'extrait de Steam, si c'est bien le même jeu.
        try:
            hit = _video_find_steam(g)
        except Exception as e:
            decky.logger.warning(f"vidéo Steam « {g['name']} » : {type(e).__name__}")
            at -= VIDEO_NONE - 24 * 3600  # Steam ou IGDB muet : redemandée demain
    c = {"at": at, "nm": g["name"], **(hit or {"src": "", "size": 0})}
    _json_store("videos.json", str(g["appid"]), c, 3000)
    return c


def _is_video(b):
    return b[4:8] == b"ftyp" or b[:4] == b"\x1aE\xdf\xa3"


def _media_save(url, dst, st, good, most):
    """Écrit le média à côté, puis le met en place d'un coup ; l'avancement (`st`) est lu par l'interface.
    `url` peut être une liste de morceaux, écrits bout à bout. `good` reconnaît le début du fichier attendu."""
    urls = url if isinstance(url, list) else [url]
    tmp = dst + ".part"
    try:
        st["got"] = 0
        with open(tmp, "wb") as f:
            for u in urls:
                req = urllib.request.Request(u, headers={"User-Agent": UA})
                with urllib.request.urlopen(req, timeout=20, context=SSL_CTX) as r:
                    if len(urls) == 1:
                        st["size"] = int(r.headers.get("Content-Length") or 0) or st["size"]
                    while True:
                        if st["stop"]:
                            raise VideoError("stop")
                        b = r.read(65536)
                        if not b:
                            break
                        if not st["got"] and not good(b):
                            raise VideoError("notfound")  # réponse en texte : pas de média
                        st["got"] += len(b)
                        if st["got"] > most:
                            raise VideoError("notfound")
                        f.write(b)
        if not st["got"] or (st["size"] and st["got"] < st["size"]):
            raise VideoError("net")  # coupée en route
        os.replace(tmp, dst)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def _video_get(g):
    _vid.update({"appid": g["appid"], "got": 0, "size": 0})
    try:
        c = _video_find(g)
        if _vid["stop"]:
            raise VideoError("stop")
        if not c.get("src"):
            return
        if shutil.disk_usage(_video_dir()).free < VIDEO_FREE + c.get("size", 0):
            raise VideoError("place")
        _vid["size"] = c.get("size", 0)
        dst = os.path.join(_video_dir(), f"{g['appid']}{'.webm' if c.get('url') else '.mp4'}")
        try:
            if c["src"] == "steam":
                _media_save(c.get("parts") or c["url"], dst, _vid, _is_video, VIDEO_MAX)
            else:
                if not _load().get("ss_user"):
                    raise SSError("nouser")
                _ss_fetch(_ss_media_url(c["ep"], c["q"]), get=lambda url: _media_save(url, dst, _vid, _is_video, VIDEO_MAX))
        except (VideoError, SSError, urllib.error.HTTPError) as e:
            # Retirée depuis la recherche : notée comme absente.
            if str(e) == "notfound" or getattr(e, "code", 0) in (403, 404):
                _json_store("videos.json", str(g["appid"]), {"at": time.time(), "nm": g["name"], "src": "", "size": 0}, 3000)
                return
            raise
    finally:
        _vid.update({"appid": 0, "got": 0, "size": 0})


# ---------- Notices des jeux (PDF) ----------
# Une notice par jeu, rangée dans data/manuals/<numéro>.pdf : celle de ScreenScraper, ou un PDF choisi à la main.
# manuals.json garde d'où elle vient, la dernière page lue, et « skip » si le joueur l'a supprimée (« Tout télécharger »
# ne la remet pas). Les pages sont dessinées une par une par pdftoppm, livré avec SteamOS.
MANUAL_MAX = 150 * 1024 * 1024
MANUAL_ORDER = {"fr": ("fr", "eu", "wor", "uk", "us"), "en": ("us", "uk", "wor", "eu", "au")}
_man = {"appid": 0, "got": 0, "size": 0, "stop": False}


def _man_dir(pages=False):
    base = getattr(decky, "DECKY_PLUGIN_RUNTIME_DIR", None) or os.path.expanduser("~/homebrew/data/Kumo")
    d = os.path.join(base, "manuals", "pages") if pages else os.path.join(base, "manuals")
    os.makedirs(d, exist_ok=True)
    return d


def _man_path(appid):
    return os.path.join(_man_dir(), f"{int(appid)}.pdf")


def _man_files():
    out = {}
    with os.scandir(_man_dir()) as it:
        for e in it:
            stem, ext = os.path.splitext(e.name)
            if ext == ".pdf" and stem.isdigit() and e.is_file():
                out[stem] = e.stat().st_size
    return out


def _man_note(appid, **kv):
    """Complète la note d'une notice (None retire une valeur)."""
    c = {**(_json_file("manuals.json").get(str(appid)) or {}), **kv, "at": time.time()}
    _json_store("manuals.json", str(appid), {k: v for k, v in c.items() if v is not None}, 5000)


def _is_pdf(b):
    return b"%PDF-" in b[:1024]


def _man_pages(path):
    """Largeur / hauteur de chaque page ; liste vide si le PDF est illisible ou protégé."""
    import subprocess
    try:
        r = subprocess.run(["pdfinfo", "-f", "1", "-l", "2000", path], env=_clean_env(), capture_output=True, timeout=20)
    except FileNotFoundError:
        raise VideoError("outil") from None
    except subprocess.TimeoutExpired:
        return []
    text = r.stdout.decode("utf-8", "replace")
    rot = {n: int(a) % 180 for n, a in re.findall(r"^Page\s+(\d+) rot:\s+(\d+)", text, re.M)}
    out = []
    for n, w, h in re.findall(r"^Page\s+(\d+) size:\s+([\d.]+) x ([\d.]+)", text, re.M):
        w, h = float(w) or 1.0, float(h) or 1.0
        out.append(round(h / w if rot.get(n) else w / h, 3))
    return out


def _man_pick(lst, lang, skip=()):
    """La meilleure région pour cette langue (français d'abord, puis européen, puis anglais)."""
    order = MANUAL_ORDER.get(lang, MANUAL_ORDER["en"])
    rank = lambda m: order.index(m["region"]) if m["region"] in order else len(order) + (m["region"] == "jp")
    return min(lst, key=rank) if lst else None


def _man_known(g):
    """Notices de ce jeu déjà connues (None : pas encore cherchées), sans rien demander à Internet."""
    sysid = SS_SYSTEMS.get(g["console"])
    if not sysid:
        return []
    c = _ss_cached(f"v8|{sysid}|{g['rom']}|{g['name']}")
    if not c:
        return None
    return c["game"].get("manuals") if c.get("game") else []


def _man_good(a, lst):
    """Sans les versions reconnues illisibles depuis moins d'une semaine : « Tout télécharger » les reprenait à chaque fois."""
    bad = (_json_file("manuals.json").get(str(a)) or {}).get("bad") or {}
    return [m for m in lst or [] if time.time() - bad.get(m["region"], 0) > 7 * 86400]


def _man_src(note):
    """Une notice sans origine connue compte comme ajoutée à la main : « Tout supprimer » n'y touche pas."""
    return "ss" if (note or {}).get("src") == "ss" else "file"


def _man_state(g, lang, files, full=False):
    a = str(g["appid"])
    note, lst = _json_file("manuals.json").get(a) or {}, _man_known(g)
    if lst:
        lst = _man_good(a, lst)
    best = _man_pick(lst or [], lang)
    out = {"state": "ready" if a in files else "new" if lst is None else "found" if best else "none",
           "size": files.get(a) or (best or {}).get("size", 0), "src": _man_src(note) if a in files else "ss", "skip": bool(note.get("skip"))}
    if full:
        out["list"] = [{"region": m["region"], "size": m["size"]} for m in sorted(lst or [], key=lambda m: m is not best)]
        out["ss"] = bool(_ss_dev() and _load().get("ss_user"))
        if a in files:
            out.update({k: note.get(k) for k in ("region", "pages", "page", "title") if note.get(k) is not None})
    return out


def _man_find(g):
    """Notices proposées par ScreenScraper pour ce jeu (liste vide s'il n'en a pas)."""
    if not g["console"]:
        return []
    game = _ss_game(g["console"], g["rom"], g["name"])
    return _ss_filled(g, game, "manuals")["manuals"] if game else []


def _man_get(g, lang, region=""):
    _man.update({"appid": g["appid"], "got": 0, "size": 0})
    try:
        lst = _man_find(g)
        if _man["stop"]:
            raise VideoError("stop")
        m = next((x for x in lst if x["region"] == region), None) if region else _man_pick(_man_good(g["appid"], lst), lang)
        if not m:
            raise VideoError("notfound")
        if shutil.disk_usage(_man_dir()).free < VIDEO_FREE + m["size"]:
            raise VideoError("place")
        if not _load().get("ss_user"):
            raise SSError("nouser")
        _man["size"] = m["size"]
        new = os.path.join(_man_dir(), f"{g['appid']}.new")
        try:
            _ss_fetch(_ss_media_url(m["ep"], m["q"]), get=lambda url: _media_save(url, new, _man, _is_pdf, MANUAL_MAX))
            n = len(_man_pages(new))
            if not n:
                raise VideoError("notfound")
            if _man["stop"]:
                raise VideoError("stop")
            _man_forget_pages(g["appid"])
            os.replace(new, _man_path(g["appid"]))
        except (SSError, VideoError) as e:
            if str(e) == "notfound":  # illisible ou retirée : laissée de côté une semaine
                old = (_json_file("manuals.json").get(str(g["appid"])) or {}).get("bad") or {}
                _man_note(g["appid"], bad={**old, m["region"]: time.time()})
            raise
        finally:
            if os.path.exists(new):
                os.remove(new)
        _man_note(g["appid"], src="ss", region=m["region"], pages=n, page=1, title=None, skip=None)
    finally:
        _man.update({"appid": 0, "got": 0, "size": 0})


MANUAL_COPY = 110  # secondes laissées à la copie d'un PDF (peut-être depuis le NAS)


def _man_set_file(appid, src):
    """PDF choisi à la main : copié chez Kumo, le fichier d'origine n'est jamais touché."""
    end = time.monotonic() + MANUAL_COPY
    src = os.path.realpath(os.path.expanduser(str(src)))
    if not _in_home(src) or not src.lower().endswith(".pdf") or not os.path.isfile(src) or not 0 < os.path.getsize(src) <= MANUAL_MAX:
        raise VideoError("format")
    if shutil.disk_usage(_man_dir()).free < VIDEO_FREE + os.path.getsize(src):
        raise VideoError("place")
    tmp = os.path.join(_man_dir(), f"{int(appid)}-{threading.get_ident()}.new")
    try:
        # Par morceaux : une copie abandonnée s'arrête vraiment, la notice n'arrive pas toute seule plus tard.
        with open(src, "rb") as r, open(tmp, "wb") as w:
            while b := r.read(1 << 20):
                if time.monotonic() > end:
                    raise VideoError("lent")
                w.write(b)
        with open(tmp, "rb") as f:
            head = f.read(1024)
        n = len(_man_pages(tmp)) if _is_pdf(head) else 0
        if not n:
            raise VideoError("format")
        if time.monotonic() > end:
            raise VideoError("lent")
        _man_forget_pages(appid)
        os.replace(tmp, _man_path(appid))
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    _man_note(appid, src="file", region=None, pages=n, page=1, title=os.path.splitext(os.path.basename(src))[0][:120], skip=None)


def _man_forget_pages(appid=None):
    """Images des pages d'un jeu (toutes sans numéro) : une notice reçue ne casse pas celle qui est en cours de lecture."""
    if appid is None:
        shutil.rmtree(_man_dir(True), ignore_errors=True)
        return
    d = os.path.join(_man_dir(), "pages")
    if not os.path.isdir(d):
        return
    with os.scandir(d) as it:
        for e in it:
            if e.name.startswith((f"{int(appid)}-", f".{int(appid)}-")):
                try:
                    os.remove(e.path)
                except OSError:
                    pass


def _man_page(appid, n, height):
    """Dessine une page (gardée le temps de la lecture) ; rend son nom dans data/manuals/pages."""
    import subprocess
    n, height = max(1, int(n)), max(400, min(3600, int(height)))
    pdf = _man_path(appid)
    name = f"{int(appid)}-{int(os.path.getmtime(pdf))}-{n}-{height}"
    out = os.path.join(_man_dir(True), name + ".jpg")
    if not os.path.isfile(out):
        tmp = os.path.join(_man_dir(True), f".{name}-{threading.get_ident()}")
        try:
            subprocess.run(["pdftoppm", "-cropbox", "-jpeg", "-jpegopt", "quality=86", "-singlefile", "-f", str(n), "-l", str(n), "-scale-to-y", str(height), "-scale-to-x", "-1", pdf, tmp],
                           env=_clean_env(), capture_output=True, timeout=40, check=True)
            os.replace(tmp + ".jpg", out)
        except FileNotFoundError:
            raise VideoError("outil") from None
        finally:
            if os.path.exists(tmp + ".jpg"):
                os.remove(tmp + ".jpg")
    return name + ".jpg"


# Morceaux du Jukebox : titre, durée et chemin dans le dossier de Kumo (Decky le sert sur le Deck lui-même).
def _music_library(music):
    base = os.path.realpath(_music_dir())
    out = []
    for appid, t in music.items():
        path = t.get("path", "")
        if not str(appid).isdigit() or not os.path.isfile(path):
            continue
        real = os.path.realpath(path)
        out.append({"appid": int(appid), "title": _track_name(t), "named": bool(t.get("name")), "volume": t.get("volume", 1.0), "offset": t.get("offset", 0.0),
                    "file": os.path.relpath(real, base) if real.startswith(base + os.sep) else "", "seconds": _audio_seconds(real)})
    return out


def _themedeck_tracks():
    p = os.path.expanduser("~/homebrew/settings/ThemeDeck/tracks.json")
    try:
        with open(p, encoding="utf-8") as f:
            d = json.load(f)
        return {k: v for k, v in d.items() if k.isdigit() and isinstance(v, dict) and os.path.isfile(v.get("path", ""))}
    except Exception:
        return {}


def _title(path):
    n = os.path.splitext(os.path.basename(path))[0]
    import re
    n = re.sub(r"\s*\[[A-Za-z0-9_-]{8,}\]$", "", n)  # identifiant YouTube en fin de nom
    return n.replace("_", " ").strip()


# Nom affiché d'un morceau : celui écrit par le joueur, sinon celui du fichier.
def _track_name(t):
    return t.get("name") or t.get("title") or _title(t.get("path", ""))


# Vidéo YouTube d'où vient le morceau : son identifiant est resté dans le nom du fichier.
def _track_video(path):
    import re
    m = re.search(r"\[([A-Za-z0-9_-]{11})\]\.[a-z0-9]+$", os.path.basename(path), re.I)
    return m.group(1) if m else ""


# ---------- YouTube (yt-dlp) ----------
# Kumo utilise sa propre copie de yt-dlp (fichier unique officiel, lancé par le python3 du système) ;
# à défaut, celle de ThemeDeck ou du système. YouTube exige un moteur JavaScript (Deno, Node ou Bun).
YTDLP_URL = "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp"
DENO_URL = "https://github.com/denoland/deno/releases/latest/download/deno-x86_64-unknown-linux-gnu.zip"
YTDLP_SUMS = "https://github.com/yt-dlp/yt-dlp/releases/latest/download/SHA2-256SUMS"


def _sha_ok(data, sums_url, name):
    """Le fichier a-t-il l'empreinte sha256 publiée (ligne « empreinte  nom » du fichier d'empreintes) ?"""
    import hashlib
    sums, _ = _http(sums_url, None, 256 * 1024)
    want = next((ln.split()[0].lower() for ln in sums.decode("utf-8", "replace").splitlines()
                 if len(ln.split()) >= 2 and ln.split()[-1].lstrip("*") == name), "")
    return bool(want) and hashlib.sha256(data).hexdigest() == want
THEMEDECK = os.path.expanduser("~/homebrew/settings/ThemeDeck")


def _yt_dir():
    base = getattr(decky, "DECKY_PLUGIN_RUNTIME_DIR", None) or os.path.expanduser("~/homebrew/data/Kumo")
    d = os.path.join(base, "yt")
    os.makedirs(d, exist_ok=True)
    return d


def _clean_env():
    env = os.environ.copy()
    for k in ("LD_LIBRARY_PATH", "PYTHONHOME", "PYTHONPATH"):
        env.pop(k, None)
    return env


def _python():
    for p in ("/usr/bin/python3", shutil.which("python3") or ""):
        if p and os.path.exists(p):
            return p
    return None


def _yt_tool():
    """(commande, environnement, origine) ou None."""
    env = _clean_env()
    py = _python()
    own = os.path.join(_yt_dir(), "yt-dlp")
    if py and os.path.isfile(own):
        return [py, own], env, "kumo"
    for sp in glob.glob(os.path.join(THEMEDECK, "ytvenv", "lib", "python3*", "site-packages")):
        if py and os.path.isdir(os.path.join(sp, "yt_dlp")):
            env2 = dict(env, PYTHONPATH=sp)
            return [py, "-m", "yt_dlp"], env2, "themedeck"
    sysbin = shutil.which("yt-dlp")
    if sysbin:
        return [sysbin], env, "système"
    return None


def _js_runtime():
    for path, kind in ((os.path.join(_yt_dir(), "deno"), "deno"), (os.path.join(THEMEDECK, "deno", "bin", "deno"), "deno")):
        if os.path.isfile(path) and os.access(path, os.X_OK):
            return f"{kind}:{path}"
    for kind in ("deno", "node", "bun"):
        p = shutil.which(kind)
        if p:
            return f"{kind}:{p}"
    return None


async def _run(cmd, env, timeout):
    proc = await asyncio.create_subprocess_exec(*cmd, env=env, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE)
    try:
        out, err = await asyncio.wait_for(proc.communicate(), timeout)
    except (asyncio.TimeoutError, asyncio.CancelledError):
        try:
            proc.kill()
            await proc.wait()
        except ProcessLookupError:
            pass
        raise
    return proc.returncode, out.decode("utf-8", "replace"), err.decode("utf-8", "replace")


YT_FRESH = 7 * 24 * 3600  # la copie de Kumo est comparée à la dernière version publiée une fois par semaine
YT_RETRY = 6 * 3600       # et au plus toutes les 6 heures quand YouTube échoue
_yt_state = {"tried": 0.0, "busy": 0, "lock": None}


def _yt_update(own):
    """Met à jour la copie de yt-dlp de Kumo si une autre version est publiée (empreinte vérifiée), ou l'installe si elle
    manque. True si remplacée."""
    import hashlib
    sums, _ = _http(YTDLP_SUMS, None, 1024 * 1024)
    want = next((l.split()[0].lower() for l in sums.decode("utf-8", "replace").splitlines() if len(l.split()) == 2 and l.split()[1].lstrip("*") == "yt-dlp"), "")
    if not re.fullmatch(r"[0-9a-f]{64}", want):
        raise ValueError("empreinte introuvable")
    if os.path.isfile(own):
        with open(own, "rb") as f:
            if hashlib.sha256(f.read()).hexdigest() == want:
                os.utime(own)  # date de la dernière vérification
                return False
    data, _ = _http(YTDLP_URL, None, 60 * 1024 * 1024)
    if hashlib.sha256(data).hexdigest() != want:
        raise ValueError("empreinte différente")
    with open(own + ".tmp", "wb") as f:
        f.write(data)
    os.replace(own + ".tmp", own)
    return True


async def _yt_fresh(failed=False):
    """YouTube change souvent : un yt-dlp ancien finit par ne plus rien trouver. Ne touche que la copie de Kumo, jamais
    pendant qu'elle sert, et n'empêche jamais la recherche (hors ligne : on garde la version en place). La copie d'un
    autre plugin (ThemeDeck), que plus rien ne met à jour, est relayée par celle de Kumo au premier échec."""
    own = os.path.join(_yt_dir(), "yt-dlp")
    mine = os.path.isfile(own)
    if not _python() or not (mine or failed):
        return False
    if not _yt_state["lock"]:
        _yt_state["lock"] = asyncio.Lock()
    async with _yt_state["lock"]:
        now = time.time()
        if _yt_state["busy"] or now - _yt_state["tried"] < YT_RETRY or (not failed and now - os.path.getmtime(own) < YT_FRESH):
            return False
        _yt_state["tried"] = now
        try:
            new = await asyncio.wait_for(_bg(_yt_update, own), 45)
            if new:
                decky.logger.info("yt-dlp mis à jour" if mine else "yt-dlp de Kumo installé")
            return new
        except Exception as e:
            decky.logger.warning(f"mise à jour de yt-dlp : {type(e).__name__}")
            return False


async def _yt_run(args, timeout):
    """Lance yt-dlp ; en cas d'échec, une seconde chance s'il vient d'être mis à jour. None sans outil."""
    await _yt_fresh()
    for attempt in (0, 1):
        base = _yt_base()
        if not base:
            return None
        cmd, env = base
        _yt_state["busy"] += 1
        try:
            res = await _run(cmd + args, env, timeout)
        finally:
            _yt_state["busy"] -= 1
        if res[0] == 0 or attempt or not await _yt_fresh(failed=True):
            return res


# YouTube refuse (403) à peu près quatre adresses sur dix (mesuré le 02/01/2027). Celles de « visionos » arrivent deux fois
# plus vite et laissent toujours passer le premier Mo ; celles par défaut (avec Deno) sont refusées en entier. Une nouvelle
# demande donne une autre adresse : on alterne les deux, la rapide d'abord.
YT_TRIES = 5
YT_FAST = ["--extractor-args", "youtube:player_client=visionos"]
YT_CLIP = 1000000


def _yt_get(url, span, limit):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA, "Range": f"bytes={span}"}), timeout=8, context=SSL_CTX) as r:
        return r.read(limit)


def _yt_trim(b):
    """Début de m4a coupé net : seulement des morceaux entiers (un « moof » va avec le « mdat » qui le suit)."""
    at = end = 0
    while at + 8 <= len(b):
        size, kind = int.from_bytes(b[at:at + 4], "big"), b[at + 4:at + 8]
        if size < 8 or at + size > len(b):
            break
        at += size
        if kind != b"moof":
            end = at
    return b[:end]


def _yt_clip(url):
    """None si l'adresse se lit en entier, sinon sa première minute (m4a), vide si tout est refusé. Panne : None, le
    lecteur dira s'il échoue."""
    try:
        _yt_get(url, "0-", 1)
        return None
    except urllib.error.HTTPError:
        try:
            return _yt_trim(_yt_get(url, f"0-{YT_CLIP - 1}", YT_CLIP))
        except Exception:
            return b""
    except Exception:
        return None


def _yt_base():
    tool = _yt_tool()
    if not tool:
        return None
    cmd, env, _ = tool
    js = _js_runtime()
    return cmd + ["--ignore-config", "--no-warnings", "--no-playlist"] + (["--js-runtimes", js] if js else []), env


# ---------- Durée de vie : IGDB (base de jeux de Twitch) ----------
# HowLongToBeat répond depuis le 25/12/2026 par une vérification anti-robots : remplacé par les durées d'IGDB
# (« game_time_to_beats » : en ligne droite, normal, à 100 %, moyennes des joueurs). Clés d'une application
# Twitch de Kumo, chiffrées dans le zip comme celles de ScreenScraper (tools/igdb-dev.sh).
IGDB_API = "https://api.igdb.com/v4/"
LIFE_TTL = 30 * 24 * 3600
LIFE_MAX = 3000  # jeux gardés en cache au plus
# Machines (noms des dossiers EmuDeck, comme SS_SYSTEMS) → plateformes IGDB.
IGDB_PLATFORMS = {
    "nes": [18, 99], "snes": [19, 58], "n64": [4], "gc": [21], "wii": [5], "wiiu": [41], "switch": [130], "gb": [33], "gbc": [22],
    "gba": [24], "nds": [20], "n3ds": [37], "virtualboy": [87], "megadrive": [29], "mastersystem": [64], "gamegear": [35],
    "megacd": [78], "sega32x": [30], "saturn": [32], "dreamcast": [23], "psx": [7], "ps2": [8], "ps3": [9], "ps4": [48],
    "psp": [38], "psvita": [46], "xboxog": [11], "xbox360": [12], "pcengine": [86, 150], "neogeo": [80, 79], "ngp": [119, 120],
    "atari": [59], "jaguar": [62], "lynx": [61], "threedo": [50], "wonderswan": [57, 123], "colecovision": [68],
    "intellivision": [67], "vectrex": [70], "msx": [27, 53], "amiga": [16], "amstradcpc": [25], "commodore": [15],
    "zxspectrum": [26], "atarist": [63], "dos": [13], "scummvm": [6, 13], "arcade": [52], "capcom": [52], "segaarcade": [52],
    "doom": [13, 6], "quake": [13, 6], "cavestory": [6], "cdi": [117], "x68000": [121], "x1": [77], "pc98": [149], "pc88": [125], "fmtowns": [118], "pcfx": [274],
    "odyssey2": [133], "channelf": [127], "bbcmicro": [69, 134], "trs80": [126], "coco": [151], "ti99": [129], "dragon32": [153], "vsmile": [439],
    "flash": [82], "j2me": [55], "ngage": [42], "arduboy": [438], "uzebox": [504], "megaduck": [408], "supervision": [415], "gamecom": [379],
    "astrocde": [91], "arcadia": [473], "palm": [417], "windows": [6],
}
_igdb = {"token": None, "until": 0.0, "last": 0.0, "down": 0.0}  # down : fin de la pause (horloge monotone)
_igdb_lock = threading.Lock()
_igdb_dev_cache = []


# Caches JSON : gardés en mémoire tant que le fichier ne change pas (ils étaient relus en entier plusieurs fois
# par fiche), et un verrou par fichier pour que deux écritures en même temps ne perdent pas d'entrée.
_json_mem = {}
_json_locks = {}
_json_guard = threading.Lock()


def _json_lock(name):
    with _json_guard:
        return _json_locks.setdefault(name, threading.Lock())


def _json_file(name):
    p = os.path.join(os.path.dirname(_settings_path()), name)
    try:
        st = os.stat(p)
        sig = (st.st_mtime_ns, st.st_size)
        hit = _json_mem.get(name)
        if hit and hit[0] == sig:
            return hit[1]
        with open(p, encoding="utf-8") as f:
            data = json.load(f)
        _json_mem[name] = (sig, data)
        return data
    except Exception:
        return {}


# Petit cache à part (une entrée par jeu), limité aux plus récentes.
def _json_store(name, key, value, cap):
    with _json_lock(name):
        cache = dict(_json_file(name))
        cache[key] = value
        if len(cache) > cap:
            # Les choix faits à la main (« Pas le bon jeu ? ») ne sont jamais effacés par ce ménage.
            cache = dict(sorted(cache.items(), key=lambda kv: (bool(kv[1].get("manual")), kv[1].get("at", 0)))[-cap:])
        p = os.path.join(os.path.dirname(_settings_path()), name)
        _write_json(p, cache)
        try:
            st = os.stat(p)
            _json_mem[name] = ((st.st_mtime_ns, st.st_size), cache)
        except Exception:
            _json_mem.pop(name, None)


def _json_delete(name, key):
    with _json_lock(name):
        cache = dict(_json_file(name))
        if key in cache:
            cache.pop(key, None)
            p = os.path.join(os.path.dirname(_settings_path()), name)
            _write_json(p, cache)
            try:
                st = os.stat(p)
                _json_mem[name] = ((st.st_mtime_ns, st.st_size), cache)
            except Exception:
                _json_mem.pop(name, None)


_PDB_GATE = None


def _pdb_gate():
    # Trois recherches à la fois au plus : la bibliothèque demande les notes de toutes les jaquettes visibles.
    global _PDB_GATE
    if _PDB_GATE is None:
        _PDB_GATE = asyncio.Semaphore(3)
    return _PDB_GATE


def _plain(s):
    import unicodedata, re
    s = unicodedata.normalize("NFKD", re.sub(r"[™®©]", "", s or "")).encode("ascii", "ignore").decode()
    # L'apostrophe disparaît sans couper le mot : « Shredder's » = « Shredders » (noms de raccourcis sans ponctuation).
    s = re.sub(r"['’`]", "", s)
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


_LINKS = frozenset("and of the a an in to for with vs et de du des la le les un une en und der die das y el los il e".split())


def _name_tails(name):
    """Le nom, puis le même sans 1 à 3 mots à la fin (nom d'un contenu additionnel ou d'une édition ajouté au
    raccourci : « … Shredders Revenge Radical Reptiles »). Il reste au moins 3 mots, et on ne coupe jamais un
    numéro (« Hades II » n'est pas « Hades »)."""
    words = _title_from_rom(name).split()
    out = [" ".join(words)]
    for k in range(1, 4):
        head, cut = words[:-k], words[-k:]
        if len(head) < 3 or re.fullmatch(r"\d+|[ivx]+", _plain(cut[0]) or "x"):
            break
        if _plain(head[-1]) in _LINKS:
            continue  # « Dungeons of Infinity and » : aucun jeu ne s'appelle ainsi, une recherche pour rien
        out.append(" ".join(head).rstrip(" :-–"))
    return out


# Numéro Steam d'un jeu à partir de son nom : le nom du jeu Steam doit correspondre au titre cherché
# (exact, puis souple/édition, puis éventuellement sous-titre). Les mots de DLC en fin de raccourci
# ne sont coupés qu'en dernier recours pour un jeu PC hors Steam.
def _steam_id_by_name(name, allow_tails=True, allow_sub=True):
    clean = _title_from_rom(name)
    base = _strip_edition(clean)
    cands = [clean]
    if _title_key(base) and _title_key(base) != _title_key(clean):
        cands.append(base)
    if allow_tails:
        seen = {_title_key(x) for x in cands}
        for t in _name_tails(clean)[1:]:
            if _title_key(t) not in seen:
                seen.add(_title_key(t))
                cands.append(t)
    max_rank = 3 if allow_sub else 2
    for n in cands:
        if not _title_key(n):
            continue
        url = "https://store.steampowered.com/api/storesearch/?" + urllib.parse.urlencode({"term": n, "cc": "FR", "l": "french"})
        data, _ = _http(url, None, 512 * 1024)
        items = json.loads(data.decode("utf-8")).get("items") or []
        best = None  # (rank, id)
        for it in items:
            r = _match_rank(it.get("name", ""), n)
            if r and r <= max_rank and (best is None or r < best[0]):
                best = (r, str(int(it["id"])))
                if r == 1:
                    break
        if best:
            return best[1]
    return None


def _clean_text(s, limit=600):
    import html as _h
    import re
    s = _h.unescape(re.sub(r"<[^>]+>", " ", s or ""))
    return re.sub(r"\s+", " ", s).strip()[:limit]


# --- Fichier d'un jeu émulé ---
# Le fichier du jeu est le chemin entre guillemets des options de lancement (« -e "/…/roms/gc/jeu.rvz" »).
_LAUNCHER_EXT = (".sh", ".appimage", ".exe", ".py", ".desktop", ".so", ".cfg", ".opt")  # .so : cœur RetroArch, .cfg : ses réglages


def _rom_path(opts):
    import re
    for a, b in re.findall(r'"(/[^"]+)"|\'(/[^\']+)\'', opts or ""):
        p = a or b
        low = p.lower()
        if low.endswith(_LAUNCHER_EXT) or "/tools/launchers/" in low:
            continue
        if "/roms/" in low or os.path.splitext(low)[1]:
            return p
    return None


# Le fichier manque : le même nom (ou le même nom avec une autre extension, .iso devenu .rvz…) plus bas
# dans le dossier de la console (roms/<console>), par exemple après un rangement dans un sous-dossier.
def _rom_search(path):
    import re
    m = re.match(r"(.*/roms/[^/]+)/", path)
    root = m.group(1) if m else os.path.dirname(path)
    if not os.path.isdir(root):
        return None
    name = os.path.basename(path)
    stem = os.path.splitext(name)[0].lower()
    same_stem = None
    seen = 0
    for d, dirs, files in os.walk(root):
        if d[len(root):].count("/") >= 3:
            dirs[:] = []
        for f in files:
            seen += 1
            if f == name:
                return os.path.join(d, f)
            if same_stem is None and os.path.splitext(f)[0].lower() == stem and not f.lower().endswith((".txt", ".xml", ".png", ".jpg")):
                same_stem = os.path.join(d, f)
        if seen > 30000:
            break
    return same_stem


_file_pending = {}


def _file_check(opts):
    p = _rom_path(opts)
    if not p:
        return {"ok": True}
    if os.path.exists(p):
        return {"ok": True, "path": p}
    return {"ok": False, "path": p, "found": _rom_search(p)}


def _file_link(old, new):
    """Crée le lien old → new (même console, à l'intérieur de roms/). Renvoie (lien, cible) ou None si refusé."""
    old_dir = os.path.realpath(os.path.dirname(old))
    old_name = os.path.basename(old)
    new_real = os.path.realpath(new)
    if not old_name or old_name in (".", "..") or os.sep in old_name:
        return None
    old_real = os.path.join(old_dir, old_name)
    if not (_in_home(old_dir) and _in_home(new_real)):
        return None
    m1 = re.search(r"/roms/([^/]+)/", (old_dir + "/").lower())
    m2 = re.search(r"/roms/([^/]+)/", new_real.lower())
    if not (m1 and m2 and m1.group(1) == m2.group(1)):
        return None
    if os.path.lexists(old_real) or not os.path.isfile(new_real):
        return None
    os.symlink(os.path.relpath(new_real, old_dir), old_real)
    return old_real, new_real


def _local_image(src):
    """Image choisie sur le Deck ou le NAS : (données, extension), ou None si elle est refusée."""
    path = os.path.realpath(os.path.expanduser(src))
    ext = os.path.splitext(path)[1].lower().lstrip(".")
    if not _in_home(path) or ext not in ("png", "jpg", "jpeg") or os.path.getsize(path) > MAX_IMAGE:
        return None
    with open(path, "rb") as f:
        return f.read(), "png" if ext == "png" else "jpg"


def _game_title(name):
    """Nom comparable : sans (région), [version], ni marques."""
    import re
    return _plain(re.sub(r"[\(\[][^\)\]]*[\)\]]", " ", name or ""))


# Nom comparable avec Wikipédia : chiffres romains en chiffres (God of War III = God of War 3).
_ROMAN = {"ii": "2", "iii": "3", "iv": "4", "v": "5", "vi": "6", "vii": "7", "viii": "8", "ix": "9", "x": "10"}


def _title_key(name):
    return " ".join(_ROMAN.get(w, w) for w in _game_title(name).split())


def _loose_key(name):
    """Titre comparé à un « s » près par mot et sans espaces : « Darwin Paradox » = « Darwin's Paradox! »,
    « Rock 'n' Roll » = « Rock'n'Roll », « Shredders » = « Shredder's »."""
    return "".join(w[:-1] if len(w) > 3 and w.endswith("s") else w for w in _title_key(name).split())


_EDITION_RE = re.compile(
    r"\b(the game|remastered|remaster|hd remaster|hd|definitive edition|deluxe edition|complete edition|"
    r"enhanced edition|anniversary edition|special edition|ultimate edition|director'?s cut|"
    r"game of the year( edition)?|goty( edition)?|recomp|intergrade)\b",
    re.I,
)
_LEAD_ART_RE = re.compile(rf"^(?:{_ARTICLES})\s+", re.I)


def _strip_edition(name):
    s = _EDITION_RE.sub(" ", name or "")
    return re.sub(r"\s+", " ", s).strip(" :-–—")


def _no_article(key):
    return _LEAD_ART_RE.sub("", key or "").strip()


def _title_nums(name):
    """Numéros d'épisode du titre (chiffres romains déjà convertis par _title_key) :
    empêche « Mario Kart Arcade GP » de prendre « Mario Kart Arcade GP 2 »."""
    return tuple(w for w in _title_key(name).split() if w.isdigit())


def _sub_match(found, want):
    """Le titre trouvé, sans son sous-titre, est le nom cherché (« OutRun 2006: Coast 2 Coast » pour « OutRun 2006 ») ;
    jamais si le nom cherché a déjà son propre sous-titre, ni sur un seul mot (« Batman » ≠ « Batman: Arkham Asylum »)."""
    if re.search(r":|\s[-–—]\s", want or ""):
        return False
    main = re.split(r"\s*(?::|\s[-–—]\s?)\s*", found or "", maxsplit=1)[0]
    if main == (found or "") or len(_title_key(want).split()) < 2:
        return False
    if _title_nums(main) != _title_nums(want):
        return False
    return _loose_key(_no_article(_title_key(main))) == _loose_key(_no_article(_title_key(want)))


def _match_rank(found, want):
    """Qualité d'une correspondance de titre (1 = exact, 2 = article/édition/souple, 3 = sous-titre sûr, 0 = différent)."""
    fk, wk = _title_key(found), _title_key(want)
    if not fk or not wk:
        return 0
    if fk == wk:
        return 1
    fa, wa = _no_article(fk), _no_article(wk)
    fe, we = _title_key(_strip_edition(found)), _title_key(_strip_edition(want))
    if (fa and wa and fa == wa) or (fe and we and (fe == we or _no_article(fe) == _no_article(we))):
        return 2
    if _loose_key(found) == _loose_key(want):
        return 2
    if (fa and wa and _loose_key(fa) == _loose_key(wa)) or (fe and we and _loose_key(fe) == _loose_key(we)):
        return 2
    if _sub_match(found, want):
        return 3
    return 0


_LIFE_EDITION_WORDS = {
    "plus", "hd", "uhd", "remastered", "remaster", "remake", "definitive", "deluxe", "complete",
    "enhanced", "anniversary", "goty", "special", "ultimate", "royal", "golden", "directors",
    "cut", "edition", "version", "recomp", "redux", "reloaded", "international", "extended",
    "expanded", "final", "mix", "portable", "classic", "the",
}


def _life_rank(found, want):
    """Rang pour la durée de vie IGDB : autorise aussi les rééditions du même jeu (Persona 5 ↔ Royal,
    Mario Kart 8 ↔ Deluxe, DX ↔ DX+), mais rejette les suites numérotées (GP ≠ GP 2) et autres épisodes."""
    r = _match_rank(found, want)
    if r:
        return r
    clean_w = _title_from_rom(want)
    if _title_nums(found) != _title_nums(clean_w):
        return 0
    f_plus = re.sub(r"\+", " plus ", found or "")
    w_plus = re.sub(r"\+", " plus ", clean_w or "")
    fw = set(_title_key(f_plus).split())
    ww = set(_title_key(w_plus).split())
    if len(ww) < 2 or not fw:
        return 0
    diff = fw ^ ww
    if diff and diff <= _LIFE_EDITION_WORDS:
        return 4
    return 0


def _about_primary_names(name):
    """Noms prioritaires : titre nettoyé du ROM, puis sans mention d'édition (Remastered, HD…), puis brut si différent."""
    clean = _title_from_rom(name)
    out = []
    for cand in (clean, _strip_edition(clean), name):
        if _title_key(cand) and _title_key(cand) not in {_title_key(o) for o in out}:
            out.append(cand)
    return out


# Régions ScreenScraper à préférer pour la date de sortie, selon la langue choisie.
SS_REGION_ORDER = {"fr": ["fr", "eu"], "de": ["de", "eu"], "es": ["sp", "es", "eu"], "it": ["it", "eu"], "pt": ["pt", "eu", "br"],
                   "nl": ["nl", "eu"], "ja": ["jp"], "en": ["us", "uk", "eu"]}
STEAM_L = {"fr": "french", "en": "english", "de": "german", "es": "spanish", "it": "italian", "pt": "portuguese", "nl": "dutch", "ja": "japanese"}
WIKI_HINT = {"fr": " jeu vidéo", "en": " video game", "de": " Computerspiel", "es": " videojuego", "it": " videogioco", "pt": " jogo eletrônico",
             "nl": " computerspel", "ja": " ゲーム"}
WIKI_PAREN = {"fr": "jeu vidéo", "en": "video game", "de": "Computerspiel", "es": "videojuego", "it": "videogioco", "pt": "jogo eletrônico",
              "nl": "computerspel", "ja": "ゲーム"}
WIKI_WORDS = {
    "fr": ("jeu vidéo", "jeux vidéo", "jeu d'arcade", "jeu de course", "jeu de combat", "jeu de rôle",
           "jeu d'action", "jeu d'aventure", "jeu de plate-forme", "jeu de plates-formes", "jeu de tir",
           "jeu de sport", "jeu de réflexion", "jeu de stratégie", "jeu de simulation", "jeu musical",
           "borne d'arcade", "console de jeux", "développé par", "édité par"),
    "en": ("video game", "arcade game", "racing game", "fighting game", "role-playing game", "platform game",
           "platformer", "action-adventure", "shooter game", "first-person shooter", "third-person shooter",
           "beat 'em up", "shoot 'em up", "puzzle game", "strategy game", "simulation game", "sports game",
           "rhythm game", "arcade cabinet", "developed by", "published by"),
    "de": ("computerspiel", "videospiel", "arcade-spiel", "rennspiel", "rollenspiel", "entwickelt von"),
    "es": ("videojuego", "juego de arcade", "juego de carreras", "juego de lucha", "desarrollado por", "publicado por"),
    "it": ("videogioco", "gioco arcade", "gioco di corse", "sviluppato da", "pubblicato da"),
    "pt": ("jogo eletrônico", "jogo de vídeo", "videojogo", "jogo de arcade", "desenvolvido por", "publicado por"),
    "nl": ("computerspel", "videospel", "arcadespel", "ontwikkeld door", "uitgegeven door"),
    "ja": ("ゲーム", "アーケード", "コンピュータゲーム", "ビデオゲーム"),
}
_WIKI_GAME_PAREN = re.compile(r"jeu vid|video ?game|computerspiel|videojuego|videogioco|jogo eletr|ゲーム", re.I)
_WIKI_BAD_PAREN = re.compile(
    r"\b(film|movie|série télévisée|television|tv series|anime|manga|bande dessinée|comics?|roman|novel|book|livre|"
    r"album|soundtrack|bande originale|chanson|song|personnage|character|homonymie|disambiguation|série|series|"
    r"franchise|console|hardware|entreprise|company|studio|société|person|actor|musician|band)\b",
    re.I,
)
_WIKI_BAD_INTRO = re.compile(
    r"(est un film|est une série télévisée|est une série de jeux|est un personnage|est un roman|est une bande dessinée|"
    r"est un album|est une chanson|peut désigner|page d'homonymie|"
    r"is a (?:\d{4} )?(?:[\w-]+\s+){0,3}(?:film|movie|television series|tv series|anime|manga|novel|comic|album|song)|"
    r"is a fictional character|is a video game series|may refer to)",
    re.I,
)


def _wiki_bad_paren(title):
    m = re.search(r"\(([^)]+)\)\s*$", title or "")
    if not m:
        return False
    p = m.group(1)
    if _WIKI_GAME_PAREN.search(p):
        return False
    return bool(_WIKI_BAD_PAREN.search(p))


def _wiki_is_game(wl, text, desc=""):
    if not text:
        return False
    # Vérifie que la définition (avant « adapté de / based on ») ne décrit pas un film, une série ou un personnage.
    head = re.split(r"[.;]|based on|adapté|inspiré|tiré de", text[:220], maxsplit=1, flags=re.I)[0]
    if _WIKI_BAD_INTRO.search(f"{desc} {head}"):
        return False
    lead = f"{desc} {text[:360]}".lower()
    words = WIKI_WORDS.get(wl, ()) + WIKI_WORDS["en"]
    return any(w in lead for w in words)


def _box_dir():
    base = getattr(decky, "DECKY_PLUGIN_RUNTIME_DIR", None) or os.path.expanduser("~/homebrew/data/Kumo")
    d = os.path.join(base, "boxes")
    os.makedirs(d, exist_ok=True)
    return d


def _ss_box(console, rom, name, lang):
    import hashlib
    game = _ss_game(console, rom, name)
    if not game:
        return {}
    meds = game.get("medias") or []
    have = {}
    for m in meds:
        if m["type"] in ("box-2D", "box-2D-side"):
            have.setdefault(m["region"], {})[m["type"]] = m
    # Région de la langue choisie, puis monde, Europe, USA, Japon, puis n'importe laquelle ; la face et la tranche
    # doivent venir de la même région (sinon la tranche ne va pas avec la jaquette).
    regions = list(dict.fromkeys(SS_REGION_ORDER.get(lang, []) + ["wor", "eu", "us", "jp", ""] + sorted(have)))
    region = next((r for r in regions if len(have.get(r, {})) == 2), None)
    if region is None:
        return {}
    tag = hashlib.sha1(f"{SS_SYSTEMS[console]}|{rom}|{name}|{region}".encode()).hexdigest()[:16]
    out = {"region": region}
    for t, k in (("box-2D", "front"), ("box-2D-side", "side")):
        p = os.path.join(_box_dir(), f"{tag}-{k}.png")
        if not (os.path.isfile(p) and time.time() - os.path.getmtime(p) < SS_TTL):
            m = have[region][t]
            data = _ss_fetch(_ss_media_url(m["ep"], m["q"], {"maxheight": 900}))
            if not data[:4] == b"\x89PNG" and not data[:3] == b"\xff\xd8\xff":
                return {}
            with open(p + ".tmp", "wb") as f:
                f.write(data)
            os.replace(p + ".tmp", p)
        with open(p, "rb") as f:
            raw = f.read()
        mime = "image/png" if raw[:4] == b"\x89PNG" else "image/jpeg"
        out[k] = f"data:{mime};base64," + base64.b64encode(raw).decode("ascii")
    return out


# Sources qui n'ont pas répondu pendant une recherche « À propos » (une recherche = un fil).
_fails = threading.local()
RETRY_NET = 3600  # résultat obtenu pendant une panne de réseau : redemandé au bout d'une heure


def _failed():
    _fails.n = getattr(_fails, "n", 0) + 1


def _keep_for(c, ok, ttl):
    """Durée de vie d'une entrée de cache : ttl si elle est complète, un jour si rien n'a été trouvé, une heure après une panne."""
    return RETRY_NET if c.get("retry") == "net" else ttl if ok and not c.get("retry") else 24 * 3600


def _steam_about_by_name(name, lang, allow_tails=True, allow_sub=True, sid=0):
    """sid : numéro Steam déjà connu (lien Unifideck) ; sinon recherche par le nom."""
    try:
        sid = str(int(sid)) if sid else _steam_id_by_name(name, allow_tails=allow_tails, allow_sub=allow_sub)
    except Exception:
        _failed()
        return None
    if not sid:
        return None
    st_lang = STEAM_L.get(lang, "english")
    for try_l in dict.fromkeys([st_lang, "english"]):
        try:
            url = f"https://store.steampowered.com/api/appdetails?appids={sid}&l={try_l}&filters=basic,metacritic,categories,genres"
            data, _ = _http(url, None, 4 * 1024 * 1024)
            d = (json.loads(data).get(sid) or {}).get("data") or {}
            # Raccourci nommé comme un contenu additionnel (« … Radical Reptiles ») : la fiche du jeu de base.
            full = str((d.get("fullgame") or {}).get("appid") or "")
            if d.get("type") == "dlc" and full.isdigit():
                sid = full
                url = f"https://store.steampowered.com/api/appdetails?appids={sid}&l={try_l}&filters=basic,metacritic,categories,genres"
                data, _ = _http(url, None, 4 * 1024 * 1024)
                d = (json.loads(data).get(sid) or {}).get("data") or {}
            text = _clean_text(d.get("short_description"))
            if text:
                return {"src": "steam", "sid": int(sid), "text": text, "meta": int((d.get("metacritic") or {}).get("score") or 0),
                        "cats": [int(x.get("id")) for x in (d.get("categories") or []) if str(x.get("id", "")).isdigit()],
                        "genres": [{"id": int(x.get("id")), "name": str(x.get("description", ""))} for x in (d.get("genres") or []) if str(x.get("id", "")).isdigit()]}
        except Exception:
            _failed()
            break
    return None


_wiki_wait = [0.0]  # heure jusqu'à laquelle Wikipédia demande d'attendre


# Wikipédia accepte une dizaine de demandes par minute (mesuré le 02/01/2027), puis demande d'attendre la minute suivante.
WIKI_PATIENCE = 65  # secondes de pause acceptées en tout pour un « À propos » automatique
_wiki_patient = threading.Semaphore(3)  # au plus trois recherches en attente : les autres fils restent libres


def _wiki_api(wl, params):
    """Comme _wiki_ask ; pendant un « À propos » automatique (_fails.patience), la pause demandée par Wikipédia est
    attendue puis la demande refaite, au lieu d'annoncer une panne de connexion."""
    while True:
        try:
            return _wiki_ask(wl, params)
        except Exception as e:
            wait = 2.0 if "too-busy" in str(e) else _wiki_wait[0] - time.time() + 0.5
            left = getattr(_fails, "patience", 0)
            if not 0.5 < wait <= left:
                raise
            _fails.patience = left - wait
            time.sleep(wait)


def _wiki_ask(wl, params):
    """Demande à Wikipédia. Trop de demandes (429) : plus aucune jusqu'à l'heure indiquée, au lieu d'insister ;
    plus de réponse du tout : une pause aussi."""
    if time.time() < _wiki_wait[0]:
        raise SSError("pause demandée par Wikipédia")
    url = f"https://{wl}.wikipedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "format": "json", **params})
    try:
        r = json.loads(_http(url, None, 512 * 1024, timeout=QUICK)[0])
        if r.get("error"):  # refus dans une réponse « réussie » (serveur occupé…)
            raise SSError(f"Wikipédia : {str(r['error'].get('code'))[:60]}")
        return r.get("query") or {}
    except urllib.error.HTTPError as e:
        if e.code == 429:
            wait = str((e.headers or {}).get("Retry-After") or "")
            _wiki_wait[0] = time.time() + (min(120, int(wait)) if wait.isdigit() else 15)
        raise
    except OSError as e:
        if _mute(e):
            _wiki_wait[0] = time.time() + QUIET
        raise


def _wiki_pages(wl, titles):
    """Articles demandés (début du texte, description) et redirections suivies {titre final: [titres demandés]}."""
    qy = _wiki_api(wl, {"prop": "extracts|description", "exintro": 1, "explaintext": 1, "exsentences": 4,
                        "titles": "|".join(titles), "redirects": 1})
    redirs = {}
    for rd in qy.get("redirects") or []:
        redirs.setdefault(rd.get("to", ""), []).append(rd.get("from", ""))
    return list((qy.get("pages") or {}).values()), redirs


def _wiki_url(wl, title):
    return f"https://{wl}.wikipedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"))


def _wiki_candidates(wl, query):
    """Recherche à la main : les articles de jeux trouvés, dans l'ordre de la recherche (le joueur choisit), en une seule
    demande. Studios, listes par année… : écartés s'ils n'ont pas tous les mots cherchés, sauf s'il ne reste rien d'autre."""
    qy = _wiki_api(wl, {"generator": "search", "gsrsearch": query + WIKI_HINT.get(wl, " video game"), "gsrlimit": 8,
                        "prop": "extracts|description", "exintro": 1, "explaintext": 1, "exsentences": 4, "exlimit": 8})
    words = set(_title_key(query).split())
    out = []
    for page in (qy.get("pages") or {}).values():
        title = page.get("title") or ""
        text = _clean_text(page.get("extract"), 600)
        if not title or _wiki_bad_paren(title) or not _wiki_is_game(wl, text, page.get("description") or ""):
            continue
        near = words <= set(_title_key(re.sub(r"\s*\([^)]*\)\s*$", "", title)).split())
        out.append((not near, page.get("index") or 99, {"src": "wiki", "title": title, "text": text, "lang": wl, "url": _wiki_url(wl, title)}))
    out.sort(key=lambda x: x[:2])
    return [x for far, _, x in out if not far or out[0][0]]


def _wiki_fetch_extracts(wl, titles, target, max_rank=2):
    if not titles:
        return None
    pages, redirs = _wiki_pages(wl, titles[:4])
    best = None  # (rank, -is_game_paren, result)
    for page in pages:
        if "missing" in page or not page.get("title"):
            continue
        ptitle = page["title"]
        if _wiki_bad_paren(ptitle):
            continue
        ranks = [_match_rank(ptitle, target)] + [_match_rank(src_t, target) for src_t in redirs.get(ptitle, [])]
        ranks = [r for r in ranks if r and r <= max_rank]
        if not ranks:
            continue
        text = _clean_text(page.get("extract"), 600)
        if not _wiki_is_game(wl, text, page.get("description") or ""):
            continue
        gp = 1 if _WIKI_GAME_PAREN.search(ptitle) else 0
        cand = (min(ranks), -gp, {"src": "wiki", "text": text, "title": ptitle, "lang": wl,
                                  "url": _wiki_url(wl, ptitle)})
        if best is None or cand[:2] < best[:2]:
            best = cand
    return best[2] if best else None


def _wiki_about(name, order, allow_tails=False, console=""):
    primary = _about_primary_names(name)
    if not primary:
        return None
    clean = primary[0]
    tail_groups = [primary]
    if allow_tails:
        seen = {_title_key(x) for x in primary}
        tails = [t for t in _name_tails(clean)[1:] if _title_key(t) not in seen]
        if tails:
            tail_groups.append(tails)
    for wl in order:
        paren = WIKI_PAREN.get(wl, "video game")
        hint = WIKI_HINT.get(wl, " video game")
        for group in tail_groups:
            # 1. Accès direct par titre exact (+ variante « (jeu vidéo) ») : rapide et sans bruit de recherche.
            direct = []
            for n in group[:3]:
                for cand in (f"{n} ({paren})", n):
                    if cand not in direct:
                        direct.append(cand)
            try:
                hit = _wiki_fetch_extracts(wl, direct, group[0], max_rank=2)
                if hit:
                    return hit
            except Exception:
                _failed()
            # 2. Recherche classée : avec mot-clé « jeu vidéo », puis sans (certains articles disent « jeu d'arcade »).
            # Titre raccourci (mots de DLC enlevés) : accès direct seulement, sinon la limite de Wikipédia était dépassée.
            for n in group if group is primary else ():
                for sq in (n + hint, n):
                    try:
                        hits = _wiki_api(wl, {"list": "search", "srsearch": sq, "srlimit": 8, "srprop": "redirecttitle"}).get("search") or []
                    except Exception:
                        _failed()
                        continue
                    scored = []
                    for idx, h in enumerate(hits):
                        ht = h.get("title", "")
                        if not ht or _wiki_bad_paren(ht):
                            continue
                        rt = h.get("redirecttitle", "")
                        rs = [r for r in (_match_rank(ht, n), _match_rank(rt, n) if rt else 0) if r]
                        try:
                            if rs and min(rs) == 3 and _other_game((ht, rt), n, console):
                                continue  # article d'un autre jeu de la série
                        except Exception:
                            _failed()
                            continue
                        if rs:
                            scored.append((min(rs), idx, ht))
                    if not scored:
                        continue
                    scored.sort()
                    pick_titles = list(dict.fromkeys(x[2] for x in scored[:2]))
                    try:
                        hit = _wiki_fetch_extracts(wl, pick_titles, n, max_rank=3)
                        if hit:
                            return hit
                    except Exception:
                        _failed()
    return None


def _igdb_about(name, console=""):
    """Dernier recours : résumé IGDB (anglais) uniquement si le titre correspond exactement (rang 1 ou 2)."""
    if not _igdb_dev():
        return None
    for cand in _about_primary_names(name)[:2]:
        try:
            rows = _igdb_search(cand, console, "id,name,summary,url")
        except Exception:
            _failed()
            return None
        best = None  # (rank, row)
        for r in rows:
            if not r.get("summary"):
                continue
            rk = _match_rank(r.get("name", ""), cand)
            if rk in (1, 2) and (best is None or rk < best[0]):
                best = (rk, r)
                if rk == 1:
                    break
        if best:
            r = best[1]
            text = _clean_text(r.get("summary"), 600)
            if text:
                return {"src": "igdb", "text": text, "title": r.get("name", ""), "lang": "en", "url": r.get("url", "")}
    return None


def _game_about(name, lang, emulated, console="", rom="", sid=0):
    patient = _wiki_patient.acquire(blocking=False)
    _fails.n, _fails.patience = 0, WIKI_PATIENCE if patient else 0
    try:
        out = _game_about_find(name, lang, emulated, console, rom, sid)
    finally:
        _fails.patience = 0
        if patient:
            _wiki_patient.release()
    if not out.get("src") and (_fails.n or out.get("retry") == "net"):
        out["error"] = "net"  # rien trouvé, mais une source n'a pas répondu : ce n'est pas « aucune description »
    elif _fails.n:
        out["retry"] = "net"
    return out


def _game_about_find(name, lang, emulated, console="", rom="", sid=0):
    # « de|fr » : la langue choisie, puis l'anglais, puis celle de Steam.
    order = list(dict.fromkeys([lang.split("|")[0], "en"] + lang.split("|")[1:]))
    lang = order[0]
    # 1. Jeu PC hors Steam : Boutique Steam (numéro donné par Unifideck, sinon par le nom) → Wikipédia → IGDB.
    if not emulated:
        st = _steam_about_by_name(name, lang, allow_tails=True, allow_sub=True, sid=sid) if sid else None
        st = st or _steam_about_by_name(name, lang, allow_tails=True, allow_sub=True)
        if st:
            return st
        wk = _wiki_about(name, order, allow_tails=True)
        if wk:
            return wk
        ig = _igdb_about(name, "")
        if ig:
            return ig
        return {"src": ""}
    # 2. Jeu émulé : ScreenScraper (métadonnées conservées même si le résumé manque) → Wikipédia → Boutique Steam → IGDB.
    ss_meta = {}
    if console in SS_SYSTEMS and _ss_dev():
        try:
            game = _ss_game(console, rom, name)
            if game:
                dates = game.get("dates") or {}
                region = next((r for r in SS_REGION_ORDER.get(lang, []) + ["wor", "eu", "us", "jp"] if dates.get(r)), "")
                year = dates.get(region, "") or game.get("year", "")
                genre = next((gn.get(x) for gn in game.get("genres", [])[:1] for x in order + ["en"] if gn.get(x)), "")
                genre_en = next((gn.get("en") for gn in game.get("genres", [])[:1] if gn.get("en")), "")
                ss_meta = {"year": year, "year_region": region, "genre": genre or "", "genre_en": genre_en or "", "players": game.get("players", "")}
            for l in order:
                if game and game["syn"].get(l):
                    return {"src": "ss", "text": _clean_text(game["syn"][l], 1200), "lang": l, "title": game.get("name", ""), **ss_meta}
        except SSError as e:
            decky.logger.info(f"résumé ScreenScraper « {name} » : {e}")
            # Quota, réseau… : le résultat de secours n'est gardé qu'un jour, ScreenScraper sera redemandé.
            if str(e) not in ("notfound", "console"):
                ss_meta["retry"] = "net" if str(e) in ("net", "threads") else True
        except Exception as e:  # réponse inattendue : les autres sources sont essayées quand même
            decky.logger.warning(f"résumé ScreenScraper « {name} » : {type(e).__name__}")
            ss_meta["retry"] = "net"
    wk = _wiki_about(name, order, allow_tails=False, console=console)
    if wk:
        return {**ss_meta, **wk}
    st = _steam_about_by_name(name, lang, allow_tails=False, allow_sub=False)
    if st:
        return {**ss_meta, **st}
    ig = _igdb_about(name, console)
    if ig:
        return {**ss_meta, **ig}
    return {"src": "", **ss_meta}


def _about_search(query, lang, emulated, console=""):
    """Recherche manuelle « Pas le bon jeu ? » pour À propos : propose des candidats ScreenScraper, Wikipédia, Steam et IGDB."""
    q = _title_from_rom(str(query or "")).strip()[:120]
    if not q:
        return []
    order = list(dict.fromkeys([lang.split("|")[0], "en"] + lang.split("|")[1:]))
    primary = order[0]
    out = []
    seen = set()

    def add(item):
        k = (item.get("src"), (item.get("title") or "").lower(), item.get("lang") or "", item.get("sid") or 0)
        if k in seen or not item.get("text"):
            return
        seen.add(k)
        out.append(item)

    # Source en panne : notée dans le journal (type d'erreur seulement, jamais l'adresse), les autres continuent.
    tried, failed = set(), set()

    def fail(name, e):
        if str(e) != "notfound":
            failed.add(name)
            why = str(e) if isinstance(e, SSError) else f"HTTP {e.code}" if isinstance(e, urllib.error.HTTPError) else type(e).__name__
            decky.logger.warning(f"recherche À propos, {name} : {why}")

    # 1. ScreenScraper (jeux émulés, si connecté)
    if emulated and console in SS_SYSTEMS and _ss_dev() and _load().get("ss_user"):
        tried.add("ScreenScraper")
        try:
            sysid = SS_SYSTEMS[console]
            resp = _ss_call("jeuRecherche.php", {"systemeid": sysid, "recherche": q[:80]})
            for j in [x for x in resp.get("jeux") or [] if isinstance(x, dict) and x.get("id")][:6]:
                g = _ss_pack(j, sysid)
                if not g:
                    continue
                dates = g.get("dates") or {}
                region = next((r for r in SS_REGION_ORDER.get(primary, []) + ["wor", "eu", "us", "jp"] if dates.get(r)), "")
                year = dates.get(region, "") or g.get("year", "")
                genre = next((gn.get(x) for gn in g.get("genres", [])[:1] for x in order + ["en"] if gn.get(x)), "")
                genre_en = next((gn.get("en") for gn in g.get("genres", [])[:1] if gn.get("en")), "")
                for l in order:
                    if g["syn"].get(l):
                        add({"src": "ss", "title": g.get("name", ""), "text": _clean_text(g["syn"][l], 1200), "lang": l,
                             "year": year, "year_region": region, "genre": genre or "", "genre_en": genre_en or "", "players": g.get("players", "")})
                        break
                if len(out) >= 4:
                    break
        except Exception as e:
            fail("ScreenScraper", e)

    # 2. Wikipédia (langue choisie, puis anglais si peu de résultats)
    wk_count = 0
    for wl in order[:2]:
        if wk_count >= 4:
            break
        tried.add(f"Wikipédia {wl}")
        try:
            for p in _wiki_candidates(wl, q)[:4 - wk_count]:
                add(p)
                wk_count += 1
        except Exception as e:
            fail(f"Wikipédia {wl}", e)

    # 3. Boutique Steam
    tried.add("Steam")
    try:
        url = "https://store.steampowered.com/api/storesearch/?" + urllib.parse.urlencode({"term": q, "cc": "FR", "l": "french"})
        data, _ = _http(url, None, 256 * 1024)
        st_lang = STEAM_L.get(primary, "english")
        st_count = 0
        for it in (json.loads(data).get("items") or [])[:4]:
            sid = str(it.get("id") or "")
            if not sid:
                continue
            for try_l in ([st_lang, "english"] if st_lang != "english" else ["english"]):
                try:
                    durl = f"https://store.steampowered.com/api/appdetails?appids={sid}&l={try_l}&filters=basic,metacritic,categories,genres"
                    dd, _ = _http(durl, None, 2 * 1024 * 1024)
                    d = (json.loads(dd).get(sid) or {}).get("data") or {}
                    if d.get("type") == "music":
                        break  # bande originale
                    text = _clean_text(d.get("short_description") or "", 600)
                    if not text:
                        continue
                    cats = [int(x.get("id")) for x in (d.get("categories") or []) if str(x.get("id", "")).isdigit()]
                    genres = [{"id": int(x.get("id")), "name": str(x.get("description", ""))} for x in (d.get("genres") or []) if str(x.get("id", "")).isdigit()]
                    add({"src": "steam", "sid": int(sid), "title": d.get("name") or it.get("name") or q, "text": text,
                         "meta": int((d.get("metacritic") or {}).get("score") or 0), "cats": cats, "genres": genres})
                    st_count += 1
                    break
                except Exception:
                    continue
            if st_count >= 3:
                break
    except Exception as e:
        fail("Steam", e)

    # 4. IGDB (si clés présentes)
    if _igdb_dev():
        tried.add("IGDB")
        try:
            rows = _igdb_search(q, console if emulated else "", fields="id,name,summary,url,first_release_date")
            ig_count = 0
            for r in rows[:5]:
                summary = _clean_text(r.get("summary") or "", 800)
                if not summary:
                    continue
                yr = str(time.gmtime(r["first_release_date"]).tm_year) if r.get("first_release_date") else ""
                add({"src": "igdb", "title": r.get("name") or q, "text": summary, "lang": "en", "url": r.get("url") or "", "year": yr})
                ig_count += 1
                if ig_count >= 3:
                    break
        except Exception as e:
            fail("IGDB", e)

    if not out and failed == tried:
        raise SSError("net")  # aucune source joignable : « vérifie la connexion », pas « aucun résultat »
    return out[:14]


def _igdb_dev():
    """Clés de l'application Twitch (igdbdev.dat, chiffré avec la même clé que ssdev.dat)."""
    if not _igdb_dev_cache:
        val = None
        if _SS_K:
            for d in (getattr(decky, "DECKY_PLUGIN_DIR", None), os.path.dirname(os.path.abspath(__file__))):
                try:
                    with open(os.path.join(d or "", "igdbdev.dat")) as f:
                        val = _ss_open(base64.b64decode(f.read()), bytes.fromhex(_SS_K))
                    break
                except Exception:
                    continue
        _igdb_dev_cache.append(val)
    return _igdb_dev_cache[0]


class IGDBError(Exception):
    pass


def _igdb_token(refresh=False):
    dev = _igdb_dev()
    if not dev:
        raise IGDBError("nodev")
    if _igdb["token"] and not refresh and time.time() < _igdb["until"]:
        return dev["client_id"], _igdb["token"]
    # Le secret part dans le corps de la requête, jamais dans l'adresse (qui peut finir dans un journal).
    body = urllib.parse.urlencode({"client_id": dev["client_id"], "client_secret": dev["client_secret"], "grant_type": "client_credentials"}).encode()
    try:
        req = urllib.request.Request("https://id.twitch.tv/oauth2/token", data=body, method="POST")
        with urllib.request.urlopen(req, timeout=QUICK, context=SSL_CTX) as r:
            j = json.loads(r.read(64 * 1024))
    except urllib.error.HTTPError as e:
        raise IGDBError(f"token {e.code}")
    if not j.get("access_token"):
        raise IGDBError("token")
    _igdb["token"] = j["access_token"]
    _igdb["until"] = time.time() + max(600, int(j.get("expires_in") or 0) - 3600)
    return dev["client_id"], _igdb["token"]


def _igdb_q(endpoint, query):
    """Requête Apicalypse sur IGDB : 4 par seconde au plus (une à la fois, 0,3 s d'écart). IGDB muet : une pause
    (le dé, qui cherche la durée de plusieurs jeux, attendait jusqu'à deux minutes)."""
    with _igdb_lock:
        if time.monotonic() < _igdb["down"]:  # l'état a pu changer pendant l'attente du verrou
            raise IGDBError("pause")
        try:
            return _igdb_ask(endpoint, query)
        except OSError as e:
            if _mute(e):
                _igdb["down"] = time.monotonic() + QUIET
            raise


def _igdb_ask(endpoint, query):
    for attempt in range(2):
        cid, tok = _igdb_token(refresh=attempt > 0)
        wait = _igdb["last"] + 0.3 - time.time()
        if wait > 0:
            time.sleep(wait)
        _igdb["last"] = time.time()
        req = urllib.request.Request(IGDB_API + endpoint, data=query.encode(), method="POST",
                                     headers={"Client-ID": cid, "Authorization": f"Bearer {tok}", "Accept": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=QUICK, context=SSL_CTX) as r:
                return json.loads(r.read(2 * 1024 * 1024))
        except urllib.error.HTTPError as e:
            if e.code == 401 and attempt == 0:
                continue  # jeton expiré : on en redemande un
            raise IGDBError(f"{endpoint} {e.code}")
    raise IGDBError("auth")


def _igdb_str(x):
    return '"' + re.sub(r'["\\]', " ", str(x))[:120] + '"'


def _igdb_steam(appid):
    """Jeu IGDB d'un numéro Steam (lien « external_games » ; source 1 = Steam)."""
    for cond in ("external_game_source = 1", "category = 1"):
        try:
            rows = _igdb_q("external_games", f"fields game; where uid = {_igdb_str(appid)} & {cond}; limit 3;")
            ids = [r["game"] for r in rows if isinstance(r.get("game"), int)]
            if ids:
                return ids[0]
        except IGDBError as e:
            if "400" not in str(e):
                raise
    return None


def _igdb_search(name, console="", fields="id,name,first_release_date"):
    """Jeux IGDB proches du nom (et de la machine pour un jeu émulé), dans l'ordre de la recherche."""
    plats = IGDB_PLATFORMS.get(console) or []
    out = []
    for where in ([f"platforms = ({','.join(map(str, plats))})"] if plats else []) + [""]:
        w = f" where {where};" if where else ""
        rows = _igdb_q("games", f"search {_igdb_str(name)}; fields {fields};{w} limit 10;")
        for r in rows:
            if r.get("id") and r["id"] not in (o["id"] for o in out):
                out.append(r)
        if out:
            break
    return out


def _igdb_times(ids):
    if not ids:
        return {}
    rows = _igdb_q("game_time_to_beats", f"fields game_id,hastily,normally,completely,count; where game_id = ({','.join(map(str, ids))}); limit 50;")
    return {r["game_id"]: r for r in rows if r.get("game_id")}


def _year_of(g):
    return int(time.gmtime(g["first_release_date"]).tm_year) if g.get("first_release_date") else None


def _about_year(appid):
    """Année de sortie du jeu déjà connue par sa fiche (ScreenScraper), ou None."""
    m = re.match(r"\d{4}", str((_json_file("about.json").get(str(appid)) or {}).get("year") or ""))
    return int(m.group()) if m else None


def _life_find(appid, name, console, year=None):
    """Durées d'un jeu : par son numéro Steam d'abord (jeu Steam), sinon par la recherche du nom
    (strictement filtrée par _life_rank pour ne jamais prendre une suite numérotée : GP ≠ GP 2).
    Deux jeux peuvent porter le même nom (Need for Speed: Most Wanted, 2005 et 2012) : l'année départage."""
    h = lambda v: round((v or 0) / 3600, 1)
    games = []
    steam_gid = None
    if 0 < appid < 0x80000000:
        gid = _igdb_steam(appid)
        if gid:
            steam_gid = gid
            games = _igdb_q("games", f"fields id,name,first_release_date; where id = {gid};")
    times = _igdb_times([g["id"] for g in games])
    # Jeu Steam sans durée (IGDB n'en a que pour 10 000 jeux environ) : on cherche aussi par le nom, ce qui trouve
    # parfois une réédition voisine (« … DX » pour « … DX+ », « Persona 5 Royal »), jamais une suite numérotée.
    primary = _about_primary_names(name)[:2]
    search_names = list(primary)
    if not console:
        seen_k = {_title_key(x) for x in search_names}
        search_names += [t for t in _name_tails(name)[1:] if _title_key(t) not in seen_k]
    ranked = {}  # id -> best rank
    if steam_gid:
        ranked[steam_gid] = 0
    for title in search_names:
        if any(times.get(g["id"]) for g in games):
            break
        raw_found = [g for g in _igdb_search(title, console) if g["id"] not in (x["id"] for x in games)]
        found = []
        for g in raw_found:
            rk = _life_rank(g.get("name", ""), title)
            if rk:
                ranked[g["id"]] = rk
                found.append(g)
        if found:
            games += found
            times.update(_igdb_times([g["id"] for g in found]))
    # IGDB a une fiche par machine, souvent sans durée : on prend alors celle du même jeu sur une autre machine,
    # à condition qu'il soit sorti la même année (à un an près).
    same = [g for g in games if ranked.get(g["id"]) in (1, 2)]
    year = next((_year_of(g) for g in same if _year_of(g)), None) or year if console else year
    near = lambda g: bool(year and _year_of(g) and abs(_year_of(g) - year) <= 1)
    if console and year and not any(times.get(g["id"]) for g in games):
        for title in primary:
            found = [g for g in _igdb_search(title) if g["id"] not in ranked and near(g) and _life_rank(g.get("name", ""), title) in (1, 2)]
            if found:
                ranked.update({g["id"]: _life_rank(g.get("name", ""), title) for g in found})
                games += found
                times.update(_igdb_times([g["id"] for g in found]))
                break
    items = []
    for idx, g in enumerate(games):
        t = times.get(g["id"]) or {}
        it = {"id": g["id"], "name": g.get("name", ""), "year": _year_of(g),
              "main": h(t.get("hastily")), "plus": h(t.get("normally")), "full": h(t.get("completely"))}
        if it["main"] or it["plus"] or it["full"]:
            rk = ranked.get(g["id"], 9)
            # Même titre (rangs 1 et 2) : d'abord la bonne année ; fiches en double : celle qui a le plus de joueurs.
            items.append((rk > 2, bool(year) and rk > 0 and not near(g), rk, -int(t.get("count") or 0) if near(g) else 0, idx, it))
    items.sort(key=lambda x: x[:5])
    return [x[5] for x in items]


def _life_search(query, console=""):
    """Recherche manuelle IGDB pour la durée de vie : renvoie tous les résultats ayant au moins une durée."""
    q = _title_from_rom(str(query or "")).strip()[:120]
    if not q or not _igdb_dev():
        return []
    h = lambda v: round((v or 0) / 3600, 1)
    games = _igdb_search(q, console)
    # Si la console n'a rien donné avec des durées, on élargit sans filtre de plateforme.
    times = _igdb_times([g["id"] for g in games])
    if console and not any(times.get(g["id"]) for g in games):
        extra = [g for g in _igdb_search(q, "") if g["id"] not in (x["id"] for x in games)]
        if extra:
            games += extra
            times.update(_igdb_times([g["id"] for g in extra]))
    items = []
    for g in games:
        t = times.get(g["id"]) or {}
        it = {"id": g["id"], "name": g.get("name", ""), "year": _year_of(g),
              "main": h(t.get("hastily")), "plus": h(t.get("normally")), "full": h(t.get("completely"))}
        if it["main"] or it["plus"] or it["full"]:
            items.append(it)
    return items[:10]


def _igdb_rating(appid, name, console):
    """Note des joueurs d'IGDB (sur 100) et nombre de votes : par le numéro Steam, sinon seulement pour un jeu
    du même nom (une note d'un autre jeu tromperait plus qu'elle n'aide)."""
    f = "id,name,rating,rating_count"
    game = None
    if 0 < appid < 0x80000000:
        gid = _igdb_steam(appid)
        if gid:
            rows = _igdb_q("games", f"fields {f}; where id = {gid};")
            game = rows[0] if rows else None
    if not game:
        search_names = _about_primary_names(name)[:2]
        if not console:
            seen_k = {_title_key(x) for x in search_names}
            search_names += [t for t in _name_tails(name)[1:] if _title_key(t) not in seen_k]
        for title in search_names:
            # Fiche du même nom (rang 1 ou 2) ET notée (le nom complet tombe parfois sur la fiche d'un DLC, sans note).
            best = None
            for r in _igdb_search(title, console, f):
                if not r.get("rating") or int(r.get("rating_count") or 0) < 10:
                    continue
                rk = _match_rank(r.get("name", ""), title)
                if rk in (1, 2) and (best is None or rk < best[0]):
                    best = (rk, r)
                    if rk == 1:
                        break
            if best:
                game = best[1]
                break
    if not game or not game.get("rating") or int(game.get("rating_count") or 0) < 10:
        return None, 0
    return int(round(game["rating"])), int(game["rating_count"])


def _norm(s):
    import re
    import unicodedata
    s = re.sub(r"[™®©]", " ", s or "")  # avant NFKD, qui changerait ™ en « TM »
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[™®©:'’\-–—_.,!?()\[\]]", " ", s)
    s = re.sub(r"\b(the|edition|remastered|definitive|goty|game of the year|deluxe|complete)\b", " ", s)
    return " ".join(s.split())


# ---------- Batterie : consommation mesurée par jeu ----------
# Le Deck donne l'intensité et la tension de la batterie : on en tire la puissance (W) et l'énergie
# restante (Wh). Kumo relève la puissance chaque minute pendant les parties sur batterie.
POWER_MIN_SAMPLES = 20  # minutes de mesure avant d'afficher une estimation
POWER_MAX_SAMPLES = 600  # au-delà, les anciennes mesures pèsent de moins en moins


def _sysfs(path):
    try:
        with open(path, encoding="ascii") as f:
            return f.read().strip()
    except Exception:
        return None


POWER_SUPPLY = "/sys/class/power_supply"


def _bat_read():
    base = POWER_SUPPLY
    try:
        names = sorted(os.listdir(base))
    except Exception:
        return None
    for name in names:
        d = os.path.join(base, name)
        if _sysfs(os.path.join(d, "type")) != "Battery" or _sysfs(os.path.join(d, "scope")) == "Device":
            continue  # « Device » : manette ou souris sans fil
        num = lambda k: (lambda v: abs(float(v)) if v not in (None, "") else None)(_sysfs(os.path.join(d, k)))
        volt = num("voltage_now")
        watts = num("power_now")
        if watts is not None:
            watts /= 1e6
        elif volt and num("current_now") is not None:
            watts = num("current_now") * volt / 1e12
        wh = num("energy_now")
        if wh is not None:
            wh /= 1e6
        elif volt and num("charge_now") is not None:
            wh = num("charge_now") * volt / 1e12
        # Santé : ce que la batterie retient encore, comparé à sa capacité d'origine.
        now, new = num("charge_full") or num("energy_full"), num("charge_full_design") or num("energy_full_design")
        health = min(100, round(now / new * 100)) if now and new else 0
        return {"w": watts or 0.0, "wh": wh or 0.0, "discharging": _sysfs(os.path.join(d, "status")) == "Discharging", "health": health}
    return None


PAD_LEVELS = {"Critical": 1, "Low": 1, "Normal": 2, "High": 3, "Full": 4}


def _pad_batteries():
    """Batteries des appareils sans fil, par numéro de périphérique (« event ») : une manette rallumée reprend le plus
    petit numéro libre, comme sa place dans Steam, ce qu'un simple ordre de branchement ne ferait pas. Identifiants du fabricant et du modèle (« v », « p »),
    puis « pct » (0-100) ou « lvl » (1 faible à 4 pleine). L'interface ne garde que ceux que Steam connaît comme manettes."""
    out = []
    try:
        names = sorted(os.listdir(POWER_SUPPLY))
    except Exception:
        return out
    for name in names:
        d = os.path.join(POWER_SUPPLY, name)
        read = lambda k: _sysfs(os.path.join(d, k)) or ""
        if read("scope") != "Device":
            continue
        evs = sorted((int(m.group(2)), m.group(1)) for m in (re.search(r"(input\d+)/event(\d+)$", p) for p in glob.glob(os.path.join(d, "device/input/input*/event*"))) if m)
        if not evs:
            continue
        n, dev = evs[0]
        try:
            x = {k: int(read(f"device/input/{dev}/id/{f}"), 16) for k, f in (("v", "vendor"), ("p", "product"))}
        except ValueError:
            continue
        pct, lvl = read("capacity"), PAD_LEVELS.get(read("capacity_level"))
        if pct.isdigit():
            x["pct"] = min(100, int(pct))
        elif lvl:
            x["lvl"] = lvl
        else:
            continue
        out.append((n, x))
    return [x for _, x in sorted(out, key=lambda o: o[0])]


# SteamOS Manager : le service de SteamOS qui règle la limite de charge et la puissance, sans mot de passe.
# Absent (autre système, ancien SteamOS) : le raccourci correspondant n'est pas proposé.
SOM = ("com.steampowered.SteamOSManager1", "/com/steampowered/SteamOSManager1")


async def _som(verb, iface, *args):
    tool = shutil.which("busctl") or "/usr/bin/busctl"
    env = _clean_env()
    env.setdefault("XDG_RUNTIME_DIR", f"/run/user/{os.getuid()}")
    env.setdefault("DBUS_SESSION_BUS_ADDRESS", f"unix:path={env['XDG_RUNTIME_DIR']}/bus")
    try:
        code, out, _ = await _run([tool, "--user", "--timeout=5", verb, *SOM, f"{SOM[0]}.{iface}", *args], env, 8)
    except (OSError, asyncio.TimeoutError):
        return None
    return out if code == 0 else None


async def _som_ints(iface, *props):
    """Valeurs entières (« i 80 », une par ligne), ou None."""
    out = await _som("get-property", iface, *props)
    vals = [int(m.group(1)) for m in (re.fullmatch(r"[a-z] (-?\d+)", l.strip()) for l in (out or "").splitlines()) if m]
    return vals if len(vals) == len(props) else None


# ---------- Notes de mise à jour (actualités Steam) ----------
NEWS_API = "https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/"
NEWS_TTL = 6 * 3600
NEWS_DAYS = 7


def _bb_lines(text, n=3, width=120):
    import re
    s = re.sub(r"\[/\*\]", " ", text or "")
    s = re.sub(r"\[\*\]", "\n• ", s)
    s = re.sub(r"<li[^>]*>", "\n• ", s)
    s = re.sub(r"\[/?[a-zA-Z0-9]+(=[^\]]*)?\]|<[^>]+>|\{STEAM_CLAN_IMAGE\}\S*|https?://\S+", " ", s)
    out = []
    bullets = [l.strip(" •-\t") for l in s.split("\n") if l.strip().startswith(("•", "- ", "* "))]
    pool = bullets or [l.strip() for l in s.split("\n")]
    for l in pool:
        l = re.sub(r"\s+", " ", l).strip(" •-*\t:")
        if len(l) < 4:
            continue
        out.append(l if len(l) <= width else l[: width - 1].rsplit(" ", 1)[0] + "…")
        if len(out) >= n:
            break
    return out


def _news_url(appid, url):
    """Lien donné par Steam vers la note. Le numéro de la liste d'actualités (gid) n'est pas celui de la page :
    une adresse construite avec lui restait sur « Chargement en cours »."""
    u = urllib.parse.urlsplit(str(url or ""))
    host = (u.hostname or "").lower()
    if u.scheme in ("http", "https") and any(host == d or host.endswith("." + d) for d in ("akamaihd.net", "steamstatic.com", "steampowered.com", "steamcommunity.com")):
        return urllib.parse.urlunsplit(("https", host, u.path, u.query, ""))
    return f"https://store.steampowered.com/news/app/{appid}"


def _patch_fetch(appid):
    import time
    url = NEWS_API + "?" + urllib.parse.urlencode({"appid": appid, "count": 8, "maxlength": 0, "format": "json",
                                                   "feeds": "steam_community_announcements"})
    data, _ = _http(url, None, 6 * 1024 * 1024)
    items = (json.loads(data).get("appnews") or {}).get("newsitems") or []
    limit = time.time() - NEWS_DAYS * 86400
    for it in items:
        tags = it.get("tags") or []
        if "patchnotes" not in tags or "betachannel" in tags or "previewchannel" in tags:
            continue
        if int(it.get("date") or 0) < limit:
            break
        return {"gid": str(it.get("gid", "")), "title": _clean_text(it.get("title", ""), 90), "date": int(it["date"]),
                "url": _news_url(appid, it.get("url")),
                "lines": _bb_lines(it.get("contents", ""))}
    return None


ACH_API = "https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/"
ACH_TTL = 7 * 24 * 3600


def _ach_fetch(appid):
    data, _ = _http(ACH_API + "?" + urllib.parse.urlencode({"gameid": appid}), None, 4 * 1024 * 1024)
    lst = (json.loads(data).get("achievementpercentages") or {}).get("achievements") or []
    out = {}
    for a in lst:
        try:
            if a.get("name"):
                out[str(a["name"])] = round(float(a.get("percent") or 0), 2)
        except (TypeError, ValueError):
            pass
    return out


# Tuile de l'accueil : jeux offerts en ce moment par Epic (liste publique de sa boutique) et joueurs en ligne d'un
# jeu Steam (compteur public). Rien sur l'utilisateur n'est envoyé.
EPIC_API = "https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions"
PLAYERS_API = "https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/"
EPIC_TTL = 3 * 3600
PLAYERS_TTL = 5 * 60
_epic_free = {}  # langue -> {"at", "items"}
_players = {}  # appid -> (heure, nombre)


def _iso_time(s):
    import calendar
    import time
    try:
        return calendar.timegm(time.strptime(str(s)[:19], "%Y-%m-%dT%H:%M:%S"))
    except ValueError:
        return 0


def _epic_parse(data, lang):
    """Offres à 0 € de la réponse d'Epic : titre, page de la boutique, début et fin (secondes)."""
    out = []
    store = (((data.get("data") or {}).get("Catalog") or {}).get("searchStore") or {}).get("elements") or []
    for e in store:
        slug = next((m.get("pageSlug") for k in ((e.get("catalogNs") or {}).get("mappings"), e.get("offerMappings")) for m in k or [] if m.get("pageSlug")), "") or e.get("productSlug") or ""
        slug = str(slug).split("/")[0]
        page = f"p/{urllib.parse.quote(slug)}" if slug else "free-games"
        for block in (e.get("promotions") or {}).get("promotionalOffers") or []:
            for o in block.get("promotionalOffers") or []:
                if (o.get("discountSetting") or {}).get("discountPercentage") == 0 and e.get("title"):
                    out.append({"title": str(e["title"])[:120], "url": f"https://store.epicgames.com/{lang}/{page}",
                                "start": _iso_time(o.get("startDate")), "end": _iso_time(o.get("endDate"))})
    return out


def _epic_fetch(fr):
    q = {"locale": "fr" if fr else "en-US", "country": "FR" if fr else "US", "allowCountries": "FR" if fr else "US"}
    data, _ = _http(EPIC_API + "?" + urllib.parse.urlencode(q), None, 4 * 1024 * 1024)
    return _epic_parse(json.loads(data), q["locale"])


def _players_fetch(appid):
    data, _ = _http(PLAYERS_API + "?" + urllib.parse.urlencode({"appid": appid}), None, 65536)
    return int((json.loads(data).get("response") or {}).get("player_count") or 0)


class Plugin:
    # --- Mises à jour ---
    # Dernière release publiée sur GitHub, comparée à la version installée. Interrogé au plus
    # toutes les 6 heures (force : bouton « Vérifier ») ; beta=True inclut les pre-releases GitHub.
    async def update_check(self, force: bool = False, beta: bool = False):
        import time
        current = _plugin_version()
        st = _load()
        c = st.get("update") or {}
        need = (
            force
            or time.time() - c.get("at", 0) > 6 * 3600
            or not c.get("latest")
            or "notes" not in c
            or not c.get("sha256")  # empreinte absente (GitHub la calcule après l'envoi du fichier) : redemandée
            or (beta and not c.get("hasBeta"))
        )
        if need:
            try:
                if beta:
                    data, _ = await _bg(_http, RELEASES_LIST_API, None, 2 * 1024 * 1024)
                    raw = json.loads(data)
                    parsed = [r for r in (_extract_release(x) for x in (raw if isinstance(raw, list) else [])) if r]
                    stables = [r for r in parsed if not r["prerelease"] and r.get("url")]
                    betas = [r for r in parsed if r["prerelease"] and r.get("url")]
                    stable_rel = max(stables, key=lambda r: _version_key(r["latest"])) if stables else None
                    if not stable_rel:
                        try:
                            sdata, _ = await _bg(_http, RELEASES_API, None, 2 * 1024 * 1024)
                            stable_rel = _extract_release(json.loads(sdata))
                        except Exception:
                            stable_rel = None
                    beta_rel = max(betas, key=lambda r: _version_key(r["latest"])) if betas else None
                    c = {
                        "at": time.time(),
                        "latest": stable_rel["latest"] if stable_rel else "",
                        "url": stable_rel.get("url") if stable_rel else None,
                        "sha256": stable_rel.get("sha256", "") if stable_rel else "",
                        "page": stable_rel.get("page") if stable_rel else None,
                        "notes": stable_rel.get("notes", "") if stable_rel else "",
                        "hasBeta": True,
                        "beta": beta_rel,
                    }
                else:
                    data, _ = await _bg(_http, RELEASES_API, None, 2 * 1024 * 1024)
                    stable_rel = _extract_release(json.loads(data)) or {}
                    c = {
                        "at": time.time(),
                        "latest": stable_rel.get("latest", ""),
                        "url": stable_rel.get("url"),
                        "sha256": stable_rel.get("sha256", ""),
                        "page": stable_rel.get("page"),
                        "notes": stable_rel.get("notes", ""),
                        "hasBeta": False,
                        "beta": c.get("beta"),
                    }
                # Seul le champ « update » est réécrit, relu après le réseau : un réglage changé pendant
                # la vérification (musique, comptes, clés) n'est pas écrasé par l'ancienne copie.
                _update(lambda d, c=c: d.__setitem__("update", c))
            except Exception as e:
                decky.logger.warning(f"vérification des mises à jour : {e}")
                if force or (beta and not c.get("hasBeta")) or (not c.get("latest") and not (beta and c.get("beta"))):
                    return {"current": current, "currentBeta": _is_prerelease(current), "error": "net"}

        stable_ver = c.get("latest") or ""
        stable_info = {
            "latest": stable_ver,
            "url": c.get("url"),
            "sha256": c.get("sha256") or "",
            "page": c.get("page"),
            "notes": c.get("notes") or "",
            "prerelease": False,
            "newer": bool(c.get("url")) and _version_key(stable_ver) > _version_key(current),
        } if stable_ver else None

        beta_info = None
        raw_beta = c.get("beta") if beta else None
        if isinstance(raw_beta, dict) and raw_beta.get("latest") and raw_beta.get("url"):
            bver = raw_beta["latest"]
            # Une pré-version déjà dépassée par une stable n'est plus proposée.
            if not stable_ver or _version_key(bver) > _version_key(stable_ver):
                beta_info = {
                    "latest": bver,
                    "url": raw_beta.get("url"),
                    "sha256": raw_beta.get("sha256") or "",
                    "page": raw_beta.get("page"),
                    "notes": raw_beta.get("notes") or "",
                    "prerelease": True,
                    "newer": _version_key(bver) > _version_key(current),
                }

        target = beta_info if (beta and beta_info) else (stable_info or {})
        latest = target.get("latest") or ""
        return {
            "current": current,
            "currentBeta": _is_prerelease(current),
            "latest": latest,
            "url": target.get("url"),
            "sha256": target.get("sha256") or "",
            "page": target.get("page"),
            "notes": target.get("notes") or "",
            "prerelease": bool(target.get("prerelease")),
            "newer": bool(target.get("newer")),
            "stable": stable_info,
            "beta": beta_info,
        }

    async def _main(self):
        decky.logger.info("Kumo démarré")
        # Réglages (mots de passe, clés) et caches : lisibles par ce compte seul.
        def _boot_cleanup():
            try:
                for f in glob.glob(os.path.join(os.path.dirname(_settings_path()), "*.json")):
                    if os.stat(f).st_mode & 0o077:
                        os.chmod(f, 0o600)
            except Exception:
                pass
            try:
                _man_forget_pages()
                for d in (_video_dir(), _man_dir()):
                    for f in os.scandir(d):
                        if f.name.endswith((".part", ".new")):  # téléchargement interrompu
                            os.remove(f.path)
            except Exception:
                pass
            # Ménage : images ScreenScraper de plus de 30 jours, boîtes 3D de plus de 90 jours, téléchargements YouTube
            # interrompus (dossiers dl-* de plus d'une heure).
            for d, ttl in ((_ss_media_dir(), SS_MEDIA_TTL), (_box_dir(), SS_TTL)):
                try:
                    for f in os.scandir(d):
                        if f.is_file() and time.time() - f.stat().st_mtime > ttl:
                            os.remove(f.path)
                except Exception:
                    pass
            try:
                for f in os.scandir(_yt_dir()):
                    if f.is_dir() and f.name.startswith("dl-") and time.time() - f.stat().st_mtime > 3600:
                        shutil.rmtree(f.path, ignore_errors=True)
            except Exception:
                pass
            _ss_migrate()
            try:
                # Première copie de secours, sans attendre le prochain changement de réglage.
                with _settings_lock:
                    cur, sp = _load(), _settings_path()
                    if cur and not os.path.exists(sp + ".bak"):
                        _save_backup(sp, cur)
            except Exception:
                pass
            try:
                if "hltb" in _load():
                    _update(lambda d: d.pop("hltb", None))
                old = os.path.join(os.path.dirname(_settings_path()), "hltb.json")
                if os.path.exists(old):
                    os.remove(old)
            except Exception:
                pass
        try:
            await _bg(_boot_cleanup)
        except Exception as e:
            decky.logger.warning(f"ménage au démarrage : {type(e).__name__}")

    async def _unload(self):
        _vid["stop"] = _man["stop"] = True
        for k in list(_pools):
            try:
                _pools.pop(k).shutdown(wait=False, cancel_futures=True)
            except Exception:
                pass
        decky.logger.info("Kumo arrêté")

    # Mesure d'écran envoyée par l'interface (taille réelle en mode Jeu, échelle de Steam) : une ligne de journal.
    async def screen_log(self, where: str = "", info: str = ""):
        decky.logger.info(f"écran [{str(where)[:24]}] {str(info)[:600]}")
        return True

    # Raccourcis hors Steam : { appid: [exécutable, options de lancement] }, pour reconnaître
    # la boutique ou le lanceur d'origine de chaque jeu.
    # account : numéro de compte Steam (32 bits) de l'utilisateur connecté, pour lire ses raccourcis à lui.
    # Fichier d'un jeu émulé introuvable ? (NAS lent ou endormi : on abandonne après 8 s, sans rien signaler.)
    async def file_check(self, opts: str = ""):
        opts = str(opts)
        try:
            # La même vérification encore en cours est attendue au lieu d'être relancée.
            fut = _file_pending.get(opts)
            if fut is None or fut.done():
                fut = _pool("fichiers").submit(_file_check, opts)
                _file_pending[opts] = fut
                fut.add_done_callback(lambda f, o=opts: _file_pending.pop(o, None) if _file_pending.get(o) is f else None)
            return await asyncio.wait_for(asyncio.shield(asyncio.wrap_future(fut)), 8)
        except Exception as e:
            decky.logger.warning(f"vérification du fichier du jeu : {e}")
            return {"error": "timeout"}

    # Garde l'ancien chemin valable par un lien vers le fichier retrouvé, pour un gestionnaire de raccourcis
    # (Unifideck, Steam ROM Manager) qui remettrait l'ancien chemin. Seulement à l'intérieur de roms/.
    async def file_link(self, old: str = "", new: str = ""):
        try:
            made = await _fbg(8, _file_link, str(old), str(new))
            if made:
                decky.logger.info(f"lien créé : {made[0]} → {made[1]}")
            return {"ok": bool(made)}
        except Exception as e:
            decky.logger.warning(f"lien vers le fichier du jeu : {type(e).__name__} {e}")
            return {"ok": False}

    _sc_cache = None  # (compte, chemin, (st_mtime_ns, st_size), out)

    async def shortcut_sources(self, account: str = ""):
        account = "".join(c for c in str(account) if c.isdigit())
        mem = self._sc_cache if self._sc_cache and self._sc_cache[0] == account else None
        out = why = None
        # Steam réécrit ce fichier en entier : lu au mauvais moment, il est absent, vide ou coupé. On le relit un peu
        # plus tard ; s'il reste illisible, la dernière liste connue est gardée (les logos de boutique disparaissaient).
        for attempt in range(4):
            if attempt:
                await asyncio.sleep(0.4)
            path = _shortcuts_file(account)
            if not path:
                if not mem:
                    return {}
                continue
            try:
                st = os.stat(path)
                sig = (st.st_mtime_ns, st.st_size)
                if mem and mem[1] == path and mem[2] == sig:
                    return mem[3]
                with open(path, "rb") as f:
                    raw = f.read()
                out = _shortcut_list(raw)
                if raw.endswith(b"\x08\x08"):  # fichier complet
                    break
            except Exception as e:
                why = type(e).__name__
        else:
            if out is None or (mem and not out):
                if why:
                    decky.logger.warning(f"shortcuts.vdf illisible : {why}")
                return mem[3] if mem else None
        self._sc_cache = (account, path, sig, out)
        return out

    # --- Illustrations ---
    async def sgdb_has_key(self):
        return bool(_load().get("sgdb_key"))

    # Enregistre la clé après l'avoir essayée ; renvoie un message d'erreur en français (traduit par l'interface), ou "".
    async def sgdb_set_key(self, key: str = ""):
        key = "".join(c for c in str(key) if c.isalnum())
        if not key:
            data = _load(); data.pop("sgdb_key", None); _save(data)
            return ""
        try:
            await _bg(_sgdb, "/search/autocomplete/zelda", key)
        except urllib.error.HTTPError as e:
            decky.logger.warning(f"clé SteamGridDB refusée : HTTP {e.code}")
            return "Clé refusée par SteamGridDB" if e.code in (401, 403) else "SteamGridDB a répondu une erreur, réessaie plus tard"
        except Exception as e:
            decky.logger.warning(f"SteamGridDB injoignable : {e}")
            return "SteamGridDB injoignable : vérifie la connexion"
        data = _load(); data["sgdb_key"] = key; _save(data)
        return ""

    # Jeux SteamGridDB correspondants : par numéro Steam si c'est un jeu Steam, sinon par nom.
    async def sgdb_find(self, appid: int = 0, name: str = "", steam: bool = False):
        key = _load().get("sgdb_key")
        if not key:
            return {"error": "nokey"}
        try:
            if steam and appid:
                try:
                    g = await _bg(_sgdb, f"/games/steam/{int(appid)}", key)
                    if g:
                        return {"games": [_game(g)]}
                except Exception:
                    pass
            term = urllib.parse.quote(name.strip()[:80] or "?", safe="")
            res = await _bg(_sgdb, f"/search/autocomplete/{term}", key)
            return {"games": [_game(g) for g in (res or [])[:12]]}
        except Exception as e:
            decky.logger.warning(f"recherche SteamGridDB : {e}")
            return {"error": "net"}

    async def sgdb_assets(self, game_id: int = 0, kind: str = "capsule", page: int = 0):
        key = _load().get("sgdb_key")
        if not key:
            return {"error": "nokey"}
        if kind not in KINDS:
            return {"error": "kind"}
        ep, extra = KINDS[kind]
        params = {"types": "static", "nsfw": "false", "humor": "any", "page": int(page), **extra}
        params["mimes"] = "image/png" if kind in ("logo", "icon") else "image/png,image/jpeg"
        try:
            items = await _bg(_sgdb, f"/{ep}/game/{int(game_id)}", key, params)
        except Exception as e:
            decky.logger.warning(f"images SteamGridDB : {e}")
            return {"error": "net"}
        out = []
        for it in items or []:
            out.append({"id": it.get("id"), "url": it.get("url"), "thumb": it.get("thumb") or it.get("url"),
                        "w": it.get("width"), "h": it.get("height"), "style": it.get("style"),
                        "author": (it.get("author") or {}).get("name", "")})
        return {"items": out}

    # --- ScreenScraper ---
    async def ss_state(self):
        d = _load()
        # Compte connecté mais quota pas encore lu depuis le démarrage : une demande d'infos du compte.
        if _ss_dev() and d.get("ss_user") and not _ss_quota:
            try:
                await _sbg(_ss_call, "ssuserInfos.php", {})
            except Exception as e:
                decky.logger.info(f"ScreenScraper compte : {e}")
        return {"dev": bool(_ss_dev()), "user": d.get("ss_user", ""), "quota": dict(_ss_quota)}

    # Compte de l'utilisateur : essayé avant d'être gardé. Renvoie un message (traduit par l'interface) ou "".
    async def ss_login(self, user: str = "", password: str = ""):
        user = str(user).strip()[:60]
        if not user:
            _update(lambda d: (d.pop("ss_user", None), d.pop("ss_pass", None)))
            _ss_quota.clear()
            return ""
        if not _ss_dev():
            return "ScreenScraper n'est pas disponible dans cette version de Kumo"
        old = _load()
        try:
            resp = await _sbg(_ss_call, "ssuserInfos.php", {}, (user, str(password)), True)
            if not resp.get("ssuser"):
                raise SSError("login")
            if old.get("ss_user") != user:
                _ss_quota.clear()
            _ss_note_user(resp.get("ssuser"))
            _update(lambda d: d.update({"ss_user": user, "ss_pass": str(password)}))
            return ""
        except SSError as e:
            return {"login": "Identifiant ou mot de passe refusé par ScreenScraper", "closed": "ScreenScraper est fermé pour le moment, réessaie plus tard",
                    "quota": "Quota du jour atteint sur ScreenScraper"}.get(str(e), "ScreenScraper injoignable : vérifie la connexion")
        except Exception as e:
            decky.logger.warning(f"ScreenScraper connexion : {e}")
            return "ScreenScraper injoignable : vérifie la connexion"

    # Images ScreenScraper d'un jeu émulé pour l'emplacement demandé (une seule requête par jeu, gardée 90 jours).
    async def ss_assets(self, console: str = "", rom: str = "", name: str = "", kind: str = "capsule"):
        if kind not in SS_KINDS:
            return {"error": "kind"}
        try:
            game = await _sbg(_ss_game, console, rom.strip()[:200], name.strip()[:120])
        except SSError as e:
            return {"error": str(e), "quota": dict(_ss_quota)}
        except Exception as e:
            decky.logger.warning(f"ScreenScraper images : {e}")
            return {"error": "net", "quota": dict(_ss_quota)}
        if not game:
            return {"items": [], "title": "", "quota": dict(_ss_quota)}
        items = []
        try:
            order = ["fr", "eu", "wor", "", "us", "jp"]
            medias = sorted(game["medias"], key=lambda m: order.index(m["region"]) if m["region"] in order else len(order))
            for t in SS_KINDS[kind]:
                for m in medias:
                    if m["type"] != t:
                        continue
                    # Une référence sans identifiants : l'image passe par ss_media (backend, file d'attente, cache).
                    items.append({"id": f"{t}:{m['region']}:{len(items)}", "ref": _ss_ref(m["ep"], m["q"]),
                                  "type": t, "region": m["region"]})
        except SSError as e:
            return {"error": str(e), "quota": dict(_ss_quota)}
        return {"items": items[:30], "title": game.get("name", ""), "quota": dict(_ss_quota)}

    # Une image ScreenScraper (vignette ou pleine taille) téléchargée par le backend, sous le verrou du compte,
    # gardée 30 jours sur le Deck : l'interface ne voit jamais d'adresse avec les identifiants.
    async def ss_media(self, ref: str = "", full: bool = False):
        if not _ss_dev() or not _load().get("ss_user"):
            return {"error": "nouser"}
        try:
            return await _sbg(_ss_media_get, str(ref)[:2000], bool(full))
        except SSError as e:
            return {"error": str(e)}
        except Exception as e:
            decky.logger.warning(f"image ScreenScraper : {type(e).__name__}")  # jamais l'adresse (identifiants)
            return {"error": "net"}

    # Boîte d'un jeu émulé pour la fenêtre À propos (maquette R3) : la face avant et la vraie tranche de ScreenScraper,
    # dans la région de la langue des résumés. Téléchargées une fois, gardées 90 jours sur le Deck ; rien sans compte.
    async def ss_box(self, console: str = "", rom: str = "", name: str = "", lang: str = "en"):
        if console not in SS_SYSTEMS or not _ss_dev() or not _load().get("ss_user"):
            return {}
        try:
            return await _sbg(_ss_box, console, rom.strip()[:200], name.strip()[:120], str(lang).split("|")[0])
        except SSError as e:
            return {"error": str(e)}
        except Exception as e:
            decky.logger.warning(f"boîte ScreenScraper « {name} » : {type(e).__name__}")  # jamais l'adresse (identifiants)
            return {"error": "net"}

    # Langue des résumés (boutique Steam, ScreenScraper, Wikipédia) : "" = celle de Steam.
    async def about_lang_get(self):
        return _load().get("about_lang", "")

    async def about_lang_set(self, lang: str = ""):
        lang = lang if lang in SS_LANGS else ""
        _update(lambda d: d.update({"about_lang": lang}))
        return lang

    # Vignettes de RetroArch pour un jeu émulé : le titre retrouvé, ses versions (régions, disques) et les images
    # de l'emplacement demandé. Sans clé ; les listes de noms sont gardées 14 jours sur le Deck.
    async def retro_assets(self, console: str = "", rom: str = "", name: str = "", kind: str = "capsule", fresh: bool = False):
        if console not in LIBRETRO:
            return {"error": "console"}
        if kind not in RETRO_KINDS:
            return {"error": "kind"}
        try:
            repo, idx, base = await _bg(_retro_find, console, rom.strip()[:200], name.strip()[:120], bool(fresh))
        except Exception as e:
            decky.logger.warning(f"recherche RetroArch : {e}")
            # 403 ou 429 : trop de demandes à GitHub en une heure, la connexion n'y est pour rien.
            return {"error": "limit" if getattr(e, "code", 0) in (403, 429) else "net"}
        if not repo:
            return {"items": [], "title": "", "versions": 0}
        variants = sorted({n for d in RETRO_DIRS for n, _, _ in idx.get(d, []) if _retro_norm(n) == base})
        want = set(_retro_tags(rom))
        order = ["France", "Europe", "World", "USA", "Japan"]
        def rank(n):
            tags = _retro_tags(n)
            region = min((order.index(t) for t in tags if t in order), default=len(order))
            return (0 if n == rom else 1, -len(want & set(tags)), region, len(n), n)
        variants.sort(key=rank)
        title = re.sub(r"\s*[\(\[].*$", "", variants[0]).strip() if variants else ""
        # libretro remplace « & » et « : » par « _ » dans ses noms de fichiers.
        title = title.replace(" _ ", " & ").replace("_ ", " : ").replace("_", " ")
        items, seen = [], set()
        for folder in RETRO_KINDS[kind]:
            entries = {n: (sha, link) for n, sha, link in idx.get(folder, [])}
            for n in variants:
                if n not in entries:
                    continue
                sha, link = entries[n]
                src_folder, src_name = folder, n
                if link:
                    got = await _bg(_retro_resolve, repo, folder, n, sha)
                    if not got:
                        continue
                    src_folder, src_name = got
                url = _retro_url(repo, src_folder, src_name)
                # Mêmes octets sous deux noms (régions identiques) : une seule image.
                same = sha if not link else url
                if url in seen or same in seen:
                    continue
                seen.update((url, same))
                items.append({"id": f"{folder}/{n}", "url": url, "thumb": url, "dir": folder, "tags": _retro_tags(n)})
                if len(items) >= 24:
                    break
        return {"items": items, "title": title, "versions": len(variants)}

    # Image (adresse SteamGridDB ou fichier local) en base64, prête pour Steam.
    async def image_b64(self, src: str = ""):
        if src.startswith("ss:"):  # image ScreenScraper : par le backend, en entier (identifiants jamais exposés)
            r = await self.ss_media(src, True)
            return {"data": r["data"], "ext": r["ext"]} if r.get("data") else {"error": r.get("error", "net")}
        try:
            if src.startswith("https://"):
                data, ctype = await _bg(_http, src)
                ext = "png" if ("png" in ctype or src.lower().endswith(".png")) else "jpg"
            else:
                got = await _fbg(20, _local_image, src)
                if not got:
                    return {"error": "format"}
                data, ext = got
            return {"data": base64.b64encode(data).decode("ascii"), "ext": ext}
        except Exception as e:
            decky.logger.warning(f"image illisible : {e}")
            return {"error": "net"}

    # Icône d'un raccourci (jeu hors Steam) : Steam ne la prend que depuis un fichier, rangé
    # dans le dossier grid du compte comme les autres illustrations (<appid>_icon.png).
    # L'icône d'origine est notée au premier changement pour pouvoir la remettre.
    async def icon_save(self, appid: int = 0, src: str = "", account: str = ""):
        appid = int(appid) & 0xFFFFFFFF
        vdf = _shortcuts_file("".join(c for c in str(account) if c.isdigit()))
        if not appid or not vdf:
            return {"error": "path"}
        img = await self.image_b64(src)
        if not img.get("data"):
            return {"error": img.get("error", "net")}
        try:
            grid = os.path.join(os.path.dirname(vdf), "grid")
            os.makedirs(grid, exist_ok=True)
            st = _load()
            orig = st.setdefault("icons_orig", {})
            if str(appid) not in orig:
                # Icône d'origine notée avant tout ; si c'est un fichier que Kumo va remplacer
                # (<appid>_icon.*), il est d'abord mis de côté en <appid>_icon_orig.*.
                cur = _shortcut_icon(vdf, appid)
                real = os.path.realpath(cur) if cur else ""
                if real and os.path.dirname(real) == os.path.realpath(grid) and os.path.basename(real).startswith(f"{appid}_icon.") and os.path.isfile(real):
                    keep = os.path.join(grid, f"{appid}_icon_orig{os.path.splitext(real)[1]}")
                    shutil.copy2(real, keep)
                    cur = keep
                orig[str(appid)] = cur
                _save(st)
            # La nouvelle icône est écrite en entier à côté, puis mise en place ; l'ancienne ne part qu'après.
            # (Disque plein ou écriture coupée : le jeu garde son icône.)
            path = os.path.join(grid, f"{appid}_icon.{img['ext']}")
            tmp = os.path.join(grid, f".kumo_{appid}_icon.tmp")
            try:
                with open(tmp, "wb") as f:
                    f.write(base64.b64decode(img["data"]))
                os.replace(tmp, path)
            finally:
                if os.path.exists(tmp):
                    os.remove(tmp)
            for old in glob.glob(os.path.join(grid, f"{appid}_icon.*")):
                if old != path:
                    try:
                        os.remove(old)
                    except OSError:
                        pass  # un reste sans effet : Steam reçoit le chemin de la nouvelle
            return {"path": path}
        except Exception as e:
            decky.logger.warning(f"icône non enregistrée : {e}")
            return {"error": "write"}

    async def icon_original(self, appid: int = 0):
        st = _load()
        orig = (st.get("icons_orig") or {}).pop(str(int(appid) & 0xFFFFFFFF), None)
        if orig is None:
            return {"none": True}
        _save(st)
        return {"path": orig}

    # --- Musique ---
    # Réglages généraux + morceaux par jeu : {appid: {title, volume, offset}}.
    async def music_state(self):
        data = _load()
        tracks = {}
        for appid, t in (data.get("music") or {}).items():
            if os.path.isfile(t.get("path", "")):
                tracks[appid] = {"title": _track_name(t), "volume": t.get("volume", 1.0), "offset": t.get("offset", 0.0), "video": _track_video(t["path"])}
        try:
            td = await _fbg(4, _themedeck_tracks)  # musiques de ThemeDeck : parfois sur le NAS
        except Exception:
            td = {}
        return {"enabled": data.get("music_on"), "volume": data.get("music_volume", 0.6), "tracks": tracks,
                "themedeck": len([k for k in td if k not in tracks])}

    async def music_library(self):
        # Les morceaux rangés par Kumo n'attendent pas ceux d'un disque réseau endormi (le jukebox s'ouvrait vide).
        music = dict(_load().get("music") or {})
        base = os.path.abspath(_music_dir()) + os.sep
        own = {k: t for k, t in music.items() if os.path.abspath(t.get("path", "")).startswith(base)}
        far = {k: t for k, t in music.items() if k not in own}
        out = await _bg(_music_library, own)
        if far:
            try:
                out += await _fbg(12, _music_library, far)
            except Exception as e:
                decky.logger.info(f"musiques hors du dossier de Kumo : {type(e).__name__}")
        return out

    # Vidéos de la borne : ce qui est prêt, trouvé ou absent pour les jeux du jukebox (aucune demande à Internet).
    async def video_library(self, games: list = None):
        games = [_video_game(g) for g in (games or [])[:3000]]
        try:
            es = await _fbg(12, _video_es, [g["appid"] for g in games if g["emu"]])
        except Exception as e:  # NAS endormi ou absent : les autres sources restent
            decky.logger.info(f"vidéos ES-DE : {type(e).__name__}")
            es = {}
        def read():
            files = _video_files()
            return {"items": {str(g["appid"]): _video_state(g, files, es) for g in games}, "used": sum(s for _, s in files.values()),
                    "ss": bool(_ss_dev() and _load().get("ss_user")), "nas": bool(es) and _on_network(os.path.join(_video_dir(), next(iter(es.values()))))}
        return await _fbg(20, read)

    async def _video_run(self, fn, game):
        g = _video_game(game)
        if not g["appid"]:
            return {"error": "net"}
        try:
            await (_sbg if g["console"] else _bg)(fn, g)
        except (SSError, VideoError) as e:
            return {"error": "late" if getattr(e, "late", False) else str(e)}
        except Exception as e:
            decky.logger.warning(f"vidéo « {g['name']} » : {type(e).__name__}")  # jamais l'adresse (identifiants)
            return {"error": "net"}
        return await _bg(lambda: _video_state(g, _video_files(), {}))

    # Cherche la vidéo d'un jeu : son poids est annoncé avant le téléchargement.
    async def video_find(self, game: dict = None):
        return await self._video_run(_video_find, game)

    # Télécharge la vidéo d'un jeu (une à la fois : l'interface tient la liste d'attente).
    async def video_get(self, game: dict = None):
        if _vid["appid"]:
            return {"error": "busy"}
        _vid["stop"] = False
        return await self._video_run(_video_get, game)

    async def video_progress(self):
        return {k: _vid[k] for k in ("appid", "got", "size")}

    async def video_stop(self):
        _vid["stop"] = True
        return True

    # Efface les vidéos téléchargées ; celles d'ES-DE ne sont pas à Kumo : seuls ses liens vers elles sont refaits.
    async def video_clear(self):
        def clear():
            for name, _ in _video_files().values():
                os.remove(os.path.join(_video_dir(), name))
        _vid["stop"] = True
        try:
            await _bg(clear)
            return True
        except OSError as e:
            decky.logger.warning(f"vidéos non effacées : {type(e).__name__}")
            return False

    # --- Notices ---
    async def _man_run(self, g, lang, fn, *args):
        """Lance une action, puis rend l'état de la notice ; une erreur est rendue avec lui, jamais l'adresse (identifiants)."""
        err = ""
        try:
            await fn(*args)
        except (SSError, VideoError) as e:
            err = "late" if getattr(e, "late", False) else str(e)  # late : ce jeu seulement, ScreenScraper n'est pas en panne
        except Exception as e:
            decky.logger.warning(f"notice « {g['name']} » : {type(e).__name__}")
            # Fichier choisi à la main : ScreenScraper n'y est pour rien.
            err = "net" if fn is not _fbg else "lent" if isinstance(e, asyncio.TimeoutError) else "format"
        return {**await _bg(lambda: _man_state(g, lang, _man_files(), True)), "error": err}

    # État de la notice d'un jeu. ask : la chercher chez ScreenScraper si ce n'est pas déjà fait (sans la télécharger).
    async def manual_info(self, game: dict = None, lang: str = "fr", ask: bool = False):
        g = _video_game(game)
        async def find():
            if ask and g["console"] and _man_known(g) is None and _ss_dev() and _load().get("ss_user"):
                await _sbg(_man_find, g)
        return await self._man_run(g, lang, find)

    async def manual_library(self, games: list = None, lang: str = "fr"):
        games = [_video_game(g) for g in (games or [])[:3000]]
        def read():
            files, notes = _man_files(), _json_file("manuals.json")
            return {"items": {str(g["appid"]): _man_state(g, lang, files) for g in games}, "used": sum(files.values()),
                    "hand": sum(s for a, s in files.items() if _man_src(notes.get(a)) == "file"), "ss": bool(_ss_dev() and _load().get("ss_user"))}
        return await _bg(read)

    # Télécharge une notice (une à la fois) ; region vide : la meilleure pour cette langue.
    async def manual_get(self, game: dict = None, lang: str = "fr", region: str = ""):
        g = _video_game(game)
        if _man["appid"] or not g["appid"]:
            return {"error": "busy"}
        _man["stop"] = False
        return await self._man_run(g, lang, _sbg, _man_get, g, lang, str(region))

    async def manual_progress(self):
        return {k: _man[k] for k in ("appid", "got", "size")}

    async def manual_stop(self):
        _man["stop"] = True
        return True

    async def manual_set_file(self, game: dict = None, lang: str = "fr", path: str = ""):
        g = _video_game(game)
        return await self._man_run(g, lang, _fbg, 120, _man_set_file, g["appid"], path)

    # Supprime la notice d'un jeu : « Tout télécharger » ne la remettra pas.
    async def manual_remove(self, game: dict = None, lang: str = "fr"):
        g = _video_game(game)
        def rm():
            _man_forget_pages(g["appid"])
            p = _man_path(g["appid"])
            if os.path.exists(p):
                os.remove(p)
            _man_note(g["appid"], skip=True, src=None, region=None, pages=None, page=None, title=None)
        return await self._man_run(g, lang, _bg, rm)

    # Efface les notices téléchargées ; celles ajoutées à la main restent.
    async def manual_clear(self):
        def clear():
            notes = _json_file("manuals.json")
            for a in _man_files():
                if _man_src(notes.get(a)) != "file":
                    _man_forget_pages(a)
                    os.remove(_man_path(a))
                    _json_delete("manuals.json", a)
        _man["stop"] = True
        try:
            await _bg(clear)
            return True
        except OSError as e:
            decky.logger.warning(f"notices non effacées : {type(e).__name__}")
            return False

    # Lecture : forme des pages, puis une image par page.
    async def manual_open(self, appid: int = 0):
        try:
            return {"pages": await _bg(_man_pages, _man_path(appid)), "page": int((_json_file("manuals.json").get(str(int(appid))) or {}).get("page") or 1)}
        except VideoError as e:
            return {"pages": [], "page": 1, "error": str(e)}

    async def manual_page(self, appid: int = 0, n: int = 1, height: int = 1400):
        try:
            return await _bg(_man_page, appid, n, height)
        except Exception as e:
            decky.logger.warning(f"page de notice : {type(e).__name__}")
            return ""

    # Lecteur refermé : la page est retenue, les images des pages sont effacées.
    async def manual_close(self, appid: int = 0, page: int = 1):
        def done():
            if os.path.exists(_man_path(appid)):
                _man_note(int(appid), page=max(1, int(page)))
            _man_forget_pages(appid)
        await _bg(done)
        return True

    async def music_settings(self, enabled: bool = True, volume: float = 0.6):
        data = _load(); data["music_on"] = bool(enabled); data["music_volume"] = max(0.0, min(1.0, float(volume))); _save(data)
        return True

    async def music_audio(self, appid: int = 0):
        t = (_load().get("music") or {}).get(str(int(appid)))
        if not t or not os.path.isfile(t.get("path", "")):
            return None
        path = t["path"]
        def read():
            with open(path, "rb") as f:
                return base64.b64encode(f.read()).decode("ascii")
        ext = os.path.splitext(path)[1].lower().lstrip(".")
        return {"data": await _bg(read), "mime": AUDIO.get(ext, "audio/mpeg"), "volume": t.get("volume", 1.0), "offset": t.get("offset", 0.0)}

    async def music_set_file(self, appid: int = 0, path: str = ""):
        try:
            dst = await _fbg(60, _store_audio, int(appid), path)
        except Exception as e:
            decky.logger.warning(f"musique refusée : {e}")
            return ""
        data = _load(); music = data.setdefault("music", {})
        old = music.get(str(int(appid))) or {}
        music[str(int(appid))] = {"path": dst, "title": _title(dst), "volume": old.get("volume", 1.0), "offset": 0.0}
        _save(data)
        await _bg(_clean_audio, int(appid), dst)
        return _title(dst)

    async def music_set_volume(self, appid: int = 0, volume: float = 1.0):
        data = _load(); t = (data.get("music") or {}).get(str(int(appid)))
        if t:
            t["volume"] = max(0.0, min(1.0, float(volume))); _save(data)
        return True

    # Renomme le morceau d'un jeu (le fichier ne change pas) ; un nom vide remet celui d'origine. Rend le nom affiché.
    async def music_rename(self, appid: int = 0, name: str = ""):
        data = _load(); t = (data.get("music") or {}).get(str(int(appid)))
        if not t:
            return ""
        name = " ".join(str(name).split())[:120]
        t.pop("name", None)
        if name and name != _track_name(t):
            t["name"] = name
        _save(data)
        return _track_name(t)

    async def music_remove(self, appid: int = 0):
        data = _load(); (data.get("music") or {}).pop(str(int(appid)), None); _save(data)
        shutil.rmtree(_music_dir(int(appid)), ignore_errors=True)
        return True

    # Reprend les musiques choisies dans ThemeDeck (liens physiques : rien n'est dupliqué sur le disque).
    async def music_import_themedeck(self):
        have = _load().get("music") or {}
        new = {}
        try:
            tracks = await _fbg(20, _themedeck_tracks)
        except Exception as e:
            decky.logger.warning(f"import ThemeDeck : {type(e).__name__}")
            return 0
        for appid, t in tracks.items():
            if appid in have and os.path.isfile(have[appid].get("path", "")):
                continue
            try:
                dst = await _fbg(60, _store_audio, int(appid), t["path"])
            except Exception as e:
                decky.logger.warning(f"import ThemeDeck {appid} : {e}")
                continue
            new[appid] = {"path": dst, "title": _title(dst), "volume": float(t.get("volume", 1.0)), "offset": float(t.get("start_offset", 0.0))}
        _update(lambda d: d.setdefault("music", {}).update(new))
        for appid, t in new.items():
            await _bg(_clean_audio, int(appid), t["path"])
        return len(new)

    # --- YouTube ---
    async def yt_status(self):
        tool = _yt_tool()
        return {"ready": bool(tool and _js_runtime()), "tool": tool[2] if tool else "", "js": bool(_js_runtime())}

    # Installe l'outil YouTube de Kumo : yt-dlp officiel (~3 Mo) et, s'il n'y a aucun moteur JavaScript, Deno (~40 Mo compressé).
    async def yt_install(self):
        d = _yt_dir()
        try:
            data, _ = await _bg(_http, YTDLP_URL, None, 60 * 1024 * 1024)
            # Programmes téléchargés puis exécutés : comparés à l'empreinte publiée avec leur version.
            if not await _bg(_sha_ok, data, YTDLP_SUMS, "yt-dlp"):
                decky.logger.warning("yt-dlp : empreinte différente de celle publiée, fichier refusé")
                return "Téléchargement refusé : fichier différent de celui publié"
            def _write_ytdlp():
                tmp = os.path.join(d, "yt-dlp.tmp")
                with open(tmp, "wb") as f:
                    f.write(data)
                os.replace(tmp, os.path.join(d, "yt-dlp"))
            await _bg(_write_ytdlp)
            if not _js_runtime():
                import io
                import zipfile
                z, _ = await _bg(_http, DENO_URL, None, 200 * 1024 * 1024)
                if not await _bg(_sha_ok, z, DENO_URL + ".sha256sum", "deno-x86_64-unknown-linux-gnu.zip"):
                    decky.logger.warning("Deno : empreinte différente de celle publiée, fichier refusé")
                    return "Téléchargement refusé : fichier différent de celui publié"
                def _extract_deno():
                    tmp = os.path.join(d, "deno.tmp")
                    with zipfile.ZipFile(io.BytesIO(z)) as zf:
                        with zf.open("deno") as src, open(tmp, "wb") as dst:
                            shutil.copyfileobj(src, dst)
                    os.chmod(tmp, 0o755)
                    os.replace(tmp, os.path.join(d, "deno"))
                await _bg(_extract_deno)
            return ""
        except Exception as e:
            decky.logger.warning(f"installation de l'outil YouTube : {e}")
            return "Téléchargement impossible : vérifie la connexion"

    async def yt_search(self, query: str = "", limit: int = 12):
        if not _yt_base():
            return {"error": "notool"}
        q = " ".join(str(query).split())[:120]
        if not q:
            return {"items": []}
        try:
            code, out, err = await _yt_run(["--skip-download", "--flat-playlist", "--dump-json", f"ytsearch{max(1, min(int(limit), 20))}:{q}"], 90)
        except Exception as e:
            decky.logger.warning(f"recherche YouTube : {e}")
            return {"error": "net"}
        items = []
        for line in out.splitlines():
            try:
                j = json.loads(line)
            except Exception:
                continue
            vid = j.get("id")
            if not vid:
                continue
            items.append({"id": vid, "title": j.get("title") or "", "channel": j.get("channel") or j.get("uploader") or "",
                          "duration": j.get("duration") or 0, "thumb": f"https://i.ytimg.com/vi/{vid}/mqdefault.jpg"})
        if not items and code != 0:
            decky.logger.warning(f"recherche YouTube échouée : {err[-400:]}")
            return {"error": "net"}
        return {"items": items}

    # Télécharge la piste audio (m4a, lisible telle quelle, sans ffmpeg) et en fait la musique du jeu.
    async def yt_download(self, appid: int = 0, video: str = ""):
        if not _yt_base():
            return {"error": "notool"}
        vid = "".join(c for c in str(video) if c.isalnum() or c in "-_")[:20]
        if not vid:
            return {"error": "id"}
        import tempfile
        tmp = tempfile.mkdtemp(prefix="dl-", dir=_yt_dir())
        try:
            for k in range(YT_TRIES):
                code, out, err = await _yt_run([*([] if k % 2 else YT_FAST), "-f", "bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio",
                                                "--fixup", "never", "--restrict-filenames", "--no-continue",
                                                "-P", tmp, "-o", "%(title).120B [%(id)s].%(ext)s", f"https://www.youtube.com/watch?v={vid}"], 600)
                if code == 0 or (k and "HTTP Error 403" not in err):
                    break
        except Exception as e:
            decky.logger.warning(f"téléchargement YouTube : {e}")
            shutil.rmtree(tmp, ignore_errors=True)
            return {"error": "net"}
        files = [os.path.join(tmp, f) for f in os.listdir(tmp)]
        files = [f for f in files if os.path.splitext(f)[1].lower().lstrip(".") in AUDIO]
        if code != 0 or not files:
            decky.logger.warning(f"téléchargement YouTube échoué : {err[-400:]}")
            shutil.rmtree(tmp, ignore_errors=True)
            return {"error": "net"}
        src = files[0]
        title = await self.music_set_file(int(appid), src)
        shutil.rmtree(tmp, ignore_errors=True)
        return {"title": title} if title else {"error": "format"}

    # Adresse directe du son d'une vidéo (sans téléchargement), pour l'écouter avant de la prendre.
    async def yt_stream(self, video: str = ""):
        if not _yt_base():
            return {"error": "notool"}
        vid = "".join(c for c in str(video) if c.isalnum() or c in "-_")[:20]
        if not vid:
            return {"error": "id"}
        try:
            for k in range(YT_TRIES):
                code, out, err = await _yt_run([*([] if k % 2 else YT_FAST), "-f", "bestaudio[ext=m4a]/bestaudio", "-g", f"https://www.youtube.com/watch?v={vid}"], 60)
                url = next((l.strip() for l in out.splitlines() if l.startswith("https://")), "")
                if url:
                    clip = await _bg(_yt_clip, url)
                    if clip is None:
                        return {"url": url}
                    if clip:
                        return {"data": base64.b64encode(clip).decode("ascii"), "mime": "audio/mp4"}
                elif k:
                    break
        except Exception as e:
            decky.logger.warning(f"écoute YouTube : {type(e).__name__}")
            return {"error": "net"}
        decky.logger.warning("écoute YouTube : adresses toutes refusées" if url else f"écoute YouTube échouée : {err[-300:]}")
        return {"error": "net"}

    # --- ProtonDB ---
    # --- RetroAchievements ---
    async def ra_status(self):
        st = _load()
        return {"user": st.get("ra_user") or "", "ok": bool(st.get("ra_user") and st.get("ra_key"))}

    # Vérifie le compte auprès de RetroAchievements avant de l'enregistrer ("" = c'est bon).
    async def ra_set(self, user: str = "", key: str = ""):
        user = "".join(c for c in str(user) if c.isalnum() or c in "_-.")[:40]
        key = "".join(c for c in str(key) if c.isalnum())[:64]
        if not user or not key:
            _update(lambda d: (d.pop("ra_user", None), d.pop("ra_key", None)))
            return ""
        try:
            prof = await _bg(_ra_call, "API_GetUserProfile.php", key, u=user)
        except urllib.error.HTTPError as e:
            decky.logger.warning(f"RetroAchievements a refusé le compte : HTTP {e.code}")
            return "Pseudo ou clé refusés par RetroAchievements" if e.code in (401, 403, 404, 422) else "RetroAchievements a répondu une erreur, réessaie plus tard"
        except Exception as e:
            decky.logger.warning(f"RetroAchievements injoignable : {e}")
            return "RetroAchievements injoignable : vérifie la connexion"
        if not isinstance(prof, dict) or not (prof.get("User") or prof.get("ULID")):
            return "Pseudo ou clé refusés par RetroAchievements"
        _update(lambda d: d.update({"ra_user": prof.get("User") or user, "ra_key": key}))
        _update(lambda d: d.pop("ra_pick", None))
        return ""

    # Carte d'un jeu d'émulation : console, jeu retrouvé par son nom, progression de l'utilisateur.
    # other : passe au candidat suivant (« Pas le bon jeu ? »), retenu pour ce raccourci.
    # La console du jeu est-elle prise en charge par RetroAchievements ? (la fiche cache sinon le bouton Succès)
    async def ra_supported(self, appid: int = 0, account: str = ""):
        vdf = _shortcuts_file("".join(c for c in str(account) if c.isdigit()))
        launch = await _bg(_shortcut_launch, vdf, int(appid) & 0xFFFFFFFF) if vdf else ""
        return bool(_ra_console(launch)[0])

    async def ra_game(self, appid: int = 0, name: str = "", account: str = "", other: int = 0):
        import time
        appid = int(appid) & 0xFFFFFFFF
        vdf = _shortcuts_file("".join(c for c in str(account) if c.isdigit()))
        launch = await _bg(_shortcut_launch, vdf, appid) if vdf else ""
        cons, m = _ra_console(launch)
        if not cons:
            return {"unsupported": True}
        cid, cname = cons
        st = _load()
        user, key = st.get("ra_user"), st.get("ra_key")
        out = {"console": cname, "consoleId": cid}
        if not (user and key):
            out["nokey"] = True
            return out
        # Liste des jeux de la console (avec succès), gardée 7 jours.
        lst = _json_file("ra_games.json").get(str(cid))
        if not lst or time.time() - lst.get("at", 0) > 7 * 24 * 3600:
            try:
                games = await _bg(_ra_call, "API_GetGameList.php", key, i=cid, f=1)
                lst = {"at": time.time(), "games": [[g.get("ID"), g.get("Title", ""), g.get("NumAchievements", 0)] for g in games or [] if g.get("ID")]}
                _json_store("ra_games.json", str(cid), lst, 80)
            except Exception as e:
                decky.logger.warning(f"liste RetroAchievements : {e}")
                if not lst:
                    out["error"] = "net"
                    return out
        # Candidats : nom du raccourci, puis nom du fichier de la ROM (sans tronquer sur les apostrophes).
        rom = ""
        if m:
            before = launch[:m.start()]
            q = '"' if before.rfind('"') > before.rfind("'") and before.count('"') % 2 == 1 else ("'" if before.count("'") % 2 == 1 else "")
            rest = launch[m.end():]
            rom = (rest.split(q)[0] if q else (rest.split()[0] if rest.split() else "")).strip()
        wanted = [w for w in {_ra_norm(name), _ra_norm(rom)} if w]
        scored = []
        for gid, title, n in lst["games"]:
            if "~" in title:  # hacks, homebrew, tests…
                continue
            t = _ra_norm(title)
            best = 0
            for w in wanted:
                if t == w:
                    best = max(best, 100)
                elif t.startswith(w + " ") or w.startswith(t + " "):
                    best = max(best, 80)
                else:
                    a, b = set(t.split()), set(w.split())
                    if a and b:
                        best = max(best, int(60 * len(a & b) / len(a | b)))
            if best >= 35:
                scored.append((best, gid, title))
        scored.sort(key=lambda x: -x[0])
        if not scored:
            out["notfound"] = True
            return out
        picks = st.get("ra_pick") or {}
        idx = int(picks.get(str(appid), 0))
        if other:
            idx = (idx + 1) % min(len(scored), 5)
            _update(lambda d: d.setdefault("ra_pick", {}).__setitem__(str(appid), idx))
        idx = min(idx, len(scored) - 1)
        gid, title = scored[idx][1], scored[idx][2]
        out.update({"gameId": gid, "title": title, "choices": min(len(scored), 5)})
        # Progression : gardée 15 minutes.
        ck = f"{gid}:{user}"
        c = _json_file("ra_progress.json").get(ck)
        # « list » (0.4.25) : la liste complète, pour la fenêtre façon chasse aux succès ; les anciennes entrées sont redemandées.
        if not c or "list" not in c or time.time() - c.get("at", 0) > 15 * 60:
            try:
                info = await _bg(_ra_call, "API_GetGameInfoAndUserProgress.php", key, g=gid, u=user)
            except Exception as e:
                decky.logger.warning(f"progression RetroAchievements : {e}")
                if not c or "list" not in c:
                    out["error"] = "net"
                    return out
                info = None
            if info is not None:
                achs = list((info.get("Achievements") or {}).values())
                earned = [a for a in achs if a.get("DateEarned") or a.get("DateEarnedHardcore")]
                earned.sort(key=lambda a: a.get("DateEarnedHardcore") or a.get("DateEarned") or "", reverse=True)
                locked = sorted([a for a in achs if not (a.get("DateEarned") or a.get("DateEarnedHardcore"))], key=lambda a: a.get("DisplayOrder", 0))
                badges = [{"url": f"{RA_MEDIA}/Badge/{a.get('BadgeName')}.png", "on": True, "title": a.get("Title", "")} for a in earned[:8]]
                badges += [{"url": f"{RA_MEDIA}/Badge/{a.get('BadgeName')}_lock.png", "on": False, "title": a.get("Title", "")} for a in locked[:max(0, 8 - len(badges))]]
                players = int(info.get("NumDistinctPlayers") or 0)

                def when(a):
                    import calendar
                    try:
                        return calendar.timegm(time.strptime(str(a.get("DateEarnedHardcore") or a.get("DateEarned"))[:19], "%Y-%m-%d %H:%M:%S"))
                    except Exception:
                        return 0
                # Chaque succès : rareté = part des joueurs du jeu qui l'ont (null si le site ne donne pas de joueurs).
                full = []
                for a in earned + locked:
                    done = bool(a.get("DateEarned") or a.get("DateEarnedHardcore"))
                    full.append({"id": str(a.get("ID") or ""), "name": str(a.get("Title") or ""), "desc": _clean_text(a.get("Description"), 300),
                                 "done": done, "when": when(a) if done else 0, "pts": int(a.get("Points") or 0),
                                 "img": f"{RA_MEDIA}/Badge/{a.get('BadgeName')}{'' if done else '_lock'}.png",
                                 "pct": round(100 * int(a.get("NumAwarded") or 0) / players, 1) if players else None})
                c = {"at": time.time(), "total": len(achs), "earned": len(earned),
                     "points": sum(int(a.get("Points") or 0) for a in earned),
                     "pointsTotal": sum(int(a.get("Points") or 0) for a in achs), "badges": badges, "list": full, "players": players}
                _json_store("ra_progress.json", ck, c, 500)
        out.update({k: v for k, v in c.items() if k != "at"})
        return out

    # Description courte d'un jeu Steam (API publique de la boutique, dans la langue choisie, sinon en anglais).
    # Gardée 90 jours (1 jour si vide) ; le texte est seulement affiché sur la fiche, avec un lien vers la boutique.
    async def steam_about(self, appid: int = 0, lang: str = "english"):
        import html
        import re
        import time
        appid = int(appid)
        lang = "".join(c for c in str(lang) if c.isalpha())[:20] or "english"
        key = f"{appid}:{lang}"
        c = _json_file("about.json").get(key)
        # « cats » : catégories de la boutique (modes de jeu : écran partagé, coop…) ; anciennes entrées sans : relues.
        if c and "genres" in c and time.time() - c.get("at", 0) < (ABOUT_TTL if c.get("text") else 24 * 3600):
            return c
        url = f"https://store.steampowered.com/api/appdetails?appids={appid}&l={lang}&filters=basic,categories,genres"
        try:
            data, _ = await _bg(_http, url, None, 4 * 1024 * 1024)
            d = (json.loads(data).get(str(appid)) or {}).get("data") or {}
        except Exception as e:
            decky.logger.warning(f"description Steam : {e}")
            return c or {"error": "net"}
        text = html.unescape(re.sub(r"<[^>]+>", " ", d.get("short_description") or ""))
        text = re.sub(r"\s+", " ", text).strip()
        if not text and lang != "english":
            try:
                en_url = f"https://store.steampowered.com/api/appdetails?appids={appid}&l=english&filters=basic"
                en_data, _ = await _bg(_http, en_url, None, 4 * 1024 * 1024)
                en_d = (json.loads(en_data).get(str(appid)) or {}).get("data") or {}
                text = html.unescape(re.sub(r"<[^>]+>", " ", en_d.get("short_description") or ""))
                text = re.sub(r"\s+", " ", text).strip()
            except Exception as e:
                decky.logger.warning(f"description Steam (anglais) : {type(e).__name__}")
                return c or {"error": "net"}
        cats = [int(x.get("id")) for x in (d.get("categories") or []) if str(x.get("id", "")).isdigit()]
        genres = [{"id": int(x.get("id")), "name": str(x.get("description", ""))} for x in (d.get("genres") or []) if str(x.get("id", "")).isdigit()]
        out = {"at": time.time(), "text": text[:600], "cats": cats, "genres": genres}
        _json_store("about.json", key, out, 1500)
        return out

    # Avis des joueurs d'un jeu de la boutique Steam qui n'est pas dans la bibliothèque (jeu Epic, GOG… relié à sa
    # fiche Steam) : Steam ne les donne qu'aux jeux possédés. API publique de la boutique, gardés 7 jours.
    async def steam_reviews(self, appid: int = 0):
        import time
        import urllib.parse
        appid = int(appid)
        if appid <= 0:
            return {}
        key = str(appid)
        c = _json_file("reviews.json").get(key)
        if c and time.time() - c.get("at", 0) < 7 * 24 * 3600:
            return c
        q = json.dumps({"ids": [{"appid": appid}], "context": {"language": "english", "country_code": "US"}, "data_request": {"include_reviews": True}})
        url = "https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=" + urllib.parse.quote(q)
        try:
            data, _ = await _bg(_http, url, None, 1024 * 1024)
            items = (json.loads(data).get("response") or {}).get("store_items") or []
            sm = ((items[0] if items else {}).get("reviews") or {}).get("summary_filtered") or {}
            out = {"at": time.time(), "score": int(sm.get("review_score") or 0), "pct": int(sm.get("percent_positive") or 0)}
        except Exception as e:
            decky.logger.warning(f"avis Steam : {e}")
            return c or {"error": "net"}
        _json_store("reviews.json", key, out, 1500)
        return out

    # « À propos » d'un jeu hors Steam :
    # - Jeu PC (Epic, GOG…) : Boutique Steam → Wikipédia → IGDB.
    # - Jeu émulé : ScreenScraper (métadonnées conservées) → Wikipédia → Boutique Steam (nom exact) → IGDB.
    # Gardé 90 jours (1 jour si rien n'est trouvé ou si ScreenScraper était indisponible).
    async def game_about(self, appid: int = 0, name: str = "", lang: str = "en", emulated: bool = False, console: str = "", rom: str = ""):
        import time
        langs = [x for x in str(lang).split("|") if x in SS_LANGS] or ["fr" if str(lang).startswith("fr") else "en"]
        lang = "|".join(dict.fromkeys(langs))
        key = f"sc:{int(appid)}:{lang}"
        c = _json_file("about.json").get(key)
        # Choix manuel (« Pas le bon jeu ? ») : toujours conservé jusqu'à réinitialisation.
        if c and c.get("manual"):
            return c
        # Raccourci renommé : l'ancien texte peut décrire un autre jeu, on cherche avec le nouveau nom.
        # (Entrée d'avant la 0.4.61 : sans nom noté, elle est gardée jusqu'à son terme.)
        if c and c.get("nm") not in (None, str(name)):
            c = None
        # Jeu Epic, GOG… : numéro Steam donné par Unifideck (un résultat gardé sans ce lien est refait une fois).
        sid = 0 if emulated else await _bg(_store_steam_id, appid)
        # v12 : correspondance stricte anti-mauvais jeu + repli complet ScreenScraper → Wikipédia → Steam → IGDB.
        if c and c.get("v") == 12 and int(c.get("ufd") or 0) == sid and time.time() - c.get("at", 0) < _keep_for(c, c.get("src"), ABOUT_TTL):
            return c
        try:
            out = await (_sbg if emulated else _bg)(_game_about, str(name), lang, bool(emulated), str(console), str(rom)[:200], sid)
        except Exception as e:
            decky.logger.warning(f"À propos « {name} » : {e}")
            return c or {"error": "net"}
        # Panne de réseau : rien n'est noté, et une bonne description déjà connue reste en place.
        if out.get("error"):
            return c if c and c.get("src") else out
        if out.get("retry") == "net" and c and c.get("src") and not c.get("retry") and int(c.get("ufd") or 0) == sid:
            return c
        out["at"] = time.time()
        out["v"] = 12
        out["nm"] = str(name)
        if sid:
            out["ufd"] = sid
        _json_store("about.json", key, out, 1500)
        return out

    # Recherche manuelle « Pas le bon jeu ? » pour À propos (ScreenScraper, Wikipédia, Steam, IGDB).
    async def about_search(self, query: str = "", lang: str = "en", emulated: bool = False, console: str = ""):
        langs = [x for x in str(lang).split("|") if x in SS_LANGS] or ["fr" if str(lang).startswith("fr") else "en"]
        lang = "|".join(dict.fromkeys(langs))
        try:
            items = await (_sbg if emulated else _bg)(_about_search, str(query)[:120], lang, bool(emulated), str(console))
            return {"items": items}
        except Exception as e:
            decky.logger.warning(f"recherche À propos « {query} » : {e}")
            return {"items": [], "error": "net"}

    # Mémorise le candidat choisi à la main dans « Pas le bon jeu ? » (À propos).
    async def about_pick(self, appid: int = 0, lang: str = "en", item: dict = None):
        import time
        if not isinstance(item, dict) or item.get("src") not in ("ss", "wiki", "steam", "igdb"):
            return {"error": "bad"}
        langs = [x for x in str(lang).split("|") if x in SS_LANGS] or ["fr" if str(lang).startswith("fr") else "en"]
        lang = "|".join(dict.fromkeys(langs))
        key = f"sc:{int(appid)}:{lang}"
        old = _json_file("about.json").get(key) or {}
        # Conserve les métadonnées ScreenScraper (année, genre, joueurs) si le candidat choisi n'en a pas.
        keep = {k: old[k] for k in ("year", "year_region", "genre", "genre_en", "players") if old.get(k)}
        clean = {k: item[k] for k in ("src", "sid", "title", "text", "lang", "url", "meta", "year", "year_region", "genre", "genre_en", "players", "cats", "genres") if k in item and item[k] not in (None, "")}
        out = {**keep, **clean, "manual": True, "at": time.time(), "v": 12}
        _json_store("about.json", key, out, 1500)
        return out

    # Réinitialise un choix manuel À propos pour revenir à la détection automatique.
    async def about_reset(self, appid: int = 0, lang: str = "en"):
        langs = [x for x in str(lang).split("|") if x in SS_LANGS] or ["fr" if str(lang).startswith("fr") else "en"]
        lang = "|".join(dict.fromkeys(langs))
        _json_delete("about.json", f"sc:{int(appid)}:{lang}")
        return {"ok": True}

    # Infos déjà en cache (about.json) pour les filtres malins de la Bibliothèque (Coop/Multi local, sans réseau).
    async def about_known(self):
        coop_cats = {9, 24, 37, 38, 39, 44, 48}
        out = {}
        for k, c in _json_file("about.json").items():
            if not isinstance(c, dict):
                continue
            parts = k.split(":")
            aid = parts[1] if parts[0] == "sc" and len(parts) >= 2 else parts[0]
            if not aid.isdigit():
                continue
            cats = c.get("cats") or []
            pmax = max((int(m) for m in re.findall(r"\d+", str(c.get("players") or ""))), default=0)
            coop = 1 if (any(x in coop_cats for x in cats) or pmax >= 2) else 0
            if coop:
                cur = out.get(aid) or {}
                cur["coop"] = 1
                out[aid] = cur
        return out

    # Note de la communauté (platinum, gold…) ; gardée 3 jours, 1 jour si inconnue. Un jeu hors Steam
    # (Epic, GOG…) est d'abord retrouvé dans le magasin Steam par son nom exact.
    async def protondb_get(self, appid: int = 0, name: str = "", steam: bool = True):
        import time
        key = str(int(appid))
        cache = _json_file("protondb.json")
        c = cache.get(key)
        ufd = 0 if steam else await _bg(_store_steam_id, int(key))  # jeu Epic, GOG… : numéro Steam donné par Unifideck
        if c and int(c.get("ufd") or 0) == ufd and time.time() - c.get("at", 0) < (3 if c.get("tier") else 1) * 24 * 3600:
            return c
        async with _pdb_gate():
            out = await self._protondb_fetch(key, name, steam, c, ufd)
        return out

    async def _protondb_fetch(self, key, name, steam, c, ufd=0):
        import time
        sid = key
        if not steam:
            try:
                sid = str(ufd) if ufd else await _bg(_steam_id_by_name, name)
            except Exception as e:
                decky.logger.warning(f"recherche Steam « {name} » : {e}")
                return c or {"error": "net"}
            if not sid:
                out = {"tier": "", "total": 0, "at": time.time()}
                out.update({"ufd": ufd} if ufd else {})
                _json_store("protondb.json", key, out, 3000)
                return out
        try:
            data, _ = await _bg(_http, f"https://www.protondb.com/api/v1/reports/summaries/{sid}.json", None, 64 * 1024)
            j = json.loads(data.decode("utf-8"))
            out = {"tier": str(j.get("tier") or ""), "total": int(j.get("total") or 0), "at": time.time()}
        except urllib.error.HTTPError as e:
            if e.code != 404:
                return c or {"error": "net"}
            out = {"tier": "", "total": 0, "at": time.time()}  # aucun rapport pour ce jeu
        except Exception as e:
            decky.logger.warning(f"ProtonDB {key} : {e}")
            return c or {"error": "net"}
        if ufd:
            out["ufd"] = ufd
        _json_store("protondb.json", key, out, 3000)
        return out

    # --- HowLongToBeat ---
    # Durées du jeu (heures) : meilleur résultat pour ce nom, ou celui choisi à la main ; gardé 7 jours.
    # Durée de vie d'un jeu (IGDB) ; « other » passe au résultat suivant (« Pas le bon jeu ? »). Gardée 30 jours, 1 si rien.
    async def life_get(self, appid: int = 0, name: str = "", other: int = 0, console: str = ""):
        appid = int(appid) & 0xFFFFFFFF
        key = str(appid)
        cache = _json_file("life.json")
        c = cache.get(key)
        # Choix manuel (« Pas le bon jeu ? ») : toujours conservé jusqu'à réinitialisation.
        if c and not other and c.get("manual"):
            return c
        if c and not c.get("manual") and c.get("name") != name:
            c = None  # raccourci renommé : durées cherchées avec le nouveau nom
        # Jeu Epic, GOG… : IGDB interrogé par le numéro Steam donné par Unifideck.
        sid = 0 if console else await _bg(_store_steam_id, appid)
        # v4 : l'année départage les jeux du même nom (Need for Speed: Most Wanted, 2005 et 2012). Seuls les jeux émulés
        # sont concernés : les durées des autres, déjà gardées (v3), restent bonnes.
        year = await _bg(_about_year, appid) if console else None
        if c and not other and c.get("v") in ((4,) if console else (3, 4)) and int(c.get("ufd") or 0) == sid and time.time() - c.get("at", 0) < (LIFE_TTL if c.get("items") else 24 * 3600) and c.get("name") == name:
            return c
        if not _igdb_dev():
            return c or {"error": "nodev"}
        try:
            items = await _bg(_life_find, sid or appid, str(name)[:200], str(console), year)
        except IGDBError as e:
            decky.logger.warning(f"IGDB « {name} » : {e}")
            return c or {"error": "net"}
        except Exception as e:
            decky.logger.warning(f"IGDB « {name} » : {type(e).__name__}")
            return c or {"error": "net"}
        out = {"name": name, "items": [], "pick": 0, "at": time.time(), "v": 4}
        if sid:
            out["ufd"] = sid
        if items:
            n = _norm(_title_from_rom(name))
            exact = [i for i, it in enumerate(items) if _norm(it["name"]) == n]
            pick = exact[0] if exact else 0
            if c and c.get("name") == name and c.get("pickId") and c.get("v") == 4:
                pick = next((i for i, it in enumerate(items) if it["id"] == c["pickId"]), pick)
            if other:
                pick = (pick + other) % len(items)
            out.update({"items": items[:8], "pick": min(pick, 7), "pickId": items[pick]["id"]})
            if pick >= 8:
                out.update({"items": [items[pick]] + items[:7], "pick": 0})
        _json_store("life.json", key, out, LIFE_MAX)
        return out

    # Recherche manuelle IGDB pour « Pas le bon jeu ? » sur la tuile Durée de vie.
    async def life_search(self, query: str = "", console: str = ""):
        if not _igdb_dev():
            return {"items": [], "error": "nodev"}
        try:
            items = await _bg(_life_search, str(query)[:120], str(console))
            return {"items": items}
        except Exception as e:
            decky.logger.warning(f"recherche IGDB « {query} » : {e}")
            return {"items": [], "error": "net"}

    # Mémorise un jeu IGDB choisi à la main pour la durée de vie.
    async def life_pick(self, appid: int = 0, name: str = "", item: dict = None):
        if not isinstance(item, dict) or not item.get("id"):
            return {"error": "bad"}
        appid = int(appid) & 0xFFFFFFFF
        clean = {"id": int(item["id"]), "name": str(item.get("name") or name)[:140], "year": item.get("year"),
                 "main": float(item.get("main") or 0), "plus": float(item.get("plus") or 0), "full": float(item.get("full") or 0)}
        out = {"name": str(name), "items": [clean], "pick": 0, "pickId": clean["id"], "manual": True, "at": time.time(), "v": 4}
        _json_store("life.json", str(appid), out, LIFE_MAX)
        return out

    # Réinitialise le choix manuel de durée de vie.
    async def life_reset(self, appid: int = 0):
        _json_delete("life.json", str(int(appid) & 0xFFFFFFFF))
        return {"ok": True}

    # Durées déjà connues (cache IGDB), pour que le Dé et les filtres de la Bibliothèque répondent sans réseau.
    async def life_known(self):
        out = {}
        for k, c in _json_file("life.json").items():
            items = c.get("items") or []
            if items and k.isdigit():
                it = items[min(int(c.get("pick") or 0), len(items) - 1)]
                if (it.get("main") or 0) > 0:
                    out[k] = it["main"]
        return out

    # Notes d'un jeu hors Steam ou émulé (maquette T-B) : ScreenScraper (sur 20) et joueurs d'IGDB (sur 100, dès 10 votes).
    # Gardées 30 jours (1 si rien) ; la note ScreenScraper vient de la fiche déjà gardée pour les résumés.
    async def rating_get(self, appid: int = 0, name: str = "", console: str = "", rom: str = ""):
        appid = int(appid) & 0xFFFFFFFF
        key = str(appid)
        c = _json_file("rating.json").get(key)
        sid = 0 if console else await _bg(_store_steam_id, appid)  # jeu Epic, GOG… : numéro Steam donné par Unifideck
        if c and c.get("name") == name and int(c.get("ufd") or 0) == sid and time.time() - c.get("at", 0) < _keep_for(c, c.get("ss") or c.get("igdb"), LIFE_TTL):
            return c
        out = {"name": name, "ss": 0, "igdb": 0, "votes": 0, "at": time.time()}
        if sid:
            out["ufd"] = sid
        # Une source qui ne répond pas garde sa dernière note connue au lieu de 0.
        old = c if c and c.get("name") == name else {}
        fail = None
        if console in SS_SYSTEMS and _ss_dev() and _load().get("ss_user"):
            try:
                game = await _sbg(_ss_game, console, rom.strip()[:200], name.strip()[:120])
                out["ss"] = int((game or {}).get("note") or 0)
            except Exception as e:
                code = str(e) if isinstance(e, SSError) else "net"
                if code not in ("notfound", "console"):
                    fail = "net" if code in ("net", "threads") else True
                    out["ss"] = int(old.get("ss") or 0)
                if not isinstance(e, SSError):
                    decky.logger.warning(f"note ScreenScraper « {name} » : {type(e).__name__}")
        if _igdb_dev():
            try:
                out["igdb"], out["votes"] = await _bg(_igdb_rating, sid or appid, str(name)[:200], str(console))
                out["igdb"] = out["igdb"] or 0
            except Exception as e:
                fail = "net"
                out["igdb"], out["votes"] = int(old.get("igdb") or 0), int(old.get("votes") or 0)
                decky.logger.warning(f"note IGDB « {name} » : {e if isinstance(e, IGDBError) else type(e).__name__}")
        if fail:
            out["retry"] = fail  # une source n'a pas répondu : redemandée dans une heure (panne) ou demain (quota)
            if fail == "net" and not out["ss"] and not out["igdb"]:
                return out  # rien à garder : redemandé à la prochaine ouverture
        _json_store("rating.json", key, out, LIFE_MAX)
        return out

    # --- Batterie : autonomie par jeu ---
    # Appelé chaque minute pendant une partie : on garde la puissance moyenne du jeu, sur batterie seulement.
    async def power_sample(self, appid: int = 0):
        import time
        b = _bat_read()
        if not b or not appid or not b["discharging"] or b["w"] < 0.5:
            return {"ok": False}
        key = str(int(appid))
        cur = dict(_json_file("power.json").get(key) or {"sum": 0.0, "n": 0})
        if cur["n"] >= POWER_MAX_SAMPLES:
            cur["sum"] *= 0.9
            cur["n"] = int(cur["n"] * 0.9)
        cur = {"sum": cur["sum"] + b["w"], "n": cur["n"] + 1, "at": time.time()}
        _json_store("power.json", key, cur, 500)
        return {"ok": True, "n": cur["n"]}

    # Combien de temps ce jeu peut tourner avec la charge actuelle (minutes), si on l'a assez mesuré.
    async def power_estimate(self, appid: int = 0):
        b = _bat_read()
        if not b:
            return {"battery": False}
        c = _json_file("power.json").get(str(int(appid))) or {}
        n = int(c.get("n", 0))
        if n < POWER_MIN_SAMPLES or not b["wh"]:
            return {"battery": True, "samples": n}
        avg = c["sum"] / n
        return {"battery": True, "samples": n, "watts": round(avg, 1), "minutes": int(b["wh"] / avg * 60)}

    # Tuile Alimentation : santé, manettes, limite de charge et puissance (null : pas réglable sur cette machine).
    async def power_state(self):
        b, lim, tdp = await asyncio.gather(
            _bg(lambda: (_bat_read(), _pad_batteries())), _som_ints("BatteryChargeLimit1", "MaxChargeLevel"),
            _som_ints("TdpLimit1", "TdpLimit", "TdpLimitMin", "TdpLimitMax"))
        bat, pads = b
        return {"health": (bat or {}).get("health", 0), "pads": pads,
                "limit": (lim[0] if 0 < lim[0] < 100 else 100) if lim else None,
                "tdp": {"w": tdp[0], "min": tdp[1], "max": tdp[2]} if tdp and 0 < tdp[1] < tdp[2] else None}

    async def power_set(self, what: str = "", value: int = 0):
        value = int(value)
        if what == "limit" and 50 <= value <= 100:
            ok = await _som("set-property", "BatteryChargeLimit1", "MaxChargeLevel", "i", str(value))
        elif what == "tdp":
            r = await _som_ints("TdpLimit1", "TdpLimitMin", "TdpLimitMax")
            ok = await _som("set-property", "TdpLimit1", "TdpLimit", "u", str(value)) if r and r[0] <= value <= r[1] else None
        else:
            ok = None
        if ok is None:
            decky.logger.warning(f"alimentation : réglage refusé ({what[:10]} {value})")
        return await self.power_state()

    # --- Rareté des succès ---
    # Pourcentage mondial de joueurs ayant chaque succès (API publique de Steam, sans clé), gardé 7 jours.
    # Steam, lui, renvoie 0 % tant que sa propre page de succès n'a pas été ouverte.
    async def ach_rarity(self, appid: int = 0):
        appid = int(appid) & 0xFFFFFFFF
        key = str(appid)
        c = _json_file("rarity.json").get(key)
        if c and time.time() - c.get("at", 0) < (ACH_TTL if c.get("p") else 24 * 3600):
            return c.get("p") or {}
        try:
            p = await _bg(_ach_fetch, appid)
        except Exception as e:
            decky.logger.warning(f"rareté des succès {appid} : {type(e).__name__}")
            return (c or {}).get("p") or {}
        _json_store("rarity.json", key, {"at": time.time(), "p": p}, 400)
        return p

    # --- Tuile de l'accueil ---
    # Jeux offerts chez Epic en ce moment (relus toutes les 3 h, et dès qu'une offre se termine) ; null si Epic ne répond pas.
    async def epic_free(self, fr: bool = True):
        import time
        now = time.time()
        c = _epic_free.get(bool(fr))
        live = lambda items: [i for i in items if i["start"] <= now < i["end"]]
        if c and now - c["at"] < EPIC_TTL and (live(c["items"]) or now - c["at"] < 600):
            return live(c["items"])
        try:
            items = await _bg(_epic_fetch, bool(fr))
        except Exception as e:
            decky.logger.warning(f"jeux offerts Epic : {type(e).__name__}")
            return live(c["items"]) if c else None
        _epic_free[bool(fr)] = {"at": now, "items": items}
        return live(items)

    # Place demandée par un jeu Epic, GOG, Amazon pas encore installé.
    async def store_size(self, appid: int = 0):
        return await _bg(_store_size, appid)

    # Joueurs en ligne sur un jeu Steam (gardé 5 minutes) ; 0 si inconnu.
    async def players_now(self, appid: int = 0):
        import time
        appid = int(appid) & 0xFFFFFFFF
        c = _players.get(appid)
        if c and time.time() - c[0] < PLAYERS_TTL:
            return c[1]
        try:
            n = await _bg(_players_fetch, appid)
        except Exception as e:
            decky.logger.warning(f"joueurs en ligne {appid} : {type(e).__name__}")
            return c[1] if c else 0
        _players[appid] = (time.time(), n)
        return n

    # --- Notes de mise à jour ---
    # Dernière note de patch publiée sur Steam depuis moins de 7 jours (sinon null), gardée 6 heures.
    async def patch_news(self, appid: int = 0):
        import time
        key = str(int(appid))
        c = _json_file("patches.json").get(key)
        old = "/view/" in ((c or {}).get("item") or {}).get("url", "")  # adresse vide gardée par la 0.4.74 et avant
        if c and not old and time.time() - c.get("at", 0) < NEWS_TTL:
            return c.get("item")
        try:
            item = await _bg(_patch_fetch, int(appid))
        except Exception as e:
            decky.logger.warning(f"actualités {appid} : {e}")
            return c.get("item") if c else None
        _json_store("patches.json", key, {"at": time.time(), "item": item}, 600)
        return item
