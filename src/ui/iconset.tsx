// Jeu d'icônes de Kumo, piste A « Arcade néon » (maquettes Z et Z2 de la toile). Fichier généré à partir des
// SVG validés : trait 2,5 arrondi, une surface en duotone (currentColor à 22 %), étincelle sur trophée, favori et dé.
// Une icône = un sens. Les couleurs suivent currentColor (thème Clair, Sombre, tuiles colorées).
// Les « -signe » (compatibilité Steam Deck) sont le signe seul, pour les pastilles déjà rondes.
import { FC } from "react";

export const ICON_SVG = {
  "alerte": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M10.93 4.11A1.2 1.2 0 0 1 13.07 4.11L20.62 19.01A1.2 1.2 0 0 1 19.55 20.75L4.45 20.75A1.2 1.2 0 0 1 3.38 19.01z\"/><path d=\"M12 10.5v2.75\"/><circle cx=\"12\" cy=\"17.1\" r=\"1.35\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "alimentation": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16.45 6.4A7.75 7.75 0 1 1 7.55 6.4\"/><path d=\"M12 3.25v8\"/></svg>",
  "aller": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8.5 5l7 7-7 7\"/></svg>",
  "amis": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"9\" cy=\"7\" r=\"3.25\" fill=\"currentColor\" fill-opacity=\".22\"/><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M2.75 20.25c0-3.6 2.8-6 6.25-6s6.25 2.4 6.25 6\"/><path d=\"M16 3.75a3.25 3.25 0 0 1 0 6.5M17.75 14.4c2 .6 3.5 2.4 3.5 5.85\"/></svg>",
  "avion": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M10.54 5.43A1.75 1.75 0 0 1 13.46 5.43L14 6.25L14 9.75L20.26 13.46A1 1 0 0 1 20.75 14.32L20.75 14.21A1 1 0 0 1 19.5 15.18L14 13.75L14 17.5L16.38 19.01A0.8 0.8 0 0 1 16.75 19.69L16.75 19.76A0.8 0.8 0 0 1 15.79 20.55L12 19.75L8.21 20.55A0.8 0.8 0 0 1 7.25 19.76L7.25 19.69A0.8 0.8 0 0 1 7.62 19.01L10 17.5L10 13.75L4.5 15.18A1 1 0 0 1 3.25 14.21L3.25 14.32A1 1 0 0 1 3.74 13.46L10 9.75L10 6.25z\"/></svg>",
  "avis": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M8 10.5l3.4-5.9a1.75 1.75 0 0 1 3.2 1.3l-.75 3.6h4.65a2 2 0 0 1 1.95 2.4l-1.3 6.6a2 2 0 0 1-1.95 1.6H8z\"/><path d=\"M8 10.5H4.75a1.25 1.25 0 0 0-1.25 1.25v7.35a1.25 1.25 0 0 0 1.25 1.25H8\"/></svg>",
  "batterie-charge": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2.5\" y=\"7\" width=\"16.5\" height=\"10\" rx=\"3\" fill=\"currentColor\" fill-opacity=\".22\" stroke=\"none\"/><path d=\"M7.22 17L5.5 17A3 3 0 0 1 2.5 14L2.5 10A3 3 0 0 1 5.5 7L8.11 7M14.28 7L16 7A3 3 0 0 1 19 10L19 14A3 3 0 0 1 16 17L13.39 17\"/><path d=\"M21.5 10.5v3\"/><path fill=\"currentColor\" stroke=\"none\" d=\"M12.26 5.53A0.25 0.25 0 0 0 11.8 5.36L7.48 12.23A0.5 0.5 0 0 0 7.9 13L10.25 13L9.24 18.47A0.25 0.25 0 0 0 9.7 18.64L14.02 11.77A0.5 0.5 0 0 0 13.6 11L11.25 11z\"/></svg>",
  "batterie-faible": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2.5\" y=\"7\" width=\"16.5\" height=\"10\" rx=\"3\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M21.5 10.5v3\"/><rect x=\"5\" y=\"9.75\" width=\"3\" height=\"4.5\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "batterie-moyenne": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2.5\" y=\"7\" width=\"16.5\" height=\"10\" rx=\"3\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M21.5 10.5v3\"/><rect x=\"5\" y=\"9.75\" width=\"3\" height=\"4.5\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"9.25\" y=\"9.75\" width=\"3\" height=\"4.5\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "batterie-pleine": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2.5\" y=\"7\" width=\"16.5\" height=\"10\" rx=\"3\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M21.5 10.5v3\"/><rect x=\"5\" y=\"9.75\" width=\"3\" height=\"4.5\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"9.25\" y=\"9.75\" width=\"3\" height=\"4.5\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"13.5\" y=\"9.75\" width=\"3\" height=\"4.5\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "bluetooth": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6.5 7.63 17.5 16.38 12 20.75V3.25l5.5 4.38L6.5 16.38\"/></svg>",
  "bureau": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.25\" y=\"3.5\" width=\"17.5\" height=\"12.5\" rx=\"3\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M12 16v4.25M8 20.25h8\"/></svg>",
  "calendrier": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.5\" y=\"5.5\" width=\"17\" height=\"15\" rx=\"3.5\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M8 3.25v4M16 3.25v4M3.5 10.5h17\"/><rect x=\"13.25\" y=\"13.5\" width=\"3.75\" height=\"3.75\" rx=\"1.1\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "captures": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M5 7.5h2.4l1.5-2.3a1.5 1.5 0 0 1 1.25-.7h3.7a1.5 1.5 0 0 1 1.25.7l1.5 2.3H19a2.5 2.5 0 0 1 2.5 2.5v8a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 18v-8A2.5 2.5 0 0 1 5 7.5z\"/><circle cx=\"12\" cy=\"14\" r=\"3\"/><circle cx=\"18\" cy=\"11\" r=\"1\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "cent": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M3.9 9.74A0.9 0.9 0 0 1 5.38 8.92L7.2 10.54A0.9 0.9 0 0 0 8.56 10.34L11.23 6A0.9 0.9 0 0 1 12.77 6L15.44 10.34A0.9 0.9 0 0 0 16.8 10.54L18.62 8.92A0.9 0.9 0 0 1 20.1 9.74L18.95 16.99A1.5 1.5 0 0 1 17.47 18.25L6.53 18.25A1.5 1.5 0 0 1 5.05 16.99z\"/><circle cx=\"12\" cy=\"14.5\" r=\"1.6\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "changer-compte": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"8.5\" cy=\"7.5\" r=\"3\" fill=\"currentColor\" fill-opacity=\".22\"/><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M3.25 20.25c0-3.4 2.4-5.75 5.25-5.75s5.25 2.35 5.25 5.75\"/><path d=\"M15.5 5h5.25M19 3.25 20.75 5 19 6.75M20.75 11.25H15.5M17.25 9.5l-1.75 1.75 1.75 1.75\"/></svg>",
  "chargement": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3.75a8.25 8.25 0 1 1-8.25 8.25\"/></svg>",
  "chevron-bas": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 8.5l7 7 7-7\"/></svg>",
  "chevron-haut": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 15.5l7-7 7 7\"/></svg>",
  "coche": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4.5 12.5l5 5L19.5 7\"/></svg>",
  "compat-inconnu": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M9.6 9.3a2.45 2.45 0 1 1 3.45 2.25c-.6.3-1.05.8-1.05 1.5v.4\"/><circle cx=\"12\" cy=\"16.9\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "compat-inconnu-signe": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8.75 8.6a3.3 3.3 0 1 1 4.65 3.05c-.8.4-1.4 1.05-1.4 2v.55\"/><circle cx=\"12\" cy=\"18.6\" r=\"1.75\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "compat-jouable": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M12 11.1v5.4\"/><circle cx=\"12\" cy=\"7.6\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "compat-jouable-signe": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 10.5v8\"/><circle cx=\"12\" cy=\"5.9\" r=\"1.75\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "compat-non": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M5.8 5.8l12.4 12.4\"/></svg>",
  "compat-non-signe": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5.5 5.5l13 13\"/></svg>",
  "compat-verifie": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M8 12.25l2.75 2.75 5.25-5.5\"/></svg>",
  "compat-verifie-signe": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5.75 12.5l4 4 8.5-8.75\"/></svg>",
  "console-arcade": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M7 2.75h10a1.5 1.5 0 0 1 1.5 1.5V13l2 2.25v5.5a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5v-5.5l2-2.25V4.25A1.5 1.5 0 0 1 7 2.75z\"/><rect x=\"8.25\" y=\"5.75\" width=\"7.5\" height=\"5.5\" rx=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"9\" cy=\"17.25\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"15\" cy=\"17.25\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "console-dos": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M6.25 3.5h9.5l4.75 4.75v9.5a2.75 2.75 0 0 1-2.75 2.75H6.25A2.75 2.75 0 0 1 3.5 17.75V6.25A2.75 2.75 0 0 1 6.25 3.5z\"/><rect x=\"7.5\" y=\"3.5\" width=\"7\" height=\"4.25\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M8 16.25h8\"/></svg>",
  "console-emulation": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M4 20.75V11a8 8 0 0 1 16 0v9.75l-2.65-2.1-2.7 2.1L12 18.65l-2.65 2.1-2.7-2.1z\"/><circle cx=\"9\" cy=\"11\" r=\"1.6\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"15\" cy=\"11\" r=\"1.6\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "console-saturn": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"5.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M6.6 10.1C4.1 10.8 2.75 11.6 2.75 12.5c0 1.9 4.15 3.5 9.25 3.5s9.25-1.6 9.25-3.5c0-.9-1.35-1.7-3.85-2.4\"/></svg>",
  "console-scummvm": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M9.25 8.25l10.5 4.1-4.5 1.6-1.6 4.5z\"/><path d=\"M5.75 4.75 3.5 2.5M4.5 9H2.25M9 4.5V2.25\"/></svg>",
  "contenant-marque": "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\"><circle cx=\"12\" cy=\"12\" r=\"12\"/></svg>",
  "de": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"rotate(-10 11.25 12.75)\"><rect x=\"4\" y=\"5.5\" width=\"14.5\" height=\"14.5\" rx=\"4\" fill=\"currentColor\" fill-opacity=\".22\"/><circle cx=\"7.75\" cy=\"9.25\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"11.25\" cy=\"12.75\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"14.75\" cy=\"16.25\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/></g><path d=\"M20.5 2.25v2.5M19.25 3.5h2.5\"/></svg>",
  "deconnexion": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M9.25 3.75h-2.5a3 3 0 0 0-3 3v10.5a3 3 0 0 0 3 3h2.5\"/><path d=\"M10.75 12h9.5M16.25 7.75 20.5 12l-4.25 4.25\"/></svg>",
  "discussion": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M3.25 7.5A3.5 3.5 0 0 1 6.75 4L17.25 4A3.5 3.5 0 0 1 20.75 7.5L20.75 12.75A3.5 3.5 0 0 1 17.25 16.25L11.5 16.25L8.96 18.79A1 1 0 0 1 7.25 18.09L7.25 16.25L6.75 16.25A3.5 3.5 0 0 1 3.25 12.75z\"/><circle cx=\"8\" cy=\"10.13\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12\" cy=\"10.13\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"16\" cy=\"10.13\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "dossier": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M3.25 7.25a3 3 0 0 1 3-3h2.85a2 2 0 0 1 1.55.75l1.35 1.7h5.75a3 3 0 0 1 3 3v7.55a3 3 0 0 1-3 3H6.25a3 3 0 0 1-3-3z\"/><path d=\"M3.25 10.5h17.5\"/></svg>",
  "duree": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M7 3.25h10v2.5c0 3-3.1 3.75-3.1 6.25s3.1 3.25 3.1 6.25v2.5H7v-2.5c0-3 3.1-3.75 3.1-6.25S7 8.75 7 5.75z\"/><path d=\"M5.25 3.25h13.5M5.25 20.75h13.5\"/><path fill=\"currentColor\" stroke=\"none\" d=\"M9.4 19.5c.35-1.5 1.35-2.4 2.6-2.4s2.25.9 2.6 2.4z\"/></svg>",
  "eclair": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M13.9 4.15A0.4 0.4 0 0 0 13.21 3.82L5.3 12.77A0.8 0.8 0 0 0 5.9 14.1L10.95 14.1L10.1 19.85A0.4 0.4 0 0 0 10.79 20.18L18.7 11.23A0.8 0.8 0 0 0 18.1 9.9L13.05 9.9z\"/></svg>",
  "eco": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M6 18C4.5 10 10.5 4.5 19.75 4.25 20 13.5 14 19.5 6 18z\"/><path d=\"M3.75 20.25 12.75 11.25\"/></svg>",
  "effacer": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M9 9l6 6M15 9l-6 6\"/></svg>",
  "egaliseur": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5.5 12.5v6.5M12 5v14M18.5 9v10\"/></svg>",
  "emulateur": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M11.52 4.76A1 1 0 0 1 12.48 4.76L18.81 8.2A1.2 1.2 0 0 1 18.81 10.3L12.48 13.74A1 1 0 0 1 11.52 13.74L5.19 10.3A1.2 1.2 0 0 1 5.19 8.2z\"/><path d=\"M3.25 14.5 12 19.25l8.75-4.75\"/></svg>",
  "etiquette": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M3.5 6A2.5 2.5 0 0 1 6 3.5L10.92 3.5A2 2 0 0 1 12.34 4.09L19.59 11.34A2 2 0 0 1 19.59 14.16L14.16 19.59A2 2 0 0 1 11.34 19.59L4.09 12.34A2 2 0 0 1 3.5 10.92z\"/><circle cx=\"8.25\" cy=\"8.25\" r=\"1.6\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "favori": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M10.75 10a3.6 3.6 0 0 1 7.2 0c0 4.5-4.8 7.6-7.2 9.6-2.4-2-7.2-5.1-7.2-9.6a3.6 3.6 0 0 1 7.2 0z\"/><path d=\"M20.5 2.25v2.5M19.25 3.5h2.5\"/></svg>",
  "favori-plein": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" d=\"M10.75 10a3.6 3.6 0 0 1 7.2 0c0 4.5-4.8 7.6-7.2 9.6-2.4-2-7.2-5.1-7.2-9.6a3.6 3.6 0 0 1 7.2 0z\"/><path d=\"M20.5 2.25v2.5M19.25 3.5h2.5\"/></svg>",
  "fermer": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 6l12 12M18 6 6 18\"/></svg>",
  "fiche": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4.5\" y=\"2.75\" width=\"15\" height=\"18.5\" rx=\"3.5\" fill=\"currentColor\" fill-opacity=\".22\"/><rect x=\"7.75\" y=\"6\" width=\"8.5\" height=\"4.5\" rx=\"1.5\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M8 13.75h8M8 17.75h4.5\"/></svg>",
  "filtre-consoles": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2.5\" y=\"6.5\" width=\"19\" height=\"11\" rx=\"3\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M8 10.25v3.5M6.25 12h3.5\"/><circle cx=\"14.5\" cy=\"13.25\" r=\"1.6\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"17.75\" cy=\"10.75\" r=\"1.6\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "filtre-hors-steam": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M3.5 9.75A2.75 2.75 0 0 1 6.25 7h2.25a2.25 2.25 0 1 1 3.5 0h2.25a2.75 2.75 0 0 1 2.75 2.75v2.25a2.25 2.25 0 1 1 0 3.5v2.25a2.75 2.75 0 0 1-2.75 2.75h-8A2.75 2.75 0 0 1 3.5 17.75z\"/></svg>",
  "filtre-installes": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M4 14.5v3A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5v-3\"/><path d=\"M7.25 7.75l3.5 3.5 6-6.5\"/></svg>",
  "filtre-tous": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4.25 16.75V6.5a3 3 0 0 1 3-3h8.25\"/><rect x=\"8.25\" y=\"7.5\" width=\"11.5\" height=\"13.25\" rx=\"3\" fill=\"currentColor\" fill-opacity=\".22\"/></svg>",
  "genre-action": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"10.25\" cy=\"14.25\" r=\"6.5\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M15.1 9.9l1.4-1.4\"/><path d=\"M16.75 7.25c.6-1.6 1.9-2.5 3.5-2.25\"/><circle cx=\"20.25\" cy=\"4.25\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "genre-adulte": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M6.75 9.5 8.5 8v8\"/><circle cx=\"14.75\" cy=\"9.95\" r=\"1.95\"/><circle cx=\"14.75\" cy=\"14.15\" r=\"2.25\"/></svg>",
  "genre-animaux": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M12 12c2.75 0 5.5 3.1 5.5 5.6 0 1.8-1.4 2.9-3.1 2.9-1.05 0-1.6-.5-2.4-.5s-1.35.5-2.4.5c-1.7 0-3.1-1.1-3.1-2.9 0-2.5 2.75-5.6 5.5-5.6z\"/><circle cx=\"4.75\" cy=\"10.5\" r=\".75\" fill=\"currentColor\"/><circle cx=\"9\" cy=\"5.75\" r=\".75\" fill=\"currentColor\"/><circle cx=\"15\" cy=\"5.75\" r=\".75\" fill=\"currentColor\"/><circle cx=\"19.25\" cy=\"10.5\" r=\".75\" fill=\"currentColor\"/></svg>",
  "genre-aventure": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path fill=\"currentColor\" d=\"M15 9l-1.6 4.4L9 15l1.6-4.4z\"/></svg>",
  "genre-beatemall": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M12 2.5 13.91 7.38 17.66 6.34 16.62 10.09 21.5 12 16.62 13.91 17.3 17.3 13.91 16.62 12 21.25 10.09 16.62 6.34 17.66 7.38 13.91 2.5 12 7.38 10.09 6.52 6.52 10.09 7.38z\"/></svg>",
  "genre-cartes": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9.5 7V5.5A2.5 2.5 0 0 1 12 3h6a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1-2.5 2.5h-3.5\"/><rect x=\"3.5\" y=\"7\" width=\"11\" height=\"14\" rx=\"2.5\" fill=\"currentColor\" fill-opacity=\".22\"/><path fill=\"currentColor\" d=\"M9 11.75l1.75 2.25L9 16.25 7.25 14z\"/></svg>",
  "genre-casino": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\" stroke=\"none\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M14.7 3.68A8.75 8.75 0 0 1 20.32 9.3M20.32 14.7A8.75 8.75 0 0 1 14.7 20.32M9.3 20.32A8.75 8.75 0 0 1 3.68 14.7M3.68 9.3A8.75 8.75 0 0 1 9.3 3.68\"/></svg>",
  "genre-casual": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\"/><circle cx=\"9\" cy=\"9.75\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"15\" cy=\"9.75\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M8.25 14c.9 1.5 2.2 2.25 3.75 2.25s2.85-.75 3.75-2.25\"/></svg>",
  "genre-chasse": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"14.25\" cy=\"5.25\" r=\"2\"/><path d=\"M14.25 7.25v7.5a4.25 4.25 0 0 1-8.5 0V12.5l2.75 2.75\"/></svg>",
  "genre-combat": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M8 16.75c-1.9-1.4-3.25-3.6-3.25-6.25V8.75A5.5 5.5 0 0 1 10.25 3.25h3.5a5.5 5.5 0 0 1 5.5 5.5v3c0 2-.9 3.75-2.5 5z\"/><path d=\"M4.75 10.75c2.25-.5 4.25.5 5 2.5\"/><rect x=\"7.5\" y=\"16.75\" width=\"9.5\" height=\"4\" rx=\"1.5\"/></svg>",
  "genre-compil": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M5.5 4.75h11a1.5 1.5 0 0 1 1.5 1.5v2.5a1.5 1.5 0 0 1-1.5 1.5h2a1.5 1.5 0 0 1 1.5 1.5v2.5a1.5 1.5 0 0 1-1.5 1.5H18a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-2A1.5 1.5 0 0 1 5 15.25h.75a1.5 1.5 0 0 1-1.5-1.5v-2.5a1.5 1.5 0 0 1 1.5-1.5H5.5A1.5 1.5 0 0 1 4 8.25v-2a1.5 1.5 0 0 1 1.5-1.5z\"/><path d=\"M5.5 9.75h11M5.75 15.25H18\"/></svg>",
  "genre-course": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5.25 21V4\"/><rect x=\"5.25\" y=\"4\" width=\"14\" height=\"9.5\" rx=\"2\" fill=\"currentColor\" fill-opacity=\".22\"/><rect x=\"6.5\" y=\"5.25\" width=\"3.9\" height=\"3.6\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"14.1\" y=\"5.25\" width=\"3.9\" height=\"3.6\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"10.3\" y=\"8.65\" width=\"3.9\" height=\"3.6\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "genre-educatif": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M12 4.5l9.5 4.5-9.5 4.5L2.5 9z\"/><path d=\"M6.5 11.25v4.25c3 2.25 8 2.25 11 0v-4.25M21.5 9v5\"/><circle cx=\"21.5\" cy=\"15.5\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "genre-flipper": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 3.5v8.5M20 3.5v8.5\"/><path fill=\"currentColor\" d=\"M4 13.25l6.25 4.25-6.25-1.75zM20 13.25l-6.25 4.25 6.25-1.75z\"/><circle cx=\"13.5\" cy=\"7\" r=\"2\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "genre-lightgun": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M3.25 6.75H18.5a2.25 2.25 0 0 1 2.25 2.25v2.25l-.5 9h-4.75l-1.75-9H3.25z\"/><path d=\"M9.5 11.25v1.5a3 3 0 0 0 3 3h2.25\"/></svg>",
  "genre-mmo": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M3.25 12h17.5M12 3.25c-2.5 2.4-3.75 5.4-3.75 8.75s1.25 6.35 3.75 8.75c2.5-2.4 3.75-5.4 3.75-8.75S14.5 5.65 12 3.25z\"/></svg>",
  "genre-musique": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"8\" cy=\"17.5\" r=\"3.25\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M11.25 17.5V3.75\"/><path d=\"M11.25 3.75c.5 2.6 6.5 3.2 6.5 8\"/></svg>",
  "genre-party": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M3.75 20.25l4-12 8 8z\"/><path d=\"M11.5 9.5c.5-1.75 2-2.5 1.5-4.75M14.5 12.5c1.75-.5 2.5-2 4.75-1.5\"/><circle cx=\"17.5\" cy=\"5.25\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"9.5\" cy=\"3.75\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"20.25\" cy=\"15\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "genre-plateforme": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M3.5 20.5v-3.75h6v3.75M14.5 20.5v-7.25h6v7.25\"/><path d=\"M6.5 13c.5-4 3.25-7 6.75-7\"/><circle cx=\"17.25\" cy=\"6.5\" r=\"2\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "genre-puzzle": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M3.75 6.5h16.5V12h-5.5v5.5h-5.5V12h-5.5z\"/><path d=\"M9.25 6.5V12M14.75 6.5V12\"/></svg>",
  "genre-quiz": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M6.5 3.25h11a3.25 3.25 0 0 1 3.25 3.25v8a3.25 3.25 0 0 1-3.25 3.25h-6.25l-4.5 3.25v-3.25h-.25a3.25 3.25 0 0 1-3.25-3.25v-8A3.25 3.25 0 0 1 6.5 3.25z\"/><path d=\"M9.75 8.25a2.25 2.25 0 1 1 3.1 2.1c-.55.25-.85.7-.85 1.3\"/><circle cx=\"12\" cy=\"14.75\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "genre-reflexion": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M12 2.75a6.25 6.25 0 0 0-3.75 11.25c.8.6 1.25 1.4 1.25 2.25h5c0-.85.45-1.65 1.25-2.25A6.25 6.25 0 0 0 12 2.75z\"/><path d=\"M9.75 20.25h4.5\"/></svg>",
  "genre-rpg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M20.25 3.75l-.75 4-8.25 8.25-3.25-3.25 8.25-8.25z\"/><path d=\"M6.25 11.75l6 6M8.25 15.75l-3 3\"/><circle cx=\"4.5\" cy=\"19.5\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "genre-shmup": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M12 5c1.4 1.1 2.25 3.1 2.25 5.5v2.25l5.5 4v2.75l-5.5-1.5-.75 2h-3l-.75-2-5.5 1.5V16.75l5.5-4V10.5C9.75 8.1 10.6 6.1 12 5z\"/><path d=\"M5.5 4.5v2M18.5 4.5v2\"/></svg>",
  "genre-simulation": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"10.25\" y=\"3.25\" width=\"9.5\" height=\"17.5\" rx=\"2.5\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M10.25 9.75H6.5A2.75 2.75 0 0 0 3.75 12.5v8.25h6.5\"/><rect x=\"12.5\" y=\"6.5\" width=\"2\" height=\"2.25\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"15.5\" y=\"6.5\" width=\"2\" height=\"2.25\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"12.5\" y=\"11\" width=\"2\" height=\"2.25\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"15.5\" y=\"11\" width=\"2\" height=\"2.25\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"6\" y=\"13.25\" width=\"2\" height=\"2.25\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "genre-societe": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M12 3.25a3 3 0 0 1 2.1 5.15l4.75 1.6a1.9 1.9 0 0 1 .45 3.35l-2.55 1.65 2.35 4.4a1.3 1.3 0 0 1-1.15 1.9h-2.7L12 17.5l-3.25 3.8h-2.7a1.3 1.3 0 0 1-1.15-1.9l2.35-4.4-2.55-1.65a1.9 1.9 0 0 1 .45-3.35l4.75-1.6A3 3 0 0 1 12 3.25z\"/></svg>",
  "genre-sport": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path fill=\"currentColor\" d=\"M12 10.1 13.81 11.41 13.12 13.54 10.88 13.54 10.19 11.41z\"/><path d=\"M12 7.4L12 3.25M16.37 10.58L20.32 9.3M14.7 15.72L17.14 19.08M9.3 15.72L6.86 19.08M7.63 10.58L3.68 9.3\"/></svg>",
  "genre-strategie": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M5 3.75h2.25v2.75h3.65V3.75h2.2v2.75h3.65V3.75H19v5l-2.5 2v6l2.5 2.5v1.5H5v-1.5l2.5-2.5v-6L5 8.75z\"/></svg>",
  "genre-tir": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"7\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M12 3.25v3.5M12 17.25v3.5M3.25 12h3.5M17.25 12h3.5\"/><circle cx=\"12\" cy=\"12\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "grille": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.25\" y=\"3.25\" width=\"6.75\" height=\"6.75\" rx=\"2.5\"/><rect x=\"14\" y=\"3.25\" width=\"6.75\" height=\"6.75\" rx=\"2.5\"/><rect x=\"3.25\" y=\"14\" width=\"6.75\" height=\"6.75\" rx=\"2.5\"/><rect x=\"14\" y=\"14\" width=\"6.75\" height=\"6.75\" rx=\"2.5\"/></svg>",
  "histoire": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M12 6.5C10 4.75 7.25 4.25 3.75 4.5v13c3.5-.25 6.25.25 8.25 2 2-1.75 4.75-2.25 8.25-2v-13C16.75 4.25 14 4.75 12 6.5z\"/><path d=\"M12 6.5v13\"/></svg>",
  "illustrations": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"3.5\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M3.5 17.5 9 12l4 4 2.5-2.5 5 5\"/><circle cx=\"15.5\" cy=\"8.5\" r=\"1.75\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "info": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M12 11.75v4.5\"/><circle cx=\"12\" cy=\"7.75\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "jouer": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M7.5 5.2v13.6a1.2 1.2 0 0 0 1.8 1l10.4-6.8a1.2 1.2 0 0 0 0-2L9.3 4.2a1.2 1.2 0 0 0-1.8 1z\"/></svg>",
  "joueurs": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" stroke=\"none\" fill-rule=\"evenodd\" d=\"M7.71 5.01h8.59a5.42 5.42 0 0 1 5.31 4.41l1.02 5.65a3.28 3.28 0 0 1 -5.54 2.94L14.71 15.74H9.29l-2.37 2.26a3.28 3.28 0 0 1 -5.54 -2.94l1.02 -5.65a5.42 5.42 0 0 1 5.31 -4.41zM6.48 8.37A0.45 0.45 0 0 1 6.93 7.92L8.03 7.92A0.45 0.45 0 0 1 8.48 8.37L8.48 9.32L9.43 9.32A0.45 0.45 0 0 1 9.88 9.77L9.88 10.87A0.45 0.45 0 0 1 9.43 11.32L8.48 11.32L8.48 12.27A0.45 0.45 0 0 1 8.03 12.72L6.93 12.72A0.45 0.45 0 0 1 6.48 12.27L6.48 11.32L5.53 11.32A0.45 0.45 0 0 1 5.08 10.87L5.08 9.77A0.45 0.45 0 0 1 5.53 9.32L6.48 9.32zM16.44 11.67a1.5 1.5 0 1 0 -3 0 1.5 1.5 0 1 0 3 0zM19.38 8.85a1.5 1.5 0 1 0 -3 0 1.5 1.5 0 1 0 3 0z\"/></svg>",
  "luminosite": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"3\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M18.75 12L20.75 12M16.77 16.77L18.19 18.19M12 18.75L12 20.75M7.23 16.77L5.81 18.19M5.25 12L3.25 12M7.23 7.23L5.81 5.81M12 5.25L12 3.25M16.77 7.23L18.19 5.81\"/></svg>",
  "manette": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M8.2 5.5h7.6a4.8 4.8 0 0 1 4.7 3.9l.9 5a2.9 2.9 0 0 1-4.9 2.6L14.4 15H9.6l-2.1 2a2.9 2.9 0 0 1-4.9-2.6l.9-5a4.8 4.8 0 0 1 4.7-3.9z\"/><path d=\"M8 8.9v2.6M6.7 10.2h2.6\"/><circle cx=\"14.6\" cy=\"11.4\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"17.2\" cy=\"8.9\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "micro": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"9\" y=\"3.25\" width=\"6\" height=\"10.5\" rx=\"3\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M5 11a7 7 0 0 0 14 0M12 18v2.75\"/></svg>",
  "moins": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14\"/></svg>",
  "monter": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 19.75V4.75M6.5 10.25 12 4.75l5.5 5.5\"/></svg>",
  "musique": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"8\" cy=\"17.5\" r=\"3.25\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M11.25 17.5V3.75\"/><path d=\"M11.25 3.75c.5 2.6 6.5 3.2 6.5 8\"/></svg>",
  "musique-coupee": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"8\" cy=\"17.5\" r=\"3.25\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M11.25 17.5V3.75\"/><path d=\"M11.25 3.75c.5 2.6 6.5 3.2 6.5 8\"/><path d=\"M3.75 3.75L7.75 7.75M14.75 14.75L20.25 20.25\"/></svg>",
  "ne-pas-deranger": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" stroke=\"none\" d=\"M6 10.95L6 13.5L4.6 15.46L4.37 15.84L4.35 16.22L4.54 16.55L4.91 16.74L11.8 16.75zM12 3.5L11.37 3.53L10.6 3.67L9.85 3.9L9.16 4.21L18 13.05L18 9.97L17.95 8.72L17.66 7.5L17.12 6.37L16.35 5.37L15.4 4.56L14.44 4.02L13.25 3.63z\"/><path d=\"M18 13.05L18 9.5A6 6 0 0 0 12 3.5A6 6 0 0 0 9.16 4.21M6 10.95L6 13.5L4.5 15.6A0.7 0.7 0 0 0 5.1 16.75L11.8 16.75\"/><path d=\"M10.5 20.5L13.5 20.5\"/><path d=\"M3.75 3.75l16.5 16.5\"/></svg>",
  "non-installe": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" stroke=\"none\" d=\"M16.8 18.55H9.4A6.15 6.15 0 1 1 15.3 10.65H16.8A3.95 3.95 0 0 1 16.8 18.55z\"/><path d=\"M13.6 18.55L9.4 18.55A6.15 6.15 0 0 1 4.19 9.14M11.62 6.66A6.15 6.15 0 0 1 15.14 10.19M15.6 10.65L16.8 10.65A3.95 3.95 0 0 1 20.61 15.65\"/><path d=\"M3.75 3.75l16.5 16.5\"/></svg>",
  "note": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" d=\"M11.36 4.58A0.7 0.7 0 0 1 12.64 4.58L14.53 8.84A0.5 0.5 0 0 0 14.94 9.13L19.57 9.62A0.7 0.7 0 0 1 19.96 10.83L16.51 13.95A0.5 0.5 0 0 0 16.35 14.43L17.32 18.98A0.7 0.7 0 0 1 16.28 19.73L12.25 17.41A0.5 0.5 0 0 0 11.75 17.41L7.72 19.73A0.7 0.7 0 0 1 6.68 18.98L7.65 14.43A0.5 0.5 0 0 0 7.49 13.95L4.04 10.83A0.7 0.7 0 0 1 4.43 9.62L9.06 9.13A0.5 0.5 0 0 0 9.47 8.84z\"/></svg>",
  "note-vide": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11.36 4.58A0.7 0.7 0 0 1 12.64 4.58L14.53 8.84A0.5 0.5 0 0 0 14.94 9.13L19.57 9.62A0.7 0.7 0 0 1 19.96 10.83L16.51 13.95A0.5 0.5 0 0 0 16.35 14.43L17.32 18.98A0.7 0.7 0 0 1 16.28 19.73L12.25 17.41A0.5 0.5 0 0 0 11.75 17.41L7.72 19.73A0.7 0.7 0 0 1 6.68 18.98L7.65 14.43A0.5 0.5 0 0 0 7.49 13.95L4.04 10.83A0.7 0.7 0 0 1 4.43 9.62L9.06 9.13A0.5 0.5 0 0 0 9.47 8.84z\"/></svg>",
  "notifications": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M12 3.5a6 6 0 0 0-6 6v4l-1.5 2.1a.7.7 0 0 0 .6 1.15h13.8a.7.7 0 0 0 .6-1.15L18 13.5v-4a6 6 0 0 0-6-6z\"/><path d=\"M10.5 20.5h3\"/></svg>",
  "nouveau": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M10.5 6.25Q11.38 12.38 17.5 13.25Q11.38 14.12 10.5 20.25Q9.62 14.12 3.5 13.25Q9.62 12.38 10.5 6.25z\"/><path fill=\"currentColor\" stroke=\"none\" d=\"M18.75 2.25Q19.2 5.05 22 5.5Q19.2 5.95 18.75 8.75Q18.3 5.95 15.5 5.5Q18.3 5.05 18.75 2.25z\"/></svg>",
  "nuit": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M20.75 12A8.75 8.75 0 1 1 12 3.25a6.5 6.5 0 0 0 8.75 8.75z\"/></svg>",
  "options": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" fill-rule=\"evenodd\" d=\"M10.21 5.34 10.5 3.02 13.5 3.02 13.79 5.34 16.88 7.12 19.02 6.21 20.52 8.81 18.66 10.21 18.66 13.79 20.52 15.19 19.02 17.79 16.88 16.88 13.79 18.66 13.5 20.98 10.5 20.98 10.21 18.66 7.12 16.88 4.98 17.79 3.48 15.19 5.34 13.79 5.34 10.21 3.48 8.81 4.98 6.21 7.12 7.12zM15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0z\"/></svg>",
  "patch": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M14 3.25H7.75A3.25 3.25 0 0 0 4.5 6.5v11a3.25 3.25 0 0 0 3.25 3.25h8.5a3.25 3.25 0 0 0 3.25-3.25V8.75z\"/><path fill=\"currentColor\" d=\"M14 3.25v4a1.5 1.5 0 0 0 1.5 1.5h4z\"/></svg>",
  "pause": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"6\" y=\"4.5\" width=\"4\" height=\"15\" rx=\"1.75\" fill=\"currentColor\" fill-opacity=\".22\"/><rect x=\"14\" y=\"4.5\" width=\"4\" height=\"15\" rx=\"1.75\" fill=\"currentColor\" fill-opacity=\".22\"/></svg>",
  "performance": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M4.42 18.38A8.75 8.75 0 1 1 19.58 18.38\"/><path d=\"M12 14 15.21 10.17\"/><circle cx=\"12\" cy=\"14\" r=\"1.6\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "plus": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 5v14M5 12h14\"/></svg>",
  "presse": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"9\" r=\"5.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M9.1 14.1 7.75 20.75l4.25-2.25 4.25 2.25-1.35-6.65\"/><path fill=\"currentColor\" stroke=\"none\" d=\"M12 6.15L12.82 8.12L14.95 8.29L13.33 9.68L13.82 11.76L12 10.64L10.18 11.76L10.67 9.68L9.05 8.29L11.18 8.12z\"/></svg>",
  "profil": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"7.25\" r=\"3.5\" fill=\"currentColor\" fill-opacity=\".22\"/><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M5 20.5c0-3.75 3.1-6.25 7-6.25s7 2.5 7 6.25\"/></svg>",
  "proprietes": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3.5 8h17M3.5 16h17\"/><circle cx=\"15\" cy=\"8\" r=\"3\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"9\" cy=\"16\" r=\"3\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "ps-carre": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"5.75\" y=\"5.75\" width=\"12.5\" height=\"12.5\" rx=\"2.5\"/></svg>",
  "ps-croix": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6.25 6.25l11.5 11.5M17.75 6.25l-11.5 11.5\"/></svg>",
  "ps-rond": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"7\"/></svg>",
  "ps-triangle": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10.95 6.4a1.2 1.2 0 0 1 2.1 0l5.75 10.15a1.2 1.2 0 0 1-1.05 1.8H6.25a1.2 1.2 0 0 1-1.05-1.8z\"/></svg>",
  "quitter-bp": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.25\" y=\"3.75\" width=\"17.5\" height=\"16.5\" rx=\"3.5\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M3.25 8.75h17.5\"/><path d=\"M9.75 12.25l4.5 4.5M14.25 12.25l-4.5 4.5\"/></svg>",
  "recherche": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M15.6 15.6l4.9 4.9\"/></svg>",
  "redemarrer": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20.25 12a8.25 8.25 0 1 1-8.25-8.25c2.31 0 4.52.92 6.18 2.51l2.07 1.99\"/><path d=\"M20.25 3.75v4.5h-4.5\"/></svg>",
  "reduire": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.25\" y=\"3.75\" width=\"17.5\" height=\"16.5\" rx=\"3.5\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M3.25 8.75h17.5\"/><path d=\"M8.5 15h7\"/></svg>",
  "reglages": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3.75 6h16.5M3.75 12h16.5M3.75 18h16.5\"/><circle cx=\"15\" cy=\"6\" r=\"2.75\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"8.5\" cy=\"12\" r=\"2.75\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"15.5\" cy=\"18\" r=\"2.75\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "retour": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 14 4 9l5-5\"/><path d=\"M4 9h10.5a5.5 5.5 0 0 1 0 11H11\"/></svg>",
  "souris": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"6.25\" y=\"3.25\" width=\"11.5\" height=\"17.5\" rx=\"5.75\" fill=\"currentColor\" fill-opacity=\".22\"/><rect x=\"10.75\" y=\"6.75\" width=\"2.5\" height=\"4\" rx=\"1.25\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "statistiques": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.75\" y=\"12\" width=\"4\" height=\"8.25\" rx=\"2\"/><rect x=\"10\" y=\"3.75\" width=\"4\" height=\"16.5\" rx=\"2\" fill=\"currentColor\" fill-opacity=\".22\"/><rect x=\"16.25\" y=\"8\" width=\"4\" height=\"12.25\" rx=\"2\"/></svg>",
  "steam-deck": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2.5\" y=\"6\" width=\"19\" height=\"12\" rx=\"3.5\" fill=\"currentColor\" fill-opacity=\".22\"/><rect x=\"8.25\" y=\"9\" width=\"7.5\" height=\"6\" rx=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"6\" cy=\"10.25\" r=\"1\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"18\" cy=\"10.25\" r=\"1\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "stockage": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M4.5 6.5a7.5 3 0 0 1 15 0v11a7.5 3 0 0 1-15 0z\"/><path d=\"M4.5 6.5a7.5 3 0 0 0 15 0M4.5 12a7.5 3 0 0 0 15 0\"/></svg>",
  "telechargement": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M4 14.5v3A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5v-3\"/><path d=\"M12 3.5V12.5M7.75 8.5 12 12.75l4.25-4.25\"/></svg>",
  "temps": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\" fill=\"currentColor\" fill-opacity=\".22\"/><path d=\"M12 7.25V12l3.25 2.25\"/></svg>",
  "touche-bumper": "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\"><rect y=\"6\" width=\"24\" height=\"12\" rx=\"6\"/></svg>",
  "touche-face": "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\"><circle cx=\"12\" cy=\"12\" r=\"12\"/></svg>",
  "touche-gachette": "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M2 19.5v-8C2 5.9 6.5 1.5 12 1.5s10 4.4 10 10v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z\"/></svg>",
  "touche-menu": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 7.5h12M6 12h12M6 16.5h12\"/></svg>",
  "touche-vue": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 14H6.75A2.5 2.5 0 0 1 4.25 11.5V7A2.5 2.5 0 0 1 6.75 4.5h5.5A2.5 2.5 0 0 1 14.75 7v3\"/><rect x=\"9\" y=\"10\" width=\"10.75\" height=\"9.5\" rx=\"2.5\"/></svg>",
  "tri": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3.5 6.25h9M3.5 12h6M3.5 17.75h3\"/><path d=\"M17 4.75v14M13.5 15.25l3.5 3.5 3.5-3.5\"/></svg>",
  "trophee": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M7 5.5h8v4a4 4 0 0 1-8 0z\"/><path d=\"M7 7.5H4.5A1.5 1.5 0 0 0 3 9v.2a3.2 3.2 0 0 0 4.6 2.4M15 7.5h2.5A1.5 1.5 0 0 1 19 9v.2a3.2 3.2 0 0 1-4.6 2.4\"/><path d=\"M11 13.5V20M8 20h6\"/><path d=\"M20.5 2.25v2.5M19.25 3.5h2.5\"/></svg>",
  "volume": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" fill-opacity=\".22\" d=\"M3.25 10.5A1.5 1.5 0 0 1 4.75 9L7.25 9L10.33 6.24A1 1 0 0 1 12 6.99L12 17.01A1 1 0 0 1 10.33 17.76L7.25 15L4.75 15A1.5 1.5 0 0 1 3.25 13.5z\"/><path d=\"M15.82 9.62A4.5 4.5 0 0 1 15.82 14.38M18.01 5.99A8.5 8.5 0 0 1 18.01 18.01\"/></svg>",
  "vue-steam": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.25\" y=\"4\" width=\"17.5\" height=\"16\" rx=\"3.5\" fill=\"currentColor\" fill-opacity=\".22\"/><path fill=\"currentColor\" stroke=\"none\" d=\"M3.25 7.5A3.5 3.5 0 0 1 6.75 4h10.5a3.5 3.5 0 0 1 3.5 3.5v2.25H3.25z\"/><rect x=\"6.5\" y=\"12.75\" width=\"4.5\" height=\"4.25\" rx=\"1.25\" fill=\"currentColor\" stroke=\"none\"/></svg>",
  "wifi": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9.07 15.27A4 4 0 0 1 14.93 15.27\"/><path d=\"M5.97 12.37A8.25 8.25 0 0 1 18.03 12.37\"/><path d=\"M2.86 9.48A12.5 12.5 0 0 1 21.14 9.48\"/><circle cx=\"12\" cy=\"18\" r=\"1.6\" fill=\"currentColor\" stroke=\"none\"/></svg>",
} as const;
export type IconId = keyof typeof ICON_SVG;

