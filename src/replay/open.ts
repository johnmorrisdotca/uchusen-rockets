// Opens the 3D view for an element of this package, with what its attributes and the reader's device ask for.
import { glProbe } from "../element/probe.ts";
import type { ReplayView } from "./view.ts";

export const media = (query: string): boolean => typeof matchMedia === "function" && matchMedia(query).matches;

let assetBase: string | null = null;

/**
 * Sets the folder with this package's assets, for every `<uchusen-replay>` and `<uchusen-land>` with no `assets` attribute. The default is the `assets` folder next to the package's code.
 *
 * @param base The folder's URL.
 *
 * @example
 * ```ts no-run
 * import { setReplayAssets } from "@johnmorrisdotca/uchusen-rockets/replay";
 *
 * setReplayAssets("/rockets/assets/");
 * ```
 */
export function setReplayAssets(base: string): void {
  assetBase = base.endsWith("/") ? base : `${base}/`;
}

const folder = (node: HTMLElement, name: string): string | null => {
  const value = node.getAttribute(name);
  return value ? `${value.replace(/\/$/, "")}/` : null;
};
/** The folder with this package's assets, for an element. */
export const assetsOf = (node: HTMLElement): string => folder(node, "assets") ?? assetBase ?? new URL("../assets/", import.meta.url).href;

/** The 3D view, or null where the browser has no WebGL. `lost` is called when the browser takes WebGL away from it. */
export async function openView(node: HTMLElement, changed: () => void, lost: (view: ReplayView) => void): Promise<ReplayView | null> {
  if (!glProbe().works) return null;
  const { ReplayView: View } = await import("./view.ts");
  const { software } = glProbe();
  try {
    const view = new View({ assets: assetsOf(node), earth: folder(node, "earth-texture"), light: software || media("(pointer: coarse), (max-width: 600px)"), still: media("(prefers-reduced-motion: reduce)"), changed });
    view.canvas.addEventListener("webglcontextlost", () => lost(view));
    return view;
  } catch {
    return null;
  }
}
