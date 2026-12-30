import assert from "node:assert/strict";
import { LANDMARKS } from "@johnmorrisdotca/tatemono-towers";
import { test } from "vitest";
import { comparisons } from "../demo/compare-show.ts";
import { lineupSvg } from "../src/build/lineup.ts";
import { ROCKETS } from "../src/rockets.ts";

const shows = comparisons(LANDMARKS);

test("five comparisons include the five tallest landmarks and a person", () => {
  assert.deepEqual(shows.map(({ id }) => id), ["rockets", "towers", "fleet", "landmarks", "person"]);
  const [pair, towers, , landmarks, person] = shows;
  assert.deepEqual(pair.keys, ["starship:v3", "saturn-v:saturn-v"]);
  assert.deepEqual(towers.keys, [...LANDMARKS.slice(-5).reverse().map(({ id }) => `landmark:${id}`), "person"]);
  assert.deepEqual(comparisons([...LANDMARKS].reverse())[1], towers);
  assert.deepEqual(landmarks.keys, [...pair.keys, "falcon-heavy:falcon-heavy", "liberty", "tower", "person"]);
  assert.deepEqual(person.keys, ["person", "building", "jet", "starship:v3"]);
  assert.equal(comparisons([]).some(({ id }) => id === "towers"), false);
});

test("the fleet has one complete form of each ship and fits a phone's height", () => {
  const items = shows[2].keys;
  const ships = ["fleet-ship-01", "fleet-kyotori", "fleet-parasol", "fleet-ship-03", "fleet-ship-ariake", "fleet-kaminari", "fleet-emiake", "fleet-romaryu"];
  assert.deepEqual(items, ships.map((id) => `${id}:${ROCKETS[id].defaultVariant}`));
  const picture = lineupSvg({ items, unit: 3.4, fill: { width: 326, height: 314, head: 90 }, clouds: true });
  assert.equal(picture.height, 314);
  assert.ok(picture.unit > 0.02);
  assert.deepEqual(picture.items.map(({ key }) => key), items);
  assert.equal(picture.real.length, 0);
  assert.match(picture.svg, /<g data-clouds=/);
});
