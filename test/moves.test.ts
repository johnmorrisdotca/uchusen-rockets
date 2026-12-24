import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";

import { modelIo } from "../scripts/pack-models.ts";
import { build } from "../src/build/index.ts";
import { LEG_STAND, LEGS_DOWN } from "../src/data/falcon.ts";
import { FLIGHTS } from "../src/data/flights.ts";
import { frameAt, phasePosition } from "../src/flight.ts";
import { moved, movingGroupsOf, turnedVector } from "../src/model/moves.ts";
import { anglesOf, POSE_LIMITS } from "../src/pose.ts";
import { type Piece, meshOf, moveGroups } from "../src/model/pieces.ts";

const part = (rocket: string, variant: string, slot: string) => {
  const found = build({ rocket, variant }).parts.find((one) => one.slot === slot);
  assert.ok(found, `${rocket}/${variant}/${slot}`);
  return found;
};
const glbJson = (rocket: string, variant: string) => {
  const { bytes } = build({ rocket, variant }).glb();
  const length = new DataView(bytes.buffer, bytes.byteOffset).getUint32(12, true);
  return JSON.parse(new TextDecoder().decode(bytes.slice(20, 20 + length))) as { nodes: { name: string; extras?: { axis: number[]; group: string }; children?: number[] }[] };
};

test("the pieces a flight can turn are named: grid fins, legs and flaps, and nothing else", () => {
  assert.deepEqual(movingGroupsOf(part("starship", "v3", "booster").pieces), ["grid-fins"]);
  assert.deepEqual(movingGroupsOf(part("starship", "v3", "ship").pieces), ["aft-flaps", "forward-flaps"]);
  assert.deepEqual(movingGroupsOf(part("starship", "v1", "ship").pieces), ["aft-flaps", "forward-flaps"]);
  assert.deepEqual(movingGroupsOf(part("falcon-9", "block-5", "first-stage").pieces).sort(), ["grid-fins", "legs"]);
  assert.deepEqual(movingGroupsOf(part("falcon-9", "v1.1", "first-stage").pieces), ["legs"]);
  assert.deepEqual(movingGroupsOf(part("falcon-9", "v1.0", "first-stage").pieces), []);
  assert.deepEqual(movingGroupsOf(part("falcon-heavy", "falcon-heavy", "side-left").pieces), ["legs"]);
  assert.deepEqual(movingGroupsOf(part("falcon-heavy", "falcon-heavy", "centre").pieces).sort(), ["grid-fins", "legs"]);
  assert.equal(moveGroups(part("falcon-heavy", "falcon-heavy", "centre").pieces).length, 8);
  // one group for each fin, leg or flap, each with its own pivot
  assert.equal(moveGroups(part("starship", "v3", "booster").pieces).length, 3);
  assert.equal(moveGroups(part("starship", "v1", "booster").pieces).length, 4);
  assert.equal(moveGroups(part("starship", "v3", "ship").pieces).length, 4);
  assert.equal(moveGroups(part("falcon-9", "block-5", "first-stage").pieces).length, 8);
});

test("the .glb holds each moving group as a node of its own, named, at its pivot, with its axis, and no triangle is lost or added", () => {
  const json = glbJson("starship", "v3");
  const nodes = json.nodes.filter((node) => node.name.includes("~") && !node.name.endsWith("-mesh"));
  assert.deepEqual(nodes.map((node) => node.name).filter((name) => name.startsWith("booster")), ["booster~grid-fins~0", "booster~grid-fins~1", "booster~grid-fins~2"]);
  for (const node of nodes) {
    assert.equal(node.extras?.axis.length, 3, node.name);
    assert.ok(Math.abs(Math.hypot(...(node.extras?.axis ?? [])) - 1) < 1e-3, `${node.name}: a unit axis`);
    assert.equal(node.children?.length, 1);
  }
  for (const [rocket, variant] of [["starship", "v3"], ["falcon-9", "block-5"], ["starship", "v1"]] as const) {
    const built = build({ rocket, variant });
    let fixed = 0;
    for (const one of built.parts) {
      const whole = meshOf(one.pieces.map((piece) => ({ ...piece, move: undefined }) as Piece));
      for (const buffers of whole.faces.values()) fixed += buffers.indices.length / 3;
    }
    assert.equal(built.glb().triangles, fixed, `${rocket}/${variant}`);
  }
});

