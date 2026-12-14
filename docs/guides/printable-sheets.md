---
title: Printable sheets for children
section: how-to
order: 7
description: A rocket to colour, a rocket to cut out and stand up, and a to-scale line-up of rockets beside a person and a building, on A4 or US Letter, in English, Japanese and French.
---

`/sheets` makes one printable sheet as one SVG string, measured in millimetres, so a millimetre of the picture is a millimetre of the paper. It needs no browser and no dependency, so it runs in Node, in a build step or in a page. There are three kinds of sheet for eleven rockets that flew, each with a sourced height and a first flight:

- **Colour it** (`colouring`). The rocket lies across the page, nose to the right, as large as the page allows, in thick black lines (the outline 1.2 mm) with nothing inside that is too fine to colour. Under it are three facts: how tall it is and how many people that is, how many times a ten-storey building it is, and the year this version first flew. The page is turned on its side for it.
- **Cut it out** (`cutout`). The rocket stands on the left with its feet under it: a solid line is cut, a dashed line is folded. Cut along the thick line, fold the two feet along the dashed line, one forward and one back, and the rocket stands up. Beside it three steps, the last saying how tall the real rocket is and how tall the paper one is.
- **To scale** (`lineup`). A person, a ten-storey building and six rockets (Electron, the Space Shuttle, Falcon 9, SLS, Saturn V and Starship) stand on one ground at one scale, from the shortest to the tallest, each with a number under it. Below them the numbers with the names and heights, and two facts about the tallest.

The picture is drawn by this package's own code from the same pieces as the 3D view and the line drawings, at the rocket's sourced height, never traced or copied. The Space Shuttle is drawn from its orbiter's side. The rocket's maker is not printed, and there is no logo or mark on any sheet. Every height is the variant's sourced figure (`variantOf(...).facts.height`). The person (1.8 m) and the building (30 m) are the plain round sizes `COMPARES` has always held for the line-ups: they are for scale, not facts about anyone or any building.

```ts
import { KIDS_ROCKETS, kidsFacts, kidsOrientation, kidsRoom, kidsSvg } from "@johnmorrisdotca/uchusen-rockets/sheets";

console.log(KIDS_ROCKETS.length, "rockets, from", KIDS_ROCKETS[0], "to", KIDS_ROCKETS.at(-1));
console.log(kidsFacts("saturn-v:saturn-v", "en").join(" "));

const room = kidsRoom("letter", kidsOrientation("cutout"));
const svg = kidsSvg("cutout", "saturn-v:saturn-v", { ...room, lang: "ja" });
console.log(svg.includes("data-fold"), svg.length < 150_000);
```

## The functions

| Function | Gives |
| --- | --- |
| `KIDS_ROCKETS`, `KIDS_KINDS` | the rockets (`rocket:variant`) and the kinds of sheet (`colouring`, `cutout`, `lineup`) |
| `kidsSvg(kind, rocket, { widthMm, heightMm, lang })` | the sheet's one SVG, in English (`en`), Japanese (`ja`) or French (`fr`). The line-up ignores `rocket` |
| `kidsRoom(page, orientation)`, `kidsOrientation(kind)` | the room the picture has on `a4`, `letter`, `a3` or `tabloid`, and which way the paper is turned |
| `kidsFacts(rocket, lang)`, `kidsRocketName(rocket, lang)` | the three facts of a colouring sheet, and a rocket's name for a child |
| `cleanKidsRocket(value)`, `cleanKidsKind(value)` | a value from outside as a rocket or a kind: the first for anything unknown, so nothing hostile reaches the markup |

## The page around a picture

The header (the brand "Space Program X", the package and the title, and a "Name:" line) and the footer (credits, version, date and a QR code back to the demo) are [kazoku-ui's print part](https://github.com/johnmorrisdotca/kazoku-ui/blob/main/docs/guides/print.md), in its `kid` type (names 28 pt, body 18 pt, lines 1.2 mm). This package does not depend on it: the demo builds the page, and the preview on the page is the same element that is printed. Measure the room the page's body really has and give it to `kidsSvg`:

```ts no-run
import { buildSheet, printCss, printSheet } from "@johnmorrisdotca/kazoku-ui/print";
import { kidsOrientation, kidsSvg } from "@johnmorrisdotca/uchusen-rockets/sheets";

const layout = { page: "a4", orientation: kidsOrientation("colouring"), type: "kid", language: "en" } as const;
const holder = document.createElement("div");
holder.style.cssText = "position:absolute;inset:0";
const sheet = buildSheet({ ...layout, brand: "Space Program X", packageName: "Uchusen Rockets", title: "Saturn V", pages: [holder] });

// lay it out out of sight once, to read the body's size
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

[The sheets page](https://johnmorrisdotca.github.io/uchusen-rockets/kids.html) picks the kind of sheet, the rocket and the paper (A4, US Letter, A3 or Tabloid), shows the sheet as it will print and prints it or saves it as a PDF from the browser's print window, so there is no PDF library. The language button in the header is the sheet's language, and the choices are kept in the address: `kids.html?sheet=cutout&rocket=saturn-v:saturn-v&paper=letter`.

## Where the sizes come from

A rocket on a sheet is drawn at its variant's height, and a sheet draws only a rocket whose height and first flight have a source: `test/kids-sheets.test.ts` holds that, and that a drawing is as tall as the figure says. The sources are those of [variants and sourced sizes](variants-and-sources.md) and are credited in `NOTICE.md`. The paper rocket's size on a cut-out sheet and the "people" and "buildings" in a fact are worked out from the sourced height, never typed in.
