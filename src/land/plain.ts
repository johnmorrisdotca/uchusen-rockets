// The landing without 3D: two flat pictures, from the side and from above, for a browser that has no WebGL.
import type { Fly } from "./fly.ts";
import type { Sides } from "./judge.ts";
import { type Language, say } from "./words.ts";

const NS = "http://www.w3.org/2000/svg";

/** What it is drawn from. Metres; `lands` and the deck's ends are east and south of its middle. */
export interface PlainScene {
  fly: Fly;
  lands: readonly [number, number];
  sides: Sides;
  along: readonly [number, number];
  /** Half the deck's outline, metres along the ship and across it. */
  clear: readonly (readonly [number, number])[];
  length: number;
  language: Language;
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

  draw({ fly, lands, sides, along, clear, length, language }: PlainScene): void {
    const flat = ([east, south]: readonly [number, number]): [number, number] => [east * sides.right[0] + south * sides.right[1], east * sides.away[0] + south * sides.away[1]];
    const [x, y] = flat([fly.position[0], fly.position[2]]);
    const [lx, ly] = flat(lands);
    const put = (part: keyof Plain["parts"], d: string) => this.parts[part].setAttribute("d", d);
    const n = (value: number) => value.toFixed(1);
    // from the side: the sea is at 92, and the scale follows the craft down
    const high = 84 / Math.max(130, fly.position[1] * 1.12, Math.abs(x) * 2);
    const at = [49 + x * high, 92 - fly.position[1] * high] as const;
    const lean = flat(fly.lean)[0];
    const half = Math.max(2.5, (length / 2) * high);
    put("ship", `M${n(at[0] - lean * half)} ${n(at[1] + half)}L${n(at[0] + lean * half)} ${n(at[1] - half)}`);
    const [p, q] = [flat(along), flat([-along[1], along[0]])];
    const end = (i: number) => n(49 + clear.at(i)![0] * p[0] * high);
    put("side", `M${end(0)} 91H${end(-1)}`);
    // from above: the deck in the middle
    const near = 44 / Math.max(60, Math.hypot(x, y) * 1.1, Math.hypot(lx, ly) * 1.1);
    const outline = [...clear, ...clear.map(([a, b]) => [a, -b] as const).reverse()];
    put("deck", `M${outline.map(([a, b]) => `${n(150 + (p[0] * a + q[0] * b) * near)} ${n(48 - (p[1] * a + q[1] * b) * near)}`).join("L")}Z`);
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
