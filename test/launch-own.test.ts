// A rocket built from parts, flown by hand: its figures, what is said before the flight, and how it ends, from the pad on with the computer steering.
import { strict as assert } from "node:assert";
import { describe, test } from "vitest";
import { attributesFromOptions, descriptionOf } from "../src/attrs.ts";
import { builderState } from "../src/builder.ts";
import { SOURCES } from "../src/data/sources.ts";
import { check, type Description } from "../src/fit.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { craftAt } from "../src/flightpath/state.ts";
import { advance, begin, type Fly, type Help, heightOf, type Launch, launchOf, massOf, orbitOf } from "../src/launch/fly.ts";
import { wishAt } from "../src/launch/guide.ts";
import { type Reason, reasonOf, scoreOf } from "../src/launch/judge.ts";
import { type Built, builtOf, type Refused } from "../src/launch/own.ts";
import { planOf } from "../src/launch/plan.ts";
import { raise, type Raised } from "../src/launch/raise.ts";
import { LAUNCH_ROCKETS } from "../src/launch/rockets.ts";
import { STAGES, TOPS } from "../src/launch/stages.ts";
import { WORDS } from "../src/launch/words.ts";
import { partEntry } from "../src/model/registry.ts";
import { ROCKETS } from "../src/rockets.ts";

const BOTH: Help = { tilt: true, power: true };
const PAD = { latitude: 28.5618, longitude: -80.577, height: 60 };
const built = (rocket: string, variant: string, payload: number | null = null, parts?: Description["parts"]): Built => {
  const one = builtOf({ rocket, variant, ...(parts ? { parts } : {}) }, payload);
  assert.ok(!("why" in one), `${rocket} ${variant}: ${JSON.stringify(one)}`);
  return one;
};
const flown = (launch: Launch, each: (was: Fly, fly: Fly) => void = () => undefined): Fly => {
  let fly = begin(launch);
  let wish = wishAt(launch, fly);
  while (!fly.end && fly.n < 90_000) {
    const was = fly;
    fly = advance(launch, was, { tilt: 0, power: 1, drop: false }, BOTH, wish);
    each(was, fly);
    if (fly.n % 6 === 0) wish = wishAt(launch, fly);
  }
  return fly;
};
const ends = ({ rocket }: Built): [end: Fly["end"], why: Reason | null, fly: Fly] => {
  const launch = launchOf(rocket, PAD, 0);
  const fly = flown(launch);
  return [fly.end, fly.end === "orbit" ? null : reasonOf(launch, fly, BOTH), fly];
};

/** What each whole rocket is said to carry to a low orbit, kilograms. Null for one that carries its own capsule here. */
const CARRIES: Readonly<Record<string, number | null>> = {
  "falcon-9/ft": 15_600, "falcon-9/block-5": 15_600, "falcon-9/block-5-dragon-2": null, "falcon-heavy/falcon-heavy": 63_800, "falcon-1/falcon-1": 180, "falcon-1/falcon-1e": 1_010, "saturn-v/saturn-v": null, "saturn-ib/skylab": null, "delta-iv-heavy/heavy": 28_790, "atlas-v/401": 9_797, "ariane-5/eca": 20_000, "ariane-5/es": 20_000, "soyuz/soyuz-2": 8_200, "soyuz/soyuz-fg": 7_100, "long-march-2f/cz-2f": 8_400, "long-march-5/cz-5": 25_000, "lvm3/lvm3": 10_000, "proton/breeze-m": 6_920, "vega-c/vega-c": 2_300, "h2b/h2b": 16_500, "h2a/202": 10_000, "h3/22s": 10_000, "h3/24l": 15_000, "delta-ii/7925-95": 5_000, "antares/230": 8_000, "starship/v1-flight1": 15_000, "starship/v1": 15_000, "starship/v2": 35_000,
};

