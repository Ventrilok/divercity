# DiverCity: architecture

Condensed version of the architecture document, for development use. As of 6 December 2026.

## Summary

A static website hosted on Infomaniak shows the bathymetric map and reads the pins from Supabase
(Zurich region). No application server has to be written or maintained.

| Decision | Choice |
| --- | --- |
| Product | DiverCity, a website, no mobile app |
| Model | One shared map per site, wiki-style, for individual divers |
| Address | divercity.me |
| Language | French at launch, texts extracted so that other languages can be added later |
| Front end | Vite, TypeScript, React 19, MapLibre GL JS |
| User data | Supabase: Postgres with PostGIS, Auth, Storage later |
| Data region | Zurich (eu-central-2) |
| Map data | Static PMTiles files, generated from swissBATHY3D |
| Lake reference level | Fixed, taken from swisstopo, one per lake |
| Base map | swisstopo WMTS: aerial photo and national map |
| Hosting | Infomaniak web hosting |
| Source code | GitHub repository, deployment by GitHub Actions |

## MVP scope

- A single dive site, Boudry plage, with contour lines every metre.
- Public reading: the map and the pins can be viewed without an account.
- Wiki-style writing: any registered diver can create, edit, move and delete any pin, and undo their own
  deletions.
- Open sign-ups: confirmed email address, password and chosen nickname. Each diver can delete their account;
  their pins stay.
- History of every change, with manual restoration by the administrator.
- View choice: bathymetry, aerial photo, national map.
- Wayfinding tools: direct link to a pin, distance and bearing between two points, GPS position.
- Interface in French, ready for other languages, adapted to phone, tablet and desktop.
- Filters by type and export to CSV and GeoJSON.

## Features by stage

A feature is in if it helps find a point underwater or trust a pin.

| Feature | Stage |
| --- | --- |
| Bathymetric map, labelled contour lines | MVP |
| Depth and coordinates under the cursor | MVP |
| View choice: bathymetry, aerial photo, national map | MVP |
| Viewing without an account | MVP |
| Sign-up and sign-in by email and password, forgotten password, account deletion | MVP |
| Wiki-mode pins: create, edit, move, delete, undo one's deletion | MVP |
| Change history, no screen: restoration by the administrator | MVP |
| Filters by type and CSV, GeoJSON export | MVP |
| Direct link to a pin or a view | MVP |
| Distance and magnetic bearing between two points | MVP |
| My position on the map | MVP |
| Multilingual interface | Right after |
| Route drawing: bearing, distance and depths per leg, total distance | Right after |
| Pin, site and water body search by name | Built |
| Reporting a pin | Right after |
| « Je l'ai vue » confirmation: on every pin, when it was last seen and by how many divers | Built |
| History screen and restoration by contributors | Later |
| Depth profile along a line | Later |
| Photos on pins | Later |
| Printable map | Later |
| Comments per pin | Later |
| Restricted visibility for sensitive pins | Later, at the first case |
| Whole lakes, adding a lake without code; wiki-mode sites (name and entry point) | Right after |
| Offline viewing | Later |
| Sites without published bathymetry, sonar-surveyed bathymetry | Much later |
| Dive log, planning, weather, social profiles, messaging | Ruled out |

Two calculation notes for distance and bearing:

- The bearing shown is magnetic: the geographic bearing is corrected by the local declination.
- The distance is given flat and along the bottom. On a drop-off, the second is clearly longer; it is
  calculated with the depths read from the map.

## Overview

The browser talks directly to three services, with no application server.

```mermaid
flowchart TD
  B[Browser: React, MapLibre GL JS]
  I[Infomaniak: static site and PMTiles files]
  S[Supabase, Zurich: Auth, Postgres, PostGIS, RLS]
  T[swisstopo: WMTS aerial photo and national map]
  P[Python pipeline, on the workstation]
  C[GitHub repository and GitHub Actions]
  B -->|static files| I
  B -->|pins, session| S
  B -->|base maps| T
  P -->|PMTiles, SFTP| I
  C -->|built site| I
  C -->|SQL migrations| S
```

The pipeline and the CI are only used for preparation and deployment. Neither is called when the map is in use.

## Front end

A single-page application built into static files: a full-screen map and a panel for the pins.

| Building block | Choice |
| --- | --- |
| Build tool | Vite |
| Language | Strict TypeScript, types generated from the Supabase schema |
| Interface | React 19 |
| Map | MapLibre GL JS with `react-map-gl` |
| PMTiles reading | `pmtiles` library |
| Supabase access | `@supabase/supabase-js` |
| Translations | One text file per language and a small language store in `src/i18n/`, no library |
| Tests | Vitest, Playwright |

