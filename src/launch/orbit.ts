// A small picture of the way the rocket would go if its engines stopped now: the Earth, the height that an orbit has to stay over, and the path round it. The part under the ground is dashed. It is what makes an orbit something to see while it grows.
import { EQUATOR_M } from "../flightpath/earth.ts";
import { cross, dot, length, scale, sub, type Vec3 } from "../physics/vector.ts";
import { type Fly, orbitOf } from "./fly.ts";

const GM = 3.986004418e14;
type Point = readonly [x: number, y: number];

/** The path round the Earth, with the rocket at the top of the picture and flying to the right, metres from the Earth's middle, x to the right and y up. A path that never comes back is cut where it is far. */
export function wayRound({ position, velocity }: Pick<Fly, "position" | "velocity">, count = 180): Point[] {
  const r = length(position);
  const up = scale(position, 1 / r);
  const turning = cross(position, velocity);
  const h = length(turning);
  if (h < 1e9) return [[0, r], [0, 0]];
  const along: Vec3 = cross(scale(turning, 1 / h), up);
  const bent = sub(scale(cross(velocity, turning), 1 / GM), up);
  const [ex, ey] = [dot(bent, along), dot(bent, up)];
  const out: Point[] = [];
  for (let i = 0; i <= count; i++) {
    const a = (2 * Math.PI * i) / count;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const under = 1 + ex * s + ey * c;
    if (under < 0.08) continue;
    const far = (h * h) / GM / under;
    out.push([far * s, far * c]);
  }
  return out;
}

/** Draws it in a square of a canvas. */
export function drawOrbit(c: CanvasRenderingContext2D, x: number, y: number, size: number, fly: Fly, least: number): void {
  const { high, low } = orbitOf(fly);
  const way = wayRound(fly);
  const far = Math.min(4 * EQUATOR_M, Math.max(EQUATOR_M * 1.12, EQUATOR_M + (Number.isFinite(high) ? high : 3 * EQUATOR_M)));
  const k = size / 2 / far / 1.06;
  const [cx, cy] = [x + size / 2, y + size / 2];
  const ball = (r: number): void => {
    c.beginPath();
    c.arc(cx, cy, r * k, 0, 2 * Math.PI);
  };
  ball(EQUATOR_M + least);
  c.strokeStyle = "rgb(156 196 255 / .8)";
  c.lineWidth = 1;
  c.stroke();
  ball(EQUATOR_M);
  c.fillStyle = "#1d4f80";
  c.fill();
  const round = low >= least;
  for (const over of [false, true]) {
    c.beginPath();
    let pen = false;
    for (const [px, py] of way) {
      const seen = Math.hypot(px, py) >= EQUATOR_M === over;
      if (seen && pen) c.lineTo(cx + px * k, cy - py * k);
      else if (seen) c.moveTo(cx + px * k, cy - py * k);
      pen = seen;
    }
    c.setLineDash(over ? [] : [3, 4]);
    c.strokeStyle = round ? "#6fd08c" : over ? "#ffd166" : "rgb(255 209 102 / .65)";
    c.lineWidth = over ? 2.5 : 1.5;
    c.stroke();
  }
  c.setLineDash([]);
  c.beginPath();
  c.arc(cx, cy - length(fly.position) * k, 3.5, 0, 2 * Math.PI);
  c.fillStyle = "#fff";
  c.fill();
}