describe("the figures", () => {
  const figures = [...Object.entries(STAGES).flatMap(([id, { empty, propellant, least }]) => [empty, propellant, least].map((one) => [id, one] as const)), ...Object.entries(TOPS).map(([id, { mass }]) => [id, mass] as const)];

  test("each has its page or says how it was worked out", () => {
    for (const [id, { value, source, estimate, derivation, note }] of figures) {
      assert.ok(typeof value === "number" && value >= 0, id);
      if (source) assert.ok(source in SOURCES, `${id}: ${source}`);
      if (estimate) assert.ok(derivation, id);
      assert.ok(source || derivation || note, id);
    }
  });

  test("a stage's figures are a part's, or stand for all the boosters of a kind", () => {
    for (const id of Object.keys(STAGES)) {
      const { engine, propellant } = STAGES[id]!;
      assert.ok(engine.thrust > 0 && engine.exhaustSpeed > 2_300 && engine.exhaustSpeed < 4_600, `${id} ${engine.exhaustSpeed}`);
      assert.ok(propellant.value! > 0, id);
      if (!/-(side|core|upper)$/.test(id)) assert.ok(partEntry(id), id);
    }
  });
});

describe("before the flight", () => {
  test("the Falcon 9 from parts has the figures of the one that is flown without them", () => {
    const { rocket } = built("falcon-9", "block-5", 15_600);
    const [real] = LAUNCH_ROCKETS;
    const [mine, its] = [planOf(rocket), planOf(real)];
    assert.equal(rocket.first.propellant.value, real.first.propellant.value);
    assert.ok(Math.abs(mine.lift - its.lift) < 0.01 && mine.speeds.every((one, i) => Math.abs(one - its.speeds[i]!) < 30));
    assert.deepEqual(its.warnings, []);
    assert.ok(its.lift > 1.3 && its.lift < 1.6);
  });

  test("a load that is too heavy, too little speed and motors that cannot be turned down are said", () => {
    assert.ok(planOf(built("falcon-9", "block-5", 500_000).rocket).warnings.includes("heavy"));
    assert.ok(planOf(built("falcon-9", "block-5", 50_000).rocket).warnings.includes("small"));
    assert.ok(planOf(built("pegasus", "pegasus-xl", 200).rocket).warnings.includes("wild"));
    assert.deepEqual(planOf(built("saturn-v", "saturn-v").rocket).warnings, []);
  });

  test("a rocket with a worked-out figure says so, one with published figures alone does not", () => {
    assert.ok(planOf(built("ariane-5", "eca").rocket).estimates.length > 0);
    assert.deepEqual(planOf(built("falcon-9", "block-5").rocket).estimates, []);
  });

  test("the load that is chosen for the reader is one of those to choose from", () => {
    for (const id of Object.keys(CARRIES)) {
      const [rocket, variant] = id.split("/") as [string, string];
      const { rocket: one, label, load } = built(rocket, variant);
      const plan = planOf(one, label, load);
      assert.equal(plan.load, load);
      if (load) assert.ok(plan.loads.includes(load), `${id} ${load} ${plan.loads}`);
    }
  });
});

