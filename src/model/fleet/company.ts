import { decks, landing, space } from "./crew.ts";
import type { RoomKind } from "./detail.ts";
import { A, BOW as quiverBow } from "./kaminari-concepts/a.ts";
import { B, BOW as galleryBow, BOW_Y, BOW_Z } from "./kaminari-concepts/b.ts";
import { BERTHS, SADDLE_REACH } from "./kaminari-concepts/berth.ts";
import { BOW, C } from "./kaminari-concepts/c.ts";
import { PEOPLE, type ConceptKey } from "./kaminari-concepts/specs.ts";
import { KIT } from "./modules.ts";
import { PORTS } from "./ship-01/docking.ts";
import { SPINE_Y } from "./ship-01/hull.ts";
import { dims, geoOf, ground, rings, STEP, TOWN4 } from "./ship-01/rings.ts";
import { MASS } from "./ship-01/specs.ts";
import { classRooms } from "./ship-03/company.ts";
import { CREW } from "./ship-03/specs.ts";

/**
 * The rooms every one of these ships has. A long voyage adds quarantine and a garden; an interstellar ship adds a storm shelter. These six are all three.
 *
 * @example
 * ```ts
 * import { COMPANY_KINDS } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(COMPANY_KINDS.includes("bridge"));
 * ```
 */
export const COMPANY_KINDS = ["bridge", "cabin", "quarters", "mess", "medical", "quarantine", "engineering", "workshop", "lifesupport", "stores", "gym", "recreation", "garden", "airlock", "suit", "shelter"] as const satisfies readonly RoomKind[];

/**
 * Miyamoto, Ariake, Hanabusa, the shipped Kaminari, Emiake or Romaryū.
 *
 * @example
 * ```ts
 * import { companyOf, type CompanyShip } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const ship: CompanyShip = "ariake";
 * console.log(companyOf(ship).crew > 0);
 * ```
 */
export type CompanyShip = "miyamoto" | "ariake" | "hanabusa" | "kaminari" | "emiake" | "romaryu";

/**
 * One room on a ship: what it is, which deck it stands on, where that deck is, and how many of the crew it is for.
 *
 * @example
 * ```ts
 * import { companyOf } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const bridge = companyOf("miyamoto").spaces.find((space) => space.kind === "bridge");
 * console.log(bridge?.deck, bridge?.serves);
 * ```
 */
export interface CrewSpace {
  kind: RoomKind;
  /** The name this ship uses for the room. */
  name: string;
  /** The deck it stands on, in that ship's own words. */
  deck: string;
  /** Metres from the ship's origin: across, along the length, and up. The length is the deck's own station. */
  at: readonly [number, number, number];
  /** How many of the crew this room is for. */
  serves: number;
}

/**
 * One ship's company: its crew, and every room they need.
 *
 * @example
 * ```ts
 * import { companyOf } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(companyOf("hanabusa").crew > 0);
 * ```
 */
export interface Company {
  ship: CompanyShip;
  /** The ship's nominal crew, from its own specification. */
  crew: number;
  spaces: readonly CrewSpace[];
}

const classShip = (ship: "miyamoto" | "ariake"): Company => ({ ship, crew: CREW, spaces: classRooms });

function town(crew: number): CrewSpace[] {
  const living = rings().find((r) => r.use === "living")!;
  const g = geoOf(living);
  const { nave, tread } = dims(g);
  const school = TOWN4.find((t) => t.id === "school")!;
  const canal = TOWN4.find((t) => t.id === "canal")!;
  const at = (az: number, height: number, radius: number): CrewSpace["at"] => {
    const a = az * Math.PI / 180;
    return [radius * Math.sin(a), living.y + height, radius * Math.cos(a)];
  };
  return [
    space(crew, "Living ring", "school", at(school.az, -nave - 1.5 * tread, ground(g) - STEP * school.step)),
    space(crew, "Living ring", "plaza", at(canal.az, 0, ground(g)), "Canal plaza"),
  ];
}
export const hanabusaDecks = {
  "drum-habitat-1": decks(MASS.crew, "Habitat drum, aft", [0, SPINE_Y["drum-habitat-1"] + 3, 0], ["engineering", "workshop", "stores", "lifesupport", "shelter", "cabin"]),
  "drum-habitat-2": decks(MASS.crew, "Habitat drum, fore", [0, SPINE_Y["drum-habitat-2"] + 3, 0], ["medical", "quarantine", "quarters", "mess", "gym", "recreation"]),
  "drum-farm-1": decks(MASS.crew, "Farm drum, aft", [0, SPINE_Y["drum-farm-1"] + 3, 0], ["garden"]),
};
export const hanabusaLandings = PORTS.flatMap((port) => {
  if (port.mount === "node") return landing(MASS.crew, port);
  return landing(MASS.crew, port, port.id === "starship" ? [0, 0, -1] : [0, 1, 0]);
});

