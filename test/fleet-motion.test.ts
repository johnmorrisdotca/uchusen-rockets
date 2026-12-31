import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { test } from "vitest";
import { build } from "../src/build/index.ts";
import { linkMoves } from "../src/element/scene.ts";
import { angleAt, MOTIONS, motionNote, motionsOf, motionSpeed, motionWanted, slideAt, type Motion } from "../src/index.ts";
import { parts as hanabusa } from "../src/model/fleet/ship-01/index.ts";
import { parts as miyamoto } from "../src/model/fleet/ship-03/index.ts";
import { rpmFor } from "../src/model/fleet/ship-01/spin.ts";
import { boundsOf, meshOf, moveGroups, pointOf } from "../src/model/pieces.ts";
import { berthArm, ARM_LINK } from "../src/model/fleet/dockJoints.ts";
import { dockedCraft } from "../src/model/fleet/docked.ts";
import { berthSlot } from "../src/model/fleet/kaminari-concepts/berth.ts";
import { dockPieces } from "../src/model/fleet/ship-02/dock.ts";
import { KYOTORI_PARTS } from "../src/model/fleet/ship-kyotori/variants.ts";
import { PARASOL_MODULES } from "../src/model/fleet/ship-parasol/variants.ts";
import { kaminariChute } from "../src/model/fleet/kaminari-concepts/chutes.ts";
import { FOLD_SLOTS, SAIL_DEPLOYED_SLOTS } from "../src/model/fleet/kaminari-concepts/sails.ts";

const near = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);

test("Hanabusa's rings turn at the rpm that gives the living ring 1 g, and the printed rate says so", () => {
  const ring = motionsOf("fleet-ship-01").find((m) => m.group === "spin");
  assert.ok(ring);
  const rpm = rpmFor(76, 1);
  near(rpm, 3.43, 0.01);
  near((ring.rate ?? 0) / 6, rpm, 1e-9);
  // one turn takes 60 / rpm seconds, and a quarter of it a quarter turn
  near(angleAt(ring, (60 / rpm) * 0.25), 90, 1e-6);
  near(angleAt(ring, 60 / rpm), 0, 1e-6);
  // ten times faster is ten times the angle
  near(angleAt(ring, 1, 10), (angleAt(ring, 10) % 360), 1e-9);
  assert.match(motionNote("fleet-ship-01"), /3\.43 rpm, one turn every 17\.5 s/);
});

test("a door leaf is shut, rides up its tracks, and comes back, and the five leaves go one after the next", () => {
  const leaf = (k: number) => motionsOf("fleet-ship-03").find((m) => m.group === `door-leaf-${k}`)!;
  const first = leaf(0);
  assert.equal(first.kind, "slide");
  const axis = miyamoto().flatMap((part) => meshOf(part.pieces({ detail: 0.3 })).moves).find((group) => group.name === "door-leaf-0")?.axis;
  assert.ok(axis);
  near(Math.hypot(axis[0], axis[1], axis[2]), first.travel!, 0.05);
  near(slideAt(first, 0), 0);
  near(slideAt(first, first.period! * 0.5), first.travel!);
  near(slideAt(first, first.period! * 0.99), 0);
  near(angleAt(first, first.period! * 0.5), 0);
  assert.ok(slideAt(leaf(4), 0.3 * first.period!) !== slideAt(first, 0.3 * first.period!));
  for (let t = 0; t < 100; t += 0.37) {
    const d = slideAt(first, t);
    assert.ok(d >= -1e-9 && d <= first.travel! + 1e-9);
  }
});

test("a slide pays out along its travel and comes back, and it does not turn", () => {
  const mast: Motion = { ship: "fleet-kyotori", group: "mast-test", kind: "slide", from: 0, travel: 40, period: 16, note: "A mast telescopes out and back." };
  near(slideAt(mast, 0), 0);
  near(slideAt(mast, 8), 40);
  near(slideAt(mast, 16 * 0.99), 0);
  near(angleAt(mast, 8), 0);
  near(slideAt({ ...mast, kind: "sweep", from: 0, to: 40 }, 8), 0);
  for (let t = 0; t < 64; t += 0.4) {
    const d = slideAt(mast, t);
    assert.ok(d >= -1e-9 && d <= 40 + 1e-9);
  }
});

