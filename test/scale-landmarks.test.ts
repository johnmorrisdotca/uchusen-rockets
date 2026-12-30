// The to-scale lineup stands three famous things beside the rockets, at heights taken from a source, drawn as the things they are.
import assert from "node:assert/strict";
import * as landmarks from "@johnmorrisdotca/tatemono-towers";
import { test } from "vitest";
import { isListed } from "../demo/listed.ts";
import { COMPARES, lineupSvg } from "../src/build/index.ts";
import { englishName, japaneseName, shortName } from "../src/build/lineupNames.ts";
import { ROCKETS } from "../src/index.ts";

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
  // drawn at 3 pixels a metre, but the 330 m tower at 600 pixels high
  for (const id of items) assert.match(picture.svg, new RegExp(`<g data-compare="${id}" transform="translate\\([\\d.]+ [\\d.]+\\) scale\\(${id === "tower" ? "1\\.1" : "0\\.66667"}\\)">`));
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
  const items = ["starship:v3", "fleet-ship-03:miyamoto", "iss:iss", "h3:22s", "tower", "jet"];
  const picture = lineupSvg({ items, unit: 1, labels: true, pose: "stand", lang: "ja" });
  assert.deepEqual(picture.items.map((item) => item.label), ["スターシップ V3", "ISV 宮本（みやもと）、SPX-452", "国際宇宙ステーション", "H3-22S", "エッフェル塔、330 m", "747-400、19.4 m"]);
  assert.ok(!picture.svg.includes("\u200b"));
  assert.match(picture.svg, /aria-label="同じ縮尺で並べた図：/);
});

test("in the painted look a black part has a light edge under it, and no other look adds one", () => {
  const painted = lineupSvg({ items: ["starship:v3"], unit: 2, look: "painted" }).svg;
  assert.ok(painted.indexOf('<path data-rim=""') > 0 && painted.indexOf('<path data-rim=""') < painted.indexOf('fill="url(#tile)"'));
  assert.ok(!lineupSvg({ items: ["starship:v3"], unit: 2 }).svg.includes("data-rim"));
});

test("a filled frame is as high as asked, the tallest thing fills it, and the ground is near its foot", () => {
  for (const [width, height, head] of [[718, 500, 0], [328, 340, 44]]) {
    const picture = lineupSvg({ items: ["starship:v3", "tower", "person"], unit: 3.4, ruler: true, labels: true, landmarks, fill: { width, height, head } });
    assert.equal(picture.height, height);
    assert.ok(picture.width >= width);
    assert.ok(picture.unit * 330 > height - head - 110, `the tower is ${picture.unit * 330} of ${height} pixels`);
    assert.ok(picture.unit * 330 < height - head - 26);
  }
});

test("in a filled frame the fleet stands beside the row, so the tallest thing keeps the height", () => {
  const items = ["tower", "fleet-ship-01:hanabusa"];
  const beside = lineupSvg({ items, unit: 3.4, ruler: true, labels: true, landmarks, real: true, fill: { width: 700, height: 500 } });
  assert.equal(beside.height, 500);
  // under the row the band would leave the tower under half of that
  assert.ok(beside.unit * 330 > 300, `the tower is ${beside.unit * 330} of 500 pixels`);
  assert.match(beside.svg, /<g transform="translate\([\d.]+ [\d.]+\)">/);
});

test("any landmark in the package's list stands in a lineup, named and sized by the package", () => {
  for (const one of landmarks.LANDMARKS) {
    const picture = lineupSvg({ items: [`landmark:${one.id}`], unit: 1, landmarks });
    assert.deepEqual(picture.items, [{ key: `landmark:${one.id}`, height: one.height, label: `${one.name.en}, ${one.height.toLocaleString("en-US")} m` }]);
  }
  // each stays small, however tall it is
  for (const one of landmarks.LANDMARKS) assert.ok(lineupSvg({ items: [`landmark:${one.id}`], unit: 1, ruler: false, labels: false, landmarks }).svg.length < 500_000, one.id);
  assert.deepEqual(lineupSvg({ items: ["landmark:nothing"], unit: 1, landmarks }).items, []);
  assert.deepEqual(lineupSvg({ items: ["landmark:eiffel-tower"], unit: 1 }).items, []);
});

