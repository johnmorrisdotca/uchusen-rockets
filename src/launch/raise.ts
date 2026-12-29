// A rocket from parts made ready to fly: its figures, its shapes craft by craft, and the live flight in which every stage and every booster can come apart from the rest. It loads only when such a rocket is asked for.
import { descriptionOf } from "../attrs.ts";
import { bellsOf } from "../engines.ts";
import type { FlightCraft, FlightPath, Track } from "../flightpath/types.ts";
import { craftAt } from "../flightpath/state.ts";
import type { Lathe, Piece } from "../model/pieces.ts";
import { shifted } from "../model/fleet/solids.ts";
import { partEntry } from "../model/registry.ts";
import { addScaled, length, sub } from "../physics/vector.ts";
import type { CraftDraw, Rocket } from "../replay/vehicles.ts";
import { countOf, enginesOf, type Fly, type Launch, launchOf, secondsOf, stageAt } from "./fly.ts";
import { blank, type Falling, fallingAt, Live, NEVER, type Open, type Turn } from "./live.ts";
import { type Built, builtOf, type Placed, type Refused } from "./own.ts";

/** One craft of the rocket: a stage by its number, or a booster by its kind. */
interface Row {
  id: string;
  stage: number;
  side: number | null;
  /** How far its foot is under the last stage's, and where it stands beside the middle, metres. */
  pivot: number;
  mount: FlightCraft["mount"];
  /** Square metres that the air meets for each kilogram once it is empty. */
  area: number;
}

/** How fast a booster is pushed away sideways, metres a second. No source gives it. */
const APART = 4;
/** Half the stand of a Falcon 9 is so wide, metres. */
const HOLDS = 1.85;

const drawOf = (parts: readonly Placed[], foot: number): CraftDraw => {
  const [stage, ...tops] = parts;
  const { part } = stage!;
  const [above, shed] = [[...partEntry(part.id)!.pieces()], [] as Piece[]];
  let [high, bare] = [part.height, part.height];
  for (const top of tops) {
    const [x, y, z] = top.at;
    const pieces = shifted(partEntry(top.part.id)!.pieces(), x, y - foot, z);
    high = Math.max(high, y - foot + top.part.height);
    if (top.part.kind === "fairing" || top.part.kind === "tower") shed.push(...pieces);
    else {
      above.push(...pieces);
      bare = Math.max(bare, y - foot + top.part.height);
    }
  }
  // a shell is cut in two down its middle, and what is fixed to it goes with one half
  const round = (piece: Piece): piece is Lathe => piece.kind === "lathe" && !piece.arc && !piece.at?.some(Boolean);
  const half = (from: number): Piece[] => shed.filter(round).map((piece) => ({ ...piece, arc: () => [from, from + Math.PI] }));
  const r = part.diameter / 2;
  // a painted model is one part, and shows only where its maker is not to be named
  const file = tops.length || part.painted?.credit !== null ? null : part.painted.file;
  return {
    pieces: above,
    file,
    height: high,
    radius: r,
    bells: bellsOf(above),
    tiled: part.kind === "ship",
    folding: above.some(({ move }) => move !== undefined),
    hull: [[r, 0], [r, bare]],
    cameras: [],
    ...(shed.length ? { sheds: { event: "fairing", pieces: [[...half(-Math.PI / 2), ...shed.filter((piece) => !round(piece))], half(Math.PI / 2)], height: bare } } : {}),
  };
};

/** The live flight of a rocket from parts. The whole of what still flies follows one track, from the foot of the last stage; what has left has its own. */
class Stacked extends Live {
  private rows: readonly Row[];
  private dropped = new Map<string, Falling>();

  constructor(launch: Launch, path: FlightPath, stood: Turn, rows: readonly Row[]) {
    super(launch, path, stood);
    this.rows = rows;
  }

  override start(fly: Fly): void {
    const { path, crafts, rows } = this;
    const at = secondsOf(fly);
    this.dropped.clear();
    for (const craft of crafts) craft.parted = null;
    path.parted = path.end = NEVER;
    path.events = [];
    path.tracks = { stack: blank(this.source.tracks.stack.pivot, at), ...Object.fromEntries(rows.map(({ id, pivot }) => [id, blank(pivot, at)])) };
    this.changed = true;
    for (const i of [0, 1] as const) this.write(path.tracks.stack, i, fly, at + (i - 1) / 30, this.turnOf(fly, at));
  }

  override keep(): () => void {
    const [back, dropped] = [super.keep(), new Map(this.dropped)];
    return () => {
      back();
      this.dropped = new Map(dropped);
    };
  }

