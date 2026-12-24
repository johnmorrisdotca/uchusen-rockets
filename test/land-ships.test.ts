// A stage that lands by hand on each of its ships: the deck that is judged is the one that is drawn, its feet stand on it or do not, the computer brings it down there, and a landing that is lost ends as that ship lets it.
import { strict as assert } from "node:assert";
import { Raycaster, Vector3 } from "three";
import { beforeAll, describe, test } from "vitest";
import type { FlightPath } from "../src/flightpath/types.ts";
import { variantOf } from "../src/index.ts";
import { scarOf, type Wreck, wreckAt, wreckOf } from "../src/land/crash.ts";
import { advance, begin, comesDown, type Fly, type Help, type Input } from "../src/land/fly.ts";
import { scoreOf } from "../src/land/judge.ts";
import { type Deck, landingOf, shipsOf } from "../src/land/landings.ts";
import { BURNS, DOWN, newGlennWay } from "../src/land/newglenn.ts";
import { clearance, type Field, fieldOf, onDeck, onShip, restOf, wallAt } from "../src/land/places.ts";
import { loadWay } from "../src/land/way.ts";
import { sayAt } from "../src/land/words.ts";
import { Wardrobe } from "../src/replay/craft.ts";
import { turned } from "../src/replay/place.ts";
import { droneShip } from "../src/replay/site.ts";
import type { Rocket } from "../src/replay/vehicles.ts";

const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);
const HELPS = { both: { upright: true, power: true }, none: { upright: false, power: false } } as const satisfies Record<string, Help>;
const SHIPS = ["falcon-9", "new-glenn"].flatMap((landing) => shipsOf(landing).map((ship) => ({ landing, ship })));

test("a landing that ends on a deck has ships to choose from, and a tower has none", () => {
  assert.deepEqual([shipsOf("falcon-9"), shipsOf("new-glenn")], [["ocisly", "jrti", "asog", "jrti-2015"], ["jacklyn"]]);
  assert.deepEqual([shipsOf("super-heavy"), shipsOf("starship"), shipsOf("no-such-landing")], [[], [], []]);
  assert.deepEqual(landingOf("falcon-9", "ocisly"), { ...landingOf("falcon-9") }, "the first is the one without a choice");
});

test("New Glenn starts in a steady fall, and its landing burn takes as long as the published times say", async () => {
  const landing = landingOf("new-glenn");
  const field = fieldOf(landing, (await loadWay(landing, "jacklyn"))[0], [1, 0]);
  let fly = begin(field, newGlennWay());
  const next = advance(field, fly, { steer: [0, 0], power: 0 }, HELPS.none);
  // the air holds it a little harder than the Earth pulls, because it gets thicker on the way down
  near((next.velocity[1] - fly.velocity[1]) * 60, 1.5, 1.5);
  while (!fly.touch) fly = advance(field, fly, { steer: [0, 0], power: 0 }, HELPS.both);
  near(fly.burned, DOWN - BURNS, 2, "the burn");
  near(fly.n / 60, landing.from, 2, "the whole way down");
});

