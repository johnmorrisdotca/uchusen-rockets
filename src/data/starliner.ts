// Boeing's Starliner: the crew module on its service module. The height, the width, the engine counts and the first flight are Boeing's reporter's notebook, read 2026-12-23.
import type { Figure, Variant } from "./types.ts";

const B = "boeing-starliner-notebook" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const STARLINER_HIGH = 5.03;
export const STARLINER_WIDE = 4.57;

export const STARLINER: Variant = {
  id: "starliner",
  rocket: "starliner",
  name: "Starliner",
  status: "flown",
  firstFlight: { value: "2019-12-20", source: B, note: "Orbital Flight Test, with nobody aboard. It reached orbit and did not reach the station." },
  slots: ["craft"],
  facts: {
    height: m(STARLINER_HIGH, B, { note: "16.5 feet, the crew module and the service module together." }),
    diameter: m(STARLINER_WIDE, B, { note: "15 feet. The four thruster pods and the pierced ring stand out from it; Boeing gives no size for them." }),
    parts: { craft: m(STARLINER_HIGH, B) },
    engines: { craft: { value: "4 launch abort engines, 20 manoeuvring thrusters, 28 small thrusters on the service module; 12 on the crew module", source: B } },
    more: {},
  },
  note: "Starliner as it comes to the space station, its nose cover open. The height and the width are Boeing's. Where the two modules meet, the pods, the windows, the hatch, the nose cover and all the paint are judged from NASA's photographs, and the abort engines and the solar cells on its base from the drawing in Boeing's notebook. No name, flag or mark is drawn.",
};

export const STARLINER_VARIANTS: readonly Variant[] = [STARLINER];