// Texte SVG prêt pour innerHTML / data-URI, à la taille voulue (px) et avec des attributs en plus.
// Classe « ki » : les styles peuvent viser ces icônes (épaisseur 2,5 protégée des anciennes règles).
export function iconSvg(id: IconId, size?: number, attrs = ""): string {
  const s = ICON_SVG[id] as string;
  const dim = size ? ` width="${size}" height="${size}"` : "";
  // Une classe passée dans attrs s'ajoute à « ki » (deux attributs class : le second serait ignoré).
  let cls = "ki";
  const rest = attrs.replace(/class="([^"]*)"/, (_m, c: string) => { cls += " " + c; return ""; }).trim();
  return s.replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" class="${cls}"${dim} aria-hidden="true" focusable="false"${rest ? " " + rest : ""}`);
}
// Data-URI (CSS mask / background).
export const iconUri = (id: IconId) => `url("data:image/svg+xml;utf8,${encodeURIComponent(iconSvg(id))}")`;
// Composant : l'icône se comporte comme un <svg> enfant direct (display: contents).
export const KIcon: FC<{ n: IconId; size?: number; className?: string }> = ({ n, size = 24, className }) => (
  <span className={className} style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: iconSvg(n, size) }} />
);

// Table unique des couleurs de touches par plateforme (contraste ≥ 5,78:1 sur le rond sombre #1A1530).
export const PAD_COLORS = {
 "xbox": {
  "south": {
   "contenant": "touche-face",
   "couleur": "#5BD18B",
   "contraste": 9.16,
   "libelle": "A"
  },
  "east": {
   "contenant": "touche-face",
   "couleur": "#F0686B",
   "contraste": 5.78,
   "libelle": "B"
  },
  "west": {
   "contenant": "touche-face",
   "couleur": "#5AA9F0",
   "contraste": 7.01,
   "libelle": "X"
  },
  "north": {
   "contenant": "touche-face",
   "couleur": "#F5C542",
   "contraste": 10.85,
   "libelle": "Y"
  },
  "lb": {
   "contenant": "touche-bumper",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "LB"
  },
  "rb": {
   "contenant": "touche-bumper",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "RB"
  },
  "lt": {
   "contenant": "touche-gachette",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "LT"
  },
  "rt": {
   "contenant": "touche-gachette",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "RT"
  },
  "start": {
   "contenant": "touche-face",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "symbole": "touche-menu"
  },
  "select": {
   "contenant": "touche-face",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "symbole": "touche-vue"
  }
 },
 "playstation": {
  "south": {
   "contenant": "touche-face",
   "couleur": "#86AEF5",
   "contraste": 7.86,
   "symbole": "ps-croix"
  },
  "east": {
   "contenant": "touche-face",
   "couleur": "#F27A8A",
   "contraste": 6.64,
   "symbole": "ps-rond"
  },
  "west": {
   "contenant": "touche-face",
   "couleur": "#E58FD0",
   "contraste": 7.68,
   "symbole": "ps-carre"
  },
  "north": {
   "contenant": "touche-face",
   "couleur": "#4FD1B5",
   "contraste": 9.31,
   "symbole": "ps-triangle"
  },
  "lb": {
   "contenant": "touche-bumper",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "L1"
  },
  "rb": {
   "contenant": "touche-bumper",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "R1"
  },
  "lt": {
   "contenant": "touche-gachette",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "L2"
  },
  "rt": {
   "contenant": "touche-gachette",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "R2"
  },
  "start": {
   "contenant": "touche-face",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "symbole": "touche-menu"
  },
  "select": {
   "contenant": "touche-face",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "symbole": "touche-vue"
  }
 },
 "nintendo": {
  "south": {
   "contenant": "touche-face",
   "couleur": "#F5C542",
   "contraste": 10.85,
   "libelle": "B"
  },
  "east": {
   "contenant": "touche-face",
   "couleur": "#F0686B",
   "contraste": 5.78,
   "libelle": "A"
  },
  "west": {
   "contenant": "touche-face",
   "couleur": "#5BD18B",
   "contraste": 9.16,
   "libelle": "Y"
  },
  "north": {
   "contenant": "touche-face",
   "couleur": "#5AA9F0",
   "contraste": 7.01,
   "libelle": "X"
  },
  "lb": {
   "contenant": "touche-bumper",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "L"
  },
  "rb": {
   "contenant": "touche-bumper",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "R"
  },
  "lt": {
   "contenant": "touche-gachette",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "ZL"
  },
  "rt": {
   "contenant": "touche-gachette",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "ZR"
  },
  "start": {
   "contenant": "touche-face",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "symbole": "plus"
  },
  "select": {
   "contenant": "touche-face",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "symbole": "moins"
  }
 },
 "steamdeck": {
  "south": {
   "contenant": "touche-face",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "A"
  },
  "east": {
   "contenant": "touche-face",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "B"
  },
  "west": {
   "contenant": "touche-face",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "X"
  },
  "north": {
   "contenant": "touche-face",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "Y"
  },
  "lb": {
   "contenant": "touche-bumper",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "L1"
  },
  "rb": {
   "contenant": "touche-bumper",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "R1"
  },
  "lt": {
   "contenant": "touche-gachette",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "L2"
  },
  "rt": {
   "contenant": "touche-gachette",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "libelle": "R2"
  },
  "start": {
   "contenant": "touche-face",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "symbole": "touche-menu"
  },
  "select": {
   "contenant": "touche-face",
   "couleur": "#FFFFFF",
   "contraste": 17.59,
   "symbole": "touche-vue"
  }
 }
} as const;
