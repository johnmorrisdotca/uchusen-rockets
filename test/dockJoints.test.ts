// A visiting craft is held by a deep truss and a short port, not by one thin rod.
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { test } from "vitest";
import { berthArm, captureHead, deepTruss, dockingAids, dockingPort, transferCoupling, TRUSS_DEEP } from "../src/model/fleet/dockJoints.ts";
import { dutyOf, lampFactor } from "../src/model/fleet/lights.ts";
import { assemble, COLLARS, KIT } from "../src/model/fleet/kit.ts";
import { angleAt, motionsOf } from "../src/model/fleet/motion.ts";
import { keelBerth, portBerth } from "../src/model/fleet/ship-03/service.ts";
import { boundsOfPieces, meshOf, pointOf } from "../src/model/pieces.ts";

const adapterLength = (asked: number): number => {
  const tube = dockingPort("M", asked).find((piece) => piece.kind === "lathe" && piece.material === "kapton");
  assert.ok(tube && tube.kind === "lathe");
  const ys = tube.profile.map((point) => point[1]);
  return Math.max(...ys) - Math.min(...ys) + 2 * 0.18; // the sleeve stops 0.18 m short of each face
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
      const radius = COLLARS[cls].outer / 2;
      const scale = radius / 1.5;
      const plates = head.filter((p) => p.kind === "plate").filter((p) => p.outline.length === 4);
      const guides = plates.filter((p) => p.material === "hull-white" && Math.abs(p.frame.o[1] - side * 0.31 * scale) < 1e-6);
      assert.equal(guides.length, 3);
      for (const guide of guides) {
        const corners = guide.outline.map(([u, v]) => pointOf(guide.frame, u, v));
        for (const [i, height, rim, halfWidth] of [[0, 0, 0.75, 0.39], [2, 0.62, 0.95, 0.15]]) {
          const a = new Vector3(...corners[i]);
          const b = new Vector3(...corners[i + 1]);
          assert.ok(Math.abs(a.distanceTo(b) - 2 * halfWidth * scale) < 1e-6);
          for (const corner of [a, b]) {
            assert.ok(Math.abs(corner.y - side * height * scale) < 1e-6);
            assert.ok(Math.abs(Math.hypot(corner.x, corner.z) - Math.hypot(rim * radius, halfWidth * scale)) < 1e-6);
          }
        }
      }
      const hooks = plates.filter((p) => p.material === "hull-grey-dark");
      const returns = hooks.filter((p) => Math.abs(p.frame.w[1]) < 1e-6);
      assert.equal(hooks.length, 24);
      assert.equal(returns.length, 12);
      for (const hook of returns) {
        const start = new Vector3(...pointOf(hook.frame, 0, 0, -hook.thickness / 2));
        const end = new Vector3(...pointOf(hook.frame, 0, 0, hook.thickness / 2));
        assert.ok(Math.abs(start.y - side * 0.18 * scale) < 1e-6);
        assert.ok(Math.abs(Math.hypot(start.x, start.z) - 0.78 * radius) < 1e-6);
        assert.ok(Math.abs(Math.hypot(end.x, end.z) - 0.7 * radius) < 1e-6);
        assert.ok(hooks.some((stem) => new Vector3(...pointOf(stem.frame, 0, 0, stem.thickness / 2)).distanceTo(start) < 1e-6));
      }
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

test("a service tunnel seats on the arm's flange clear of its moving parts", () => {
  const assembly = assemble([{ module: "berth-arm" }, { module: "port-s", on: { place: 0, port: "service" } }]);
  assert.ok(assembly.ok);
  const [x, y, z] = assembly.placed[1].at;
  const arm = KIT["berth-arm"].pieces();
  assert.ok(arm.some((p) => p.kind === "lathe" && p.body && p.at?.[0] === x && p.at[1] === z &&
    p.profile.some(([r, h]) => r === 1.5 && Math.abs(h - y + 0.05) < 1e-6)));
  assert.ok(boundsOfPieces(arm.filter((p) => p.move)).min[0] > x + 1.75);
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

test("the full width of every open cam clears the pin head", () => {
  const cams = motionsOf("fleet-ship-01").find((m) => m.group === "berth-cams")!;
  const open = angleAt(cams, 8) * Math.PI / 180;
  const jaws = berthArm().filter((p) => p.kind === "plate").filter((p) => p.move?.name === "berth-cams");
  assert.equal(jaws.length, 3);
  for (const jaw of jaws) {
    const pivot = new Vector3(...jaw.move!.pivot);
    const axis = new Vector3(...jaw.move!.axis);
    // A plane tangent to the pin separates it from the whole jaw if all eight corners clear it.
    const normal = pivot.clone().setX(0).normalize().applyAxisAngle(new Vector3(1, 0, 0), 0.1);
    for (const [u, v] of jaw.outline) {
      for (const w of [-jaw.thickness / 2, jaw.thickness / 2]) {
        const corner = new Vector3(...pointOf(jaw.frame, u, v, w)).sub(pivot).applyAxisAngle(axis, open).add(pivot);
        assert.ok(corner.dot(normal) > 0.42);
      }
    }
  }
});

test("the two plates line up each feed at both transfer berths", () => {
  for (const berth of [keelBerth(), portBerth()]) {
    for (const band of ["hull-orange", "hull-blue"]) {
      const feeds = berth.filter((p) => p.kind === "lathe").filter((p) => p.material === band && p.profile.some(([r]) => r === 0.46));
      assert.equal(feeds.length, 2);
      assert.ok(feeds[0].at);
      assert.deepEqual(feeds[0].at, feeds[1].at);
    }
  }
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