describe.each(SHIPS)("$landing on $ship", ({ landing: id, ship }) => {
  const landing = landingOf(id, ship);
  const stands = landing.stands as Deck;
  const { clear, deck, ends, hull, foot, house } = stands;
  const [first, last] = [clear[0]![0], clear.at(-1)![0]];
  let path: FlightPath;
  let rocket: Rocket;
  let field: Field;
  let start: Fly;
  beforeAll(async () => {
    [path, rocket] = await loadWay(landing, ship);
    field = fieldOf(landing, path, [1, 0]);
    start = begin(field, path);
  });
  /** Lets it go in a state, upright and slow but for what is given, until it touches something. */
  function dropped(x: number, z: number, given: Partial<Fly> = {}): { fly: Fly; before: Fly } {
    let fly: Fly = { ...start, position: [x, restOf(field) + ends[1] + ends[0] + 1, z], velocity: [0, -1, 0], lean: [0, 0], swing: [0, 0], mass: landing.empty.value! + 4_000, ...given };
    let before = fly;
    while (!fly.touch) [before, fly] = [fly, advance(field, fly, { steer: [0, 0], power: fly.power }, HELPS.none)];
    return { fly, before };
  }
  const lost = (...from: Parameters<typeof dropped>): { wreck: Wreck; loss: string; result: string; fly: Fly } => {
    const { fly, before } = dropped(...from);
    const { loss, result } = scoreOf(fly.touch!, landing);
    assert.ok(loss, result);
    const { height: tall, radius } = rocket[landing.craft];
    return { wreck: wreckOf(field, before, fly, loss, { tall, radius }), loss, result, fly };
  };
  /** Every number of it is one: a hull that is pushed out of a wall must not be thrown away by it. */
  const calm = (wreck: Wreck, what: string): void => {
    for (const { at, speed } of wreck.chunks) assert.ok([...at, ...speed].every(Number.isFinite) && Math.hypot(at[0], at[2]) < 140 && at[1] < 90 && Math.hypot(...speed) < 60, `${what}: ${at} at ${speed}`);
  };

  test("the deck that is judged is the deck that is drawn, and so is what stands at its ends", () => {
    assert.equal(rocket.lands!.deck, deck);
    const drawn = droneShip(new Wardrobe(4, false), rocket.lands!);
    drawn.updateMatrixWorld(true);
    const over = (x: number, z: number): number => new Raycaster(new Vector3(x, 60, z), new Vector3(0, -1, 0)).intersectObject(drawn, true)[0]?.point.y ?? -10;
    const sizes = variantOf("droneship", ship)!.facts.sizes!;
    near(hull[1] - hull[0], sizes["Hull length"]!.value!, 0.01);
    for (let i = 0; i + 1 < clear.length; i++) {
      const [[a, p], [b, q]] = [clear[i]!, clear[i + 1]!];
      if (b - a < 1) continue;
      const [x, z] = [(a + b) / 2, (p + q) / 2];
      for (const side of [1, -1]) {
        // the rail at its edge stands a little over the deck
        near(over(x, side * (z - 0.9)), deck, 0.45, `inside the edge at ${x}`);
        assert.ok(onDeck(field, x, side * (z - 0.9)) && !onDeck(field, x, side * (z + 0.6)), `the edge at ${x}`);
        assert.deepEqual(wallAt(field, x, side * (z - 0.9)), [0, 0]);
      }
    }
    for (const x of [hull[0] + 0.5, hull[1] - 0.5]) assert.ok(over(x, 0) > 0 && onShip(field, x, 0) && !onDeck(field, x, 0), "the ship goes on behind the walls");
    for (const x of [hull[0] - 2, hull[1] + 2]) assert.ok(over(x, 0) < 0 && !onShip(field, x, 0));
    for (const [end, x] of [first, last].entries()) {
      const way = end ? 1 : -1;
      const tops = Array.from({ length: 60 }, (_, i) => over(x + way * (0.1 + (i % 6) * 0.55), (Math.floor(i / 6) - 4.5) * 2.9) - deck);
      assert.ok(Math.max(...tops) > 1 && Math.max(...tops) < ends[end]! + 0.2, `${Math.max(...tops)} m stand at ${x}, not ${ends[end]}`);
      const [high, behind] = wallAt(field, x + way * 2, 3);
      assert.equal(high, ends[end]);
      near(behind, way * 2, 1e-9);
      // all the way to the end of the hull, half of what is drawn across the ship is no higher than the wall, but for the rails and the edge of a roof
      for (let at = x + way; Math.abs(at) < Math.abs(hull[end]!) - 1; at += way * 1.5) {
        const across = Array.from({ length: 21 }, (_, i) => over(at, ((i - 10) * hull[2]) / 11) - deck).sort((a, b) => a - b);
        assert.ok(across[10]! < wallAt(field, at, 3)[0] + 2, `${across[10]} m stand at ${at}, not ${wallAt(field, at, 3)[0]}`);
      }
    }
    if (house) near(over((house[0] + house[1]) / 2 + 1, 13), deck + house[2], 0.2, "the roof of the house");
  });

  test("it stands wherever its feet are on the free deck, and nowhere else", () => {
    // its feet are turned as the real stage stood
    const reach = Math.max(...field.feet.map(([east]) => east));
    const wide = Math.max(...field.feet.map(([, south]) => south));
    assert.ok(reach <= foot && wide <= foot);
    const half = Math.max(...clear.map(([, one]) => one));
    for (const side of [1, -1]) {
      assert.equal(dropped(0, side * (half - wide - 0.3)).fly.touch!.on, "deck", "just inside the edge");
      assert.equal(dropped(0, side * (half - wide + 0.3)).fly.touch!.on, "edge", "a foot over it");
      assert.equal(dropped(0, side * (Math.max(half, hull[2]) + 1)).fly.touch!.on, "sea", "beside it");
    }
    for (const [x, high] of [[first, ends[0]], [last, ends[1]]] as const) {
      const way = Math.sign(x);
      assert.equal(dropped(x - way * (reach + 0.3), 0).fly.touch!.on, "deck", "just before the end");
      const on = dropped(x - way * (reach - 0.3), 0).fly;
      assert.equal(on.touch!.on, "struck", "a foot on what stands there");
      near(clearance(field, on), high, 0.2, "it touches it at its top");
    }
    assert.equal(dropped(hull[1] + foot + 2, 0).fly.touch!.on, "sea", "past the bow");
    if (house) {
      const on = dropped((house[0] + house[1]) / 2, 0, { position: [(house[0] + house[1]) / 2, restOf(field) + house[2] + 2, 0] }).fly;
      assert.equal(on.touch!.on, "struck", "on the house");
      near(clearance(field, on), house[2], 0.2, "on its roof, not inside it");
    }
  });

  test("the computer's own landing comes down inside the free deck", () => {
    let fly = start;
    let input: Input = { steer: [0, 0], power: 0 };
    for (let i = 0; !fly.touch; i++) {
      if (i % 12 === 0) {
        const most = Math.max(4, Math.min(60, clearance(field, fly) / 8));
        input = { steer: comesDown(field, fly).map((one) => Math.max(-1, Math.min(1, -one / most))) as unknown as Input["steer"], power: 0 };
      }
      fly = advance(field, fly, input, HELPS.both);
    }
    const { result, total } = scoreOf(fly.touch, landing);
    assert.equal(result, "landed", JSON.stringify(fly.touch));
    assert.ok(total >= 85, `${total}`);
    const [x, , z] = fly.position;
    for (const [east, south] of field.feet) for (const by of [1, 1.3]) assert.ok(onDeck(field, x + east * by, z + south * by), "with room to spare");
    near(fly.position[1], restOf(field), 0.3);
  });

  test("too fast: it breaks and burns on that deck, and the mark lies on it", () => {
    const { wreck, loss } = lost(2, 1, { position: [2, 60, 1], velocity: [1, -20, 0] });
    assert.equal(loss, "too-fast");
    wreckAt(wreck, 12);
    calm(wreck, loss);
    assert.equal(wreck.chunks.length, 3);
    assert.equal(scarOf(wreck)!.at[1], deck);
  });

  test("tipped along the ship it falls on what stands at the end, and breaks there", () => {
    for (const way of [1, -1]) {
      const { wreck, loss } = lost(0, 0, { position: [way * 4, 24, 0], velocity: [way, -2, 0], lean: [0.21 * way, 0.01], power: 0.4 });
      assert.equal(loss, "tipped");
      wreckAt(wreck, 10);
      calm(wreck, loss);
      assert.ok(wreck.chunks.length > 1 && wreck.fire, "it breaks and burns");
      assert.equal(scarOf(wreck)!.at[1], deck, "the mark is on the deck, not in the air or under it");
    }
  });

  test("over the side: it tips into the sea", () => {
    const { wreck, loss } = lost(3, 0, { position: [3, restOf(field) + 1, Math.max(...clear.map(([, half]) => half)) - foot * 0.6], velocity: [0, -1, 0.5] });
    assert.equal(loss, "edge");
    wreckAt(wreck, 14);
    calm(wreck, loss);
    assert.ok(wreck.bursts.some(({ kind }) => kind === "water"), JSON.stringify(wreck.bursts));
    for (const { at } of wreck.chunks) assert.ok(at[1] < deck, `${at}`);
  });

  test("on what stands at an end: softly it topples off, and fast it breaks there", () => {
    for (const x of [first - 2, last + 2]) {
      const soft = lost(x, 1);
      assert.deepEqual([soft.loss, sayAt("en", "deck", soft.result as "struck")], ["struck", "Lost: it hit the equipment at the end of the deck"]);
      assert.equal(soft.wreck.chunks.length, 1, "whole at the touchdown");
      wreckAt(soft.wreck, 14);
      calm(soft.wreck, "softly");
      const fast = lost(x, 1, { velocity: [0, -40, 0] });
      assert.equal(fast.loss, "struck");
      wreckAt(fast.wreck, 2);
      assert.ok(fast.wreck.chunks.length > 1 && fast.wreck.fire, "it breaks at once");
      wreckAt(fast.wreck, 12);
      calm(fast.wreck, "fast");
    }
  });

  test.runIf(house)("on the roof of a house it does not stay standing", () => {
    const x = (house![0] + house![1]) / 2;
    const { wreck, loss } = lost(x, 0, { position: [x, restOf(field) + house![2] + 1, 0] });
    assert.equal(loss, "struck");
    assert.ok(wreck.legs.some(({ broken }) => broken) && wreck.legs.some(({ broken }) => !broken));
    wreckAt(wreck, 14);
    calm(wreck, "on the roof");
    assert.ok(turned(wreck.chunks[0]!.turn, [0, 1, 0])[1] < 0.5, "it has fallen over");
  });

  test("beside the ship it is missed, and without propellant that is what is said", () => {
    const missed = lost(0, 60, { velocity: [1, -30, 0] });
    assert.deepEqual([missed.loss, missed.result], ["missed", "missed"]);
    wreckAt(missed.wreck, 6);
    calm(missed.wreck, "missed");
    assert.ok(missed.wreck.bursts.some(({ kind }) => kind === "water"));
    const dry = lost(2, 1, { position: [2, 60, 1], velocity: [1, -30, 0], mass: landing.empty.value! });
    assert.deepEqual([dry.loss, dry.result], ["too-fast", "dry"]);
  });
});
