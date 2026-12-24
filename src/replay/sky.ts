// Everything far away, in one look at each pixel: the Earth with its land, sea, cloud and night lights, the air that scatters the Sun's light, the Sun itself. The same shader makes the picture and the reflections on the hull. Distances are kilometres; the eye's height comes in from double-precision numbers, so the horizon is steady from two metres up to a few Earths away.
import { BufferGeometry, ClampToEdgeWrapping, DataTexture, DataUtils, Float32BufferAttribute, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Matrix3, Mesh, RepeatWrapping, RGBAFormat, ShaderMaterial, SRGBColorSpace, type Texture, Vector2, Vector3 } from "three";
import { AIR_KM, airTable, EARTH_KM, MIE, MIE_KM, RAYLEIGH, RAYLEIGH_KM, TABLE_ANGLES, TABLE_HEIGHTS } from "./air.ts";

const VERTEX = /* glsl */ `
varying vec3 vWay;
#ifdef ROUND
void main() {
  vWay = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
#else
uniform vec2 uHalf;
uniform mat3 uTurn;
void main() {
  vWay = uTurn * vec3(position.xy * uHalf, -1.0);
  gl_Position = vec4(position.xy, 1.0, 1.0);
}
#endif`;

const FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vWay;
// the scene's axes to the Earth's
uniform mat3 uEarth;
// the eye from the Earth's middle in the Earth's axes, its poles drawn out so that the Earth is a ball; and how far its square is from the ball's
uniform vec3 uEye;
uniform float uOver;
uniform vec3 uSun;
uniform float uLight;
uniform sampler2D uAir;
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform sampler2D uCloud;
uniform vec3 uHas;
// the eye from the pad, and the pad's own axes: metres
uniform vec3 uFromPad;
uniform mat3 uPad;
uniform sampler2D uNear;
uniform sampler2D uWide;
uniform vec2 uReach;
uniform float uHigh;
uniform float uLift;
uniform float uDisc;
uniform float uLeast;

const float R = ${EARTH_KM.toFixed(3)};
const float TOP = ${AIR_KM.toFixed(1)};
const vec3 RAY = vec3(${RAYLEIGH.map((one) => one.toExponential()).join(", ")});

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
float rough(vec2 p) {
  return 0.5 * noise(p) + 0.26 * noise(p * 2.3 + 5.1) + 0.15 * noise(p * 5.1 + 1.7) + 0.09 * noise(p * 11.3 + 8.3);
}

vec3 sunThrough(float height, float sine) {
  float least = -sqrt(max(0.0, 1.0 - pow(R / (R + height), 2.0)));
  float x = sqrt(clamp((sine - least) / (1.0 - least), 0.0, 1.0));
  float y = sqrt(clamp(height / TOP, 0.0, 1.0));
  vec3 left = texture2D(uAir, vec2(x, y)).rgb;
  return left * smoothstep(least - 0.0055, least + 0.0055, sine);
}

