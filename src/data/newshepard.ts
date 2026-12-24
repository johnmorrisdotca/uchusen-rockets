// New Shepard as its article gives it: the whole, the width and the one engine. The maker publishes no length for the booster or the capsule in a page read here, so both are blank and drawn from photographs.
import { blank, type Figure, type Variant } from "./types.ts";

const S = "wikipedia-new-shepard" as const;
const FIRST: Figure<string> = { value: "2015-04-29", source: S, note: "Uncrewed. The first crewed flight was on 2021-07-20." };
const WIDE: Figure = { value: 3.81, source: S, note: "12.5 feet." };
const ENGINE: Figure<string> = { value: "1 BE-3", source: S };
const JUDGED = "The outline, the split between booster and capsule, the ring fin, the fins, the legs, the windows and the paint are judged from photographs. No lettering, feather or emblem is drawn.";

export const NEW_SHEPARD_VARIANTS: readonly Variant[] = [
  {
    id: "new-shepard",
    rocket: "new-shepard",
    name: "New Shepard",
    status: "flown",
    firstFlight: FIRST,
    slots: ["first-stage", "capsule"],
    note: `The booster with its legs folded and the crew capsule on top. It flies up past 100 km and comes straight back: the capsule lands under parachutes and the booster on its legs. ${JUDGED}`,
    facts: {
      height: { value: 19.2, source: S, note: "63 feet.", others: [{ value: 18, source: "space-com-new-shepard", note: "60 feet (18 m) in its list of the rocket's specifications." }] },
      diameter: WIDE,
      parts: { "first-stage": blank("No source read here gives the booster's length: 15.8 m is drawn, judged from photographs."), capsule: blank("No source read here gives the capsule's height: 3.4 m is drawn, judged from photographs.") },
      engines: { "first-stage": ENGINE },
      more: {},
    },
  },
  {
    id: "landed",
    rocket: "new-shepard",
    name: "New Shepard booster, landed",
    status: "flown",
    firstFlight: { value: "2015-11-23", source: S, note: "The first landing of a New Shepard booster." },
    slots: ["first-stage"],
    note: `The booster alone after a flight, standing on its four legs with the eight brakes under its ring fin still out. ${JUDGED}`,
    facts: {
      height: blank("No source read here gives the booster's height on its legs."),
      diameter: WIDE,
      parts: { "first-stage": blank("No source read here gives it.") },
      engines: { "first-stage": ENGINE },
      more: {},
    },
  },
];
