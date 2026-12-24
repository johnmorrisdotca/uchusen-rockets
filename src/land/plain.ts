// The landing without 3D: two flat pictures, from the side and from above, for a browser that has no WebGL.
import type { Fly } from "./fly.ts";
import type { Sides } from "./judge.ts";
import type { Deck, Tower } from "./landings.ts";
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
}

type Lines = readonly (readonly (readonly [number, number])[])[];

/** The place from above, as lines in metres along it and across it: the deck between its walls, or the tower and its two arms. The first one is closed. */
function fromAbove(stands: Deck | Tower, closed: number): Lines {
  if (stands.kind === "deck") return [[...stands.clear, ...stands.clear.map(([a, b]) => [a, -b] as const).reverse()]];
  const { hinge, reach, wall, hull } = stands;
  const [near, far, half] = [-wall[0], -wall[0] - 2 * wall[1], wall[1]];
  const arm = (side: number) => [[-hinge, side * hull], [reach, side * (hull + roomAt(stands, reach, closed))]] as const;
  return [[[near, -half], [near, half], [far, half], [far, -half]], arm(1), arm(-1)];
}

/** The place from the side, as lines in metres to the right and up: the deck on the water, or the tower and the ends of its arms. */
function fromBeside(stands: Deck | Tower, closed: number, right: (along: number, across: number) => number): Lines {
  if (stands.kind === "deck") return [[[right(stands.clear[0]![0], 0), stands.deck], [right(stands.clear.at(-1)![0], 0), stands.deck]]];
  const [tower, out] = [right(-stands.wall[0] - stands.wall[1], 0), stands.hull + roomAt(stands, stands.reach, closed)];
  const arm = (side: number) => [[right(-stands.hinge, side * stands.hull), stands.rails], [right(stands.reach, side * out), stands.rails]] as const;
  return [[[tower, 0], [tower, stands.wall[2]]], arm(1), arm(-1)];
}

export class Plain {
  readonly canvas = document.createElementNS(NS, "svg");
  private parts: Record<"sea" | "side" | "deck" | "ship" | "above" | "spot" | "cross", SVGElement>;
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
      spot: make("circle", { r: "2.2", fill: "#ffb347" }),
      cross: make("path", { ...line, stroke: "#ffd166", "stroke-width": "1.2" }),
    };
    this.names = { side: make("text", { x: "34", y: "99" }), above: make("text", { x: "136", y: "99" }) };
  }

  draw({ fly, lands, sides, field, length, language }: PlainScene): void {
    const { along, landing: { stands } } = field;
    const closed = closedAt(field, fly);
    const flat = ([east, south]: readonly [number, number]): [number, number] => [east * sides.right[0] + south * sides.right[1], east * sides.away[0] + south * sides.away[1]];
    const [x, y] = flat([fly.position[0], fly.position[2]]);
    const [lx, ly] = flat(lands);
    const put = (part: keyof Plain["parts"], d: string) => this.parts[part].setAttribute("d", d);
    const n = (value: number) => value.toFixed(1);
    // from the side: the sea is at 92, and the scale follows the craft down
    const high = 84 / Math.max(130, fly.position[1] * 1.12, Math.abs(x) * 2);
    const at = [49 + x * high, 92 - fly.position[1] * high] as const;
    const nose = noseOf(field, fly);
    const lean = flat([nose[0], nose[2]])[0];
    const half = Math.max(2.5, (length / 2) * high);
    put("ship", `M${n(at[0] - lean * half)} ${n(at[1] + nose[1] * half)}L${n(at[0] + lean * half)} ${n(at[1] - nose[1] * half)}`);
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

  dispose(): void {
    this.canvas.remove();
  }
}