vec3 land(vec3 on, vec3 up, vec3 way, float far, out float wet, out float cloud) {
  float lat = asin(clamp(up.z, -1.0, 1.0));
  float lon = atan(up.y, up.x);
  vec2 uv = vec2(lon / 6.2831853 + 0.5, lat / 3.14159265 + 0.5);
  // the seam at 180 degrees must not read as a jump
  vec2 dx = dFdx(uv);
  vec2 dy = dFdy(uv);
  dx.x -= floor(dx.x + 0.5);
  dy.x -= floor(dy.x + 0.5);
  vec3 colour = textureGrad(uDay, uv, dx, dy).rgb;
  wet = smoothstep(0.0, 0.035, colour.b - colour.r);
  // the pictures of the whole Earth are kilometres to a dot: closer in, the ground is broken up by our own grain
  vec2 km = vec2(lon * cos(lat), lat) * R;
  float pixel = length(fwidth(km));
  float closer = 1.0 - smoothstep(2.0, 14.0, pixel);
  if (closer > 0.0) colour *= 1.0 + closer * mix(0.9, 0.12, wet) * (rough(km * 0.045) - 0.5) * 1.3;
  cloud = 0.0;
  if (uHas.z > 0.5) {
    float c = textureGrad(uCloud, uv, dx, dy).r;
    c = mix(c, clamp(c * (0.35 + 1.3 * rough(km * 0.06 + 3.0)) , 0.0, 1.0), closer);
    cloud = smoothstep(0.08, 0.85, c) * uHigh;
  }
  // round the pad our own map, two sheets of it, one inside the other
  vec3 m = uFromPad + uPad * way * far * 1000.0;
  float r = length(m.xz);
  if (far > 0.0 && r < uReach.y * 1.5) {
    vec2 w = m.xz / uReach.y * 0.5 + 0.5;
    vec4 wide = texture2D(uWide, w);
    vec2 edge = smoothstep(vec2(0.0), vec2(0.18), w) * (1.0 - smoothstep(vec2(0.82), vec2(1.0), w));
    float grain = rough(m.xz * 0.0016) * 0.6 + rough(m.xz * 0.013 + 7.0) * 0.4;
    vec3 there = wide.rgb;
    // water is the only thing on the maps that is bluer than it is red
    float sea = smoothstep(0.0, 0.05, wide.b - wide.r);
    vec2 n = m.xz / uReach.x * 0.5 + 0.5;
    vec2 inner = smoothstep(vec2(0.0), vec2(0.12), n) * (1.0 - smoothstep(vec2(0.88), vec2(1.0), n));
    float close = inner.x * inner.y;
    if (close > 0.0) {
      vec4 near = texture2D(uNear, n);
      there = mix(there, near.rgb, close);
      sea = mix(sea, smoothstep(0.0, 0.05, near.b - near.r), close);
      float dots = 1.0 - smoothstep(0.3, 3.0, length(fwidth(m.xz)));
      grain = mix(grain, 0.6 * grain + 0.4 * rough(m.xz * 0.11), close);
      grain += dots * 0.35 * (rough(m.xz * 1.3) - 0.5);
    }
    there *= mix(0.62 + 0.76 * grain, 0.93 + 0.14 * grain, sea);
    colour = mix(colour, there, edge.x * edge.y);
    wet = mix(wet, sea, edge.x * edge.y);
  }
  return colour;
}

