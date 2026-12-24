// Makes the ground of the landing on the Moon: its heights in three sheets, one inside the other, and how bright it is close to the landing place. Writes models/ground/tranquility.bin and two pictures beside it.
// Measured by NASA's Lunar Reconnaissance Orbiter, all in the public domain: the terrain model and the high-Sun mosaic of the Apollo 11 site from its narrow-angle cameras (LROC, NAC_DTM_APOLLO11 and NAC_ROI_APOLLO11HIB_E006N0235), and the laser heights (LOLA, LDEM_128) for the land beyond. NOTICE.md has the credit.
//   node scripts/make-moon-ground.ts <folder for the source files>
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";
import { chromium } from "@playwright/test";
import { EAGLE, SHEETS } from "../src/moon/sheets.ts";

const folder = process.argv[2];
if (!folder) throw new Error("usage: make-moon-ground.ts <folder for the source files>");
mkdirSync(folder, { recursive: true });
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "models", "ground");

const LROC = "https://pds.mcp.nasa.gov/data/store/img/lunar_reconnaissance_orbiter/pds4/lroc/lro-l-lroc-5-rdr/LROLRC_2001";
const RAD = Math.PI / 180;
/** Metres in a degree on the sphere that every one of these maps is drawn on. */
const DEGREE = 1_737_400 * RAD;

/** Rows of a file that has them one after the other. Only those are fetched. */
async function rows(name: string, url: string, start: number, row: number, from: number, to: number): Promise<ArrayBuffer> {
  const file = join(folder!, name);
  if (!existsSync(file)) {
    const got = await fetch(url, { headers: { Range: `bytes=${start + from * row}-${start + to * row - 1}` } });
    if (got.status !== 206) throw new Error(`${url}: ${got.status}`);
    writeFileSync(file, Buffer.from(await got.arrayBuffer()));
  }
  const bytes = readFileSync(file);
  if (bytes.length !== (to - from) * row) throw new Error(`${name} has ${bytes.length} bytes`);
  return new Uint8Array(bytes).buffer;
}

/** The value between the four dots round a place on a map, column and row. */
function between(at: (column: number, row: number) => number, x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}

const coslat = Math.cos(EAGLE.latitude * RAD);
// where each map has its first row and column, from the tags of its own file
const MODEL = { west: -4_748_754, north: 37_496, step: 2, across: 2111, from: 6618, to: 10_409, at: 180, squeeze: Math.cos(1 * RAD) };
const MOSAIC = { west: -1572, north: 33_832, step: 0.4, across: 6950, from: 30_200, to: 36_750, at: 23.5, squeeze: Math.cos(0.6 * RAD) };
const LASER = { across: 46_080, from: 88 * 128, to: 91 * 128 };

const model = new Float32Array(await rows("terrain.bin", `${LROC}/DATA/SDP/NAC_DTM/APOLLO11/NAC_DTM_APOLLO11.TIF`, 112_495, 4 * MODEL.across, MODEL.from, MODEL.to));
const mosaic = new Uint8Array(await rows("mosaic.bin", `${LROC}/EXTRAS/BROWSE/NAC_ROI/APOLLO11HIB/NAC_ROI_APOLLO11HIB_E006N0235.TIF`, 588_673, MOSAIC.across, MOSAIC.from, MOSAIC.to));
const laser = new Int16Array(await rows("laser.bin", "https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/IMG/LDEM_128.IMG", 0, 2 * LASER.across, LASER.from, LASER.to));

/** Column and row on one of the camera's maps, for a place so many metres east and north of where Eagle stood. */
const on = ({ west, north, step, at, squeeze, from }: typeof MODEL, east: number, up: number): [number, number] => [
  ((EAGLE.longitude - at) * DEGREE * squeeze + (east * squeeze) / coslat - west) / step - 0.5,
  (north - EAGLE.latitude * DEGREE - up) / step - 0.5 - from,
];
const beam = (east: number, north: number): number => between((i, j) => laser[j * LASER.across + i]! / 2, (EAGLE.longitude + east / (DEGREE * coslat)) * 128 - 0.5, (2 - EAGLE.latitude - north / DEGREE) * 128 - 0.5);

const seen = (east: number, north: number): number => between((i, j) => (i < 0 || j < 0 || i >= MODEL.across || j >= MODEL.to - MODEL.from ? Number.NaN : model[j * MODEL.across + i]!), ...on(MODEL, east, north));
const known = (high: number): boolean => high > -1e4 && high < 1e4;

/** The terrain model is a strip from north to south. Past its two sides are the laser's heights, and its last 120 metres go over from the one to the other. */
const camera = (east: number, north: number): number => {
  const high = seen(east, north);
  if (!known(high)) return beam(east, north);
  let edge = 2;
  while (edge < 120 && known(seen(east + edge, north)) && known(seen(east - edge, north))) edge += 2;
  return edge < 120 ? beam(east, north) + (edge / 120) * (high - beam(east, north)) : high;
};

