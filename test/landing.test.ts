// The landing ships and pads as they are drawn: each hull against the size its source gives, what may reach past it, a clear place for the stage that lands, and every one of them in every look.
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { type Built, build } from "../src/build/index.ts";
import { DECKS, FEET, type LandingDeck } from "../src/data/decks.ts";
import { LOOK_NAMES, ROCKETS, variantOf } from "../src/index.ts";
import { CHINA_RECOVERY_SHIP_BUILDS, DRONESHIP_BUILDS, LANDING_ZONE_BUILDS, RECOVERY_SHIP_BUILDS } from "../src/model/landing.ts";
import { meshOf, type Piece, type Plate } from "../src/model/pieces.ts";

type Corner = readonly [number, number, number];
interface Face {
  material: string;
  corners: readonly [Corner, Corner, Corner];
}

/** Every triangle of a part as the 3D view draws it. */
const facesOf = (built: Built, slot: string): Face[] => {
  const mesh = built.parts.find((part) => part.slot === slot)!.mesh;
  return [...mesh.faces].flatMap(([material, { positions, indices }]) => {
    const corner = (i: number): Corner => [positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!];
    return Array.from({ length: indices.length / 3 }, (_, i): Face => ({ material, corners: [corner(indices[i * 3]!), corner(indices[i * 3 + 1]!), corner(indices[i * 3 + 2]!)] }));
  });
};
const span = (faces: readonly Face[], axis: 0 | 1 | 2): number => {
  const all = faces.flatMap(({ corners }) => corners.map((corner) => corner[axis]));
  return Math.max(...all) - Math.min(...all);
};

/** How far a triangle stays from an upright line, seen from above: nothing when it lies across it. */
function clearOf({ corners }: Face, x: number, z: number): number {
  const flat = corners.map(([a, , c]) => [a - x, c - z] as const);
  const sides = flat.map(([ax, az], i) => {
    const [bx, bz] = flat[(i + 1) % 3]!;
    const [dx, dz] = [bx - ax, bz - az];
    const along = Math.min(1, Math.max(0, -(ax * dx + az * dz) / (dx * dx + dz * dz || 1)));
    return { away: Math.hypot(ax + dx * along, az + dz * along), turn: ax * bz - az * bx };
  });
  const across = sides.every(({ turn }) => turn > 1e-9) || sides.every(({ turn }) => turn < -1e-9);
  return across ? 0 : Math.min(...sides.map(({ away }) => away));
}

const FAMILIES = ["droneship", "recovery-ship", "china-recovery-ship", "landing-zone"] as const;
const ALL = FAMILIES.flatMap((rocket) => ROCKETS[rocket].variants.map(({ id }) => ({ rocket, id })));
const made = new Map<string, Built>();
const craft = (rocket: string, id: string): Built => {
  const key = `${rocket}/${id}`;
  if (!made.has(key)) made.set(key, build({ rocket, variant: id }));
  return made.get(key)!;
};

