---
title: Launch sites, centres and tracking stations
section: how-to
order: 9
description: 55 spaceports and launch sites as plain data, with ids, names in English and Japanese, positions, operators, countries and the launches from each, for placing on a map or a globe.
---

The `sites` entry has 47 spaceports on land and 8 launch areas. The launch areas include sea zones, a platform and two air bases. Each has an id, names in English and Japanese, a point, a country, operators, codes in GCAT, CelesTrak and Wikidata, and launch statistics from GCAT's launch log. It is plain data and functions, with no DOM, clock or dependencies, so a map, a globe, a server or a test can use it. Nothing else in the package loads it, so a page that never imports `@johnmorrisdotca/uchusen-rockets/sites` does not download it.

The launch-site points, names and operators are from Wikidata (CC0, public domain), and the launch counts and some points are from GCAT, the General Catalog of Artificial Space Objects by Jonathan C. McDowell (https://planet4589.org/space/gcat), under the Creative Commons Attribution 4.0 licence. Wherever you show GCAT's data (the launch counts, the first and last dates), include the credit: **Data from GCAT (J. McDowell, planet4589.org/space/gcat)**, which is `SITES_SOURCE.gcat.credit`. [NOTICE.md](../../NOTICE.md) lists what was taken, what was typed by hand and what was changed.

## Read a place

```ts
import { siteById, SITES_SOURCE } from "@johnmorrisdotca/uchusen-rockets/sites";

const site = siteById("tanegashima");
console.log(site?.name.en, site?.name.ja, site?.country, site?.lat, site?.lon);
console.log(site?.operators, site?.launches?.total, "launches, the last on", site?.launches?.last);
console.log(SITES_SOURCE.gcat.credit);
```

A place has these fields. A value missing from the sources is `null` or an empty list: the entry never guesses.

| Field | What it is |
| --- | --- |
| `id` | A lowercase slug, unique and stable: `cape-canaveral`, `tanegashima`. When referring to a place from outside the entry, include its kind (`spaceport/kourou`). |
| `kind` | `spaceport`, a fixed place on land, or `launch-area`, where there is no fixed place: a sea zone, a platform, or the air base of an aircraft used for air launches. |
| `name` | `{ en, ja }`, the English and Japanese names. Both are always present. ||
| `country` | The ISO 3166-1 alpha-2 code of the territory the place is in, or `null` at sea. It reflects location, not operator: Baikonur is `KZ` and Kourou is `GF` (French Guiana), whereas the launch log's `site.iso` is the operator's state. |
| `lat`, `lon` | Degrees, to four places. A representative point, not a pad or an outline: a spaceport covers many kilometres, and Vandenberg's point is near the middle of the base. |
| `approximate` | True where the source's own precision is coarser than 0.005 degrees (about 500 m), or not stated. A sea zone's point is always approximate. |
| `operators` | The operator, else the owner, in English, as Wikidata states it, or empty if it names none. |
| `codes` | `gcat`: GCAT's launch-site codes for the place, as used in the launch log's `site.code` (Baikonur is `NIIP-5` and `GIK-5`). `celestrak`: CelesTrak's codes, as identifiers only. |
| `wikidata` | `{ id, revision }`: the place's Wikidata item and the revision that was read, or `null` where it has none (the sea zones). |
| `launches` | `{ total, success, partial, failure, first, last }`: orbital launch attempts in GCAT's log under the place's GCAT codes, with the UTC dates of the first and latest. `null` if the log has none (Spaceport America, Esrange). ||
| `sources` | Where each part came from: `position` (`wikidata` or `gcat`), `en`, `ja` (`wikidata` or `typed`), `country` and `operators` (`wikidata`, `typed` or `null`). `typed` means entered by hand in the package's list, and worth checking. ||

## Look places up

```ts
import { findSites } from "@johnmorrisdotca/uchusen-rockets/sites";

findSites({ code: "NIIP-5" })[0]?.id; // "baikonur"
console.log(findSites({ country: "JP" }).map((site) => site.name.ja));
console.log(findSites({ kind: "spaceport", since: "2025-11-09" }).length);
console.log(findSites({ launched: false }).map((site) => site.id));
```

`findSites` takes a filter with any of `kind`, `country` (`null` for places at sea), `code`, `launched` and `since`, and a place must match every field given. A `code` is any of a place's codes, in any system, ignoring case: GCAT's (`NIIP-5`), CelesTrak's (`TYMSC`) or a Wikidata item (`Q177477`). CelesTrak lists Cape Canaveral and Kennedy under one code, `AFETR`, so that code finds both. `since` selects places whose latest launch in the log is on or after that date, which is one way to find places still in use. A place with no launch in the log never matches, although it may be used by rockets that the log does not cover.

## Put places on a map

Every place has a point, so a map or a globe can use the list directly. GCAT codes link launches to places:

```ts
import { launchByTag } from "@johnmorrisdotca/uchusen-rockets/launches";
import { findSites } from "@johnmorrisdotca/uchusen-rockets/sites";

const launch = launchByTag("1969-059");
const place = findSites({ code: launch?.site.code })[0];
console.log(place?.name.en, place?.lat, place?.lon, place?.launches?.total);
```

The two entries are separate files: neither loads the other.

## Where the places come from

- **Which places.** The 65 launch sites in GCAT's log, merged where several codes are one place (Baikonur's two GCAT codes, Vandenberg's five, Cape Canaveral's three), plus seven suborbital and new sites that readers are likely to look for (Spaceport America, Esrange, Corn Ranch, Hokkaido Spaceport, Etlaq, Arnhem, Koonibba). GCAT's doubtful site `TYSC?`, with one launch and no location or state, is omitted. Closed sites are included, with the date of their last launch.
- **The point.** Wikidata's coordinate for the place's item. Where Wikidata has no item (the sea zones) or its point is wrong for the place, GCAT's point is used and `sources.position` is `gcat`: this applies to Starbase, where Wikidata's point is the village 3 km from the pad. Each point was checked to lie within 100 km of GCAT's.
- **The names.** The English and Japanese labels of the Wikidata item, except where there is none or it is not the name in common use; those are entered by hand (`sources.en`, `sources.ja`) and listed in the NOTICE and the changelog for review. A sea zone's name is a plain description, such as "Yellow Sea launch area". No name carries a logo or a mark.
- **The operators.** The operator, or else the owner, named by the Wikidata item on the day it was read, excluding dissolved organizations. Where the item names none, or names only a facility of the agency (Tanegashima's says "Kagoshima Space Center", JAXA's own site), the package's list names the operator's Wikidata item and `sources.operators` is `typed`. Operators are not checked against their own websites, and they change more often than locations do.
- **The launches.** Counted from this package's launch log, so they are GCAT's figures, and a test checks that the counts match. After repacking the log, regenerate the places.
- **What is not here.** Pads, outlines, airports, harbours and coming launches. The launch-site list uses no OpenStreetMap or Wikipedia data. CelesTrak's codes are included as identifiers, but none of its coordinates or text.

