// The landing without 3D: two flat pictures, from the side and from above, for a browser that has no WebGL.

import type { Vec3 } from "../physics/vector.ts";
import { add, ease, turned } from "../replay/place.ts";
import type { Lost } from "../replay/wreck.ts";
import type { Fly } from "./fly.ts";
import type { Sides } from "./judge.ts";
import type { Deck, Open, Tower } from "./landings.ts";
import { closedAt, type Field, noseOf, roomAt } from "./places.ts";
import { type Language, say } from "./words.ts";

const NS = "http://www.w3.org/2000/svg";

/** What it is drawn from. Metres; `lands` is east and south of the middle of the place to land. */
export interface PlainScene {
  fly: Fly;
  lands: readonly [number, number];
  sides: Sides;
  field: Field;
  length: number;
  language: Language;
  /** What is left of it, once it is lost. */
  lost: Lost | null;
}

type Lines = readonly (readonly (readonly [number, number])[])[];

/** The place from above, as lines in metres along it and across it: the deck between its walls, or the tower and its two arms. The first one is closed. Of open ground it is a ring round the middle. */
function fromAbove(stands: Deck | Tower | Open, closed: number): Lines {
  if (stands.kind === "ground") return [Array.from({ length: 24 }, (_, i) => [10 * Math.cos((i * Math.PI) / 12), 10 * Math.sin((i * Math.PI) / 12)] as const)];
  if (stands.kind === "deck") return [[...stands.clear, ...stands.clear.map(([a, b]) => [a, -b] as const).reverse()]];
  const { hinge, reach, wall, hull } = stands;
  const [near, far, half] = [-wall[0], -wall[0] - 2 * wall[1], wall[1]];
  const arm = (side: number) => [[-hinge, side * hull], [reach, side * (hull + roomAt(stands, reach, closed))]] as const;
  return [[[near, -half], [near, half], [far, half], [far, -half]], arm(1), arm(-1)];
}

/** The place from the side, as lines in metres to the right and up: the deck on the water between what stands at its ends, or the tower and the ends of its arms. */
function fromBeside(stands: Deck | Tower | Open, closed: number, right: (along: number, across: number) => number): Lines {
  if (stands.kind === "ground") return [];
  if (stands.kind === "deck") {
    const [from, to] = [stands.clear[0]!, stands.clear.at(-1)!].map(([a]) => right(a, 0)) as [number, number];
    const [first, last] = stands.ends.map((high) => stands.deck + high) as [number, number];
    return [[[from, first], [from, stands.deck], [to, stands.deck], [to, last]]];
  }
  const [tower, out] = [right(-stands.wall[0] - stands.wall[1], 0), stands.hull + roomAt(stands, stands.reach, closed)];
  const arm = (side: number) => [[right(-stands.hinge, side * stands.hull), stands.rails], [right(stands.reach, side * out), stands.rails]] as const;
  return [[[tower, 0], [tower, stands.wall[2]]], arm(1), arm(-1)];
}

export class Plain {
  readonly canvas = document.createElementNS(NS, "svg");
  private parts: Record<"sea" | "side" | "deck" | "ship" | "above" | "spot" | "cross" | "smoke" | "fire" | "splash", SVGElement>;
  private names: Record<"side" | "above", SVGElement>;

  constructor() {
    this.canvas.setAttribute("class", "plain");
    this.canvas.setAttribute("viewBox", "0 0 200 100");
    const make = (tag: string, look: Record<string, string>): SVGElement => {
      const node = document.createElementNS(NS, tag);
      for (const [name, value] of Object.entries(look)) node.setAttribute(name, value);
      this.canvas.append(node);
      return node;
    };
    const line = { fill: "none", "stroke-width": "1" };
    this.parts = {
      sea: make("path", { d: "M0 92H98", ...line, stroke: "#8fb4ff" }),
      side: make("path", { ...line, stroke: "#fff", "stroke-width": "2" }),
      deck: make("path", { fill: "#55606f", stroke: "#fff", "stroke-width": "0.7" }),
      above: make("path", { d: "M100 4V96", ...line, stroke: "#8fb4ff", "stroke-width": "0.4" }),
      ship: make("path", { ...line, stroke: "#ffb347", "stroke-width": "2.4", "stroke-linecap": "round" }),
      smoke: make("circle", { fill: "#7d8490" }),
      fire: make("circle", { fill: "#ff7a2f" }),
      splash: make("path", { ...line, stroke: "#dbe9ff", "stroke-width": "1.4", "stroke-linecap": "round" }),
      spot: make("circle", { r: "2.2", fill: "#ffb347" }),
      cross: make("path", { ...line, stroke: "#ffd166", "stroke-width": "1.2" }),
    };
    this.names = { side: make("text", { x: "34", y: "99" }), above: make("text", { x: "136", y: "99" }) };
  }

