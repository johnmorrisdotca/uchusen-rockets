---
title: The launch log
section: how-to
order: 8
description: Every orbital launch attempt since 1957 as plain data, with lookups by vehicle, site, year and outcome, counts, and a link from each vehicle to the rocket this package draws.
---

The `launches` entry is a log of every orbital launch attempt since the first Sputnik: the date, vehicle, site, organization, payload, outcome and orbit. It is plain data and functions, with no DOM, clock or dependencies, so you can use it on a server, in a test or in your own page. Nothing else in the package loads it, so a page that never imports `@johnmorrisdotca/uchusen-rockets/launches` does not download it.

**The data comes from a third party and is not MIT.** It is GCAT, the General Catalog of Artificial Space Objects, by Jonathan C. McDowell (https://planet4589.org/space/gcat), under the Creative Commons Attribution 4.0 licence. Wherever you show it, include the credit: **Data from GCAT (J. McDowell, planet4589.org/space/gcat)**. The same line is `LAUNCH_LOG_SOURCE.credit`, and [NOTICE.md](../../NOTICE.md) lists what was taken and changed.

## Read a launch

```ts
import { launchByTag, LAUNCH_LOG_SOURCE } from "@johnmorrisdotca/uchusen-rockets/launches";

const apollo = launchByTag("1969-059");
console.log(apollo?.utc, apollo?.vehicle, apollo?.site.name, apollo?.pad);
console.log(apollo?.flight, apollo?.payloads.join(", "));
console.log(apollo?.outcome, apollo?.orbit);
console.log(LAUNCH_LOG_SOURCE.credit, "release", LAUNCH_LOG_SOURCE.release);
```

A launch has these fields. A value missing from GCAT is `null` (or absent, for an orbit's numbers): the log never guesses.

| Field | What it is |
| --- | --- |
| `tag` | GCAT's launch tag, unique: the international (COSPAR) designation of a launch that reached orbit (`1957 ALP`, `2018-017`), or a tag GCAT assigned to a failure (`1957-F01`). |
| `date`, `time`, `utc`, `ms` | The UTC date (`1957-10-04`), the UTC time (`19:28:34`, or `20:45` where GCAT has no seconds, or `null`), both as an ISO string, and the milliseconds since 1970. `approximate` is true where GCAT marks the date or time as uncertain. |
| `vehicle`, `variant`, `family` | The vehicle as GCAT names it (`Falcon 9`, `Sputnik 8K71PS`), its variant if it has one, and GCAT's name for its family (`R-7`, `Falcon9`). |
| `rocket`, `rocketVariant` | The id of the matching rocket and variant in this package, or `null`: see "Link to the rockets" below. ||
| `site`, `pad` | The launch site (`{ code: "NIIP-5", name: "Baikonur", iso: null }`) and the pad as GCAT writes it (`LC1`). `site.iso` is the ISO 3166-1 code of the state GCAT credits the site to: see "ISO country codes" below. |
| `agency`, `country` | The organization that launched (`{ code: "SPX", name: "SpaceX", iso: "US" }`) and its country as GCAT gives it (`{ code: "SU", name: "USSR", iso: null }`): the country at the time of launch, so a 1957 Baikonur launch is the USSR's and one of 2020 is Russia's. `iso` is the ISO 3166-1 alpha-2 code: see below. |
| `flight` | GCAT's name for the flight or mission (`Apollo 11`, `Tesla Roadster`). |
| `payloads`, `payloadCount` | The names of the payloads, at most the first eight, and the total number. A constellation launch has a `payloadCount` of 60 and eight names. |
| `outcome`, `score` | `success`, `partial` or `failure`. A `partial` launch has GCAT's score. |
| `orbit` | The orbit reached, or `null` for a launch that did not reach one. `kind` is the orbit aimed at (`LEO`, `SSO`, `GTO`, `EEO` and the rest, in `ORBIT_KINDS`); `apogeeKm`, `perigeeKm` and `inclinationDeg` are the insertion orbit's, each only where GCAT has it. |

## Look launches up

Every lookup returns launches oldest first. A vehicle is matched by GCAT's name for it, and a site by its code or name, ignoring case. A name shared by several codes matches all of them (Baikonur is two GCAT sites, `NIIP-5` and `GIK-5`).

```ts
import { countLaunches, launchesByOutcome, launchesBySite, launchesByVehicle, launchesByYear, launchTotals } from "@johnmorrisdotca/uchusen-rockets/launches";

launchesByVehicle("Saturn V").length; // 13
launchesByYear(1957).length; // 3
launchesBySite("Baikonur")[0]?.date; // "1957-10-04"
launchesByOutcome("failure")[0]?.tag; // "1957-F01"

const shuttle = launchTotals({ rocket: "space-shuttle" });
console.log(shuttle.total, "launches,", shuttle.failure, "failed");

for (const one of countLaunches("year", { rocket: "electron" })) console.log(one.key, one.count);
```

`findLaunches` takes a filter with any of `vehicle`, `family`, `rocket`, `site`, `agency`, `country`, `year`, `from`, `to` and `outcome`, and a launch must match every field given. `countLaunches(by, filter)` groups by `vehicle`, `family`, `rocket`, `site`, `agency`, `country`, `year`, `outcome` or `orbit` and returns `{ key, count }` rows, largest first (years are oldest first). Launches with no value for the group, such as a vehicle not linked to a rocket, are not counted. `launchTotals(filter)` returns the total and the count for each outcome.

```ts
import { countLaunches, findLaunches } from "@johnmorrisdotca/uchusen-rockets/launches";

const heavy = findLaunches({ rocket: "falcon-heavy" })[0];
console.log(heavy?.date, heavy?.flight, heavy?.payloads);
console.log(countLaunches("country", { from: "2020-01-01" }).slice(0, 3));
```

## Link to the rockets

GCAT names vehicles by type, and this package draws some of them. `LAUNCH_VEHICLE_LINKS` links the two. Each row has a GCAT vehicle name, a rocket id from `ROCKETS`, the variant (when a specific variant matches) and how close the match is. `same` means the vehicle that is drawn (a `Falcon 9`, a `Saturn V`, a `Soyuz-2-1A`). `family` means another member of the same named family: the Soyuz-U, which flew from 1973 to 2004, links to `soyuz`, although the drawing is of the Soyuz-2. A test checks that every row names a vehicle that flew and a rocket and variant that exist.

| Rocket | GCAT vehicles linked to it |
| --- | --- |
| `falcon-9`, `falcon-heavy`, `falcon-1` | Falcon 9, Falcon Heavy, Falcon 1 |
| `saturn-v` | Saturn V |
| `space-shuttle` | Space Shuttle |
| `sls`, `new-glenn`, `electron` | SLS Block 1, New Glenn 7x2, Electron |
| `starship` | Starship V2 and V3 (the variants drawn), Starship V1.0 |
| `jupiter-c` | Jupiter C |
| `soyuz` | Soyuz-2-1A and 2-1B (the variant drawn), and Soyuz-2-1V, ST-A, ST-B, FG, U, U2, U-PVB, 11A511, 11A511L and 11A511M |

A vehicle with no row, such as the R-7 that launched Sputnik, has `rocket: null`. Spacecraft such as Dragon, Gemini and Mercury are not vehicles in the log, so they have no row.

```ts
import { findLaunches, LAUNCH_VEHICLE_LINKS } from "@johnmorrisdotca/uchusen-rockets/launches";
import { ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

const soyuz = LAUNCH_VEHICLE_LINKS.filter((link) => link.rocket === "soyuz");
console.log(ROCKETS["soyuz"]?.name, "has", soyuz.length, "linked vehicles and", findLaunches({ rocket: "soyuz" }).length, "launches");
```

## ISO country codes

The `iso` field on a launch's `site`, `agency` and `country` is the ISO 3166-1 alpha-2 code (`US`, `FR`, `JP`, `GB`, `DE`) of the state GCAT assigns to that site or organization. The codes were entered one by one from GCAT's `StateCode` columns (`orgs.tsv` for organizations, `sites.tsv` for sites; both read on 2026-11-18). `GCAT_STATE_ISO` maps GCAT's state codes to ISO codes, and `GCAT_SITE_STATE` gives each site's GCAT state code, so a page can show or override the mapping. It is `null` where there is no code:

- **International bodies and flags of convenience**: ESA (`I-ESA`) and ELDO (`I-ELDO`), and Sea Launch's Cayman Islands flag (`CYM`).
- **States that no longer exist**: the USSR (`SU`), which has no current ISO 3166-1 code, and the Trust Territory of the Pacific Islands (`TTPI`, Kwajalein), which GCAT dates from 1947 to 1979. Soviet-era launches are not given Russia's code.
- **A part of a country with no code of its own**: the Canary Islands (`ESCN`, Gando).
- **Two entries GCAT itself marks as doubtful** (`TYSC?` and `KVR?`), which have no state.

Kourou's state in GCAT is French Guiana (`GUF`), which has its own code, `GF`; its launches by Arianespace, a French organization, have `agency.iso` `FR` and `site.iso` `GF`.

The code is the **operator's** state according to GCAT, not the site's location on the map: Baikonur's `GIK-5` is `RU` in GCAT, although the site is in Kazakhstan.

## Choices made

GCAT lists every kind of launch. These are the choices made to turn it into a log of orbital attempts, so you can judge whether they suit you:

- **Which launches are included.** A launch is included when GCAT's launch code marks it as orbital, or as a deep-space launch from Earth through a parking orbit (the Apollo flights to the Moon, Falcon Heavy's Roadster), and as a success or failure. Excluded are suborbital flights, missiles, sounding rockets, launches from the Moon, pad explosions and pad aborts (nothing lifted off), and the Starship flights that GCAT calls near-orbital because they are meant to come down within the first orbit. Starship flights that GCAT counts as orbital are included. A few suborbital tests that GCAT files with the deep-space launches, such as Apollo's AS-202, are included with `orbit: null`.
- **Outcome.** GCAT's `S` is `success` and its `F` is `failure`. Where GCAT gives a score from 1 to 99 (`S75`, `F40`) the launch is `partial` and `score` is that number: for example, a usable orbit that was not the target, a payload that did not separate or a useless orbit. GCAT itself counts a score under 75 as a failure; if you want that rule, count `failure` and every `partial` with a `score` under 75.
- **Time.** All times are GCAT's, in UTC: the rocket's first motion, which can differ by a few seconds from a source that counts ignition. About one launch in 460 has no time of day, and about one in a hundred has a time that GCAT marks as uncertain.
- **Payloads.** The names are GCAT's names for the objects (`1-y ISZ` is Sputnik 1, spelled as the catalogue writes the Russian). Each launch keeps the first eight names and the total count, to keep the log small.
- **Orbit.** `kind` is the target orbit, from GCAT's launch profile code, kept only for a launch that reached an orbit; for a `partial` launch the orbit reached may be another one. The numbers describe the insertion orbit, and GCAT's coverage is uneven: about one launch in five has a perigee and an inclination (most of those are from 2020 on, or from the 1960s and 1970s), and nine in ten an apogee. The apogee of an escape trajectory (207 launches) is GCAT's nominal 150,000 km, meaning "leaves Earth", not a measurement. A perigee can be negative (13 launches, Starship's flights among them): GCAT's path for the flight dips below the surface, so it did not complete an orbit, and the number is not an altitude.
- **Names.** Two site names are respelled, Baykonur as Baikonur and Vostochniy as Vostochny. All other names use GCAT's spelling.

## Size and loading

The log has 7,425 launches in one file, `dist/launches/data.js`: about 1.1 MB uncompressed and 240 KB compressed. It is one packed JSON string, which the first lookup parses (about 16 ms); later lookups read it from memory. Only the `launches` entry imports it, so even a bundler that cannot tree-shake leaves it out of pages that do not import the entry. After the file has loaded, no network access is needed.

`scripts/make-launches.ts` makes the file from GCAT's TSV files (`node scripts/make-launches.ts <folder> --release 1.8.9`), so you can repack it from a newer release. GCAT's files include the date of the data but not the release number, so pass it with `--release`, as GCAT's home page names it. The script stops without it, so new data is never labelled with an old release. `LAUNCH_LOG_SOURCE.release` and `.updated` hold the release and the date of its data.

The credit is in a small separate file, `dist/launches/source.js`, also imported as `@johnmorrisdotca/uchusen-rockets/launches/source`: a page that only prints the credit can read it without loading the 1.1 MB of data. Every launch that `launches()` returns is frozen, because all callers share the same rows. Copy a row to change it.