/** What a hull is painted with, how high its length and its width are measured (its width under what is fixed to its sides), and how far anything on the ship reaches past its sourced length and width, both sides together. */
const HULLS: readonly { rocket: string; id: string; paint: readonly string[]; upTo: readonly [number, number]; past: readonly [number, number]; why: string }[] = [
  { rocket: "droneship", id: "ocisly", paint: ["hull-barge"], upTo: [6.02, 0.001], past: [0.5, 15.6], why: "the deck's wings, 46 m across" },
  { rocket: "droneship", id: "jrti", paint: ["hull-barge"], upTo: [6.02, 0.001], past: [0.5, 15.6], why: "the deck's wings, 46 m across" },
  { rocket: "droneship", id: "asog", paint: ["hull-barge"], upTo: [6.02, 0.001], past: [0.5, 14], why: "the deck's wings" },
  { rocket: "droneship", id: "jrti-2015", paint: ["hull-barge"], upTo: [6.02, 0.001], past: [0.5, 21.4], why: "the deck's wings and the frames at their sides, 52 m across" },
  { rocket: "droneship", id: "jacklyn", paint: ["hull-black"], upTo: [6.706, 2], past: [1.3, 0.4], why: "the fender round her" },
  { rocket: "droneship", id: "roi", paint: ["hull-charcoal", "ship-red"], upTo: [7.62, 7.62], past: [0.5, 0.5], why: "nothing" },
  { rocket: "recovery-ship", id: "bob", paint: ["hull-navy", "house-white"], upTo: [40, 2], past: [0.05, 0.45], why: "the rubbing strake" },
  { rocket: "recovery-ship", id: "doug", paint: ["hull-navy", "house-white"], upTo: [40, 2], past: [0.05, 0.45], why: "the rubbing strake" },
  { rocket: "recovery-ship", id: "shannon", paint: ["hull-black", "house-white"], upTo: [9, 2], past: [0.05, 1.7], why: "the net round the helicopter deck" },
  { rocket: "recovery-ship", id: "megan", paint: ["hull-black", "house-white"], upTo: [9, 2], past: [0.05, 1.7], why: "the net round the helicopter deck" },
  { rocket: "recovery-ship", id: "ms-tree", paint: ["hull-ink", "ship-blue"], upTo: [9, 9], past: [13, 55], why: "the arms and the net" },
  { rocket: "recovery-ship", id: "ms-chief", paint: ["hull-ink", "ship-blue"], upTo: [9, 9], past: [13, 55], why: "the arms and the net" },
  { rocket: "recovery-ship", id: "youll-thank-me-later", paint: ["hull-ink", "ship-red"], upTo: [7.5, 7.5], past: [0.9, 0.1], why: "the fenders at her stern and the lamp at her bow" },
  { rocket: "recovery-ship", id: "liberty-star", paint: ["hull-indigo", "house-white"], upTo: [10.1, 4], past: [0.2, 0.3], why: "the edge of the deck" },
  { rocket: "recovery-ship", id: "freedom-star", paint: ["hull-indigo", "house-white"], upTo: [10.1, 4], past: [0.2, 0.3], why: "the edge of the deck" },
  { rocket: "recovery-ship", id: "harvey-stone", paint: ["hull-indigo", "ship-blue"], upTo: [12.3, 7], past: [1.8, 1], why: "the fenders" },
  { rocket: "china-recovery-ship", id: "linghangzhe", paint: ["ship-red", "ship-blue", "hull-orange-red"], upTo: [8.8, 8.8], past: [2.9, 0.9], why: "the towing frames and the arm's carriage" },
  { rocket: "china-recovery-ship", id: "xingji-guihang", paint: ["ship-red", "house-white"], upTo: [6.5, 2], past: [0.2, 0.3], why: "the fenders" },
  { rocket: "china-recovery-ship", id: "tianju", paint: ["ship-red", "house-white", "hull-indigo"], upTo: [9.6, 5], past: [1.5, 14.5], why: "the anchors' covers, the deck and the walkways from the bridge" },
];

