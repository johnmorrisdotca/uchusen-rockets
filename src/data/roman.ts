// The Nancy Grace Roman Space Telescope. Sizes are NASA's own: its questions page for the length, the width and the mirror, its press kit for the mass, the antenna and the solar panels, and its launch release for the day. All read 2026-12-24.
import type { Figure, Variant } from "./types.ts";

const FAQ = "nasa-roman-faq" as const;
const KIT = "nasa-roman-press-kit" as const;
const LAUNCH = "nasa-roman-launch" as const;

/** The primary mirror's width, the dimension the painted model is scaled to. */
export const ROMAN_MIRROR: Figure = { value: 2.4, source: FAQ, note: "7.9 feet, the primary mirror, the same width as Hubble's." };

export const ROMAN_VARIANTS: readonly Variant[] = [
  {
    id: "roman",
    rocket: "roman",
    name: "Nancy Grace Roman Space Telescope",
    status: "flown",
    firstWord: "Launched",
    firstFlight: { value: "2026-08-30", source: LAUNCH, note: "7:26 a.m. EDT, on a Falcon Heavy from Launch Complex 39A." },
    slots: ["craft"],
    note: "NASA's 3D model (A) in the painted look, scaled so its primary mirror is the sourced 2.4 m; this package's own plain shapes in the line looks, at the same scale. NASA's model shows an earlier design: its aperture cover and antenna are shorter than those of the telescope that flew, so at this scale it stands 11.4 m where NASA gives over 12.7 m, and its solar array sun shield is 6.8 m across where NASA gives more than 4.4 m for the observatory's width. No mark was on the model, and none is drawn.",
    facts: {
      height: { value: 12.7, source: FAQ, brief: "or more, everything deployed", note: "NASA: over 42 feet (12.7 meters) long. NASA's model at the 2.4 m mirror stands 11.4 m." },
      diameter: { value: 4.4, source: FAQ, brief: "or more, everything deployed", note: "NASA: more than 14 feet (4.4 meters) wide when fully deployed. The solar array of NASA's model is 6.8 m across at the 2.4 m mirror." },
      parts: { craft: { value: 12.7, source: FAQ, brief: "or more, everything deployed" } },
      engines: {},
      more: {
        "dry-mass": { value: 8000, source: KIT, note: "About 18,000 pounds, the press kit's dry mass." },
        "solar-panels": { value: 6, source: KIT },
      },
      sizes: {
        Mirror: ROMAN_MIRROR,
        "High-gain antenna": { value: 1.7, source: KIT, note: "5.6 feet in diameter." },
        "Solar panel length": { value: 3, source: KIT, note: "Each of the six panels is about 7 by 10 feet (2 by 3 meters)." },
        "Solar panel width": { value: 2, source: KIT, note: "Each of the six panels is about 7 by 10 feet (2 by 3 meters)." },
      },
    },
  },
];
