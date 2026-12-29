import assert from "node:assert/strict";
import { test } from "vitest";
import { build, lineupSvg } from "../src/build/index.ts";
import { orthographic } from "../src/draw/svg.ts";
import { advanceSpin, arrangements, initialPose, litPieces, placedCamera, readPose, screenMove, type Stage, writePoses } from "../src/element/placement.ts";
import { VIEWS } from "../src/framing.ts";
import { dockMenu } from "../src/model/fleet/docked.ts";
import type { Piece } from "../src/model/pieces.ts";

test("the running lights keep the position lights but drop the floods", () => {
  const pieces: Piece[] = [
    { kind: "lathe", material: "steel", segs: 8, profile: [[0, 0], [1, 1]] },
    { kind: "lathe", material: "nav-red", segs: 8, profile: [[0, 0], [1, 1]] },
    { kind: "lathe", material: "flood", segs: 8, profile: [[0, 0], [1, 1]] },
  ];
  const pose = initialPose();
  assert.equal(litPieces(pieces, pose), pieces);
  pose.lights = "running";
  assert.deepEqual(litPieces(pieces, pose), pieces.slice(0, 2));
  pose.lights = "off";
  assert.deepEqual(litPieces(pieces, pose), pieces.slice(0, 1));
});

test("a link keeps the order, including a craft left at home and a port left empty", () => {
  const first = initialPose();
  const second = initialPose();
  second.at = [14.2, -1, 5];
  second.turn = [15, 30, -45];
  second.look = "thick";
  second.lights = "running";
  second.docked = "";
  second.spin = "long";
  second.speed = 0.5;
  const link = writePoses([first, second, initialPose()]);
  assert.ok(link);
  const rows = link.split(";");
  assert.equal(rows.length, 2);
  assert.deepEqual(readPose(rows[0], "starship"), first);
  assert.deepEqual(readPose(rows[1], "fleet-ship-01"), second);
  assert.equal(writePoses([first]), null);
  assert.equal(writePoses([]), null);
});

test("bad numbers, unknown choices and visitors at the wrong port cannot enter a scene", () => {
  for (const raw of ["", "1~2", "1~2~3~NaN~0~0", "1~2~3~4~5~Infinity", "1e20~0~0~0~0~0"]) {
    assert.deepEqual(readPose(raw, "starship"), initialPose());
  }
  const port = dockMenu("fleet-ship-01")[0];
  const visitor = `${port.craft[0].id}@${port.id}`;
  const pose = readPose(`0~0~0~0~0~0~other~3~other~bad~unknown@port,${visitor}`, "fleet-ship-01");
  assert.deepEqual(pose, { ...initialPose(), docked: visitor });
});

test("a spin keeps the centre fixed and turns about the tilted craft's own axis or the upright axis", () => {
  const cam = orthographic({ az: 0, el: 0 }, 2, 0, 0);
  const pose = initialPose();
  pose.turn = [0, 0, 90];
  pose.at = [2, 3, 0];
  pose.spin = "long";
  pose.speed = 2;
  const still = initialPose();
  assert.equal(advanceSpin([still], 1), false);
  assert.equal(advanceSpin([still, pose], 3.75), true);
  assert.equal(pose.phase, 90);
  assert.equal(still.phase, 0);
  const long = placedCamera(cam, [0, 5, 0], pose, "starship");
  const middle = cam.project([2, 8, 0]);
  assert.deepEqual(long.project([0, 5, 0]), middle);
  assert.ok(Math.abs(long.project([0, 6, 0])[0] - middle[0]) > 1.9);
  pose.spin = "upright";
  const upright = placedCamera(cam, [0, 5, 0], pose, "starship");
  assert.ok(Math.abs(upright.project([0, 6, 0])[0] - middle[0]) < 0.001);
  assert.equal(readPose(writePoses([pose]) ?? "", "starship").phase, 0);
});

test("a screen move follows the camera even when the view is tipped", () => {
  const angle = VIEWS["three-quarter"];
  const cam = orthographic(angle, 4, 0, 0);
  const move = screenMove(angle, 4);
  const [x, y] = cam.project(move(16, -8));
  assert.ok(Math.abs(x - 16) < 0.001);
  assert.ok(Math.abs(y + 8) < 0.001);
});

test("only an interactive drawing marks the craft, and moving the second leaves the first alone", () => {
  const beside = [{ rocket: "saturn-v" }];
  const description = { rocket: "starship" };
  const plain = build(description, { beside }).svg();
  assert.ok(!plain.includes("data-craft"));
  const stage: Stage = { poses: [initialPose(), initialPose()], project: [] };
  arrangements.set(beside, stage);
  const built = build(description, { beside });
  const before = built.svg();
  stage.poses[1].at = [7, 0, 0];
  stage.poses[1].look = "painted";
  const after = built.svg();
  const first = (svg: string) => svg.match(/<g data-craft="0">.*?<\/g>/g);
  assert.ok(first(before)?.length);
  assert.deepEqual(first(before), first(after));
  assert.notEqual(before, after);
  assert.equal(build(description, { beside: [...beside] }).svg(), plain);
});

test("the fleet lineup uses each ship's own position and look", () => {
  const items = ["fleet-ship-01", "fleet-ship-03"];
  const stage: Stage = { poses: [initialPose(), initialPose()], project: [] };
  arrangements.set(items, stage);
  const draw = () => lineupSvg({ items, unit: 1, pose: "stand", filter: "fleet" }).svg;
  const before = draw();
  stage.poses[1].turn[2] = 45;
  stage.poses[1].look = "line";
  const after = draw();
  assert.ok(before.includes('data-craft="0"'));
  assert.ok(after.includes('data-craft="1"'));
  assert.notEqual(before, after);
  assert.equal(stage.project.length, 2);
});
