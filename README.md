# Kumo · Breathe. Play.

[![Dernière version](https://img.shields.io/github/v/release/ludocky/kumo-decky?label=version&color=6C4CF1)](https://github.com/ludocky/kumo-decky/releases/latest) [![Licence BSD-3](https://img.shields.io/badge/licence-BSD--3-8A5CFF)](LICENSE)

**Kumo** est un plugin [Decky Loader](https://decky.xyz) pour Steam Deck (et SteamOS en Big Picture) qui habille l'interface de Steam d'un style doux, coloré et arrondi, et regroupe dans un seul plugin des fonctions qui demandaient jusqu'ici plusieurs plugins.

> 🇬🇧 *Kumo is a Decky Loader plugin that restyles the Steam Deck / Big Picture UI (soft, colourful, rounded) and bundles several features — game artwork, per-game music, HowLongToBeat times, ProtonDB ratings — into one plugin. The UI follows Steam's language: French or English (other languages fall back to English; translations are welcome in `src/i18n.ts`). If a Steam update breaks a Kumo page, Kumo steps aside and shows Steam's original page.*

## Aperçu

<p align="center"><img src="docs/screenshots/home-dark.png" alt="Accueil Kumo, thème Sombre : jeu à reprendre, jeux récents avec leur note ProtonDB, collections" width="860"></p>

| | |
|:---:|:---:|
| <img src="docs/screenshots/game-dark.png" alt="Fiche d'un jeu, thème Sombre" width="420"> | <img src="docs/screenshots/game-light.png" alt="Fiche d'un jeu, thème Clair" width="420"> |
| Fiche d'un jeu : ProtonDB, succès et durée de vie HowLongToBeat | La même en thème Clair |
| <img src="docs/screenshots/library-dark.png" alt="Bibliothèque avec le logo de la boutique et la note ProtonDB sur chaque jaquette" width="420"> | <img src="docs/screenshots/collections-light.png" alt="Collections sur un seul écran" width="420"> |
| Bibliothèque : boutique d'origine et note ProtonDB sur chaque jaquette | Collections sur un seul écran |
| <img src="docs/screenshots/artwork-dark.png" alt="Choix des illustrations depuis SteamGridDB" width="420"> | <img src="docs/screenshots/music-light.png" alt="Musique d'un jeu : fichier, recherche YouTube, volume" width="420"> |
| Illustrations depuis SteamGridDB, sans autre plugin | Musique de chaque jeu |
| <img src="docs/screenshots/panel-dark.png" alt="Panneau Kumo : réglages rapides" width="340"> | <img src="docs/screenshots/quickaccess-dark.png" alt="Volet de droite habillé" width="190"> |
| Panneau Kumo (bouton Steam) | Volet de droite (···) habillé |

*Captures en 1280×800, la résolution de l'écran du Steam Deck.*

## Ce que fait Kumo

### Le bouton Steam : un panneau Kumo
- **Réglages rapides** : luminosité, volume, Wi-Fi, mode avion, mode nuit (filtre chaud doux, ou filtre Kumo sur les écrans qui ne gèrent pas les couleurs, comme beaucoup de TV), ne pas déranger.
- **Apparence** : thème **Clair** ou **Sombre**.
- **Boutons affichés** : style **Xbox**, **PlayStation**, **Nintendo** ou **Steam Deck**, appliqué partout (aide en bas de l'écran comprise).
- **Performance**, **Téléchargements**, **Amis**, et le menu Steam d'origine dans l'onglet de ton profil.
- **Quitter** le jeu en cours (jeux hors Steam compris).

### Les pages de Steam
- **Accueil** : reprise du dernier jeu, jeux récents, collections, amis en ligne, batterie.
- **Bibliothèque** et **collections** (sur un seul écran), avec le logo de la boutique d'origine sur chaque jaquette : Steam, Epic, GOG, Amazon, Ubisoft, EA, Battle.net, itch.io… et, pour l'émulation, le logo de l'émulateur ou de la console émulée. Une **étiquette ProtonDB** (Platine, Or, Argent…) apparaît sur les jaquettes, jeux Epic, GOG ou Amazon compris (retrouvés sur Steam par leur nom).
- **Fiche d'un jeu sur un seul écran** : temps de jeu, dernière partie, succès, place sur le disque, infos (développeur, compatibilité, Proton, **note ProtonDB**) et **durée de vie HowLongToBeat** (histoire, extras, 100 %, ta progression et le temps restant).
- **Recherche** et **barre du haut / du bas** aux couleurs de Kumo, pseudo affiché à côté de l'avatar.
- **Volet de droite** (···) : notifications, amis et discussions, réglages, performance… habillés en cartes, en Clair comme en Sombre.

### Sans autre plugin
- **Illustrations** (jaquette, fond, logo, bannière) depuis **SteamGridDB** (clé API gratuite et personnelle) ou un fichier du Deck. Les images sont gardées par Steam.
- **Musique des jeux** : un morceau par jeu, joué en fondu sur la fiche et coupé au lancement. Fichier du Deck, **recherche YouTube** (écoute avant de télécharger), et **import des musiques ThemeDeck** sans place en plus sur le disque.
- **Durée de vie** façon HowLongToBeat.
- **Note ProtonDB** sur les jaquettes et la fiche du jeu.

Kumo suit la langue de Steam : français, ou anglais pour les autres langues. Si une mise à jour de Steam casse une page Kumo, Kumo s'efface et Steam affiche sa page d'origine.

Kumo peut donc remplacer *SteamGridDB*, *ThemeDeck*, *HLTB for Deck* et *ProtonDB Badges*. Chaque partie (menu, pages, volet de droite) peut être coupée séparément dans le menu Decky.

## Installation

1. Télécharger `Kumo.zip` depuis la [**dernière release**](https://github.com/ludocky/kumo-decky/releases/latest) (actuellement **0.3.4**).
2. Dans Decky : ⚙️ **Réglages** → **Développeur** → activer le mode développeur → **Installer un plugin depuis un fichier ZIP**.
3. Appuyer sur le bouton Steam : le panneau Kumo s'ouvre.

Kumo demande **Decky Loader 4** et un Steam récent (décembre 2026 ou plus).

**Mise à jour :** même procédure, Decky remplace l'ancienne version. Tes réglages, illustrations et musiques sont conservés.

**Compatibilité :** testé avec Unifideck, CSS Loader et ProtonDB Badges. Kumo est pensé pour le mode Jeu, mais a surtout été testé en Big Picture lancé depuis le bureau (Deck branché à une TV) : les retours en mode portable sont bienvenus. En Big Picture depuis le bureau, c'est le bureau qui gère le Bluetooth (le panneau propose alors « Réglages Steam »).

## Nouveautés

- **0.3.4** — Coins des volets plus propres (ombre et filtre chaud limités à la forme des volets).
- **0.3.3** — Correction d'un plantage de l'accueil avec Unifideck (ou tout plugin qui modifie la bibliothèque comme TabMaster). *Mise à jour conseillée.*
- **0.3.2** — Bouton Bluetooth seulement quand Steam le gère ; « Il y a 12 min » au lieu d'un texte coupé.
- **0.3.1** — Volet de droite en thème Sombre ; boutons de la fiche ajustés à l'écran du Deck.
- **0.3.0** — Interface en anglais selon la langue de Steam ; filet de sécurité si une page Kumo plante.
- **0.2.0** — Note ProtonDB sur les jaquettes et la fiche des jeux.
- **0.1.0** — Première version publique.

Le détail de chaque version est sur la page [Releases](https://github.com/ludocky/kumo-decky/releases).

## Compiler

```bash
npm install          # ou pnpm install
npm run build        # embarque les polices puis compile dans dist/
bash tools/package.sh   # fabrique out/Kumo.zip
```

Le dossier `tools/` contient aussi de petits scripts de développement qui pilotent le client Steam par son débogueur (CEF, port 8080) : installation, captures, touches.

## Licence

BSD 3-Clause (voir `LICENSE`). Éléments tiers : voir `THIRD_PARTY.md`.

Kumo n'est affilié ni à Valve, ni à Decky Loader, ni aux services cités.