test("a group turns about its own pivot and axis, and a positive angle opens it", () => {
  const stage = part("falcon-9", "block-5", "first-stage");
  const legs = stage.pieces.filter((piece) => piece.move?.name === "legs");
  assert.equal(legs.length, 4);
  const [leg] = legs;
  assert.ok(leg && leg.kind === "plate");
  const outward = (turned: Piece) => {
    assert.equal(turned.kind, "plate");
    if (turned.kind !== "plate") return 0;
    // the leg's top, as a point in the frame's own up and out
    const top = turned.outline[turned.outline.length - 1];
    const p = [turned.frame.o[0] + turned.frame.u[0] * top[0] + turned.frame.v[0] * top[1], 0, turned.frame.o[2] + turned.frame.u[2] * top[0] + turned.frame.v[2] * top[1]];
    return Math.hypot(p[0], p[2]);
  };
  const [at60] = moved([leg], { legs: 60 });
  const [at0] = moved([leg], { legs: 0 });
  assert.equal(at0, leg, "no turn, the same piece");
  assert.ok(at60.move === undefined, "turned, it is drawn where it stands");
  assert.ok(Math.abs(outward(at60) - outward(leg)) > 1, "the foot moved");
  // the top of a leg swings away from the hull
  const frame = leg.frame;
  const up = turnedVector(frame.v, frame.w, 60);
  const outwards = up[0] * frame.u[0] + up[1] * frame.u[1] + up[2] * frame.u[2];
  assert.ok(outwards > 0.8, `the top of the leg goes out: ${outwards}`);
  // a group nobody names stays put
  assert.equal(moved(stage.pieces, { nonsense: 40 }), stage.pieces);
});

test("the drawing turns what a flight turns, and is the drawing at rest when nothing does", () => {
  const rocket = build({ rocket: "starship", variant: "v3" });
  const rest = rocket.svg({ look: "line", view: "below", show: "together" });
  assert.equal(rocket.svg({ look: "line", view: "below", show: "together", moves: {} }), rest);
  assert.equal(rocket.svg({ look: "line", view: "below", show: "together", moves: { booster: { "grid-fins": 0 } } }), rest);
  assert.notEqual(rocket.svg({ look: "line", view: "below", show: "together", moves: { booster: { "grid-fins": 25 } } }), rest);
  assert.notEqual(rocket.svg({ look: "thick", view: "side", show: "ship", moves: { ship: { "forward-flaps": 40, "aft-flaps": 10 } } }), rocket.svg({ look: "thick", view: "side", show: "ship" }));
});

test("a flight carries what turns in each phase, mixes it between phases, and says which page says so", () => {
  const flight = FLIGHTS.find((one) => one.id === "starship-flight-5");
  assert.ok(flight);
  const phase = (id: string) => flight.phases[phasePosition(flight, id) ?? 0];
  assert.deepEqual(phase("booster-landing").pose.booster?.moves, { "grid-fins": -10 });
  assert.deepEqual(phase("liftoff").pose.booster?.moves, {});
  assert.deepEqual(phase("flip").pose.ship?.moves, { "forward-flaps": 60, "aft-flaps": 20 });
  assert.ok(flight.moves?.every((one) => one.source && one.says.length > 20));
  const parts = [{ slot: "booster", baseY: 0 }, { slot: "ship", baseY: 72 }];
  const at = phasePosition(flight, "boostback-end") ?? 0;
  const turned = (position: number) => frameAt(flight, position, parts, 124).poses.booster?.moves["grid-fins"] ?? 0;
  assert.equal(turned(at), 10);
  assert.ok(turned(at + 0.25) > 0 && turned(at + 0.25) < 10, "on its way from 10 to -10");
  assert.ok(Math.abs(turned(at + 0.5)) < 1e-9, "halfway through, it is at the middle");
  // Falcon 9: folded for the ascent, open before the landing
  const falcon = FLIGHTS.find((one) => one.id === "falcon-9-crs-16");
  assert.ok(falcon);
  const pose = (id: string) => falcon.phases[phasePosition(falcon, id) ?? 0].pose["first-stage"]?.moves;
  assert.deepEqual(pose("liftoff"), { "grid-fins": 85, legs: 0 });
  assert.deepEqual(pose("entry-burn"), { "grid-fins": 0, legs: 0 });
  assert.deepEqual(pose("landing"), { "grid-fins": 0, legs: LEGS_DOWN });
  assert.equal(falcon.phases[phasePosition(falcon, "landing") ?? 0].pose["first-stage"]?.stand, LEG_STAND);
  // a flight that moves nothing says so
  assert.equal(FLIGHTS.find((one) => one.id === "starship-flight-1")?.moves, undefined);
});

