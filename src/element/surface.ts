// The skin of a painted hull, worked out on the graphics card from where each point stands on its part, in metres: ring welds, slight waves in the sheet, heat tiles that each catch the sky a little differently, paint grain and soot. It is chosen by material name, so a licensed model and this package's own shapes wear the same skin, and no model needs pictures of its own for it. Every skin shares one shader, and one small picture of noise.
import { BufferAttribute, DataTexture, LinearFilter, LinearMipmapLinearFilter, Matrix4, type Mesh, type MeshStandardMaterial, RepeatWrapping, RGBAFormat, UnsignedByteType, Vector3, Vector4 } from "three";
import { seeded } from "./paint.ts";

/** One skin. Lengths are metres, tilts are slopes (0.01 is a centimetre in a metre), the rest are parts of 1. */
export interface Skin {
  /** The height of one steel ring between two ring welds, and how wide a weld looks. */
  ring?: number;
  weld?: number;
  /** How far the sheet draws in at a weld, and how much each ring differs from the next in tone. */
  pull?: number;
  ringTone?: number;
  /** Long, slow waves in the sheet, and how far apart they are. */
  wave?: number;
  waveSize?: number;
  /** A finer dent, crinkle or grain, and its size. */
  fine?: number;
  fineSize?: number;
  /** Streaks that run down the hull, darkening it; patches lighter and darker; roughness that changes from place to place. */
  streak?: number;
  patch?: number;
  grain?: number;
  /** Soot over the paint. */
  soot?: number;
  /** Hexagonal tiles: across the flats, the gap, how much each differs in shade, and how much each leans. */
  hex?: number;
  gap?: number;
  hexTone?: number;
  hexLean?: number;
  /** The colours of heated steel, straw to blue. */
  heat?: number;
  /** How much a skin that is not metal shines, 1 as paint does. */
  gloss?: number;
  /** For flat ground and ships, whose sides are never wrapped round an axis. How burnt it is where engines come down on the part's own axis, out to how far, and the colour it burns to. */
  scorch?: number;
  scorchSize?: number;
  burnt?: readonly [number, number, number];
  /** How far from the middle the burn may lie, in metres, and how soft it is. Where it lies, its turn and its size come from the part's own radius, so two pads of different sizes are not burnt alike. */
  stray?: number;
  soft?: number;
  /** Square slabs or plates laid flat, and how long their sides are. */
  slab?: number;
  /** Rust that runs down the sides and blooms on the flat. */
  rust?: number;
  /** The height of the water line on the part. */
  sea?: number;
  /** Over this height the walls have weathered to grey and the roofs paler still. */
  bleach?: number;
}

const STEEL: Skin = { wave: 0.009, waveSize: 6, streak: 0.07, patch: 0.03, grain: 0.07 };
/** A ring of Starship's hull is 1.83 m tall, one rolled sheet closed by one upright weld. */
const SEAMED: Skin = { ...STEEL, ring: 1.83, weld: 0.03, pull: 0.035, ringTone: 0.07 };
/** A little under 30 cm across the flats on the tank section (Ringwatchers, "Just Don't Melt: Flight 5's Upgraded Heat Shield"). */
const HEX: Skin = { hex: 0.29, gap: 0.008, hexTone: 0.5, hexLean: 0.05, grain: 0.1, wave: 0.006, waveSize: 6, gloss: 0.95 };
const PAINT: Skin = { wave: 0.004, waveSize: 4, streak: 0.05, patch: 0.035, grain: 0.12 };
const DECK: Skin = { wave: 0.006, waveSize: 38, streak: 0.16, patch: 0.3, grain: 0.2, scorch: 0.85, scorchSize: 17, burnt: [0.085, 0.066, 0.05], slab: 6.1, rust: 0.22, bleach: 7.3, gloss: 0.5 };
/** Poured in square slabs, and burnt where the engines come down. */
const PAD: Skin = { streak: 0.05, patch: 0.16, waveSize: 52, grain: 0.1, scorch: 0.72, scorchSize: 24, burnt: [0.12, 0.09, 0.066], stray: 5, soft: 1, slab: 9, rust: 0.1, gloss: 0.4 };
/** Bare ground: patches of two sizes and a coarse grain, and nothing laid on it. */
const GROUND: Skin = { patch: 0.34, waveSize: 34, streak: 0.12, fine: 0.35, fineSize: 3.2, grain: 0.05, gloss: 0.15 };
const FOIL: Skin = { wave: 0.45, waveSize: 1.7, fine: 0.5, fineSize: 0.6, patch: 0.06, grain: 0.1 };

