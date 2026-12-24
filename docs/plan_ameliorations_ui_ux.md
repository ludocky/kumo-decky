# Plan d'améliorations UI/UX — Kumo

Ce document recense la marche à suivre pour améliorer l'UI/UX de **Kumo**, classée **de la tâche la plus simple (risque quasi nul)** jusqu'à **la plus complexe (refonte structurelle)**, afin de pouvoir livrer, compiler (`npm run build`) et tester sur Steam Deck / Big Picture lot par lot.

---

## Vue d'ensemble des 5 lots

| Lot | Thème | Complexité | Risque | Impact UX | Fichiers principaux |
| :---: | :--- | :---: | :---: | :---: | :--- |
| **1** | Quick wins CSS, contrastes & finitions visuelles | ★☆☆☆☆ | Très faible | Élevé | `styles.ts`, `cineCss.ts`, `Panel.tsx`, `Pages.tsx`, `Session.tsx` |
| **2** | Grammaire de focus manette & repères visuels | ★★☆☆☆ | Faible | Très élevé | `styles.ts`, `cineCss.ts`, `Portable.tsx`, `Pages.tsx`, `theme.ts`, `index.tsx` |
| **3** | Cohérence Panneau Kumo, widgets & micro-UX | ★★★☆☆ | Faible | Élevé | `Panel.tsx`, `Pages.tsx`, `Session.tsx`, `cineCss.ts` |
| **4** | Modales enrichies (`Dice`, `Hunt`, `À propos`) & pages secondaires | ★★★★☆ | Modéré | Élevé | `Dice.tsx`, `Hunt.tsx`, `Pages.tsx`, `Artwork.tsx`, `Music.tsx`, `styles.ts` |
| **5** | Parité TV ↔ Portable, compacité Bibliothèque TV & README | ★★★★★ | Modéré | Très élevé | `Pages.tsx`, `Portable.tsx`, `styles.ts`, `README.md` |

---

## Lot 1 — Quick wins CSS, contrastes & lisibilité (Très simple)

Objectif : corriger immédiatement les défauts de contraste et les petits détails visuels sans toucher à la logique de navigation.

