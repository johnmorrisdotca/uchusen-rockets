// The words of the two marks on a landing's picture do not touch each other.
import { strict as assert } from "node:assert";
import { describe, test } from "vitest";
import { apart } from "../src/land/marks.ts";

/** Which side the word of where it comes down goes to, or "" where it stays over or under its mark. */
const side = (at: readonly [number, number] | null, frame: readonly [number, number] | null, low = false): string => {
  const names = new Set(low ? ["low"] : []);
  const classList = { contains: (name: string) => names.has(name), toggle: (name: string, on: boolean) => (on ? names.add(name) : names.delete(name)) };
  apart({ classList } as unknown as HTMLElement, at, frame, 800);
  return ["left", "right"].filter((name) => names.has(name)).join();
};

describe("the words of the two marks", () => {
  test("near the foot of the picture both would be over their marks: one goes to the side away from the frame", () => {
    assert.equal(side([400, 390], [410, 388], true), "left");
    assert.equal(side([400, 390], [390, 388], true), "right");
    assert.equal(side([400, 390], [500, 388], true), "", "far enough apart");
  });

  test("where the frame's word would touch the one under the other mark, and nowhere else", () => {
    assert.equal(side([400, 200], [410, 262]), "left");
    assert.equal(side([400, 200], [410, 205]), "", "one over and one under");
  });

  test("it stays on the picture, and is where it was when a mark is hidden", () => {
    assert.equal(side([24, 390], [40, 388], true), "right");
    assert.equal(side([776, 390], [760, 388], true), "left");
    assert.equal(side([400, 390], null, true), "");
    assert.equal(side(null, [400, 390]), "");
  });
});
