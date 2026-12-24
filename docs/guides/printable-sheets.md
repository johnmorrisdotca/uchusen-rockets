---
title: Printable sheets for children
section: how-to
order: 7
description: A rocket to colour, a rocket to cut out and stand up, and a to-scale line-up of rockets beside a person and a building, on A4 or US Letter, in English, Japanese or French.
---

The `/sheets` entry generates a printable sheet as a single SVG string measured in millimetres, so it prints at true size. It needs no browser and no dependencies, so it runs in Node, in a build step or in a page. There are three kinds of sheet, for eleven rockets that have flown, each with a sourced height and first flight:

- **Colour it** (`colouring`). The rocket lies across the page with its nose to the right, as large as the page allows, in thick black lines (1.2 mm outline) with no detail too fine to colour. Below it are three facts: how tall it is and how many people that equals, how many ten-storey buildings tall it is, and the year this version first flew. The page is in landscape.
- **Cut it out** (`cutout`). The rocket stands on the left, with two feet below it. Cut along the thick solid line, fold the two feet along the dashed line, one forward and one back, and the rocket stands up. Three steps are printed beside it; the last gives the heights of the real rocket and the paper one.
- **To scale** (`lineup`). A person, a ten-storey building and six rockets (Electron, the Space Shuttle, Falcon 9, SLS, Saturn V and Starship) stand on one baseline at one scale, ordered from shortest to tallest, each numbered. Below are the numbers with names and heights, and two facts about the tallest.

The picture is drawn by this package's own code from the same parts as the 3D view and line drawings, at the rocket's sourced height, and is never traced or copied. The Space Shuttle is drawn from the orbiter's side. No sheet has a maker's name, logo or mark. Every height is the variant's sourced figure (`variantOf(...).facts.height`). The person (1.8 m) and the building (30 m) are the same round sizes that `COMPARES` uses for lineups: they are there for scale and do not describe a real person or building.

```ts
import { KIDS_ROCKETS, kidsFacts, kidsOrientation, kidsRoom, kidsSvg } from "@johnmorrisdotca/uchusen-rockets/sheets";

console.log(KIDS_ROCKETS.length, "rockets, from", KIDS_ROCKETS[0], "to", KIDS_ROCKETS.at(-1));
console.log(kidsFacts("saturn-v:saturn-v", "en").join(" "));

const room = kidsRoom("letter", kidsOrientation("cutout"));
const svg = kidsSvg("cutout", "saturn-v:saturn-v", { ...room, lang: "ja" });
console.log(svg.includes("data-fold"), svg.length < 150_000);
```

## The functions

| Function | Returns |
| --- | --- |
| `KIDS_ROCKETS`, `KIDS_KINDS` | the rockets (`rocket:variant`) and the kinds of sheet (`colouring`, `cutout`, `lineup`) |
| `kidsSvg(kind, rocket, { widthMm, heightMm, lang })` | the sheet's one SVG, in English (`en`), Japanese (`ja`) or French (`fr`). The line-up ignores `rocket` |
| `kidsRoom(page, orientation)`, `kidsOrientation(kind)` | the space available for the picture on `a4`, `letter`, `a3` or `tabloid`, and the paper orientation |
| `kidsFacts(rocket, lang)`, `kidsRocketName(rocket, lang)` | the three facts of a colouring sheet, and a rocket's name for a child |
| `cleanKidsRocket(value)`, `cleanKidsKind(value)` | the value as a rocket or kind, or the first one for unknown input, so untrusted input never reaches the markup |

## The page around a picture

The header (the brand "Space Program X", the package, the title and a "Name:" line) and the footer (credits, version, date and a QR code linking to the demo) come from [kazoku-ui's print part](https://github.com/johnmorrisdotca/kazoku-ui/blob/main/docs/guides/print.md), in its `kid` type (28 pt names, 18 pt body text, 1.2 mm lines). This package does not depend on it: the demo builds the page, and the on-screen preview is the same element that is printed. Measure the space available in the page body and pass it to `kidsSvg`:

```ts no-run
import { buildSheet, printCss, printSheet } from "@johnmorrisdotca/kazoku-ui/print";
import { kidsOrientation, kidsSvg } from "@johnmorrisdotca/uchusen-rockets/sheets";

const layout = { page: "a4", orientation: kidsOrientation("colouring"), type: "kid", language: "en" } as const;
const holder = document.createElement("div");
holder.style.cssText = "position:absolute;inset:0";
const sheet = buildSheet({ ...layout, brand: "Space Program X", packageName: "Uchusen Rockets", title: "Saturn V", pages: [holder] });

// lay it out off screen once, to measure the body
const style = document.createElement("style");
style.textContent = printCss(layout);
document.head.append(style);
sheet.style.cssText = "position:fixed;left:-10000px;visibility:hidden";
document.body.append(sheet);
const body = sheet.querySelector(".kazoku-body")!.getBoundingClientRect();
sheet.style.cssText = "";
const mm = 25.4 / 96;
holder.innerHTML = kidsSvg("colouring", "saturn-v:saturn-v", { widthMm: body.width * mm, heightMm: body.height * mm, lang: "en" });
printSheet(sheet);
```

## The demo

On [the sheets page](https://johnmorrisdotca.github.io/uchusen-rockets/kids.html) you choose the kind of sheet, the rocket and the paper size (A4, US Letter, A3 or Tabloid), preview it, and print it or save it as a PDF from the browser's print dialog, so no PDF library is needed. The header's language button also sets the sheet's language. The choices are saved in the URL: `kids.html?sheet=cutout&rocket=saturn-v:saturn-v&paper=letter`.

## Where the sizes come from

A rocket on a sheet is drawn at its variant's height, and only rockets with a sourced height and first flight get a sheet. `test/kids-sheets.test.ts` checks this, and that each drawing is as tall as the figure says. The sources are those in [variants and sourced sizes](variants-and-sources.md), credited in `NOTICE.md`. The paper rocket's size on a cut-out sheet, and the "people" and "buildings" in the facts, are calculated from the sourced height, never entered by hand.
