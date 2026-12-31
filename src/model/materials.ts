// One material naming scheme for every part from every source: this package's code and the licensed models alike. The viewer reads these names, so a part from anywhere looks as if it belongs, in the
// painted look and in the two line looks. Colours are sRGB.
import type { FillName } from "../looks.ts";
import type { Skin } from "../skin.ts";
import { FLEET_PALETTE as P } from "./fleet/palette.ts";

/**
 * One material: its colour, how metal and how rough it is in a 3D view, and the fill group it takes in a drawing.
 *
 * @example
 * ```ts
 * import { MATERIALS, type MaterialSpec } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const steel: MaterialSpec = MATERIALS.steel;
 * console.log(steel.color, steel.fill);
 * ```
 */
export interface MaterialSpec {
  color: string;
  metal: number;
  rough: number;
  /** The fill it takes in a drawing. */
  fill: FillName;
  /** How brightly it glows. Engine materials (`coil-lit`, `window`, `grow-lamp`) glow with the Engines switch. Lamp materials glow with the Lights choice. Left out: it never glows. */
  glow?: number;
  /** The colour of that glow; left out: its own colour. */
  glowColor?: string;
  /** How opaque it is in a painted 3D view, 0 to 1: glass you can see through. Left out: solid. */
  opacity?: number;
  /** What a guest material wears in the painted 3D view: rings, waves, dirt. The materials of this package have theirs by name. */
  skin?: Skin;
  /** A guest material's own shader code for the painted 3D view: `head` holds its functions and `body` runs for each pixel, after the skin. See `addCraft`. */
  paint?: { head?: string; body: string };
}

