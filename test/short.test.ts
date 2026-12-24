// The short missions without a page: every one is flown step by step from its own start, and each of its levels can be reached and missed.
import { strict as assert } from "node:assert";
import { afterEach, beforeEach, describe, test, vi } from "vitest";
import { SOURCES } from "../src/data/sources.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { craftAt } from "../src/flightpath/state.ts";
import { advance as land, begin as startOf, comesDown, type Fly as LandFly, type Input as LandInput, needed, wanted } from "../src/land/fly.ts";
import { scoreOf as landScore } from "../src/land/judge.ts";
import type { Landing } from "../src/land/landings.ts";
import { awayFromTower, clearance, type Field, fieldOf, restOf } from "../src/land/places.ts";
import type { GivenLaunch } from "../src/launch/element.ts";
import { advance, begin, type Fly, groundSpeed, type Help, heightOf, type Launch, launchOf, orbitOf, secondsOf } from "../src/launch/fly.ts";
import { wishAt } from "../src/launch/guide.ts";
import { adviceAt, busyAt, scoreOf } from "../src/launch/judge.ts";
import { launchFrom } from "../src/launch/live.ts";
import { LAUNCH_ROCKETS } from "../src/launch/rockets.ts";
import { bestLevel, keepLevel } from "../src/short/kept.ts";
import { type Bars, type Levels, levelOf, type Measure } from "../src/short/levels.ts";
import { MISSIONS, missionOf, type ShortMission } from "../src/short/missions.ts";
import { barsText, lengthText, levelText, MISSION_WORDS, measureText, measuresOf, valueText, WORDS } from "../src/short/words.ts";

const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);
const clamp = (x: number): number => Math.max(-1, Math.min(1, x));

async function fieldFor({ land: given }: { land: { landing: Landing; load(): Promise<readonly [Parameters<typeof fieldOf>[1], unknown]> } }): Promise<readonly [Field, LandFly]> {
  const [path] = await given.load();
  const { landing } = given;
  const field = fieldOf(landing, path, landing.stands.kind === "tower" ? awayFromTower(path) : [1, 0]);
  return [field, startOf(field, path)];
}
type Hand = (field: Field, fly: LandFly) => LandInput;
const IDLE: Hand = () => ({ steer: [0, 0], power: 0 });
/** Steers to where it is to come down, and takes the sideways speed off at the end. */
const STEERS: Hand = (field, fly) => {
  const aim = clearance(field, fly) < 60 && field.landing.stands.kind === "deck" ? [0, 1].map((i) => clamp(-0.5 * fly.velocity[2 * i]! - 0.12 * fly.position[2 * i]!)) : comesDown(field, fly).map((off) => clamp(-off / 20));
  return { steer: aim as [number, number], power: 0 };
};
/** Near the deck it only stops the slide, wherever that is. */
const STOPS: Hand = (field, fly) => (clearance(field, fly) < 150 ? { steer: [0, 1].map((i) => clamp(-0.1 * fly.velocity[2 * i]!)) as [number, number], power: 0 } : STEERS(field, fly));
/** Steers, and lights the engine late, as the reader has to who saves propellant. */
const late = (): Hand => {
  let lit = false;
  return (field, fly) => {
    lit ||= needed(field, fly) > 0.86;
    return { ...STEERS(field, fly), power: lit && fly.velocity[1] < 0 ? wanted(field, fly) : 0 };
  };
};
function down([field, start]: readonly [Field, LandFly], hand: Hand, power = true): { safe: boolean; values: Bars } {
  let fly = start;
  let input = hand(field, fly);
  for (let i = 0; i < 200 * 60 && !fly.touch; i++) {
    if (i % 6 === 0) input = hand(field, fly);
    fly = land(field, fly, input, { upright: true, power });
  }
  const { speed, side, distance, tilt, left } = fly.touch!;
  return { safe: landScore(fly.touch!, field.landing).loss === null, values: { speed, side, distance, tilt, left } };
}

const [ROCKET] = LAUNCH_ROCKETS;
const REAL = await loadFlightPath(ROCKET.flight);
const STOOD = craftAt(REAL, "stack", 0);
const WHOLE: Launch = launchOf(ROCKET, { latitude: STOOD.latitude, longitude: STOOD.longitude, height: STOOD.height }, REAL.shipOnStack);
const launchFor = ({ from, stops }: GivenLaunch): Launch => (from ? launchFrom(WHOLE, REAL, from) : { ...WHOLE, stops });
/** Flies up on the computer's lean, and turns the engine off once the lowest point is this high. Full power until then. */
function up(launch: Launch, help: Help, cut: number, each: (fly: Fly) => void = () => undefined): { safe: boolean; values: Bars; fly: Fly } {
  let fly = begin(launch);
  let wish = wishAt(launch, fly);
  while (!fly.end && fly.n < 60_000) {
    fly = advance(launch, fly, { tilt: 0, power: orbitOf(fly).low >= cut ? 0 : 1, drop: fly.stage === 1 && fly.left[0] <= 0 }, help, wish);
    if (fly.n % 6 === 0) wish = wishAt(launch, fly);
    each(fly);
  }
  return { safe: fly.end === "orbit", values: scoreOf(launch, fly).values, fly };
}
const BOTH: Help = { tilt: true, power: true };
const LEAN: Help = { tilt: true, power: false };

