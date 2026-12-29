// Kyotori's design figures: the masses worked from what the model draws (its tanks, its modules and the volumes of its hulls) and the drive chosen for it. No record gave any of them: every number here is a design
// choice of this package's fictional programme. Pure: no three.js and no DOM.
import { PROPELLANT_T_PER_M3, tankVolumeM3 } from "../kaminari-concepts/dims.ts";
import { type Figures, thrustFor } from "../figures.ts";
import { BOW, STATION, TANKS, TOWER, TOWER_H, TRUSS } from "./dims.ts";

/**
 * The drive of each ship, and there is one to a ship.
 * - exhaust 0.4 c: the fusion torch the first Kaminari and the three concepts use.
 * - jet power 0.5 PW: keeps the class under ISV Hanabusa's 0.06 g, which the record calls the fleet's fastest.
 * - reserve 5 per cent of the propellant: what ISV Miyamoto protects.
 */
export const DRIVE = { jetPowerW: 5e14, exhaustOfC: 0.4, reserveShare: 0.05 } as const;

/** The mass of one of each thing the model draws, tonnes. */
export const UNIT_T = {
  // the kit's own modules, at the kit's own masses
  "reactor-fusion": 420,
  "truss-l-24": 64,
  "habitat-drum-crew": 190,
  "common-area-m": 130,
  "lab-m": 96,
  "deck-nav-m": 120,
  "comms-array-m": 74,
  "adapter-l-m": 14,
  "container-12-cold": 44,
  "pod-medical-m": 88,
  /** A field coil ring: the concepts' stack of twelve is 3,000 t. */
  coilRing: 250,
  /** The long hull's bay: its sectioned doors, radiators and latch gangs. */
  payloadBay: 400,
  /** The glass lift on the long hull's shaft. */
  elevator: 40,
  /** One of the eight latch frames on a seam between two ships. */
  latchFrame: 20,
  /** The astronomy ship's own mirror, sun shield and mast. */
  secondTelescope: 100,
  /** One solar wing with its mast and joint. */
  wing: 30,
  /** One of the four bays of the housing, with its collar and latches. */
  dockBay: 150,
} as const;

/** A pressurised hull, tonnes for a cubic metre enclosed: about two thirds of the kit's crew drum, since a larger hull has less skin for its volume. */
export const HULL_T_PER_M3 = 0.1;
/** A tank's shell as a share of what it holds, as the concepts take it. */
export const TANK_SHELL_SHARE = 0.012;
/** The station's mirror with its backplane and sunshield, tonnes a square metre. */
export const MIRROR_T_PER_M2 = 0.05;
/** The mirror's segments: eighteen hexagons of this circumradius, metres. */
export const MIRROR = { segments: 18, radius: 5.4 } as const;
/** How many coil rings a drive has, latch frames a seam has, and the parts of the station. */
export const COUNTS = { coilRings: 12, latchFrames: 8, quarters: 4, arms: 4, wings: 4, dockBays: 4 } as const;
/** The laboratory ship's clean room, metres, and the survey ship's two booms. */
export const CLEAN_ROOM = [8, 9, 9] as const;
export const BOOMS = { count: 2, length: 34 } as const;

const hull = (radius: number, height: number): number => Math.PI * radius * radius * height * HULL_T_PER_M3;
const shaftSegments = (length: number): number => Math.ceil(length / 24);

export type Role = "survey" | "laboratory" | "astronomy" | "crew";
const ROLE_T: Readonly<Record<Role, number>> = {
  survey: BOOMS.count * BOOMS.length * (UNIT_T["truss-l-24"] / 24),
  laboratory: 2 * UNIT_T["lab-m"] + UNIT_T["container-12-cold"] + CLEAN_ROOM[0] * CLEAN_ROOM[1] * CLEAN_ROOM[2] * HULL_T_PER_M3,
  astronomy: UNIT_T.secondTelescope,
  crew: 2 * UNIT_T["habitat-drum-crew"] + UNIT_T["common-area-m"] + UNIT_T["pod-medical-m"],
};

