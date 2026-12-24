// The flight on a flat map, for a browser without WebGL. It has the same members as the 3D view, so the element uses either.
import { craftAt, emptyState } from "../flightpath/state.ts";
import type { FlightPath } from "../flightpath/types.ts";
import type { CameraName } from "./cameras.ts";
import { WORLD } from "./world.ts";

const SVG = "http://www.w3.org/2000/svg";
const CRAFTS = ["booster", "ship"] as const;
type Craft = (typeof CRAFTS)[number];
/** Degrees of longitude either side of the map's edge that count as crossing it. */
const EDGE = 180;

const svg = (tag: string, className: string, into: Element): SVGElement => {
  const node = document.createElementNS(SVG, tag);
  node.setAttribute("class", className);
  into.appendChild(node);
  return node;
};

const wrapped = (longitude: number): number => longitude - 360 * Math.round(longitude / 360);

/** A line through places given as latitude and longitude, broken where it crosses the edge of the map. */
export function lineOf(latitude: ArrayLike<number>, longitude: ArrayLike<number>, count = latitude.length): string {
  let out = "";
  let last = Number.NaN;
  for (let i = 0; i < count; i++) {
    const x = wrapped(longitude[i]!);
    out += `${Math.abs(x - last) < EDGE ? "L" : "M"}${x.toFixed(3)} ${(-latitude[i]!).toFixed(3)}`;
    last = x;
  }
  return out;
}

/** The part of the map that shows a craft's whole path: x, y, width and height in degrees, y down. A path once round the Earth gets the whole map. */
export function boxOf(latitude: ArrayLike<number>, longitude: ArrayLike<number>): readonly [number, number, number, number] {
  let [west, east, south, north] = [1e9, -1e9, 90, -90];
  for (let i = 0; i < latitude.length; i++) {
    [west, east] = [Math.min(west, longitude[i]!), Math.max(east, longitude[i]!)];
    [south, north] = [Math.min(south, latitude[i]!), Math.max(north, latitude[i]!)];
  }
  if (west < -180 || east > 180) return [-180, -80, 360, 145];
  const [wide, tall] = [Math.max(3, (east - west) * 1.3), Math.max(2, (north - south) * 1.6)];
  return [(west + east - wide) / 2, -(north + south + tall) / 2, wide, tall];
}

export class FlatMap {
  readonly canvas = document.createElementNS(SVG, "svg");
  readonly drawn = { calls: 0, triangles: 0, geometries: 0, textures: 0 };
  marks: { craft: Craft; x: number; y: number; tall: number; lost: boolean }[] = [];
  private path: FlightPath | null = null;
  private lines: Record<Craft, { all: SVGElement; flown: SVGElement }>;
  private boxes: Partial<Record<Craft, readonly [number, number, number, number]>> = {};
  private size = { width: 1, height: 1 };

  constructor() {
    this.canvas.setAttribute("class", "flat");
    const land = svg("path", "land", this.canvas);
    land.setAttribute(
      "d",
      WORLD.map((ring) => {
        let [x, y] = [0, 0];
        let d = "";
        for (let i = 0; i < ring.length; i += 2) {
          x += ring[i]!;
          y += ring[i + 1]!;
          d += `${i ? "L" : "M"}${(x / 20).toFixed(2)} ${(-y / 20).toFixed(2)}`;
        }
        return `${d}Z`;
      }).join(""),
    );
    const line = (craft: Craft) => ({ all: svg("path", `way ${craft}`, this.canvas), flown: svg("path", `way ${craft} flown`, this.canvas) });
    this.lines = { booster: line("booster"), ship: line("ship") };
  }

  show(path: FlightPath): void {
    this.path = path;
    for (const craft of CRAFTS) {
      const track = path.tracks[craft];
      this.lines[craft].all.setAttribute("d", track ? lineOf(track.latitude, track.longitude) : "");
      this.boxes[craft] = track && boxOf(track.latitude, track.longitude);
    }
  }

  resize(width: number, height: number): void {
    this.size = { width, height };
  }

  draw(_line: unknown, t: number, _rate: number, { follow }: { follow: Craft; camera: CameraName }): void {
    const { path } = this;
    if (!path) return;
    const box = this.boxes[follow] ?? [-180, -80, 360, 145];
    this.canvas.setAttribute("viewBox", box.join(" "));
    const { width, height } = this.size;
    const scale = Math.min(width / box[2], height / box[3]);
    this.marks = [];
    for (const craft of CRAFTS) {
      const track = path.tracks[craft];
      if (!track) continue;
      const state = craftAt(path, craft, t, emptyState());
      let past = 0;
      while (past < track.t.length && track.t[past]! <= t) past++;
      const d = lineOf(track.latitude, track.longitude, past);
      this.lines[craft].flown.setAttribute("d", d && `${d}L${wrapped(state.longitude).toFixed(3)} ${(-state.latitude).toFixed(3)}`);
      const x = 0.5 + ((wrapped(state.longitude) - box[0] - box[2] / 2) * scale) / width;
      const y = 0.5 + ((-state.latitude - box[1] - box[3] / 2) * scale) / height;
      if (Math.abs(x - 0.5) < 0.5 && Math.abs(y - 0.5) < 0.5) this.marks.push({ craft, x, y, tall: 0, lost: track.ending === "lost" && state.phase === "ended" });
    }
  }

  /** A map has no dots to save. */
  ease(): void {}

  dispose(): void {
    this.canvas.remove();
  }
}