- [x] **1.1 — Contraste des tuiles rose (`#E8407F`) et violette (`#8E6BFF`)**
  - Passer le texte et les icônes en blanc (`#fff`) sur `.kumo-violet` / `.kumo-pink` dans le Panneau Kumo et sur les Collections TV (comme c'est déjà fait sur les Collections Portable dans [`src/ui/Portable.tsx`](../src/ui/Portable.tsx)).
  - Fichiers : `src/styles.ts`.

- [x] **1.2 — Lisibilité de l'horloge 7 segments sur TV**
  - Baisser l'opacité des segments éteints (`.kp-seg rect.kp-off` de `.13` à `.06`) et ajouter un léger fond pilule sombre translucide (`rgba(20, 14, 45, .20)`) derrière `.kp-clock` pour détacher les chiffres du fond à pois.
  - Fichier : `src/styles.ts`.

- [x] **1.3 — Plancher de taille de police sur la fiche « Cinéma » Portable**
  - Remonter les plus petits libellés (`8px`–`9.5px`) vers `10px`–`11px` pour éviter la fatigue visuelle sur l'écran 7" du Deck.
  - Fichier : `src/ui/cineCss.ts`.

- [x] **1.4 — Largeur libre des pastilles Cinéma quand il n'y a aucune capture**
  - Ajouter une classe conditionnelle (`.kp-cine-has-shots`) afin que `.kp-cine-chips` ne réserve l'espace des captures à droite que s'il y a effectivement des captures à afficher.
  - Fichiers : `src/ui/Pages.tsx`, `src/ui/cineCss.ts`.

- [x] **1.5 — Corriger les faux boutons dans l'onglet *Amis* du Panneau**
  - Remplacer `.kumo-btn` sur les compteurs statiques `En ligne · N` et `Tous · N` par une classe `.kumo-count` clairement non interactive, pour les distinguer du vrai bouton `Contacts et chat`.
  - Fichiers : `src/ui/Panel.tsx`, `src/styles.ts`.

- [x] **1.6 — Contour adaptatif (`useLogoTone`) sur l'écran de lancement et le résumé de session**
  - Appliquer `useLogoTone` aux logos de `LaunchOverlay` et `SessionCard` (comme déjà fait sur `ResumeTile` et `CineLogo`) pour que les logos sombres restent parfaitement lisibles.
  - Fichiers : `src/ui/Pages.tsx`, `src/ui/Session.tsx`, `src/styles.ts`.

---

## Lot 2 — Ergonomie manette & repères visuels (Simple)

Objectif : rendre la position du curseur et les raccourcis manette **immédiatement lisibles sans réfléchir**.

- [x] **2.1 — Unifier l'indicateur de focus manette (Design System)**
  - Définir un focus signature unique (double anneau net : bordure blanche + halo violet `#7B5CFF`, lisible sur clair, sombre et tuiles colorées) et l'appliquer de façon homogène aux tuiles du Panneau Kumo, aux Collections TV, aux jaquettes TV, aux illustrations et à la fiche Cinéma.
  - Fichiers : `src/styles.ts`, `src/ui/cineCss.ts`.

- [x] **2.2 — Afficher les repères `L1 / R1` (ou `LB / RB`) sur la barre d'onglets principale**
  - Encadrer *Accueil · Bibliothèque · Collections* par `<Glyph b="lb" />` et `<Glyph b="rb" />` dans `TopBar` (TV) et `PBand` (Portable) sur les pages où la navigation par gâchettes est active.
  - Fichiers : `src/ui/Pages.tsx`, `src/ui/Portable.tsx`, `src/styles.ts`.

- [x] **2.3 — Infobulles & indicateur de tri actif en Bibliothèque Portable**
  - Afficher une infobulle au focus (`.kp-ptip-txt`) sur les 6 boutons ronds du rail gauche (*Tous les jeux*, *Installés*, *Hors Steam*, *Favoris*, *Consoles*, *Trier : …*).
  - Ajouter une courte mention visible sur le bouton orange (`A–Z`, `Réc.`, `Inst.`) pour voir le tri actif sans avoir à le focaliser.
  - Fichiers : `src/ui/Portable.tsx`, `src/i18n.ts`.

- [x] **2.4 — Option pour masquer la légende du footer (`CoverLegend`)**
  - Ajouter un interrupteur discret dans le menu Decky (activé par défaut) permettant aux utilisateurs habitués d'alléger la barre du bas.
  - Fichiers : `src/ui/theme.ts`, `src/index.tsx`, `src/ui/Pages.tsx`, `src/i18n.ts`.

---

## Lot 3 — Cohérence Panneau Kumo, widgets & micro-UX (Modéré)

Objectif : supprimer les redondances et affiner les micro-interactions sur les écrans principaux.

- [ ] **3.1 — Assainir le Panneau Kumo (`src/ui/Panel.tsx`)**
  - **Double barre de statut** : masquer `.kumo-status-row` en mode compact/Portable (la barre Steam est déjà visible à droite du panneau).
  - **Rubrique *Apparence de Kumo*** : séparer `Bluetooth et plus` / `Réglages Steam` de la ligne `Clair / Sombre`.
  - **Micro-délai sur `focusTab`** : attendre ~120 ms avant de changer d'onglet au focus manette pour éviter 4 re-rendus en cascade quand on descend jusqu'à *Alimentation*.
  - **Onglet *Performance*** : fusionner les deux tuiles qui ouvrent toutes les deux `QuickAccessTab.Perf` et remplacer le doublon par un raccourci utile (ex. Stockage Steam `/settings/storage` ou résumé conso batterie).

- [ ] **3.2 — Rendre interactifs les widgets de l'Accueil TV**
  - Transformer la carte *Amis en ligne* (ouvre `QuickAccessTab.Friends`) et la carte *Batterie* (ouvre `/settings/power`) en `<Press>` focalisables.
  - Fichiers : `src/ui/Pages.tsx`, `src/styles.ts`.

- [ ] **3.3 — Pause du timer dans `SessionOverlay` dès une interaction**
  - Mettre en pause le compte à rebours automatique de 15 s (et figer la barre de progression) dès que l'utilisateur navigue ou interagit avec la carte *Partie terminée*.
  - Fichiers : `src/ui/Session.tsx`, `src/styles.ts`.

- [ ] **3.4 — Signifier les tuiles cliquables sur la fiche Cinéma**
  - Ajouter un repère discret (petit chevron / icône lien) visible au repos sur *À propos* et *Durée de vie* (quand plusieurs choix HLTB existent), pour les différencier des tuiles purement informatives (*Temps de jeu*, *Dernière partie*).
  - Fichiers : `src/ui/Pages.tsx`, `src/ui/cineCss.ts`.

---

## Lot 4 — Modales enrichies & pages secondaires (Intermédiaire)

Objectif : faire passer les modales (`Dice`, `Hunt`, `À propos`) et les pages *Illustrations / Musique* d'un niveau « joli » à « ultra-confortable au quotidien ».

- [ ] **4.1 — Améliorer la roulette « Je joue à quoi ce soir ? » (`src/ui/Dice.tsx`)**
  - **Debounce / tirage maîtrisé** : mettre à jour instantanément le compteur `X jeux possibles` à chaque clic sur un filtre, et attendre ~450 ms d'inactivité (ou l'appui sur `Relancer`) avant de lancer la roulette et les requêtes réseau HLTB/ProtonDB.
  - **Jeu non installé** : si le jeu tiré n'est pas installé, afficher `Voir la fiche` / `Installer` au lieu de `Jouer`.
  - **Respect du thème Clair** : décliner `.kp-dice` (et `.kp-session-card`) en thème Clair + Sombre comme `Hunt`.
  - **Filtre par Collection ou Console** : ajouter un sélecteur de source (*Toute la bibliothèque*, ou une collection / console précise).

