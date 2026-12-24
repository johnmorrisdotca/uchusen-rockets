// The blocks on the Moon's ground, and the long shadow of each. three.js.
import { BufferAttribute, BufferGeometry, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3 } from "three";
import { type Ground, pebbles, type Rock, STREWN, SUN } from "./ground.ts";
import { GROUND, type Uniforms } from "./shader.ts";

const PLACE = `
uniform vec3 uFrom;
#ifdef STREWN
uniform vec2 uMiddleAt;
in vec4 aStone;
// always the same stones at the same places, those of the nearest round
vec4 rockOf() {
  vec2 p = aStone.xy + STREWN * floor((uMiddleAt - aStone.xy) / STREWN + 0.5);
  vec2 off = abs(p - uMiddleAt) / STREWN;
  return vec4(p, aStone.z * smoothstep(0.5, 0.38, max(off.x, off.y)), aStone.w);
}
#define aRock rockOf()
#else
in vec4 aRock;
#endif
mat2 turned(float t) { float c = cos(t * 6.2832), s = sin(t * 6.2832); return mat2(c, s, -s, c); }
float groundAt(vec2 p) { return measured(p).x + textureLod(uFine, fineAt(p), 0.0).x - bent(p); }
`;

const STONE_VERTEX = `
${GROUND}${PLACE}
out vec3 vAt;
out float vTone, vLit;
void main() {
  vec3 q = position;
  // three uneven sizes, and each block turned its own way
  q.xz = turned(aRock.w) * (q.xz * vec2(1.0, 0.62 + 0.3 * fract(aRock.w * 7.0)));
  q.y = q.y * (0.55 + 0.3 * fract(aRock.w * 13.0)) + 0.12;
  vec3 at = q * aRock.z * 0.5 + vec3(aRock.x, groundAt(aRock.xy), aRock.y);
  vAt = at;
  // where the ground lies in the shadow of a rim, only what stands out of it is lit
  vLit = smoothstep(-0.1, 0.1, q.y * aRock.z * 0.5 - measured(aRock.xy).w);
  vTone = 0.8 + 0.35 * fract(aRock.w * 31.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at - uFrom, 1.0);
}`;
const STONE_FRAGMENT = `
precision highp float;
uniform vec3 uSun;
uniform float uLight;
in vec3 vAt;
in float vTone, vLit;
void main() {
  vec3 up = normalize(cross(dFdx(vAt), dFdy(vAt)));
  gl_FragColor = vec4(vec3(1.0, 0.97, 0.92) * vTone * 0.75 * uLight * (vLit * max(0.0, dot(up, uSun)) + 0.02), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// the shadow is a strip laid over the ground, away from the Sun, that ends in a point
const SHADE_VERTEX = `
${GROUND}${PLACE}
uniform vec3 uSun;
out vec2 vOn;
void main() {
  vec2 away = -normalize(uSun.xz);
  float tall = aRock.z * 0.5 * (0.67 + 0.3 * fract(aRock.w * 13.0));
  float run = tall * length(uSun.xz) / uSun.y;
  vec2 p = aRock.xy + away * position.x * run + vec2(-away.y, away.x) * position.z * aRock.z * 0.46;
  vOn = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vec3(p.x, groundAt(p) + 0.03 + 0.04 * aRock.z, p.y) - uFrom, 1.0);
}`;
const SHADE_FRAGMENT = `
precision highp float;
in vec2 vOn;
void main() {
  float round = 1.0 - smoothstep(0.55, 1.0, length(vec2(max(0.0, vOn.x - 0.35) / 0.65, vOn.y)));
  gl_FragColor = vec4(0.0, 0.0, 0.0, 0.94 * round);
}`;

function each(shape: BufferGeometry, rocks: readonly Rock[], name: string): InstancedBufferGeometry {
  const all = new InstancedBufferGeometry();
  all.index = shape.index;
  all.setAttribute("position", shape.getAttribute("position"));
  all.setAttribute(name, new InstancedBufferAttribute(Float32Array.from(rocks.flatMap(({ east, south, wide, turn }) => [east, south, wide, turn])), 4));
  all.instanceCount = rocks.length;
  return all;
}

/** A block: a ball of flat faces with dents in it. */
function stone(fine: number): BufferGeometry {
  const shape = new IcosahedronGeometry(1, fine);
  const at = shape.getAttribute("position");
  const v = new Vector3();
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i);
    v.multiplyScalar(0.86 + 0.14 * Math.sin(5.1 * v.x + 1) * Math.cos(4.3 * v.y - 2 * v.z));
    at.setXYZ(i, v.x, v.y, v.z);
  }
  return shape;
}

function strip(parts: number): BufferGeometry {
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(Float32Array.from({ length: (parts + 1) * 6 }, (_, i) => [Math.floor(i / 6) / parts, 0, i % 6 < 3 ? -1 : 1][i % 3]!), 3));
  shape.setIndex(Array.from({ length: parts }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  return shape;
}

/** The blocks and the strewn stones, each kind with its shadows. */
export function rockMeshes({ rocks }: Ground, shared: Uniforms, middle: Uniforms[string]): Mesh[] {
  return [false, true].flatMap((strewn) => {
    const [all, name] = strewn ? [pebbles(), "aStone"] : [rocks, "aRock"];
    const material = (vertexShader: string, fragmentShader: string, more = {}) => new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, uMiddleAt: middle! }, defines: strewn ? { STREWN: STREWN.toFixed(1) } : {}, ...more });
    const stones = new Mesh(each(stone(strewn ? 0 : 1), all, name!), material(STONE_VERTEX, STONE_FRAGMENT));
    const shades = new Mesh(each(strip(strewn ? 2 : 6), all, name!), material(SHADE_VERTEX, SHADE_FRAGMENT, { transparent: true, depthWrite: false, side: 2 }));
    shades.renderOrder = 1;
    for (const mesh of [stones, shades]) mesh.frustumCulled = false;
    return [stones, shades];
  });
}

/** How long a shadow is for each metre of height on flat ground. */
export const SHADOW = 1 / Math.tan((SUN.high * Math.PI) / 180);
