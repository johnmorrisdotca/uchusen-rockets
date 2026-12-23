// How each Falcon is painted, judged from photographs of the real ones: clean white tanks as they leave the hangar, and the soot of a booster that has come back. Heights are metres up the stage.
import { apart, type HullPainter, hullNoise, lay, mix, type Paint, ramp } from "./picture.ts";

const rad = (deg: number) => (deg * Math.PI) / 180;

export const WHITE: Paint = { colour: [221, 221, 216], metal: 0, rough: 0.42 };
export const PAINTS: Readonly<Record<string, Paint>> = {
  white: WHITE,
  "white-inside": { colour: [196, 195, 189], metal: 0, rough: 0.6, mottle: 8 },
  "white-dusty": { colour: [176, 172, 164], metal: 0, rough: 0.7, mottle: 16 },
  black: { colour: [27, 28, 31], metal: 0, rough: 0.5, mottle: 4 },
  carbon: { colour: [33, 34, 37], metal: 0.1, rough: 0.42, mottle: 5 },
  dark: { colour: [52, 53, 57], metal: 0.45, rough: 0.5, mottle: 5 },
  soot: { colour: [24, 23, 23], metal: 0.05, rough: 0.88, mottle: 8 },
  cloth: { colour: [31, 30, 30], metal: 0, rough: 0.95, mottle: 12 },
  bell: { colour: [74, 71, 70], metal: 0.85, rough: 0.36, mottle: 8 },
  "bell-hot": { colour: [44, 42, 43], metal: 0.7, rough: 0.48, mottle: 10 },
  "bell-inside": { colour: [16, 15, 16], metal: 0.3, rough: 0.75, mottle: 6 },
  metal: { colour: [132, 133, 136], metal: 0.9, rough: 0.4, mottle: 8 },
  titanium: { colour: [96, 94, 93], metal: 0.85, rough: 0.46, mottle: 10 },
  "fin-white": { colour: [176, 177, 175], metal: 0.15, rough: 0.55, mottle: 8 },
  glass: { colour: [20, 26, 34], metal: 0.2, rough: 0.1 },
  "ring-pale": { colour: [176, 175, 171], metal: 0, rough: 0.55, mottle: 3 },
  ring: { colour: [84, 84, 86], metal: 0.6, rough: 0.45, mottle: 3 },
  solar: { colour: [17, 22, 48], metal: 0.45, rough: 0.24, mottle: 3 },
  steel: { colour: [166, 160, 148], metal: 0.9, rough: 0.38, mottle: 6 },
};

/** The plate rings of an aluminium-lithium tank under its paint: each barrel a shade of its own, a hair line where two meet and one upright line a barrel. */
export function barrels(from: number, to: number, tall: number, radius: number, ink = 0.1): HullPainter {
  return (azimuth, y, spot) => {
    if (y < from || y > to) return;
    const n = Math.floor((y - from) / tall);
    const own = Math.sin(n * 12.9898 + 4.1) * 0.5;
    const cloud = hullNoise(azimuth, y, 5, 0.35, 21) - 0.5;
    const grain = hullNoise(azimuth, y, 60, 0.5, 31) - 0.5;
    const shift = own * 4 + cloud * 7 + grain * 5;
    spot.r += shift;
    spot.g += shift;
    spot.b += shift * 0.95;
    spot.rough += cloud * 0.08;
    const edge = Math.abs(((y - from) % tall) - tall / 2) - tall / 2;
    const ring = Math.exp(-((edge / 0.02) ** 2));
    const upright = apart(azimuth, rad(80 + n * 137.5)) * radius;
    const line = Math.max(ring, Math.exp(-((upright / 0.016) ** 2)) * 0.6);
    lay(spot, [120, 121, 122], line * ink * 2.6);
  };
}

/** A plain band of another paint. */
export const band = (from: number, to: number, paint: Paint): HullPainter => (azimuth, y, spot) => {
  if (y < from || y > to) return;
  const n = (hullNoise(azimuth, y, 14, 1.2, 41) - 0.5) * (paint.mottle ?? 4) * 2;
  lay(spot, [paint.colour[0] + n, paint.colour[1] + n, paint.colour[2] + n], 1, paint.rough, paint.metal);
};

/** A thin line round the hull. */
export const hoop = (y: number, tall: number, colour: readonly [number, number, number], cover: number): HullPainter => (_a, at, spot) => {
  const d = Math.abs(at - y) / tall;
  if (d < 1) lay(spot, colour, cover * (1 - d * d));
};