/** What one ship's tanks hold, cubic metres and tonnes. */
export const TANK_M3 = TANKS.reduce((sum, tank) => sum + tank.count * tankVolumeM3(tank.r, tank.length), 0);
export const PROPELLANT_T = Math.round(TANK_M3 * PROPELLANT_T_PER_M3);

/** The ships of the class: the kind of hull each is, and its role. */
const SHIP = { a: ["long", "survey"], b: ["runner", "laboratory"], c: ["long", "astronomy"], d: ["runner", "crew"] } as const;
export type ShipId = keyof typeof SHIP;

/** One ship empty, tonnes. In the cluster of four each ship carries latch frames on two seams. */
export function shipDryT(id: ShipId, seams = 1): number {
  const [type, role] = SHIP[id];
  const drive = UNIT_T["reactor-fusion"] + COUNTS.coilRings * UNIT_T.coilRing;
  const shaft = shaftSegments(TRUSS[type]) * UNIT_T["truss-l-24"];
  const bow = hull(BOW.diameter / 2, BOW.height);
  const crewSpace = UNIT_T["adapter-l-m"] + 2 * UNIT_T["habitat-drum-crew"] + UNIT_T["common-area-m"] + UNIT_T["lab-m"] + UNIT_T["deck-nav-m"] + UNIT_T["comms-array-m"];
  const own = type === "long" ? UNIT_T.payloadBay + UNIT_T.elevator : crewSpace;
  return drive + shaft + PROPELLANT_T * TANK_SHELL_SHARE + bow + own + ROLE_T[role] + seams * COUNTS.latchFrames * UNIT_T.latchFrame;
}

/** The station, tonnes: the hub, the four quarters, the arms, the rim, the stem, the mirror, the wings and the housing. What visits it is not counted. */
export function stationDryT(): number {
  const hub = hull(STATION.hubR, 2 * STATION.hubHalf);
  const quarters = COUNTS.quarters * hull(TOWER.r, TOWER_H);
  const arms = COUNTS.arms * UNIT_T["truss-l-24"];
  const rim = shaftSegments(2 * Math.PI * STATION.rim) * UNIT_T["truss-l-24"];
  const stem = UNIT_T["adapter-l-m"] + UNIT_T["deck-nav-m"] + UNIT_T["truss-l-24"];
  const mirror = MIRROR.segments * ((3 * Math.sqrt(3)) / 2) * MIRROR.radius * MIRROR.radius * MIRROR_T_PER_M2;
  return hub + quarters + arms + rim + stem + mirror + COUNTS.wings * UNIT_T.wing + COUNTS.dockBays * UNIT_T.dockBay;
}

/** What flies together: the station with ships A and B, the station with all four, or one ship alone. */
export type Configuration = "pair" | "four" | ShipId;
export const CONFIGURATION_NAMES: Readonly<Record<Configuration, string>> = {
  pair: "the station with ships A and B, on their two drives",
  four: "the station with all four ships, on their four drives",
  a: "ship A alone",
  b: "ship B alone",
  c: "ship C alone",
  d: "ship D alone",
};

/** The figures of one configuration. */
export function figures(configuration: Configuration): Figures {
  const ships: readonly ShipId[] = configuration === "pair" ? ["a", "b"] : configuration === "four" ? ["a", "b", "c", "d"] : [configuration];
  const station = configuration === "pair" || configuration === "four" ? stationDryT() : 0;
  const propellantT = ships.length * PROPELLANT_T;
  const jetPowerW = ships.length * DRIVE.jetPowerW;
  return {
    dryT: Math.round(station + ships.reduce((sum, id) => sum + shipDryT(id, configuration === "four" ? 2 : 1), 0)),
    payloadT: 0,
    propellantT,
    reserveT: Math.round(propellantT * DRIVE.reserveShare),
    thrustN: thrustFor(jetPowerW, DRIVE.exhaustOfC),
    exhaustOfC: DRIVE.exhaustOfC,
    jetPowerW,
    noCargo: "no record gives the bay a load",
  };
}