const zero = camera(0, 0);
const packed = SHEETS.map(({ name, west, north, across, down, step, unit }) => {
  const heightOf = name === "wide" ? beam : camera;
  const low = Buffer.alloc(across * down);
  const high = Buffer.alloc(across * down);
  const all = new Int32Array(across * down);
  for (let j = 0; j < down; j++)
    for (let i = 0; i < across; i++) {
      const here = Math.round((heightOf(west + i * step, north - j * step) - zero) / unit);
      if (!(Math.abs(here) < 32_000)) throw new Error(`${name}: no height at ${i}, ${j}`);
      all[j * across + i] = here;
      // what is kept is how far a height is from the one its neighbours foretell
      const [left, above, corner] = [i ? all[j * across + i - 1]! : 0, j ? all[(j - 1) * across + i]! : 0, i && j ? all[(j - 1) * across + i - 1]! : 0];
      const off = here - (i && j ? left + above - corner : i ? left : above);
      const kept = (off << 1) ^ (off >> 31);
      low[j * across + i] = kept & 255;
      high[j * across + i] = kept >> 8;
    }
  console.log(`${name}: ${across} by ${down}, from ${(Math.min(...sample(all)) * unit).toFixed(1)} to ${(Math.max(...sample(all)) * unit).toFixed(1)} m`);
  return Buffer.concat([low, high]);
});
function sample(all: Int32Array): number[] {
  return Array.from({ length: 9000 }, (_, i) => all[Math.floor((i / 9000) * all.length)]!);
}
const heights = deflateRawSync(Buffer.concat(packed), { level: 9 });
writeFileSync(join(out, "tranquility.bin"), heights);
console.log(`tranquility.bin: ${Math.round(heights.length / 1024)} KB`);

// How bright the ground itself is: the mosaic's Sun was high but not overhead, so what the slopes did to the light is taken out again.
const light = (east: number, north: number, reach: number): number => {
  let sum = 0;
  let n = 0;
  for (let b = -reach + 0.2; b < reach; b += 0.4)
    for (let a = -reach + 0.2; a < reach; a += 0.4) {
      const [i, j] = on(MOSAIC, east + a, north + b).map(Math.round) as [number, number];
      sum += mosaic[Math.min(MOSAIC.to - MOSAIC.from - 1, Math.max(0, j)) * MOSAIC.across + Math.min(MOSAIC.across - 1, Math.max(0, i))]!;
      n++;
    }
  return sum / n;
};
const slope = (east: number, north: number): [number, number] => [(camera(east + 3, north) - camera(east - 3, north)) / 6, (camera(east, north + 3) - camera(east, north - 3)) / 6];
// the light on a slope as a part of the light on flat ground: the best fit over the whole near sheet
const s = [0, 0, 0, 0, 0, 0, 0, 0];
for (let north = -480; north <= 480; north += 6)
  for (let east = -480; east <= 960; east += 6) {
    const [x, y] = slope(east, north);
    if (Math.hypot(x, y) > 0.35) continue;
    const l = light(east, north, 2);
    for (const [i, add] of [x * x, x * y, y * y, x, y, x * l, y * l, l].entries()) s[i]! += add;
  }
const count = 161 * 241;
const mean = s[7]! / count;
const [xx, xy, yy] = [s[0]! - (s[3]! * s[3]!) / count, s[1]! - (s[3]! * s[4]!) / count, s[2]! - (s[4]! * s[4]!) / count];
const [xl, yl] = [s[5]! - s[3]! * mean, s[6]! - s[4]! * mean];
const [byEast, byNorth] = [(xl * yy - yl * xy) / (xx * yy - xy * xy) / mean, (yl * xx - xl * xy) / (xx * yy - xy * xy) / mean];
console.log(`mean light ${mean.toFixed(1)}, a slope of 1 to the east changes it by ${byEast.toFixed(2)}, to the north by ${byNorth.toFixed(2)}`);

/** Grey 128 is the mean; the middle sheet's picture has it again where the mosaic ends. */
const PICTURES = [
  { name: "near", west: -512, north: 512, across: 1024, down: 683, step: 1.5, quality: 0.6 },
  { name: "middle", west: -632, north: 1280, across: 438, down: 640, step: 4, quality: 0.6 },
] as const;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const { name, west, north, across, down, step, quality } of PICTURES) {
  const grey = Buffer.alloc(across * down);
  for (let j = 0; j < down; j++)
    for (let i = 0; i < across; i++) {
      const [e, n] = [west + (i + 0.5) * step, north - (j + 0.5) * step];
      const [x, y] = slope(e, n);
      const flat = light(e, n, step / 2) / Math.min(1.6, Math.max(0.5, 1 + byEast * x + byNorth * y));
      grey[j * across + i] = Math.min(255, Math.max(0, Math.round((128 * flat) / mean)));
    }
  const link = await page.evaluate(
    async ([text, w, h, q]) => {
      const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
      const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
      const pixels = new Uint8ClampedArray(w * h * 4);
      for (let i = 0; i < w * h; i++) pixels.set([bytes[i]!, bytes[i]!, bytes[i]!, 255], i * 4);
      canvas.getContext("2d")!.putImageData(new ImageData(pixels, w, h), 0, 0);
      return canvas.toDataURL("image/webp", q);
    },
    [grey.toString("base64"), across, down, quality] as const,
  );
  const file = Buffer.from(link.split(",")[1]!, "base64");
  writeFileSync(join(out, `tranquility-${name}.webp`), file);
  console.log(`tranquility-${name}.webp: ${Math.round(file.length / 1024)} KB`);
}
await browser.close();