Code structure:

- `src/map/`: MapLibre initialisation, layers (base, relief, contour lines, pins), view choice, reading the depth
  under the cursor.
- `src/pins/`: list, editor, filters, export.
- `src/data/pins-repository.ts`: the only module that talks to Supabase for pins. It exposes `list`, `create`,
  `update`, `remove`.
- `src/auth/`: sign-up, sign-in and session.
- `src/i18n/`: one text file per language, and the chosen language (`text.ts`), which code reads while drawing.
  Only the interface is translated; the content of pins stays in its author's language.
- `src/lib/coords.ts`: LV95 and WGS84 conversions.

The map works in WGS84 (Web Mercator), like MapLibre and the swisstopo tiles. LV95 coordinates are
calculated for display and export.

The site is responsive: a single version, usable on phone, tablet and desktop.

| Screen | Layout |
| --- | --- |
| Desktop, or a phone held sideways | Map on the left; a short card at the chosen pin or site, then its whole sheet or a form in a panel on the right |
| Tablet, phone | Map; a short card at its foot, then the whole sheet or a form in a panel under it that folds away; buttons big enough for a finger. On a phone held upright, a form fills the room above the keyboard while the diver types |

The map stays still when a pin or a site is chosen on it, opened or closed; it slides only as far as needed to keep the
marker and its card in sight. From the search, the pins page or a link, it centres on the pin or the site.

One menu, in the same place on every page, holds the map, the pins, the information pages, the language, the
theme and the signed-in diver's profile, in that order. The top bar keeps the name, the search and, for a
visitor, the way to sign in.

| Screen | Menu |
| --- | --- |
| Desktop, from 1200 px | Column on the left, wide or narrowed to its icons; the choice is kept on the device |
| Tablet, from 768 px | Column of icons on the left, which opens over the page |
| Phone | Tabs at the bottom: map, pins, and « Menu », which opens a panel above them with all the rest; hidden while a form is open, unless the phone is held sideways |

- The map turns but never tilts: it is always seen from above. The compass brings north back up.
- Touch gestures are handled by MapLibre. A long press or a right click opens a menu: add, measure,
  share; on a pin: edit, delete, measure, share.
- On a touch screen, the depth is shown at the touched point.
- The GPS position asks for the browser's permission and needs an HTTPS connection.
- Each stage is checked on the three screen sizes, with one Playwright test per size.

## Map data

The map data is prepared once on a workstation, then served as static files.
It does not go through Supabase.

| Layer | Source | Served format | Use |
| --- | --- | --- | --- |
| Contour lines | swissBATHY3D, 1 m grid | Vector PMTiles | Curves and depth labels, not suited to zooming |
| Depth | swissBATHY3D | Raster PMTiles, terrain-RGB | Depth under the cursor and when placing a pin, shading |
| Aerial photo | swisstopo SWISSIMAGE | Live WMTS | Satellite background of the shores |
| National map | swisstopo | Live WMTS | Topographic background |

Preparation pipeline, in Python:

1. Assemble the swissBATHY3D ASCII tiles into a single raster.
2. Convert elevation to depth with the lake's reference level, stored in `lakes.lake_level_m`.
3. Extract the contour lines every metre, with a `depth` attribute and a `rank` attribute (1, 5 or 10 m).
4. Reproject from LV95 (EPSG:2056) to WGS84.
5. Generate the vector tiles with tippecanoe, PMTiles output.
6. Generate the terrain-RGB tiles, PMTiles output.

The pipeline takes a lake and an extent as parameters. Adding a site means rerunning the script and dropping
two files.

## Supabase

Eight tables. A lake's map is shared by all divers; there is no notion of project.