describe("the flight", () => {
  test("every whole rocket reaches orbit with nine tenths of what it is said to carry", () => {
    for (const [id, carries] of Object.entries(CARRIES)) {
      const [rocket, variant] = id.split("/") as [string, string];
      const [end, why, fly] = ends(built(rocket, variant, Math.round((carries ?? 0) * 0.9)));
      assert.equal(end, "orbit", `${id}: ${end} ${why}`);
      const { low, high } = orbitOf(fly);
      // a solid motor cannot be stopped, so the Vega C goes on far higher than it has to
      assert.ok(low >= 150_000 && high < 3_000_000, `${id}: ${Math.round(low / 1000)} by ${Math.round(high / 1000)} km`);
    }
  }, 60_000);

  test("those and the Pegasus are all the whole rockets that fly", () => {
    const flies = Object.values(ROCKETS).flatMap(({ id, variants }) => variants.flatMap((one) => ("why" in builtOf({ rocket: one.rocket, variant: one.id }) ? [] : [`${id}/${one.id}`])));
    assert.deepEqual(flies.sort(), [...Object.keys(CARRIES), "pegasus/pegasus-xl"].sort());
  });

  test("it is scored as the Falcon 9 is", () => {
    const { rocket } = built("falcon-9", "block-5", 15_600);
    const launch = launchOf(rocket, PAD, 0);
    const { total, points } = scoreOf(launch, flown(launch));
    assert.ok(total > 70 && total <= 100, `${total}`);
    assert.ok(Object.values(points).every((one) => one >= 0));
  });

  test("an overweight one stays on the pad", () => {
    const [end, why, fly] = ends(built("falcon-9", "block-5", 500_000));
    assert.deepEqual([end, why], ["heavy", "heavy"]);
    assert.ok(fly.held && Math.abs(heightOf(fly) - PAD.height) < 0.01 && fly.n < 30 * 15);
  });

  test("one with too much on top runs dry before orbit", () => {
    const [end, why, fly] = ends(built("falcon-9", "block-5", 50_000));
    assert.ok(end === "dry" || end === "back", `${end}`);
    assert.equal(why, "small");
    assert.ok(fly.top > 50_000);
  });

  test("one that falls back into the air was lost by its load, not by the air that broke it", () => {
    const [end, why, fly] = ends(built("ariane-5", "eca", 70_000));
    assert.deepEqual([end, why], ["broke", "small"]);
    assert.ok(heightOf(fly) < fly.top - 10_000);
  });

  test("the Pegasus is made to be let go by an aircraft: from the ground the air breaks it", () => {
    const [end, why] = ends(built("pegasus", "pegasus-xl"));
    assert.deepEqual([end, why], ["broke", "wild"]);
  });

  test("boosters burn with the core, leave when they are empty, and take their mass along", () => {
    const { rocket } = built("ariane-5", "eca", 10_000);
    const launch = launchOf(rocket, PAD, 0);
    let seen = 0;
    flown(launch, (was, fly) => {
      if (was.sides![0]!.out === null && fly.sides![0]!.out !== null) {
        seen++;
        assert.ok(was.sides![0]!.left < 200);
        assert.equal(fly.stage, 1);
        assert.ok(massOf(launch, was) - massOf(launch, fly) > 60_000);
      }
    });
    assert.equal(seen, 1);
  });

  test("the same keys give the same flight", () => {
    const { rocket } = built("soyuz", "soyuz-2", 5_000);
    const launch = launchOf(rocket, PAD, 0);
    assert.deepEqual(flown(launch), flown(launch));
  });
});

describe("what cannot be flown", () => {
  const why = (rocket: string, variant: string): Refused => {
    const one = builtOf({ rocket, variant });
    assert.ok("why" in one, `${rocket} ${variant}`);
    return one;
  };

  test("it says why, and which part has no figures", () => {
    assert.equal(why("electron", ROCKETS.electron!.variants[0]!.id).why, "figures");
    assert.ok(why("electron", ROCKETS.electron!.variants[0]!.id).part);
    assert.equal(why("mercury-redstone", ROCKETS["mercury-redstone"]!.variants[0]!.id).why, "single");
    assert.equal(why("space-shuttle", ROCKETS["space-shuttle"]!.variants[0]!.id).why, "shape");
    assert.equal(why("falcon-9", "no-such").why, "fit");
    for (const language of ["en", "ja"] as const) for (const key of ["no-fit", "no-figures", "no-shape", "no-single"] as const) assert.ok(WORDS[language][key]);
  });
});

