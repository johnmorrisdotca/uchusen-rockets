---
title: Variants and sourced sizes
section: explanation
order: 2
description: Why every rocket comes in versions, how a figure names its source, and what a blank or a disagreement means.
---

Rockets change. Starship Block 1 is not Block 3, and a Falcon 9 from 2012 is not a Block 5. So the package never has one "Falcon 9"; it has the variants a source documents, each with its own sizes.

![Every rocket at one scale: Starship, Falcon 9, Falcon 9 with Dragon 2, Falcon Heavy, Grasshopper and Dragon 2.](../images/family.jpg)

## A figure names its source, or is blank

Every size, count and date in the data is a `Figure`: a value, the id of the source it came from, and a date where the source has one. A figure with no source is blank (`value` is `null`) and is never estimated to fill a gap. The one exception is a remainder calculated from sourced figures, such as what a sourced whole leaves after its sourced parts: it carries `estimate: true` and a `derivation` that says how, and a card shows it as "about".

```ts
import { SOURCES, variantOf } from "@johnmorrisdotca/uchusen-rockets";

const v3 = variantOf("starship", "v3");
const height = v3?.facts.height;
console.log(height?.value, height?.source, height?.source ? SOURCES[height.source].url : "");
```

`SOURCES` is the table every id points into: title, publisher, address, the date on the page, and whether it was read directly, found by search or cited by another page.

## Where sources disagree

Sources do not always agree. The figure keeps the value the package chose and lists the others in `others`, each with who said it and why it was not chosen.

```ts
import { variantOf } from "@johnmorrisdotca/uchusen-rockets";

const booster = variantOf("starship", "v3")?.facts.parts.booster;
for (const other of booster?.others ?? []) console.log(other.value, other.source, other.note);
```

## Words that must stay beside a number

Some figures are announced and not built, or stated in a form that is not the whole story. Such a figure has a `brief`: a few words that must stay beside the value wherever it is shown. `figureWords` writes a figure the way a table should.

```ts
import { figureWords, variantOf } from "@johnmorrisdotca/uchusen-rockets";

const v4 = variantOf("starship", "v4");
console.log(v4?.status, figureWords(v4?.facts.height, " m"));
```

Block 4 is announced, not built, so its height reads as an estimate. A reader cannot take it for a measured size.

SpaceX's May 2025 briefing gives the Block 3 stack as 124.4 m, with a 72.3 m booster and a 52.1 m ship. The vehicle page rounds those figures to 124 m, 72 m and 52 m. [SpaceX briefing slide](https://universemagazine.com/wp-content/uploads/2025/05/gsjsrunwsaa7z71-1536x848.jpg)

## A country, and a flag if you want one

Each rocket, built or planned, has `country`: a figure whose value is its ISO 3166-1 alpha-2 code (`US`, `RU`, `CN`), taken from its own article. A craft of several countries or an international body (Apollo and Soyuz, the ISS, Hubble, Orion, ATV, Ariane 5 and 6), one whose source names two countries of origin (Electron), and a ship of the SPX fleet have none: the value is `null` and its `note` says why. `MAKER_COUNTRIES` gives each maker group's code, and `COUNTRY_CODES` lists every code ISO 3166-1 assigns.

```ts
import { countryOf, ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

console.log(ROCKETS["falcon-9"]?.country.value, countryOf("iss").value, countryOf("iss").note);
```