/** A row of bolt heads round the hull. */
export const bolts = (y: number, count: number, radius: number, size: number, cover: number): HullPainter => (azimuth, at, spot) => {
  if (Math.abs(at - y) > size * 2) return;
  const step = (2 * Math.PI) / count;
  const off = (((azimuth % step) + step) % step) - step / 2;
  const d = Math.hypot(off * radius, at - y) / size;
  if (d < 1.4) lay(spot, [88, 89, 91], cover * (1 - ramp(0.7, 1.4, d)));
};

/** A shut door in the skin: its outline and its fasteners. */
export const door = (azimuthDeg: number, y: number, wide: number, tall: number, radius: number, cover: number): HullPainter => (azimuth, at, spot) => {
  if (Math.abs(at - y) > tall / 2 + 0.05 || apart(azimuth, rad(azimuthDeg)) * radius > wide / 2 + 0.05) return;
  const u = Math.abs(apart(azimuth, rad(azimuthDeg)) * radius) - wide / 2;
  const v = Math.abs(at - y) - tall / 2;
  const edge = Math.max(u, v);
  lay(spot, [98, 99, 101], cover * Math.exp(-((edge / 0.022) ** 2)));
};

export const together = (...painters: readonly HullPainter[]): HullPainter => (azimuth, y, spot) => {
  for (const paint of painters) paint(azimuth, y, spot);
};

/** Half the width of a folded leg at a height, in metres: what it kept clean behind it. */
function legHalf(y: number): number {
  if (y < 1.9 || y > 11) return 0;
  const body = y < 7 ? mix(1.02, 0.52, (y - 1.9) / 5.1) : mix(0.52, 0.3, (y - 7) / 4);
  return body * Math.sqrt(Math.min(1, (11 - y) / 0.55));
}

/**
 * A booster that has flown and landed. The kerosene tank below comes back black with soot, with a sharp edge where the cold oxygen tank begins; above it the soot is thinner and runs in streaks up the hull, thicker again towards the grid fins; and where each
 * leg lay folded the paint is still white.
 */
export const flown = (tankLine: number, top: number, radius: number, legs: readonly number[]): HullPainter => (azimuth, y, spot) => {
  if (y > top) {
    const dust = ramp(0.5, 0.75, hullNoise(azimuth, y, 26, 0.12, 71)) * 0.22;
    lay(spot, [88, 82, 76], dust, 0.8);
    return;
  }
  const streak = hullNoise(azimuth, y, 44, 0.09, 51);
  const fine = hullNoise(azimuth, y, 130, 0.25, 55);
  const cloud = hullNoise(azimuth, y, 6, 0.22, 61);
  // one side of a booster falls into the plume more than the other
  const lee = 0.5 + 0.5 * Math.cos(azimuth - rad(205));
  let cover: number;
  let tone: [number, number, number];
  if (y < tankLine) {
    cover = 0.86 + 0.1 * cloud + 0.06 * (streak - 0.5) - 0.12 * ramp(0.62, 0.85, fine) * ramp(0, tankLine, y);
    tone = [mix(37, 56, streak * cloud * 1.6), mix(32, 47, streak * cloud * 1.6), mix(29, 40, streak * cloud * 1.6)];
    for (const leg of legs) {
      const half = legHalf(y);
      if (half === 0) continue;
      const d = apart(azimuth, rad(leg)) * radius;
      const inside = 1 - ramp(half - 0.07, half + 0.05, d);
      cover = mix(cover, 0.1 + 0.2 * ramp(0.55, 0.8, streak), inside);
    }
  } else {
    const high = (y - tankLine) / (top - tankLine);
    const body = 0.16 + 0.32 * ramp(0.28, 0.55, high) + 0.16 * ramp(0.78, 1, high);
    cover = body * (0.45 + 1.1 * streak) + 0.35 * (cloud - 0.5) * ramp(0.1, 0.5, high) + 0.14 * (fine - 0.5) + 0.2 * (lee - 0.5);
    tone = [mix(92, 60, high), mix(80, 51, high), mix(68, 43, high)];
    // the frost let go in sheets: patches that stay pale
    cover *= 1 - 0.6 * ramp(0.56, 0.72, hullNoise(azimuth, y, 9, 0.5, 91)) * (1 - ramp(0.5, 0.9, high));
  }
  lay(spot, tone, cover, 0.86);
};