## Agency centres and tracking stations

The same package entry provides 41 space agency centres and 29 tracking stations from the November 2026 "Places of flight" list. Each record has an id, English and Japanese names, country, coordinates, an agency and operator, and a network where the list identifies one.

```ts
import { centreById, centres } from "@johnmorrisdotca/uchusen-rockets/sites";

const goldstone = centreById("goldstone");
console.log(goldstone?.name.ja, goldstone?.network, goldstone?.position.source);
const deepSpaceNetwork = centres().filter((place) => place.network === "DSN");
deepSpaceNetwork.length; // 3
```

`centres()` returns the shared, frozen list. `centreById()` returns a record or `undefined`. A point marked `approximate` is only near the site. Each `position` gives the source, page and date for the point. The list uses Wikidata structured data (CC0) along with coordinates from agency pages, Wikipedia articles and readings from public-domain imagery. Each entry keeps its own source and name notes. [NOTICE.md](../../NOTICE.md) credits the dataset and explains the sources.

## Size and loading

The 55 launch sites are in `dist/sites/data.js`. The 70 agency centres and stations are in `dist/sites/centres-data.js`. Only the `sites` entry imports these files. Bundlers that remove unused exports include only the list a page uses. The credit is in a small separate file, `dist/sites/source.js`, also imported as `@johnmorrisdotca/uchusen-rockets/sites/source`: a page that only prints the credit can read it without loading the places. Every place that `sites()` returns is frozen, because all callers share the same rows. Copy a row to change it.

`scripts/make-sites.ts` makes the file from the list in `scripts/sites-list.ts`, Wikidata and GCAT's `sites.tsv` (`node scripts/make-sites.ts <folder> --release 1.8.9`). It asks Wikidata twice, for the places' items and for their operators and countries, and stops if a place lacks an English or Japanese name, a point is more than 100 km from GCAT's, or a site in the launch log is missing from the list.
