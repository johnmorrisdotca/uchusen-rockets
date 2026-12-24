// Blue Moon Mark 1, Blue Origin's cargo lander, built and tested and not yet flown. Its maker's pages give no size: the height, the diameter and the weight are those of its filing with the US radio regulator, as SpaceNews reports them. The plans are NASA's of September 2026. Read 2026-12-24.
import { blank, type Figure, type Variant } from "./types.ts";

const F = "spacenews-blue-moon-mark-1" as const;
const N = "nasa-blue-moon-mark-1-tests" as const;
const P = "nasa-hls-iac-2026" as const;
const B = "blue-origin-blue-moon-mark-1" as const;
const G = "nasa-blue-moon-mark-1-gallery" as const;

export const BLUE_MOON_HIGH = 8.05;
export const BLUE_MOON_WIDE = 3.08;
const FILED = "From Blue Origin's filing with the US Federal Communications Commission.";

export const BLUE_MOON_MARK_1: Variant = {
  id: "blue-moon-mark-1",
  rocket: "blue-moon-mark-1",
  name: "Blue Moon Mark 1",
  status: "announced",
  firstFlight: blank("Built and tested, and not launched when this was read, on 2026-12-24. NASA's chart of September 2026 puts its first flight in the first quarter of 2027.", "not flown"),
  slots: ["craft"],
  facts: {
    height: { value: BLUE_MOON_HIGH, source: F, note: FILED },
    diameter: { value: BLUE_MOON_WIDE, source: F, note: `${FILED} On the photographs it fits the metal ring at the body's foot. The white ring on top, the tanks and the legs reach further.` },
    parts: { craft: { value: BLUE_MOON_HIGH, source: F } },
    engines: { craft: { value: "BE-7", source: B, note: "The maker's page names one engine. It burns liquid hydrogen and liquid oxygen. Its bell is hidden on every picture that was found, so it is not drawn." } },
    more: {
      firstFlightExpected: { value: "2027", source: P, brief: "planned", note: "In its first quarter. NASA's page of its tests says that it takes two NASA instruments to the south polar region." } as Figure<number | string>,
      mass: { value: 21350, source: F, brief: "announced", note: `In kilograms, the most that it weighs with its fuel. ${FILED}` },
      cargo: { value: 3000, source: B, brief: "announced", note: "In kilograms, the most that it is to land." },
      photographed: { value: "the body, the ring, the tanks and the legs", source: N, note: "NASA's photographs show the real lander, named Endurance, in its maker's hall and in a vacuum chamber at the Johnson Space Center in 2026." },
      pictured: { value: "the lander standing on the Moon, its solar wings and the white box in front", source: G, note: "These are known from the maker's own picture only, and NASA calls it an artist's rendering. It shows a later lander that brings a rover. NASA's photographs of the first one in 2026 show no wings and no box. The crane on the picture is not drawn." },
    },
  },
  note: "Blue Moon Mark 1 as its first flight is planned. It is built and tested, and it had not flown when this was read, on 2026-12-24. The height and the diameter are sourced, from the maker's filing. The eight-sided white ring, the gold barrel, the four tanks, the foils and the legs are judged from NASA's photographs of the real lander, and measured on two of the maker's pictures. How it stands on the Moon, the two solar wings, the rail that they stand on and the tall white box in front are taken from one of those pictures. It shows a later lander, and NASA's photographs of the first one do not show them. No name, flag or mark is drawn.",
};

export const BLUE_MOON_MARK_1_VARIANTS: readonly Variant[] = [BLUE_MOON_MARK_1];