/** The skin each material name wears. A name that is not here stays plain. */
export const SKINS: Readonly<Record<string, Skin>> = {
  steel: STEEL,
  "steel-seamed": SEAMED,
  "steel-heat": { ...SEAMED, heat: 0.6 },
  "tile-hex": HEX,
  // the fleet's plain and moulded tiles are matt, so they stand out from the dark plates beside them
  tile: { gloss: 0.4 },
  "tile-plain": { gloss: 0.4 },
  white: PAINT,
  "white-worn": { ...PAINT, streak: 0.05, patch: 0.06, soot: 0.2 },
  "white-sooted": { ...PAINT, streak: 0.05, patch: 0.06, soot: 0.72 },
  soot: { patch: 0.3, streak: 0.3, grain: 0.2 },
  foam: { fine: 0.05, fineSize: 1.3, wave: 0.02, waveSize: 9, patch: 0.09, streak: 0.04 },
  foil: FOIL,
  "gold-foil": FOIL,
  kapton: FOIL,
  "deck-worn": DECK,
  "deck-grey": { ...DECK, scorch: 0.8, scorchSize: 16, soft: 1, bleach: 0, rust: 0.12 },
  "house-white": { ...PAINT, rust: 0.05 },
  "mark-white": { ...DECK, slab: 0, bleach: 0, scorch: 0.75, scorchSize: 27, rust: 0.12 },
  "mark-yellow": { ...DECK, slab: 0, bleach: 0, scorch: 0.8, scorchSize: 23, rust: 0.12 },
  "pad-concrete": PAD,
  // landings wear the paint down to a dusty brown in the middle
  "pad-paint": { ...PAD, patch: 0.34, scorch: 0.5, scorchSize: 19, burnt: [0.2, 0.16, 0.12], rust: 0.16 },
  "ground-pale": GROUND,
  "ground-earth": GROUND,
  gravel: { ...GROUND, fine: 0.3, fineSize: 2.6, patch: 0.24 },
  asphalt: { ...GROUND, patch: 0.2, fine: 0.2, streak: 0.18 },
  "hull-black": { wave: 0.01, waveSize: 24, streak: 0.12, patch: 0.14, grain: 0.15, rust: 0.14, sea: 2.4, gloss: 0.6 },
  "ship-red": { wave: 0.01, waveSize: 18, streak: 0.12, patch: 0.14, grain: 0.15, rust: 0.12, gloss: 0.6 },
  "hull-orange-red": { ...PAINT, patch: 0.08, rust: 0.08, gloss: 0.7 },
  "ship-blue": { ...PAINT, patch: 0.08, rust: 0.06, gloss: 0.7 },
  "deck-tan": { ...DECK, scorch: 0.55, scorchSize: 13, soft: 1, bleach: 0, rust: 0.1 },
  "deck-pale": { ...DECK, scorch: 0, bleach: 0, rust: 0.05, patch: 0.12, gloss: 0.8 },
  "hull-navy": { wave: 0.01, waveSize: 18, streak: 0.1, patch: 0.12, grain: 0.15, rust: 0.12, sea: 4.4, gloss: 0.7 },
  // a new ship: hardly any wear, and burnt only round the ring
  "deck-primer": { ...DECK, streak: 0.12, patch: 0.24, scorch: 0, rust: 0.12, bleach: 0 },
  "deck-plum": { ...DECK, streak: 0.06, patch: 0.12, scorch: 0, rust: 0.02, bleach: 0 },
  "deck-charcoal": { ...DECK, streak: 0.04, patch: 0.08, scorchSize: 9, rust: 0, bleach: 0 },
  "hull-charcoal": { wave: 0.006, waveSize: 24, streak: 0.03, patch: 0.05, grain: 0.1, rust: 0.01, gloss: 0.5 },
  "hull-ink": { wave: 0.01, waveSize: 18, streak: 0.06, patch: 0.08, grain: 0.12, rust: 0.03, gloss: 0.7 },
  "hull-indigo": { wave: 0.01, waveSize: 18, streak: 0.06, patch: 0.08, grain: 0.12, rust: 0.03, gloss: 0.7 },
  "hull-barge": { wave: 0.02, waveSize: 24, streak: 0.2, patch: 0.2, grain: 0.15, rust: 0.6, sea: 3, gloss: 0.6 },
};

