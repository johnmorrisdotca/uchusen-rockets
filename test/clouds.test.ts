import assert from "node:assert/strict";
import * as landmarks from "@johnmorrisdotca/tatemono-towers";
import { test } from "vitest";
import { cloudPlaces } from "../src/build/clouds.ts";
import { lineupSvg } from "../src/build/lineup.ts";
import { UchusenLineup } from "../src/element.ts";

test("clouds use the ruler's metres at any scale and stop at the top of the view", () => {
  for (const unit of [0.25, 0.5, 2]) {
    const sky = unit * 2000;
    const places = cloudPlaces(640, sky, unit);
    assert.deepEqual(places, cloudPlaces(640, sky, unit));
    assert.ok(places.every(({ distant, x, y }) => !distant && x > 0 && x < 640 && y >= 0));
    assert.deepEqual(places.map(({ y }) => (sky - y) / unit), [600, 650, 785, 1040, 1320, 1710, 1990]);
    assert.equal(cloudPlaces(640, 600 * unit, unit)[0].y, 0);
    const towers = cloudPlaces(640, 830 * unit, unit);
    assert.equal(towers.length, 3);
    assert.equal(new Set(towers.map((place) => place.shape)).size, 3);
    assert.equal(new Set(towers.map((place) => place.width)).size, 3);
    assert.ok(towers.some((place) => place.front && place.strength < 0.5));
    assert.ok(towers.some((place) => !place.front && place.strength === 1));
  }
});

test("foreground mist crosses the tower and stays behind a fleet without one", () => {
  const tower = cloudPlaces(720, 420, 0.5, 370);
  const mist = tower.find((place) => place.front);
  assert.ok(mist && Math.abs(mist.x - 370) < mist.width / 4);
  const fleet = cloudPlaces(720, 420, 0.5, null);
  assert.equal(fleet.length, tower.length);
  assert.ok(fleet.every((place) => !place.front));
});

test("a short view has small distant clouds in the sky", () => {
  for (const top of [1.8, 30, 124.4, 599]) {
    const places = cloudPlaces(320, 240, 240 / top);
    assert.equal(places.length, 3);
    assert.ok(places.every(({ distant, front, width, y }) => distant && !front && width < 80 && y > 0 && y < 120));
  }
});

test("clouds bracket the drawings without changing the fit", () => {
  assert.ok(UchusenLineup.observedAttributes.includes("clouds"));
  for (const items of [["person"], ["landmark:burj-khalifa", "person"]]) {
    const options = { items, unit: 2, landmarks, fill: { width: 600, height: 480 } };
    const { svg: clear, ...fit } = lineupSvg(options);
    const { svg, ...cloudy } = lineupSvg({ ...options, clouds: true });
    assert.deepEqual(fit, cloudy);
    assert.equal(svg, lineupSvg({ ...options, clouds: true }).svg);
    assert.doesNotMatch(clear, /data-clouds/);
    const layer = svg.indexOf("<g data-clouds=");
    assert.ok(layer > 0 && layer < svg.indexOf(">0</text>") && layer < svg.indexOf("data-compare="));
    const front = svg.indexOf('data-clouds="front"');
    if (items.length > 1) {
      assert.ok(front > svg.lastIndexOf("data-compare="));
      assert.match(svg.slice(front), /pointer-events="none"/);
    } else assert.equal(front, -1);
    assert.ok(svg.length - clear.length < 30000);
    assert.doesNotMatch(svg, /<filter|filter="url/);
    assert.match(svg, /--uchusen-cloud-opacity/);
    assert.match(svg, /prefers-reduced-motion: no-preference/);
  }
  const hostile = '"><script>alert(1)</script>';
  assert.ok(!lineupSvg({ items: ["person"], unit: 1, clouds: hostile as unknown as boolean }).svg.includes(hostile));
});
