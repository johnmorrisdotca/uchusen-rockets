// Draws a check sheet of a flight path as an SVG: the ground track on the coastlines, and height and speed against time with every sourced point. For looking at, never shipped.
//   node scripts/flightpath/plot.ts <coastlines.geojson> <folder> [flight ...]
// The coastlines are any GeoJSON of land, such as Natural Earth's.
import { readFileSync, writeFileSync } from "node:fs";
import { FLIGHT_PATHS, loadFlightPath } from "../../src/flightpath/index.ts";
import { craftAt, emptyState } from "../../src/flightpath/state.ts";
import type { FlightPath, Vehicle } from "../../src/flightpath/types.ts";
import type { Reading } from "./ascent.ts";
import { readingsOf } from "./flight.ts";
import { type FlightFacts, FLIGHTS } from "./flights.ts";

const [coastFile, folder, ...asked] = process.argv.slice(2);
if (!coastFile || !folder) throw new Error("usage: plot.ts <coastlines.geojson> <folder> [flight ...]");

const INK = { surface: "#ffffff", text: "#191919", second: "#666666", grid: "#e6e6e6", land: "#eceae4", shore: "#b9b5aa" };
const COLOUR: Record<Vehicle, string> = { stack: "#00b894", booster: "#f47230", ship: "#257de0" };
const NAME: Record<Vehicle, string> = { stack: "Stack", booster: "Booster", ship: "Ship" };

type Point = readonly [number, number];
interface Panel {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  across: readonly [number, number];
  up: readonly [number, number];
  unit?: (t: number) => string;
  /** The size of the steps across, where the usual ones read badly. */
  steps?: number;
}

const rings: Point[][] = [];
const geo = JSON.parse(readFileSync(coastFile, "utf8")) as { features: { geometry: { type: string; coordinates: unknown } }[] };
for (const { geometry } of geo.features) {
  const polygons = (geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates) as Point[][][];
  for (const polygon of polygons) rings.push(...polygon);
}

const drop = (i: number) => (i % 2 ? 1 : -1) * (18 + 16 * ((i >> 1) % 4));
const nice = (span: number, count: number) => {
  const raw = span / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((one) => one * power).find((one) => one >= raw)!;
};
const esc = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
let clips = 0;

function draw(panel: Panel, body: (x: (v: number) => number, y: (v: number) => number) => string): string {
  const { x, y, w, h, across, up } = panel;
  const px = (v: number) => x + ((v - across[0]) / (across[1] - across[0])) * w;
  const py = (v: number) => y + h - ((v - up[0]) / (up[1] - up[0])) * h;
  const id = `c${clips++}`;
  let out = `<text x="${x}" y="${y - 12}" font-size="17" font-weight="600" fill="${INK.text}">${esc(panel.title)}</text><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`;
  const [sx, sy] = [panel.steps ?? nice(across[1] - across[0], w / 110), nice(up[1] - up[0], h / 45)];
  let grid = "";
  let ticks = "";
  for (let v = Math.ceil(across[0] / sx) * sx; v <= across[1] + 1e-9; v += sx) {
    grid += `<path d="M${px(v).toFixed(1)} ${y}V${y + h}" stroke="${INK.grid}"/>`;
    ticks += `<text x="${px(v).toFixed(1)}" y="${y + h + 18}" font-size="13" text-anchor="middle" fill="${INK.second}">${panel.unit ? panel.unit(v) : +v.toFixed(4)}</text>`;
  }
  for (let v = Math.ceil(up[0] / sy) * sy; v <= up[1] + 1e-9; v += sy) {
    grid += `<path d="M${x} ${py(v).toFixed(1)}H${x + w}" stroke="${INK.grid}"/>`;
    ticks += `<text x="${x - 8}" y="${(py(v) + 4).toFixed(1)}" font-size="13" text-anchor="end" fill="${INK.second}">${(+v.toFixed(4)).toLocaleString("en")}</text>`;
  }
  const inside = body(px, py);
  const [under, over] = inside.includes("<!--grid-->") ? inside.split("<!--grid-->") : ["", inside];
  out += `<g clip-path="url(#${id})">${under}${grid}${over}</g>${ticks}`;
  return out;
}

