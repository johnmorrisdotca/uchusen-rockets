// The shipped drawings and meshes are written smaller than the library gives them: what they draw is the same.
import assert from "node:assert/strict";
import { test } from "vitest";
import { build } from "../src/build/index.ts";
import { slimGlb } from "../scripts/slim-glb.ts";
import { slimPath, slimSvg } from "../scripts/slim-svg.ts";
import { modelIo, trianglesOf } from "../scripts/pack-models.ts";

test("a path is written with relative steps, without a point written twice", () => {
  assert.equal(slimPath("M10 20L10 20L15 20L20.5 20L20.5 30Z"), "M10 20h5 5.5v10Z");
  assert.equal(slimPath("M0.5 -0.5L0.2 0.1M1 1L2 2L3 3"), "M.5-.5l-.3 .6m.8 .9l1 1 1 1");
  assert.equal(slimPath("M1 1L4 4Zm"), "M1 1L4 4Zm");
  // the straight run's middle point stays, and a run that turns back keeps its far end
  assert.equal(slimPath("M0 0L5 0L2 0"), "M0 0h5-3");
});

test("a drawing keeps only the definitions it uses, and shares paint between paths in a row", () => {
  const svg = '<svg><defs><linearGradient id="a"><stop/></linearGradient><linearGradient id="b"><stop/></linearGradient></defs><path d="M0 0L1 0" fill="url(#b)"/><path d="M0 1L1 1" fill="url(#b)"/><path d="M0 0L1 0" fill="none" opacity=".6"/><path d="M0 0L1 0" fill="none" opacity=".6"/></svg>';
  assert.equal(slimSvg(svg), '<svg><defs><linearGradient id="b"><stop/></linearGradient></defs><g fill="url(#b)"><path d="M0 0h1"/><path d="M0 1h1"/></g><path d="M0 0h1" fill="none" opacity=".6"/><path d="M0 0h1" fill="none" opacity=".6"/></svg>');
});

test("a slimmed mesh holds the same triangles and lines, and needs no new extension", async () => {
  const io = await modelIo();
  const bytes = build({ rocket: "falcon-9", variant: "block-5" }).glb().bytes;
  const slim = await slimGlb(bytes);
  // the same from a Node Buffer, whose slices are views
  assert.deepEqual(await slimGlb(Buffer.from(bytes)), slim);
  assert.ok(slim.length < bytes.length);
  const [before, after] = [await io.readBinary(bytes), await io.readBinary(slim)];
  assert.deepEqual(trianglesOf(after), trianglesOf(before));
  assert.deepEqual(after.getRoot().listExtensionsRequired().map((one) => one.extensionName), ["KHR_mesh_quantization"]);
});
