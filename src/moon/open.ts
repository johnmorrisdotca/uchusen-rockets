// Opens the 3D view of a landing on the Moon, with what the reader's device asks for.
import { glProbe } from "../element/probe.ts";
import { media } from "../replay/open.ts";
import type { Ground } from "./ground.ts";
import type { MoonView } from "./view.ts";

/** The 3D view, or null where the browser has no WebGL. `lost` is called when the browser takes WebGL away from it. */
export async function openMoon(ground: Ground, assets: string, changed: () => void, lost: (view: MoonView) => void): Promise<MoonView | null> {
  if (!glProbe().works) return null;
  const { MoonView: View } = await import("./view.ts");
  try {
    const view = new View(ground, { assets, light: glProbe().software || media("(pointer: coarse), (max-width: 600px)"), changed });
    view.canvas.addEventListener("webglcontextlost", () => lost(view));
    return view;
  } catch {
    return null;
  }
}
