// The to-scale lineup stands three famous things beside the rockets, at heights taken from a source, drawn as the things they are.
import assert from "node:assert/strict";
import * as landmarks from "@johnmorrisdotca/tatemono-towers";
import { test } from "vitest";
import { COMPARES, lineupSvg } from "../src/build/index.ts";

test("the Statue of Liberty, a 747 and the Eiffel Tower stand at sourced heights", () => {
  assert.equal(COMPARES.liberty.height, 93);
  assert.equal(COMPARES.jet.height, 19.4);
  assert.equal(COMPARES.tower.height, 330);
  const picture = lineupSvg({ items: ["person", "jet", "liberty", "tower"], unit: 1, labels: true });
  assert.deepEqual(picture.items.map((item) => item.height), [1.8, 19.4, 93, 330]);
  assert.ok(picture.svg.includes("Statue of Liberty, 93 m"));
  assert.ok(picture.svg.includes("A 747-400, 19.4 m"));
  assert.ok(picture.svg.includes("The Eiffel Tower, 330 m"));
});

const room = (id: string) => {
  const drawn = landmarks.svgGroupOf(id, { x: 0, y: 0, unit: 3, detail: "light" });
  return (drawn.left + drawn.right) / 3;
};

test("the person and the landmarks are Tatemono Towers' drawings, each given the room its drawing takes", () => {
  const items = ["tower", "liberty", "building", "person"];
  const picture = lineupSvg({ items, unit: 2, ruler: false, labels: false, landmarks });
  for (const id of items) assert.match(picture.svg, new RegExp(`<g data-compare="${id}" transform="translate\\([\\d.]+ [\\d.]+\\) scale\\(0\\.66667\\)">`));
  // the statue with its fort and the tower's feet are wider than a narrow cell; the building and the person take one of 96 pixels
  const cells = [room("eiffel-tower") * 2 + 28, room("statue-of-liberty") * 2 + 28, 96, 96];
  assert.ok(Math.abs(picture.width - (16 + cells.reduce((sum, cell) => sum + cell, 0))) < 0.2);
  assert.equal(Math.round(room("statue-of-liberty")), COMPARES.liberty.width);
  assert.equal(Math.round(room("eiffel-tower")), COMPARES.tower.width);
});

test("without Tatemono Towers each is a mark at its height, never a shape standing in for it", () => {
  const picture = lineupSvg({ items: ["tower", "liberty", "building", "person"], unit: 2, ruler: false, labels: false });
  assert.equal(picture.svg.match(/<path data-compare="\w+" d="M[\d.]+ [\d.]+v-[\d.]+m-5 0h10"/g)?.length, 4);
  assert.ok(!picture.svg.includes("<rect"));
  assert.ok(picture.svg.includes("v-660m"));
});

test("the 747 is drawn here: its tail at the 747-400's 19.4 m, no longer than the aeroplane, with no lettering", () => {
  const picture = lineupSvg({ items: ["jet"], unit: 1, ruler: false, labels: false });
  const jet = picture.svg.slice(picture.svg.indexOf('<g data-compare="jet"'));
  const heights = [...jet.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((point) => -Number(point[2]));
  assert.equal(Math.max(...heights), 19.4);
  assert.ok(COMPARES.jet.width > 64 && COMPARES.jet.width < 70.7);
  assert.ok(!jet.includes("<text"));
});

test("in a frame too narrow for the row, the tallest thing keeps half the frame's height and the row scrolls", () => {
  const picture = lineupSvg({ items: ["saturn-v:saturn-v", "tower", "liberty", "jet", "building", "person"], unit: 3.4, fit: { width: 310, height: 526 }, ruler: true, labels: true, landmarks });
  assert.ok(picture.unit * 330 >= 526 / 2, `the tower is ${picture.unit * 330} pixels`);
  assert.ok(picture.height <= 526 && picture.width > 310);
});

test("in Japanese the comparisons and the named craft are labelled in Japanese, and a craft with no Japanese name keeps its own", () => {
  const items = ["starship:v3", "fleet-ship-03:miyamoto", "iss:iss", "vostok-k:vostok-k", "tower", "jet"];
  const picture = lineupSvg({ items, unit: 1, labels: true, pose: "stand", lang: "ja" });
  assert.deepEqual(picture.items.map((item) => item.label), ["スターシップ V3", "ISV 宮本（みやもと）、SPX-452", "国際宇宙ステーション", "Vostok-K", "エッフェル塔、330 m", "747-400、19.4 m"]);
  assert.ok(!picture.svg.includes("\u200b"));
  assert.match(picture.svg, /aria-label="同じ縮尺：/);
});

test("in the painted look a black part has a light edge under it, and no other look adds one", () => {
  const painted = lineupSvg({ items: ["starship:v3"], unit: 2, look: "painted" }).svg;
  assert.ok(painted.indexOf('<path data-rim=""') > 0 && painted.indexOf('<path data-rim=""') < painted.indexOf('fill="url(#tile)"'));
  assert.ok(!lineupSvg({ items: ["starship:v3"], unit: 2 }).svg.includes("data-rim"));
});
