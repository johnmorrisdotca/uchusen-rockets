import assert from "node:assert/strict";
import { test } from "vitest";
import { hasLaunchStack, isSpacecraft } from "../demo/craftKind.ts";
import { familiesOf, filterCraft, parseLayout, pickerCatalogue, pickerKind, pickerKinds } from "../demo/pickerModel.ts";
import { craftBudget, drawingBudget, kindOf } from "../demo/shipPicker.ts";

test("layout is the one attribute: card, browser and grid", () => {
  assert.equal(parseLayout("browser"), "browser");
  assert.equal(parseLayout("card"), "card");
  assert.equal(parseLayout("strip"), "card");
  assert.equal(parseLayout("grid"), "grid");
  assert.equal(parseLayout(null), "browser");
  assert.equal(parseLayout("shelf"), "browser");
});

test("the catalogue lists a craft once, with its kind and a fact", () => {
  const rows = pickerCatalogue();
  assert.equal(new Set(rows.map((row) => row.rocket)).size, rows.length);
  const starship = rows.find((row) => row.rocket === "starship");
  assert.equal(starship?.kind, "rocket");
  assert.equal(starship?.family, "spacex");
  assert.match(starship?.fact ?? "", /m/);
  assert.equal(pickerKind("iss"), "station");
  assert.equal(pickerKind("fleet-kaminari"), "fleet");
  assert.equal(rows.some((row) => row.rocket === "fleet-02"), false);
});

test("search, kind and family narrow the same list", () => {
  const rows = pickerCatalogue();
  const saturn = filterCraft(rows, { kind: "rocket", family: "nasa", search: "saturn" });
  assert.deepEqual(saturn.map((row) => row.rocket), ["saturn-v", "saturn-ib"]);
  assert.equal(filterCraft(rows, { kind: "fleet", family: "all", search: "no-such-craft" }).length, 0);
  assert.ok(familiesOf(rows, "fleet").includes("fleet"));
  assert.equal(familiesOf(rows, "fleet").includes("spacex"), false);
});

test("a probe, a telescope and a crewed craft are spacecraft, in the ship picker and on the compare page, and a launcher or a station is not", () => {
  const rows = pickerCatalogue();
  for (const id of ["voyager", "juno", "jwst", "roman", "parker-solar-probe", "hubble", "dragon", "gemini", "mercury", "lunar-module", "apollo-soyuz", "cassini", "galileo", "pioneer", "new-horizons", "europa-clipper", "viking-lander", "starlink", "lageos", "sputnik-1", "explorer-1", "vanguard-1", "agena", "freedom-7", "orion", "starliner", "soyuz-ms", "progress-ms", "htv", "htv-x", "atv", "cygnus", "dream-chaser", "shenzhou", "tianzhou", "x-37b", "buran", "surveyor", "luna-9", "lunokhod-1", "change-5", "vikram", "slim", "blue-moon-mark-1", "starship-hls"]) {
    assert.equal(pickerKind(id), "craft", id);
    assert.equal(kindOf(id), "craft", id);
    assert.equal(rows.find((row) => row.rocket === id)?.kind, "craft", id);
  }
  for (const id of ["saturn-v", "starship", "falcon-9", "soyuz", "jupiter-c"]) assert.equal(kindOf(id), "rocket", id);
  assert.equal(pickerKind("iss"), "station");
  assert.equal(kindOf("iss"), "station");
  assert.equal(pickerKind("skylab"), "station");
  assert.equal(kindOf("skylab"), "station");
  assert.equal(pickerKind("mir"), "station");
  assert.equal(kindOf("mir"), "station");
  assert.equal(pickerKind("tiangong-1"), "station");
  assert.equal(kindOf("tiangong-1"), "station");
  assert.deepEqual(pickerKinds(), ["rocket", "craft", "station", "fleet"]);
  // the Real rockets column holds no spacecraft
  assert.equal(filterCraft(rows, { kind: "rocket", family: "all", search: "" }).some((row) => isSpacecraft(row.rocket)), false);
  assert.deepEqual(filterCraft(rows, { kind: "craft", family: "nasa", search: "" }).map((row) => row.rocket).sort(), ["agena", "apollo-soyuz", "cassini", "europa-clipper", "explorer-1", "freedom-7", "galileo", "gemini", "hubble", "juno", "jwst", "lageos", "lunar-module", "mercury", "new-horizons", "orion", "parker-solar-probe", "pioneer", "roman", "surveyor", "viking-lander", "voyager"]);
  assert.ok(familiesOf(rows, "craft").includes("nasa"));
  assert.ok(familiesOf(rows, "craft").includes("spacex"), "Dragon");
  assert.ok(familiesOf(rows, "craft").includes("china"), "Shenzhou");
  assert.equal(familiesOf(rows, "craft").includes("rocket-lab"), false);
});

test("only a craft with a launch stack that leaves it offers Launch stack and In space", () => {
  assert.equal(hasLaunchStack("starship", "v3"), true);
  assert.equal(hasLaunchStack("saturn-v", "saturn-v"), true);
  assert.equal(hasLaunchStack("space-shuttle", "stack"), true);
  assert.equal(hasLaunchStack("falcon-9", "block-5"), true);
  for (const [rocket, variant] of [["jwst", "jwst"], ["juno", "juno"], ["voyager", "voyager"], ["parker-solar-probe", "parker-solar-probe"], ["hubble", "hubble"], ["iss", "iss"], ["dragon", "dragon-2"], ["nowhere", "none"]] as const) assert.equal(hasLaunchStack(rocket, variant), false, rocket);
});

test("each page can limit the browser to its own models", () => {
  const choices = [{ rocket: "space-shuttle", variant: "stack" }, { rocket: "saturn-v", variant: "saturn-v" }];
  assert.deepEqual(pickerCatalogue(choices).map(({ rocket, variant }) => ({ rocket, variant })), choices);
});

test("the drawing limit takes account of triangles, textures and time", () => {
  const light = { triangles: 20_000, textures: 0, line: false };
  const heavy = { triangles: 1_000_000, textures: 10, line: false };
  const costs = [light, heavy];
  const full = drawingBudget(costs, 8192, 16);
  assert.equal(full.heaviest, 1);
  assert.equal(full.memory, craftBudget());
  assert.ok(drawingBudget(costs, 2048, 16).limit < full.limit);
  assert.ok(drawingBudget(costs, 8192, 128).limit < full.limit);
  const simpler = drawingBudget([light, { ...heavy, line: true }], 8192, 16);
  assert.ok(simpler.limit > full.limit);
  assert.equal(simpler.heaviest, 0);
  assert.equal(drawingBudget([{ ...light, line: true }], 8192, 16).heaviest, -1);
});