| Table | Main columns | Role |
| --- | --- | --- |
| `lakes` | `id`, `name`, `name_de`, `name_en`, `kind`, `lake_level_m`, `bounds`, `tiles_url`, `created_at` | A water body (lake, river or pond) and, when it has a depth map, its reference level, its extent and its map files |
| `sites` | `id`, `lake_id`, `name`, `entry`, `from_shore`, `by_boat`, `level`, `access_note`, `entry_note`, `dangers`, `created_by`, `updated_by`, `created_at`, `updated_at`, `deleted_at` | A dive site: a name, an entry point and, when known, its water body and practical facts |
| `site_revisions` | `id`, `site_id`, `action`, `snapshot`, `changed_by`, `changed_at` | One row per site creation, edit or deletion |
| `pins` | `id`, `site_id`, `name`, `type`, `geom`, `depth_m`, `depth_typed`, `note`, `created_by`, `updated_by`, `created_at`, `updated_at`, `deleted_at`, `sightings_reset_at`, `sightings_reset_geom`, `sightings_reset_depth_m` | A pin of the shared map |
| `pin_revisions` | `id`, `pin_id`, `action`, `snapshot`, `changed_by`, `changed_at` | One row per creation, edit or deletion |
| `pin_sightings` | `pin_id`, `diver_id`, `seen_at` | One row per diver and pin they confirmed having seen, with the latest date |
| `places` | `osm_id`, `kind`, `name`, `opening_hours`, `position`, `collected_on` | A useful place from OpenStreetMap: defibrillator, parking, toilets or public transport stop |
| `profiles` | `id`, `display_name`, `locale`, `account_deleted` | Public nickname and language of each registered user; stays, renamed « divers-N », when the account is deleted |

Model details:

- `geom` is a PostGIS point in WGS84 (`geography(Point, 4326)`).
- `type` is an enumeration: wreck, structure, statue, relief, fauna or flora, landmark, hazard, other.
- `lakes` holds every water body. The level, the extent and the map files are all there or all missing: without them, the
  water body has no depth map. The name follows the same character rules as a site's and is unique, regardless of
  capitals, accents, look-alike letters, apostrophe style or repeated spaces. `name` is the French one; `name_de`
  and `name_en` are optional and follow the same rules, each language on its own. The site shows the name in the chosen
  language, or the French one when it is missing, and sorts its lists by the names shown. `created_at` is empty for the
  lakes that were there before the column.
- A site's water body (`lake_id`) is the one a diver sends, never worked out from the entry point: an edit that does not
  name it, such as an entry move, keeps it. A site sent without one has none. The form of a
  new site suggests the smallest mapped lake whose rectangle holds the entry point, and the suggestion follows the map
  until the diver chooses. A choice stays: when the entry comes onto another mapped lake, a line says so. The diver must
  choose a water body or « Mon plan d'eau n'est pas dans la liste », which saves none. The form of an existing site
  suggests nothing and sends the water body only when the diver chose one. When the list cannot be read within 10
  seconds, the form says so, offers to read it again, and the site can still be saved. What the diver types in that field,
  as in the water body filter of the pins page, shortens its list to the names that hold it, in any language and
  whatever the accents or capitals. Only an entry of the list can be chosen.
- A site's sheet names its water body, with its kind for a river or a pond, and says when it has no depth map; the small
  cards keep the name alone. The search finds a mapped lake and shows it whole. It finds a water body without a depth
  map only once it has a live site, and shows all its sites with 1 km around them. It looks in the names of the three
  languages: a water body found by another name than the one shown says that name under it. In a pin's form, two sites
  within reach that share a name each show their water body after it.
- A site's name is unique on its water body, regardless of capitals, accents or look-alike letters. Sites without a
  water body share a single namespace for all of Switzerland. Nicknames, pin names and site names follow the same
  character rules.
- A site's practical facts are all optional: from the shore, by boat or both, a level (beginner, intermediate, advanced)
  and three texts of 500 characters at most: access and parking, where to get into the water, dangers. The level is
  about the site in good conditions, not the diver's certification; null means that nobody knows. An edit that does not
  name a fact keeps it. The site's form offers them all after the entry point and writes them together with the name.
  Everyone reads them on the site's sheet: the text on access and parking under « Y aller », after the water body and
  the position; then, under « Pour plonger ici », the level, whose definition shows on demand, the way into the water
  and the dangers. A fact not filled in does not show, nor does « Pour plonger ici » without any of its own. The texts
  show as plain text, as they were written.
- Every site's sheet ends with « En cas d'accident », before its last change: 144 and Rega 1414 in Switzerland, 112
  elsewhere, as links that call. They need nothing from the database. The browser works out the country from the entry
  point and Switzerland's border, simplified from swisstopo's swissBOUNDARIES3D: within 100 m of the border, it can be
  wrong.
- An online pin belongs to an online site: a site that has online pins cannot be deleted.
- `depth_m` is the map's depth at the pin's point, to the tenth; where the map has none, the one a diver typed, or null.
  The browser reads the map's from the depth tiles when the pin is placed or moved, or when « Modifier » opens a pin
  that has none or a typed one, and sends it: the database cannot check it. Screens and exports round it to the whole
  metre. The read waits for the list of lakes, and starts again by itself once the list arrives. A save waits for the
  read, 10 seconds at most; after that, or after a failed read, the form says so, apart from a point where the map has
  no depth, offers to read again, and saves the pin without the map's depth.
