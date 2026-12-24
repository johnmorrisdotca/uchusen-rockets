// The Moon's ground in the 3D view: a net of triangles that is closest round the craft, set on the measured heights, and lit by the low Sun alone. three.js.
import { BufferAttribute, BufferGeometry, ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, RepeatWrapping, RGBAFormat, ShaderMaterial, type Texture, Vector2, Vector3, Vector4 } from "three";
import { RAD } from "../replay/place.ts";
import { type Ground, MOON_RADIUS, SUN, TILE } from "./ground.ts";

/** Towards the Sun: east, up and south. */
export const SUNWARD = new Vector3(Math.cos(SUN.high * RAD) * Math.sin(SUN.from * RAD), Math.sin(SUN.high * RAD), -Math.cos(SUN.high * RAD) * Math.cos(SUN.from * RAD));

function sheet(dots: Float32Array, across: number, round = false): DataTexture {
  const texture = new DataTexture(Uint16Array.from(dots, (one) => DataUtils.toHalfFloat(one)), across, dots.length / 4 / across, RGBAFormat, HalfFloatType);
  texture.wrapS = texture.wrapT = round ? RepeatWrapping : ClampToEdgeWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = round ? LinearMipmapLinearFilter : LinearFilter;
  texture.generateMipmaps = round;
  texture.anisotropy = round ? 4 : 1;
  texture.needsUpdate = true;
  return texture;
}

/** Height, slopes and shadow of the ground at a place, east and south of Eagle. Shared by everything that stands on it. */
export const GROUND = `
uniform sampler2D uNear, uMiddle, uWide, uFine;
uniform vec4 uAt[3];
uniform vec2 uDots[3];
float shareOf(int i, vec2 p) {
  vec2 size = uDots[i] * uAt[i].z;
  vec2 q = p - uAt[i].xy;
  vec2 edge = min(q, size - uAt[i].z - q);
  return smoothstep(0.0, 24.0 * uAt[i].z, min(edge.x, edge.y));
}
vec2 onSheet(int i, vec2 p) { return ((p - uAt[i].xy) / uAt[i].z + 0.5) / uDots[i]; }
vec4 measured(vec2 p) {
  vec4 land = texture(uWide, onSheet(2, p));
  float share = shareOf(1, p);
  if (share > 0.0) land = mix(land, texture(uMiddle, onSheet(1, p)), share);
  share = shareOf(0, p);
  if (share > 0.0) land = mix(land, texture(uNear, onSheet(0, p)), share);
  return land;
}
vec2 fineAt(vec2 p) { return p / ${TILE.toFixed(1)} + ${(0.5 / 512).toFixed(6)}; }
float bent(vec2 p) { return dot(p, p) / ${(2 * MOON_RADIUS).toFixed(1)}; }
`;

const VERTEX = `
${GROUND}
uniform vec2 uMiddleAt;
uniform vec3 uFrom;
out vec3 vGround;
void main() {
  vec2 p = position.xz + uMiddleAt;
  float far = length(position.xz);
  float high = measured(p).x + textureLod(uFine, fineAt(p), 0.0).x * (1.0 - smoothstep(40.0, 160.0, far));
  vGround = vec3(p.x, high - bent(p), p.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vGround - uFrom, 1.0);
}`;

