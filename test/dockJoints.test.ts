// A visiting craft is held by a deep truss and a short port, not by one thin rod.
import assert from "node:assert/strict";
import { test } from "vitest";
import { berthArm, captureHead, deepTruss, dockingAids, dockingPort, transferCoupling, TRUSS_DEEP } from "../src/model/fleet/dockJoints.ts";
import { dutyOf, lampFactor } from "../src/model/fleet/lights.ts";
import { KIT } from "../src/model/fleet/kit.ts";
import { meshOf } from "../src/model/pieces.ts";

const adapterLength = (asked: number): number => {
  const tube = dockingPort("M", asked).find((piece) => piece.kind === "lathe" && piece.material === "hull-white");
  assert.ok(tube && tube.kind === "lathe");
  const ys = tube.profile.map((point) => point[1]);
  return Math.max(...ys) - Math.min(...ys);
};

test("a docking port's adapter stays between 1 and 3 m", () => {
  assert.ok(adapterLength(9) <= 3 && adapterLength(9) >= 2.9);
  assert.ok(adapterLength(0.2) <= 1.05 && adapterLength(0.2) >= 0.95);
});

test("a long reach is four chords of a deep truss", () => {
  assert.ok(TRUSS_DEEP >= 3);
  const pieces = deepTruss([0, 0, 0], [24, 0, 0], TRUSS_DEEP);
  const long = pieces.filter((piece) => piece.kind === "plate" && piece.thickness > 10);
  assert.ok(long.length >= 4);
  const off = Math.max(...pieces.filter((piece) => piece.kind === "plate").map((piece) => Math.hypot(piece.frame.o[1], piece.frame.o[2])));
  assert.ok(off >= TRUSS_DEEP / 2 - 0.3);
});

test("each port has three flared guides and twelve hinged hooks on the mating plane", () => {
  for (const cls of ["S", "M"] as const) {
    for (const side of [1, -1] as const) {
      const head = captureHead(cls, side);
      const tubes = head.filter((p) => p.kind === "plate").filter((p) => p.outline.length === 12);
      assert.equal(tubes.filter((p) => p.material === "hazard").length, 3);
      assert.equal(tubes.filter((p) => p.material === "hull-grey" && p.frame.o[1] === 0).length, 12);
    }
  }
});

test("both port sizes and both saddles have a mounting flange and a hardpoint", () => {
  for (const id of ["port-s", "port-m", "cradle-stage", "cradle-small", "berth-arm", "transfer-coupling", "docking-aids"]) {
    const module = KIT[id];
    assert.ok(module.bottom && module.ports.length > 0, id);
    assert.match(module.name, /[ぁ-んァ-ン一-龯]/);
  }
  assert.equal(KIT["port-s"].ports[0].collar, "S");
  assert.equal(KIT["port-m"].ports[0].collar, "M");
});

test("the arm has seven linked pivots and three separate cams at the wrist", () => {
  const moves = meshOf(berthArm()).moves;
  for (let i = 0; i < 7; i++) {
    assert.equal(moves[i].name, `berth-arm-${i + 1}`);
    assert.equal(moves[i].parent, i ? `berth-arm-${i}` : undefined);
  }
  const cams = moves.filter((m) => m.name === "berth-cams");
  assert.equal(cams.length, 3);
  assert.ok(cams.every((m) => m.parent === "berth-arm-7"));
});

test("the two feeds have their own seals and the approach lamps follow work lights", () => {
  const feeds = transferCoupling();
  assert.equal(feeds.filter((p) => p.kind === "lathe" && p.material === "black").length, 2);
  for (const material of ["lamp-blue", "light-pool"]) {
    const aids = dockingAids(1.5, 1);
    assert.equal(aids.filter((p) => p.kind !== "lines" && p.material === material).length, 3);
    const duty = dutyOf(material);
    assert.equal(lampFactor(duty, "off", false, 0), 0);
    assert.equal(lampFactor(duty, "running", false, 0), 0);
    assert.ok(lampFactor(duty, "all", false, 0) > 0);
  }
});