- `depth_typed` says that a diver gave the depth, meant for a point where the map has none. The database accepts it only
  with a depth from 0.1 to 400 m, and takes the mark off a pin that loses its depth. The form offers the field, optional,
  only once the map is read and has no depth at the point. The site always sends the mark with the depth, so a pin moved
  to a point with a map takes the map's depth and loses the mark. Moved to another point without a map, or while the
  depth cannot be read, it keeps its typed depth and the mark. The pin's whole sheet says « Indiquée par un plongeur »,
  the CSV export « plongeur » as the depth's source, and the GeoJSON export has `depth_typed`.
- A deletion fills `deleted_at` instead of erasing the row.
- A trigger writes the pin's full state (`snapshot`, as JSON) to `pin_revisions` on every change.
  It must exist from the first pin.
- A sighting is not an edit: it changes neither the pin's last edit nor its history. `pin_sighting_counts()` gives, for
  each live pin, the number of divers, the latest date and the day the count starts. The sightings of a deleted pin are
  kept and count again if it is restored. The site reads the counts again with the pins and after each sighting made or
  withdrawn; when it cannot, the cards show no badge, and the whole sheet « — », rather than « Jamais revue ». The badge
  turns orange once the date it shows is more than a year old. The pins page says the same in a column, sorted and
  filtered in the browser.
- A pin's sightings start again from zero when it lies more than 3 m from, or more than 1 m deeper or shallower than,
  where it was at the last reset; another type, name or note changes nothing, nor does a depth typed by a diver, before
  or after the edit. `stamp_pin` keeps that date, point and depth on the pin (`sightings_reset_*`), which divers cannot
  write. Earlier sightings are kept but no longer count, for their own diver either.
- `nearest_places(site)` gives, for a live site, the nearest place of each kind as the crow flies: a defibrillator within
  1 km, a stop within 600 m, toilets within 500 m, parking within 400 m. Nothing is copied per site, so a new site has its
  places at once. The administrator loads and refreshes `places` outside the migrations (`docs/administration.md`).
- A site's whole sheet asks for these places when it opens. The defibrillator shows under the emergency numbers with its
  written location and its hours, or « Horaires inconnus »; parking, on the same line as the divers' text on it, the
  stop and the toilets show under « Y aller ». Each one is a link to Google Maps directions. The hours are those written
  in OpenStreetMap, with the days and months in the chosen language. When the places cannot be read within 10 seconds,
  the sheet says so and offers to read them again. No export holds them.
- No history screen in the MVP. The administrator restores a version with an SQL query.

Access rights (RLS), enabled on all tables:

- `lakes` and `places`: public read, write reserved for the administrator.
- `sites`: public read of the non-deleted sites. Creation and editing for any signed-in user.
  No physical deletion; a deletion is final for divers, only the administrator can reverse it. A deleted
  account no longer writes anything.
- `pins`: public read of the non-deleted pins. Creation and editing for any signed-in user.
  No physical deletion. A deleted pin comes back only through the diver who deleted it, or through
  the administrator. A deleted account no longer writes anything, even with a token that is still valid.
- `pin_revisions` and `site_revisions`: read for signed-in users, written by the trigger
  only.
- `pin_sightings`: a diver reads and withdraws only their own rows, and nobody writes one directly.
  `confirm_sighting(pin)` saves the sighting of the session's diver, dated by the database, on a live pin placed by
  somebody else. Everyone, visitors included, reads the counts through `pin_sighting_counts()`, never who saw which
  pin. A deleted account no longer confirms or withdraws anything.
- `profiles`: nickname readable by everyone, editable by its owner as long as their account exists. The email
  address is never exposed.

Authentication:

- Open sign-ups: email address, password of at least 8 characters and nickname. The address is
  confirmed by a link sent by email before the first sign-in.
- Sign-in by email address and password. « Mot de passe oublié » sends a link to choose a new one.
  The messages are the same whether or not an address has an account.
- A signed-in diver changes their password in « Mon compte » by typing the current one. The auth server checks it
  (`require_current_password`, set by hand online); a session opened by a reset link or an e-mailed code is exempt,
  so « Mot de passe oublié » still works.
- Bot protection (Supabase Auth CAPTCHA) at sign-up, at sign-in and on every link
  request.