const FRAGMENT = `
precision highp float;
${GROUND}
uniform sampler2D uBright, uBrightWide, uShade;
uniform vec3 uFrom, uSun, uEye;
uniform mat4 uCast;
uniform float uLight, uCasts;
uniform vec4 uDust;
uniform float uTime;
in vec3 vGround;
float picture(sampler2D map, vec2 corner, vec2 size, vec2 p, out float share) {
  vec2 uv = (p - corner) / size;
  vec2 edge = min(uv, 1.0 - uv);
  share = smoothstep(0.0, 0.06, min(edge.x, edge.y));
  return texture(map, uv).r;
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec4 n = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453);
  return mix(mix(n.x, n.y, f.x), mix(n.z, n.w, f.x), f.y);
}
// the same round a middle, where the last of so many spokes meets the first again
float spokes(float x, float round, float many) {
  vec2 i = floor(vec2(x, round * many)), f = fract(vec2(x, round * many));
  f = f * f * (3.0 - 2.0 * f);
  vec2 j = mod(vec2(i.y, i.y + 1.0), many);
  vec4 n = fract(sin(vec4(i.x, i.x + 1.0, i.x, i.x + 1.0) * 127.1 + j.xxyy * 311.7) * 43758.5453);
  return mix(mix(n.x, n.y, f.x), mix(n.z, n.w, f.x), f.y);
}
void main() {
  vec2 p = vGround.xz;
  vec3 toEye = uEye - vGround;
  float far = length(toEye);
  toEye /= far;
  vec4 land = measured(p);
  vec4 fine = texture(uFine, fineAt(p));
  // where the measured dots are far apart, the same small craters stand in for the wider ones that are missing
  float close = shareOf(0, p);
  vec4 broad = texture(uFine, fineAt(p.yx * 0.21 + 7.0)) * (1.0 - close);
  vec2 slope = land.yz + fine.yz + broad.zy;
  // trodden by nothing but dust: a grain that is only light and shade
  float grain = 1.0 - smoothstep(60.0, 420.0, far);
  if (grain > 0.0) slope += grain * 0.2 * (vec2(noise(p * 2.7), noise(p * 2.7 + 31.0)) + vec2(noise(p * 7.0), noise(p * 7.0 + 17.0)) - 1.0) * (0.55 + 0.9 * noise(p * 0.13));
  vec3 up = normalize(vec3(-slope.x, 1.0, -slope.y));
  float sun = dot(up, uSun);
  float see = max(0.02, dot(up, toEye));
  // the Sun is a disc: an edge that is farther away throws a softer shadow
  float lit = 1.0 - smoothstep(-0.12, 0.12, land.w + fine.x * 0.5);
  lit *= 1.0 - (1.0 - smoothstep(0.0, 1.0, far / 500.0)) * smoothstep(-0.02, 0.04, fine.w);
  if (uCasts > 0.0) {
    vec4 seen = uCast * vec4(vGround, 1.0);
    vec2 uv = seen.xy * 0.5 + 0.5;
    if (uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0 && seen.z > 0.0) {
      float blur = clamp(seen.z * 0.00925 / uCasts * 512.0, 0.0, 160.0);
      lit *= 1.0 - textureLod(uShade, uv, log2(1.0 + blur)).r;
    }
  }
  float a, b;
  float near = picture(uBright, vec2(-512.0, -512.0), vec2(1536.0, 1024.5), p, a);
  float middle = picture(uBrightWide, vec2(-632.0, -1280.0), vec2(1752.0, 2560.0), p, b);
  float bright = mix(mix(0.5 + 0.06 * (noise(p * 0.004) - 0.5) + 0.05 * (noise(p * 0.021) - 0.5), middle, b), near, a);
  bright *= 1.0 + (0.14 * (noise(p * 3.1) - 0.5) + 0.1 * (noise(p * 11.0) - 0.5)) * (1.0 - smoothstep(60.0, 260.0, far));
  // rough ground lit from low down: dust sends light back the way it came, and no side of it is brighter for being seen flat
  float angle = acos(clamp(dot(toEye, uSun), -1.0, 1.0));
  float back = 1.0 + 0.55 * exp(-angle / 0.09) + 0.45 * exp(-angle / 0.6);
  float shine = max(0.0, sun) / (max(0.0, sun) + see) * 1.35 * back * lit;
  vec3 color = vec3(1.0, 0.955, 0.89) * bright * bright * 1.15 * uLight * (shine + 0.012);
  // the engine drives the dust away along the ground, in streaks, and it hides what lies under it
  if (uDust.z > 0.0) {
    vec2 off = p - uDust.xy;
    float r = length(off);
    float round = atan(off.y, off.x) / 6.28319 + 0.5;
    // each direction has its own streak, that runs outwards at its own time
    float a = 0.6 * spokes(3.0, round, 19.0) + 0.4 * spokes(9.0, round, 53.0);
    float runs = 0.55 * spokes(r * 0.05 - uTime * 2.0, round, 31.0) + 0.45 * spokes(r * 0.12 - uTime * 4.0 + 50.0, round, 83.0);
    float thick = uDust.z * smoothstep(0.3, 5.0, r) * exp(-r / uDust.w) * (0.45 + 1.6 * runs * runs + 0.5 * a);
    float veil = 1.0 - exp(-3.2 * thick);
    color = mix(color, vec3(0.42, 0.40, 0.365) * uLight * (0.5 + 0.4 * a + 0.4 * runs) * (0.3 + 0.7 * lit), veil);
  }
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Rings of dots round a middle, each as much wider than the last as they are apart round it. */
function net(spokes: number, first: number, last: number): BufferGeometry {
  const grow = 1 + (2 * Math.PI) / spokes;
  const rings = Math.ceil(Math.log(last / first) / Math.log(grow));
  const at = new Float32Array((1 + rings * spokes) * 3);
  const index: number[] = [];
  for (let k = 0; k < rings; k++)
    for (let i = 0; i < spokes; i++) {
      const way = ((i + (k % 2) / 2) / spokes) * 2 * Math.PI;
      const r = first * grow ** k;
      at.set([r * Math.cos(way), 0, r * Math.sin(way)], (1 + k * spokes + i) * 3);
      const [a, b] = [1 + k * spokes + i, 1 + k * spokes + ((i + 1) % spokes)];
      if (!k) index.push(0, b, a);
      else {
        const [c, d] = [a - spokes, b - spokes];
        if (k % 2) index.push(c, d, a, d, b, a);
        else index.push(c, b, a, c, d, b);
      }
    }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(at, 3));
  shape.setIndex(index);
  return shape;
}

export type Uniforms = Record<string, { value: unknown }>;

/** What the shaders need of the ground. */
export function uniformsOf({ reliefs, fine }: Ground): Uniforms {
  const [near, middle, wide] = reliefs.map(({ sheet: { across }, dots }) => sheet(dots, across));
  return {
    uNear: { value: near },
    uMiddle: { value: middle },
    uWide: { value: wide },
    uFine: { value: sheet(fine, 512, true) },
    uAt: { value: reliefs.map(({ sheet: { west, north, step } }) => new Vector4(west, -north, step, 0)) },
    uDots: { value: reliefs.map(({ sheet: { across, down } }) => new Vector2(across, down)) },
    uFrom: { value: new Vector3() },
    uSun: { value: SUNWARD },
    uLight: { value: 1 },
  };
}

export function landMesh(shared: Uniforms, light: boolean, bright: Texture, brightWide: Texture): Mesh<BufferGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { ...shared, uMiddleAt: { value: new Vector2() }, uBright: { value: bright }, uBrightWide: { value: brightWide }, uEye: { value: new Vector3() }, uShade: { value: null }, uCast: { value: new Matrix4() }, uCasts: { value: 0 }, uDust: { value: new Vector4() }, uTime: { value: 0 } },
  });
  const mesh = new Mesh(light ? net(96, 0.5, 40_000) : net(168, 0.4, 40_000), material);
  mesh.frustumCulled = false;
  return mesh;
}
