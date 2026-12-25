# Ongole in 3D · ఒంగోలు

Explore the whole of Ongole, Andhra Pradesh, in your browser: walk its streets, fly over it,
or ride 11 km from the railway station to the SSN / RGUKT campus.

**Open the map: https://chan424.github.io/ongole-3d/**

The same page also opens the other three RGUKT campuses — RK Valley, Nuzvid and Srikakulam — from the campus switcher or the search box. Campus buildings now carry framed windows, parapets, entrance porches, plazas, flagpoles, tanks, lamps and sports courts, and the Ongole streets have benches and bus shelters. Search finds each campus, its aliases such as IIIT Nuzvid or SSN, and landmarks such as the Main Gate, Academic Blocks, Central Library, Auditorium, hostels and Sports Ground. Each campus can be orbited from the air or walked at street level. Tirupati and Tirumala are a featured destination from search or the Tirupati fly option, including the temple, Swami Pushkarini, Vaikuntam, Silathoranam, Alipiri, Galigopuram, the town temples and Sri Venkateswara University (SVU) with its Main Gate, Admin Clock Tower, Central Library, Srinivasa Auditorium, SVUCE and Stadium; the page still opens in Ongole, and the four RGUKT campuses stay the main switcher. Search also finds villages, mandals and all 26 Andhra Pradesh districts. *AP Villages* stays off until you turn it on; the explorer then filters 175 reference places by category and district.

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

Search finds about 1,200 places, plus all four RGUKT campuses and their main buildings, Tirupati and Tirumala landmarks, 175 villages and all 26 district headquarters across Andhra Pradesh, and Street View stops such as Revat Laboratories, Pernamitta Hill, Andhra Kesari University – Pernamitta Campus and the IndianOil station. *Morning*, *Noon*, *Golden hour*, *Night*, *Satellite* and *Signs* change the view.
*Pollution heatmap*, *Population heatmap*, *AP Villages*, *Live Disasters & Alerts*, *Live Traffic* and *Town Potholes* stay off until you turn them on. Pollution uses live Open-Meteo air quality; population follows the IST clock and, when zoomed out, covers all 26 districts. *AP Villages* opens a compact explorer with category and district filters; each village card names the nearest RGUKT campus. Disaster alerts use live Open-Meteo weather (including the next 24 hours), the USGS earthquake feed and current GDACS cyclone and flood notices, and never invent an emergency. The Live Disasters panel shows feed status, active alerts and a 4-RGUKT campus safety strip. Live Traffic is an IST time-of-day congestion model for Ongole streets, the four RGUKT campus approaches, SVU / Tirupati, NH-16 and other Andhra Pradesh town and highway corridors. The Traffic & Campus Commute panel filters those corridors and flies to a selected road. Town Potholes shows mapped road-condition notes across the campuses, Ongole, Prakasam towns and other AP cities; the Town Potholes panel filters by severity and town. *Report Pothole* saves a pin only in this browser.
*Live sky* matches the light and clouds to Ongole right now. *Street View* opens 56 drive photographs along Kurnool Road (SH-39) through Pernamitta, with a synced map. *Google Street View* opens Google’s pictures at your spot in a new tab, where Google has them.
**Now in Ongole** shows the current weather and air quality, recent local headlines, and food, shops, temples, hospitals and hotels near you.
Camera markers and some place cards show real photographs.
*Copy link* gives you a link to exactly what you are looking at. Esc returns to the map.

![Street level on the ride to the campus](docs/street.jpg)

![The SSN / RGUKT campus, modelled from the satellite photo and photographs](docs/campus.jpg)

## What is real and what is estimated

