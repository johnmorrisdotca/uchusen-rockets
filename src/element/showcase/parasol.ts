import type { ShowcasePreset } from "../showcaseView.ts";

export const parasol: ShowcasePreset = {
  rocket: "fleet-parasol",
  variant: "parasol",
  fov: 47,
  shot(aspect) {
    return {
      angle: { az: 32, el: 24 },
      roll: -12,
      target: [0, 450, 0],
      distance: Math.max(1210, 420 / aspect),
    };
  },
  sun: [1.2, 0.6, 0.5],
  drives: [{
    slot: "parasol-drive",
    bells: [{ x: 0, y: 0.68, z: 0, exit: 14.4 }],
    wakes: [{ at: [0, 0.68, 0], scale: [0.8, 1.3, 0.8], intensity: 1.1 }],
  }],
  exhaustLight: { at: [0, -60, 0], intensity: 1800 },
};
