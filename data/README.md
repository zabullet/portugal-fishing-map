# Data

CSV files in UTF-8. They open in Excel. `zones.geojson` holds the zone shapes (WGS84).

| File | One row for each |
| --- | --- |
| `zones.csv` | concession or reserved zone |
| `species_seasons.csv` | species in a zone: season, size and daily limits |
| `licences.csv` | special licence price in a zone |
| `zone_sections.csv` | stretch of a zone with its own rule |
| `rivers.csv` | trout water listed by ICNF |
| `national_calendar.csv` | species, with the general national season |
| `season_exceptions.csv` | exception to the national season |
| `night_carp_fishing.csv` | place where night carp fishing is allowed |
| `maritime_limits.csv` | river, with the point where maritime rules start |
| `local_bans.csv` | local ban found outside the ICNF pages (not complete) |
| `proposed_2026.csv` | zone proposed in 2026 |
| `extinguished.csv` | zone that has ended |

- `zone_id` links the zone files and `zones.geojson`.
- Seasons are MM-DD and inclusive, with up to three open windows. Full dates are YYYY-MM-DD.
- `status` = open means fishing is permitted in season, not that it is open today.
- `location_quality` says how a position was found. Only "official" lines come from ICNF map services. The rest were traced from ICNF map PDFs with AI.
- `check_flags` and `issues` list doubts, such as old or conflicting notices. `notice_url` is the official notice, and that is what counts.
- Water without a zone follows the national calendar and its exceptions.

Unofficial, with no guarantee. Licence: ODbL 1.0. Sources: see [ATTRIBUTION.md](../ATTRIBUTION.md).
