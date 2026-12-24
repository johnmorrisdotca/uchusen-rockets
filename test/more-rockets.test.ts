// The rockets added together in one release: each stands at its sourced whole, has its sourced engines and fits together.
import assert from "node:assert/strict";
import { test } from "vitest";
import { build } from "../src/build/index.ts";
import { check, variantOf } from "../src/index.ts";

/** Rocket, variant, the whole as drawn, how far that may be from the sourced whole, and the bells of each slot. */
const WHOLES: readonly (readonly [string, string, number, Readonly<Record<string, number>>])[] = [
  ["saturn-ib", "skylab", 0.05, { "first-stage": 8, "second-stage": 1 }],
  ["new-shepard", "new-shepard", 0.01, { "first-stage": 1 }],
  ["atlas-lv-3b", "mercury", 0.01, { "booster-section": 2, "first-stage": 1 }],
  ["soyuz", "soyuz-fg", 0.01, { "first-stage": 4, "booster-1": 4, "third-stage": 1 }],
  ["proton", "breeze-m", 0.03, { "first-stage": 6, "second-stage": 4, "third-stage": 1, "fourth-stage": 1 }],
  ["energia", "energia", 0.01, { "first-stage": 4, "booster-1": 4, "booster-4": 4 }],
  ["long-march-2f", "cz-2f", 0.01, { "first-stage": 4, "booster-1": 1, "booster-4": 1, "second-stage": 1 }],
  ["h2a", "202", 0.01, { "first-stage": 1, "srb-left": 1, "second-stage": 1 }],
  ["h2b", "h2b", 0.01, { "first-stage": 2, "srb-left": 1, "srb-far": 1, "second-stage": 1 }],
  ["delta-ii", "7925-95", 0.01, { "first-stage": 1, "booster-1": 1, "booster-9": 1, "second-stage": 1, "third-stage": 1 }],
  ["lvm3", "lvm3", 0.01, { "first-stage": 2, "srb-left": 1, "second-stage": 1 }],
  ["pslv", "xl", 0.01, { "first-stage": 1, "booster-1": 1, "booster-6": 1, "second-stage": 1, "third-stage": 1, "fourth-stage": 2 }],
  ["vega-c", "vega-c", 0.01, { "first-stage": 1, "second-stage": 1, "third-stage": 1, "fourth-stage": 1 }],
  ["antares", "230", 0.01, { "first-stage": 2, "second-stage": 1 }],
  ["firefly-alpha", "alpha", 0.01, { "first-stage": 4, "second-stage": 1 }],
  ["pegasus", "pegasus-xl", 0.01, { "first-stage": 1, "second-stage": 1, "third-stage": 1 }],
  ["neutron", "neutron", 0.01, { "first-stage": 9, "second-stage": 1 }],
  ["long-march-3b", "3b-e", 0.01, { "first-stage": 4, "booster-1": 1, "booster-4": 1, "second-stage": 1, "third-stage": 2 }],
  ["vostok-k", "vostok-k", 0.01, { "first-stage": 4, "booster-1": 4, "booster-4": 4, "third-stage": 1 }],
];

test("each added rocket fits together, stands at its sourced whole and has its sourced engines", () => {
  for (const [rocket, variant, off, engines] of WHOLES) {
    const report = check({ rocket, variant });
    assert.ok(report.ok && !report.custom, `${rocket}: ${report.issues.map((issue) => issue.message).join(" ")}`);
    const height = variantOf(rocket, variant)?.facts.height.value;
    assert.ok(typeof height === "number" && Math.abs((report.size?.height ?? 0) - height) <= off, `${rocket} ${variant}: ${report.size?.height} against ${height}`);
    const built = build({ rocket, variant });
    for (const [slot, count] of Object.entries(engines)) {
      const pieces = built.parts.find((part) => part.slot === slot)?.pieces ?? [];
      assert.equal(pieces.filter((piece) => piece.kind === "lathe" && piece.material === "bell").length, count, `${rocket} ${slot}`);
    }
    for (const { part } of report.parts) assert.ok(part.painted, `${part.id} has a painted model`);
  }
});
