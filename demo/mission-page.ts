// The page of a whole mission by hand: where it starts, which stage the reader flies, what the computer helps with, how fast the clock runs, and the hints.
import { SPEEDS, STARTS } from "../src/mission/element.ts";
import { setReplayAssets } from "../src/mission/index.ts";
import { flightPage } from "./by-hand.ts";

if (new URLSearchParams(location.search).get("flight") === "return") {
  const page = document.querySelector<HTMLTemplateElement>("#return-flight")!;
  document.querySelector(".ms")!.replaceWith(page.content.cloneNode(true));
  void import("./return-page.ts").then(({ showReturn }) => showReturn());
} else {
  setReplayAssets(new URL("assets/", document.baseURI).href);
  flightPage({
    id: "mission",
    words: "ms",
    guide: "fly-a-mission",
    choices: { start: STARTS, craft: ["first", "second"], assist: ["both", "upright", "power", "none"], speed: SPEEDS.map(String), slow: ["on", "off"], hints: ["on", "off"] },
    defaults: { start: "pad", craft: "first", assist: "both", speed: "4", slow: "on", hints: "on" },
    follow: { helps: "assist" },
    only: { craft: ["start", "pad"] },
  });
}
