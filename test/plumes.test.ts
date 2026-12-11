import assert from "node:assert/strict";
import { Group, InstancedMesh, Matrix4, Vector3 } from "three";
import { test } from "vitest";
import { PartPlumes, PlumeKit } from "../src/element/plumes.ts";

const bells = [
  { x: 1, y: 2, z: 3, exit: 0.25 },
  { x: -1, y: 2, z: -3, exit: 0.5 },
];

test("changing which bells light moves the instances without allocating new meshes", () => {
  const kit = new PlumeKit();
  const part = new PartPlumes(kit, bells, "methane");
  const [flames, glows] = part.group.children;
  assert.ok(flames instanceof InstancedMesh && glows instanceof InstancedMesh);
  assert.equal(flames.count, 0);
  assert.equal(glows.count, 0);

  part.light(bells);
  assert.equal(flames.count, 2);
  assert.equal(glows.count, 2);
  const matrix = new Matrix4();
  flames.getMatrixAt(1, matrix);
  const mouth = new Vector3().setFromMatrixPosition(matrix).toArray();
  assert.deepEqual(mouth, [bells[1].x, bells[1].y, bells[1].z]);
  assert.equal(matrix.elements[0], bells[1].exit);

  const version = flames.instanceMatrix.version;
  part.light([...bells]);
  assert.equal(flames.instanceMatrix.version, version, "the same burn leaves the buffer alone");

  part.light([bells[1]]);
  assert.equal(flames.count, 1);
  assert.equal(glows.count, 1);
  flames.getMatrixAt(0, matrix);
  assert.deepEqual(new Vector3().setFromMatrixPosition(matrix).toArray(), mouth);

  part.light([]);
  assert.equal(flames.count, 0);
  assert.equal(glows.count, 0);
  assert.deepEqual(part.group.children, [flames, glows]);

  const stage = new Group();
  stage.add(part.group);
  part.dispose();
  assert.equal(stage.children.length, 0);
  kit.dispose();
});

test("flame materials share the viewer state and stay cached until it is disposed", () => {
  const kit = new PlumeKit();
  const methane = kit.flameFor("methane");
  const showcase = kit.flameFor("showcase");
  const glow = kit.glowFor("methane");
  assert.equal(kit.flameFor("methane"), methane);
  assert.equal(methane.uniforms.uShowcase.value, 0);
  assert.equal(showcase.uniforms.uShowcase.value, 1);
  assert.notDeepEqual(methane.uniforms.uCool.value, showcase.uniforms.uCool.value);
  assert.equal(methane.uniforms.uLine.value, 1);

  kit.setLook(true);
  kit.setAir(0.5);
  kit.setFloor(-2);
  kit.setTime(4);
  for (const material of [methane, showcase, glow]) {
    assert.equal(material.uniforms.uLine.value, 0);
    assert.equal(material.uniforms.uAir.value, 0.5);
    assert.equal(material.uniforms.uFloor.value, -2);
    assert.equal(material.uniforms.uTime.value, 4);
    assert.equal(material.uniforms.uMoving.value, 1);
  }

  kit.setTime(null);
  assert.equal(methane.uniforms.uMoving.value, 0);
  assert.equal(methane.uniforms.uTime.value, 4);
  kit.setBurning(1);
  const one = glow.uniforms.uGlow.value;
  kit.setBurning(10);
  assert.ok(glow.uniforms.uGlow.value < one, "overlapping halos dim as more bells light");

  let disposed = 0;
  for (const material of [methane, showcase, glow]) material.addEventListener("dispose", () => { disposed++; });
  kit.dispose();
  assert.equal(disposed, 3);
});
