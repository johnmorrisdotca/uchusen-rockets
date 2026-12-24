# Assets

Ready files, under `@johnmorrisdotca/uchusen-rockets/assets/`:

| File | What |
| --- | --- |
| `starship-v3.glb` | A rocket's code-made mesh, its parts as nodes named `booster` and `ship`, with the line looks' lines as line primitives |
| `starship-v3-booster.glb`, `starship-v3-ship.glb` | Each part on its own |
| `starship-v3.svg`, `starship-v3.thick.svg`, `starship-v3.painted.svg` | Together, in each look |
| `starship-v3-apart.svg`, `starship-v3-booster.svg`, `starship-v3-ship.svg` | Apart and each part, in each look |
| `parts/raptor-vacuum.glb`, `parts/raptor-vacuum.svg` | A small part |
| `models/starship-v3-booster.glb` | A painted model, under **CC BY 4.0**: see [NOTICE.md](../NOTICE.md) |
| `models/lunar-module-descent.glb` | One of NASA's, public domain, its marks removed |

Everything is in metres, Y up, the base of a part on its axis, the windward side towards +Z. Positions and normals are short numbers (`KHR_mesh_quantization`), which three.js and other viewers read with no decoder. The painted models in `models/` are also packed with `EXT_meshopt_compression`, about half the size, need a decoder, and hold their pictures as WebP (`EXT_texture_webp`): see [Load a painted model yourself](guides/assets-and-3d-files.md#load-a-painted-model-yourself).

The shipped mesh limit for real rockets is 600 KiB and the drawing limit is 80 KiB. Fleet drawings can reach 512 KiB and standalone fleet parts can reach 1 MiB. Complete fleet ships are built at runtime. The limit for a painted model is 8 MiB. NASA's public-domain models are also in `models/<rocket>-<part>.glb`. [NOTICE.md](../NOTICE.md) lists their credits.