describe("the levels", () => {
  const levels: Levels = [{}, { distance: 10 }, { distance: 3, left: 500 }];
  test("each counts only with the ones under it, and a lost craft has none", () => {
    const at = (values: Bars, safe = true) => levelOf(levels, safe, values);
    assert.deepEqual([at({ distance: 30, left: 900 }), at({ distance: 10, left: 900 }), at({ distance: 3, left: 499 }), at({ distance: 3, left: 500 }), at({ distance: 0, left: 900 }, false)], [1, 2, 2, 3, 0]);
    assert.equal(at({ left: 900 }), 1, "what was not measured is not met");
  });
});

describe("the missions", () => {
  test("there are twelve, each with its words in both languages and a source that is in the list", () => {
    assert.equal(MISSIONS.length, 12);
    assert.equal(new Set(MISSIONS.map(({ id }) => id)).size, 12);
    for (const { id, sources, date } of MISSIONS) {
      for (const source of sources) assert.ok(Object.hasOwn(SOURCES, source), source);
      assert.match(date, /^20\d\d-\d\d-\d\d$/);
      for (const language of ["en", "ja"] as const) for (const text of Object.values(MISSION_WORDS[language][id])) assert.ok(text.length > 1, id);
    }
    assert.deepEqual([missionOf("flip").id, missionOf("nothing").id, missionOf(null).id], ["flip", "jacklyn", "jacklyn"]);
  });

  test("each says roughly how long it takes, three minutes at most", () => {
    for (const mission of MISSIONS) assert.match(lengthText(mission, "en"), /^about ([3-5]0 s|[1-3] min)$/, mission.id);
    assert.deepEqual([lengthText({ seconds: 32 }, "ja"), lengthText({ seconds: 165 }, "ja")], ["約30秒", "約3分"]);
  });

  test("a level never allows more than the one under it", () => {
    for (const { id, levels } of MISSIONS as readonly ShortMission[]) {
      for (const [i, bars] of levels.entries()) {
        for (const [key, bar] of Object.entries(bars) as [Measure, number][]) {
          const under = levels.slice(0, i).flatMap((one) => one[key] ?? []);
          for (const before of under) assert.ok(key === "left" ? bar > before : bar < before, `${id} ${key}`);
        }
      }
      assert.ok(Object.keys(levels[1]).length > 0 && Object.keys(levels[2]).length > 0, id);
    }
  });

  test("only the bullseye compares its level with the real landing, at the distance that its source gives", () => {
    for (const language of ["en", "ja"] as const) {
      const real = WORDS[language]["real-bar"];
      assert.deepEqual((MISSIONS as readonly ShortMission[]).filter((one) => ([1, 2, 3] as const).some((level) => barsText(one, level, language).includes(real))).map(({ id }) => id), ["bullseye"]);
    }
    assert.equal(barsText(missionOf("bullseye"), 3, "en"), "within 1.3 m of the centre, as close as the real one");
    assert.equal(barsText(missionOf("arms"), 1, "en"), "caught by the arms");
    assert.equal(barsText(missionOf("arms"), 3, "ja"), "アームの中心から1 m以内、キャッチのときの速さ6 km/h以下".replace("アームの", ""));
    assert.deepEqual(measuresOf(missionOf("eight")), ["left", "round"]);
    assert.equal(valueText("round", 98_000, "en"), "98 km");
    assert.equal(measureText("speed", [1, 2], missionOf("arms"), "en"), "Speed at the catch 3.6 km/h / 7.2 km/h");
    assert.equal(measureText("speed", [1], missionOf("sixty"), "en"), "Speed at touchdown 3.6 km/h");
    assert.deepEqual(([0, 1, 2, 3] as const).map((level) => levelText(level, "en")), ["Not passed", "Passed", "Good", "Excellent"]);
  });

  const landings = (MISSIONS as readonly ShortMission[]).flatMap(({ id, flights, levels }) => flights.flatMap(({ land: given }, i) => (given ? [[`${id} ${i + 1}`, given, levels] as const] : [])));
  test.each(landings)("%s: left alone it is not excellent, and a good hand makes it so", async (name, given, levels) => {
    const at = await fieldFor({ land: given });
    const alone = down(at, IDLE);
    assert.ok(levelOf(levels, alone.safe, alone.values) < 2, name);
    const hand = name.startsWith("nearly-empty") ? down(at, late(), false) : down(at, name.startsWith("slide") ? STOPS : STEERS);
    assert.equal(levelOf(levels, hand.safe, hand.values), 3, `${name} ${JSON.stringify(hand)}`);
  });

  test("an estimated start is the real fall at another ship, with what was added to it", async () => {
    const [[real, begun], [moved, slid]] = await Promise.all(["sixty", "slide"].map((id) => fieldFor(missionOf(id).flights[0] as never)));
    near(slid!.velocity[0] - begun!.velocity[0], 14, 0.3, "east");
    near(slid!.velocity[2] - begun!.velocity[2], -6, 0.3, "south");
    near(slid!.velocity[1], begun!.velocity[1], 0.3, "down");
    near(slid!.position[0] - begun!.position[0], -300, 2, "aside");
    near(clearance(moved!, slid!), clearance(real!, begun!), 3, "the height");
    const [latitude, longitude] = [moved!.home.up[2], Math.atan2(moved!.home.up[1], moved!.home.up[0])];
    near((Math.asin(latitude) * 180) / Math.PI, 30.4, 1e-6);
    near((longitude * 180) / Math.PI, -78.4, 1e-6);
  });

  test("each side booster of the Falcon Heavy has its own pad, and stands on it as on the real path", async () => {
    const fields = await Promise.all(missionOf("two-at-once").flights.map((flight) => fieldFor(flight as never)));
    const [left, right] = fields.map(([field]) => field.home.at);
    const apart = Math.hypot(...left!.map((x, i) => x - right![i]!));
    assert.ok(apart > 250 && apart < 400, `${apart}`);
    for (const { land: given } of missionOf("two-at-once").flights) {
      const [path, rocket] = await given!.load();
      const last = craftAt(path, "booster", path.tracks.booster!.t.at(-1)!);
      near(restOf(fieldOf(given!.landing, path, [1, 0])), last.height, 0.05);
      assert.ok(rocket.zones![path.crafts[0]!.pad!], "the picture finds its pad");
    }
  });
});

