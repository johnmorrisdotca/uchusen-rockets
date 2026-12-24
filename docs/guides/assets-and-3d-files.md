---
title: Ready files and 3D models
section: how-to
order: 9
description: Use the included .glb and .svg files directly, or make your own with build.
---

The package includes files under `@johnmorrisdotca/uchusen-rockets/assets/`. You can use the SVG drawings and GLB meshes directly in a page or in other software. Complete fleet ships are built at runtime.

## Files

| File | What |
| --- | --- |
| `starship-v3.glb` | A rocket's generated mesh. The parts are nodes named after their slots (`booster`, `ship`), and the lines of the line looks are line primitives. ||
| `starship-v3-booster.glb`, `starship-v3-ship.glb` | Each part on its own. |
| `starship-v3.svg`, `starship-v3.thick.svg`, `starship-v3.painted.svg` | The assembled rocket, in each look. ||
| `starship-v3-apart.svg`, `starship-v3-booster.svg` | The separated parts, and one part. ||
| `parts/raptor-vacuum.glb` | A small part. |
| `models/starship-v3-booster.glb` | A painted model, under CC BY 4.0. |

Units are metres and Y is up. A part's base is at the origin, centred on its axis, and the windward side faces +Z. Positions and normals are stored as short integers (`KHR_mesh_quantization`), which three.js and other viewers read without a decoder. The painted models in `models/` are also compressed and need one: see below.

## Use one directly

```html
<img src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/uchusen-rockets@0/dist/assets/starship-v3.svg" alt="Starship Block 3">
```

`assetPathOf(options)` returns the path of the file for a set of options, or `null` if there is none.

```ts
import { assetPathOf } from "@johnmorrisdotca/uchusen-rockets";

console.log(assetPathOf({ rocket: "falcon-9", variant: "block-5", show: "apart", look: "thick" }));
console.log(assetPathOf({ rocket: "falcon-9", variant: "block-5", view: "side" }));
```

## Load a painted model yourself

The files in `models/` are compressed with `EXT_meshopt_compression`, which at least halves their size. The `<uchusen-rocket>` element decompresses them itself. With your own `GLTFLoader`, set the decoder that comes with three.js, or the file will not load:

```ts no-run
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const { scene } = await loader.loadAsync("/static/uchusen-assets/models/starship-v3-ship.glb");
```

The decoder uses WebAssembly, so a page with a content security policy must allow `script-src 'wasm-unsafe-eval'`. For software that cannot read compressed files, make an uncompressed copy with `npx @gltf-transform/cli copy starship-v3-ship.glb plain.glb`. The other `.glb` files here, and those that `build` makes, are not compressed.

The shipped `.glb` and `.svg` files draw the same picture as the output of `build`, but they are smaller: identical vertices are stored once, unused gradients are left out and paths are written in a shorter form. Their bytes are therefore different from the output of `build`.

## Make your own

`build` produces these files in Node or a browser, with no dependencies. The same description always gives the same bytes, because nothing depends on the time or on random numbers.

```ts
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const rocket = build({ rocket: "saturn-v" });
const glb = rocket.glb();
console.log(glb.bytes.length, "bytes,", glb.triangles, "triangles");
console.log(rocket.svg({ look: "painted", view: "side" }).length, "characters of SVG");
```

Write the bytes to a file in Node with `writeFileSync("saturn-v.glb", glb.bytes)`.

## Size budgets

The size limits for real rockets are 600 KiB for a mesh and 80 KiB for a drawing. Fleet drawings can reach 512 KiB, and single fleet parts 1 MiB. A painted model is limited to 8 MiB and loads only for the painted look. Browser tests measure the cost of each scene.

```ts
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const size = build({ rocket: "starship", variant: "v4" }).glb().bytes.length;
console.log(size < 600_000);
```

## Painted models and their credit

The files in `models/` come from other people's licensed work. A painted rocket must be shown with the credit for its visible parts, and `check(description).credits` lists the models a rocket uses. [Licences and credits](licences-and-credits.md) has the rules.
