#!/usr/bin/env python3
# Régénère src/ui/genreArt.ts à partir des dessins des genres (genres_a.py, piste A « Autocollant », maquette AC2).
# Usage : python3 tools/genre-art/build.py
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import genres_a as g  # noqa: E402

def _strip_paint(e: str) -> str:
    e = re.sub(r'\s(?:fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|opacity)="[^"]*"', '', e)
    return e

out = {}
for k, shapes in g.G.items():
    halo = ""
    body = ""
    for el, c in shapes:
        e = el.format(f=g.C[c])
        halo += _strip_paint(e)
        if 'stroke=' not in e:
            e = e.replace("/>", ' stroke="#2A1F3D" stroke-width="2.2" stroke-linejoin="round"/>')
        body += e
    out[k] = f'<g fill="#fff" stroke="#fff" stroke-width="8.5" stroke-linejoin="round" stroke-linecap="round">{halo}</g><g>{body}</g>'
TS = """// Icônes des genres, piste A « Autocollant » (maquettes AC et AC2 de la toile) : aplats vifs, trait d'encre,
// bord blanc pré-cuit (zéro filtre feMorphology sur le GPU du Deck). Généré par tools/genre-art/build.py.
/* eslint-disable max-len */
export const GENRE_ART: Record<string, string> = """ + json.dumps(out, ensure_ascii=False, indent=1) + """;

export const genreArtSvg = (k: string, size: number): string | null => {
  const body = GENRE_ART[k];
  if (!body) return null;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="kg-art" width="${size}" height="${size}" viewBox="-6 -6 76 76" aria-hidden="true" focusable="false">${body}</svg>`;
};
"""
open(os.path.join(HERE, "..", "..", "src", "ui", "genreArt.ts"), "w", encoding="utf-8").write(TS)
print(f"{len(out)} genres écrits dans src/ui/genreArt.ts")
