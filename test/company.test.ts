import assert from "node:assert/strict";
import { test } from "vitest";
import { KIT, partEntry, ROCKETS } from "../src/index.ts";
import { companyRows } from "../src/data/company.ts";
import { COMPANIES, COMPANY_KINDS, companyOf } from "../src/model/fleet/company.ts";
import { furnishings } from "../src/model/fleet/crew.ts";
import { BERTHS } from "../src/model/fleet/kaminari-concepts/berth.ts";
import { PORTS as hanabusaPorts } from "../src/model/fleet/ship-01/docking.ts";
import { MASS } from "../src/model/fleet/ship-01/specs.ts";
import { originalRooms } from "../src/model/fleet/ship-02/company.ts";
import { PORTS as originalPorts } from "../src/model/fleet/ship-02/docking.ts";
import { SPEC } from "../src/model/fleet/ship-02/specs.ts";
import { PORTS as classPorts } from "../src/model/fleet/ship-03/docking.ts";
import { CREW } from "../src/model/fleet/ship-03/specs.ts";
import { stationLandings, stationRooms } from "../src/model/fleet/ship-kyotori/company.ts";
import { PORTS as stationPorts } from "../src/model/fleet/ship-kyotori/docking.ts";
import { PEOPLE } from "../src/model/fleet/kaminari-concepts/specs.ts";

const required = ["bridge", "cabin", "quarters", "mess", "medical", "quarantine", "engineering", "workshop", "lifesupport", "stores", "gym", "recreation", "garden", "airlock", "suit", "shelter"];

test("every shipped ship has each room a crew needs, on a real deck, for its own crew", () => {
  assert.deepEqual([...COMPANY_KINDS], required);
  assert.deepEqual(COMPANIES.map((company) => company.ship), ["miyamoto", "ariake", "hanabusa", "kaminari", "emiake", "romaryu"]);
  assert.equal(companyOf("hanabusa").crew, MASS.crew);
  assert.equal(companyOf("kaminari").crew, PEOPLE.crew);
  assert.equal(companyOf("emiake").crew, PEOPLE.crew);
  assert.equal(companyOf("romaryu").crew, PEOPLE.crew);
  assert.equal(companyOf("miyamoto").crew, companyOf("ariake").crew);
  assert.equal(companyOf("miyamoto").crew, CREW);
  for (const company of [...COMPANIES, { ship: "first Kaminari", crew: SPEC.crewNominal, spaces: originalRooms }]) {
    const kinds = new Set(company.spaces.map((space) => space.kind));
    for (const kind of required) assert.ok(kinds.has(kind), `${company.ship} has no ${kind}`);
    assert.equal(new Set(company.spaces.map((s) => s.at.join(","))).size, company.spaces.length, company.ship);
    for (const space of company.spaces) {
      assert.equal(space.serves, company.crew);
      assert.ok(space.at.every(Number.isFinite), space.name);
      assert.ok(space.deck.length > 0);
    }
  }
});

test("each collar has its own airlock and suit room", () => {
  const names = (ports: readonly { name: string }[]) => ports.map((p) => p.name);
  const node = (id: string) => KIT[id].ports.map((_, i) => `Bow node ${i + 1}`);
  const check = (spaces: readonly { deck: string; kind: string }[], ports: string[]) => {
    for (const kind of ["airlock", "suit"]) {
      assert.deepEqual(spaces.filter((s) => s.kind === kind).map((s) => s.deck), ports);
    }
  };
  check(companyOf("miyamoto").spaces, names(classPorts));
  check(companyOf("ariake").spaces, names(classPorts));
  check(companyOf("hanabusa").spaces, names(hanabusaPorts));
  check(originalRooms, names(originalPorts));
  check(companyOf("kaminari").spaces, [...names(BERTHS.a), ...node("node-four")]);
  check(companyOf("emiake").spaces, [...names(BERTHS.b), ...node("node-two")]);
  check(companyOf("romaryu").spaces, [...names(BERTHS.c), ...node("node-four"), ...[1, 2, 3, 4].map((i) => `Docking cradle ${i}`)]);
  check(stationLandings, names(stationPorts));
});

test("the cutaways list the rooms and draw lit decks", () => {
  const views = [
    ["miyamoto", "fleet-ship-03", "miyamoto-cutaway", "habitat"],
    ["ariake", "fleet-ship-ariake", "ariake-cutaway", "habitat"],
    ["hanabusa", "fleet-ship-01", "hanabusa-section", "drum-habitat-1"],
    ["kaminari", "fleet-kaminari", "fleet-kaminari-cutaway", "carousel-a"],
    ["emiake", "fleet-emiake", "fleet-emiake-cutaway", "plated-hull"],
    ["romaryu", "fleet-romaryu", "fleet-romaryu-cutaway", "bow"],
  ] as const;
  for (const [ship, rocket, id, slot] of views) {
    const variant = ROCKETS[rocket].variants.find((v) => v.id === id)!;
    const rows = companyRows(companyOf(ship).spaces);
    assert.deepEqual(variant.inspector!.spec.slice(-rows.length), rows, id);
    const pieces = partEntry(variant.partIds![slot])!.pieces();
    for (const material of ["deck", "lamp-blue", "lamp-amber"]) {
      assert.ok(pieces.some((p) => p.kind !== "lines" && p.material === material), `${id}: ${material}`);
    }
  }
  const first = ROCKETS["fleet-02-original"].variants[0].inspector!.spec;
  assert.deepEqual(first.slice(-originalRooms.length), companyRows(originalRooms));
});

test("Kyotori lists four quarters of eight floors with four rooms per floor", () => {
  assert.equal(stationRooms.length, 4 * 8 * 4);
  for (const kind of required) assert.ok(stationRooms.some((s) => s.kind === kind), kind);
  const cut = ROCKETS["fleet-kyotori"].variants.find((v) => v.id === "kyotori-cutaway")!;
  const rooms = [...stationRooms, ...stationLandings];
  assert.deepEqual(cut.inspector!.spec.slice(-rooms.length).map(([, value]) => value.split(" · ")[0]), rooms.map((s) => s.deck));
});

test("the lights vary across the decks and repeat on the next drawing", () => {
  const draw = () => furnishings(companyOf("hanabusa").spaces, [0, 0, 0], "crew");
  const pieces = draw();
  assert.deepEqual(pieces, draw());
  for (const material of ["window", "lamp-blue", "lamp-amber"]) {
    assert.ok(pieces.some((p) => p.kind === "plate" && p.material === material), material);
  }
});