/** The skin for a material: a steel hull or a tile that brings its own round-the-hull coordinates is a hull of rings or a mosaic, as this package has always drawn them. */
export function skinOf(name: string, hasUv: boolean): Skin | undefined {
  if (hasUv && name === "steel") return SKINS["steel-seamed"];
  if (hasUv && name === "tile") return SKINS["tile-hex"];
  return Object.hasOwn(SKINS, name) ? SKINS[name] : undefined;
}

const SIDE = 256;

/** The one picture of noise, which repeats: red and green are the slopes of a soft uneven surface, blue is patches, alpha is streaks. Made from a seed, so it is always the same. */
export function noisePixels(): Uint8Array {
  const random = seeded(23);
  const layer = (cellsX: number, cellsY: number): Float32Array => {
    const grid = Float32Array.from({ length: cellsX * cellsY }, () => random());
    const out = new Float32Array(SIDE * SIDE);
    const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
    for (let y = 0; y < SIDE; y++) {
      const gy = (y / SIDE) * cellsY;
      const y0 = Math.floor(gy);
      const fy = ease(gy - y0);
      for (let x = 0; x < SIDE; x++) {
        const gx = (x / SIDE) * cellsX;
        const x0 = Math.floor(gx);
        const fx = ease(gx - x0);
        const at = (i: number, j: number) => grid[((y0 + j) % cellsY) * cellsX + ((x0 + i) % cellsX)];
        out[y * SIDE + x] = (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
      }
    }
    return out;
  };
  const sum = (parts: readonly (readonly [number, number, number])[]): Float32Array => {
    const out = new Float32Array(SIDE * SIDE);
    for (const [x, y, share] of parts) {
      const one = layer(x, y);
      for (let i = 0; i < out.length; i++) out[i] += one[i] * share;
    }
    return out;
  };
  const surface = sum([[5, 5, 0.6], [11, 11, 0.28], [23, 23, 0.12]]);
  const patches = sum([[4, 4, 0.4], [9, 9, 0.3], [21, 21, 0.2], [64, 64, 0.1]]);
  const streaks = sum([[24, 2, 0.45], [61, 4, 0.35], [128, 9, 0.2]]);
  const pixels = new Uint8Array(SIDE * SIDE * 4);
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  const spread = (v: number) => byte(0.5 + (v - 0.5) * 1.7);
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      const i = y * SIDE + x;
      const dx = surface[y * SIDE + ((x + 1) % SIDE)] - surface[y * SIDE + ((x + SIDE - 1) % SIDE)];
      const dy = surface[((y + 1) % SIDE) * SIDE + x] - surface[((y + SIDE - 1) % SIDE) * SIDE + x];
      pixels[i * 4] = byte(0.5 + dx * 12);
      pixels[i * 4 + 1] = byte(0.5 + dy * 12);
      pixels[i * 4 + 2] = spread(patches[i]);
      pixels[i * 4 + 3] = spread(streaks[i]);
    }
  return pixels;
}

