// A finished hull stays put. The drones stay outside it, apart from each other, and each one holds still on a spot.
import assert from "node:assert/strict";
import { test } from "vitest";
import { inspectAt, inspectionLayout } from "../src/inspect.ts";
import { DRONE_SIZE } from "../src/model/fleet/drone/size.ts";
import type { HullBox } from "../src/swarm.ts";

const hull: HullBox = { min: [-4, -60, -4], max: [4, 60, 4] };

const clearance = (where: readonly [number, number, number], box: HullBox): number =>
  Math.hypot(...where.map((value, axis) => Math.max(0, box.min[axis] - value, value - box.max[axis])));

const apart = (age: number, count: number, box = hull): number => {
  const places = Array.from({ length: count }, (_, index) => inspectAt(index, count, age, box).where);
  let nearest = Infinity;
  for (let i = 0; i < places.length; i += 1) {
    for (let j = i + 1; j < places.length; j += 1) {
      const a = places[i];
      const b = places[j];
      if (!a || !b) continue;
      nearest = Math.min(nearest, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
    }
  }
  return nearest;
};

test("a drone stays outside the hull and moves, then holds on one spot", () => {
  const flying = inspectAt(0, 8, 1, hull);
  const later = inspectAt(0, 8, 2.2, hull);
  assert.equal(flying.paused, false);
  assert.ok(clearance(flying.where, hull) > 1);
  assert.ok(Math.hypot(later.where[0] - flying.where[0], later.where[1] - flying.where[1], later.where[2] - flying.where[2]) > 1);
  let held = inspectAt(0, 8, 0, hull);
  for (let age = 0; age < 20 && !held.paused; age += 0.25) held = inspectAt(0, 8, age, hull);
  assert.equal(held.paused, true);
  const still = inspectAt(0, 8, 12.4, hull);
  assert.equal(still.paused, true);
  assert.deepEqual(still.where, inspectAt(0, 8, 12.8, hull).where);
  assert.ok(Math.hypot(still.part[0] - still.where[0], still.part[2] - still.where[2]) > 1);
});

test("a hundred drones keep apart", () => {
  assert.ok(apart(1, 100) > 2);
  assert.ok(apart(6, 100) > 2);
  assert.ok(apart(1, 1) === Infinity);
  assert.equal(inspectAt(0, 1, 0.4, hull).paused, false);
});

test("the drone leaves its lighted spot smoothly and stops at a new one", () => {
  const held = inspectAt(3, 10, 11, hull);
  assert.ok(held.paused);
  assert.deepEqual(held, inspectAt(3, 10, 11.5, hull));
  const leaving = inspectAt(3, 10, 12, hull);
  assert.equal(leaving.paused, false);
  assert.ok(Math.hypot(...held.where.map((value, axis) => value - leaving.where[axis])) < 0.1);
  const next = inspectAt(3, 10, 25, hull);
  assert.ok(next.paused);
  assert.notDeepEqual(held.part, next.part);
  assert.deepEqual(next, inspectAt(3, 10, 12.5, hull, 2));
});

test("a full flight fits around both a tall ship and a flat one", () => {
  const flat: HullBox = { min: [-60, 0, -2], max: [60, 3, 2] };
  const radius = Math.hypot(...DRONE_SIZE.max.map((value, axis) => value - DRONE_SIZE.min[axis])) / 2;
  for (const box of [hull, flat]) {
    for (const count of [1, 100]) {
      const { size, scale } = inspectionLayout(box, count);
      for (const age of [0, 0.65, 4, 11, 13.5, 14]) {
        assert.ok(apart(age, count, box) > 2 * scale);
        for (let i = 0; i < count; i++) {
          const { where, part, paused } = inspectAt(i, count, age, box);
          assert.ok(clearance(where, box) >= radius * scale - 1e-9);
          const distance = Math.hypot(where[0] - part[0], where[2] - part[2]);
          assert.ok(distance >= size * 0.119 && distance <= size * 0.281);
          if (paused) assert.ok(distance < size * 0.121);
          assert.ok(part[1] >= box.min[1] && part[1] <= box.max[1]);
          assert.ok(Math.abs(Math.abs(part[0]) - box.max[0]) < 1e-6 || Math.abs(Math.abs(part[2]) - box.max[2]) < 1e-6);
        }
      }
    }
  }
});