test("the outer hangar ship slides out through the door and comes back, and it does not turn", () => {
  const craft = motionsOf("fleet-ship-03").find((m) => m.group === "craft-leave")!;
  assert.equal(craft.kind, "slide");
  const axis = miyamoto().flatMap((part) => meshOf(part.pieces({ detail: 0.3 })).moves).find((group) => group.name === "craft-leave")?.axis;
  assert.ok(axis);
  near(Math.hypot(axis[0], axis[1], axis[2]), craft.travel!, 0.05);
  near(slideAt(craft, 0), 0);
  near(slideAt(craft, craft.period! * 0.5), 24);
  near(slideAt(craft, craft.period! * 0.99), 0);
  near(angleAt(craft, craft.period! * 0.5), 0);
  assert.ok(motionsOf("fleet-ship-ariake").some((m) => m.group === "craft-leave"));
});

test("a mission pod rises off the collar and settles back", () => {
  const pod = motionsOf("fleet-ship-03").find((m) => m.group === "pod-swap")!;
  assert.equal(pod.kind, "slide");
  near(slideAt(pod, 0), 0);
  near(slideAt(pod, pod.period! * 0.5), 12);
  near(angleAt(pod, pod.period! * 0.5), 0);
  assert.ok(motionsOf("fleet-ship-ariake").some((m) => m.group === "pod-swap"));
});

test("the propellant booms turn with the rings, about the keel", () => {
  const along = (id: string) => {
    const axis = meshOf(hanabusa().find((p) => p.id === id)!.pieces({ detail: 0.3 })).moves.find((g) => g.name === "spin")?.axis;
    assert.ok(axis, id);
    near(Math.abs(axis[1]), Math.hypot(axis[0], axis[1], axis[2]), 1e-6);
  };
  along("boom-port");
  along("boom-starboard");
  const hubs = meshOf(hanabusa().find((p) => p.id === "hubs")!.pieces({ detail: 0.3 })).moves.map((g) => g.name);
  assert.ok(hubs.includes("spin"));
  assert.ok(hubs.includes("spin-wheel"));
  assert.ok(hubs.includes("keel-lift-node"));
  assert.match(motionNote("fleet-ship-01"), /booms/);
});

test("a keel lift car rides toward the tail and comes back, and the docking node has one", () => {
  const car = motionsOf("fleet-ship-01").find((m) => m.group === "keel-lift-node")!;
  assert.equal(car.kind, "slide");
  near(slideAt(car, 0), 0);
  near(slideAt(car, car.period! * 0.5), -15);
  near(angleAt(car, car.period! * 0.5), 0);
  assert.equal(motionsOf("fleet-ship-01").filter((m) => m.group.startsWith("keel-lift-")).length, 5);
});

test("an airlock hatch opens outward on its top hinge", () => {
  const hatch = motionsOf("fleet-kyotori").find((m) => m.group === "airlock-hatch-0")!;
  near(angleAt(hatch, 0), 0);
  near(angleAt(hatch, hatch.period! * 0.5), -70);
  assert.equal(motionsOf("fleet-kyotori").filter((m) => m.group.startsWith("airlock-hatch-")).length, 4);
});

test("Kyotori's outer mast slides 22 m from flared to full and does not turn", () => {
  const mast = motionsOf("fleet-kyotori").find((m) => m.group === "mast-extend")!;
  assert.equal(mast.kind, "slide");
  assert.equal(mast.travel, 22);
  const axis = meshOf(KYOTORI_PARTS.find((p) => p.id === "s-wings-flared")!.pieces({ detail: 0.3 })).moves.find((g) => g.name === "mast-extend")?.axis;
  assert.ok(axis);
  near(Math.hypot(axis[0], axis[1], axis[2]), 22, 0.05);
  near(slideAt(mast, 0), 0);
  near(slideAt(mast, mast.period! * 0.5), 22);
  near(slideAt(mast, mast.period! * 0.99), 0);
  near(angleAt(mast, mast.period! * 0.5), 0);
  assert.ok(motionsOf("fleet-kyotori").some((m) => m.group === "wing-turn"));
});

