// Packs the painted models in models/ with EXT_meshopt_compression, in place: about half the size to download. Nothing is rounded again: the triangles are put in the order that packs best, and each file is
// read back and must hold the same triangles, with the same numbers, as before. Its pictures are then written as WebP (webp-pictures.ts). A file that is packed already is left as it is, so this is safe to run
// twice.
//
//   node scripts/pack-models.ts [--check] [file.glb ...]
//
// --check writes nothing and fails when a file is not packed.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { type Document, Logger, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { reorder } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { hasLoosePictures, webpPictures } from "./webp-pictures.ts";

/** Reads and writes any model of this package, packed or not. */
export async function modelIo(): Promise<NodeIO> {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  return new NodeIO().setLogger(new Logger(Logger.Verbosity.WARN)).registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
}

export function isPacked(bytes: Uint8Array): boolean {
  const length = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length))) as { extensionsRequired?: string[] };
  return Boolean(json.extensionsRequired?.includes(EXTMeshoptCompression.EXTENSION_NAME));
}

/** Every triangle of a model, each by its corners' own numbers, in one order whatever order the file has them in. */
export function trianglesOf(doc: Document): string[] {
  const all: string[] = [];
  for (const mesh of doc.getRoot().listMeshes())
    for (const [at, primitive] of mesh.listPrimitives().entries()) {
      const names = primitive.listSemantics().sort();
      const arrays = names.map((name) => {
        const accessor = primitive.getAttribute(name);
        return { array: accessor?.getArray() ?? [], size: accessor?.getElementSize() ?? 0 };
      });
      const corner = (i: number) => arrays.map(({ array, size }) => array.slice(i * size, (i + 1) * size).join(" ")).join("|");
      const indices = primitive.getIndices()?.getArray() ?? [];
      const head = `${mesh.getName()} ${at} ${primitive.getMaterial()?.getName()} ${names}`;
      for (let t = 0; t < indices.length; t += 3) {
        const three = [corner(indices[t]), corner(indices[t + 1]), corner(indices[t + 2])];
        // the packing may start a triangle at another of its corners, never turn it over
        all.push(`${head} ${[0, 1, 2].map((k) => `${three[k]} / ${three[(k + 1) % 3]} / ${three[(k + 2) % 3]}`).sort()[0]}`);
      }
    }
  return all.sort();
}

/** The same model, packed. */
export async function packModel(bytes: Uint8Array): Promise<Uint8Array> {
  if (isPacked(bytes)) return bytes;
  const io = await modelIo();
  const doc = await io.readBinary(bytes);
  const before = trianglesOf(doc);
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: "size" }));
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const out = await io.writeBinary(doc);
  const after = trianglesOf(await io.readBinary(out));
  if (after.length !== before.length || after.some((one, i) => one !== before[i])) throw new Error("the packed model does not hold the same triangles");
  return out;
}

/** Packs one file in place. */
export async function packFile(file: string): Promise<void> {
  const bytes = new Uint8Array(readFileSync(file));
  const out = webpPictures(await packModel(bytes));
  if (out === bytes) return;
  writeFileSync(file, out);
  console.log(`${file}  ${(bytes.length / 1024).toFixed(0)} KB, packed ${(out.length / 1024).toFixed(0)} KB`);
}

if (process.argv[1]?.endsWith("pack-models.ts")) {
  const args = process.argv.slice(2);
  const named = args.filter((arg) => arg !== "--check");
  const files = named.length ? named : readdirSync("models").filter((name) => name.endsWith(".glb")).map((name) => join("models", name));
  if (args.includes("--check")) {
    const loose = files.filter((file) => {
      const bytes = new Uint8Array(readFileSync(file));
      return !isPacked(bytes) || hasLoosePictures(bytes);
    });
    if (loose.length) {
      console.error(`not packed, run node scripts/pack-models.ts:\n${loose.join("\n")}`);
      process.exit(1);
    }
    console.log(`all ${files.length} models are packed`);
  } else {
    for (const file of files) await packFile(file);
    console.log(`${files.length} models, ${(files.reduce((sum, file) => sum + readFileSync(file).length, 0) / 1024 / 1024).toFixed(1)} MB`);
  }
}
