# Suivi d'avancement & passation IA — Kumo

> Document de contexte partagé pour reprendre le projet rapidement sans relire tout l'historique Git.
> Dernière mise à jour : 2026-12-24 (Claude, 0.4.11 stable)

---

## 1. État des branches et releases GitHub

| Branche | Version (`package.json`) | Release GitHub | Statut | Contenu |
| :--- | :---: | :---: | :--- | :--- |
| **`main`** | `0.4.11` | [`v0.4.11`](https://github.com/ludocky/kumo-decky/releases/tag/v0.4.11) (**Latest**) | Publiée (avec `Kumo.zip`) | 0.4.0 (refonte UI/UX) + correctifs 0.4.1 à 0.4.11. |
| **`ui-ux-polish`** | `0.4.0` | — | Fusionnée dans `main` | Bêtas 0.4.0-beta.1 à beta.10 (pré-versions GitHub), toutes reprises dans 0.4.0. |

> **Fait le 24/12 :** sur demande de l'utilisateur, la dernière bêta est devenue la stable `0.4.0` (`ui-ux-polish` fusionnée dans `main`). Les prochaines bêtas repartent de `main` (`0.4.1-beta.1`…), toujours sans passer en stable sans son feu vert.

---

## 2. Ce qui a été livré récemment

### A. Dans `main` (`v0.3.44` — déjà en production)
1. **Fenêtre centrée de mise à jour (FR + EN)**
   - Fichiers : `src/ui/Notes.tsx` (`showUpdatePrompt`), `src/update.ts` (`notifyUpdate`), `src/i18n.ts`.
   - Ouvre une `ConfirmModal` centrée 15 s après démarrage (une seule fois par version via `localStorage["kumo:update-notified"]`). Si un jeu tourne (`runningGame()`), repli automatique sur un toast discret.
2. **Canal bêta-test dans le volet Decky**
   - Fichiers : `main.py` (`_version_key`, `_is_prerelease`, `update_check(force, beta)`), `src/update.ts` (`betaChannelOn` / `setBetaChannelOn`, clé `kumo:beta`), `src/index.tsx`.
   - S'appuie sur les **Pre-releases GitHub** (`prerelease: true`) avec asset `Kumo.zip`.
   - Comparateur SemVer gérant les pré-versions (`0.3.44 < 0.4.0-beta.1 < 0.4.0-beta.2 < 0.4.0`).
   - Bouton **Revenir à la version stable ({v})** affiché automatiquement tant que la version installée est une bêta (`currentBeta: true`).
3. **Correctif du calque Steam superposé en jeu (retour Reddit `Ace0fSpadesX12`)**
   - Fichiers : `src/steam.ts` (`overlayDocs`, `hideOverlay`), `src/ui/Panel.tsx` (`Panel`, `GameCard`, `SteamTab`), `src/ui/icons.tsx` (`IcPad`), `src/styles.ts`.
   - Masque la 1re ligne doublon du jeu en cours dans `SteamTab` (qui déclenchait le sous-menu en jeu de Steam), ajoute **Reprendre / Manette / Quitter** sur `GameCard`, maintient `hideOverlay(true)` en continu tant que le panneau est ouvert en jeu, et confine `.kumo-steam` (`contain: layout paint`).

### B. Dans `ui-ux-polish` (`v0.4.0-beta.10` — en attente de retours Deck)
Détail complet dans [`docs/plan_ameliorations_ui_ux.md`](./plan_ameliorations_ui_ux.md) (**21/22 tâches `[x]`**) :
- **Lot 1** : contrastes tuiles rose/violet, horloge 7 segments TV, plancher typographique Cinéma Portable, pastilles Cinéma sans capture, compteurs `.kumo-count` dans *Amis*, `useLogoTone` sur `LaunchOverlay` & `SessionCard`.
- **Lot 2** : anneau de focus manette unifié, repères `L1/R1` sur onglets TV & Portable, infobulles + tri visible sur rail Bibliothèque Portable, option *Légende des icônes* dans le menu Decky.
- **Lot 3** : Panneau Kumo assaini (statut compact, rubrique *Système*, délai 130 ms `focusTab`, *Stockage* dans Performance), widgets Accueil TV interactifs, pause du timer `SessionOverlay`, chevrons sur tuiles cliquables Cinéma.
- **Lot 4** : `Dice` (thème clair, filtre portée, anti-rebond 450 ms, jeux non installés), `Hunt` (lignes interactives + détail + `X` succès cachés), modale `À propos` in-app, aperçu actuel dans `Artwork`, barre de volume + raccourci `Y` dans `Music`.
- **beta.2** : logo et onglets de l'en-tête TV à 32 px du bord sur toutes les pages (la règle `.kp-under-header>.kp-band{padding-left:58px}` héritée de 0.1.0 est retirée) ; contrôle sur le Deck : Accueil, Bibliothèque, fiches Cinéma et dé OK en TV/Portable, Clair/Sombre.
- **beta.3** : onglets de l'en-tête cliquables à la souris ou au doigt (le champ de recherche Steam fermé, invisible et étalé sur la gauche de l'en-tête, ne prend plus le clic ; seul son bout sous la loupe reste cliquable via `clip-path`) ; molette = défilement horizontal des rangées de l'Accueil TV (jeux récents, collections) et Portable (`wheelX` dans `Pages.tsx`).
- **beta.4** : musique sur l'Accueil (maquette J du canevas) : la musique choisie pour le dernier jeu joué démarre à l'arrivée sur l'Accueil (`useHomeMusic` et `MusicButton` dans `Pages.tsx`, aussi sur la vitrine Portable) ; un jeu sans musique prend celle d'un jeu du même nom, sinon pas de bouton ; bouton rond vert à égaliseur / note barrée (coupure gardée jusqu'au redémarrage) ; réglage « Musique sur l'Accueil » dans le volet Decky (clé `kumo:home-music`, activé par défaut). Onglets de l'en-tête TV espacés (12 px, LB/RB +3 px) pour que l'anneau de focus ne touche plus rien.
- **beta.5** : le bouton musique de l'Accueil suit le réglage du volet Decky (`onHomeMusic` dans `music.ts` ; accès de test `window.__kumoHomeMusic(true|false)`) ; tuile Volume du panneau Kumo de 0 à 150 % (`SliderTile` prop `max`, repère `.kumo-mark` à 100 %, part au-delà `.kumo-over` en rouge) ; curseurs rentrés de 13 px (moitié du rond) pour que le rond reste dans la tuile.
- **beta.6** : icônes tirées au hasard des tuiles de collection sans doublon (`artPicked` dans `Pages.tsx` pour l'Accueil et la page Collections TV, `coversPicked` dans `Portable.tsx` pour les jaquettes en éventail) ; une collection ne reprend un jeu déjà montré que si elle n'a pas d'autre choix.
- **beta.7** : Accueil TV, vitrine 18 px sous l'en-tête (`.kp-hero-row{margin-top:8px}`) ; fiche TV sur un seul écran comme en Portable : RetroAchievements via le bouton rond Succès (`openRetroModal`), mise à jour récente en pastille (Y lit les notes) ; `RetroCard` et `PatchCard` retirés. Tuile Durée de vie : quand HowLongToBeat trouve plusieurs jeux, le nom du jeu retenu et sa place (« Crazy Taxi · 1 / 6 ») remplacent « moyennes des joueurs ».
- **beta.8** : Bibliothèque et pages de collection (TV et Portable) : A ouvre la fiche, Y lance le jeu (seulement s'il est installé ; barre du jeu et pied de page à jour). Tuiles du bas de la fiche TV en rangée manette (`Focusable flow-children="row"`) : droite passe de Durée de vie à À propos. Pastille « HLTB » (Fredoka, rond lavande) à la place du sablier (maquette K, option B). Tuile À propos : logo Steam ou Wikipédia (Simple Icons, en violet) selon la source, livre sinon.
- **beta.9** : Accueil Portable : A sur une jaquette ouvre la fiche, Y lance le jeu (celui de la vitrine quand on y revient). Image de la vitrine (TV et Portable) recadrée pour que son centre tombe au milieu de la partie visible du biais (`useAimDiag` dans `Pages.tsx`, au chargement et à chaque changement de taille).
- **beta.10** : Bibliothèque TV allégée : le jeu sélectionné n'est plus un état de `GameGrid` (barre `SelBar` seule redessinée, Y = Jouer porté par la jaquette via `Press y=`) ; la légende des icônes ne se replace que si le texte de la barre du bas change ; les pastilles de l'en-tête ne sont examinées qu'une fois (`badgeSeen`). Mesuré : calcul Kumo ~155 → ~60 ms et React ~75 → ~64 ms sur 17 déplacements. Piste écartée : `content-visibility` sur les jaquettes (mesures trop instables, risque de couper l'effet de sélection).
- **0.4.5 (stable)** : `patcher.ts` : le wrapper `KumoMainMenu` garde `__kumoOriginal` et remonte la chaîne si un autre Kumo (version précédente) enveloppe déjà le menu ; les anciens rendus Safe « panneau » sont déroulés via `props.fallback` (sinon un 2e panneau Kumo s'affichait, écrasé, dans l'onglet Steam). Le menu de Steam rendu dans l'onglet Kumo perd ses `onMoveUp`/`onMoveDown` (bouclage) : Haut depuis Accueil va sur la carte du jeu.
- **0.4.6 (stable)** : puces du filtre Consoles (`groups` dans `ui/Pages.tsx` et `ui/Portable.tsx`) triées par `STORES[id].label` (`localeCompare` fr) au lieu du nombre de jeux ; `stores.ts` : `gc` s'appelle « GameCube ».
- **0.4.7 (stable)** : `stores.ts` : libellés sans fabricant quand le nom tient seul (`switch` « Switch », `nds` « DS », `n3ds` « 3DS », `lynx` « Lynx », `jaguar` « Jaguar ») ; gardés : Nintendo 64, Atari ST, Super Nintendo. Les libellés ne servent qu'à l'affichage (aucune détection ne s'appuie dessus).
- **0.4.8 (stable)** : maquette L1 (toile, planches L1/L2/L3). `main.py` : `retro_assets(console, rom, name, kind)` lit les dépôts GitHub `libretro-thumbnails` (table `LIBRETRO` console → dépôts), liste des noms par dossier (`Named_Boxarts/Titles/Snaps/Logos`) gardée 14 jours dans `settings/retroarch/<dépôt>.json` (API GitHub sans jeton : 5 appels par dépôt), recherche par nom de ROM exact puis par titre normalisé (`_retro_norm`), liens symboliques résolus à la demande, doublons écartés (même empreinte). `stores.ts` : `romStem(appid)`. `ui/Artwork.tsx` : boutons de source SteamGridDB / RetroArch (jeux émulés seulement), source auto = RetroArch si SteamGridDB n'a rien, choix manuel remis à zéro au changement de jeu, grille 4:3 et mention de taille pour Fond/Bannière. À venir (maquette M, non codée) : ScreenScraper + langue des résumés ; bloqué par les identifiants développeur ScreenScraper (à saisir sur le Deck, jamais dans le dépôt public).
- **0.4.9 (stable)** : ScreenScraper (maquettes M1–M3). `main.py` : `ss_state`, `ss_login` (compte joueur dans `kumo.json` : `ss_user`/`ss_pass`), `ss_assets` (box-2D, fanart, ss, sstitle, wheel(-hd), screenmarquee ; URL des médias rangées sans identifiants et refaites à chaque usage), `_ss_game` (jeuInfos par nom de fichier, puis jeuRecherche avec `_ss_queries` : sans ponctuation, sans « The Game/HD/édition », sans sous-titre ; cache `screenscraper.json` 90 jours), un seul fil (`_ss_lock`), quota suivi (`_ss_quota`), **aucune demande sans compte joueur** (`nouser`). Table `SS_SYSTEMS` vérifiée contre `systemesListe` (48 machines, PS4 = 60). Résumés : `game_about(appid, name, "langue|langue Steam", emulated, console, rom)` → ScreenScraper puis Wikipédia ; `about_lang_get/set` ; Steam/Wikipédia suivent la langue ; résumés gardés 90 jours (`ABOUT_TTL`, 1 jour si vide ; cache `about.json` v4). Front : `src/aboutLang.ts`, menu Decky (sections ScreenScraper et À propos des jeux), 3e bouton dans `ui/Artwork.tsx` (grille 16:9, dimensions lues à l'affichage, quota), tuile À propos « ScreenScraper · langue » (`kp-cine-ss-ic`). **Identifiants développeur** : jamais dans le dépôt. `tools/screenscraper-dev.sh` les range dans `~/.config/kumo-dev/screenscraper.json` (600) ; `tools/package.sh` les chiffre dans `Kumo/ssdev.dat` (flux SHA-256 + HMAC) avec une clé tirée à chaque construction, écrite seulement dans la copie de `main.py` du zip (`_SS_K`, vide dans le dépôt → ScreenScraper indisponible pour un build sans identifiants). En cas d'abus : nouveau mot de passe développeur chez ScreenScraper, relancer le script, republier.
- **0.4.10 (stable)** : maquettes N1, N3, N4 (option B). `ui/Pages.tsx` : `AboutCard` (fenêtre À propos TV ; Portable garde `AboutModal`), `AboutMark` + `SrcGlyph` (icône du jeu dans la tuile, badge de source), `CineMark` accepte `year`/`region` (« Sorti en … » + `Flag`), `CineChips` accepte `players` (`playersMax` : on garde le maximum, « jusqu'à N » + `Pads`). `ui/flags.tsx` : drapeaux SVG par région ScreenScraper. `main.py` : `_ss_pack` garde `dates` par région, `genres` (sans « Divers/Various »), `players` ; `_game_about` renvoie `year`/`year_region` (ordre `SS_REGION_ORDER` selon la langue), `genre`, `players`, même quand le résumé vient de Wikipédia ; cache ScreenScraper `v5|…`, `about.json` v7. `stores.ts` : `romFile` ne lit qu'après `/roms/` (le lanceur xenia.sh n'est plus pris pour le jeu).
- **0.4.11 (stable)** : maquette O. `src/padtoasts.ts` (nouveau) : observe la fenêtre `notificationtoasts_uidN` (via `toastDoc()` exporté de `toasts.ts`), reconnaît les cases `toastClasses.ShortTemplate` dont le titre vaut `LocalizationManager` `Notification_ControllerConnected` / `…Disconnected`, cache leur contenu (`.kumo-pad>:not(.kpd)`) et ajoute la bulle `.kpd` (animation 6,4 s calée sur les 6,6 s de Steam, remontée en haut de la fenêtre 321×81 car la case est posée à 21 px, droite et sans bordure côté écran, couleurs en `!important` car `toasts.ts` efface les fonds). 20 + 8 phrases FR/EN, jamais deux fois de suite. Réglage `kumo:padtoast` (« Notifications de manette animées »), test `window.__kumoPadTest()`. `ui/Pages.tsx` : `AboutCard` défile seul après 3 s (pause 5 s après une action), Haut/Bas sur le texte (`onGamepadDirection`), LT/RT partout, barre dessinée par Kumo (`.kp-aboutc-rail/.kp-aboutc-thumb`, celle de Steam est en surimpression), « B Fermer » en aide (`.kp-aboutc-hints`), pastilles sur une ligne ; `useAchievements` : si `appDetailsStore` dit 0 succès pour un jeu Steam, `SteamClient.Apps.GetMyAchievementsForApp` (cache `achSeen`), aussi lu par l'écran de lancement. `ui/glyphs.tsx` : boutons `lt`/`rt`.
- **0.4.4 (stable)** : page Illustrations, « Voir plus » : sélection posée sur la première nouvelle image (`focusAt` + `gridRef` dans `Artwork.tsx`, deuxième essai à 250 ms car Steam déplaçait la sélection d'une rangée).
- **0.4.3 (stable)** : `.kumo-nav.kumo-on` sans anneau (seule la sélection est encadrée) ; en Sombre, `.kumo-btn.gpfocus` reprend le dessus sur la règle de fond sombre (`html[data-kumo-theme=dark] .kumo-btn…`), défaut présent depuis 0.1.0.
- **0.4.2 (stable)** : légende cachée quand le panneau Kumo est ouvert (`data-kumo-panel` posé par `Panel.tsx` sur Big Picture) ; menu Decky : boutons Magasin/Paramètres de la pastille visibles à la sélection, voile `HighlightOnFocus` retiré autour d'un plugin sélectionné (`quickaccess.ts`) ; Alimentation (`.kumo-power`) et lignes `desktop` / `exitbp` du menu Marche/arrêt en rouge ; `GenericConfirmDialog` de Steam au style Kumo, rouge pour le passage au bureau (`menus.ts`). Le vrai « Basculer vers le bureau » n'a pas été cliqué (risque de fermer la session) : testé avec une ConfirmModal Decky de même composant.
- **0.4.1 (stable)** : les onglets Accueil / Bibliothèque / Collections (bandeau TV et Portable, LB / RB) remplacent la page dans l'historique au lieu d'en ajouter une (`navigateTab` dans `steam.ts`, `TAB_ROUTES` dans `Pages.tsx`) ; depuis une autre page, on ajoute toujours. Vérifié aussi que Kumo n'accumule rien en naviguant longtemps (minuteries, éléments, écouteurs stables après 40 écrans).
- **0.4.0 (stable)** : reprend beta.10 + Accueil TV aligné (jaquettes de la rangée : « A Fiche du jeu », « Y Jouer »). README à jour (lignes 0.3.44 et 0.4.0).
- **Lot 5** : sous-filtres Consoles en Bibliothèque TV, parité Portable (batterie + bouton *Au hasard* sur Vitrine, *Vue Steam* / `X` en Bibliothèque, `RetroModal` sur fiche Portable), fusion `TopBar` + `KumoBand` TV.

---

## 3. Ce qu'il reste à faire

1. **Tests sur Steam Deck réel par l'utilisateur** :
   - Valider le correctif overlay en jeu sur **`0.3.44`** (jeu ou app hors Steam comme Chrome → bouton Steam → onglet Profil → retour rail gauche).
   - Tester **`0.4.0-beta.10`** via le **Canal bêta-test** (thèmes Clair & Sombre, modes Portable & TV, manette).
2. **Corrections éventuelles post-test** : à faire sur `ui-ux-polish` en publiant `0.4.0-beta.11`, etc.
3. **Tâche `5.4` (seule case encore `[ ]` dans le plan)** : mettre à jour les captures d'écran du `README.md` depuis le vrai Steam Deck.
4. ~~Passage en stable `v0.4.0`~~ : fait le 24/12.

---

## 4. Conventions & points de vigilance techniques

- **Build & vérif obligatoires** : `npm run build && npx tsc --noEmit && bash tools/package.sh` → génère `out/Kumo.zip`.
- **Nom de l'asset GitHub Release** : doit impérativement s'appeler **`Kumo.zip`** (`main.py` filtre sur `name.lower() == "kumo.zip"`).
- **Pre-releases** : toujours utiliser le format SemVer `X.Y.Z-beta.N` et cocher *Set as a pre-release* sur GitHub (ne pas cocher *latest*).
- **Traductions** : chaque nouveau texte FR doit avoir sa traduction EN dans `src/i18n.ts` avant `// FIN`.
- **Style du projet** : TypeScript/React concis, commentaires en français, CSS centralisé dans `src/styles.ts` et `src/ui/cineCss.ts`, aucune dépendance npm ajoutée.