/** This package's own materials. */
const OWN = {
  steel: { color: "#c3c7cb", metal: 1, rough: 0.3, fill: "hull" },
  tile: { color: "#101114", metal: 0, rough: 0.62, fill: "tile" },
  "tile-plain": { color: "#101114", metal: 0, rough: 0.6, fill: "tile" },
  "steel-seamed": { color: "#dadde0", metal: 1, rough: 0.3, fill: "hull" },
  "steel-heat": { color: "#d0ccc5", metal: 1, rough: 0.36, fill: "hull" },
  "tile-hex": { color: "#101114", metal: 0, rough: 0.62, fill: "tile" },
  soot: { color: "#17181a", metal: 0.2, rough: 0.85, fill: "dark" },
  dark: { color: "#1c1d20", metal: 0.4, rough: 0.55, fill: "dark" },
  bell: { color: "#2c2d31", metal: 0.55, rough: 0.42, fill: "bell" },
  "bell-inside": { color: "#0a0a0c", metal: 0.2, rough: 0.8, fill: "dark" },
  "engine-metal": { color: "#6d7075", metal: 0.85, rough: 0.4, fill: "metal" },
  "engine-pale": { color: "#b9bcc0", metal: 0.6, rough: 0.5, fill: "metal" },
  fin: { color: "#6b6e73", metal: 0.85, rough: 0.5, fill: "metal" },
  "fin-dark": { color: "#2a2b2f", metal: 0.4, rough: 0.55, fill: "dark" },
  white: { color: "#cfcfca", metal: 0, rough: 0.5, fill: "white" },
  "white-worn": { color: "#c4c2ba", metal: 0, rough: 0.58, fill: "white" },
  "white-sooted": { color: "#b9b6ae", metal: 0, rough: 0.66, fill: "white" },
  black: { color: "#141518", metal: 0, rough: 0.45, fill: "dark" },
  "deck-worn": { color: "#2a2b2d", metal: 0.1, rough: 0.78, fill: "dark" },
  "deck-grey": { color: "#5a676b", metal: 0.05, rough: 0.78, fill: "metal" },
  "house-white": { color: "#d6d6d1", metal: 0, rough: 0.5, fill: "white" },
  "hull-navy": { color: "#16213d", metal: 0.1, rough: 0.55, fill: "dark" },
  "ship-red": { color: "#8f1f22", metal: 0.05, rough: 0.6, fill: "metal" },
  "ship-blue": { color: "#123f86", metal: 0.1, rough: 0.5, fill: "metal" },
  "hull-orange-red": { color: "#c8431a", metal: 0, rough: 0.55, fill: "metal" },
  "winch-green": { color: "#4f8f80", metal: 0.1, rough: 0.5, fill: "metal" },
  "frame-steel": { color: "#3a3f45", metal: 0.35, rough: 0.6, fill: "dark" },
  "deck-tan": { color: "#b59a63", metal: 0, rough: 0.85, fill: "white" },
  "deck-pale": { color: "#7f95ab", metal: 0.05, rough: 0.6, fill: "white" },
  "hull-black": { color: "#1b1c1f", metal: 0.1, rough: 0.6, fill: "dark" },
  "deck-primer": { color: "#8a6d4f", metal: 0.05, rough: 0.85, fill: "white" },
  "deck-plum": { color: "#74585e", metal: 0.05, rough: 0.8, fill: "white" },
  "deck-charcoal": { color: "#17181a", metal: 0.05, rough: 0.8, fill: "dark" },
  "hull-charcoal": { color: "#111214", metal: 0.05, rough: 0.6, fill: "dark" },
  "deck-sky": { color: "#1f70aa", metal: 0.05, rough: 0.6, fill: "metal" },
  "liner-blue": { color: "#3f86c8", metal: 0.05, rough: 0.4, fill: "metal" },
  "liner-pale": { color: "#86b9de", metal: 0.05, rough: 0.45, fill: "white" },
  "funnel-buff": { color: "#c88a4a", metal: 0, rough: 0.5, fill: "metal" },
  "mast-wood": { color: "#b5763c", metal: 0, rough: 0.6, fill: "metal" },
  "glass-dome": { color: "#1d4a6b", metal: 0.3, rough: 0.1, fill: "dark" },
  "boat-orange": { color: "#e08a24", metal: 0, rough: 0.5, fill: "metal" },
  "slide-green": { color: "#55ab36", metal: 0, rough: 0.3, fill: "metal" },
  "slide-purple": { color: "#6d3a96", metal: 0, rough: 0.3, fill: "dark" },
  "slide-teal": { color: "#17949f", metal: 0, rough: 0.3, fill: "metal" },
  "slide-yellow": { color: "#e0b91c", metal: 0, rough: 0.3, fill: "metal" },
  "slide-pink": { color: "#cc3f7c", metal: 0, rough: 0.3, fill: "metal" },
  "water-pool": { color: "#2ea6c4", metal: 0.1, rough: 0.1, fill: "white" },
  "roof-blue": { color: "#2a6cab", metal: 0.05, rough: 0.5, fill: "metal" },
  "hull-indigo": { color: "#18244a", metal: 0.1, rough: 0.55, fill: "dark" },
  "hull-ink": { color: "#141d36", metal: 0.1, rough: 0.55, fill: "dark" },
  "hull-barge": { color: "#232427", metal: 0.1, rough: 0.68, fill: "dark" },
  "mark-white": { color: "#c9c6bd", metal: 0, rough: 0.7, fill: "white" },
  "mark-yellow": { color: "#c39a24", metal: 0, rough: 0.68, fill: "metal" },
  "pad-concrete": { color: "#b3aa98", metal: 0, rough: 0.92, fill: "white" },
  "pad-paint": { color: "#34322f", metal: 0, rough: 0.85, fill: "dark" },
  "ground-pale": { color: "#b0a285", metal: 0, rough: 1, fill: "white" },
  "ground-earth": { color: "#5a5344", metal: 0, rough: 1, fill: "dark" },
  gravel: { color: "#8c8373", metal: 0, rough: 1, fill: "metal" },
  asphalt: { color: "#4c4a47", metal: 0, rough: 0.95, fill: "dark" },
  "ink-worn": { color: "#6a6e74", metal: 0.15, rough: 0.72, fill: "dark" },
  gold: { color: "#c8a24c", metal: 1, rough: 0.28, fill: "metal" },
  "gold-foil": { color: "#c8a24c", metal: 1, rough: 0.3, fill: "metal" },
  solar: { color: "#10163a", metal: 0.4, rough: 0.22, fill: "dark" },
  glass: { color: "#141c26", metal: 0.1, rough: 0.08, fill: "dark" },
  blue: { color: "#1d4f96", metal: 0.25, rough: 0.5, fill: "metal" },
  foam: { color: "#a9592a", metal: 0, rough: 0.8, fill: "foam" },
  yellow: { color: "#c9a227", metal: 0.1, rough: 0.6, fill: "metal" },
  concrete: { color: "#8b8d8a", metal: 0, rough: 0.9, fill: "metal" },
  ground: { color: "#4d5a41", metal: 0, rough: 1, fill: "dark" },
  sand: { color: "#c3b58c", metal: 0, rough: 1, fill: "white" },
  water: { color: "#27475e", metal: 0.1, rough: 0.4, fill: "dark" },
  red: { color: "#a4322b", metal: 0.1, rough: 0.5, fill: "metal" },
  "hull-white": { color: P.protected, metal: 0.25, rough: 0.5, fill: "white" },
  "hull-white-worn": { color: "#b9b7ae", metal: 0.3, rough: 0.62, fill: "white" },
  "hull-orange": { color: P.shield, metal: 0.35, rough: 0.5, fill: "metal" },
  "hull-orange-worn": { color: "#a86432", metal: 0.4, rough: 0.62, fill: "metal" },
  "hull-dawn": { color: "#eca637", metal: 0.55, rough: 0.36, fill: "metal" },
  "hull-dawn-worn": { color: "#b87a2c", metal: 0.5, rough: 0.55, fill: "metal" },
  "hull-yellow": { color: P.service, metal: 0.3, rough: 0.5, fill: "metal" },
  "hull-grey": { color: P.structure, metal: 0.65, rough: 0.45, fill: "metal" },
  "hull-grey-dark": { color: "#4b5057", metal: 0.7, rough: 0.5, fill: "dark" },
  "hull-blue": { color: "#55778c", metal: 0.4, rough: 0.5, fill: "metal" },
  "panel-dark": { color: P.heatSink, metal: 0.55, rough: 0.55, fill: "dark" },
  coolant: { color: P.coolant, metal: 0.55, rough: 0.4, fill: "metal" },
  blanket: { color: "#e3e0d8", metal: 0.05, rough: 0.9, fill: "white" },
  copper: { color: "#b8733a", metal: 1, rough: 0.34, fill: "metal" },
  coil: { color: P.coil, metal: 1, rough: 0.26, fill: "metal" },
  radiator: { color: "#e4e2da", metal: 0.15, rough: 0.4, fill: "white" },
  "radiator-hot": { color: "#9b4b3a", metal: 0.3, rough: 0.5, fill: "metal" },
  hazard: { color: "#dcb126", metal: 0.1, rough: 0.55, fill: "metal" },
  frost: { color: "#b9d2de", metal: 0.1, rough: 0.55, fill: "white" },
  "lamp-amber": { color: "#ffb43a", metal: 0, rough: 0.3, fill: "metal", glow: 1.2 },
  "lamp-blue": { color: P.light, metal: 0, rough: 0.2, fill: "white", glow: 1 },
  "lamp-red": { color: "#d8372f", metal: 0, rough: 0.35, fill: "metal", glow: 1.5 },
  deck: { color: "#7b7f84", metal: 0.3, rough: 0.7, fill: "metal" },
  plant: { color: P.farm, metal: 0, rough: 0.8, fill: "dark" },
  fuel: { color: P.propellant, metal: 0.1, rough: 0.35, fill: "metal" },
  core: { color: "#e9f6ff", metal: 0, rough: 0.2, fill: "white" },
  "blanket-worn": { color: "#cfccc2", metal: 0.05, rough: 0.92, fill: "white" },
  foil: { color: P.foil, metal: 1, rough: 0.3, fill: "metal" },
  kapton: { color: P.kapton, metal: 0.9, rough: 0.32, fill: "metal" },
  "pipe-steel": { color: P.pipe, metal: 0.85, rough: 0.36, fill: "metal" },
  window: { color: "#16202c", metal: 0.1, rough: 0.1, fill: "dark", glow: 4.2, glowColor: P.windowLit },
  "coil-lit": { color: P.coil, metal: 1, rough: 0.26, fill: "metal", glow: 2.4, glowColor: P.coilGlow },
  "nav-red": { color: "#9a1f1f", metal: 0, rough: 0.3, fill: "metal", glow: 3, glowColor: P.navRed },
  "nav-green": { color: "#1f8a46", metal: 0, rough: 0.3, fill: "metal", glow: 3, glowColor: P.navGreen },
  "nav-white": { color: "#f4f4f4", metal: 0, rough: 0.25, fill: "white", glow: 3, glowColor: "#f7f7f7" },
  strobe: { color: "#e8e8e8", metal: 0, rough: 0.25, fill: "white", glow: 4, glowColor: P.strobe },
  beacon: { color: "#b42323", metal: 0, rough: 0.3, fill: "metal", glow: 3, glowColor: P.navRed },
  flood: { color: "#e6dfc8", metal: 0, rough: 0.25, fill: "white", glow: 3, glowColor: P.flood },
  "light-pool": { color: "#ffe2b0", metal: 0, rough: 1, fill: "white", glow: 1.8, glowColor: "#ffe8c0", opacity: 0.28 },
  "light-pool-mid": { color: "#ffe2b0", metal: 0, rough: 1, fill: "white", glow: 1, glowColor: "#ffe2b0", opacity: 0.14 },
  "light-pool-edge": { color: "#ffe2b0", metal: 0, rough: 1, fill: "white", glow: 0.5, glowColor: "#ffe2b0", opacity: 0.06 },
  "halo-port": { color: "#ff5a4a", metal: 0, rough: 1, fill: "white", glow: 6, glowColor: P.navRed, opacity: 0.9 },
  "halo-port-soft": { color: "#ff5a4a", metal: 0, rough: 1, fill: "white", glow: 3.4, glowColor: P.navRed, opacity: 0.22 },
  "halo-starboard": { color: "#3dff7a", metal: 0, rough: 1, fill: "white", glow: 6, glowColor: P.navGreen, opacity: 0.9 },
  "halo-starboard-soft": { color: "#3dff7a", metal: 0, rough: 1, fill: "white", glow: 3.4, glowColor: P.navGreen, opacity: 0.22 },
  "halo-stern": { color: "#ffffff", metal: 0, rough: 1, fill: "white", glow: 6, glowColor: "#ffffff", opacity: 0.85 },
  "halo-stern-soft": { color: "#ffffff", metal: 0, rough: 1, fill: "white", glow: 3.2, glowColor: "#ffffff", opacity: 0.2 },
  "halo-strobe": { color: "#ffffff", metal: 0, rough: 1, fill: "white", glow: 7, glowColor: P.strobe, opacity: 0.95 },
  "halo-strobe-soft": { color: "#ffffff", metal: 0, rough: 1, fill: "white", glow: 3.6, glowColor: P.strobe, opacity: 0.22 },
  "halo-beacon": { color: "#ff4a4a", metal: 0, rough: 1, fill: "white", glow: 6, glowColor: P.navRed, opacity: 0.85 },
  "halo-beacon-soft": { color: "#ff4a4a", metal: 0, rough: 1, fill: "white", glow: 3.2, glowColor: P.navRed, opacity: 0.2 },
  "halo-window": { color: "#ffe6c0", metal: 0, rough: 1, fill: "white", glow: 5, glowColor: "#ffe6c0", opacity: 0.9 },
  "glass-clear": { color: "#c3dbe8", metal: 0.15, rough: 0.04, fill: "dark", opacity: 0.26 },
  "sky-wash": { color: "#b7d7ee", metal: 0, rough: 0.9, fill: "white", opacity: 0.16 },
  "grow-lamp": { color: "#7a4a8a", metal: 0, rough: 0.3, fill: "metal", glow: 2.6, glowColor: P.growLamp },
  leaf: { color: "#3f8f45", metal: 0, rough: 0.7, fill: "dark" },
  soil: { color: "#4a3a2c", metal: 0, rough: 0.95, fill: "dark" },
  fabric: { color: "#6f7f93", metal: 0, rough: 0.85, fill: "metal" },
  wood: { color: "#a77b4e", metal: 0, rough: 0.7, fill: "metal" },
  lawn: { color: "#5f9f3c", metal: 0, rough: 0.9, fill: "dark" },
  "lawn-dark": { color: "#3f7a30", metal: 0, rough: 0.95, fill: "dark" },
  meadow: { color: "#93b349", metal: 0, rough: 0.9, fill: "dark" },
  shrub: { color: "#2c5f31", metal: 0, rough: 0.9, fill: "dark" },
  bark: { color: "#5a4330", metal: 0, rough: 0.9, fill: "dark" },
  flower: { color: "#e58aa8", metal: 0, rough: 0.7, fill: "dark" },
  "crop-gold": { color: "#d6a93a", metal: 0, rough: 0.8, fill: "dark" },
  "crop-green": { color: "#6fae3a", metal: 0, rough: 0.8, fill: "dark" },
  "water-clear": { color: "#3d7ea3", metal: 0.55, rough: 0.06, fill: "dark" },
} as const satisfies Record<string, MaterialSpec>;

/**
 * Every material the meshes use, by name. One naming scheme serves every source.
 *
 * @example
 * ```ts
 * import { MATERIALS } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(Object.keys(MATERIALS).length > 5);
 * ```
 */
export const MATERIALS: typeof OWN & { readonly [name: `guest-${string}`]: MaterialSpec } = OWN;

/**
 * The name of one material in `MATERIALS`.
 *
 * @example
 * ```ts
 * import type { MaterialName } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const name: MaterialName = "steel";
 * console.log(name);
 * ```
 */
export type MaterialName = keyof typeof MATERIALS;
