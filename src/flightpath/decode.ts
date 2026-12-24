// Opens a stored flight. A stretch with engines or air is stored as points, in whole steps of a small unit, each as its change from the point before. A coast is stored as the state it starts from, and calculated here.
import type { State } from "../physics/propagate.ts";
import type { Vec3 } from "../physics/vector.ts";
import { coast } from "./coast.ts";
import { curvature, metresToPlace, RAD, SPIN } from "./earth.ts";
import type { Basis, Ending, FlightCraft, FlightEvent, FlightPath, Track, Tumble, Vehicle } from "./types.ts";

/** The size of one step in each column: seconds, degrees, metres, degrees a second, metres a second, and parts of a turn. */
export const STEPS = [0.01, 1e-7, 1e-7, 0.01, 1e-8, 1e-8, 0.001, 1e-4, 1e-4, 1e-4, 1e-4] as const;

export type PackedLeg = readonly (readonly number[])[] | { readonly from: readonly number[]; readonly until: number; readonly turn: readonly (readonly number[])[] };

export interface PackedTrack {
  readonly pivot: number;
  readonly ending: Ending;
  readonly basis: readonly (readonly [number, "r" | "p" | "c"])[];
  readonly engines: readonly (readonly [number, number])[];
  readonly tumble?: Tumble;
  readonly legs: readonly PackedLeg[];
}

export interface PackedFlight {
  readonly id: string;
  readonly liftoff: string;
  readonly shipOnStack: number;
  readonly within: { readonly speed: number; readonly height: number } | null;
  readonly sources: readonly string[];
  /** The craft where they are not a booster with a ship on it. What is left out is as the booster has it. */
  readonly crafts?: readonly (Pick<FlightCraft, "id" | "name" | "nameJa"> & Partial<FlightCraft>)[];
  /** Id, name, time, craft (a letter for the stack, the booster and the ship), basis, source's number, and the planned time where the flown one is known. */
  readonly events: readonly (readonly [string, string, number, string, "r" | "p" | "c", number, number?])[];
  readonly tracks: { readonly stack: PackedTrack; readonly [craft: string]: PackedTrack | undefined };
}

const BASIS: Record<"r" | "p" | "c", Basis> = { r: "recorded", p: "planned", c: "calculated" };
const VEHICLE: Readonly<Record<string, Vehicle>> = { k: "stack", b: "booster", s: "ship" };

/** A state of the still frame as a row of a track: degrees, metres and their rates. */
export function rowOf(state: State, near: number): [t: number, latitude: number, longitude: number, height: number, latitudeRate: number, longitudeRate: number, climb: number] {
  const { t, position: p, velocity: v } = state;
  const [c, s] = [Math.cos(SPIN * t), Math.sin(SPIN * t)];
  const fixed: Vec3 = [c * p[0] + s * p[1], c * p[1] - s * p[0], p[2]];
  const over: Vec3 = [c * v[0] + s * v[1] + SPIN * fixed[1], c * v[1] - s * v[0] - SPIN * fixed[0], v[2]];
  const [latitude, longitude, height] = metresToPlace(fixed);
  const [sl, cl, so, co] = [Math.sin(latitude), Math.cos(latitude), Math.sin(longitude), Math.cos(longitude)];
  const [meridian, prime] = curvature(latitude);
  const outward = co * over[0] + so * over[1];
  const degrees = longitude / RAD;
  return [t, latitude / RAD, degrees + 360 * Math.round((near - degrees) / 360), height, (cl * over[2] - sl * outward) / (meridian + height) / RAD, (co * over[1] - so * over[0]) / ((prime + height) * cl) / RAD, cl * outward + sl * over[2]];
}

/** The way a row moves over the ground, radians from north by east. */
export const headingOf = (latitude: number, latitudeRate: number, longitudeRate: number): number => Math.atan2(longitudeRate * Math.cos(latitude * RAD), latitudeRate);