`country` is one country, or none. Every country that took part is `partnersOf(id)`: each partner has a `country` code (an ISO 3166-1 code, or a former country's code that hata draws, such as `SUHH` for the Soviet Union), what it contributed in `contribution.en`, `contribution.ja` and `contribution.fr`, and its `source`. The Space Shuttle has the United States, Canada (Canadarm) and the ten countries of Spacelab; the ISS has its five partners and the ESA countries NASA lists; Apollo and Soyuz have `US` and `SUHH`. A rocket with one country has one partner, "Its country of origin". Where ESA is the contributor the countries carry `via`: when `via.named` is false they are ESA's Member States today (`ESA_MEMBER_STATES`), because the sources read do not say which states paid for that craft, so show them as one group if you want to be exact.

```ts
import { partnersOf } from "@johnmorrisdotca/uchusen-rockets";

for (const partner of partnersOf("space-shuttle").slice(0, 2)) console.log(partner.country, partner.contribution.en, partner.source);
```

The element's `flags` attribute shows the rocket's flag in the corner of the picture, beside the drawing and never on it. The flags come from `@johnmorrisdotca/hata`, an optional peer: install it, and the element loads it with a dynamic import the first time a flag is needed. Without it the element draws as before, with no flag and no error. `setFlagLoader` accepts your own module, such as one that imports only the flags your page shows.

## Find models by kind

Use the demo's ship picker or `findRockets` to search for a kind such as “crew capsule” or “space telescope”. Tag names and search words are available in English, Japanese and French.

```ts
import { findRockets, findRocketVariants, rocketFacets } from "@johnmorrisdotca/uchusen-rockets";

console.log(findRockets("space telescope").map((rocket) => rocket.id));
console.log(findRocketVariants("recovery ships").map(({ variant }) => variant.name));
console.log(rocketFacets("", { tag: "space-telescope" }).tags["space-telescope"]);
```

Groups, variants and parts have `tags` that include their broader kinds. A space telescope also has the spacecraft tag. A group combines the tags from all its variants. To search individual variants, use `findRocketVariants`. To search parts, use `findParts`.

## Statuses

A variant's `status` is `flown`, `announced`, `artist-model`, `test-vehicle` or `support`. A rocket labelled as a real version uses only parts true for it. Anything that mixes parts is a custom build and says so.

## One kind, three cars: the Roadster

The package labels every model as exactly what it shows, and `roadster` is an example. Its three variants are chosen in one row. `first-generation` is the car that flew, with Starman at the wheel, `status: "flown"`. The two `second-generation` models are `status: "announced"`: shown as a prototype in 2017 and never flown, and their notes say so. Each is scaled to a sourced figure, the first to its length and the others to their wheelbase, and a size no source gives stays blank. Falcon Heavy takes any of the three in its payload slot: `test-flight` carries the first, as it flew, and `test-flight-second-generation` and `test-flight-second-generation-2` carry the others, `status: "announced"` and named as not flown, with no flight to play.

```ts
import { ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

for (const variant of ROCKETS.roadster.variants) console.log(variant.id, variant.status, variant.facts.sizes?.Wheelbase?.value);
```

## Finding what exists

`ROCKETS` is a record by id. Each entry lists its variants in order and names its default.

```ts
import { ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

for (const rocket of Object.values(ROCKETS).slice(0, 5)) console.log(rocket.id, rocket.variants.map((variant) => variant.id).join(" "));
```

`PLANNED_ROCKETS` lists rockets with sourced facts and no shape yet.

## Deep-space craft

Voyager and Juno fly in space, so the view can tip to 90 degrees. One Voyager model stands for both spacecraft. Its painted look is NASA's model, scaled so the high-gain antenna is 3.7 m; the line look is this package's own shape from the published antenna, bus, height and magnetometer boom. Juno's painted look is NASA's model scaled so the solar arrays span 20 m; the line look uses the published body, the 20 m span and the arrays' width. James Webb's painted look is NASA's model, scaled so the sunshield's long side is 21.197 m. The line look uses that sunshield, 14.162 m wide, and the 6.5 m mirror. Parker Solar Probe's painted look is NASA's model, scaled so the heat shield is 2.4 m across. The line look uses the sourced 3 m height, the 1 m body and that shield. Cassini's painted look is NASA's model, scaled so the high-gain antenna is 4 m. Galileo's painted look is NASA's model, scaled so its longest side is the 11 m magnetometer boom. Pioneer's painted look is NASA's model, whose high-gain antenna is already 2.74 m, and one model serves Pioneer 10 and 11. New Horizons' painted look is NASA's model, its pictures left out and scaled so the high-gain antenna is 2.1 m. The line look uses the published body, 0.7 m tall, 2.1 m long and 2.7 m wide, and that antenna, and stands 2.2 m. The RTG is not drawn: the press kit names it and does not give its length. Europa Clipper's painted look is NASA Visualization Technology Applications and Development's model, its pictures left out and plain colours kept, scaled so the solar arrays span about 30 m. The line look uses that span and the 3 m high-gain antenna. Starlink is a flat satellite. F9-1 has a bus 2.8 m by 1.3 m and one solar array, 8.1 m by 2.8 m. F9-2 has a bus 4.1 m by 2.7 m and two solar arrays, each 12.8 m by 4.1 m. The thickness has no source, so it is blank, and only the deployed form is drawn. The painted look and the line drawing are this package's own shapes. No name or mark is drawn. Sputnik 1's launch announcement gives a sphere 0.58 m across, a mass of 83.6 kg and a launch on 1957-10-04. NASA's history archive also has accounts that give 22 and 23 inches. Siddiqi records two 2.4 m antennas and two 2.9 m antennas. The Gagarin Cosmonaut Training Center gives a deployed angle of 35° from the longitudinal axis. The drawing shows the sphere alone because the mount locations and rod diameters are unsourced. Explorer 1 is a tube 2.03 m long and 15.9 cm across, mass 14 kg, launched 1958-01-31, from NASA's fast-facts page; the article's infobox gives 15.2 cm and 13.97 kg, and neither gives the four whip antennas a length, so none is drawn. NASA TN D-495 gives Vanguard 1 a sphere diameter of 6.44 inches (about 163.6 mm) and a mass of 3.25 pounds (about 1.47 kg). It places six antennas on three perpendicular axes through the centre. Each extends 12 inches (304.8 mm) past the sphere and is 5/16 inch (about 7.94 mm) across. The drawing and mesh show the sphere and deployed antennas. NASA's image page dates the launch to 1958-03-17. Skylab is three tubes end to end, the workshop (14.66 m by 6.70 m), the airlock module (5.36 m) and the docking adapter (5.27 m), launch mass 90607 kg, launched 1973-05-14, from NASA's catalogue page and the table in NASA SP-400; the telescope mount (4.05 m long, 3.35 m across) has no place in a source and the solar wings have no size, so neither is drawn. The International Laser Ranging Service gives LAGEOS-1 a diameter of 0.60 m, a mass of 406.965 kg, 426 retroreflectors and a launch date of 1976-05-04. The drawing shows the sphere alone. The painted look and the line drawing are this package's own sphere. No name or mark is drawn.

The Nancy Grace Roman Space Telescope (`roman`) stands at one scale with Hubble and Webb. Its painted look is NASA's model, scaled so the primary mirror is the sourced 2.4 m; the model shows an earlier design than the one that flew, so it is shorter than NASA's figure of over 12.7 m.

Starlink V3 (`starlink`, forms `v3` and `v3-stowed`) is shown with its wings open and folded. SpaceX has published no drawing of it: the bus size is an estimate, and the wings are the sizes in the operator's 2022 filing with the FCC.

## Mission dates for shared models

Voyager, Pioneer and Viking use one shape per family. The first launch is in `firstFlight`, and the second spacecraft's launch is in `facts.more`. Viking also records the two landings there. Each date has its own source. Pioneer 10's launch was on March 3 in UTC and March 2 in local time.

```ts
import { variantOf } from "@johnmorrisdotca/uchusen-rockets";

variantOf("voyager")?.facts.more.voyager1Launch?.value; // "1977-09-05"
variantOf("pioneer")?.facts.more.pioneer11Launch?.value; // "1973-04-06"
variantOf("viking-lander")?.facts.more.viking2Landing?.value; // "1976-09-03"
```

## Why it is built this way

A drawing that looks right and is wrong by ten metres is worse than no drawing. Because a mesh and a drawing come from the same sourced numbers, they cannot disagree with each other or with the table beside them. See [Architecture](architecture.md).