export function noiseTexture(anisotropy: number): DataTexture {
  const texture = new DataTexture(noisePixels(), SIDE, SIDE, RGBAFormat, UnsignedByteType);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

/** Gives each point of a mesh its place on the part in metres (x, y, z) and the radius the part's skin is wrapped at. `toPart` takes the mesh's own numbers to metres on the part. Done once for a shape. */
export function placeSkin(mesh: Mesh, toPart: Matrix4): void {
  const { geometry } = mesh;
  if (geometry.getAttribute("place")) return;
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  if (!position) return;
  const place = new Float32Array(position.count * 4);
  const at = new Vector3();
  const radii: number[] = [];
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i).applyMatrix4(toPart);
    place[i * 4] = at.x;
    place[i * 4 + 1] = at.y;
    place[i * 4 + 2] = at.z;
    const r = Math.hypot(at.x, at.z);
    if (normal && r > 0.01 && (normal.getX(i) * at.x + normal.getZ(i) * at.z) / r > 0.9) radii.push(r);
  }
  radii.sort((a, b) => a - b);
  const radius = radii[Math.floor(radii.length * 0.7)] ?? 1;
  for (let i = 0; i < position.count; i++) place[i * 4 + 3] = radius;
  geometry.setAttribute("place", new BufferAttribute(place, 4));
}

const VERTEX_HEAD = /* glsl */ `
attribute vec4 place;
varying vec4 vPlace;
varying vec3 vOut;
`;

const FRAGMENT_HEAD = /* glsl */ `
varying vec4 vPlace;
varying vec3 vOut;
uniform mat3 normalMatrix;
uniform sampler2D skinNoise;
uniform vec4 skinRing;
uniform vec4 skinWave;
uniform vec4 skinWear;
uniform vec4 skinHex;
uniform vec3 skinHeat;
uniform vec4 skinGround;
uniform vec4 skinBurn;
uniform float skinSea;
uniform vec2 skinStray;
float skinHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
`;

