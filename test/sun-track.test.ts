import assert from "node:assert/strict";
import { test } from "vitest";
import { slewAngle, trackAngle, trackTilt } from "../src/model/fleet/sunTrack.ts";
import { turnedVector } from "../src/model/moves.ts";
import type { Vec3 } from "../src/model/pieces.ts";

const near = (got: number, want: number) => assert.ok(Math.abs(got - want) < 0.05, `${got} against ${want}`);

test("a face about the ship's vertical turns toward the sun", () => {
  const up: [number, number, number] = [0, 1, 0];
  const ahead: [number, number, number] = [0, 0, 1];
  near(trackAngle(ahead, up, ahead), 0);
  near(trackAngle([1, 0, 0], up, ahead), 90);
  near(trackAngle([-1, 0, 0], up, ahead), -90);
  assert.ok(Math.abs(Math.abs(trackAngle([0, 0, -1], up, ahead)) - 180) < 0.05);
  near(trackAngle(up, up, ahead), 0);
  near(trackAngle([0, 0, 1], up, [1, 0, 0]), -90);
  near(trackAngle([1, 0, 0], up, [1, 0, 0]), 0);
});

test("the two joints point the panel normal at the Sun from above or below its rotary axis", () => {
  const axis: Vec3 = [0, 1, 0];
  const face: Vec3 = [0, 0, 1];
  const tiltAxis: Vec3 = [-1, 0, 0];
  const positions: Vec3[] = [[1, 2, -3], [0, 1, 0], [-2, -3, 1]];
  for (const sun of positions) {
    const tilt = turnedVector(face, tiltAxis, trackTilt(sun, axis));
    const aimed = turnedVector(tilt, axis, trackAngle(sun, axis, face));
    const length = Math.hypot(...sun);
    for (let i = 0; i < 3; i++) near(aimed[i], sun[i] / length);
  }
});

test("an array moves at most 20 degrees a second and follows the shorter arc", () => {
  near(slewAngle(0, 90, 250), 5);
  near(slewAngle(179, -170, 250), -176);
  near(slewAngle(-179, 170, 250), 176);
  near(slewAngle(5, 6, 250), 6);
  near(slewAngle(5, 90, 0), 5);
});
