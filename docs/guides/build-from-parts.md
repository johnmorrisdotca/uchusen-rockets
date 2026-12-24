---
title: Build a rocket from parts
section: how-to
order: 4
description: Mix parts of different rockets, check whether they fit together, and get a mesh and a drawing without three.js.
---

Every part of every rocket has the same kind of record: its real size in metres, the joints it connects at and the source of its shape. So you can check whether parts fit before you draw anything.

## One record for every part

A part's origin is the middle of its base on its axis, Y is up and the windward side faces +Z. A joint records where the part connects and its width there.

```ts
import { partEntry } from "@johnmorrisdotca/uchusen-rockets";

const ship = partEntry("starship-v3-ship")?.record;
console.log(ship?.name, ship?.height, "m", ship?.kind);
console.log(ship?.joints.bottom, ship?.trueTo);
console.log(ship?.drawnFrom);
```

`trueTo` lists the variants the part is true for. A part with an empty list was never part of a flown or announced vehicle.

## Check whether parts fit

`check` reads only the records, so it runs anywhere and is fast enough to call on every change in a form.

```ts
import { check } from "@johnmorrisdotca/uchusen-rockets";

const real = check({ rocket: "starship", variant: "v3" });
console.log(real.ok, real.custom, real.label, real.size);

const mix = check({ rocket: "starship", variant: "v3", parts: { ship: "starship-v2-ship" } });
console.log(mix.ok, mix.custom, mix.label);

const wrong = check({ rocket: "starship", variant: "v3", parts: { booster: "starship-v3-ship" } });
console.log(wrong.ok, wrong.issues[0]?.code, wrong.issues[0]?.message);
```

A combination that fits is **allowed** and clearly labelled as a custom build. It is never described as a vehicle that flew. A part that does not fit is rejected by name, and the report says which check failed: the joint's kind, its diameter or the slot.

## Show a custom build on a page

In HTML the `build` attribute is the description as JSON. In React the `build` prop is the object.

```html
<uchusen-rocket build='{"rocket":"starship","variant":"v3","parts":{"ship":"starship-v2-ship"}}' look="thick"></uchusen-rocket>
```

## A mesh and a drawing, with no three.js

`build`, from the `build` entry, produces the `.glb` file's bytes and a drawing from one description. It works in Node and in a browser, without three.js or the DOM. It throws `FitError` if the parts do not fit.

```ts
import { build, FitError } from "@johnmorrisdotca/uchusen-rockets/build";

const rocket = build({ rocket: "starship", variant: "v3" });
console.log(rocket.shows.join(", "));
console.log(rocket.glb().bytes.length > 1000, rocket.svg({ look: "thick", view: "below", show: "booster" }).startsWith("<svg"));

try {
  build({ rocket: "starship", variant: "v3", parts: { booster: "starship-v3-ship" } });
} catch (error) {
  console.log(error instanceof FitError);
}
```

`rocket.parts` has each part's mesh and bounds. `rocket.placesOf(show)` returns where each part is, and `rocket.boundsOf(show)` the size of the picture. `rocket.fitWidthOf(show)` is the width, in metres, that the default Fit uses when a part specifies one, or `null` when Fit includes everything. A craft with long thin arrays or booms can specify one so that its body is not drawn small, and the outer parts then extend beyond the frame. No built-in craft does, so each is shown whole. The drawing is fitted to `boundsOf`. The 3D view uses `rocket.frameOf(show)`, which is that box enlarged to fit any painted model shown (a part's `reach`). A painted model that extends beyond the plain shape is therefore fully visible in every view, and the sizes, poster and compare page are unaffected.

## A part on its own

```ts
import { buildPart } from "@johnmorrisdotca/uchusen-rockets/build";

const raptor = buildPart("raptor-vacuum");
console.log(raptor.record.kind, raptor.glb().bytes.length < 600_000);
```

## Let users build a rocket

`builderState` is the logic of the demo's builder. It returns rows from the bottom up, each offering only the parts that fit on the row below. A row with one option is filled automatically, and changing a lower row keeps the choices above that still fit. The builder therefore never produces an invalid rocket, and `check` still has the final word.

```ts
import { builderState } from "@johnmorrisdotca/uchusen-rockets";

const start = builderState();
console.log(start.rows.map((row) => `${row.label}: ${row.options.length} offered`));
const picked = builderState([start.rows[0]?.options[1]?.id ?? ""]);
console.log(picked.description, picked.report.ok);
```

![The demo's builder: a row of parts from the bottom, each offering only what fits on the row below.](../images/builder.jpg)

The [live builder](https://johnmorrisdotca.github.io/uchusen-rockets/builder.html) uses this, with a preview and code to copy. See [Architecture](architecture.md) for how parts are defined.