describe("a launch that is a part of a flight", () => {
  test("the last push begins where the real second stage was, and flies to an orbit", () => {
    const launch = launchFor(missionOf("last-push").flights[0]!.launch!);
    const start = begin(launch);
    const real = craftAt(REAL, "ship", 164);
    near(heightOf(start), real.height, 1);
    near(groundSpeed(start), real.speed, 0.1);
    assert.deepEqual([start.stage, start.left, secondsOf(start), start.parted, start.held], [2, [0, 92_670], 164, 156, false]);
    const { levels } = missionOf("last-push");
    const levelsOf = [up(launch, BOTH, 1e9), up(launch, LEAN, 150_000)].map(({ safe, values }) => levelOf(levels, safe, values));
    assert.deepEqual(levelsOf, [1, 2]);
  });

  test("one engine that stops takes a ninth of the push and of the flow, is said, and still leaves a way to orbit", () => {
    const eight = launchFor(missionOf("eight").flights[0]!.launch!);
    const said = new Set<string>();
    let slowed = false;
    const seen: Record<number, number> = {};
    const { safe, values, fly } = up(eight, LEAN, 150_000, (now) => {
      seen[now.n] = now.left[0];
      if (now.n % 6 === 0) said.add(adviceAt(eight, now, wishAt(eight, now)));
      slowed ||= secondsOf(now) > 80 && secondsOf(now) < 85 && busyAt(eight, now);
    });
    const flow = (n: number) => seen[n]! - seen[n + 1]!;
    near(flow(2_600) / flow(2_200), 8 / 9, 1e-6);
    assert.ok(said.has("engine") && slowed);
    assert.ok(fly.parted! > up(WHOLE, LEAN, 150_000).fly.parted! + 5, "the other eight burn longer");
    assert.equal(levelOf(missionOf("eight").levels, safe, values), 3, JSON.stringify(values));
  });

  test("the whole way with propellant to spare has all three levels", () => {
    const { levels } = missionOf("to-spare");
    const [idle, hand] = [up(WHOLE, BOTH, 1e9), up(WHOLE, LEAN, 150_000)];
    assert.deepEqual([levelOf(levels, idle.safe, idle.values), levelOf(levels, hand.safe, hand.values)], [2, 3]);
  });
});

describe("the best levels", () => {
  const shelf = new Map<string, string>();
  beforeEach(() => vi.stubGlobal("localStorage", { getItem: (key: string) => shelf.get(key) ?? null, setItem: (key: string, value: string) => shelf.set(key, value) }));
  afterEach(() => vi.unstubAllGlobals());

  test("are kept for each mission and each help, and only when they are better", () => {
    assert.equal(bestLevel("arms"), 0);
    assert.deepEqual([keepLevel("arms", "both", 2), keepLevel("arms", "both", 1), keepLevel("arms", "none", 1), keepLevel("arms", "both", 0)], [true, false, true, false]);
    assert.deepEqual([bestLevel("arms", "both"), bestLevel("arms", "none"), bestLevel("arms", "lean"), bestLevel("arms")], [2, 1, 0, 2]);
    assert.deepEqual(JSON.parse(shelf.get("uchusen-land.best")!), { "short-arms:both": 2, "short-arms:none": 1 });
  });

  test("a store that holds nonsense, or refuses, does not stop the game", () => {
    shelf.set("uchusen-land.best", '{"short-sixty:both":9,"short-slide:both":"3"}');
    assert.deepEqual([bestLevel("sixty"), bestLevel("slide")], [3, 0]);
    shelf.set("uchusen-land.best", "{");
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => { throw new Error("full"); } });
    assert.equal(keepLevel("flip", "both", 1), true);
    assert.equal(bestLevel("flip"), 1);
  });
});