describe("the hulls", () => {
  test("every ship in the catalogue is measured here", () => {
    assert.deepEqual(HULLS.map(({ id }) => id).sort(), ALL.filter(({ rocket }) => rocket !== "landing-zone").map(({ id }) => id).sort());
  });

  for (const { rocket, id, paint, upTo, past, why } of HULLS)
    test(`${id} is as long and as wide as its source says`, () => {
      const sizes = variantOf(rocket, id)!.facts.sizes!;
      const [long, wide] = [sizes["Hull length"]!.value!, sizes["Hull width"]!.value!];
      const faces = facesOf(craft(rocket, id), "deck");
      const [hull, sides] = upTo.map((top) => faces.filter(({ material, corners }) => paint.includes(material) && corners.every(([, y]) => y <= top))) as [Face[], Face[]];
      assert.ok(Math.abs(span(hull, 0) - long) < long * 0.02, `its hull is ${span(hull, 0)} m long, not ${long}`);
      assert.ok(Math.abs(span(sides, 2) - wide) < wide * 0.02, `its hull is ${span(sides, 2)} m wide, not ${wide}`);
      assert.ok(span(faces, 0) <= long + past[0], `${span(faces, 0) - long} m past its length: only ${why} may be`);
      assert.ok(span(faces, 2) <= wide + past[1], `${span(faces, 2) - wide} m past its width: only ${why} may be`);
      assert.ok(Math.abs(Math.min(...faces.flatMap(({ corners }) => corners.map(([, y]) => y)))) < 0.001, "it lies on its own keel");
    });

  test("the hulls with a sourced depth have their decks at it", () => {
    for (const [rocket, id, deck] of [["droneship", "jacklyn", "deck-grey"], ["china-recovery-ship", "xingji-guihang", "deck-pale"]] as const) {
      const depth = variantOf(rocket, id)!.facts.sizes!["Hull depth"]!.value!;
      const floor = facesOf(craft(rocket, id), "deck").filter(({ material }) => material === deck).flatMap(({ corners }) => corners.map(([, y]) => y));
      assert.ok(floor.length && Math.max(...floor) >= depth && Math.max(...floor) < depth + 0.15, `${id}'s deck is at ${Math.max(...floor)} m, over a hull ${depth} m deep`);
    }
  });

  test("Tianju's landing deck is as wide as its source says, at the hull's sourced depth", () => {
    const sizes = variantOf("china-recovery-ship", "tianju")!.facts.sizes!;
    const floor = facesOf(craft("china-recovery-ship", "tianju"), "deck").filter(({ material, corners }) => material === "deck-plum" && corners.every(([, y]) => Math.abs(y - sizes["Hull depth"]!.value!) < 0.001));
    assert.ok(Math.abs(span(floor, 2) - sizes["Deck width"]!.value!) < 0.1, `its deck is ${span(floor, 2)} m wide`);
  });

  test("twins share a hull, and only what their notes name sets them apart", () => {
    const [bob, doug] = ["bob", "doug"].map((id) => craft("recovery-ship", id));
    assert.deepEqual(bob!.boundsOf("deck"), doug!.boundsOf("deck"));
    assert.equal(facesOf(bob!, "deck").length, facesOf(doug!, "deck").length);
    assert.notEqual(bob!.svg(), doug!.svg(), "the crane lies the other way");
    const [shannon, megan] = ["shannon", "megan"].map((id) => craft("recovery-ship", id).boundsOf("deck"));
    assert.ok(megan!.max[0] - megan!.min[0] > shannon!.max[0] - shannon!.min[0] + 2, "Megan is the longer");
    assert.equal(megan!.max[1], shannon!.max[1]);
  });
});

/** The edges that one face walks along and no other face walks back: a hole, or a face that is inside out. */
function openEdges(pieces: readonly Piece[]): string[] {
  const walks = new Map<string, number>();
  const name = (positions: readonly number[], i: number) => [0, 1, 2].map((k) => Math.round(positions[i * 3 + k]! * 1000) + 0).join();
  for (const { positions, indices } of meshOf(pieces).faces.values())
    for (let i = 0; i < indices.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const [a, b] = [name(positions, indices[i + k]!), name(positions, indices[i + ((k + 1) % 3)]!)];
        if (a !== b) walks.set(a < b ? `${a} ${b}` : `${b} ${a}`, (walks.get(a < b ? `${a} ${b}` : `${b} ${a}`) ?? 0) + (a < b ? 1 : -1));
      }
  return [...walks].filter(([, n]) => n).map(([edge]) => edge);
}

describe("closed shapes", () => {
  for (const { rocket, variant, parts } of [...DRONESHIP_BUILDS, ...RECOVERY_SHIP_BUILDS, ...CHINA_RECOVERY_SHIP_BUILDS, ...LANDING_ZONE_BUILDS])
    test(`${rocket}/${variant} has no open edge in its hull or its houses`, () => {
      const plates = parts[0]!.pieces().filter((piece): piece is Plate => piece.kind === "plate" && piece.only !== "drawing");
      for (const piece of plates) if (!("facets" in piece)) assert.deepEqual(openEdges([piece]), [], `a ${piece.material} piece`);
      // a skin made of single faces may meet the middle of another's edge, so it is weighed instead: the faces of a closed shape lean as far one way as the other
      const lean = [0, 0, 0];
      for (const piece of plates)
        if ("facets" in piece)
          for (const [a, b, c] of piece.facets!)
            for (let k = 0; k < 3; k++) {
              const [i, j] = [(k + 1) % 3, (k + 2) % 3];
              lean[k]! += (b[i]! - a[i]!) * (c[j]! - a[j]!) - (b[j]! - a[j]!) * (c[i]! - a[i]!);
            }
      assert.ok(Math.hypot(...lean) < 0.5, `its skin is open by ${lean} square metres`);
    });
});

