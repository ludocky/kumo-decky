# Éléments tiers / Third-party

- **Decky plugin template** — BSD 3-Clause, © 2022-2024 Steam Deck Homebrew (voir `LICENSE`).
- **Polices Fredoka et Nunito** (@fontsource-variable) — SIL Open Font License 1.1. Embarquées dans le plugin par `tools/gen-fonts.mjs`.
- **Logos de boutiques et de consoles** — [Simple Icons](https://simpleicons.org), CC0 1.0. Les marques restent la propriété de leurs détenteurs ; elles ne servent qu'à indiquer l'origine d'un jeu.
- **Icônes Xbox, manette, arcade, disquette et cartouche** — dessinées pour Kumo.
- **Services en ligne utilisés à la demande de l'utilisateur** :
  - [SteamGridDB](https://www.steamgriddb.com) (clé API personnelle de l'utilisateur) ;
  - [HowLongToBeat](https://howlongtobeat.com) (pas d'API officielle : Kumo interroge le site comme un navigateur et garde les résultats 7 jours) ;
  - [ProtonDB](https://www.protondb.com) (notes de la communauté, demandées automatiquement pour les jeux affichés et gardées 3 jours) et la recherche du magasin Steam (pour retrouver un jeu hors Steam par son nom) ;
  - l'API publique de la boutique Steam (`appdetails`) pour la description courte d'un jeu Steam, affichée avec un lien vers la boutique et gardée 7 jours ; les avis et la note Metacritic viennent des données déjà présentes dans Steam ;
  - YouTube via [yt-dlp](https://github.com/yt-dlp/yt-dlp) (Unlicense) et [Deno](https://deno.com) (MIT), téléchargés depuis leurs dépôts officiels si l'utilisateur le demande ;
  - l'API publique de [GitHub](https://docs.github.com/rest/releases) (dernière release de Kumo, au plus toutes les 6 heures, sans compte ni donnée envoyée) ; l'installation de la mise à jour passe par Decky ;
  - [RetroAchievements](https://retroachievements.org) (API officielle, avec le pseudo et la clé Web API personnels de l'utilisateur) : liste des jeux d'une console gardée 7 jours, progression gardée 15 minutes ; badges affichés depuis media.retroachievements.org ;
  - [Wikipédia](https://www.wikipedia.org) (API publique) : pour un jeu hors Steam introuvable dans la boutique Steam, l'introduction de l'article du jeu (3 phrases au plus), affichée avec la source, un lien vers l'article et gardée 7 jours. Texte sous licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr). Les jeux PC hors Steam retrouvés par leur nom exact affichent la description de la boutique Steam (`appdetails`).