void main() {
  vec3 seen = normalize(vWay);
  vec3 way = uEarth * seen;
  // the ball the Earth has been drawn out to: a way through it changes length a little with it
  vec3 round = vec3(way.xy, way.z * 1.0033640898);
  float stretch = length(round);
  round /= stretch;
  float b = dot(uEye, round);
  float hit = b * b - uOver;
  float ground = b < 0.0 && hit > 0.0 ? uOver / (-b + sqrt(hit)) : -1.0;
  float topOver = uOver - TOP * (2.0 * R + TOP);
  float topHit = b * b - topOver;
  float sunWay = dot(round, uSun);
  float sunEye = dot(uEye, uSun);
  vec3 colour = vec3(0.0);

  float start = 0.0;
  float end = -1.0;
  if (topHit > 0.0) {
    float root = sqrt(topHit);
    start = topOver < 0.0 ? 0.0 : max(0.0, -b - root);
    end = topOver < 0.0 || b < 0.0 ? root - b : -1.0;
  }
  if (ground >= 0.0) end = ground;

  if (ground >= 0.0) {
    vec3 on = uEye + round * ground;
    vec3 ball = normalize(on);
    vec3 up = normalize(vec3(ball.xy, ball.z * 1.0033640898));
    float wet;
    float cloud;
    vec3 base = land(on, up, seen, ground / stretch, wet, cloud);
    float high = dot(ball, uSun);
    vec3 sun = sunThrough(0.0, high) * uLight;
    vec3 sky = uLight * vec3(0.05, 0.09, 0.17) * smoothstep(-0.12, 0.35, high);
      float view = max(dot(-round, up), 0.0);
    // the sea: dark, with the sky in it at a low angle and the Sun on its waves
    float bare = wet * (1.0 - cloud);
    float mirror = 0.02 + 0.98 * pow(1.0 - view, 5.0);
    vec3 half_ = normalize(uSun - round);
    float glint = pow(max(dot(half_, up), 0.0), mix(90.0, 260.0, smoothstep(0.0, 40.0, ground)));
    vec3 lit = base * (sun * max(high, 0.0) + sky) / 3.14159;
    lit = mix(lit, base * 0.55 * (sun * max(high, 0.0) + sky) / 3.14159 + min(mirror, 0.4) * uLight * vec3(0.045, 0.085, 0.15) * smoothstep(-0.1, 0.25, high) + sun * glint * (0.25 + 3.0 * mirror) * mix(1.0, 0.3, smoothstep(1500.0, 9000.0, ground)) * step(0.0, high), bare);
    lit = mix(lit, vec3(0.86) * (sun * max(high * 0.85 + 0.1, 0.0) + sky * 1.4) / 3.14159, cloud);
    float night = 1.0 - smoothstep(-0.14, 0.02, high);
    if (uHas.y > 0.5 && night > 0.0) {
      vec2 uv = vec2(atan(up.y, up.x) / 6.2831853 + 0.5, asin(clamp(up.z, -1.0, 1.0)) / 3.14159265 + 0.5);
      vec3 lamps = textureLod(uNight, uv, log2(max(length(fwidth(up)) * 330.0, 1.0))).rgb;
      lit += lamps * lamps * vec3(1.0, 0.78, 0.5) * 1.3 * night * (1.0 - 0.7 * cloud);
    }
    // so that the map can be read on its night side
    lit += (base * (1.0 - cloud) + 0.55 * cloud) * uLift;
    colour = lit;
  }

  vec3 through = vec3(1.0);
  if (end > start) {
    vec3 gained = vec3(0.0);
    float cosine = sunWay;
    float ray = 0.0596831 * (1.0 + cosine * cosine);
    float g = 0.78;
    float haze = 0.1193662 * ((1.0 - g * g) * (1.0 + cosine * cosine)) / ((2.0 + g * g) * pow(max(1.0 + g * g - 2.0 * g * cosine, 1e-4), 1.5));
    float whole = end - start;
    // seen from inside the air the first kilometres matter most, from outside the lowest point does
    float bias = uOver < TOP * 2.0 * R ? 2.2 : 1.0;
    float before = 0.0;
    for (int i = 0; i < STEPS; i++) {
      float s = pow((float(i) + 1.0) / float(STEPS), bias);
      float long_ = (s - before) * whole;
      float t = start + (before + 0.5 * (s - before)) * whole;
      before = s;
      float over = max((uOver + t * (2.0 * b + t)), 0.0);
      float r = sqrt(R * R + over);
      float high = over / (r + R);
      float rayHere = exp(-high / ${RAYLEIGH_KM.toFixed(1)});
      float mieHere = exp(-high / ${MIE_KM.toFixed(1)});
      float ozone = max(0.0, 1.0 - abs(high - 25.0) / 15.0);
      vec3 lost = RAY * rayHere + vec3(4.44e-3) * mieHere + vec3(0.65e-3, 1.881e-3, 0.085e-3) * ozone;
      vec3 part = exp(-lost * long_);
      float sine = (sunEye + t * sunWay) / r;
      vec3 sun = sunThrough(high, sine);
      // light that has been scattered more than once, as an even glow
      vec3 again = RAY * rayHere * 0.055 * smoothstep(-0.16, 0.3, sine) * vec3(0.75, 0.95, 1.1);
      vec3 here = sun * (RAY * rayHere * ray + ${MIE.toExponential()} * mieHere * haze) + again;
      gained += through * here * (1.0 - part) / max(lost, vec3(1e-7));
      through *= part;
    }
    colour = colour * through + gained * uLight;
  }
  if (ground < 0.0 && uDisc > 0.0) {
    float off = acos(clamp(sunWay, -1.0, 1.0));
    float disc = 1.0 - smoothstep(0.0046, 0.0056, off);
    float bloom = 0.012 / (1.0 + pow(off / 0.012, 2.0)) + 0.0016 / (1.0 + pow(off / 0.07, 2.0));
    colour += through * uLight * (disc * 60.0 + bloom * 9.0 * uDisc);
  }
  // for the reflections alone: a little light from the stars and a faint band where the air ends, so that a hull at night still shows its shape
  colour += uLeast * vec3(0.7, 0.85, 1.15) * (0.3 + 1.6 * exp(-pow((seen.y - 0.05) * 4.5, 2.0)));
  gl_FragColor = vec4(colour, 1.0);
#ifndef ROUND
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
#endif
}`;

/** The table of the Sun's light through the air, as a picture the graphics card can blend. */
function airPicture(): DataTexture {
  const half = Uint16Array.from(airTable(), (one) => DataUtils.toHalfFloat(one));
  const texture = new DataTexture(half, TABLE_ANGLES, TABLE_HEIGHTS, RGBAFormat, HalfFloatType);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.colorSpace = LinearSRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

const blank = (r: number, g: number, b: number): DataTexture => {
  const texture = new DataTexture(new Uint8Array([r, g, b, 255]), 1, 1, RGBAFormat);
  texture.needsUpdate = true;
  return texture;
};

/** Sets a picture of the whole Earth up for the shader. */
export function wrapEarth(texture: Texture, anisotropy: number): Texture {
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

export type SkyUniforms = ReturnType<typeof uniformsOf>;

function uniformsOf() {
  return {
    uHalf: { value: new Vector2(1, 1) },
    uTurn: { value: new Matrix3() },
    uEarth: { value: new Matrix3() },
    uEye: { value: new Vector3(EARTH_KM, 0, 0) },
    uOver: { value: 0 },
    uSun: { value: new Vector3(1, 0, 0) },
    uLight: { value: 6 },
    uAir: { value: airPicture() as Texture },
    uDay: { value: blank(20, 44, 78) as Texture },
    uNight: { value: blank(0, 0, 0) as Texture },
    uCloud: { value: blank(0, 0, 0) as Texture },
    uHas: { value: new Vector3(0, 0, 0) },
    uFromPad: { value: new Vector3(1e9, 0, 0) },
    uPad: { value: new Matrix3() },
    uNear: { value: blank(120, 110, 90) as Texture },
    uWide: { value: blank(120, 110, 90) as Texture },
    uReach: { value: new Vector2(1, 1) },
    uHigh: { value: 1 },
    uLift: { value: 0 },
    uDisc: { value: 1 },
    uLeast: { value: 0 },
  };
}

export class Sky {
  readonly uniforms = uniformsOf();
  /** Drawn first, over the whole picture. */
  readonly screen: Mesh<BufferGeometry, ShaderMaterial>;
  /** The same sky for the reflections, looked at from inside a box, without the Sun's disc, which would sparkle. */
  readonly round: ShaderMaterial;

  constructor(light: boolean) {
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const common = { vertexShader: VERTEX, fragmentShader: FRAGMENT, depthTest: false, depthWrite: false };
    const material = new ShaderMaterial({ ...common, uniforms: this.uniforms, defines: { STEPS: light ? 9 : 16 } });
    this.screen = new Mesh(shape, material);
    this.screen.frustumCulled = false;
    this.screen.renderOrder = -10;
    this.round = new ShaderMaterial({ ...common, uniforms: { ...this.uniforms, uDisc: { value: 0 }, uLeast: { value: 0.11 } }, defines: { STEPS: 8, ROUND: "" }, side: 1, toneMapped: false });
  }

  /** Swaps a picture in, and lets the one it takes the place of go. */
  picture(name: "uDay" | "uNight" | "uCloud" | "uNear" | "uWide", texture: Texture): void {
    this.uniforms[name].value.dispose();
    this.uniforms[name].value = texture;
    if (name === "uDay") this.uniforms.uHas.value.x = 1;
    if (name === "uNight") this.uniforms.uHas.value.y = 1;
    if (name === "uCloud") this.uniforms.uHas.value.z = 1;
  }

  dispose(): void {
    for (const name of ["uAir", "uDay", "uNight", "uCloud", "uNear", "uWide"] as const) this.uniforms[name].value.dispose();
    this.screen.geometry.dispose();
    this.screen.material.dispose();
    this.round.dispose();
  }
}
