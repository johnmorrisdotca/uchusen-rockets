// Makes the pictures of the ground the flight view shows from the air: for each launch site three square sheets, one inside the other, 8.5, 60 and 600 km from their middle to each side. Writes models/ground/<site>-<sheet>.webp.
// The land is photographs in the public domain: USGS The National Map (USDA aerial photographs) close by, NASA's Landsat WELD for the coast, NASA's Blue Marble for the region. The open sea in them has clouds, gaps and seams, so it is painted, lighter towards the shore.
//   node scripts/make-ground.ts <folder for the source files>
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const folder = process.argv[2];
if (!folder) throw new Error("usage: make-ground.ts <folder for the source files>");
mkdirSync(folder, { recursive: true });
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "models", "ground");
mkdirSync(out, { recursive: true });

/** The middle of the sheets, latitude and longitude, at the Cape between the launch pads and the landing pads, and from how far east of it on there is only sea, as a part of each sheet's reach. */
const SITES = { starbase: { at: [25.9961, -97.1544], sea: [0.32, 0.6, 2] }, cape: { at: [28.547, -80.5772], sea: [2, 0.75, 2] } } as const;
/** Reach in metres, dots along a side, and how hard it is pressed. */
const SHEETS = [
  { name: "site", reach: 8_500, size: 1536, quality: 0.52 },
  { name: "coast", reach: 60_000, size: 1024, quality: 0.5 },
  { name: "region", reach: 600_000, size: 1024, quality: 0.5 },
] as const;
const SOURCE = 2048;

type Box = readonly [number, number, number, number];
const nasa = (layer: string, time = "") => ([w, s, e, n]: Box) =>
  `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&SRS=EPSG:4326&FORMAT=image/jpeg&WIDTH=${SOURCE}&HEIGHT=${SOURCE}&BBOX=${w},${s},${e},${n}&LAYERS=${layer}&STYLES=${time}`;
const LINKS = {
  // this one widens a box that has not the picture's own shape
  site: ([w, s, e, n]: Box) => `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export?bbox=${w},${s},${e},${n}&bboxSR=4326&imageSR=4326&size=${1.5 * SOURCE},${Math.round((1.5 * SOURCE * (n - s)) / (e - w))}&format=jpg&f=image`,
  coast: nasa("Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual", "&TIME=2000-12-01"),
  region: nasa("BlueMarble_NextGeneration"),
};

interface Job {
  url: string;
  box: Box;
  at: readonly [number, number];
  reach: number;
  size: number;
  quality: number;
  sheet: string;
  sea: number;
}