  override follow(was: Fly, fly: Fly): void {
    const { path, crafts, launch, rows, dropped } = this;
    const [from, to] = [secondsOf(was), secondsOf(fly)];
    this.bares(was, fly);
    for (const [i, { id, stage, side }] of rows.entries()) {
      const gone = side === null ? fly.stage > stage : fly.sides![side]!.out !== null;
      if (!gone || dropped.has(id)) continue;
      const [own, whole] = [fallingAt(path, from, id), fallingAt(path, from, "stack")];
      const out = sub(own.position, whole.position);
      dropped.set(id, side === null ? own : { ...own, velocity: addScaled(own.velocity, out, APART / length(out)) });
      crafts[i]!.parted = from;
      this.changed = true;
    }
    const stack = path.tracks.stack as Open<Track>;
    const turn = this.turnOf(was, from);
    this.write(stack, 0, was, from, turn);
    this.write(stack, 1, fly, to, this.turnOf(fly, to));
    // each craft has its part of all the engines that burn
    const burning = rows.map(({ stage, side }) => {
      if (fly.end) return 0;
      if (side !== null) return fly.sides![side]!.out === null && fly.sides![side]!.power > 0.02 ? launch.rocket.sides![side]!.stage.engines : 0;
      return stage === fly.stage && fly.power > 0.02 ? enginesOf(launch, fly) : 0;
    });
    const all = burning.reduce((sum, one) => sum + one, 0);
    stack.engines = [[-NEVER, all]];
    for (const [i, { id, area }] of rows.entries()) {
      crafts[i]!.share = all ? burning[i]! / all : 0;
      const body = dropped.get(id);
      if (body) dropped.set(id, this.falls(path.tracks[id]!, body, area, from, to, crafts[i]!.parted === from ? turn : (Array.from(path.tracks[id]!.turn.subarray(4)) as unknown as Turn)));
    }
    if (fly.end === "broke" || fly.end === "fell") this.alone(fly, to);
  }

  /** It breaks: the stage that pushed is drawn in pieces, and the fire has the rest. */
  private alone(fly: Fly, t: number): void {
    for (const [i, { id, stage, side }] of this.rows.entries()) {
      if (this.dropped.has(id) || (side === null && stage === fly.stage)) continue;
      this.crafts[i]!.parted = t - 20;
      Object.assign(this.path.tracks[id]!, { t: Float64Array.of(t - 20, t - 19), ending: "lost" });
    }
    this.changed = true;
  }
}

export interface Raised extends Built {
  launch: Launch;
  live: Live;
  draws: Rocket;
}

/** The rocket that an element's attributes describe, ready on the pad of the flight at `path`. Nothing in them is trusted. */
export function raise(build: string, payload: number | null, path: FlightPath): Raised | Refused {
  const built = builtOf(descriptionOf({ build, rocket: "falcon-9", variant: "block-5" }), payload);
  if ("why" in built) return built;
  const { rocket, stacks, sides } = built;
  const last = countOf(rocket);
  const top = stacks[last - 1]![0]!.at[1];
  const areaOf = ({ part }: Placed, empty: number): number => (1.35 * part.diameter ** 2) / empty;
  const rows: Row[] = [
    ...stacks.map(([foot], k): Row => ({ id: k === last - 1 ? "ship" : `stage-${k + 1}`, stage: k + 1, side: null, pivot: top - foot!.at[1], mount: [0, 0, 0], area: areaOf(foot!, stageAt(rocket, k + 1).empty.value!) })),
    ...sides.flatMap((all, side) => all.map((one, i): Row => ({ id: `side-${side}-${i}`, stage: 1, side, pivot: top - one.at[1], mount: [one.at[0], 0, one.at[2]], area: areaOf(one, rocket.sides![side]!.stage.empty.value!) }))),
  ];
  const lowest = Math.max(...rows.map(({ pivot }) => pivot));
  // the cameras take their places from the real flight: here it is flown by a craft as tall as this one
  const { stack, ship } = path.tracks;
  const taller = (track: Track, pivot: number): Track => ({ ...track, height: track.height.map((h) => h + lowest - stack.pivot), pivot });
  const named = path.crafts.find(({ id }) => id === "ship")!;
  const source: FlightPath = {
    ...path,
    events: [],
    crafts: rows.map(({ id, mount }) => ({ ...named, id, mount, ending: "orbit" })),
    tracks: { stack: taller(stack, lowest), ...Object.fromEntries(rows.map(({ id, pivot }) => [id, taller(id === "ship" ? ship! : stack, pivot)])) },
  };
  const { latitude, longitude, height, turn } = craftAt(source, "stack", 0);
  const launch = launchOf(rocket, { latitude, longitude, height }, 0);
  const shapes = Object.fromEntries([...stacks, ...sides.flatMap((all) => all.map((one) => [one]))].map((parts, i) => [rows[i]!.id, drawOf(parts, parts[0]!.at[1])]));
  const reach = Math.max(...[...stacks.map(([foot]) => foot!).slice(0, 1), ...sides.flat()].map(({ at, part }) => Math.hypot(at[0], at[2]) + part.diameter / 2));
  const draws: Rocket = {
    booster: shapes["stage-1"]!,
    ship: shapes.ship!,
    others: shapes,
    mate: 0,
    pad: "stand",
    wide: Math.max(1, reach / HOLDS),
    // hydrogen and methane burn blue, and give more for each kilogram
    flame: rocket.first.engine.exhaustSpeed > 3_380 ? "methane" : "kerosene",
  };
  return { ...built, launch, live: new Stacked(launch, source, [...turn], rows), draws };
}
