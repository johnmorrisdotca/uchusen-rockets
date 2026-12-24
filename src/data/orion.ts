// Orion with its European service module, as it flies after the launch: the crew module, the ring that joins it and the module ESA supplies, with the four solar wings open. The two lengths and the width are NASA's Orion reference guide, the wings are NASA's leaflet on the service module, and the span is ESA's page. All read 2026-12-23.
import type { Figure, Variant } from "./types.ts";

const G = "nasa-orion-guide" as const;
const L = "nasa-orion-service-module" as const;
const E = "esa-orion-service-module" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const ORION_CREW = 3.35;
export const ORION_SERVICE = 4.78;
export const ORION_LONG = Number((ORION_CREW + ORION_SERVICE).toFixed(2));
export const ORION_WIDE = 5.03;

export const ORION: Variant = {
  id: "orion",
  rocket: "orion",
  name: "Orion with its European service module",
  status: "flown",
  firstFlight: { value: "2022-11-16", source: "nasa-sls-fact-2024", note: "Artemis I, the first flight with the European service module. An Orion crew module alone flew on 5 December 2014." },
  slots: ["craft"],
  facts: {
    height: m(ORION_LONG, G, { note: "The crew module's 11 feet and the service module's 15.7 feet, added here. NASA's guide does not print the sum." }),
    diameter: m(ORION_WIDE, G, { note: "16.5 feet, for the crew module and for the service module." }),
    parts: { craft: m(ORION_LONG, G, { note: "From the main engine's lip to the top of the crew module." }) },
    engines: { craft: { value: "1 main engine, 8 auxiliary engines, 24 small thrusters", source: G, note: "33 engines on the service module." } },
    more: {
      crewModuleLength: m(ORION_CREW, G, { note: "11 feet." }),
      serviceModuleLength: m(ORION_SERVICE, G, { note: "15.7 feet, in the guide's table. Its text gives about 13 feet for the European part with the engine and the tanks, and ESA's page gives 4 m." }),
      serviceModuleBody: m(2, E, { note: "ESA: the main body is around 2 m high. NASA's 13 feet include the engine." }),
      wings: m(4, G),
      panels: m(12, L, { note: "Three on each wing." }),
    },
    sizes: {
      "Span with solar wings": m(19, E, { note: "ESA's 19 m. NASA's guide says 62 feet, 18.9 m.", others: [{ value: 18.9, source: G, note: "62 feet when extended." }] }),
      "Solar wing length": m(7, L, { note: "About 7 m by 2 m." }),
      "Solar wing width": m(2, L, { note: "Each panel is about 2 m by 2 m." }),
    },
  },
  note: "Orion as it flies to the Moon, without its launch escape tower and the covers it drops on the way up. The lengths and the width are NASA's guide, and the wings are NASA's and ESA's. The service module's own body width, the engine bell, the places of the windows and thrusters and all the paint are judged from the photographs of Artemis I. The wings are turned to one sun behind the craft, as they can turn. No name, flag or mark is drawn.",
};

export const ORION_VARIANTS: readonly Variant[] = [ORION];
