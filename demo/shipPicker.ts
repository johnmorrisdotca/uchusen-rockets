// The compare page's picker: which kind a rocket belongs to, how many craft this device can draw, and a small painted picture from the rocket's own drawing.
import { build } from "../src/build/index.ts";
export { pickerKind as kindOf, type PickerKind } from "./pickerModel.ts";

const thumbs = new Map<string, string>();

/**
 * How many craft this device can draw at once, from its memory. Eight is the most. A small device stops at four.
 * @returns The cap, including the first craft.
 */
export function craftBudget(): number {
  const raw = typeof navigator === "undefined" ? 8 : Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory);
  const memory = Number.isFinite(raw) && raw > 0 ? raw : 8;
  if (memory >= 8) return 8;
  if (memory >= 4) return 6;
  return 4;
}

export type CraftCost = { triangles: number; textures: number; line: boolean };

export function drawingBudget(costs: readonly CraftCost[], textureSize: number, frameMs: number) {
  const memory = craftBudget();
  const weights = costs.map(({ triangles, textures, line }) =>
    triangles / 1_000_000 + (line ? 0 : 0.35 + textures * 0.15));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const capacity = memory * Math.min(1, textureSize / 8192) * Math.min(1, 40 / Math.max(1, frameMs));
  const limit = Math.min(memory, Math.max(1, costs.length + Math.floor(capacity - total)));
  const heaviest = weights.reduce((best, weight, index) =>
    !costs[index].line && (best < 0 || weight > weights[best]) ? index : best, -1);
  return { limit, heaviest, memory, capacity };
}

/**
 * The rocket's own painted drawing, kept so a second paint does not build it again. A line drawing stands in when the painted one cannot be built.
 * @param rocket The rocket's id.
 * @param variant The variant's id.
 * @returns An SVG string, or nothing when the rocket cannot be drawn.
 */
export function thumbOf(rocket: string, variant: string): string {
  const key = `${rocket}:${variant}`;
  const hit = thumbs.get(key);
  if (hit !== undefined) return hit;
  let svg = "";
  try {
    svg = build({ rocket, variant }).svg({ look: "painted" });
  } catch {
    try {
      svg = build({ rocket, variant }).svg({ look: "line" });
    } catch {
      svg = "";
    }
  }
  thumbs.set(key, svg);
  return svg;
}

/**
 * A small picture of a craft, from its own drawing.
 * @param rocket The rocket's id.
 * @param variant The variant's id.
 */
export function craftPicture(rocket: string, variant: string): HTMLElement {
  const span = document.createElement("span");
  span.className = "craft-pic";
  span.innerHTML = thumbOf(rocket, variant);
  return span;
}
