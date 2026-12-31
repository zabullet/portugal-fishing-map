# Portugal fishing map

[Español](README.es.md) · [Português](README.pt.md)

A free map of where you can fish in the rivers and reservoirs of mainland Portugal on a given day. It covers the 244 managed zones with their seasons, limits, licence prices and contacts, plus the rivers outside them. The website is in English, Spanish and Portuguese.

> **Unofficial.** This map is not made, checked or approved by ICNF. The rules were read from ICNF notices with the help of AI, up to December 2026, and translated by machine. They can be wrong, incomplete or out of date. Always read the linked ICNF notice and check signs on site before you fish. The official notice is what counts. There is no guarantee, and the authors accept no liability for fines, losses or accidents.

## What is here

- `docs/` is the website. It is plain HTML and JSON with no build step or server code. To view it on your computer, run `python3 -m http.server` inside `docs/` and open http://localhost:8000.
- `data/*.csv` is the main dataset, explained in [data/README.md](data/README.md): zones, seasons, licences, stretches, trout waters and national calendar.
- `data/zones.geojson` holds the zone shapes (WGS84).

The JSON files in `docs/` are made from the files in `data/`. If you find a mistake, open an issue with the zone name and a link to the ICNF notice.

## Licence

The code is MIT (`LICENSE`). The data is under the Open Database License (`LICENSE-DATA.txt`). Sources: ICNF, © OpenStreetMap contributors and Overture Maps. See [ATTRIBUTION.md](ATTRIBUTION.md).
