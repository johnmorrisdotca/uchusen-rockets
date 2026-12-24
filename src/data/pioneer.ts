// Pioneer 10 and 11 share a model. The dimensions are from NASA's spacecraft record. Pioneer 10's UTC launch date is from NASA's Major Launch Record.
import { PIONEER_11_LAUNCH } from "./pioneer-11.ts";
import type { Figure, Variant } from "./types.ts";

const S = "nasa-pioneer-record" as const;

/** The high-gain antenna. The file is already this wide, so it is not scaled further. */
export const PIONEER_DISH: Figure = { value: 2.74, source: S, note: "A parabolic dish, 46 cm deep." };

export const PIONEER_VARIANTS: readonly Variant[] = [
  {
    id: "pioneer",
    rocket: "pioneer",
    name: "Pioneer",
    status: "flown",
    firstWord: "Launched",
    firstFlight: {
      value: "1972-03-03",
      source: "nasa-pioneer-launch-record",
      note: `Pioneer 10, UTC. Pioneer 11 launched on ${PIONEER_11_LAUNCH.value} UTC.`,
      others: [{ value: "1972-03-02", source: "nasa-pioneer-10", note: "March 2 was the local date. The Major Launch Record dates the launch March 3 GMT." }],
    },
    slots: ["craft"],
    note: "One model for Pioneer 10 and Pioneer 11. NASA's model in the painted look. Its high-gain antenna is already the sourced 2.74 m, so it is not scaled further; the file stands 8.25 m. Its pictures are left out; its foils and metals are coloured from NASA's photographs. This package's own plain shape in the line looks, from the sourced antenna and the 6.6 m magnetometer boom. No mark is drawn.",
    facts: {
      height: { value: 6.6, source: S, note: "The magnetometer boom. NASA's model, with the antenna at 2.74 m, stands 8.25 m." },
      diameter: PIONEER_DISH,
      parts: { craft: { value: 6.6, source: S, note: "The magnetometer boom." } },
      engines: {},
      more: { pioneer11Launch: PIONEER_11_LAUNCH },
      sizes: { Antenna: PIONEER_DISH },
    },
  },
];
