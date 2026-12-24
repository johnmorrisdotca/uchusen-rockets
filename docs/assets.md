# Assets

The package includes these files under `@johnmorrisdotca/uchusen-rockets/assets/`:

| File | What |
| --- | --- |
| `starship-v3.glb` | A rocket's generated mesh. The parts are nodes named `booster` and `ship`, and the lines of the line looks are line primitives |
| `starship-v3-booster.glb`, `starship-v3-ship.glb` | Each part on its own |
| `starship-v3.svg`, `starship-v3.thick.svg`, `starship-v3.painted.svg` | The assembled rocket, in each look |
| `starship-v3-apart.svg`, `starship-v3-booster.svg`, `starship-v3-ship.svg` | The separated parts and each single part, in each look |
| `parts/raptor-vacuum.glb`, `parts/raptor-vacuum.svg` | A small part |
| `models/starship-v3-booster.glb` | A painted model, under **CC BY 4.0**: see [NOTICE.md](../NOTICE.md) |
| `models/lunar-module-descent.glb` | A NASA model, in the public domain, with its markings removed |

Units are metres and Y is up. A part's base is at the origin, centred on its axis, and the windward side faces +Z. Positions and normals are stored as short integers (`KHR_mesh_quantization`), which three.js and other viewers read without a decoder. The painted models in `models/` are also compressed with `EXT_meshopt_compression` to about half the size, and need a decoder: see [Load a painted model yourself](guides/assets-and-3d-files.md#load-a-painted-model-yourself).

The size limits for real rockets are 600 KiB for a mesh and 80 KiB for a drawing. Fleet drawings can reach 512 KiB, and single fleet parts 1 MiB. Complete fleet ships are built at runtime. The limit for a painted model is 8 MiB. NASA's public domain models are also in `models/<rocket>-<part>.glb`. [NOTICE.md](../NOTICE.md) lists their credits.