/** Every number here is worked out from how much of the hull one pixel covers, so a line thinner than a pixel fades to its share and nothing shimmers. */
const FRAGMENT_SKIN = /* glsl */ `
{
  vec3 p = vPlace.xyz;
  vec3 px = dFdx(p);
  vec3 py = dFdy(p);
  vec3 outward = normalize(vOut);
  float r = max(length(p.xz), 0.02);
  vec2 radial = p.xz / r;
  float R = vPlace.w;
  float turn = 6.2831853 * R;
  // round the hull where the skin faces out from its axis, flat across it where it does not (a flap, a dome's end)
  vec3 along;
  vec3 upward;
  vec2 at;
  vec2 dx;
  vec2 dy;
  float wrap = 0.0;
  if (abs(outward.y) > 0.8) {
    along = vec3(1.0, 0.0, 0.0);
    upward = vec3(0.0, 0.0, 1.0);
    at = p.xz;
    dx = px.xz;
    dy = py.xz;
  } else if (skinBurn.w < 0.5 && abs(dot(normalize(outward.xz + 1e-5), radial)) > 0.7) {
    along = vec3(radial.y, 0.0, -radial.x);
    upward = vec3(0.0, 1.0, 0.0);
    at = vec2(atan(p.x, p.z) * R, p.y);
    dx = vec2(R / r * dot(along, px), px.y);
    dy = vec2(R / r * dot(along, py), py.y);
    wrap = turn;
  } else {
    vec2 side = normalize(vec2(outward.z, -outward.x) + 1e-5);
    along = vec3(side.x, 0.0, side.y);
    upward = vec3(0.0, 1.0, 0.0);
    at = vec2(dot(p, along), p.y);
    dx = vec2(dot(px, along), px.y);
    dy = vec2(dot(py, along), py.y);
  }
  float pixel = max(length(dx), length(dy));
  float pixelUp = max(abs(dx.y), abs(dy.y));
  vec2 slope = vec2(0.0);
  float tone = 1.0;
  float rough = 0.0;

  // the noise, wrapped a whole number of times so it meets itself
  vec2 waveScale = vec2(1.0 / skinWave.y);
  vec2 fineScale = vec2(1.0 / skinWave.w);
  if (wrap > 0.0) {
    waveScale.x = max(1.0, floor(wrap / skinWave.y + 0.5)) / wrap;
    fineScale.x = max(1.0, floor(wrap / skinWave.w + 0.5)) / wrap;
  }
#ifdef SKIN_LIGHT
  vec4 broad = textureLod(skinNoise, at * waveScale, log2(max(pixel * waveScale.y * 256.0, 1.0)));
#else
  vec4 broad = textureGrad(skinNoise, at * waveScale, dx * waveScale, dy * waveScale);
#endif
  // a rolled sheet waves round the hull far more than it does up it
  slope += (broad.rg - 0.5) * 2.0 * skinWave.x * vec2(1.0, mix(1.0, 0.3, metalnessFactor));
#ifndef SKIN_LIGHT
  if (skinWave.z > 0.0) slope += (textureGrad(skinNoise, at * fineScale + 0.37, dx * fineScale, dy * fineScale).rg - 0.5) * 2.0 * skinWave.z;
#endif
  tone *= 1.0 + (broad.b - 0.5) * 2.0 * skinWear.y - smoothstep(0.45, 0.95, broad.a) * skinWear.x;
  rough += (broad.b - 0.5) * skinWear.z;

  if (skinRing.x > 0.0 && wrap > 0.0) {
    float ring = at.y / skinRing.x;
    float k = floor(ring);
    float f = ring - k;
    float fade = 1.0 - smoothstep(0.12, 0.45, pixelUp / skinRing.x);
    float own = skinHash(vec2(k, 7.0));
    tone *= 1.0 + (own - 0.5) * 2.0 * skinRing.w * fade;
    rough += (skinHash(vec2(k, 19.0)) - 0.5) * 0.08 * fade;
    float bend = 2.0 * f - 1.0;
    slope.y += (bend * bend * bend * skinRing.z + (own - 0.5) * 0.02) * fade;
    float wide = max(skinRing.y, pixelUp);
    float line = (1.0 - smoothstep(0.5 * wide, 1.1 * wide, min(f, 1.0 - f) * skinRing.x)) * skinRing.y / wide;
#ifndef SKIN_LIGHT
    // the ring's one upright weld
    float away = abs(at.x / R - (skinHash(vec2(k, 3.0)) * 2.0 - 1.0) * 3.0) * r;
    float wideAlong = max(skinRing.y * 0.7, max(abs(dx.x), abs(dy.x)));
    line = max(line, (1.0 - smoothstep(0.5 * wideAlong, 1.1 * wideAlong, away)) * skinRing.y * 0.7 / wideAlong);
#endif
    tone *= 1.0 - 0.5 * line;
    rough += 0.2 * line;
  }

  if (skinHex.x > 0.0) {
    vec2 cell = vec2(skinHex.x, skinHex.x * 1.7320508);
    float round = 0.0;
    if (wrap > 0.0) {
      // a whole number of tiles to a row; up a narrowing nose there are half as many, then a quarter
      round = max(3.0, floor(wrap / skinHex.x * exp2(floor(log2(r / R) + 0.5)) + 0.5));
      cell.x = wrap / round;
    }
    vec2 grid = at / cell;
    vec2 one = floor(grid + 0.5);
    vec2 two = floor(grid) + 0.5;
    vec2 even = vec2(skinHex.x, skinHex.x * 1.7320508);
    vec2 fromOne = (grid - one) * even;
    vec2 fromTwo = (grid - two) * even;
    bool first = dot(fromOne, fromOne) < dot(fromTwo, fromTwo);
    vec2 q = abs(first ? fromOne : fromTwo);
    vec2 id = first ? one : two;
    if (wrap > 0.0) id.x = mod(id.x, round);
    float edge = 0.5 * skinHex.x - max(q.x, 0.5 * q.x + 0.8660254 * q.y);
    float seen = 1.0 - smoothstep(0.35, 1.1, pixel / skinHex.x);
    float shade = skinHash(id + 11.0);
    tone *= 1.0 + (shade * shade * 2.0 - 0.66) * skinHex.z * seen;
    rough += (skinHash(id + 41.0) - 0.5) * 0.3 * seen;
    slope += (vec2(skinHash(id + 71.0), skinHash(id + 97.0)) - 0.5) * 2.0 * skinHex.w * seen;
    float wide = max(skinHex.y, pixel);
    float gap = (1.0 - smoothstep(0.3 * wide, 0.9 * wide, edge)) * skinHex.y / wide;
    tone *= 1.0 - 0.85 * gap;
    rough += 0.3 * gap;
  }

  if (skinWear.w > 0.0) {
    // long runs down the hull over an even grey
    vec2 runScale = waveScale * vec2(2.0, 0.22);
#ifdef SKIN_LIGHT
    float run = textureLod(skinNoise, at * runScale, log2(max(pixel * runScale.x * 256.0, 1.0))).a;
#else
    float run = textureGrad(skinNoise, at * runScale, dx * runScale, dy * runScale).a;
#endif
    float sooty = clamp(skinWear.w * (0.78 + 0.5 * (run - 0.5) + 0.45 * (broad.b - 0.5)), 0.0, 0.92);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.041, 0.037), sooty);
    rough += 0.25 * sooty;
  }
  if (skinBurn.w > 0.5) {
    bool level = abs(outward.y) > 0.8;
    if (level && skinGround.z > 0.0) {
      vec2 grid = at / skinGround.z;
      vec2 f = abs(fract(grid) - 0.5);
      float seen = 1.0 - smoothstep(0.12, 0.45, pixel / skinGround.z);
      tone *= 1.0 + (skinHash(floor(grid) + 5.0) - 0.5) * 0.18 * seen;
      float wide = max(0.06, pixel);
      tone *= 1.0 - 0.45 * (1.0 - smoothstep(0.5 * wide, 1.1 * wide, (0.5 - max(f.x, f.y)) * skinGround.z)) * 0.06 / wide;
    }
    if (skinHeat.z > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.104, 0.1), smoothstep(-0.2, 0.2, p.y - skinHeat.z) * (level ? 0.35 + 0.5 * broad.b : 0.12 + 0.3 * broad.b));
    if (skinGround.w > 0.0) {
      vec2 runScale = waveScale * vec2(2.0, 0.9);
      float run = textureLod(skinNoise, at * runScale + 0.21, log2(max(pixel * runScale.x * 256.0, 1.0))).a;
      float rust = level ? 0.6 * smoothstep(0.58, 0.92, broad.b) : (skinSea > 0.0 ? 1.0 : 0.35) * smoothstep(0.5, 0.95, 0.65 * run + 0.5 * broad.b);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.125, 0.056, 0.028) * (0.6 + 0.8 * run), skinGround.w * rust);
      rough += 0.2 * rust;
    }
    if (level && skinGround.x > 0.0) {
      // the blast runs out from the middle in rays, or spreads softly where the skin says so
      vec2 from = p.xz;
      float turned = 0.0;
      float size = skinGround.y;
      if (skinStray.x > 0.0) {
        float own = floor(R * 100.0 + 0.5);
        turned = skinHash(vec2(own, 3.0));
        from -= skinStray.x * (0.35 + 0.65 * skinHash(vec2(own, 5.0))) * vec2(sin(turned * 6.2831853), cos(turned * 6.2831853));
        size *= 0.75 + 0.5 * skinHash(vec2(own, 9.0));
      }
      float far = max(length(from), 0.02);
      float ray = textureLod(skinNoise, vec2(atan(from.x, from.y) * 0.15915494 + turned, far / (size * 5.0) + turned * 0.7), log2(max(pixel / (6.2831853 * far) * 256.0, 1.0)) + 2.0 * skinStray.y).a;
      float blot = textureLod(skinNoise, from / (size * 2.2) + turned, log2(max(pixel / (size * 2.2) * 256.0, 1.0)) + 2.0 * skinStray.y).b;
      float away = far / size * (0.7 + 0.7 * ray) + (broad.b - 0.5) * 0.7;
      float softly = far / size * (0.85 + 0.3 * ray) + (blot - 0.5) * 0.45;
      float burn = skinGround.x * mix(1.0 - smoothstep(0.3, 1.05, away), pow(1.0 - smoothstep(0.0, 1.25, softly), 1.3), skinStray.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, skinBurn.rgb * (0.6 + 0.8 * broad.b), burn);
      rough += 0.15 * burn;
    }
    if (skinSea > 0.0 && !level) {
      float over = p.y - skinSea + (broad.b - 0.5) * 0.35;
      diffuseColor.rgb = mix(vec3(0.034, 0.03, 0.02), diffuseColor.rgb, smoothstep(-0.15, 0.2, over));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.17, 0.13), 0.45 * exp(-10.0 * (over - 0.35) * (over - 0.35)));
    }
  }
  if (skinHeat.x > 0.0) {
    float t = smoothstep(0.1, 0.95, broad.b);
    vec3 tint = t < 0.5 ? mix(vec3(1.0, 0.96, 0.88), vec3(0.93, 0.8, 0.62), t * 2.0) : mix(vec3(0.93, 0.8, 0.62), vec3(0.62, 0.64, 0.78), t * 2.0 - 1.0);
    diffuseColor.rgb *= mix(vec3(1.0), tint, skinHeat.x);
  }
  diffuseColor.rgb *= max(tone, 0.0);
  roughnessFactor = clamp(roughnessFactor + rough, 0.06, 1.0);
  vec3 lean = normalMatrix * (along * slope.x + upward * slope.y);
  float facing = gl_FrontFacing ? 1.0 : -1.0;
  normal = normalize(normal - facing * lean / max(length(normalMatrix[1]), 1e-6));
}
`;

