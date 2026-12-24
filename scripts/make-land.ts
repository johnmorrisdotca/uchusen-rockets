// Cuts the land the flight view paints from Natural Earth's outlines (public domain): the whole world in rough outline, and the coast round Starbase finely. Writes src/replay/world.ts and src/replay/coast.ts.
//   node scripts/make-land.ts <ne_110m_land.geojson> <ne_10m_land.geojson>
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

type Point = readonly [number, number];
type Geometry = { type: "Polygon"; coordinates: Point[][] } | { type: "MultiPolygon"; coordinates: Point[][][] };

const [roughFile, fineFile] = process.argv.slice(2);
if (!roughFile || !fineFile) throw new Error("usage: make-land.ts <ne_110m_land.geojson> <ne_10m_land.geojson>");

/** West, south, east, north. */
const BOX = [-98.3, 25.1, -96.2, 26.95] as const;
/** How far a line may move when its points are thinned, degrees: about 60 m. */
const FINE = 0.0006;

const ringsOf = (file: string): Point[][] =>
  (JSON.parse(readFileSync(file, "utf8")) as { features: { geometry: Geometry }[] }).features.flatMap(({ geometry }) => (geometry.type === "Polygon" ? geometry.coordinates : geometry.coordinates.flat()));

/** The part of a ring inside the box, one side at a time. */
function clip(ring: readonly Point[]): Point[] {
  let out: Point[] = [...ring];
  const sides: readonly (readonly [0 | 1, number, 1 | -1])[] = [[0, BOX[0], 1], [0, BOX[2], -1], [1, BOX[1], 1], [1, BOX[3], -1]];
  for (const [axis, at, sign] of sides) {
    const from = out;
    out = [];
    from.forEach((b, i) => {
      const a = from[(i + from.length - 1) % from.length]!;
      const [inA, inB] = [(a[axis] - at) * sign >= 0, (b[axis] - at) * sign >= 0];
      if (inA !== inB) {
        const s = (at - a[axis]) / (b[axis] - a[axis]);
        out.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]);
      }
      if (inB) out.push(b);
    });
  }
  return out;
}

/** Fewer points, none of the dropped ones further than `least` from the line. */
function thin(line: readonly Point[], least: number): Point[] {
  if (line.length < 3) return [...line];
  const [a, b] = [line[0]!, line[line.length - 1]!];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const size = Math.hypot(dx, dy);
  let far = 0;
  let at = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const p = line[i]!;
    const away = size ? Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / size : Math.hypot(p[0] - a[0], p[1] - a[1]);
    if (away > far) [far, at] = [away, i];
  }
  return far <= least ? [a, b] : [...thin(line.slice(0, at + 1), least).slice(0, -1), ...thin(line.slice(at), least)];
}

/** Whole steps of a small unit, each point as its change from the one before. */
const pack = (ring: readonly Point[], unit: number): number[] => {
  let last = [0, 0];
  return ring.flatMap((p) => {
    const here = p.map((v) => Math.round(v / unit));
    const step = [here[0]! - last[0]!, here[1]! - last[1]!];
    last = here;
    return step;
  });
};

const write = (file: string, about: string, name: string, unit: number, rings: readonly Point[][]) => {
  const packed = rings.map((ring) => pack(ring, unit)).filter((ring) => ring.length > 6);
  writeFileSync(new URL(`../src/replay/${file}`, import.meta.url), `// ${about} Made by scripts/make-land.ts from Natural Earth (public domain). Each ring is longitude and latitude in steps of ${unit} degrees, each point as its change from the one before.\nexport const ${name}: readonly (readonly number[])[] = ${JSON.stringify(packed)};\n`);
  console.log(file, packed.length, "rings", packed.reduce((sum, ring) => sum + ring.length / 2, 0), "points");
};

write("world.ts", "The world's land in rough outline.", "WORLD", 0.05, ringsOf(roughFile));
write("coast.ts", "The coast round Starbase, from the Rio Grande's mouth to the lagoon behind Padre Island.", "COAST", 0.0001, ringsOf(fineFile).map(clip).filter((ring) => ring.length > 2).map((ring) => { const half = Math.floor(ring.length / 2); return [...thin(ring.slice(0, half + 1), FINE).slice(0, -1), ...thin(ring.slice(half), FINE)]; }));
