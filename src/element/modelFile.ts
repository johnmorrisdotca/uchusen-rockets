import { type GLTF, GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

type Decoder = NonNullable<Parameters<GLTFLoader["setMeshoptDecoder"]>[0]>;

let decoder: Promise<Decoder> | null = null;

/** three.js's own decoder, fetched with the first painted model. A page that does not allow WebAssembly refuses it, and then each packed model fails to load like a missing file. */
function unpacker(): Promise<Decoder> {
  decoder ??= import("three/addons/libs/meshopt_decoder.module.js").then(async ({ MeshoptDecoder }) => {
    await MeshoptDecoder.ready;
    return MeshoptDecoder;
  });
  decoder.catch(() => {
    decoder = null;
  });
  return decoder;
}

/** Loads one of this package's painted models, or any plain .glb. The model and the decoder are fetched side by side. */
export function loadModel(url: string): Promise<GLTF> {
  const unpacking = typeof WebAssembly === "object" ? unpacker() : null;
  const loader = new GLTFLoader();
  if (unpacking)
    loader.setMeshoptDecoder({
      supported: true,
      decodeGltfBufferAsync: async (...packed: Parameters<Decoder["decodeGltfBufferAsync"]>) => (await unpacking).decodeGltfBufferAsync(...packed),
    } as Decoder);
  return loader.loadAsync(url);
}
