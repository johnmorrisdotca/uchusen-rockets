---
title: Ready files and 3D models
section: how-to
order: 9
description: Use the shipped .glb and .svg files directly, make your own with build, and know what is inside them.
---

The package ships ready files under `@johnmorrisdotca/uchusen-rockets/assets/`. Use the SVG drawings and available GLB meshes directly in a page or in other software. Complete fleet ships are built at runtime.

## What is there

| File | What |
| --- | --- |
| `starship-v3.glb` | A rocket's code-made mesh, its parts as nodes named for their slots (`booster`, `ship`), with the line looks' lines as line primitives. |
| `starship-v3-booster.glb`, `starship-v3-ship.glb` | Each part on its own. |
| `starship-v3.svg`, `starship-v3.thick.svg`, `starship-v3.painted.svg` | Together, in each look. |
| `starship-v3-apart.svg`, `starship-v3-booster.svg` | Apart, and one part. |
| `parts/raptor-vacuum.glb` | A small part. |
| `models/starship-v3-booster.glb` | A painted model, under CC BY 4.0. |

Everything is in metres, Y up, the base of a part on its axis, the windward side towards +Z. Positions and normals are short numbers (`KHR_mesh_quantization`), which three.js and other viewers read with no decoder. The painted models in `models/` are also packed and need one: see below.

## Use one directly

```html
<img src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/uchusen-rockets@0/dist/assets/starship-v3.svg" alt="Starship Block 3">
```

`assetPathOf(options)` gives the path of a file for a set of options, or `null` when none is shipped for them.

```ts
import { assetPathOf } from "@johnmorrisdotca/uchusen-rockets";

console.log(assetPathOf({ rocket: "falcon-9", variant: "block-5", show: "apart", look: "thick" }));
console.log(assetPathOf({ rocket: "falcon-9", variant: "block-5", view: "side" }));
```

## Load a painted model yourself

The files in `models/` are packed with `EXT_meshopt_compression`, which makes them half the size or less. The `<uchusen-rocket>` element unpacks them by itself. With your own `GLTFLoader`, give it the decoder that comes with three.js, or the file does not load:

```ts no-run
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const { scene } = await loader.loadAsync("/static/uchusen-assets/models/starship-v3-ship.glb");
```

The pictures inside them are WebP (`EXT_texture_webp`). three.js reads them with nothing extra; a program that cannot read WebP cannot open a model that has pictures.

The decoder uses WebAssembly. A page with a content security policy has to allow it with `script-src 'wasm-unsafe-eval'`. For a program that cannot read packed files, write an unpacked copy with `npx @gltf-transform/cli copy starship-v3-ship.glb plain.glb`. All other `.glb` files here, and those `build` makes, are not packed.

The shipped `.glb` and `.svg` files draw the same as what `build` gives and are written smaller: vertices that are alike are stored once, unused gradients are left out and paths are written shorter. So their bytes are not the same as `build`'s.

## Make your own

`build` makes the same bytes, in Node or a browser, with no dependency. The same description always gives the same bytes: no clock, no random number.

```ts
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const rocket = build({ rocket: "saturn-v" });
const glb = rocket.glb();
console.log(glb.bytes.length, "bytes,", glb.triangles, "triangles");
console.log(rocket.svg({ look: "painted", view: "side" }).length, "characters of SVG");
```

Write the bytes to a file in Node with `writeFileSync("saturn-v.glb", glb.bytes)`.

## Size budgets

The shipped mesh limit for real rockets is 600 KiB and the drawing limit is 80 KiB. Fleet drawings can reach 512 KiB and standalone fleet parts can reach 1 MiB. A painted model has an 8 MiB limit and loads when the painted look requests it. Browser tests measure what each scene costs.

```ts
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const size = build({ rocket: "starship", variant: "v4" }).glb().bytes.length;
console.log(size < 600_000);
```

## Painted models and their credit

The files in `models/` come from other people's licensed work. A painted rocket must carry the credit of the parts showing, and `check(description).credits` says which belong to a rocket. [Licences and credits](licences-and-credits.md) has the rules.