- [ ] **4.2 — Rendre le tableau de chasse des succès interactif (`src/ui/Hunt.tsx`)**
  - Rendre chaque ligne focalisable (avec scroll fluide si plus de 7 succès) et afficher en bas de la modale un bandeau de détail avec la **description complète** du succès focalisé + un raccourci `X` pour révéler temporairement un succès caché.

- [ ] **4.3 — Modale de lecture « À propos » in-app**
  - Au clic sur la tuile *À propos* de la fiche Cinéma, ouvrir une petite modale Kumo (style `Hunt`) affichant le résumé complet sans coupure + un bouton `Voir sur la boutique` / `Lire sur Wikipédia`.
  - Fichiers : `src/ui/Pages.tsx`, `src/styles.ts`.

- [ ] **4.4 — Finitions *Illustrations* & *Musique***
  - Sur `src/ui/Artwork.tsx` : afficher un petit aperçu « Actuel » de l'image déjà posée pour l'emplacement choisi (`Jaquette`, `Fond`, `Logo`, `Bannière`, `Icône`).
  - Sur `src/ui/Music.tsx` : ajouter une barre visuelle de volume (ou réutiliser un curseur manette) et permettre de lancer/arrêter l'écoute rapidement via `Y`.

---

## Lot 5 — Parité TV ↔ Portable & refonte structurelle (Complexe)

Objectif : harmoniser complètement les capacités des modes TV et Portable, et optimiser l'espace de la Bibliothèque TV.

- [ ] **5.1 — Sous-filtres par console en Bibliothèque TV**
  - Porter la barre de pastilles par machine (`Nintendo GameCube 69`, `Xbox 360 40`…) de `PortableLibrary` vers `LibraryPage` quand l'onglet *Consoles* est sélectionné.

- [ ] **5.2 — Combler les manques du mode Portable (sans casser l'épure)**
  - **Autonomie du jeu à reprendre** : afficher le petit badge `≈ 2 h 09` (via `usePowerEstimate`) dans la vitrine de `PortableHome` quand on est sur batterie.
  - **Accès à « Au hasard » (`openDice`)** : petit bouton rond dé dans les actions de la vitrine ou carte dédiée au début/fin de la rangée de jeux récents.
  - **RetroAchievements sur `PGame`** : intégrer une version compacte de `<RetroCard />` (ou un bouton/modale dédié dans le dock Cinéma des jeux émulés).
  - **Accès `Vue Steam`** : ajouter un raccourci discret depuis `PortableLibrary`.

- [ ] **5.3 — Compacter l'en-tête de la Bibliothèque TV**
  - Fusionner la rangée d'onglets principaux (*Accueil / Bibliothèque / Collections / Magasin*) dans le bandeau violet supérieur (à la manière de `PBand`, tout en gardant l'horloge centrée ou légèrement décalée) et alléger la barre de sélection `.kp-sel` pour libérer ~70–90 px verticaux pour la grille de jaquettes.

- [ ] **5.4 — Rafraîchir les captures du `README.md`** *(sur Steam Deck / Big Picture)*
  - Mettre à jour `game-dark.png`, `game-light.png`, `deck-portable-fiche.png` (nouvelle fiche Cinéma), `library-dark.png` (nouvelle barre `A / Y`) et `consoles-dark.png` (sans le retour à la ligne de `Installés`).