function openTrack(packed: PackedTrack, near: number): Track {
  const rows: number[][] = [];
  const add = (row: number[]) => {
    const last = rows[rows.length - 1];
    // the first point of a stretch is the last of the one before
    if (last && row[0]! - last[0]! < 1e-3) return;
    if (last && last[7]! * row[7]! + last[8]! * row[8]! + last[9]! * row[9]! + last[10]! * row[10]! < 0) for (let i = 7; i < 11; i++) row[i] = -row[i]!;
    rows.push(row);
  };
  for (const leg of packed.legs) {
    if (!("from" in leg)) {
      const sum = leg.map(() => 0);
      const before = rows[rows.length - 1]?.[2] ?? near;
      const turns = 360 * Math.round((before - leg[2]![0]! * STEPS[2]) / 360);
      for (let i = 0; i < leg[0]!.length; i++) {
        for (const [k, column] of leg.entries()) sum[k] = sum[k]! + column[i]!;
        add(sum.map((one, k) => one * STEPS[k]! + (k === 2 ? turns : 0)));
      }
      continue;
    }
    const [t, x, y, z, u, v, w] = leg.from as readonly [number, number, number, number, number, number, number];
    let k = 0;
    coast({ t, position: [x, y, z], velocity: [u, v, w] }, leg.until, (state) => {
      const row: number[] = rowOf(state, rows[rows.length - 1]?.[2] ?? near);
      while (k < leg.turn.length - 2 && leg.turn[k + 1]![0]! < state.t) k++;
      const [a, b] = [leg.turn[k]!, leg.turn[k + 1] ?? leg.turn[k]!];
      const s = b[0]! > a[0]! ? Math.min(1, Math.max(0, (state.t - a[0]!) / (b[0]! - a[0]!))) : 0;
      const [qx, qy, qz, qw] = [1, 2, 3, 4].map((i) => a[i]! + (b[i]! - a[i]!) * s) as [number, number, number, number];
      const half = -headingOf(row[1]!, row[4]!, row[5]!) / 2;
      const [hy, hw] = [Math.sin(half), Math.cos(half)];
      const size = Math.hypot(qx, qy, qz, qw);
      row.push((hw * qx + hy * qz) / size, (hw * qy + hy * qw) / size, (hw * qz - hy * qx) / size, (hw * qw - hy * qy) / size);
      add(row);
    });
  }
  const column = (k: number) => Float64Array.from(rows, (row) => row[k]!);
  return {
    t: column(0),
    latitude: column(1),
    longitude: column(2),
    height: column(3),
    latitudeRate: column(4),
    longitudeRate: column(5),
    climb: column(6),
    turn: Float32Array.from(rows.flatMap((row) => row.slice(7))),
    pivot: packed.pivot,
    basis: packed.basis.map(([from, basis]) => [from, BASIS[basis]]),
    engines: packed.engines,
    ...(packed.tumble ? { tumble: packed.tumble } : {}),
    ending: packed.ending,
  };
}

/** Opens a stored flight. */
export function openFlight(packed: PackedFlight): FlightPath {
  const stack = openTrack(packed.tracks.stack, 0);
  const parted = stack.t[stack.t.length - 1]!;
  const near = stack.longitude[stack.longitude.length - 1]!;
  const tracks: Record<string, Track> & { stack: Track } = { stack };
  for (const [id, track] of Object.entries(packed.tracks)) if (track && id !== "stack") tracks[id] = openTrack(track, near);
  const crafts = (packed.crafts ?? [{ id: "ship", name: "Ship", nameJa: "宇宙船" }, { id: "booster", name: "Booster", nameJa: "ブースター" }]).map(
    (one): FlightCraft => ({ from: "stack", parted: tracks[one.id]?.t[0] ?? null, ending: (tracks[one.id] ?? stack).ending, mount: [0, one.id === "ship" ? packed.shipOnStack : 0, 0], share: one.id === "ship" ? 0 : 1, ...one }),
  );
  const events: FlightEvent[] = packed.events.map(([id, name, t, vehicle, basis, source, planned]) => ({ id, name, t, vehicle: VEHICLE[vehicle] ?? vehicle, basis: BASIS[basis], source: packed.sources[source]!, ...(planned === undefined ? {} : { planned }) }));
  return {
    id: packed.id,
    liftoff: packed.liftoff,
    parted,
    end: Math.max(...Object.values(tracks).map((track) => track.t[track.t.length - 1]!)),
    shipOnStack: packed.shipOnStack,
    crafts,
    tracks,
    events,
    within: packed.within,
  };
}
