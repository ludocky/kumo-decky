# Kumo · Breathe. Play.

[![Dernière version](https://img.shields.io/github/v/release/ludocky/kumo-decky?label=version&color=6C4CF1)](https://github.com/ludocky/kumo-decky/releases/latest) [![Licence BSD-3](https://img.shields.io/badge/licence-BSD--3-8A5CFF)](LICENSE) [![Bande-annonce YouTube](https://img.shields.io/badge/bande--annonce-YouTube-FF0000?logo=youtube&logoColor=white)](https://youtu.be/ZYM80Z58WyA)

### Ton Steam Deck. Plus clair, plus beau, et plus simple à piloter.

**Kumo** est un plugin [Decky Loader](https://decky.xyz) gratuit et open source qui redessine l'interface de Steam sur Steam Deck (et SteamOS en Big Picture) : des couleurs franches, des cartes arrondies, des textes bien lisibles, même de loin sur une TV. Tout se pilote à la manette, et chaque page montre les infos utiles. Un seul plugin, à la place de quatre.

> 🇬🇧 ***Your Steam Deck. Cleaner, prettier, and easier to navigate.*** *Trailer: https://youtu.be/ZYM80Z58WyA.* *Kumo is a free, open-source Decky Loader plugin that redesigns the Steam Deck / Big Picture interface: clearer pages, faster controller navigation (L1/R1 between Home, Library and Collections), and the info you need — store logo, ProtonDB rating and Steam Deck compatibility on every cover, HowLongToBeat times, Steam reviews, Metacritic (or a Wikipedia summary for emulated and non-Steam games) and RetroAchievements progress on the game page, a color-coded battery tile with a per-game battery-life estimate, a "New patch" badge with the latest patch notes, an achievement hunter board (your rarest, what's within reach), a screenshot gallery, a "What do I play tonight?" random picker, Steam menus and notifications restyled, SteamGridDB artwork and per-game music, all in one plugin. The UI follows Steam's language: French or English (other languages fall back to English; translations are welcome in `src/i18n.ts`). If a Steam update breaks a Kumo page, Kumo steps aside and shows Steam's original page.*

## Vidéo de présentation

<p align="center"><a href="https://youtu.be/ZYM80Z58WyA"><img src="docs/video-miniature.png" alt="Voir la bande-annonce de Kumo sur YouTube" width="640"></a></p>
<p align="center"><a href="https://youtu.be/ZYM80Z58WyA">▶ Voir la bande-annonce sur YouTube</a> (2 min 13, audio français ou anglais)</p>

## Aperçu

<p align="center"><img src="docs/screenshots/home-dark.png" alt="Accueil Kumo, thème Sombre : tuile Reprendre en diagonale avec le logo du jeu et les boutons Jouer, Fiche et Options, jeux récents avec leur note ProtonDB et leur compatibilité Deck, collections avec l'icône d'un de leurs jeux, tuile Au hasard" width="860"></p>

| | |
|:---:|:---:|
| <img src="docs/screenshots/batterie-dark.png" alt="Accueil, thème Sombre : tuile batterie colorée selon la charge, autonomie estimée pour le jeu à reprendre, pastille Nouveau patch sur une jaquette" width="420"> | <img src="docs/screenshots/nouveautes-light.png" alt="Fiche d'un jeu, thème Clair : pastille Mise à jour dans la bannière et encadré Nouveautés" width="420"> |
| Batterie en couleur, autonomie par jeu, pastille « Nouveau patch » | Fiche d'un jeu : les nouveautés du dernier patch |
| <img src="docs/screenshots/game-dark.png" alt="Fiche d'un jeu, thème Sombre : avis Steam, Metacritic et durées HowLongToBeat en capsules" width="420"> | <img src="docs/screenshots/game-light.png" alt="Fiche d'un jeu, thème Clair" width="420"> |
| Fiche d'un jeu : avis Steam, Metacritic et durée de vie en capsules légères | La même en thème Clair |
| <img src="docs/screenshots/succes-dark.png" alt="Chasseurs de succès : tes plus rares et ceux à portée de main" width="420"> | <img src="docs/screenshots/dice-dark.png" alt="Je joue à quoi ce soir ? : roulette et filtres" width="420"> |
| Chasseurs de succès : tes plus rares, ceux à portée de main | « Je joue à quoi ce soir ? » : la roulette et ses filtres |
| <img src="docs/screenshots/library-dark.png" alt="Bibliothèque avec le logo de la boutique et la note ProtonDB sur chaque jaquette" width="420"> | <img src="docs/screenshots/collections-light.png" alt="Collections sur un seul écran" width="420"> |
| Bibliothèque : boutique d'origine, note ProtonDB, pastille Deck | Collections sur un seul écran |
| <img src="docs/screenshots/lancement-dark.png" alt="Écran de lancement de Street Fighter 6 : capture du jeu en fond, logo, « Le jeu s'ouvre… depuis 0:53 », étapes passées, tuiles temps de jeu, dernière partie et succès, musique en sourdine" width="420"> | <img src="docs/screenshots/consoles-dark.png" alt="Bibliothèque, onglet Consoles : logo de la console dans un petit rond blanc en bas de chaque jaquette (GameCube, Xbox 360)" width="420"> |
| Écran de lancement : il tient jusqu'à l'arrivée du jeu | Jeux émulés : le logo de la console sur la jaquette |
| <img src="docs/screenshots/artwork-dark.png" alt="Choix des illustrations depuis SteamGridDB" width="420"> | <img src="docs/screenshots/music-light.png" alt="Musique d'un jeu : fichier, recherche YouTube, volume" width="420"> |
| Illustrations depuis SteamGridDB, sans autre plugin | Musique de chaque jeu |
| <img src="docs/screenshots/power-dark.png" alt="Menu Marche/arrêt au style Kumo" width="420"> | <img src="docs/screenshots/panel-dark.png" alt="Panneau Kumo : réglages rapides" width="340"> |
| Menus de Steam au style Kumo (ici Marche/arrêt) | Panneau Kumo (bouton Steam) |
| <img src="docs/screenshots/quickaccess-dark.png" alt="Volet de droite habillé" width="190"> | |
| Volet de droite (···) habillé | |

<p align="center"><img src="docs/screenshots/batterie-couleurs.png" alt="Tuile batterie de l'accueil à 64, 41, 22 et 9 % : vert, jaune, orange et rose, avec l'autonomie estimée pour SSX 3" width="860"></p>
<p align="center">La tuile batterie suit la charge, et estime combien de temps tu peux encore jouer au jeu à reprendre.</p>

<p align="center"><img src="docs/screenshots/patch-nouveautes.png" alt="Pastille Nouveau patch sur la jaquette de Slay the Spire 2, pastille Mise à jour dans la bannière et encadré Nouveautés de la fiche" width="860"></p>
<p align="center">Un jeu vient d'être mis à jour : pastille sur la jaquette, puis les nouveautés sur sa fiche (Y pour lire les notes, X pour masquer).</p>

*Captures en 1280×800, la résolution de l'écran du Steam Deck.*

## Sur le Deck en mode portable

En mode Jeu, Steam agrandit son interface sur l'écran du Deck : Kumo passe alors tout seul au style **Portable**, avec de plus grosses tuiles pensées pour le pouce. Sur une TV ou un grand écran, rien ne change.

> 🇬🇧 *In Game Mode on the Deck's own screen, Kumo switches to its "Handheld" style with bigger tiles. Nothing changes on a TV or a large screen.*

<p align="center"><img src="docs/screenshots/deck-portable-accueil.png" alt="Steam Deck en mode portable, accueil Kumo : jeu à reprendre en grande vitrine avec son logo et le bouton Jouer, rangée de grandes jaquettes" width="860"></p>

| | |
|:---:|:---:|
| <img src="docs/screenshots/deck-portable-bibliotheque.png" alt="Bibliothèque Portable : filtres en boutons ronds de couleur et 4 grandes jaquettes par rangée" width="420"> | <img src="docs/screenshots/deck-portable-collections.png" alt="Collections Portable : 6 grandes tuiles de couleur avec trois jaquettes en éventail" width="420"> |
| Bibliothèque : filtres ronds, 4 grandes jaquettes par rangée | Collections : 6 grandes tuiles, jaquettes en éventail |
| <img src="docs/screenshots/deck-portable-fiche.png" alt="Fiche d'un jeu Portable : vitrine en diagonale, actions en boutons ronds, temps de jeu, à propos et durée de vie" width="420"> | <img src="docs/screenshots/deck-portable-panneau.png" alt="Panneau Kumo ouvert avec le bouton Steam : réglages rapides" width="420"> |
| Fiche d'un jeu : tout sur un écran | Panneau Kumo (bouton Steam) |
| <img src="docs/screenshots/deck-portable-consoles.png" alt="Bibliothèque Portable, filtre Consoles : pastilles Nintendo GameCube 69, Xbox 360 40, PlayStation 3 16, Arcade 4, Nintendo Switch" width="420"> | <img src="docs/screenshots/deck-portable-fiche-emu.png" alt="Fiche d'Animal Crossing émulé : rond GameCube sur l'image, tuile Console, Nintendo GameCube · Dolphin · roms/gc" width="420"> |
| Filtre Consoles : une pastille et le logo de chaque machine | Fiche d'un jeu émulé : console, émulateur, dossier |
| <img src="docs/screenshots/deck-portable-lancement.png" alt="Écran de lancement en mode Portable : capture du jeu en fond, compteur et tuiles d'infos" width="420"> | |
| Écran de lancement en Portable | |

## Ce que fait Kumo

### Design
- **Couleurs franches, cartes arrondies, textes larges** : lisible sur l'écran du Deck comme de loin sur une TV.
- **Thèmes Clair et Sombre**, qui s'appliquent d'un coup à toutes les pages, au panneau Kumo et au volet de droite (···).
- **Icônes de boutons** au style **Xbox**, **PlayStation**, **Nintendo** ou **Steam Deck**, partout (barre d'aide du bas comprise).
- **Barres du haut et du bas** aux couleurs de Kumo : horloge, batterie, pseudo à côté de l'avatar, recherche.

### Navigation
- **Tout se pilote à la manette.** **L1 / R1** pour passer de l'**Accueil** à la **Bibliothèque**, puis aux **Collections**.
- L'accueil, les collections et la fiche d'un jeu **tiennent chacun sur un écran** : pas besoin de défiler pour trouver.
- Dans la bibliothèque, le jeu sélectionné **s'agrandit**, son nom défile s'il est long, et une barre en haut l'affiche avec **Jouer** et **Détails** à portée de pouce. Les grandes bibliothèques (1 500 jeux et plus) s'ouvrent vite et se chargent au fur et à mesure qu'on descend.
- Le **bouton Steam** ouvre le panneau Kumo ; **L1 / R1** y passent d'une rubrique à l'autre.

### Les pages
- **Accueil** : le dernier jeu à reprendre (son logo, **Jouer**, sa fiche et ses options en un geste), les jeux récents, tes collections (chacune avec l'icône d'un de ses jeux), les amis en ligne, la batterie, et une **légende discrète des icônes** dans la barre du bas.
- **Batterie** : la tuile de l'accueil change de couleur selon la charge (vert, jaune, orange, puis rose qui clignote sous 15 %). En portable, Kumo mesure ce que consomme chaque jeu et affiche **combien de temps tu peux encore jouer au jeu à reprendre** (après 20 minutes de jeu sur batterie).
- **Coin rose « Nouveau patch »** sur la jaquette des jeux installés qui ont publié une mise à jour cette semaine (d'après les actualités Steam). Il s'efface quand tu ouvres la fiche, qui montre l'encadré **Nouveautés** : titre et premières lignes des notes, **Y** pour les lire en entier, **X** pour masquer. Désactivable dans le menu Decky.
- **« Je joue à quoi ce soir ? »** (tuile **Au hasard** de l'accueil) : une roulette tire un jeu de ta bibliothèque selon le temps que tu as (< 3 h, < 10 h, long), les jeux jamais lancés ou peu joués, la compatibilité Deck, les jeux installés et la note ProtonDB. **A** pour jouer, **Y** pour relancer.
- **Bibliothèque et collections** : des jaquettes légères. Un **filet fin en bas** donne la **pastille Steam Deck** (Vérifié, Jouable, Non pris en charge) et la **note ProtonDB** (Platine, Or, Argent…), jeux hors Steam compris (retrouvés sur Steam par leur nom). La **boutique d'origine** (Steam, Epic, GOG, Amazon, Ubisoft, EA, Battle.net, itch.io… et, pour l'émulation, la console émulée, lue dans les dossiers d'EmuDeck) est une petite icône ronde devant le nom. Un jeu **non installé** est grisé, et un **reflet de lumière** traverse la jaquette sélectionnée. Chaque collection montre l'icône d'un de ses jeux, tiré au hasard.
- **Fiche d'un jeu** : temps de jeu, dernière partie, succès, place sur le disque, développeur, compatibilité Deck, version de Proton, note ProtonDB, **À propos** (description de la boutique Steam, avis des joueurs Steam, note Metacritic ; pour un jeu hors Steam, sa fiche Steam retrouvée par son nom ou le résumé Wikipédia), **tableau de chasse des succès** (tes plus rares, ce qui reste à portée de main, d'après le pourcentage mondial de Steam), **galerie de tes captures d'écran** (éventail dans la bannière, visionneuse LB / RB), **progression RetroAchievements** pour les jeux d'émulation (badges, succès, points ; compte gratuit et clé personnelle) et **durée de vie HowLongToBeat** (histoire, extras, 100 %) en capsules légères avec des icônes « bulles » de Kumo, et ton temps de jeu à côté (sans prétendre que le jeu est fini).
- **Panneau Kumo** (bouton Steam) : luminosité, volume, Wi-Fi, mode avion, mode nuit (filtre chaud doux, ou filtre Kumo sur les TV qui ne gèrent pas les couleurs), ne pas déranger, performance, téléchargements, amis, et **Quitter** le jeu en cours (jeux hors Steam compris).
- **Écran de lancement** : dès l'appui sur **Jouer**, et **jusqu'à ce que la fenêtre du jeu s'affiche vraiment** (jeux qui compilent leurs shaders, lanceurs, émulateurs). Pendant l'attente : tes **captures du jeu** en fond, le temps écoulé et les étapes passées, des infos qui tournent (temps de jeu, dernière partie, succès, durée HowLongToBeat, ProtonDB, place sur le disque), et la **musique de la fiche en sourdine**. **B** le masque.
- **Jeux émulés** : la console est reconnue d'après le dossier `roms/<console>` (EmuDeck, RetroDECK, ES-DE), sinon l'extension du fichier (`.sfc`, `.gba`…) ou le cœur RetroArch, sinon l'émulateur. **54 logos de console** en couleurs (Nintendo, PlayStation, Xbox, Sega, Atari, SNK, ordinateurs rétro, bornes Capcom et Sega…), sur les jaquettes, le filtre **Consoles** et la fiche (console · émulateur · dossier).
- **Volet de droite** (···) : notifications, amis et discussions (messages en bulles), réglages, performance… en cartes.
- **Menus et notifications de Steam** aux couleurs de Kumo : menu **Marche/arrêt** avec une icône par action, menu des options d'un jeu, bulles de notification (messages d'amis, téléchargements…), en Clair comme en Sombre.

### Fonctions intégrées (sans autre plugin)
- **Illustrations** : change la jaquette, le fond, le logo ou la bannière d'un jeu, et l'icône des jeux hors Steam, depuis **SteamGridDB** (clé API gratuite et personnelle) ou un fichier du Deck. Les images sont gardées par Steam.
- **Musique par jeu** : un fichier du Deck ou une **recherche YouTube** (écoute avant de télécharger), et **import des musiques ThemeDeck** sans place en plus sur le disque. Elle arrive en fondu sur la fiche, et se coupe quand tu lances le jeu.
- **Durée de vie** (moyennes des joueurs d'IGDB : histoire, + extras, 100 %) et **note ProtonDB**.

Kumo peut donc remplacer *SteamGridDB*, *ThemeDeck*, *HLTB for Deck* et *ProtonDB Badges*.

### Fiabilité
- Si une mise à jour de Steam casse quelque chose, **Kumo s'efface : Steam reprend la main** et affiche sa page d'origine, au lieu d'un écran d'erreur.
- Chaque partie (menu, pages, volet de droite) peut être **coupée séparément** dans le menu Decky.
- Kumo suit la **langue de Steam** : français, ou anglais pour les autres langues.
- Aucune statistique envoyée : Kumo ne contacte que les services que tu utilises (SteamGridDB, IGDB, ProtonDB, YouTube, RetroAchievements, Wikipédia, recherche et actualités du magasin Steam), et GitHub pour savoir s'il existe une nouvelle version.

## Installation

1. Télécharger `Kumo.zip` depuis la [**dernière release**](https://github.com/ludocky/kumo-decky/releases/latest) (actuellement **0.4.33**). Pour voir Kumo en action avant d'installer : la [bande-annonce](https://youtu.be/ZYM80Z58WyA).
2. Dans Decky : ⚙️ **Réglages** → **Développeur** → activer le mode développeur → **Installer un plugin depuis un fichier ZIP**.
3. Appuyer sur le bouton Steam : le panneau Kumo s'ouvre.

Kumo demande **Decky Loader 4** et un Steam récent (décembre 2026 ou plus).

**Mise à jour :** depuis la 0.3.7, Kumo prévient quand une nouvelle version sort. Dans le menu Decky de Kumo, « Mettre à jour vers … » la télécharge, et Decky demande de confirmer. Avant la 0.3.7 : même procédure que l'installation. Tes réglages, illustrations et musiques sont conservés.

**Compatibilité :** testé avec Unifideck, CSS Loader et ProtonDB Badges. Kumo est pensé pour le mode Jeu, mais a surtout été testé en Big Picture lancé depuis le bureau (Deck branché à une TV) : les retours en mode portable sont bienvenus. En Big Picture depuis le bureau, c'est le bureau qui gère le Bluetooth (le panneau propose alors « Réglages Steam »).

## Nouveautés

- **0.4.33** — **Menus et aperçu d'image** : la sélection des menus de Steam (menu d'un ami, menus du volet) prend le même violet que le reste de Kumo, en Clair comme en Sombre, sans le halo gris autour du texte ; l'aperçu d'une image du chat se serre autour de l'image, avec « Image » à gauche et « Fermer » à droite, comme sur la maquette.
- **0.4.32** — **Correctif Portable** : sur la petite tuile Durée de vie de la fiche, le titre reste sur une ligne et le nom du jeu défile dans la place restante, aligné avec lui.
- **0.4.31** — **Manette et finitions** : à la manette aussi, la sélection sur les boutons du dernier jeu joué affiche leur action dans le pied de page (avec une icône de manette) ; plus de ligne blanche furtive à l'ouverture d'une fiche en Sombre ; sur la tuile Durée de vie, un nom de jeu trop long défile en boucle.
- **0.4.30** — **Sélection et survol** : la sélection a le même violet partout (fini les écarts entre écrans, Clair comme Sombre), l'option choisie garde son anneau sous la manette, « Reprendre » et « Pause » des téléchargements retrouvent leur ton foncé en Sombre ; à la souris, les boutons du panneau s'éclairent au survol et ceux du dernier jeu joué affichent leur action dans le pied de page ; tuiles de la fiche centrées sous l'image ; plus de contour noir autour de la jaquette en boîte 3D.
- **0.4.29** — **Chat du volet refait** : tout est aligné sur une grille, les messages du vocal deviennent une ligne discrète, les images masquées un rectangle en pointillés, ton avatar s'affiche à droite, l'aperçu de lien prend une carte propre, en-tête et saisie arrondis ; menus et confirmations aux couleurs de Kumo ; le bouton « Voir sur la boutique » n'est plus blanc sur blanc en Clair.
- **0.4.28** — **Chat et téléchargements** : les images du chat s'affichent de nouveau, leur aperçu prend une carte Kumo et se ferme avec Échap ; la zone de saisie perd son cadre gris (flèche d'envoi en blanc) ; un jeu en cours de téléchargement affiche « Téléchargement · 64 % » au lieu de « Jouer ».
- **0.4.27** — **Appel vocal dans le bandeau** : pendant une conversation vocale Steam, le bloc vert carré devient une pastille verte arrondie (avatar rond, halo quand on parle) ; ton pseudo reste à côté de ton avatar au lieu de se coller à celui de ton ami, et la bande noire à droite des avatars disparaît.
- **0.4.26** — **Fond du code (lot 4 de l'audit)** : mises à jour de Kumo, yt-dlp et Deno vérifiées par leur empreinte, une seule façon d'écrire les durées, contrastes plus lisibles en Clair, « Réduire les animations » respecté partout, animations plus légères, moins de recherches coûteuses dans Steam, une ancienne copie de Kumo restée active s'efface, et environ 230 lignes de styles inutiles en moins.
- **0.4.25** — **Manette et finitions (lot 3 de l'audit)** : la fenêtre RetroAchievements prend la mise en page de la chasse aux succès (rareté, points, tes plus rares, à portée de main), bouton Succès caché pour les consoles non prises en charge, sélection rendue après l'écran de lancement et la carte de fin de partie, L1 / R1 du panneau qui déplacent la sélection, « Installer » au lieu de « Jouer » pour un jeu désinstallé, tri « Installés d'abord », À propos Portable lisible jusqu'au bout, bulle « Autres » désactivée par défaut.
- **0.4.24** — **Données et quotas (lot 2 de l'audit)** : une seule demande à ScreenScraper par jeu, le bon jeu vérifié par son nom, plus aucune demande après un quota atteint, échecs passagers redemandés le lendemain, cache allégé, un disque réseau endormi ne bloque plus Kumo, et le Dé tire d'abord parmi les jeux à durée connue (durée « Tout » par défaut).
- **0.4.23** — **Corrections de l'audit (lot 1)** : vraie rareté des succès (elle était à 0 %), « Quitter » le jeu demande un second appui, la musique s'arrête dès qu'un jeu démarre, « Branché » au lieu de « En charge » à la limite de charge, réglages préservés pendant la recherche de mise à jour, images ScreenScraper servies par Kumo (tes identifiants ne passent plus dans l'interface), rubrique du panneau visible sous la manette en Sombre, console choisie visible en Portable Clair.
- **0.4.22** — **Anglais complet** : « Défiler » et « Détails » (Dé) étaient restés en français dans l'interface anglaise.
- **0.4.21** — **Finitions** : dans la fenêtre À propos, Metacritic et les avis Steam ont leur note dans une bulle de couleur (vert, jaune, orange, rouge) et les aides se lisent « Défiler LT RT │ Fermer B » ; « Fermer B » partout en haut des fenêtres ; page Illustrations : la croix et L1 / R1 déplacent le même onglet.
- **0.4.20** — **Favori et notes** : un cœur sur la fiche (juste après Jouer) ajoute ou retire le jeu des Favoris de Steam ; les jeux émulés et hors Steam ont une pastille de notes (joueurs d'IGDB et ScreenScraper, « ★ 74 % · 14/20 »). **Plus d'À propos** pour les raccourcis au nom approximatif (« Darwin Paradox », « Cotton Rock 'n' Roll », « OutRun 2006 », nom d'un contenu additionnel en fin de nom). En Sombre, l'option choisie du panneau Kumo (thème, boutons) se voit de nouveau.
- **0.4.19** — **Boîte 3D plus propre** : plus de filet blanc autour de la jaquette, un bord sombre très fin à la place.
- **0.4.18** — **Durée de vie avec IGDB** : HowLongToBeat bloque maintenant les applications par une vérification anti-robots ; la tuile Durée de vie (et l'écran de lancement, et le filtre de durée du Dé) prend ses durées dans IGDB, la base de jeux de Twitch : Histoire, + extras et 100 %, moyennes des joueurs. Jeux Steam retrouvés par leur numéro Steam, jeux émulés par leur nom et leur console ; gardé 30 jours. IGDB connaît environ 10 000 jeux : sans durée connue, la tuile ne s'affiche pas.
- **0.4.17** — **Noms de fichiers des jeux émulés** : un raccourci nommé comme son fichier (« Ico & Shadow of the Colossus Collection, The (USA, Brazil) (En,Fr,Es) ») retrouve son résumé et sa boîte : Kumo retire les parenthèses et remet l'article devant, et prend le nom du dossier des jeux PS3. Le titre de la fenêtre À propos est nettoyé de la même façon, et les boîtes larges (PS3) restent entières.
- **0.4.16** — **Jaquette en boîte 3D** : en mode TV, la fenêtre À propos montre la jaquette comme une vraie boîte, avec sa tranche. Jeux émulés : la face avant et la vraie tranche de ScreenScraper (dans la région de ta langue), gardées 90 jours ; jeux Steam et jeux sans boîte connue : une tranche dessinée par Kumo, aux couleurs de la jaquette, avec le nom du jeu et le logo de la source. Réglage « Jaquette en boîte 3D » dans le menu Decky pour garder l'ancienne carte.
- **0.4.15** — **Icônes de genres** : dans la fenêtre À propos, la pastille de genre a maintenant son icône (29 icônes dessinées pour Kumo, d'après les genres de ScreenScraper et de Steam) ; nouvelle pastille de genre pour les jeux Steam (« Course automobile · Simulation »…). Les pastilles passent sur une deuxième ligne au lieu de glisser sous le bouton, et l'aide devient « Fermer B ».
- **0.4.14** — **Musique fiable** : en naviguant vite entre l'Accueil et les fiches, la musique du jeu ne se coupe plus juste après s'être lancée.
- **0.4.13** — **Modes de jeu des jeux Steam** : sur la fiche et dans la fenêtre À propos, une pastille dit comment on joue à plusieurs (« Écran partagé · Coop · Versus », « Coop · En ligne »…), d'après les catégories de la boutique Steam. Les jeux émulés gardent « jusqu'à N » joueurs.
- **0.4.12** — **Toutes les notifications façon Kumo** : messages d'amis (avatar, pseudo, début du message), amis en ligne ou en jeu, succès, téléchargements terminés et autres notifications deviennent des bulles animées aux couleurs de Kumo, comme les manettes. Un interrupteur par type dans le menu Decky (« Bulles de notifications »).
- **0.4.11** — **Manettes façon succès Xbox** : quand une manette se connecte ou se déconnecte, la notification de Steam devient une bulle animée avec une phrase au hasard (« Bagarre en vue ?! », « Rage quit détecté. »…), en français ou en anglais selon Steam ; réglage dans le menu Decky. **Fenêtre À propos** : texte qui défile tout seul ou à la manette (Haut/Bas, LT/RT) avec une fine barre, « B Fermer » discret, pastilles sur une ligne. **Succès** : le bouton ne disparaît plus des jeux Steam.
- **0.4.10** — **Fenêtre À propos en TV redessinée** : la jaquette penchée comme une carte avec la console en autocollant, l'icône ronde du jeu, le résumé en grand et des pastilles (console et année de sortie dans ta région avec son drapeau, genre, nombre de joueurs). Sur la fiche : l'année du jeu remplace celle de la console, une pastille « jusqu'à 4 » joueurs avec des manettes, et l'icône du jeu dans la tuile À propos.
- **0.4.9** — **ScreenScraper** : pour les jeux émulés, une 3e source d'images (fonds HD, jaquettes de chaque région, logos, captures) et le **résumé du jeu dans la langue de ton choix** sur la fiche (Wikipédia reste en secours). Connecte ton compte gratuit screenscraper.fr dans le menu Decky de Kumo (chaque compte a son quota par jour). Nouveau réglage « Langue des résumés » (8 langues) pour la boutique Steam, ScreenScraper et Wikipédia ; les résumés sont gardés 90 jours.
- **0.4.8** — **Vignettes de RetroArch dans Illustrations** : pour les jeux émulés, une 2e source d'images à côté de SteamGridDB, sans clé ni compte (jaquettes officielles de chaque région, écran titre, capture en jeu, logo). Kumo retrouve le jeu par le nom de son fichier, puis par son titre, et passe tout seul sur RetroArch quand SteamGridDB n'a rien.
- **0.4.7** — **Noms de consoles plus courts** : Switch, DS, 3DS, Lynx et Jaguar s'affichent sans leur fabricant, comme GameCube.
- **0.4.6** — **Filtre Consoles de la bibliothèque** : les consoles sont classées par ordre alphabétique (et non plus par nombre de jeux), en TV comme en Portable ; « Nintendo GameCube » devient « GameCube ».
- **0.4.5** — **Onglet Steam du panneau Kumo** : après une mise à jour de Kumo, une version précédente restée accrochée au menu de Steam pouvait s'afficher, écrasée, dans « Le menu de Steam » ; Kumo l'écarte maintenant. Pendant une partie, Haut depuis la première ligne du menu de Steam remonte vers la carte du jeu (Reprendre, Manette, Quitter) au lieu de boucler sur Marche/arrêt.
- **0.4.4** — **Illustrations SteamGridDB** : après « Voir plus », la manette se pose sur la première nouvelle image au lieu de rester perdue sur le bouton (il fallait remonter pour retrouver les images).
- **0.4.3** — **Sélection plus claire dans le panneau Kumo** : la rubrique ouverte (Amis, Réglages…) n'a plus d'anneau violet, qu'on prenait pour la sélection ; en thème Sombre, le petit bouton sélectionné (chat d'un ami, etc.) redevient violet avec un contour blanc.
- **0.4.2** — **Finitions des menus** : la légende des icônes se masque quand le panneau Kumo est ouvert ; dans le menu Decky, Magasin et Paramètres montrent enfin quand ils sont sélectionnés, et la ligne d'un plugin n'a plus de cadre gris en trop ; Alimentation et « Basculer vers le bureau » (ou « Quitter le mode Big Picture ») passent en rouge quand on les sélectionne ; les fenêtres de confirmation de Steam prennent le style Kumo, en rouge pour le passage au bureau.
- **0.4.1** — **Historique plus court** : passer d'un onglet à l'autre (Accueil, Bibliothèque, Collections, par le bandeau ou LB / RB) remplace la page au lieu d'en ajouter une. B ramène directement à l'écran d'avant les onglets (la fiche d'un jeu, par exemple) au lieu de repasser par chaque onglet visité.
- **0.4.0** — **Refonte de l'interface**, testée pendant dix bêtas. **A ouvre la fiche du jeu, Y le lance**, partout (Bibliothèque, collections, Accueil, en TV comme en Portable). **Musique du dernier jeu joué sur l'Accueil**, avec un bouton pour la couper et un réglage dans le menu Decky. **Fiches sur un seul écran** : RetroAchievements s'ouvre avec le bouton rond Succès, une mise à jour récente devient une pastille ; la tuile Durée de vie dit quel jeu HowLongToBeat a retenu (« Crazy Taxi · 1 / 6 ») avec une pastille HLTB, et À propos montre le logo Steam ou Wikipédia. **Accueil** : vitrine recadrée sur la partie visible, plus d'air sous l'en-tête, molette pour faire défiler les rangées, icônes de collection sans doublon. **En-tête TV** aligné sur toutes les pages, onglets espacés et cliquables à la souris ou au doigt. **Volume jusqu'à 150 %** dans le panneau Kumo (la part au-delà de 100 % en rouge). **Bibliothèque plus légère** à parcourir. Et tout le travail des lots 1 à 5 : contrastes, anneau de focus unifié, repères L1/R1, légende des icônes, « Je joue à quoi ce soir ? » revu, chasse aux succès, page Musique avec volume, parité TV ↔ Portable.
- **0.3.44** — **Fenêtre de mise à jour** centrée (Oui / Non, avec les notes) au lieu d'une notification, **canal bêta-test** dans le menu Decky pour essayer les versions à venir (retour à la stable en un clic), et correctif du calque de Steam qui restait sur le panneau Kumo en jeu (onglet Profil).
- **0.3.43** — **Visionneuse de captures épurée** : plus de boutons LB et RB de chaque côté de l'image (l'aide du bas les rappelle), et le cadre de sélection suit l'image affichée quand on passe à la suivante avec LB ou RB (l'ancienne vignette ne le gardait plus).
- **0.3.42** — **Nouvelle fiche du jeu « Cinéma »**, en TV et en Portable : l'image du jeu en grand, le logo, les pastilles d'infos (studio, émulateur ou Proton, dossier des jeux ou ProtonDB, place sur le disque) avec leur mini-logo rond, Jouer et les actions en boutons ronds avec leur nom ; en haut à droite, la console (avec son fabricant et son année) ou la boutique, et pour un jeu Steam sa compatibilité Steam Deck en petit badge ; les captures en éventail ; dessous, Temps de jeu, Dernière partie, Durée de vie et À propos. Chaque info n'apparaît qu'une fois. **Fin de l'écran de fermeture sans fin de Steam** : hors du mode Jeu, Big Picture gardait parfois un jeu émulé (Dolphin en flatpak…) « ouvert » après sa fermeture. Son écran au logo qui tourne restait affiché, et le lancement suivant ne montrait que cet écran. Kumo retire maintenant ce jeu fantôme dès que Steam le note fini.
- **0.3.41** — **Fichier du jeu introuvable** : la fiche d'un jeu émulé le signale (Jouer grisé, chemin cherché) et, si le même fichier est rangé ailleurs dans le dossier de la console, « Corriger le raccourci » le reprend. **Illustrations automatiques** (réglage du menu Decky) : les jeux hors Steam sans jaquette, fond ou logo reçoivent la première image SteamGridDB du même jeu, sans jamais remplacer une image choisie. **Résumé après la partie** : en revenant dans Steam, une carte montre la durée, les succès débloqués et les captures prises.
- **0.3.40** — **Bibliothèque et collections (mode TV) : A lance le jeu, Y ouvre sa fiche**, comme en Portable. La barre du jeu sélectionné rappelle ces touches au lieu d'avoir des boutons qu'on ne pouvait pas atteindre sans changer de jeu (un jeu non installé l'indique, « Non installé », et A ouvre sa fiche, où se trouve Installer). L'état installé des jeux Unifideck est juste dès que sa liste arrive, même juste après le démarrage. **Légende des jaquettes** dans la barre du bas, comme sur l'accueil : elle se décale vers la gauche si les touches de Steam prennent le centre. **Fiche d'un jeu hors Steam : le nom et le logo de sa boutique** (Epic Games, GOG, Amazon Games…), en logo rond en haut à gauche de l'image et dans les pastilles, au lieu de « Raccourci hors Steam » ; en Portable aussi.
- **0.3.39** — **La bibliothèque retrouve ta place** : après une fiche, les illustrations ou la musique d'un jeu, le retour te ramène sur ce jeu, même tout en bas de la liste (au lieu du début). Le tri choisi est gardé aussi, dans la bibliothèque et dans chaque collection. **« À propos » trouvé pour plus de jeux hors Steam** : Wikipédia est maintenant cherché au chiffre romain et à l'édition près (« God Of War 3 Remastered » trouve « God of War III »), et par ses redirections (« Mario Smash Football »).
- **0.3.38** — **Jeux émulés : l'écran de lancement part dès que l'émulateur s'affiche** (Steam ne reconnaît pas toujours la fenêtre d'un émulateur, comme Dolphin en flatpak : l'écran restait alors jusqu'à 5 minutes). **Notes de version dans le menu Decky** : un bouton « Nouveautés de la … » les affiche, en français ou en anglais. Durée de vie : « moyennes des joueurs » passe dans l'en-tête de la tuile. **Fiche TV d'un jeu émulé : le logo rond de sa console** en haut à gauche de l'image, et des pastilles avec le nom de la console et de l'émulateur (au lieu de « Raccourci hors Steam »).
- **0.3.37** — **L'écran de lancement se retire quand tu quittes le jeu**, même si Steam n'a pas signalé sa fenêtre (il pouvait rester affiché jusqu'à 5 minutes après la fin de la partie).
- **0.3.36** — **Bibliothèque : toute la liste se charge en descendant.** Après un passage par un autre onglet (Consoles, Favoris…), la liste pouvait s'arrêter aux premières lettres (0-9 et A) : les jaquettes déjà vues gardaient leur ancienne place. Elle se charge aussi quand on fait seulement défiler (joystick droit, pavé tactile, écran tactile), en mode TV comme en Portable.
- **0.3.35** — Bibliothèque en mode TV : les onglets, le nombre de jeux et les trois tris tiennent de nouveau sur une seule ligne (le tri « Installés » passait seul à la ligne depuis l'ajout de l'onglet Consoles).
- **0.3.34** — **Logo ScummVM dessiné pour Kumo** (« SCUMM » au-dessus de « VM », plus lisible dans le rond, sans reprendre le logo du projet), nouvelles captures du README (écran de lancement, consoles, fiche d'un jeu émulé).
- **0.3.33** — **Écran de lancement jusqu'à l'arrivée du jeu** : il ne s'efface plus 2,5 s après « démarré » mais quand la fenêtre du jeu passe au premier plan (jeux lents, émulateurs, lanceurs). Pendant l'attente : tes captures du jeu en fond, le temps écoulé et les étapes passées, des infos qui tournent (temps de jeu, dernière partie, succès, HowLongToBeat, ProtonDB, place sur le disque), et la musique de la fiche en sourdine. Console reconnue aussi hors d'un dossier `roms/` (cœur RetroArch, extension du fichier du jeu comme `.sfc` ou `.gba`). Kumo plus léger : logos Jaguar, Intellivision et ScummVM retracés, le téléchargement passe de 320 à 286 Ko.
- **0.3.32** — **54 logos de console fidèles et en couleurs** : vrais logos des machines (Nintendo 64, SEGA, PlayStation plus épais, Wii, Switch, Game Boy en deux lignes…), adaptés au rond, aussi en petit rond blanc sur les jaquettes en mode TV. **24 nouvelles machines** reconnues dans les dossiers EmuDeck : Game Boy Color, Virtual Boy, Master System, Game Gear, Mega-CD, 32X, Neo Geo Pocket, WonderSwan, 3DO, ColecoVision, Intellivision, Vectrex, Atari Lynx, Jaguar et ST, Amstrad CPC, MSX, ZX Spectrum, Amiga, Apple, Android, ScummVM, plus les bornes Capcom (CPS) et Sega (NAOMI, Model 2/3), qui ne passent plus pour des jeux Dreamcast.
- **0.3.31** — **Nouvelles icônes de console** : Neo Geo (disque « NEO GEO ») et PSP (logo en lignes brisées, en traits épais, enfin lisible dans le rond), sur les jaquettes, les pastilles du filtre Consoles et la fiche des jeux émulés.
- **0.3.30** — **Kumo plus discret au repos** (environ 75 % de calcul en moins sur l'accueil) : l'habillage de la barre du haut réagit aux changements de page au lieu de vérifier toutes les 0,7 seconde ; l'accueil et l'horloge ne se redessinent que quand ils changent ; le panneau Kumo ne relit plus le volume quand il est fermé.
- **0.3.29** — **Bibliothèque plus rapide à ouvrir** (environ 35 % de calcul en moins) : 48 jaquettes à l'ouverture au lieu de 120 (24 en style Portable), la suite arrive à mesure qu'on descend ; images décodées sans bloquer l'interface ; titres longs mesurés une seule fois, après l'animation d'ouverture. Sur TV, la bibliothèque gagne aussi l'onglet **Consoles**.
- **0.3.28** — **Fiche d'un jeu plus légère** : elle ne se redessine plus toutes les 1,5 seconde, seulement quand une info du jeu change (temps de jeu, succès, place sur le disque, images…). Passer directement d'une fiche à une autre reste immédiat.
- **0.3.27** — **Plus léger pendant les jeux** : Kumo met en veille ce qui est caché derrière le jeu (en-tête, styles, pages qui se redessinent, relecture des raccourcis) et espace ses vérifications du menu Steam et du volet de droite. Environ 40 % de calcul en moins pendant une partie, donc un peu plus de batterie pour le jeu. Tout reprend dès le retour dans Steam.
- **0.3.26** — **Consoles des jeux émulés** (EmuDeck) : Kumo lit le dossier `roms/<console>` du raccourci, puis l'émulateur, et reconnaît 30 machines (logo de la marque ou dessin Kumo). Bibliothèque Portable : nouveau filtre **Consoles** avec une pastille par machine et son nombre de jeux. Fiche d'un jeu émulé : rond de la console sur l'image, tuile **Console**, et console · émulateur · dossier sous À propos. Les raccourcis qui ne sont pas des jeux (Plex, YouTube TV, ES-DE) ne comptent plus comme jeux émulés.
- **0.3.25** — **Style « Portable » pour les collections et la fiche d'un jeu** : 6 grandes tuiles de collection par écran avec trois jaquettes en éventail ; fiche en vitrine (image en diagonale, logo, **Jouer**), actions en boutons ronds de couleur à gauche (Succès, Captures, Illustrations, Musique, Manette, Options), temps de jeu, à propos et durée de vie sur un seul écran. La manette passe aussi mieux des filtres aux jaquettes dans la bibliothèque Portable.
- **0.3.24** — **Style « Portable »** sur le Deck en mode Jeu : accueil en grande vitrine (jeu à reprendre en diagonale avec son logo, rangée de grandes jaquettes) et bibliothèque avec des filtres en boutons ronds de couleur et 4 grandes jaquettes par rangée ; **A** pour jouer, **Y** pour la fiche. **En jeu**, l'overlay de Steam (Reprendre, Manette, Notes…) ne passe plus par-dessus le panneau Kumo.
- **0.3.23** — **Correctif mode Jeu sur le Deck** : Steam y agrandit son interface ×1,5, ce qui écrasait Kumo (jaquettes minuscules, textes et tuiles coupés). Sur un petit écran, Kumo se met maintenant à l'échelle et retrouve sa mise en page : pages, panneau et fenêtres. Un vrai style « Portable » avec de plus grosses tuiles est en préparation.
- **0.3.22** — **Nouvelle tuile « Reprendre »** sur l'accueil : image coupée en diagonale, **logo du jeu** à la place du titre (contour automatique si le logo est trop clair ou trop sombre pour le thème), pastille Vérifié Deck sur l'image, et à côté de **Jouer** deux petits boutons ronds : **fiche du jeu** et **options**. Le **logo blanc de la boutique** revient en bas à droite des jaquettes, et la collection sélectionnée retrouve un **fin liseré**.
- **0.3.21** — Icônes « bulles pleines » aussi sur les tuiles du haut de la fiche (temps de jeu, dernière partie, succès, disque). **Panneau Kumo** : plus de contour sur la tuile ou la ligne choisie ; la tuile grossit légèrement et bat très doucement.
- **0.3.20** — **Fiche plus légère** : avis Steam, Metacritic, durées HowLongToBeat et RetroAchievements en capsules fines avec de nouvelles icônes « bulles pleines » ; la durée de vie affiche les durées moyennes et ton temps de jeu, sans plus annoncer de jeu « terminé ». **Collections** : plus de contour sur la tuile sélectionnée, un battement très doux à la place.
- **0.3.19** — **Plus fluide** : le reflet et le zoom de la jaquette sélectionnée sont calculés par la carte graphique (environ 30 % de dessin en moins), et l'accueil ne redessine plus rien au repos (rayures de la batterie en charge).
- **0.3.18** — **Jaquettes plus légères** : filet fin en bas (compatibilité Deck, note ProtonDB), coin rose pour un nouveau patch, jeux non installés grisés, boutique en icône ronde et fine devant le nom (toutes de la même couleur), cadre plus fin et reflet de lumière sur la jaquette sélectionnée.
- **0.3.17** — **Batterie plus claire** : une seule durée dans la tuile de l'accueil, celle du jeu à reprendre quand Kumo l'a mesurée (« 64 % ≈ 2 h 09 de jeu »), sinon l'estimation de Steam.
- **0.3.16** — **Visionneuse de captures** : l'image reste fixe quand on passe d'une capture à l'autre, boutons LB / RB au style Kumo, espacements réguliers, image plus grande sur une TV.
- **0.3.15** — **Batterie** : la tuile de l'accueil change de couleur selon la charge, et Kumo estime **combien de temps tu peux jouer à ton jeu** sur batterie, d'après sa consommation mesurée. **Pastille « Nouveau patch »** sur les jeux installés mis à jour cette semaine, et encadré **Nouveautés** sur leur fiche (Y pour lire les notes, X pour masquer).
- **0.3.14** — **À propos pour les jeux hors Steam** : un jeu PC (Epic, GOG…) retrouvé sur Steam affiche sa description et sa note Metacritic ; un jeu émulé affiche le résumé Wikipédia dans une tuile alignée sur la fiche.
- **0.3.13** — **Bibliothèque fluide** : plus de gel de plusieurs secondes à l'ouverture ; les applications (émulateurs, lanceurs, streaming) ne sortent plus au tirage au sort ; nouvelles captures.
- **0.3.12** — **Chasseurs de succès** : le bouton Succès de la fiche ouvre un tableau de chasse (progression, succès par rareté, tes plus rares, ceux à portée de main) ; boutons des fenêtres lisibles en thème Clair.
- **0.3.11** — **Galerie de captures d'écran** sur la fiche d'un jeu (éventail dans la bannière, visionneuse plein écran à la manette) ; **finitions** : tous les blocs alignés au pixel, mêmes cadres, mêmes écarts, sur l'écran du Deck comme sur une TV.
- **0.3.10** — **« Je joue à quoi ce soir ? »** : tirage au sort façon machine à sous avec filtres ; **menus de Steam** (Marche/arrêt…), **bulles de notification** et **discussion** au style Kumo ; icônes des collections sur l'accueil ; titres longs qui défilent à coup sûr.
- **0.3.9** — **Pastille Steam Deck** sur les jaquettes, **icône d'un jeu au hasard** sur chaque collection, **RetroAchievements** sur la fiche des jeux d'émulation, et **légende des icônes** en bas de l'accueil.
- **0.3.8** — Carte **À propos** sur la fiche d'un jeu : description de la boutique Steam, avis des joueurs Steam et note Metacritic, à côté de la durée de vie. La fiche tient toujours sur un écran, TV comme Deck.
- **0.3.7** — Kumo vérifie ses mises à jour : notification quand une version sort, et bouton « Mettre à jour » dans son menu Decky (installation par Decky, avec confirmation). Les titres longs des jaquettes défilent de nouveau à chaque sélection.
- **0.3.6** — Onglet **Icône** dans Illustrations pour les jeux hors Steam (SteamGridDB ou fichier, retour à l'original possible) ; le panneau Kumo affiche l'icône de ces jeux.
- **0.3.5** — Recherche plus lisible (jeux sans visuel, carte « En voir + ») ; message des Illustrations en notification qui s'efface seule.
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

## Inspiration

Le style visuel de Kumo s'inspire du launcher **iiSU**. Kumo est un projet indépendant, sans lien avec iiSU : son code, ses icônes et ses visuels sont faits pour Kumo (police Fredoka sous licence libre, logos de boutiques de Simple Icons ; voir [THIRD_PARTY.md](THIRD_PARTY.md)).

> 🇬🇧 *Kumo's visual style is inspired by the iiSU launcher. Kumo is an independent project with its own code and artwork, not affiliated with iiSU.*

## Licence

BSD 3-Clause (voir `LICENSE`). Éléments tiers : voir `THIRD_PARTY.md`.

Kumo n'est affilié ni à Valve, ni à Decky Loader, ni aux services cités.
