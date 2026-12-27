#!/usr/bin/env python3
# Régénère src/ui/genreArt.ts à partir des dessins des genres (genres_a.py, piste A « Autocollant », maquette AC2).
# Usage : python3 tools/genre-art/build.py
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import genres_a as g  # noqa: E402

out = {}
for k, shapes in g.G.items():
    body = ""
    for el, c in shapes:
        e = el.format(f=g.C[c])
        if 'stroke=' not in e:
            e = e.replace("/>", ' stroke="#2A1F3D" stroke-width="2.2" stroke-linejoin="round"/>')
        body += e
    out[k] = body
TS = """// Icônes des genres, piste A « Autocollant » (maquettes AC et AC2 de la toile) : aplats vifs, trait d'encre,
// bord blanc détouré. Fichier généré par tools/genre-art/build.py (ne pas modifier à la main) ; viewBox 64,
// marge de 6 pour le bord blanc et l'ombre.
/* eslint-disable max-len */
export const GENRE_ART: Record<string, string> = """ + json.dumps(out, ensure_ascii=False, indent=1) + """;

const FILTER = `<filter id="kumo-stk" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="w"/><feDropShadow in="w" dx="0" dy="2.5" stdDeviation="1.6" flood-color="#000" flood-opacity=".35" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
// Le filtre est répété dans chaque icône (définition identique) : une icône reste juste même seule dans sa fenêtre.
export const genreArtSvg = (k: string, size: number): string | null => {
  const body = GENRE_ART[k];
  if (!body) return null;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="kg-art" width="${size}" height="${size}" viewBox="-6 -6 76 76" aria-hidden="true" focusable="false"><defs>${FILTER}</defs><g filter="url(#kumo-stk)">${body}</g></svg>`;
};
"""
open(os.path.join(HERE, "..", "..", "src", "ui", "genreArt.ts"), "w", encoding="utf-8").write(TS)
print(f"{len(out)} genres écrits dans src/ui/genreArt.ts")