const hanabusa = (): Company => ({
  ship: "hanabusa",
  crew: MASS.crew,
  spaces: [
    space(MASS.crew, "Navigation deck", "bridge", [0, SPINE_Y["nav-deck"] + 2, 0]),
    ...Object.values(hanabusaDecks).flat(),
    ...town(MASS.crew),
    ...hanabusaLandings,
  ],
});

const crew = PEOPLE.crew;
const visiting = (key: ConceptKey) => BERTHS[key].flatMap((port) => {
  const [x, y, z] = port.at;
  const [dx, dy, dz] = port.direction;
  const at = [x - dx * SADDLE_REACH, y, z] as const;
  return landing(crew, { name: port.name, at }, [-dx, -dy, -dz]);
});
const node = (id: string, x: number, y: number, z: number) => KIT[id].ports.flatMap((p, i) => landing(crew, {
  name: `Bow node ${i + 1}`,
  at: [x + p.at[0], y + p.at[1], z + p.at[2]],
}));

function navigation(ids: readonly string[], y: number, z = 0): CrewSpace {
  const start = ids.slice(0, ids.indexOf("deck-nav-m")).reduce((at, id) => at + KIT[id].length, y);
  return space(crew, "Navigation deck", "bridge", [0, start + 2, z]);
}

export const quiverDecks = decks(crew, "Carousel A, drum 1", [0, A.carousel.y[0] + 5, A.carousel.ringR], [
  "shelter", "cabin", "quarters", "mess", "garden", "gym", "recreation", "medical", "quarantine", "lifesupport", "stores", "workshop", "engineering",
]);

const gallery = (kind: RoomKind, bay: number, z = 0): CrewSpace => space(crew, "Plated gallery", kind, [4.2, B.plated[0] + (bay + 0.5) * B.rib, z]);
export const galleryDecks = [
  gallery("stores", 0), gallery("workshop", 1), gallery("engineering", 2), gallery("lifesupport", 3),
  gallery("shelter", 4), gallery("quarters", 5), gallery("cabin", 6), gallery("mess", 7),
  gallery("recreation", 8), gallery("gym", 9), gallery("garden", 10), gallery("medical", 11, -5),
  gallery("quarantine", 11, 5),
];

const bowY = (index: number) => C.bow.y + BOW.slice(0, index).reduce((y, id) => y + KIT[id].length, 0);
export const carrierDecks = [
  ...decks(crew, "Bow farm", [0, bowY(1) + 3, 0], ["garden"]),
  ...decks(crew, "Bow drum 1", [0, bowY(2) + 3, 0], ["shelter", "quarters", "cabin", "mess", "gym", "recreation"]),
  ...decks(crew, "Bow drum 2", [0, bowY(4) + 3, 0], ["medical", "quarantine", "lifesupport", "stores", "workshop", "engineering"]),
];
export const cradles = C.craft.slots.flatMap(({ az, y }, i) => {
  const a = (az * Math.PI) / 180;
  const x = Math.round(Math.sin(a));
  const z = Math.round(Math.cos(a));
  return landing(crew, { name: `Docking cradle ${i + 1}`, at: [x * C.craft.rKeel, y + 190, z * C.craft.rKeel] }, [-x, 0, -z]);
});

export const conceptShips = { a: "kaminari", b: "emiake", c: "romaryu" } as const;
export const conceptLandings = {
  a: [...visiting("a"), ...node("node-four", 0, A.bow.y, 0)],
  b: [...visiting("b"), ...node("node-two", 0, BOW_Y, BOW_Z)],
  c: [...visiting("c"), ...node("node-four", 0, C.bow.y, 0), ...cradles],
};

/**
 * The company of every shipped ship: Miyamoto, Ariake, Hanabusa, Kaminari, Emiake and Romaryū.
 *
 * @example
 * ```ts
 * import { COMPANIES } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(COMPANIES.map((company) => company.ship).join(","));
 * ```
 */
export const COMPANIES: readonly Company[] = [classShip("miyamoto"), classShip("ariake"), hanabusa(),
  { ship: "kaminari", crew, spaces: [...quiverDecks, navigation(quiverBow, A.bow.y), ...conceptLandings.a] },
  { ship: "emiake", crew, spaces: [...galleryDecks, navigation(galleryBow, BOW_Y, BOW_Z), ...conceptLandings.b] },
  { ship: "romaryu", crew, spaces: [...carrierDecks, navigation(BOW, C.bow.y), ...conceptLandings.c] },
];

/**
 * One ship's company.
 *
 * @param ship Miyamoto, Ariake, Hanabusa, Kaminari, Emiake or Romaryū.
 * @returns That ship's crew and rooms.
 * @example
 * ```ts
 * import { companyOf } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(companyOf("kaminari").spaces.length > 0);
 * ```
 */
export function companyOf(ship: CompanyShip): Company {
  const found = COMPANIES.find((company) => company.ship === ship);
  if (!found) throw new Error(`no company for ${ship}`);
  return found;
}