describe("the address", () => {
  const PATH = loadFlightPath(LAUNCH_ROCKETS[0].flight);
  const read = async (build: string, payload: number | null = null): Promise<Raised | Refused> => raise(build, payload, await PATH);

  test("what the builder made comes back from it as it was, to the launch and to the builder", async () => {
    for (const picks of [["falcon-9-block-5-first-stage"], ["saturn-v-saturn-v-first-stage"], ["soyuz-soyuz-2-first-stage"], ["atlas-v-401-first-stage"]]) {
      const { description, report } = builderState(picks);
      const params = new URLSearchParams({ build: JSON.stringify(description), payload: "3000" });
      const back = descriptionOf({ build: new URLSearchParams(params.toString()).get("build")! });
      assert.deepEqual(back, description);
      assert.equal(builderState(check(back).parts.map(({ part }) => part.id)).report.label, report.label);
      const raised = await read(params.get("build")!, 3_000);
      assert.ok(!("why" in raised), picks[0]);
      assert.equal(raised.label, report.label);
      assert.equal(raised.load, 3_000);
    }
    assert.equal(attributesFromOptions({ build: "{}" }).build, "{}");
  });

  test("a hostile one gives a rocket that flies or a refusal, never an error", async () => {
    for (const build of ["", "null", "[]", "{", '{"rocket":5}', '{"rocket":"__proto__"}', '{"rocket":"constructor","variant":"toString"}', '{"rocket":"falcon-9","variant":"block-5","parts":{"first-stage":"<img>"}}', '{"rocket":"falcon-9","variant":"block-5","parts":[1,2]}', '{"rocket":"falcon-9","variant":"block-5","parts":{"__proto__":"x"}}']) {
      const raised = await read(build);
      if ("why" in raised) assert.ok(["fit", "figures", "shape", "single"].includes(raised.why), build);
      else assert.ok(raised.launch.rocket.first.propellant.value! > 0, build);
    }
  });

  test("every craft is drawn, stands where it is built, and leaves the rest in its own time", async () => {
    const raised = await read('{"rocket":"ariane-5","variant":"eca"}', 10_000);
    assert.ok(!("why" in raised));
    const { launch, live, draws } = raised;
    assert.deepEqual(live.path.crafts.map(({ id }) => id), ["stage-1", "ship", "side-0-0", "side-0-1"]);
    for (const { id } of live.path.crafts) assert.ok(draws.others![id]!.pieces.length > 0, id);
    assert.ok(draws.ship.sheds);
    live.start(begin(launch));
    const base = craftAt(live.path, "stage-1", 0).base;
    assert.ok(Math.abs(craftAt(live.path, "side-0-0", 0).base - base) < 3);
    const order: string[] = [];
    const fly = flown(launch, (was, now) => {
      live.follow(was, now);
      for (const { id, parted } of live.path.crafts) if (parted !== null && !order.includes(id)) order.push(id);
      if (now.n === 60) {
        assert.equal(craftAt(live.path, "side-0-1", 2).engines, 1);
        assert.equal(craftAt(live.path, "stage-1", 2).engines, 1);
        assert.equal(craftAt(live.path, "ship", 2).engines, 0);
      }
    });
    assert.equal(fly.end, "orbit");
    assert.deepEqual(order, ["side-0-0", "side-0-1", "stage-1"]);
    const [left, right, ship] = ["side-0-0", "side-0-1", "ship"].map((id) => craftAt(live.path, id, fly.n / 30));
    assert.ok(left!.height < 1_000 && right!.height < 1_000, "both boosters have come down");
    assert.ok(ship!.height > 150_000);
  });

  test("where it breaks, only the stage that pushed is left to draw", async () => {
    const raised = await read('{"rocket":"pegasus","variant":"pegasus-xl"}');
    assert.ok(!("why" in raised));
    const { launch, live } = raised;
    live.start(begin(launch));
    const fly = flown(launch, (was, now) => live.follow(was, now));
    assert.equal(fly.end, "broke");
    assert.deepEqual(live.path.crafts.filter(({ id }) => live.path.tracks[id]!.ending === "lost").map(({ id }) => id), ["stage-2", "ship"]);
    live.start(begin(launch));
    assert.ok(live.path.crafts.every(({ id, parted }) => parted === null && live.path.tracks[id]!.ending === "orbit"));
  });
});
