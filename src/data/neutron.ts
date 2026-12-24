// Neutron, which has not flown. Its maker's pages do not answer an automated reader, so its sizes are the ones Wikidata takes from the maker's payload guide, and its state is the news of October 2026.
import { blank, type Figure, type Variant } from "./types.ts";

const D = "wikidata-neutron" as const;
const N = "satellitetoday-neutron" as const;
const m = (value: number, extra: Partial<Figure> = {}): Figure => ({ value, source: D, brief: "announced", ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: D, brief: "announced", ...extra });

export const NEUTRON_SECOND_DIAMETER = m(4.9);

export const NEUTRON_VARIANTS: readonly Variant[] = [
  {
    id: "neutron",
    rocket: "neutron",
    name: "Neutron",
    status: "announced",
    firstFlight: blank("It had not flown when this was read, on 2026-12-23. The maker said on 2026-10-14 that the first flight moves to 2027, and set no date.", "not flown"),
    slots: ["first-stage", "second-stage", "fairing"],
    note: "Announced and not flown, as read on 2026-12-23. In October 2026 Rocket Lab put the first flight off to 2027, after flaws were found in the dome of a first-stage tank. The rocket may change before it flies. The fairing's two halves stay hinged to the first stage and open to let the second stage out, and the first stage is to land. The whole, the widths, the second stage and the engine count are Wikidata's, which cites the maker's payload guide. The design has changed over the years: this is the shape the maker showed on 27 July 2023, with two fairing halves and legs that fold. On that picture the hull is 5.95 m across under the fairing and 6.7 m near its foot, at a scale where the whole is 42.8 m. The sourced width is 7 m, so only the foot is opened out to it. The strakes, the four small wings, the folded legs, the engines' size and the paint are judged from the same picture. No name, flag or mark is drawn.",
    facts: {
      height: m(42.8, { note: "The first stage with its fairing, which is the whole." }),
      diameter: m(7, { note: "The whole rocket's width, drawn at the foot of the first stage. Wikidata also gives 5 m for the fairing, from papers of 2021 and 2022, before the shape changed." }),
      parts: {
        "first-stage": blank("The 42.8 m is the first stage and its fairing together: 36.1 m is drawn below the fairing, judged from the maker's picture."),
        "second-stage": m(11.5, { note: "It hangs inside the first stage." }),
        fairing: blank("The 42.8 m is the first stage and its fairing together: 6.7 m is drawn, judged from the maker's picture."),
      },
      engines: { "first-stage": said("9 Archimedes"), "second-stage": said("1 Archimedes") },
      more: { firstFlightExpected: { value: "2027", source: N, brief: "announced" } as Figure<number | string> },
    },
  },
];