  draw({ fly, lands, sides, field, length, language, lost }: PlainScene): void {
    const { along, landing: { stands } } = field;
    const closed = closedAt(field, fly);
    const flat = ([east, south]: readonly [number, number]): [number, number] => [east * sides.right[0] + south * sides.right[1], east * sides.away[0] + south * sides.away[1]];
    // over open ground it is seen from the side of its way
    const { ground } = field;
    const [run, base] = ground ? [1, 80] : [0, 92];
    const [x, y] = flat([fly.position[0], fly.position[2]]);
    const [lx, ly] = flat(lands);
    const put = (part: keyof Plain["parts"], d: string) => this.parts[part].setAttribute("d", d);
    const n = (value: number) => value.toFixed(1);
    // from the side: the sea is at 92, and the scale follows the craft down
    const high = 84 / Math.max(130, fly.position[1] * 1.12, Math.abs(ground ? y : x) * 2);
    const beside = (one: Vec3) => `${n(49 + flat([one[0], one[2]])[run]! * high)} ${n(ground ? base - one[1] * high : Math.min(base, base - one[1] * high))}`;
    const nose = noseOf(field, fly);
    const half = Math.max(length / 2, 2.5 / high);
    // whole it is one line, and in pieces a line for each
    const pieces = lost?.chunks.map(({ at, turn, mid, from, to }) => [from, to].map((one) => add(at, turned(turn, [0, 1, 0]), one - mid))) ?? [[-half, half].map((one) => add(fly.position, nose, one))];
    put("ship", pieces.map((ends) => `M${ends.map(beside).join("L")}`).join(""));
    put("sea", ground ? `M${Array.from({ length: 50 }, (_, i) => `${2 * i} ${n(base - ground.heightAt(((2 * i - 49) / high) * sides.away[0], ((2 * i - 49) / high) * sides.away[1]) * high)}`).join("L")}` : "M0 92H98");
    this.burn(lost, (place) => (ground ? [flat(place)[1], 0] : flat(place)), high, base);
    const [p, q] = [flat(along), flat([-along[1], along[0]])];
    const side = fromBeside(stands, closed, (a, b) => a * p[0] + b * q[0]);
    put("side", side.map((line) => `M${line.map(([a, up]) => `${n(49 + a * high)} ${n(Math.min(91, 92 - up * high))}`).join("L")}`).join(""));
    // from above: the place in the middle
    const near = 44 / Math.max(60, Math.hypot(x, y) * 1.1, Math.hypot(lx, ly) * 1.1);
    put("deck", fromAbove(stands, closed).map((line, i) => `M${line.map(([a, b]) => `${n(150 + (p[0] * a + q[0] * b) * near)} ${n(48 - (p[1] * a + q[1] * b) * near)}`).join("L")}${i ? "" : "Z"}`).join(""));
    this.parts.spot.setAttribute("cx", n(150 + x * near));
    this.parts.spot.setAttribute("cy", n(48 - y * near));
    const [cx, cy] = [150 + lx * near, 48 - ly * near];
    put("cross", `M${n(cx - 3)} ${n(cy)}h6M${n(cx)} ${n(cy - 3)}v6`);
    this.names.side.textContent = say(language, "side");
    this.names.above.textContent = say(language, "above");
  }

  /** The fire and its smoke, and the water that a fall throws up, from the side. */
  private burn(lost: Lost | null, flat: (place: readonly [number, number]) => [number, number], high: number, base: number): void {
    const { smoke, fire, splash } = this.parts;
    const burst = lost?.bursts.find(({ kind, t }) => kind === "fire" && t <= lost.t);
    const age = burst ? lost!.t - burst.t : 0;
    const grown = burst ? (burst.wide / 2) * ease(0, burst.lasts / 2, age) : 0;
    for (const [node, wide, left, up] of [[smoke, grown * (1 + age * 0.06), ease(3.5 * (burst?.lasts ?? 1), burst?.lasts ?? 1, age), 1 + age * 0.12], [fire, grown, ease(1.6 * (burst?.lasts ?? 1), 0.4 * (burst?.lasts ?? 1), age), 1]] as const) {
      node.setAttribute("r", (wide * high).toFixed(1));
      node.setAttribute("opacity", (0.85 * left).toFixed(2));
      if (!burst) continue;
      node.setAttribute("cx", (49 + flat([burst.at[0], burst.at[2]])[0] * high).toFixed(1));
      node.setAttribute("cy", (base - (burst.at[1] + grown * 0.4 * up) * high).toFixed(1));
    }
    // three strokes of water each time, up and back down
    const falls = (lost?.bursts ?? []).filter(({ kind, t, lasts }) => kind === "water" && lost!.t >= t && lost!.t < t + lasts);
    splash.setAttribute("d", falls.flatMap(({ at, t, wide, lasts }) => [-1, 0, 1].map((way) => {
      const part = (lost!.t - t) / lasts;
      const x = 49 + flat([at[0], at[2]])[0] * high;
      return `M${x.toFixed(1)} 92L${(x + way * wide * 0.3 * part * high).toFixed(1)} ${(92 - wide * 4 * part * (1 - part) * high * (way ? 0.7 : 1)).toFixed(1)}`;
    })).join(""));
  }

  dispose(): void {
    this.canvas.remove();
  }
}
