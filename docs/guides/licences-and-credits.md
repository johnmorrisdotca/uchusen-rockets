---
title: Licences, credits and trademarks
section: explanation
order: 10
description: Which parts are MIT, CC BY 4.0, public domain or ODbL, and how to credit the rocket you show.
---

This package includes work under several licences. The differences matter when you ship a painted rocket.

## What the package includes

| What | Licence |
| --- | --- |
| The code, the code-made meshes and the drawings | MIT |
| The painted models in `models/` | CC BY 4.0, except one under CC0, one under MIT (Starlink V3) and NASA's, which are public domain |
| Starbase's coordinates, outlines and map heights, and the tower's 13 m footprint | © OpenStreetMap contributors, ODbL 1.0 |
| The launch log's data (`launches`) | CC BY 4.0, from GCAT by Jonathan C. McDowell |
| Fleet hull lettering outlines | SIL Open Font License 1.1 |
| Nothing else from outside | Anything else must be MIT, ISC, BSD or Apache |

**Most painted models are not under MIT: if you use a CC BY 4.0 model, you must credit it.** That is why the package's licence field reads `MIT AND CC-BY-4.0 AND ODbL-1.0`.

The fleet's default hull lettering uses Microma JP for Latin letters, digits, hiragana, katakana and Japanese punctuation. Its two notices credit [Michroma](../../LICENSES/OFL-Michroma.txt) and [M PLUS 2](../../LICENSES/OFL-M-PLUS-2.txt). The kanji come from [M PLUS 1p Bold](../../LICENSES/OFL-MPLUS1p.txt). See [NOTICE.md](../../NOTICE.md) for the lettering credits.

## Find the credit for what you show

`check(description).credits` lists every licensed model a rocket uses, with `usedFor` naming the parts. `creditLine(id)` formats one as a line of text. `MODEL_CREDITS` is the whole table.

```ts
import { check, creditLine } from "@johnmorrisdotca/uchusen-rockets";

const report = check({ rocket: "starship", variant: "v3" });
for (const credit of report.credits) console.log(credit.id, credit.licence, "-", creditLine(credit.id));
```

When only one part is shown, only that part is credited. A version made by modifying another version's model, such as Starship Blocks 2 and 4 or the earlier Falcon 9s, needs the same credit as the original. A part that this package paints itself needs none, because no licensed model is used.

## Embed code includes the credit

`embedCode` adds the credit to every painted output, and `paintedCredit` returns the line on its own, so a page can print it next to the picture.

```ts
import { embedCode, paintedCredit } from "@johnmorrisdotca/uchusen-rockets";

const options = { rocket: "falcon-9", variant: "block-5", look: "painted" };
console.log(paintedCredit(options));
console.log(embedCode(options, "element").includes("Stanley"));
```

If you save a picture or a file yourself, keep the credit with it.

## NASA's models

As NASA's guidelines ask, NASA is named as the source of its models, without suggesting that NASA endorses this package. No NASA logo, insignia, flag or lettering is included. `NOTICE.md` explains the terms.

## The demo site's pictures

The demo site shows more than the package includes: the Earth behind a rocket, the planets and moons on the journey page, and the map of Starbase. Their credits are in `NOTICE.md`, and every demo page links to it in its footer, with a short line of who is credited. The Earth's pictures are NASA's, through `@johnmorrisdotca/chikyu-earth`. The planets' and moons' pictures come from `@johnmorrisdotca/wakusei-planets`, which names each source and licence in its own `NOTICE.md`. Starbase's map is © OpenStreetMap contributors, under the ODbL.

The launch log (the `launches` entry, see [the launch log](launch-log.md)) is data from GCAT, the General Catalog of Artificial Space Objects by Jonathan C. McDowell, under CC BY 4.0, not MIT. If you show it, you must credit it: Data from GCAT (J. McDowell, planet4589.org/space/gcat).

## No logos, no marks, no flags

No mesh or drawing carries a maker's logo, wordmark, flag or printed name. A test (`test/legal.test.ts`) checks this on the generated files and the models. Rocket names appear only as plain descriptive words. All trademarks belong to their owners, and this project is not affiliated with or endorsed by SpaceX, NASA or any other maker or agency named. See [NOTICE.md](../../NOTICE.md) for each source and what was changed.

## Adding a model

To add a licensed model, add a row to `NOTICE.md`, read the licence from the model's own files and check its page for any notice restricting use. Remove marks first, and credit the author, listing what was changed. That rule is in [CONTRIBUTING.md](../../CONTRIBUTING.md).
