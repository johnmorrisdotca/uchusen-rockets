// The painted models are shipped packed: every file in models/ is, packing changes no triangle, and a packed file is left as it is.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "vitest";
import { isPacked, modelIo, packModel, trianglesOf } from "../scripts/pack-models.ts";
import { hasLoosePictures, webpPictures } from "../scripts/webp-pictures.ts";

const read = (name: string) => new Uint8Array(readFileSync(`models/${name}`));

test("every painted model is packed", () => {
  const loose = readdirSync("models").filter((name) => name.endsWith(".glb") && !isPacked(read(name)));
  assert.deepEqual(loose, [], "run node scripts/pack-models.ts");
  const pictures = readdirSync("models").filter((name) => name.endsWith(".glb") && hasLoosePictures(read(name)));
  assert.deepEqual(pictures, [], "run node scripts/pack-models.ts");
});

test("packing keeps every triangle, the credit, the materials and the pictures, and makes the file smaller", async () => {
  const io = await modelIo();
  for (const name of ["dragon-dragon-2-trunk.glb", "launch-tower-mount.glb"]) {
    const doc = await io.readBinary(read(name));
    for (const extension of doc.getRoot().listExtensionsUsed()) if (extension.extensionName === "EXT_meshopt_compression") extension.dispose();
    const loose = await io.writeBinary(doc);
    assert.ok(!isPacked(loose), name);
    const packed = await packModel(loose);
    assert.ok(isPacked(packed) && packed.length < loose.length, `${name}: ${loose.length} to ${packed.length}`);
    const again = await io.readBinary(packed);
    assert.deepEqual(trianglesOf(again), trianglesOf(doc), name);
    assert.deepEqual(again.getRoot().getAsset(), doc.getRoot().getAsset(), name);
    assert.deepEqual(again.getRoot().listMaterials().map((one) => one.getName()), doc.getRoot().listMaterials().map((one) => one.getName()), name);
    assert.deepEqual(again.getRoot().listTextures().map((one) => one.getImage()), doc.getRoot().listTextures().map((one) => one.getImage()), name);
  }
});

test("a model whose pictures are WebP already is left as it is", () => {
  const bytes = read("dragon-dragon-2-trunk.glb");
  assert.equal(webpPictures(bytes), bytes);
});

test("a packed model is left as it is", async () => {
  const bytes = read("iss-unity.glb");
  assert.equal(await packModel(bytes), bytes);
});