test("under the chart a long name is two short parts, and the item keeps the whole one", () => {
  const under = (key: string, ja = false) => shortName(key, (ja ? japaneseName : englishName)(key, listed.find(([one]) => one === key)![1]), ja);
  assert.equal(under("starship:v1-flight1"), "Starship Block 1\nfirst flight");
  assert.equal(under("falcon-9:block-5-dragon-2"), "Falcon 9 Block 5\nwith Dragon 2");
  assert.equal(under("droneship:jacklyn"), "Drone ship\nJacklyn");
  assert.equal(under("starship:v1-flight1", true), "スター\u200bシップ V1\n初飛行");
  const picture = lineupSvg({ items: ["starship:v1-flight1"], unit: 2, labels: true });
  assert.ok(picture.svg.includes(">first flight</tspan>"));
  assert.ok(!picture.svg.includes(">(Ship"));
});

test("in a narrow frame the labels take turns on two levels, so that a mix fits it without scrolling", () => {
  // the first view of the demo, and one with the tallest tower
  const first = ["starship:v3", "saturn-v:saturn-v", "falcon-heavy:falcon-heavy", "liberty", "tower", "person"];
  const items = ["starship:v3", "saturn-v:saturn-v", "landmark:burj-khalifa", "tower", "liberty", "person"];
  for (const [mix, lang] of [[first, "en"], [first, "ja"], [items, "en"], [items, "ja"]] as const) {
    const picture = lineupSvg({ items: [...mix], unit: 3.4, ruler: true, labels: true, landmarks, lang, fill: { width: 326, height: 314 } });
    assert.equal(picture.width, 326);
    assert.equal(picture.height, 314);
    const under = [...picture.svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" text-anchor="middle" font-size="11"/g)];
    assert.equal(under.length, mix.length);
    assert.equal(new Set(under.map((found) => found[2])).size, 2);
    for (const found of under) assert.ok(Number(found[1]) > 0 && Number(found[1]) < 326);
  }
  // a wide frame keeps them on one level
  const wide = lineupSvg({ items, unit: 3.4, ruler: true, labels: true, landmarks, fill: { width: 716, height: 498 } });
  assert.equal(wide.width, 716);
  assert.equal(new Set([...wide.svg.matchAll(/<text x="[\d.]+" y="([\d.]+)" text-anchor="middle" font-size="11"/g)].map((found) => found[1])).size, 1);
});

const listed = Object.values(ROCKETS).filter((rocket) => isListed(rocket.id)).flatMap((rocket) => rocket.variants.map((variant) => [`${rocket.id}:${variant.id}`, variant.name] as const));

test("a label says what the craft is where the variant's own name does not", () => {
  const picture = lineupSvg({ items: ["starship:v1-flight1", "droneship:jacklyn", "roadster:first-generation"], unit: 1, labels: true });
  assert.deepEqual(picture.items.map((item) => item.label), ["Starship Block 1, first flight (Ship 24, Booster 7)", "Drone ship Jacklyn", "Roadster, first generation, the one in space"]);
  for (const [key, name] of listed) if (key.startsWith("starship:")) assert.match(englishName(key, name), /^Starship /);
});

test("every SPX ship's form and every spacecraft has Japanese", () => {
  // what is left in Latin letters is a ship's own name, a maker's designation or an abbreviation
  const left = listed.filter(([key]) => key.startsWith("fleet-")).map(([key, name]) => japaneseName(key, name).replace(/Kyotori|ISV|SPX|ATC/g, "")).filter((label) => /[a-z]{2}/i.test(label));
  assert.deepEqual(left, []);
  for (const key of ["hubble:hubble", "voyager:voyager", "jwst:jwst", "soyuz-ms:soyuz-ms", "lunar-module:lunar-module", "sputnik-1:sputnik-1"]) {
    const name = listed.find(([one]) => one === key)![1];
    assert.notEqual(japaneseName(key, name), name, key);
  }
});

test("the only listed names that stay the same in Japanese are designations", () => {
  const same = listed.filter(([key, name]) => !key.startsWith("fleet-") && japaneseName(key, name) === name).map(([, name]) => name);
  assert.deepEqual(same, ["H3-22S", "H3-24L", "N1", "H-IIA 202", "H-IIB", "LVM3", "PSLV-XL", "LAGEOS-1"]);
});
