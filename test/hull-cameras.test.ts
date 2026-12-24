// The cameras on the hull: every rocket, orbiter and lander has some, each stands clear of the skin of the part it is fixed to, and a known one says where it is told of.
import assert from "node:assert/strict";
import { test } from "vitest";
import { build } from "../src/build/index.ts";
import { aboard, HULL_CAMERAS, hullCameras } from "../src/data/hullCameras.ts";
import { flightOf, ROCKETS, SOURCES } from "../src/index.ts";
import { radiusAt } from "../src/model/pieces.ts";

const CARRIERS = Object.values(ROCKETS).flatMap((rocket) => rocket.variants.filter(({ tags }) => !rocket.id.startsWith("fleet-") && rocket.id !== "launch-tower" && (["launch-vehicle", "shuttle", "lander"] as const).some((kind) => tags.includes(kind))).map(({ id }) => [rocket.id, id] as const));

test("every rocket, orbiter and lander has a camera that looks down and one that looks up or out", () => {
  assert.ok(CARRIERS.length > 60);
  for (const [rocket, variant] of CARRIERS) {
    const looks = hullCameras(rocket, variant).map(({ look }) => look.pitch);
    assert.ok(looks.some((pitch) => pitch <= -50) && looks.some((pitch) => pitch > -50), `${rocket}/${variant}`);
  }
});

test("each list belongs to a rocket or to one of its variants", () => {
  for (const key of Object.keys(HULL_CAMERAS)) {
    const [rocket, variant] = key.split("/");
    assert.ok(ROCKETS[rocket] && (!variant || ROCKETS[rocket].variants.some(({ id }) => id === variant)), key);
  }
});

test("a camera is on a part of its craft, outside its hull, and named in two languages", () => {
  for (const rocket of Object.values(ROCKETS))
    for (const { id: variant } of rocket.variants) {
      const cameras = hullCameras(rocket.id, variant);
      if (!cameras.length) continue;
      const { parts } = build({ rocket: rocket.id, variant });
      assert.equal(new Set(cameras.map(({ id }) => id)).size, cameras.length, `${rocket.id}/${variant}`);
      for (const camera of cameras) {
        const where = `${rocket.id}/${variant} ${camera.id}`;
        const part = parts.find(({ slot }) => slot === camera.slot);
        assert.ok(part, where);
        const { height, skin, off } = camera.place;
        assert.ok(height >= 0 && height <= (part.reach?.max[1] ?? part.bounds.max[1]), where);
        const hull = Math.max(0, ...part.pieces.map((piece) => (piece.kind === "lathe" && piece.body && !piece.at ? radiusAt(piece.profile, height) : 0)));
        if (off > 0) assert.ok(skin + off > hull, `${where}: ${skin + off} against ${hull}`);
        assert.ok(camera.name.en && /[^\x20-\x7e]/.test(camera.name.ja), where);
      }
    }
});

test("a known camera has a source and a fact, a chosen one has neither", () => {
  for (const [key, cameras] of Object.entries(HULL_CAMERAS))
    for (const { basis, fact, id, sources } of cameras) {
      assert.equal(Boolean(sources?.length && fact?.en && fact.ja), basis === "known", `${key} ${id}`);
      for (const source of sources ?? []) assert.ok(Object.hasOwn(SOURCES, source), source);
    }
});

test("every rocket that is launched has a camera with some of the rocket in its picture", () => {
  for (const [rocket, variant] of CARRIERS) if (flightOf(rocket, variant)) assert.ok(hullCameras(rocket, variant).some(({ away }) => !away), `${rocket}/${variant}`);
  // along the hull there is always the hull
  for (const [key, cameras] of Object.entries(HULL_CAMERAS)) for (const { id, look, away } of cameras) if (Math.abs(look.pitch) > 80) assert.equal(away, undefined, `${key} ${id}`);
});

test("a camera's place and view in the metres of its part", () => {
  const camera = { ...hullCameras("falcon-9", "block-5")[0], place: { height: 40, angle: 90, skin: 2, off: 1 } };
  const near = (a: readonly number[], b: readonly number[]) => assert.ok(
    a.every((n, i) => Math.abs(n - b[i]) < 1e-9),
    `${a} against ${b}`,
  );
  const down = aboard({ ...camera, look: { pitch: -90, turn: 0 }, up: "out" }, -4.8);
  near(down.from, [3, 35.2, 0]);
  near(down.to, [3, 25.2, 0]);
  near(down.up, [1, 0, 0]);
  const round = aboard({ ...camera, look: { pitch: 0, turn: 90 }, up: "nose" });
  near(round.to, [3, 40, -10]);
  near(round.up, [0, 1, 0]);
});