describe("where a stage comes down", () => {
  for (const { rocket, id } of ALL.filter(({ rocket, id }) => variantOf(rocket, id)!.slots.includes("landed")))
    test(`${id} holds the stage up and keeps clear of it`, () => {
      const built = craft(rocket, id);
      const slot = rocket === "droneship" ? "deck" : "pad";
      const { at } = built.placesOf("together").find((place) => place.slot === "landed")!;
      const { min, max } = built.boundsOf("landed");
      const feet = Math.max(max[0], max[2], -min[0], -min[2]);
      const faces = facesOf(built, slot);
      // the paint stands a few centimetres over the deck
      const risen = faces.filter(({ corners }) => corners.some(([, y]) => y > at[1] + 0.15));
      const nearest = Math.min(...risen.map((face) => clearOf(face, at[0], at[2])));
      assert.ok(nearest > feet + 5, `something stands ${nearest} m from the middle, and the feet reach ${feet} m`);
      for (let k = 0; k < 8; k++) {
        const turn = (k / 8) * 2 * Math.PI;
        const [x, z] = [at[0] + Math.sin(turn) * feet, at[2] + Math.cos(turn) * feet];
        const under = faces.filter((face) => clearOf(face, x, z) < 0.001).flatMap(({ corners }) => corners.map(([, y]) => y)).filter((y) => y <= at[1] + 0.15);
        assert.ok(under.length && Math.abs(Math.max(...under) - at[1]) < 0.15, `there is nothing under a foot at ${x}, ${z}`);
      }
    });

  for (const [id, { clear, deck, draught, ends, hull, middle, stage }] of Object.entries<LandingDeck>(DECKS))
    test(`${id}'s deck is free as far as a landing by hand is told`, () => {
      const rocket = variantOf("droneship", id) ? "droneship" : "china-recovery-ship";
      const built = craft(rocket, id);
      const { sizes } = variantOf(rocket, id)!.facts;
      const top = DRONESHIP_BUILDS.find(({ variant }) => variant === id)?.parts[0]?.height ?? sizes!["Hull depth"]!.value!;
      assert.ok(Math.abs(top - deck - (draught.value ?? 0)) < (draught.value === null ? 3.5 : 0.001), "the height over the sea is what the water leaves of the hull");
      const faces = facesOf(built, "deck").map(({ material, corners }) => ({ material, corners: corners.map(([x, y, z]) => [x - middle, y, z] as const) as unknown as Face["corners"] }));
      assert.ok(sizes!["Hull length"]!.source && sizes!["Hull width"]!.source, "its length and its width have a source");
      const risen = faces.filter(({ corners }) => corners.some(([, y]) => y > top + 0.5));
      const floor = faces.filter(({ corners }) => corners.every(([, y]) => Math.abs(y - top) < 0.15));
      for (const side of [1, -1])
        clear.forEach(([to, last], i) => {
          const [from, first] = clear[i - 1] ?? [to, 0];
          for (let k = 0; k <= 12; k++) {
            const [x, half] = [from + ((to - from) * k) / 12, first + ((last - first) * k) / 12];
            for (const z of [0.25, 0.5, 0.75, 0.98].map((part) => side * part * half)) {
              const inside = Math.min(clear.at(-1)![0] - 0.3, Math.max(clear[0]![0] + 0.3, x));
              assert.ok(!risen.some((face) => clearOf(face, inside, z) < 0.05), `something stands at ${inside}, ${z}`);
              assert.ok(floor.some((face) => clearOf(face, inside, z) < 0.05), `there is no deck at ${inside}, ${z}`);
            }
          }
        });
      const [stern, bow] = [clear[0]![0], clear.at(-1)![0]];
      const highest = (from: number, to: number) => Math.max(...risen.filter(({ corners }) => Math.min(...corners.map(([x]) => x)) <= to && Math.max(...corners.map(([x]) => x)) >= from && corners.some(([, , z]) => Math.abs(z) < 14)).flatMap(({ corners }) => corners.map(([, y]) => y))) - top;
      assert.ok(Math.abs(highest(stern - 2.8, stern) - ends[0]) < 0.2 && Math.abs(highest(bow, bow + 2.8) - ends[1]) < 0.2, `${highest(stern - 2.8, stern)} and ${highest(bow, bow + 2.8)} m high at the ends`);
      // Tianju's bow goes on over the deck, 2 m further out
      const under = faces.filter(({ material, corners }) => HULLS.find((one) => one.id === id)!.paint.includes(material) && corners.every(([, y]) => y <= top)).flatMap(({ corners }) => corners);
      assert.ok(Math.abs(Math.min(...under.map(([x]) => x)) - hull[0]) < 0.7 && Math.abs(Math.max(...under.map(([x]) => x)) - hull[1]) < 2, `the hull goes from ${Math.min(...under.map(([x]) => x))} to ${Math.max(...under.map(([x]) => x))}`);
      if (stage) assert.ok(clear.every(([, half]) => half > FEET[stage].foot), "its feet fit between the sides");
    });

  test("the stage that stands on a deck has the feet that a landing by hand is told", () => {
    for (const [id, { stage }] of Object.entries<LandingDeck>(DECKS)) {
      if (!stage || !variantOf("droneship", id)!.slots.includes("landed")) continue;
      const reach = Math.max(...facesOf(craft("droneship", id), "landed").flatMap(({ corners }) => corners.map(([x, y, z]) => (y < 1 ? Math.hypot(x, z) : 0))));
      assert.ok(reach > FEET[stage].foot && reach < FEET[stage].foot + 1, `${id}'s feet reach ${reach} m`);
    }
  });

  test("a Dragon stands on the stern of the ship that lifts it aboard, and touches nothing", () => {
    for (const id of ["shannon", "megan"]) {
      const built = craft("recovery-ship", id);
      const { at } = built.placesOf("together").find((place) => place.slot === "capsule")!;
      const { min, max } = built.boundsOf("deck");
      const round = built.boundsOf("capsule").max[0];
      assert.ok(at[0] - round > min[0] && at[0] < (min[0] + max[0]) / 2, `${id}'s capsule is on its stern`);
      const beside = facesOf(built, "deck").filter(({ corners }) => corners.some(([, y]) => y > at[1] + 0.05));
      assert.ok(Math.min(...beside.map((face) => clearOf(face, at[0], at[2]))) > round, `${id}'s frame and helicopter deck clear the capsule`);
    }
  });
});

