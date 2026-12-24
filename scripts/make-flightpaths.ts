// Calculates the flight paths and writes them to src/flightpath/tracks. What the fits found is kept in scripts/flightpath/fitted, so a second run only flies them again.
//   node scripts/make-flightpaths.ts starship-flight-16            write one flight again from its kept fit
//   node scripts/make-flightpaths.ts starship-flight-16 --fit      fit it afresh (about half a minute); --fit=climb, ship, back or descent for one part. --fit=ship keeps the stack's climb
//   node scripts/make-flightpaths.ts starship-flight-16 --fit --again   fit it again, starting from its kept fit
//   node scripts/make-flightpaths.ts starship-flight-16 --fit=back --again --hold   the same, and the booster keeps to the path stored now once its burn back is over
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { type FlightPathId, loadFlightPath } from "../src/flightpath/index.ts";
import { type Fitted, work } from "./flightpath/flight.ts";
import { FLIGHTS } from "./flightpath/flights.ts";

const asked = process.argv.slice(2).filter((one) => !one.startsWith("--"));
const fresh = process.argv.find((one) => one.startsWith("--fit"));
mkdirSync(new URL("flightpath/fitted/", import.meta.url), { recursive: true });
for (const facts of FLIGHTS) {
  if (asked.length && !asked.includes(facts.id)) continue;
  const kept = new URL(`flightpath/fitted/${facts.id}.json`, import.meta.url);
  const last = existsSync(kept) ? (JSON.parse(readFileSync(kept, "utf8")) as Fitted) : {};
  const before = fresh === "--fit" ? {} : { ...last };
  const part = fresh?.split("=")[1] as keyof Fitted | "ship" | undefined;
  if (part === "ship") before.climb = Object.fromEntries(Object.entries(before.climb ?? {}).filter(([key]) => !/^(ship|raise|yaw)/.test(key)));
  else if (part) delete before[part];
  const { packed, fitted, kept: points } = work(facts, before, process.argv.includes("--log") ? facts.id : undefined, process.argv.includes("--again") ? last : {}, process.argv.includes("--hold") ? await loadFlightPath(facts.id as FlightPathId) : undefined);
  writeFileSync(kept, `${JSON.stringify(fitted, null, 1)}\n`);
  const text = `// ${facts.id}: calculated by scripts/make-flightpaths.ts from the facts in scripts/flightpath/flights.ts. Not written by hand.\nimport type { PackedFlight } from "../decode.ts";\n\nexport const FLIGHT: PackedFlight = ${JSON.stringify(packed)};\n`;
  writeFileSync(new URL(`../src/flightpath/tracks/${facts.id}.ts`, import.meta.url), text);
  console.log(facts.id, points, packed.within, `${(text.length / 1024).toFixed(1)} KB, gzipped ${(gzipSync(text).length / 1024).toFixed(1)} KB`);
}
