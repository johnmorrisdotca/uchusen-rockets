// The ground round the pad, painted as two maps for the sky's shader. Places at Starbase are OpenStreetMap's (ODbL 1.0, see NOTICE.md); the coast is Natural Earth's (public domain).
import { CanvasTexture, ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, type Texture } from "three";
import { COAST } from "./coast.ts";
import { RAD } from "./place.ts";

/** The pad, metres from tower 1 (x east, z south): where the map has the second tower. */
export const FROM_TOWER_1 = [-333, -101] as const;
const COAST_X = 430;
const HIGHWAY = [[-3799, 1822], [-3008, 1030], [-2855, 826], [-2546, 516], [-1863, 351], [-1233, 124], [-640, -104], [-333, -236], [-70, -186], [182, -127]] as const;

/** How far the two maps reach from the pad, metres each way. */
export const NEAR_REACH = 1_500;
export const WIDE_REACH = 50_000;

const SEA = "#2c5364";
const SHALLOW = "#4a7480";
const LAND = "#8a8260";
const SAND = "#c6b78f";

type Line = readonly (readonly [number, number])[];

function sheet(size: number, reach: number, paint: (context: CanvasRenderingContext2D, scale: number) => void): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    const scale = size / 2 / reach;
    context.setTransform(scale, 0, 0, scale, size / 2, size / 2);
    context.lineJoin = context.lineCap = "round";
    paint(context, scale);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;
  // the shader counts down the sheet as it counts south
  texture.flipY = false;
  return texture;
}

const trace = (context: CanvasRenderingContext2D, points: Line, close = false): void => {
  context.beginPath();
  for (const [i, [x, z]] of points.entries()) {
    if (i) context.lineTo(x, z);
    else context.moveTo(x, z);
  }
  if (close) context.closePath();
};

/** The coast in metres from the pad. */
function coastFrom(latitude: number, longitude: number): [number, number][][] {
  const [north, east] = [111_132 - 560 * Math.cos(2 * latitude * RAD), 111_413 * Math.cos(latitude * RAD) - 94 * Math.cos(3 * latitude * RAD)];
  return COAST.map((ring) => {
    let [x, y] = [0, 0];
    const out: [number, number][] = [];
    for (let i = 0; i < ring.length; i += 2) {
      x += ring[i]!;
      y += ring[i + 1]!;
      out.push([(x * 1e-4 - longitude) * east, (latitude - y * 1e-4) * north]);
    }
    return out;
  });
}

/** That coast is drawn for the whole world and is most of a kilometre off here: by the pad the shore is bent to where the finer map has it. */
function bent(rings: readonly [number, number][][]): [number, number][][] {
  const [top, bottom] = [-5_500, 9_000];
  const crossing = (ring: [number, number][], z: number) => {
    let [best, at] = [Number.NEGATIVE_INFINITY, -1];
    for (const [i, [x0, z0]] of ring.entries()) {
      const [x1, z1] = ring[(i + 1) % ring.length]!;
      if ((z0 - z) * (z1 - z) > 0 || z0 === z1) continue;
      const x = x0 + ((z - z0) / (z1 - z0)) * (x1 - x0);
      if (x > best) [best, at] = [x, i];
    }
    return { x: best, at };
  };
  const shore = COAST_X - FROM_TOWER_1[0];
  return rings.map((ring) => {
    const [a, b] = [crossing(ring, top), crossing(ring, bottom)];
    if (a.at < 0 || b.at < 0 || a.x < -8_000 || b.x < -8_000) return ring;
    const bend: [number, number][] = [[a.x, top], [shore + 60, -1_900], [shore, 0], [shore + 30, 2_200], [b.x, bottom]];
    return a.at < b.at ? [...ring.slice(0, a.at + 1), ...bend, ...ring.slice(b.at + 1)] : [...ring.slice(0, b.at + 1), ...bend.reverse(), ...ring.slice(a.at + 1)];
  });
}

function paintWide(c: CanvasRenderingContext2D, scale: number, rings: readonly [number, number][][]): void {
  c.fillStyle = SEA;
  c.fillRect(-WIDE_REACH, -WIDE_REACH, 2 * WIDE_REACH, 2 * WIDE_REACH);
  const shores = () => {
    for (const ring of rings) {
      trace(c, ring, true);
      c.stroke();
    }
  };
  // lighter water over the sand near the shore, in steps too small to see
  c.strokeStyle = SHALLOW;
  c.globalAlpha = 0.09;
  for (let width = 9_000; width > 500; width *= 0.85) {
    c.lineWidth = width;
    shores();
  }
  c.globalAlpha = 1;
  c.fillStyle = LAND;
  for (const ring of rings) {
    trace(c, ring, true);
    c.fill();
  }
  c.strokeStyle = SAND;
  c.lineWidth = Math.max(220, 1.6 / scale);
  shores();
}

function paintNear(c: CanvasRenderingContext2D): void {
  c.translate(-FROM_TOWER_1[0], -FROM_TOWER_1[1]);
  c.fillStyle = "#948c69";
  c.fillRect(-4_000, -4_000, 8_000, 8_000);
  // flats that the tide wets, paler and barer: the same every time
  const part = (i: number, k: number) => Math.abs((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1);
  c.globalAlpha = 0.22;
  for (let i = 1; i < 90; i++) {
    c.fillStyle = i % 3 ? "#a59b7b" : "#7c7c58";
    c.beginPath();
    c.ellipse(-2_200 + 2_500 * part(i, 1), -1_800 + 3_600 * part(i, 2), 60 + 260 * part(i, 3), 40 + 120 * part(i, 4), part(i, 5) * 3, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  const strip = (from: number, to: number, colour: string, alpha = 1) => {
    c.globalAlpha = alpha;
    c.fillStyle = colour;
    c.fillRect(COAST_X + from, -4_000, to - from, 8_000);
    c.globalAlpha = 1;
  };
  strip(-150, -60, "#a79b72");
  strip(-62, 0, SAND);
  strip(-14, 0, "#a89a78");
  strip(0, 4_000, SHALLOW);
  // lines of surf
  for (const [off, width, alpha] of [[4, 7, 0.75], [38, 5, 0.4], [80, 4, 0.25]] as const) strip(off, off + width, "#dfe8ea", alpha);
  c.strokeStyle = "#6d6a64";
  c.lineWidth = 11;
  trace(c, HIGHWAY);
  c.stroke();
  // the hard ground of the site, round both towers and the tanks
  c.fillStyle = "#8f8c84";
  trace(c, [[-460, -215], [-250, -225], [60, -170], [200, -95], [170, 95], [40, 130], [-120, 90], [-250, 40], [-470, 30]], true);
  c.fill();
  c.strokeStyle = "#7f7c74";
  c.lineWidth = 9;
  trace(c, [[-333, -230], [-333, -101], [-180, -60], [0, 0], [60, -120], [70, -160]]);
  c.stroke();
  for (const [x, z] of [[0, 0], FROM_TOWER_1] as const) {
    c.fillStyle = "#77746e";
    c.beginPath();
    c.arc(x, z, 62, 0, 7);
    c.fill();
  }
}

/** The two maps of the ground round the pad. Water is told from land by its colour: only water is bluer than it is red. */
export function groundMaps(latitude: number, longitude: number, size: number): { near: Texture; wide: Texture } {
  const rings = bent(coastFrom(latitude, longitude));
  return { near: sheet(size, NEAR_REACH, paintNear), wide: sheet(size, WIDE_REACH, (context, scale) => paintWide(context, scale, rings)) };
}