- Write limit: 60 pin edits, and 60 site edits, per account in 10 minutes. It is checked on every
  request: a request that would push past 60 is refused as a whole, with none of its
  changes kept.
- Sighting limit: 30 pins confirmed per account in 24 hours, separate from the edit limit. Confirming again a pin already
  among the 30 is accepted.
- The diver chooses their nickname at sign-up and can change it in « Mon compte ». It is unique, regardless of
  capitals or letter variants (full-width « Ｍarin » equals « Marin »); names
  starting with « divers- » are reserved for deleted accounts.
- « Supprimer mon compte » erases the address, the password and the sessions. The profile stays, renamed « divers-N »
  (one number per deleted account): pins, history and sightings keep their author without designating anyone any more, and
  no history row is added. A database function deletes the account of the session that calls it,
  and only that one: no `service_role` key in the site.
- The administrator has no role in the application: they act from the Supabase dashboard (SQL queries
  to restore a pin, blocking an account).
- The public key, in the new format (`sb_publishable_…`, which replaces the `anon` key), is in the site's code.
  Security rests on the RLS rules.

The schema and the rules live in the repository, as SQL migrations applied with the Supabase CLI.

## Hosting and deployment

| Element | Where | How |
| --- | --- | --- |
| Site (HTML, JS, CSS) | Infomaniak web hosting | `dist/` folder produced by Vite, uploaded by SFTP or rsync over SSH |
| PMTiles files | Same hosting, `tiles/` folder | Uploaded by hand after each generation |
| Database, authentication | Supabase, project in the Zurich region | SQL migrations applied with the CLI |
| Source code | GitHub repository | GitHub Actions builds and deploys on every release publication |

To check on the hosting before stage 7:

- The server answers partial requests (`Range`) on `.pmtiles` files.
- SSH or SFTP access is available for automatic deployment.
- The divercity.me domain is attached to the hosting, HTTPS active.

Supabase's free plan pauses the project after a week without activity. A GitHub Actions workflow
makes a read query on the database every day to avoid it. In a public repository, GitHub disables scheduled
workflows after 60 days without activity in the repository and warns by email beforehand.

## Security, personal data, licences

| Subject | Measure |
| --- | --- |
| Data access | RLS on every table. Test: an anonymous request reads the pins but cannot write anything |
| Keys | Only the public key is in the site. The `service_role` key stays in the GitHub secrets |
| Sign-ups | Open, address confirmed by email, with CAPTCHA; writes limited to 60 per account in 10 minutes |
| Vandalism and mistakes | Full history, reversible deletion, restoration by the administrator |
| Sensitive pins | No restriction in the MVP. A `visibility` field will be added at the first case |
| Pin licence | CC BY-SA 4.0, announced in the terms of use accepted at sign-up |
| Backup | Weekly SQL export with the CLI |
| Legal pages | Privacy policy compliant with the nFADP, terms of use, a statement that the data is indicative and does not replace dive planning |
| Sources | The credit « Source : Office fédéral de topographie swisstopo » is always shown on the map |

## Delivery stages

A stage corresponds to one branch and one pull request. The verifiable result is the acceptance criterion.

| Stage | Content | Verifiable result |
| --- | --- | --- |
| 1. Data | Python script: swissBATHY3D to PMTiles (contour lines and terrain-RGB) for Boudry | Two `.pmtiles` files opened in the PMTiles viewer |
| 2. Map | Vite project, MapLibre, layers, labels, depth under the cursor, view choice | Map that works locally, without pins |
| 3. Supabase | Project in Zurich, migrations, RLS, history trigger, sign-up by magic link with CAPTCHA (replaced on 6 December by email and password) | Anonymous read possible, anonymous write refused |
| 4. Pins | Creation, editing, moving, reversible deletion, list, filters, export | A second account edits a pin, the previous version is in the history |
| 5. Wayfinding tools | Direct link to a pin or a view, distance and bearing between two points, GPS position | A link received by message opens the map on the pin; the measured distance matches that of map.geo.admin.ch |
| 6. Legal pages | Privacy policy, terms of use, statement of sources | Pages online, linked from « Comment ça marche » and from the sign-up form |
| 7. Finishing | Going live on divercity.me, GitHub Actions for deployment and the daily anti-pause query, end-to-end test on three screen sizes, weekly backup | Site online, deployment on merge, green test on phone, tablet and desktop |

## Open decisions

- Exact value of Lake Neuchâtel's reference level at swisstopo, to be entered in `lakes.lake_level_m`.
  The provisional value is 429.3 m.
- Licence of this repository's code.