test("Kyotori's bay doors are drawn open and swing shut", () => {
  const door = motionsOf("fleet-kyotori").find((m) => m.group === "bay-door-0")!;
  near(angleAt(door, 0), 0);
  near(angleAt(door, door.period! * 0.5), -100);
  const other = motionsOf("fleet-kyotori").find((m) => m.group === "bay-door-1")!;
  near(angleAt(other, other.period! * 0.5), 100);
});

test("a sweep stays between its angles", () => {
  const dish = motionsOf("fleet-ship-03").find((m) => m.group === "dish-track")!;
  for (let t = 0; t < 200; t += 0.7) {
    const a = angleAt(dish, t);
    assert.ok(a >= dish.from! - 1e-9 && a <= dish.to! + 1e-9);
  }
  near(angleAt(dish, 0), dish.from!);
  near(angleAt(dish, dish.period! / 2), dish.to!);
});

test("the wrist meets the pin before the cams close and stays on it while the arm sets the visitor down", () => {
  const motions = motionsOf("fleet-ship-01");
  const cams = motions.find((m) => m.group === "berth-cams");
  const visitor = motions.find((m) => m.group === "berth-visitor");
  assert.ok(cams && visitor);
  assert.equal(motionNote("fleet-ship-01").split(visitor.note).length, 2);
  near(angleAt(cams, 8), 72);
  near(angleAt(cams, 12), 0);
  near(slideAt(visitor, 8), 2 * ARM_LINK * (Math.SQRT2 - 1));
  near(slideAt(visitor, 20), 0);
  const built = build({ rocket: "fleet-ship-01", variant: "hanabusa" }, { docked: "starship@starship" });
  const docks = built.parts.find((p) => p.slot === "docks")!;
  const parentNames = new Map<Group, string>();
  const moves = docks.mesh.moves.map((m) => {
    const group = new Group();
    group.position.set(...m.pivot);
    if (m.parent) parentNames.set(group, m.parent);
    return { ...m, group, parent: null };
  });
  linkMoves(moves, parentNames);
  const wrist = moves.find((m) => m.name === "berth-arm-7")!;
  const pin = moves.find((m) => m.name === "berth-visitor")!;
  const rim = wrist.mesh.faces.get("hull-grey")!;
  const { min, max } = boundsOf({ ...wrist.mesh, faces: new Map([["hull-grey", rim] as const]) });
  const socket = new Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, max[2]);
  const shaft = docks.pieces.find((p) => p.kind === "plate" && p.move?.name === pin.name && p.material === "engine-metal" && Math.abs(p.thickness - 0.38) < 1e-6);
  assert.ok(shaft && shaft.kind === "plate");
  const base = new Vector3(...pointOf(shaft.frame, 0, 0, -shaft.thickness / 2)).sub(new Vector3(...pin.pivot));
  for (const t of [12, 14, 16, 18, 20, 24, 28, 30, 32, 34, 36]) {
    for (const joint of moves) {
      const turn = motions.find((m) => m.group === joint.name);
      if (turn && turn.kind !== "slide") {
        joint.group.quaternion.setFromAxisAngle(new Vector3(...joint.axis).normalize(), angleAt(turn, t) * Math.PI / 180);
      }
    }
    pin.group.position.set(...pin.pivot).addScaledVector(new Vector3(...pin.axis).normalize(), slideAt(visitor, t));
    near(wrist.group.localToWorld(socket.clone()).distanceTo(pin.group.localToWorld(base.clone())), 0, 1e-6);
    near(angleAt(cams, t), 0);
  }
  near(angleAt(cams, 38), 72);
  near(slideAt(visitor, 38), slideAt(visitor, 0));
});

