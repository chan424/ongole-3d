# Ongole in 3D · ఒంగోలు

Explore the whole of Ongole, Andhra Pradesh, in your browser: walk its streets, fly over it,
or ride 11 km from the railway station to the SSN / RGUKT campus.

**Open the map: https://chan424.github.io/ongole-3d/**

![Ongole from above, with buildings in 3D and bilingual road signs](docs/map.jpg)

It runs on phones and computers, with nothing to install and no sign-in.
The map engine is [GeoLibre](https://github.com/opengeos/GeoLibre) 3.15.0.

## Ways to explore

| Mode | Computer | Phone |
| --- | --- | --- |
| **Map** | Drag to move, right-drag to tilt and turn, scroll to zoom | Pinch and drag, two fingers to tilt |
| **Walk** | W A S D or arrow keys, drag to look, Shift to run | Round pad to walk, drag to look |
| **Fly** | W A S D, E and Q for height, Shift for speed | Round pad, arrows for height |
| **Ride to RGUKT** | Pause, change speed or slide along the route | Same |
| **Tour** | Visits nine landmarks, ending at the campus | Same |

Search finds about 1,200 places. *Evening*, *Satellite*, *Hills* and *Signs* change the view.
*Copy link* gives you a link to exactly what you are looking at. Esc returns to the map.

![Street level on the ride to the campus](docs/street.jpg)

## What is real and what is estimated

- 57,077 building outlines come from Overture Maps (OpenStreetMap, Google and Microsoft footprints).
- 45,202 of them have a height estimated from 2023 satellite images. The rest are drawn as one storey.
- Roofs and ground show the real satellite photo (Esri World Imagery, about half a metre per pixel).
- The 199,391 trees stand where a 1 m canopy map (Meta and World Resources Institute) shows one. Their shapes are generated.
- Walls, windows, doors, shops, balconies, water tanks and wall colours are generated, as are road markings, road surfaces and street lighting. They are not photographs of the real places.
- Campus blocks are traced from the height data, because the campus is mapped only as one outline.
- The ground is flat while walking, flying or riding.
- The ride follows OpenStreetMap roads. Do not use it for navigation.

## How it is put together

| Folder | What it holds |
| --- | --- |
| `site/` | The explorer page, its code and the map data |
| `plugin/` | A small GeoLibre plugin that hands the map to the explorer page |
| `site/assets/town.js` | Draws the buildings, shadows, trees and roads over the GeoLibre map |
| `config/` | The GeoLibre project, map style and lock-down policy |
| `scripts/` | `build_site.py` makes the site; `fetch_sources.py`, `build_data.py` and `build_trees.py` remake the data |

Build it yourself with Python 3.9 or newer (no packages needed):

```
python scripts/build_site.py http://localhost:8000/
python -m http.server 8000 --directory dist
```

The build downloads GeoLibre from PyPI and stops if its SHA-256 is not the expected one.
To refresh the data: `pip install -r scripts/requirements.txt`, then `fetch_sources.py raw`, `build_data.py raw` and `build_trees.py raw`.

## Security

See [SECURITY.md](SECURITY.md). In short: the site is static files with no server, accounts or keys,
and visitors cannot change it. Only the owner can change this repository.

## Licences

Code: [MIT](LICENSE). Map data in `site/data/`: © OpenStreetMap contributors and Overture Maps Foundation,
[ODbL](https://opendatacommons.org/licenses/odbl/); heights from Google Open Buildings 2.5D Temporal, CC BY 4.0;
trees derived from High Resolution Canopy Height Maps by Meta and World Resources Institute, CC BY 4.0.
Satellite images are loaded live from Esri World Imagery (© Esri, Maxar, Earthstar Geographics) and are not stored here,
apart from the screenshots above. Typeface: Anek Telugu, SIL Open Font License.
