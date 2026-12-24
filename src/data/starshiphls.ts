// Starship HLS, the Moon lander that SpaceX is building for NASA. It is planned: no lander has been built. NASA gives its height, its engines and its dates in slides of September 2026; its look is known from the maker's pictures only. Read 2026-12-24.
import { blank, type Figure, type Variant } from "./types.ts";

const P = "nasa-hls-iac-2026" as const;
const D = "nasa-hls-iac-2025" as const;
const A = "nasa-hls-2028" as const;

export const HLS_HIGH = 52;
export const HLS_WIDE = 9;

export const STARSHIP_HLS: Variant = {
  id: "starship-hls",
  rocket: "starship-hls",
  name: "Starship HLS",
  status: "announced",
  firstFlight: blank("Planned: no lander had been built when this was read, on 2026-12-24. NASA's chart of September 2026 puts a landing without a crew in the first quarter of 2028.", "not flown"),
  slots: ["craft"],
  facts: {
    height: { value: HLS_HIGH, source: P, brief: "planned", note: "171 ft. NASA's slides do not say whether the legs are counted. They are here, because it fits the maker's picture." },
    diameter: { value: HLS_WIDE, source: "wikipedia-starship", brief: "planned", estimate: true, derivation: "Starship's width: NASA calls the lander a version of Starship and gives no width of its own. On the maker's picture the width is 52 m / 5.9, which is 8.8 m." },
    parts: { craft: { value: HLS_HIGH, source: P, brief: "planned" } },
    engines: { craft: { value: "6 Raptor", source: P, brief: "planned", note: "NASA's slides of 2025 say three for sea level and three for a vacuum. The skirt hides them on the pictures, so they are not drawn." } },
    more: {
      firstLandingExpected: { value: "2028", source: P, brief: "planned", note: "Without a crew, in the first quarter. NASA plans the first landing with a crew for 2028 too, and had not chosen between this lander and Blue Moon Mark 2." } as Figure<number | string>,
      crew: { value: 2, source: A, brief: "planned", note: "For several days on the Moon, while two others stay in Orion." },
      room: { value: 614, source: D, brief: "planned, an estimate", note: "In cubic metres, the room for the crew. NASA marks it as estimated." },
      pictured: { value: "the whole lander", source: A, note: "No photograph exists. The shape, the windows, the band, the door, the lift and the legs are known only from the pictures that SpaceX made and NASA published." },
    },
  },
  note: "Starship HLS as it is planned, on the Moon with its lift down. Everything here is a plan: no lander has been built, and it may change. The height is NASA's. The shape is measured on a picture that SpaceX made in July 2025 and NASA published in October 2026: a white hull without flaps or tiles, a row of windows, a door on two arms with a lift under it, a dark band with openings in threes, and legs that stand out from the hull. The picture shows only the front and three of the legs. The band round the back and the fourth leg are estimates, drawn like the ones in front. An older picture of the same lander has a wide band of solar cells, which this one does not show. No name, flag or mark is drawn.",
};

export const STARSHIP_HLS_VARIANTS: readonly Variant[] = [STARSHIP_HLS];
