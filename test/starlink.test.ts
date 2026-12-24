// Starlink F9-1 and F9-2: the filing's bus, arrays and debris-software mass. A size the filing does not give stays blank.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import { build } from "../src/build/index.ts";
import { check, PLANNED_ROCKETS, ROCKETS, variantOf } from "../src/index.ts";

const bus = (id: string) => variantOf("starlink", id);

test("F9-1 is one array and F9-2 is two, from the filing, and the thickness and the whole height stay blank", () => {
  const v15 = bus("f9-1");
  const mini = bus("f9-2");
  assert.ok(v15 && mini);
  assert.equal(v15.facts.sizes?.["Bus length"]?.value, 2.8);
  assert.equal(v15.facts.sizes?.["Bus width"]?.value, 1.3);
  assert.equal(v15.facts.sizes?.["Solar array length"]?.value, 8.1);
  assert.equal(v15.facts.sizes?.["Solar array width"]?.value, 2.8);
  assert.equal(v15.facts.more.arrays?.value, 1);
  assert.equal(v15.facts.more.mass?.value, 303);
  assert.equal(v15.facts.more.thickness?.value, null);
  assert.equal(v15.facts.height.value, null);
  assert.equal(v15.facts.diameter.value, null);
  assert.equal(mini.facts.sizes?.["Bus length"]?.value, 4.1);
  assert.equal(mini.facts.sizes?.["Bus width"]?.value, 2.7);
  assert.equal(mini.facts.sizes?.["Solar array length"]?.value, 12.8);
  assert.equal(mini.facts.sizes?.["Solar array width"]?.value, 4.1);
  assert.equal(mini.facts.more.arrays?.value, 2);
  assert.equal(mini.facts.more.mass?.value, 800);
  assert.equal(mini.facts.more.thickness?.value, null);
  assert.equal(ROCKETS.starlink.maker, "spacex");
  assert.equal(ROCKETS.starlink.country.value, "US");
  assert.equal(PLANNED_ROCKETS.some((rocket) => rocket.id === "starlink"), false);
});

test("the drawing is the filing's plates, one wing or two, and the code-made mesh stays small", () => {
  const v15 = build({ rocket: "starlink", variant: "f9-1" });
  const mini = build({ rocket: "starlink", variant: "f9-2" });
  const span = (built: ReturnType<typeof build>) => built.boundsOf("together").max[0] - built.boundsOf("together").min[0];
  const tall = (built: ReturnType<typeof build>) => built.boundsOf("together").max[1] - built.boundsOf("together").min[1];
  assert.ok(Math.abs(span(v15) - (1.3 + 8.1)) < 0.02);
  assert.ok(Math.abs(tall(v15) - 2.8) < 0.02);
  assert.equal(v15.parts[0]?.pieces.filter((piece) => piece.kind === "plate" && piece.material === "solar").length, 1);
  assert.ok(Math.abs(span(mini) - (2.7 + 12.8 * 2)) < 0.02);
  assert.ok(Math.abs(tall(mini) - 4.1) < 0.02);
  assert.equal(mini.parts[0]?.pieces.filter((piece) => piece.kind === "plate" && piece.material === "solar").length, 2);
  for (const built of [v15, mini]) {
    assert.equal(built.parts[0]?.record.painted?.file, `starlink-${built.report.variant?.id}-craft.glb`);
    assert.ok(built.svg({ look: "line" }).startsWith("<svg"));
    assert.ok(built.svg({ look: "painted" }).startsWith("<svg"));
    assert.ok(built.glb().bytes.length < 600 * 1024);
    assert.equal(built.flamesOf("together").length, 0);
  }
});

test("V3's wings are the filing's, its bus is said to be an estimate, and each form has its own credited painted file", () => {
  for (const [id, span] of [["v3", 3.5 + 2 * (1.1 + 20.2)], ["v3-stowed", 3.5]] as const) {
    const v3 = bus(id);
    assert.ok(v3);
    assert.equal(v3.facts.sizes?.["Solar array length"]?.value, 20.2);
    assert.equal(v3.facts.sizes?.["Solar array width"]?.value, 6.36);
    for (const size of ["Bus length", "Bus width", "Bus thickness"]) assert.equal(v3.facts.sizes?.[size]?.estimate, true);
    assert.match(v3.note ?? "", /no drawing/);
    const built = build({ rocket: "starlink", variant: id });
    assert.ok(Math.abs(built.boundsOf("together").max[0] - built.boundsOf("together").min[0] - span) < 0.05);
    assert.deepEqual(check({ rocket: "starlink", variant: id }).credits.map((credit) => [credit.creator, credit.licence]), [["William Jacobs", "MIT"]]);
    assert.ok(built.svg({ look: "line" }).startsWith("<svg"));
    assert.ok(built.glb().bytes.length < 600 * 1024);
  }
  assert.match(readFileSync("NOTICE.md", "utf8"), /Copyright \(c\) 2026 William Jacobs/);
});
