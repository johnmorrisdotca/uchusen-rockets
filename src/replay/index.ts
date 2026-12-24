// The flight view: importing this defines <uchusen-replay>. three.js comes with it only when one is on screen.
import { UchusenReplay } from "./element.ts";

if (typeof customElements !== "undefined" && !customElements.get("uchusen-replay")) customElements.define("uchusen-replay", UchusenReplay);

export { setReplayAssets, UchusenReplay } from "./element.ts";
export type { ReplayEvent, ReplayState } from "./element.ts";
export type { CameraName, Reader } from "./cameras.ts";