test("a pose is turned into angles for the groups a part has, and only those it names", () => {
  const groups = (rocket: string, variant: string, slot: string) => moveGroups(part(rocket, variant, slot).pieces);
  const ship = groups("starship", "v3", "ship");
  assert.deepEqual(anglesOf(null, "ship", ship), {});
  assert.deepEqual(anglesOf({ legs: 1, fins: 10 }, "ship", ship), {}, "a ship has neither");
  assert.deepEqual(anglesOf({ flaps: { fore: 30, aft: [10, 20] } }, "ship", ship), { "forward-flaps~0": 30, "forward-flaps~1": 30, "aft-flaps~0": 10, "aft-flaps~1": 20 });
  assert.deepEqual(anglesOf({ flaps: { fore: 30 }, parts: { ship: { flaps: { aft: 5 } } } }, "ship", ship), { "forward-flaps~0": 30, "forward-flaps~1": 30, "aft-flaps~0": 5, "aft-flaps~1": 5 });
  assert.deepEqual(anglesOf({ fins: [5, -90], finsOut: 0 }, "booster", groups("starship", "v3", "booster")), { "grid-fins~0": 5, "grid-fins~1": -POSE_LIMITS.fins }, "its fins steer and do not fold, and the third is not named");
  const falcon = anglesOf({ fins: 12, finsOut: 1, legs: 2 }, "first-stage", groups("falcon-9", "block-5", "first-stage"));
  assert.equal(falcon["grid-fins~3"], 0);
  assert.equal(falcon["grid-fins~3/turn"], 12);
  assert.equal(falcon["legs~2"], LEGS_DOWN, "no further than down");
});

test("one group alone turns by its id, no further than its range, and a folding fin steers round its own shaft too", () => {
  const pieces = part("starship", "v3", "ship").pieces;
  const flapOf = (list: readonly Piece[], n: number) => list[pieces.indexOf(moveGroups(pieces).filter((one) => one.name === "aft-flaps")[n].pieces[0])];
  const one = moved(pieces, { "aft-flaps~0": 500 });
  assert.equal(flapOf(one, 1), flapOf(pieces, 1), "the other flap stays");
  assert.deepEqual(flapOf(one, 0), flapOf(moved(pieces, { "aft-flaps": POSE_LIMITS.flaps }), 0), "500 degrees is the limit");
  const [turned] = moved([flapOf(pieces, 0)], { "aft-flaps": 40 });
  assert.ok(turned.kind === "plate" && turned.frame.u[2] < -0.6, "it folds away from the tiles");
  const stage = part("falcon-9", "block-5", "first-stage").pieces;
  assert.notEqual(moved(stage, { "grid-fins/turn": 10 }), stage);
  assert.equal(moved(stage, { "legs/turn": 10 }), stage, "a leg has no shaft");
});

test("a flap's hinge runs along its root on the hull, whichever block it is", () => {
  for (const variant of ["v1", "v2", "v3", "v4"])
    for (const group of moveGroups(part("starship", variant, "ship").pieces)) {
      const r = Math.hypot(group.pivot[0], group.pivot[2]);
      assert.ok(r > 3 && r <= 4.6, `${variant} ${group.id}: ${r}`);
      assert.ok(Math.abs(group.axis[1]) > 0.8, `${variant} ${group.id}`);
    }
});

test("a painted model turns the same groups about the same hinges, in the same order, and its hull shares their draws", async () => {
  const io = await modelIo();
  let walked = 0;
  for (const [rocket, variant] of [["starship", "v1-flight1"], ["starship", "v1"], ["starship", "v2"], ["starship", "v3"], ["starship", "v4"], ["falcon-9", "v1.1"], ["falcon-9", "ft"], ["falcon-9", "block-5"], ["falcon-heavy", "falcon-heavy"]] as const)
    for (const one of build({ rocket, variant }).parts) {
      const file = one.record.painted?.file;
      const groups = moveGroups(one.pieces);
      if (!file || groups.length === 0) continue;
      walked++;
      const root = (await io.readBinary(new Uint8Array(readFileSync(`models/${file}`)))).getRoot();
      assert.equal(root.listNodes().filter((node) => node.getMesh()).length, 1, `${file}: one mesh`);
      for (const group of groups) {
        const node = root.listNodes().find((each) => each.getExtras().id === group.id);
        assert.ok(node, `${file}: ${group.id}`);
        const { axis, range, group: name } = node.getExtras() as { axis: number[]; range: number[]; group: string };
        assert.equal(name, group.name);
        assert.ok(range[1] > 0 && Math.abs(Math.hypot(...axis) - 1) < 1e-3, `${file}: ${group.id}`);
        const [at, own] = [node.getTranslation(), group.pivot];
        const azimuth = (p: readonly number[]) => Math.atan2(p[0], p[2]);
        const apart = Math.abs(azimuth(at) - azimuth(own));
        assert.ok(Math.min(apart, 2 * Math.PI - apart) < 0.45, `${file}: ${group.id} stands on the same side`);
        if (name !== "grid-fins" || rocket === "falcon-9") assert.ok(Math.abs(at[1] - own[1]) < 3, `${file}: ${group.id} hinges as high: ${at[1]}, ${own[1]}`);
        // folding goes the same way: a flap or a leg swings the same side out
        if (name !== "grid-fins") assert.ok(axis[0] * group.axis[0] + axis[1] * group.axis[1] + axis[2] * group.axis[2] > 0.85, `${file}: ${group.id} turns the same way`);
      }
    }
  assert.equal(walked, 16);
});
