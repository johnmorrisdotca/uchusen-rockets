import assert from "node:assert/strict";
import { BoxGeometry, CylinderGeometry, Matrix4, Mesh, MeshStandardMaterial } from "three";
import { test } from "vitest";
import { dress, noisePixels, noiseTexture, placeSkin, SKINS, skinOf } from "../src/element/surface.ts";
import { MATERIALS } from "../src/model/materials.ts";

test("every skin belongs to a material that exists", () => {
  for (const name of Object.keys(SKINS)) assert.ok(name in MATERIALS, name);
});

test("steel and tiles with round-the-hull coordinates wear rings and hexagons; without them they are plain", () => {
  assert.equal(skinOf("steel", true), SKINS["steel-seamed"]);
  assert.equal(skinOf("steel", false)?.ring, undefined);
  assert.equal(skinOf("tile", true)?.hex, 0.29);
  assert.equal(skinOf("tile", false)?.hex, undefined);
  assert.equal(skinOf("glass", false), undefined);
  assert.equal(skinOf("toString", false), undefined);
});

test("the noise is the same every time and uses its whole range evenly", () => {
  const first = noisePixels();
  assert.deepEqual(first, noisePixels());
  assert.equal(first.length, 256 * 256 * 4);
  for (let channel = 0; channel < 4; channel++) {
    let sum = 0;
    for (let i = channel; i < first.length; i += 4) sum += first[i];
    const mean = sum / (256 * 256);
    assert.ok(mean > 100 && mean < 156, `channel ${channel} has a mean of ${mean}`);
  }
});

test("a shape learns its place on the part in metres and the radius of its hull, once", () => {
  const mesh = new Mesh(new CylinderGeometry(0.5, 0.5, 1, 24, 1, true));
  placeSkin(mesh, new Matrix4().makeScale(9, 9, 9).setPosition(0, 20, 0));
  const place = mesh.geometry.getAttribute("place");
  assert.equal(place.count, mesh.geometry.getAttribute("position").count);
  assert.ok(Math.abs(place.getW(0) - 4.5) < 1e-4);
  assert.ok(Math.abs(Math.hypot(place.getX(3), place.getZ(3)) - 4.5) < 1e-4);
  assert.ok(Math.abs(place.getY(0) - 24.5) < 1e-4);
  placeSkin(mesh, new Matrix4());
  assert.equal(mesh.geometry.getAttribute("place"), place);
});

test("a flat plate off its part's axis still gets a radius it can be drawn with", () => {
  const mesh = new Mesh(new BoxGeometry(1, 1, 1));
  placeSkin(mesh, new Matrix4());
  assert.ok(mesh.geometry.getAttribute("place").getW(0) > 0);
});

test("all skins share one program, and the lighter skin has its own", () => {
  const noise = noiseTexture(1);
  const [steel, tile, phone] = [new MeshStandardMaterial(), new MeshStandardMaterial(), new MeshStandardMaterial()];
  dress(steel, SKINS.steel, noise);
  dress(tile, SKINS["tile-hex"], noise);
  dress(phone, SKINS.steel, noise, true);
  assert.equal(steel.customProgramCacheKey(), tile.customProgramCacheKey());
  assert.notEqual(steel.customProgramCacheKey(), phone.customProgramCacheKey());
});
