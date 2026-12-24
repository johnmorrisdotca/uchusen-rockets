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

/** The 3D view, or null where the browser has no WebGL. `lost` is called when the browser takes WebGL away from it. */
export async function openView(node: HTMLElement, changed: () => void, lost: (view: ReplayView) => void): Promise<ReplayView | null> {
  if (!glProbe().works) return null;
  const { ReplayView: View } = await import("./view.ts");
  const folder = (name: string): string | null => {
    const value = node.getAttribute(name);
    return value ? `${value.replace(/\/$/, "")}/` : null;
  };
  const { software } = glProbe();
  try {
    const view = new View({ assets: folder("assets") ?? assetBase ?? new URL("../assets/", import.meta.url).href, earth: folder("earth-texture"), light: software || media("(pointer: coarse), (max-width: 600px)"), still: media("(prefers-reduced-motion: reduce)"), changed });
    view.canvas.addEventListener("webglcontextlost", () => lost(view));
    return view;
  } catch {
    return null;
  }
}
