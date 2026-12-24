// The page of a whole mission by hand: what the computer helps with, how fast the clock runs, and the hints.
import { SPEEDS } from "../src/mission/element.ts";
import { setReplayAssets } from "../src/mission/index.ts";
import { flightPage } from "./by-hand.ts";

setReplayAssets(new URL("assets/", document.baseURI).href);
flightPage({
  id: "mission",
  words: "ms",
  guide: "fly-a-mission",
  choices: { assist: ["both", "upright", "power", "none"], speed: SPEEDS.map(String), slow: ["on", "off"], hints: ["on", "off"] },
  defaults: { assist: "both", speed: "4", slow: "on", hints: "on" },
  follow: { helps: "assist" },
});
