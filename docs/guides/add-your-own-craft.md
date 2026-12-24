---
title: Add a craft of your own
section: how-to
order: 5
description: Describe your own craft in code, add it from your page or package, and use it like any rocket here.
---

You can add a craft that this package does not have: your own design, or a package of craft that you publish. After one call it has the same element, the same three looks, the same comparison at true size and the same pictures as every rocket here.

## Describe it and add it

A craft is a list of parts, and a part is a short list of shapes in metres. A shape is a body of revolution (`lathe`), a flat outline with a thickness (`plate`) or `lines`. A part's origin is the middle of its base, Y is up and the front faces +Z.

```ts
import { addCraft, type Figure, type PartEntry } from "@johnmorrisdotca/uchusen-rockets/craft";
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const own: Figure = { value: null, source: null, note: "Our own design." };
const record = { kind: "spacecraft", rocket: "lantern", trueTo: ["one"], sourced: { height: own, diameter: own }, joints: {}, painted: null, drawnFrom: "Our own shape." } as const;

const parts: PartEntry[] = [
  {
    record: { ...record, id: "lantern-one-body", name: "Body", height: 12, diameter: 8, stands: { apart: { at: [0, 0, 0] } } },
    pieces: () => [{ kind: "lathe", material: "guest-paper", segs: 48, profile: [[0, 0], [3, 0], [4, 6], [3, 12], [0, 12]], rings: [3, 6, 9], outline: true }],
  },
  {
    record: { ...record, id: "lantern-one-mast", name: "Mast", height: 6, diameter: 0.4, stands: { together: { at: [0, 12, 0] }, apart: { at: [4, 6, 0], turn: [0, 0, -90] } } },
    pieces: () => [{ kind: "lathe", material: "steel", segs: 24, profile: [[0, 0], [0.2, 0], [0.2, 6], [0, 6]], outline: true }],
  },
];

addCraft({
  id: "lantern",
  name: "Lantern",
  madeBy: { value: "Us", source: null },
  variants: [{ id: "one", rocket: "lantern", name: "Lantern", status: "fictional", firstFlight: { value: null, source: null }, slots: ["body", "mast"], facts: { height: own, diameter: own, parts: { body: own, mast: own }, engines: {}, more: {} } }],
  parts,
  materials: { "guest-paper": { color: "#e8d9b0", metal: 0, rough: 0.8, fill: "white" } },
});

const lantern = build({ rocket: "lantern" });
console.log(lantern.svg({ look: "thick" }).startsWith("<svg"), lantern.glb().bytes.length);
```

A part's id is the craft, the variant and the slot, joined by dashes. A size with no source stays blank, as it does for every rocket here.

## Show it on a page

Add the craft before the page loads the element. Then name it in the `rocket` attribute.

```html
<script type="module">
  import "./my-craft.js";
  import "@johnmorrisdotca/uchusen-rockets/element";
</script>
<uchusen-rocket rocket="lantern" look="painted" beside="falcon-9"></uchusen-rocket>
```

`beside` works as it does for every rocket: the craft it names stand next to yours at true size.

## Parts that swing out and turn

Parts stack from the bottom and separate along one axis, as a rocket's stages do. When yours move in another way, give each part `stands`: where it stands `together` and `apart`, and how it is turned, in degrees about x, y and z. The element moves it from one to the other. `null` hides the part in that state.

## Put a rocket at a place you choose

`beside` stands a rocket on the ground next to your craft. When your craft is very large, `standRocket` puts a real rocket anywhere on it, at true size.

```ts
import { standRocket } from "@johnmorrisdotca/uchusen-rockets/craft";

const onTop = standRocket("lantern", "with-rocket", "falcon-9", { at: [0, 18, 0] });
console.log(onTop.slots, onTop.parts.length);
```

Add its slots and its parts to a variant of your craft.

## Materials and sources

A part can use every material of this package by name. Your own materials and your own sources have names that start with `guest-`. A material can have a `skin`, such as rings and dirt, and a `paint` with its own shader code for the painted view.

An id of a rocket in this package is refused, so your craft can never replace a real one.

The licence of this package covers its own code. A design or a name that belongs to someone else stays theirs, so check that you may use it before you publish it.