- 87,455 buildings are shown. Their outlines come from Overture Maps and, where that leaves gaps in the crowded parts of town, from the Google and Microsoft footprints combined by VIDA.
- 72,186 of them have a height estimated from 2023 satellite images. The rest are drawn as one storey.
- Roofs and ground show the real satellite photo (Esri World Imagery, the May 2025 release, about half a metre per pixel), shifted a few metres so that it lines up with the outlines.
- The 199,213 trees stand where a 1 m canopy map (Meta and World Resources Institute) shows one. Those on the campus were found in the satellite photo. Their shapes are generated.
- Walls, windows, doors, balconies, water tanks and wall colours are generated, as are road surfaces, markings, poles and wires. They are not photographs of the real places.
- Name boards carry real names from the map data, on the building nearest to each mapped place. Shutters are generated.
- **The 3D streets are empty.** There is no free live traffic feed for Ongole. *Live Traffic* draws an IST time-of-day model of corridor congestion, with estimated speed and delay, including the four RGUKT campus approaches and SVU. If Open-Meteo already shows rain, the model notes a wet-road slowdown. It is not a sensor feed. The *Live traffic* links still open Google Maps.
- **Town potholes** are mapped reference notes for known rough stretches on the campus approaches, Ongole, Prakasam towns and other Andhra Pradesh cities, plus any pins you save with *Report Pothole*. Those pins stay in this browser only.
- The SSN / RGUKT campus is modelled by hand. The plan (blocks, drives, courts, ground, gate) is traced from the satellite photo; storeys, arches, domes, gate, statue, painted walls and garden tables follow photographs. Heights and small details are approximate.
- RK Valley, Nuzvid and Srikakulam are walkable campus scenes built from published layouts and photographs. Facades, gates, plazas and street furniture are modelled approximations. They are not satellite surveys.
- Tirupati and Tirumala sit on the satellite photo of the Seshachalam hills. The Venkateswara temple follows its east-to-west axis: the white Mahadwaram gopuram, Dwajasthambam, Vendi Vakili, Bangaru Vakili and the gilded Ananda Nilayam vimana, with Swami Pushkarini and the Vaikuntam queue complexes. Sri Venkateswara University is modelled with the main gate, clock-tower administrative building, Central Library, Srinivasa Auditorium, SVUCE and stadium. Heights and small details are approximate. The page still opens in Ongole.
- Temples, mosques and churches get a typical roof for their kind. The Jewett church is coloured after photographs.
- Weather and air quality are model values for the town from Open-Meteo, not a sensor on a street.
- Headlines are chosen by keywords from publishers' feeds every six hours. Stories about crime and deaths are left out.
- Hills follow the Copernicus 30 m height model, with buildings filtered out. The plain itself, which falls only a few metres across the map, is drawn level.
- Flyovers and bridges stand where OpenStreetMap maps them. Their heights are not surveyed: each gets the usual clearance for what it crosses, 6 to 8 m, with ramps at a normal slope. Piers and parapets are generated.
- Compound walls, sheet and tile roofs and grass are generated: walls where there is room, grass where the photo is green.
- The ride follows OpenStreetMap roads. Do not use it for navigation.
- Street View photographs were taken on 24 December 2026, 10:10–10:13 IST, west along Kurnool Road. The original photos had no GPS, so each frame is placed on SH-39 by capture time and known landmarks. Positions are approximate.
- Village, mandal and district markers use approximate reference coordinates, population and elevation. They are not a survey. The villages explorer stays off until you turn it on.

## How it is put together

| Folder | What it holds |
| --- | --- |
| `site/` | The explorer page, its code and the map data |
| `plugin/` | A small GeoLibre plugin that hands the map to the explorer page |
| `site/assets/town.js`, `shaders.js` | Draw the buildings, shadows, trees and roads over the GeoLibre map |
| `site/assets/campus.js`, `props.js`, `geo.js` | Models of the campus, poles and temple, mosque and church roofs, built in code |
| `site/assets/tirupati.js`, `svu.js` | Tirumala temple, Pushkarini, ghat road, Tirupati landmarks and the SVU campus on the satellite hills |
| `site/assets/live.js` | Weather, air and headlines |
| `site/assets/disasters.js` | Live Open-Meteo, USGS and GDACS disaster checks |
| `site/assets/traffic.js`, `potholes.js` | IST traffic corridors and town road-condition notes |
| `site/assets/streetview.js`, `site/streetview/` | Kurnool Road Street View photographs and viewer |
| `config/` | The GeoLibre project, map style and lock-down policy |
| `scripts/` | `build_site.py` makes the site; `build_news.py` gathers headlines; `fetch_sources.py`, `build_data.py`, `build_trees.py`, `build_relief.py` and `build_shift.py` remake the data |

Build it yourself with Python 3.9 or newer (no packages needed):

```
python scripts/build_site.py http://localhost:8000/
python -m http.server 8000 --directory dist
```

The build downloads GeoLibre from PyPI and stops if its SHA-256 is not the expected one.
To refresh the data: `pip install -r scripts/requirements.txt`, then `fetch_sources.py raw`, `build_data.py raw`, `build_trees.py raw`, `build_relief.py raw` and `build_shift.py`.

## Security

See [SECURITY.md](SECURITY.md). In short: the site is static files with no server, accounts or keys,
and visitors cannot change it. Only the owner can change this repository.

## Licences

Code: [MIT](LICENSE). Map data in `site/data/`: © OpenStreetMap contributors and Overture Maps Foundation,
[ODbL](https://opendatacommons.org/licenses/odbl/); heights from Google Open Buildings 2.5D Temporal, CC BY 4.0;
trees derived from High Resolution Canopy Height Maps by Meta and World Resources Institute, CC BY 4.0;
land heights derived from Copernicus GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.
Satellite images are loaded live from Esri World Imagery (© Esri, Maxar, Earthstar Geographics) and are not stored here,
apart from the screenshots above. Surface textures: [Poly Haven](https://polyhaven.com/license), CC0.
Photographs in `site/photos/` are from Wikimedia Commons, resized; each author and licence is in `site/data/photos.json` and on the credits page.
Weather and air quality: [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Earthquake readings: [USGS](https://earthquake.usgs.gov/). Headlines belong to their publishers and link to them. Typeface: Anek Telugu, SIL Open Font License.
