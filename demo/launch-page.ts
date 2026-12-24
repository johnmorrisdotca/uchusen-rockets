// The page of launching by hand: what the computer helps with, how fast the clock runs, the hints and the camera.
import { CAMERAS, SPEEDS } from "../src/launch/element.ts";
import { setReplayAssets } from "../src/launch/index.ts";
import { flightPage } from "./by-hand.ts";

setReplayAssets(new URL("assets/", document.baseURI).href);
flightPage({
  id: "launch",
  words: "lh",
  guide: "launch-by-hand",
  choices: { assist: ["both", "tilt", "power", "none"], speed: SPEEDS.map(String), slow: ["on", "off"], hints: ["on", "off"], camera: CAMERAS },
  defaults: { assist: "both", speed: "2", slow: "on", hints: "on", camera: "chase" },
  follow: { helps: "assist" },
});