/** Runs in the page: it has the canvas that reads the photographs and writes the sheets. */
async function make(job: Job): Promise<string> {
  const { size, reach, sheet } = job;
  const picture = new Image();
  picture.src = job.url;
  await picture.decode();
  const from = new OffscreenCanvas(picture.width, picture.height).getContext("2d")!;
  from.drawImage(picture, 0, 0);
  const source = from.getImageData(0, 0, picture.width, picture.height).data;
  const rad = Math.PI / 180;
  const [lat0, lon0] = [job.at[0] * rad, job.at[1] * rad];
  const [w, s, e, n] = job.box;
  const [squash, middle] = [0.99330562, 6_371_000];
  const long = 6_378_137 / Math.sqrt(1 - (1 - squash) * Math.sin(lat0) ** 2);
  const pad = [long * Math.cos(lat0), 0, long * squash * Math.sin(lat0)];
  const rgb = new Float32Array(size * size * 3);
  // each dot is the mean of four, looked up where the flat sheet meets the round Earth
  for (let i = 0; i < size * size; i++)
    for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]] as const) {
      const x = (((i % size) + a) / size) * 2 * reach - reach;
      const z = ((Math.floor(i / size) + b) / size) * 2 * reach - reach;
      const y = Math.sqrt(middle * middle - x * x - z * z) - middle;
      const p = [pad[0]! + y * Math.cos(lat0) + z * Math.sin(lat0), x, pad[2]! + y * Math.sin(lat0) - z * Math.cos(lat0)];
      const lat = Math.atan2(p[2]!, Math.hypot(p[0]!, p[1]!) * squash) / rad;
      const lon = (lon0 + Math.atan2(p[1]!, p[0]!)) / rad;
      const u = Math.min(picture.width - 1, Math.max(0, Math.floor(((lon - w) / (e - w)) * picture.width)));
      const v = Math.min(picture.height - 1, Math.max(0, Math.floor(((n - lat) / (n - s)) * picture.height)));
      for (let k = 0; k < 3; k++) rgb[i * 3 + k]! += source[(v * picture.width + u) * 4 + k]! / 4;
    }
  // water: everything blue or black that joins on to the open sea
  const [red, green, blue] = [(i: number) => rgb[i * 3]!, (i: number) => rgb[i * 3 + 1]!, (i: number) => rgb[i * 3 + 2]!];
  const empty = (i: number) => red(i) > 246 && green(i) > 246 && blue(i) > 246;
  const open = (i: number) => (i % size) / size > 0.5 + job.sea / 2;
  const watery = (i: number) => open(i) || empty(i) || (sheet === "site" ? blue(i) > red(i) + 14 : sheet === "coast" ? red(i) < 75 && blue(i) >= red(i) - 1 : red(i) < 60 && blue(i) >= red(i) - 1);
  const water = new Uint8Array(size * size);
  const queue: number[] = [];
  for (let k = 0; k < size; k++) for (const i of [k * size + size - 1, ...(sheet === "region" ? [(size - 1) * size + k] : [])]) if (watery(i)) queue.push(i);
  for (const i of queue) water[i] = 1;
  const next = (i: number) => [i % size ? i - 1 : -1, i % size < size - 1 ? i + 1 : -1, i - size, i + size].filter((k) => k >= 0 && k < size * size);
  while (queue.length) for (const k of next(queue.pop()!)) if (!water[k] && watery(k)) [water[k]] = [1, queue.push(k)];
  // specks in the sea are ships, clouds and seams
  const seen = new Uint8Array(size * size);
  for (let i = 0; i < size * size; i++) {
    if (water[i] || seen[i]) continue;
    const speck = [i];
    seen[i] = 1;
    for (let at = 0; at < speck.length; at++) for (const k of next(speck[at]!)) if (!water[k] && !seen[k]) [seen[k]] = [1, speck.push(k)];
    if (speck.length < (sheet === "region" ? 60 : sheet === "coast" ? 1_200 : 260)) for (const k of speck) water[k] = 1;
  }
  // how far each dot of water is from the shore, metres
  const off = Float32Array.from(water, (one) => (one ? 1e9 : 0));
  const step = (2 * reach) / size;
  const pass = (i: number, sides: readonly (readonly [number, number])[]) => {
    for (const [dx, dy] of sides) {
      const [x, y] = [(i % size) + dx, Math.floor(i / size) + dy];
      if (x >= 0 && y >= 0 && x < size && y < size) off[i] = Math.min(off[i]!, off[y * size + x]! + step * Math.hypot(dx, dy));
    }
  };
  for (let i = 0; i < size * size; i++) pass(i, [[-1, 0], [0, -1], [-1, -1], [1, -1]]);
  for (let i = size * size - 1; i >= 0; i--) pass(i, [[1, 0], [0, 1], [1, 1], [-1, 1]]);
  // the land of the three photographs brought to about the same light
  let count = 0;
  const mean = [0, 0, 0];
  for (let i = 0; i < size * size; i++)
    if (!water[i] && red(i) + green(i) + blue(i) > 60) {
      count++;
      for (let k = 0; k < 3; k++) mean[k]! += rgb[i * 3 + k]!;
    }
  const goal = job.at[1] < -90 ? [130, 130, 94] : [104, 112, 78];
  const gain = sheet === "region" ? [1.36, 1.42, 1.42] : goal.map((one, k) => (one / (mean[k]! / count)) ** 0.85);
  const DEPTHS = [[0, 92, 146, 142], [500, 66, 124, 130], [2_500, 42, 96, 112], [9_000, 28, 74, 98], [40_000, 19, 55, 82], [150_000, 14, 44, 72], [1e10, 14, 44, 72]] as const;
  const depth = (far: number, k: 1 | 2 | 3) => {
    const at = Math.max(1, DEPTHS.findIndex((one) => one[0] >= far));
    const [a, b] = [DEPTHS[at - 1]!, DEPTHS[at]!];
    return a[k] + ((b[k] - a[k]) * (far - a[0])) / (b[0] - a[0]);
  };
  const ease = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const canvas = new OffscreenCanvas(size, size);
  const to = canvas.getContext("2d")!;
  const image = to.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const c = [red(i), green(i), blue(i)];
    let wet = Boolean(water[i]);
    if (wet) {
      // near the shore the photograph's own water and surf; banks and reefs that shine through stay too
      const keep = empty(i) || open(i) ? 0 : sheet === "site" ? 1 - ease(250, 1_100, off[i]!) : sheet === "region" ? ease(45, 110, c[1]!) : Math.max(...c) < 34 ? 0 : 0.45 * (1 - ease(1_500, 5_000, off[i]!));
      for (let k = 0; k < 3; k++) c[k] = c[k]! * keep + depth(off[i]!, (k + 1) as 1 | 2 | 3) * (1 - keep);
    } else if (Math.max(...c) < (sheet === "region" ? 14 : 30)) {
      // a lake the photograph has no light from
      [c[0], c[1], c[2]] = [40, 68, 74];
      wet = true;
    } else {
      wet = c[2]! > c[0]! + 12;
      for (let k = 0; k < 3; k++) c[k]! *= gain[k]!;
      // Landsat's bare ground is pinker than the aerial photographs': brought to their tan and green
      if (sheet === "coast" && c[0]! > c[1]!) [c[0], c[2]] = [c[1]! + (c[0]! - c[1]!) * 0.3, Math.min(c[2]!, c[1]! * 0.8)];
    }
    // the view tells water from land by its colour: only water is bluer than it is red
    const level = (c[0]! + c[2]!) / 2;
    if (wet && c[2]! < c[0]! + 20) [c[0], c[2]] = [level - 10, level + 10];
    if (!wet && c[2]! > c[0]! - 5) [c[0], c[2]] = [level + 2.5, level - 2.5];
    image.data.set([...c.map((one) => Math.min(255, Math.max(0, one))), 255], i * 4);
  }
  to.putImageData(image, 0, 0);
  const blob = await canvas.convertToBlob({ type: "image/webp", quality: job.quality });
  let text = "";
  for (const byte of new Uint8Array(await blob.arrayBuffer())) text += String.fromCharCode(byte);
  return btoa(text);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const [site, { at, sea }] of Object.entries(SITES))
    for (const [i, { name, reach, size, quality }] of SHEETS.entries()) {
      const wide = (reach * 1.12) / 111_132;
      const across = wide / Math.cos((Math.abs(at[0]) + wide) * (Math.PI / 180));
      const box = [at[1] - across, at[0] - wide, at[1] + across, at[0] + wide].map((one) => Number(one.toFixed(6))) as unknown as Box;
      const file = join(folder, `${site}-${name}.jpg`);
      if (!existsSync(file)) {
        const answer = await fetch(LINKS[name](box));
        if (!answer.ok || !answer.headers.get("content-type")?.startsWith("image/")) throw new Error(`${site} ${name}: ${answer.status}`);
        writeFileSync(file, new Uint8Array(await answer.arrayBuffer()));
      }
      const url = `data:image/jpeg;base64,${readFileSync(file).toString("base64")}`;
      const to = join(out, `${site}-${name}.webp`);
      writeFileSync(to, Buffer.from(await page.evaluate(make, { url, box, at, reach, size, quality, sheet: name, sea: sea[i]! }), "base64"));
      console.log(`${to}: ${statSync(to).size} bytes`);
    }
} finally {
  await browser.close();
}