describe("the landing zones", () => {
  const paints = (id: string) => new Set(facesOf(craft("landing-zone", id), "pad").map(({ material }) => material));

  test("a pad is painted only where a photograph shows paint", () => {
    assert.ok(paints("lz-1").has("mark-white") && paints("lz-1").has("mark-yellow"));
    for (const id of ["lz-2", "lz-4", "lz-40"]) assert.deepEqual([...paints(id)].filter((name) => name.startsWith("mark-") || name === "pad-paint"), [], id);
  });

  test("the road and the gravel are as wide as the plans say", () => {
    const four = variantOf("landing-zone", "lz-4")!.facts.sizes!["Road width"]!.value!;
    const road = facesOf(craft("landing-zone", "lz-4"), "pad").filter(({ material }) => material === "asphalt");
    // it leaves the pad at a slant, so it takes up a little more than its own width
    assert.ok(span(road, 2) >= four && span(road, 2) < four + 6, `${span(road, 2)} m`);
    const forty = variantOf("landing-zone", "lz-40")!.facts.sizes!["Apron diameter"]!.value!;
    const gravel = facesOf(craft("landing-zone", "lz-40"), "pad").filter(({ material }) => material === "gravel");
    assert.ok(Math.abs(span(gravel, 2) - forty) < 0.5, `${span(gravel, 2)} m`);
    assert.ok(span(gravel, 0) < forty - 5, "the road cuts it off on the west");
  });
});

describe("in every look", () => {
  for (const { rocket, id } of ALL)
    test(`${id} is drawn whole`, () => {
      const built = craft(rocket, id);
      const drawings = LOOK_NAMES.map((look) => built.svg({ look }));
      for (const [i, svg] of drawings.entries()) {
        assert.ok(svg.length > 3_000 && !/NaN|Infinity|undefined/.test(svg), `${LOOK_NAMES[i]}: ${svg.length} characters`);
      }
      assert.equal(new Set(drawings).size, LOOK_NAMES.length, "each look is its own");
      for (const part of built.parts) for (const [name, { positions, normals }] of part.mesh.faces) assert.ok([...positions, ...normals].every(Number.isFinite), `${part.slot}: ${name}`);
    });

  test("no two of them are the same drawing", () => {
    assert.equal(new Set(ALL.map(({ rocket, id }) => craft(rocket, id).svg())).size, ALL.length);
  });
});