test("every motion names a group that a part of its ship really carries, so none moves nothing", () => {
  const groups = (list: { pieces: (o?: { detail?: number }) => Parameters<typeof meshOf>[0] }[]) => new Set(list.flatMap((p) => meshOf(p.pieces({ detail: 0.3 })).moves.map((g) => g.name)));
  const sails = new Set(FOLD_SLOTS.flatMap((slot) => meshOf(slot.pieces()).moves.map((g) => g.name)));
  const chutes = new Set(meshOf(kaminariChute("ring", "stowed").pieces()).moves.map((group) => group.name));
  const have: Record<string, Set<string>> = { "fleet-parasol": groups(PARASOL_MODULES.filter((p) => p.slot.startsWith("parasol-fin-"))), "fleet-kyotori": groups(KYOTORI_PARTS.filter((p) => p.id.startsWith("s-wings") || p.id.includes("-bay") || p.id === "s-core" || p.id === "s-visitors")), "fleet-emiake": sails, "fleet-kaminari": chutes, "fleet-ship-01": groups(hanabusa()), "fleet-ship-03": groups(miyamoto()), "fleet-ship-ariake": groups(miyamoto()) };
  have["fleet-docking"] = groups([{ pieces: berthArm }]);
  have["fleet-02"] = groups([{ pieces: dockPieces }]);
  have["fleet-02-original"] = new Set(have["fleet-02"]);
  have["fleet-romaryu"] = new Set();
  for (const key of ["a", "b", "c"] as const) {
    const ship = { a: "fleet-kaminari", b: "fleet-emiake", c: "fleet-romaryu" }[key];
    for (const group of moveGroups(berthSlot(key).pieces())) have[ship].add(group.name);
  }
  const visitors = {
    "fleet-ship-01": "starship@starship",
    "fleet-ship-03": "dragon@dragon-ventral",
    "fleet-ship-ariake": "dragon@dragon-ventral",
    "fleet-02": "dragon@starboard-26",
    "fleet-02-original": "dragon@starboard-26",
  };
  for (const [ship, spec] of Object.entries(visitors)) {
    for (const group of moveGroups(dockedCraft(ship, spec))) have[ship].add(group.name);
  }
  for (const m of MOTIONS) assert.ok(have[m.ship]?.has(m.group), `${m.ship}: ${m.group}`);
});

test("Emiake's gores lie along the hull at rest and swing out when the arrays are open", () => {
  const radius = (pieces: ReturnType<(typeof FOLD_SLOTS)[number]["pieces"]>) => pieces.flatMap((p) => (p.kind === "plate" && p.thickness === 0.4 ? [p.frame.v] : []));
  const centre = FOLD_SLOTS.find((slot) => slot.slot === "fin-centre")!.pieces();
  const centreOpen = SAIL_DEPLOYED_SLOTS.find((slot) => slot.slot === "fin-centre")!.pieces();
  const port = FOLD_SLOTS.find((slot) => slot.slot === "fin-port")!.pieces();
  const portOpen = SAIL_DEPLOYED_SLOTS.find((slot) => slot.slot === "fin-port")!.pieces();
  assert.ok(radius(centre).every((v) => Math.abs(v[2]) < 1e-6), "the centre wing stands up at rest");
  assert.ok(radius(centreOpen).some((v) => Math.abs(v[2]) > 0.5));
  assert.ok(radius(port).every((v) => Math.abs(v[0]) < 1e-6), "the port wing sticks out at rest");
  assert.ok(radius(portOpen).some((v) => v[0] < -0.5));
  assert.deepEqual(
    ["fin-port", "fin-centre", "fin-starboard"].map((id) => FOLD_SLOTS.find((slot) => slot.slot === id)!.at[0]),
    [-48, 0, 48],
  );
  assert.equal(new Set(meshOf(port).moves.map((g) => g.name)).has("fan-port-0"), true);
  assert.equal(meshOf(portOpen).moves.length, 0);
});

test("the Motion choice: still unless asked for, ten times on request, never under reduced motion", () => {
  assert.equal(motionWanted(null, false), false);
  assert.equal(motionWanted("off", false), false);
  assert.equal(motionWanted("on", false), true);
  assert.equal(motionWanted("fast", false), true);
  assert.equal(motionWanted("on", true), false);
  assert.equal(motionWanted("fast", true), false);
  assert.equal(motionSpeed("fast"), 10);
  assert.equal(motionSpeed("on"), 1);
  assert.equal(motionsOf("starship").length, 0);
  assert.equal(motionNote("starship"), "");
});
