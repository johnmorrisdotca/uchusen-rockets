// JAXA's second cargo ship, HTV-X. The sizes are JAXA's briefing on the first flight of 2 June 2025, page 10, read 2026-12-23. JAXA calls each of them approximate.
import type { Figure, Variant } from "./types.ts";

const J = "jaxa-htv-x1-briefing" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const HTV_X_LONG = 8;
export const HTV_X_WIDE = 4.4;
export const HTV_X_SPAN = 18.2;

export const HTV_X: Variant = {
  id: "htv-x",
  rocket: "htv-x",
  name: "HTV-X",
  status: "flown",
  firstFlight: { value: "2025-10-26", source: "jaxa-htv-x1-launch", note: "00:00 UTC, on the seventh H3." },
  slots: ["craft"],
  facts: {
    height: m(HTV_X_LONG, J, { note: "JAXA's \"about 8.0 m\", with the heat shields at the end." }),
    diameter: m(HTV_X_WIDE, J, { note: "JAXA's \"about 4.4 m\"." }),
    parts: { craft: m(HTV_X_LONG, J) },
    engines: { craft: { value: null, source: null, note: "Small thrusters only: it has no main engine." } },
    more: {
      mass: m(16000, J, { note: "Launch mass in kilograms, JAXA's \"about 16.0 t\"." }),
      wingCant: m(30, "jaxa-htv-x-specifications", { note: "Degrees each solar wing leans back." }),
    },
    sizes: {
      "Span with solar wings": m(HTV_X_SPAN, J, { note: "JAXA's \"about 18.2 m\"." }),
    },
  },
  note: "HTV-X in flight, its solar wings open, the hatch down as JAXA draws it on its rocket. The length, the width, the span and the wings' lean are JAXA's figures. JAXA's drawing and the photographs make it a little longer for its width than 8 metres, so the heights of the modules are fitted to JAXA's length. The two heat shields, the white frame and all the paint are judged from NASA's photographs of the first ship. No name, flag or mark is drawn.",
};

export const HTV_X_VARIANTS: readonly Variant[] = [HTV_X];
