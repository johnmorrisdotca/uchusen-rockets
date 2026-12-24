import { expect, test } from "vitest";
import { build } from "../src/build/index.ts";
import { findRockets, findRocketVariants } from "../src/catalogue.ts";
import { addCraft, type Figure, type GuestCraft, type PartEntry, type PartRecord, type Piece, standRocket, type Stand } from "../src/craft.ts";
import { check } from "../src/fit.ts";
import { turnPoint } from "../src/layout.ts";
import { LOOK_NAMES } from "../src/looks.ts";
import { MATERIALS } from "../src/model/materials.ts";
import { PART_ENTRIES, partEntry } from "../src/model/registry.ts";
import { ROCKETS } from "../src/rockets.ts";

const own: Figure = { value: null, source: null, note: "Our own design." };
const drum = (r: number, h: number, material: Piece extends { material: infer M } ? M : "steel"): Piece => ({ kind: "lathe", material, segs: 24, profile: [[0, 0], [r, 0], [r, h], [0, h]], outline: true });

/** A lantern: a paper body 12 m tall and a mast 6 m long that lies down when the parts are apart. */
function lantern(more: Partial<GuestCraft> = {}, extra: { slots: string[]; parts: PartEntry[] } = { slots: [], parts: [] }): GuestCraft {
  const part = (slot: string, height: number, stands: PartRecord["stands"], pieces: Piece[]): PartEntry => ({
    record: { id: `lantern-one-${slot}`, kind: "spacecraft", name: slot, rocket: "lantern", trueTo: ["one"], height, diameter: 8, sourced: { height: own, diameter: own }, joints: {}, painted: null, drawnFrom: "Our own shape.", stands },
    pieces: () => pieces,
  });
  const lying: Stand = { at: [4, 6, 0], turn: [0, 0, -90] };
  return {
    id: "lantern",
    name: "Paper Lantern",
    madeBy: { value: "Us", source: null },
    variants: [{ id: "one", rocket: "lantern", name: "Paper Lantern", status: "fictional", firstFlight: { value: null, source: null }, slots: ["body", "mast", ...extra.slots], facts: { height: own, diameter: own, parts: {}, engines: {}, more: {} } }],
    parts: [part("body", 12, { apart: { at: [0, 0, 0] } }, [drum(4, 12, "steel")]), part("mast", 6, { together: { at: [0, 12, 0] }, apart: lying }, [drum(0.2, 6, "steel")]), ...extra.parts],
    materials: { "guest-paper": { color: "#e8d9b0", metal: 0, rough: 0.8, fill: "white" } },
    ...more,
  };
}

const near = (got: readonly number[], want: readonly number[], digits = 1) => {
  for (const [i, value] of got.entries()) expect(value).toBeCloseTo(want[i], digits);
};

test("a craft from outside is found, checked, drawn and exported like any rocket", () => {
  const parts = PART_ENTRIES.length;
  expect(findRockets("paper lantern")).toEqual([]);
  addCraft(lantern());
  expect(findRockets("paper lantern").map((rocket) => rocket.id)).toEqual(["lantern"]);
  expect(findRocketVariants("paper lantern").map(({ variant }) => variant.id)).toEqual(["one"]);
  expect(check({ rocket: "lantern" })).toMatchObject({ ok: true, custom: false, size: { height: 18 } });
  const built = build({ rocket: "lantern" });
  for (const look of LOOK_NAMES) expect(built.svg({ look })).toMatch(/^<svg/);
  expect(built.glb().bytes.length).toBeGreaterThan(1000);
  expect(MATERIALS["guest-paper"].color).toBe("#e8d9b0");
  expect(PART_ENTRIES.length).toBe(parts);
});

test("its parts stand where it says in each state, and turn", () => {
  addCraft(lantern());
  const built = build({ rocket: "lantern" });
  near(built.boundsOf("together").max, [4, 18, 4]);
  near(built.boundsOf("apart").max, [10, 12, 4]);
  near(turnPoint([90, 0, 0], [0, 1, 0]), [0, 0, 1], 6);
  near(turnPoint([10, 20, 30], turnPoint([10, 20, 30], [1, 2, 3]), true), [1, 2, 3], 6);
});

test("a part can be hidden in one state", () => {
  const craft = lantern();
  const [body, mast] = craft.parts;
  addCraft({ ...craft, parts: [body, { ...mast, record: { ...mast.record, stands: { together: null, apart: { at: [0, 12, 0] } } } }] });
  const built = build({ rocket: "lantern" });
  expect(built.placesOf("together").map((place) => place.shown)).toEqual([true, false]);
  near(built.boundsOf("together").max, [4, 12, 4]);
  expect(check({ rocket: "lantern" }).size?.height).toBe(12);
});

test("a real rocket stands on it at true size, whole and in this package's own paint", () => {
  const alone = build({ rocket: "falcon-9" }).boundsOf("together").max[1];
  const falcon = standRocket("lantern", "one", "falcon-9", { at: [0, 18, 0] });
  expect(falcon.parts.every((part) => part.record.painted === null)).toBe(true);
  addCraft(lantern({}, falcon));
  expect(build({ rocket: "lantern" }).boundsOf("together").max[1]).toBeCloseTo(18 + alone, 1);
  const lying = standRocket("lantern", "one", "falcon-9", { at: [0, 18, 0], turn: [0, 0, -90] });
  addCraft(lantern({}, lying));
  expect(build({ rocket: "lantern" }).boundsOf("together").max[0]).toBeCloseTo(alone, 1);
});

test("real rockets stand beside it, and it beside them", () => {
  addCraft(lantern());
  const pair = build({ rocket: "lantern" }, { beside: [{ rocket: "falcon-9" }] });
  expect(pair.boundsOf("together").max[1]).toBeGreaterThan(60);
  expect(build({ rocket: "falcon-9" }, { beside: [{ rocket: "lantern" }] }).beside.map((part) => part.slot)).toEqual(["beside-body", "beside-mast"]);
});

test("a craft that would replace a rocket here, or is not whole, is refused", () => {
  const falcon = ROCKETS["falcon-9"];
  expect(() => addCraft(lantern({ id: "falcon-9" }))).toThrow(/own rockets/);
  expect(ROCKETS["falcon-9"]).toBe(falcon);
  expect(() => addCraft(lantern({ variants: [] }))).toThrow(/no variant/);
  expect(() => addCraft(lantern({ materials: { steel: MATERIALS.steel } as GuestCraft["materials"] }))).toThrow(/must start with "guest-"/);
  const { variants } = lantern();
  expect(() => addCraft(lantern({ id: "half", variants: [{ ...variants[0], slots: ["keel"] }] }))).toThrow(/no part "half-one-keel"/);
  expect(() => standRocket("lantern", "one", "no-such-rocket", { at: [0, 0, 0] })).toThrow();
  expect(ROCKETS.half).toBeUndefined();
  const [body] = lantern().parts;
  const ship = partEntry("starship-v3-ship");
  expect(() => addCraft(lantern({ parts: [{ ...body, record: { ...body.record, id: "starship-v3-ship" } }] }))).toThrow(/own parts/);
  expect(partEntry("starship-v3-ship")).toBe(ship);
});
