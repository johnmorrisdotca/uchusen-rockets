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

const required = ["bridge", "cabin", "quarters", "mess", "medical", "quarantine", "engineering", "workshop", "lifesupport", "stores", "gym", "recreation", "garden", "airlock", "suit", "shelter"] as const;

test("every shipped ship has each room a crew needs, on a real deck, for its own crew", () => {
  assert.deepEqual([...COMPANY_KINDS], required);
  assert.deepEqual(COMPANIES.map((company) => company.ship), ["miyamoto", "ariake", "hanabusa", "kaminari", "emiake", "romaryu"]);
  assert.equal(companyOf("hanabusa").crew, MASS.crew);
  assert.equal(companyOf("kaminari").crew, PEOPLE.crew);
  const quarters = companyOf("kaminari").spaces.find((s) => s.kind === "quarters")!;
  assert.equal(quarters.deck, "Carousel A, drum 1");
  assert.equal(quarters.at[1], 1499.4);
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

test("the landings stand on the ship side of the ports", () => {
  const locks = (ship: "hanabusa" | "kaminari" | "emiake" | "romaryu") => companyOf(ship).spaces.filter((s) => s.kind === "airlock");
  const hanabusa = locks("hanabusa");
  for (const port of hanabusaPorts) {
    const [x, y, z] = hanabusa.find((s) => s.deck === port.name)!.at;
    if (port.id === "starship") assert.ok(z < port.at[2]);
    else if (port.mount === "node") assert.ok(y < port.at[1]);
    else assert.ok(y > port.at[1]);
    assert.equal(x, port.at[0]);
  }
  for (const [ship, ports] of [["kaminari", BERTHS.a], ["emiake", BERTHS.b], ["romaryu", BERTHS.c]] as const) {
    for (const port of ports.filter((p) => p.accepts !== "crew")) {
      const lock = locks(ship).find((s) => s.deck === port.name)!;
      assert.equal(Number((port.at[0] - lock.at[0]).toFixed(1)), port.direction[0] * 6.9);
    }
  }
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

test("Kyotori's landings follow the ships when they part or fly alone", () => {
  const rows = (id: string) => ROCKETS["fleet-kyotori"].variants.find((v) => v.id === id)!.inspector!.spec;
  const apart = rows("kyotori-separated");
  assert.ok(apart.some(([, value]) => value.includes("Ship A payload bay dock · (69.5, 213.3, -13.5) m")));
  assert.ok(apart.some(([, value]) => value.includes("Ship B crew-vehicle arm · (-85.5, 158.5, -13.5) m")));
  const alone = rows("kyotori-a");
  assert.ok(alone.some(([, value]) => value.includes("Ship A payload bay dock · (0, 263.3, 0) m")));
  assert.ok(alone.some(([, value]) => value.includes("Ship A crew-vehicle arm · (16, 236.5, 0) m")));
  assert.ok(rows("kyotori-b").some(([, value]) => value.includes("Ship B crew-vehicle arm · (16, 208.5, 0) m")));
  assert.ok(rows("kyotori-c").some(([, value]) => value.includes("Ship C payload bay dock · (0, 263.3, 0) m")));
  assert.ok(rows("kyotori-d").some(([, value]) => value.includes("Ship D crew-vehicle arm · (16, 208.5, 0) m")));
  const cluster = rows("kyotori-four");
  assert.ok(cluster.some(([, value]) => value.includes("Ship C payload bay dock · (13.5, 263.3, 13.5) m")));
  assert.ok(cluster.some(([, value]) => value.includes("Ship D crew-vehicle arm · (-29.5, 208.5, 13.5) m")));
});

test("the lights vary across the decks and repeat on the next drawing", () => {
  const panes = (space: Parameters<typeof furnishings>[0][number]) =>
    furnishings([space], [0, 0, 0], "crew").flatMap((p) => p.kind === "plate" && p.thickness === 0.32 ? [p.material] : []);
  const rooms = companyOf("hanabusa").spaces;
  const aft = rooms.find((s) => s.deck === "Habitat drum, aft" && s.kind === "cabin")!;
  const fore = rooms.find((s) => s.deck === "Habitat drum, fore" && s.kind === "quarters")!;
  for (const room of [aft, fore]) {
    assert.equal(panes(room).length, 12);
    assert.deepEqual(panes(room), panes(room));
  }
  assert.notDeepEqual(panes(aft), panes(fore));
  assert.deepEqual(new Set(panes(aft)), new Set(["window", "lamp-blue", "lamp-amber"]));
  assert.equal(panes(stationLandings[0]).length, 4);
});