const line = (points: readonly Point[], colour: string, x: (v: number) => number, y: (v: number) => number, dash = "") =>
  points.length ? `<path d="${points.map(([a, b], i) => `${i && Math.abs(a - points[i - 1]![0]) < 180 ? "L" : "M"}${x(a).toFixed(1)} ${y(b).toFixed(1)}`).join("")}" fill="none" stroke="${colour}" stroke-width="2" stroke-linejoin="round"${dash}/>` : "";
const dot = (cx: number, cy: number, colour: string, open = false, r = 3) => `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${open ? INK.surface : colour}" stroke="${open ? colour : INK.surface}" stroke-width="${open ? 1.6 : 0.6}"/>`;
const land = (x: (v: number) => number, y: (v: number) => number) => `<path d="${rings.map((ring) => `${ring.map(([a, b], i) => `${i ? "L" : "M"}${x(a).toFixed(1)} ${y(b).toFixed(1)}`).join("")}Z`).join("")}" fill="${INK.land}" stroke="${INK.shore}" stroke-width="1" fill-rule="evenodd"/>`;
/** The same longitude, counted on from the date line where that is closer. */
const nearTo = (longitude: number, middle: number) => longitude + 360 * Math.round((middle - longitude) / 360);

function sheet(facts: FlightFacts, path: FlightPath): string {
  const read = readingsOf(facts);
  const state = emptyState();
  const crafts = (["stack", "booster", "ship"] as const).filter((one) => path.tracks[one]);
  const span = (vehicle: Vehicle): readonly [number, number] => {
    const { t } = path.tracks[vehicle]!;
    return [t[0]!, t.at(-1)!];
  };
  const sample = (vehicle: Vehicle, from: number, to: number, pick: (s: typeof state) => Point, count = 1500): Point[] => {
    const [a, b] = span(vehicle);
    const [low, high] = [Math.max(a, from), Math.min(b, to)];
    if (high <= low) return [];
    return Array.from({ length: count + 1 }, (_, i) => pick(craftAt(path, vehicle, low + ((high - low) * i) / count, state)));
  };
  const height = (vehicle: Vehicle, from: number, to: number) => sample(vehicle, from, to, (s) => [s.t, s.height / 1000]);
  const speed = (vehicle: Vehicle, from: number, to: number) => sample(vehicle, from, to, (s) => [s.t, s.speed * 3.6]);
  const ground = (vehicle: Vehicle, from: number, to: number) => sample(vehicle, from, to, (s) => [s.longitude, s.latitude], 4000);
  const readings = (vehicle: Vehicle): readonly Reading[] => (vehicle === "ship" ? read.ship.filter(([t]) => t > path.parted) : read.booster.filter(([t]) => (vehicle === "stack" ? t <= path.parted : t > path.parted)));
  const events = path.events;

  const chart = (x: number, y: number, w: number, h: number, what: "height" | "speed", from: number, to: number, title: string, shown = crafts, top?: number, labels = false) => {
    const lines = shown.map((one) => (what === "height" ? height : speed)(one, from, to));
    const points = shown.map((one) => readings(one).filter(([t, kmh, km]) => t >= from && t <= to && (what === "height" ? km : kmh) !== null).map(([t, kmh, km]): Point => [t, what === "height" ? km! : kmh!]));
    const most = top ?? Math.max(...lines.flat().map((one) => one[1]), ...points.flat().map((one) => one[1])) * 1.06;
    const long = to - from > 8000;
    return draw({ x, y, w, h, title, across: [from, to], up: [0, most], ...(long ? { steps: 3600 * (to - from > 40_000 ? 2 : to - from > 16_000 ? 0.5 : 0.25) } : {}), unit: long ? (t) => `${+(t / 3600).toFixed(2)} h` : (t) => `${+t.toFixed(2)} s` }, (px, py) => {
      const marks = events
        .filter((one) => shown.includes(one.vehicle) && one.t >= from && one.t <= to)
        .map((one, i) => {
          const s = craftAt(path, one.vehicle, one.t, state);
          const v = what === "height" ? s.height / 1000 : s.speed * 3.6;
          const at = [px(one.t), py(v)] as const;
          const row = 14 + (i % 7) * 17;
          return `${labels ? `<path d="M${at[0].toFixed(1)} ${y + row + 3}V${at[1].toFixed(1)}" stroke="${INK.second}" stroke-width="0.7" stroke-dasharray="2 3"/><text x="${(at[0] + (at[0] > x + w - 150 ? -4 : 4)).toFixed(1)}" y="${y + row}" font-size="12" text-anchor="${at[0] > x + w - 150 ? "end" : "start"}" fill="${INK.text}">${esc(one.name)}</text>` : ""}${dot(at[0], at[1], one.basis === "calculated" ? INK.second : COLOUR[one.vehicle], one.basis !== "recorded", 4.5)}`;
        });
      return lines.map((list, i) => line(list, COLOUR[shown[i]!], px, py)).join("") + points.map((list) => list.map(([a, b]) => dot(px(a), py(b), INK.text, false, 1.8)).join("")).join("") + marks.join("");
    });
  };

  const map = (x: number, y: number, w: number, h: number, title: string, across: readonly [number, number], up: readonly [number, number], from: number, to: number, labels: boolean) =>
    draw({ x, y, w, h, title, across, up, unit: (v) => `${+v.toFixed(3)}°` }, (px, py) => {
      const middle = (across[0] + across[1]) / 2;
      const tracks = crafts.map((one) => line(ground(one, from, to).map(([a, b]): Point => [nearTo(a, middle), b]), COLOUR[one], px, py)).join("");
      const marks = events
        .filter((one) => one.t >= from && one.t <= to)
        .map((one, i) => {
          const s = craftAt(path, one.vehicle, one.t, state);
          const [cx, cy] = [px(nearTo(s.longitude, middle)), py(s.latitude)];
          if (cx < x || cx > x + w || cy < y || cy > y + h) return "";
          return `${dot(cx, cy, one.basis === "calculated" ? INK.second : COLOUR[one.vehicle], one.basis !== "recorded", 4.5)}${labels ? `<path d="M${cx.toFixed(1)} ${cy.toFixed(1)}V${(cy + drop(i)).toFixed(1)}" stroke="${INK.second}" stroke-width="0.7"/><text x="${(cx + (cx > x + w - 150 ? -5 : 5)).toFixed(1)}" y="${(cy + drop(i)).toFixed(1)}" font-size="12" text-anchor="${cx > x + w - 150 ? "end" : "start"}" fill="${INK.text}">${esc(one.name)}</text>` : ""}`;
        });
      const shores = [-360, 0, 360].filter((one) => one - 180 < across[1] && one + 180 > across[0]).map((one) => land((v) => px(v + one), py)).join("");
      return `${shores}<!--grid-->${tracks}` + marks.join("");
    });

  /** A map's frame round part of a track, with a margin, kept to the shape of its box. */
  const frame = (points: readonly Point[], w: number, h: number, margin: number): [readonly [number, number], readonly [number, number]] => {
    const [lon, lat] = [points.map((one) => one[0]), points.map((one) => one[1])];
    const middle = [(Math.min(...lon) + Math.max(...lon)) / 2, (Math.min(...lat) + Math.max(...lat)) / 2] as const;
    const squash = Math.cos((middle[1] * Math.PI) / 180);
    const wide = Math.max(Math.max(...lon) - Math.min(...lon), ((Math.max(...lat) - Math.min(...lat)) * w) / h / squash) * margin;
    const tall = (wide * squash * h) / w;
    return [[middle[0] - wide / 2, middle[0] + wide / 2], [middle[1] - tall / 2, middle[1] + tall / 2]];
  };

  const W = 1800;
  const end = path.end;
  const near = path.tracks.booster ? span("booster")[1] : path.parted;
  const both = Math.max(near, events.find((one) => one.id === "seco")?.t ?? near) + 60;
  const firstEnd = end - both > 300 ? both : end;
  let y = 150;
  let out = "";
  const long = end > firstEnd;
  if (long) {
    out += map(70, y, 1660, 640, "Ground track, the whole flight", [-180, 180], [-60, 60], 0, end, false);
    y += 720;
  }
  const close = [...ground("stack", 0, end), ...(path.tracks.booster ? ground("booster", 0, end) : [])];
  const [a1, u1] = frame(close, long && path.tracks.ship ? 790 : 1660, 420, 1.35);
  out += map(70, y, long && path.tracks.ship ? 790 : 1660, 420, "The climb and the booster's way back", a1, u1, 0, near, true);
  if (long && path.tracks.ship) {
    const [a2, u2] = frame(ground("ship", end - 900, end).map(([a, b]): Point => [nearTo(a, craftAt(path, "ship", end, state).longitude), b]), 790, 420, 1.3);
    out += map(940, y, 790, 420, "The ship's last 15 minutes", a2, u2, end - 900, end, true);
  }
  y += 500;
  if (!long && path.tracks.ship) {
    const [a3, u3] = frame(ground("ship", 0, end), 1660, 420, 1.2);
    out += map(70, y, 1660, 420, "The ship's way", a3, u3, 0, end, true);
    y += 500;
  }
  out += chart(70, y, 790, 360, "height", 0, firstEnd, "Height of the craft's middle from liftoff, km", crafts, undefined, true) + chart(940, y, 790, 360, "speed", 0, firstEnd, "Speed over the ground from liftoff, km/h");
  y += 440;
  if (long) {
    out += chart(70, y, 790, 300, "height", 0, end, "Height of the craft's middle, the whole flight, km") + chart(940, y, 790, 300, "speed", 0, end, "Speed, the whole flight, km/h");
    y += 380;
    out += chart(70, y, 790, 360, "height", end - 1500, end, "Height of the ship's middle, its last 25 minutes, km", ["ship"], undefined, true) + chart(940, y, 790, 360, "speed", end - 1500, end, "Speed, the ship's last 25 minutes, km/h", ["ship"]);
    y += 440;
  }
  const last = (vehicle: Vehicle, seconds: number) => {
    const to = span(vehicle)[1];
    out += chart(70, y, 790, 300, "height", to - seconds, to, `${NAME[vehicle]}: height of its middle in the last ${seconds} s, km`, [vehicle], undefined, true) + chart(940, y, 790, 300, "speed", to - seconds, to, `${NAME[vehicle]}: speed in the last ${seconds} s, km/h`, [vehicle]);
    y += 380;
  };
  if (path.tracks.booster) last("booster", 40);
  if (path.tracks.ship) last("ship", 40);
  const key = crafts.map((one, i) => `<path d="M${70 + i * 130} 78h28" stroke="${COLOUR[one]}" stroke-width="3"/><text x="${104 + i * 130}" y="83" font-size="15" fill="${INK.text}">${NAME[one]}</text>`).join("");
  const kx = 70 + crafts.length * 130 + 20;
  const kinds = `${dot(kx, 78, "#191919", false, 2.4)}<text x="${kx + 10}" y="83" font-size="15" fill="${INK.text}">height or speed from a source</text>${dot(kx + 235, 78, INK.text, false, 4.5)}<text x="${kx + 247}" y="83" font-size="15" fill="${INK.text}">event, flown time</text>${dot(kx + 395, 78, INK.text, true, 4.5)}<text x="${kx + 407}" y="83" font-size="15" fill="${INK.text}">event, planned time</text>${dot(kx + 570, 78, INK.second, true, 4.5)}<text x="${kx + 582}" y="83" font-size="15" fill="${INK.text}">event, worked out</text>`;
  const words = `Everything on the lines is calculated between the points. ${path.within ? `Furthest from a reading: ${path.within.speed} km/h and ${path.within.height} km.` : "No reading of height and speed exists for this flight."}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y}" viewBox="0 0 ${W} ${y}" font-family="Helvetica, Arial, sans-serif"><rect width="${W}" height="${y}" fill="${INK.surface}"/><text x="70" y="44" font-size="26" font-weight="700" fill="${INK.text}">${esc(facts.id)}</text>${key}${kinds}<text x="70" y="112" font-size="15" fill="${INK.second}">${esc(words)}</text>${out}</svg>`;
}

for (const { id } of FLIGHT_PATHS) {
  if (asked.length && !asked.includes(id)) continue;
  const facts = FLIGHTS.find((one) => one.id === id)!;
  writeFileSync(`${folder}/${id}.svg`, sheet(facts, await loadFlightPath(id)));
  console.log(`${folder}/${id}.svg`);
}
