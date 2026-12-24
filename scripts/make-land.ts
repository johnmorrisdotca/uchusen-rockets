// Packs the world's land the flight view draws when it has no picture of the Earth, from Natural Earth's rough outline (public domain). Writes src/replay/world.ts.
//   node scripts/make-land.ts <ne_110m_land.geojson>
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

type Point = readonly [number, number];
type Geometry = { type: "Polygon"; coordinates: Point[][] } | { type: "MultiPolygon"; coordinates: Point[][][] };

const file = process.argv[2];
if (!file) throw new Error("usage: make-land.ts <ne_110m_land.geojson>");
const UNIT = 0.05;

const rings = (JSON.parse(readFileSync(file, "utf8")) as { features: { geometry: Geometry }[] }).features.flatMap(({ geometry }) => (geometry.type === "Polygon" ? geometry.coordinates : geometry.coordinates.flat()));

/** Whole steps of a small unit, each point as its change from the one before. */
const packed = rings
  .map((ring) => {
    let last = [0, 0];
    return ring.flatMap((p) => {
      const here = p.map((v) => Math.round(v / UNIT));
      const step = [here[0]! - last[0]!, here[1]! - last[1]!];
      last = here;
      return step;
    });
  })
  .filter((ring) => ring.length > 6);
writeFileSync(new URL("../src/replay/world.ts", import.meta.url), `// The world's land in rough outline. Made by scripts/make-land.ts from Natural Earth (public domain). Each ring is longitude and latitude in steps of ${UNIT} degrees, each point as its change from the one before.\nexport const WORLD: readonly (readonly number[])[] = ${JSON.stringify(packed)};\n`);
console.log("world.ts", packed.length, "rings", packed.reduce((sum, ring) => sum + ring.length / 2, 0), "points");