/** Puts a skin on a material. All skins share one shader and differ only in their numbers. `light` is the cheaper one for a phone: one plain look at the noise, and none of the finest detail, which a small screen does not show. */
export function dress(material: MeshStandardMaterial, skin: Skin, noise: DataTexture, light = false): void {
  const uniforms = {
    skinNoise: { value: noise },
    skinRing: { value: new Vector4(skin.ring ?? 0, skin.weld ?? 0.03, skin.pull ?? 0, skin.ringTone ?? 0) },
    skinWave: { value: new Vector4(skin.wave ?? 0, skin.waveSize ?? 4, skin.fine ?? 0, skin.fineSize ?? 1) },
    skinWear: { value: new Vector4(skin.streak ?? 0, skin.patch ?? 0, skin.grain ?? 0, skin.soot ?? 0) },
    skinHex: { value: new Vector4(skin.hex ?? 0, skin.gap ?? 0, skin.hexTone ?? 0, skin.hexLean ?? 0) },
    skinHeat: { value: [skin.heat ?? 0, skin.gloss ?? 1, skin.bleach ?? 0] },
    skinGround: { value: new Vector4(skin.scorch ?? 0, skin.scorchSize ?? 1, skin.slab ?? 0, skin.rust ?? 0) },
    skinBurn: { value: new Vector4(...(skin.burnt ?? [0, 0, 0]), skin.scorch || skin.slab || skin.rust ? 1 : 0) },
    skinSea: { value: skin.sea ?? 0 },
    skinStray: { value: [skin.stray ?? 0, skin.soft ?? 0] },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlace = place;\nvOut = normal;");
    shader.fragmentShader = (light ? "#define SKIN_LIGHT\n" : "") + FRAGMENT_HEAD + shader.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>${FRAGMENT_SKIN}`).replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directSpecular *= skinHeat.y;\nreflectedLight.indirectSpecular *= skinHeat.y;");
  };
  material.customProgramCacheKey = () => (light ? "skin-light" : "skin");
}
