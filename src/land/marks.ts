// The two marks on the picture of a landing: a frame round the place to land, and where the craft comes down as it flies now.
import type { onPicture } from "./camera.ts";

const SVG = "http://www.w3.org/2000/svg";
const WAYS = {
  deck: [["", "M-19-9v-10h10M9-19h10v10M19 9v10h-10M-9 19h-10v-10"]],
  lands: [["no", "M-11-11L-4-4M11-11L4-4M-11 11L-4 4M11 11L4 4"], ["ok", "M-10 0L-3 8L11-9"]],
} as const;

export function markOn(stage: HTMLElement, name: keyof typeof WAYS): HTMLElement {
  const node = document.createElement("div");
  node.className = `over mark ${name}`;
  node.setAttribute("aria-hidden", "true");
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "-22 -22 44 44");
  for (const [className, d] of WAYS[name]) {
    const way = document.createElementNS(SVG, "path");
    way.setAttribute("class", className);
    way.setAttribute("d", d);
    svg.append(way);
  }
  node.append(svg, document.createElement("span"));
  return stage.appendChild(node);
}

/** Puts a mark on the picture, or at its edge where the place itself is outside it. */
export function pin(node: HTMLElement, { x, y, ahead }: ReturnType<typeof onPicture>, width: number, height: number, shown: boolean): void {
  node.hidden = !shown || !ahead;
  if (node.hidden) return;
  const [left, top] = [Math.min(width - 24, Math.max(24, x * width)), Math.min(height - 24, Math.max(24, y * height))];
  node.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
  node.classList.toggle("low", top > height - 48);
}
