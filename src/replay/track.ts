// The way round the Earth as one line, and the stars behind it. Each is one draw: the part of the way already flown is bright, the rest faint, and a star the Earth or the day hides is not drawn.
import { type BufferGeometry, Color, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Points, ShaderMaterial, Vector2, Vector3 } from "three";
import { starField } from "../element/starField.ts";
import { craftAt, emptyState } from "../flightpath/state.ts";
import type { FlightPath, Vehicle } from "../flightpath/types.ts";
import { EARTH_KM } from "./air.ts";
import { tracksOf } from "./clock.ts";
import { frameAt } from "./place.ts";

const LINE_VERTEX = /* glsl */ `
attribute vec4 a;
attribute vec4 b;
uniform vec2 uSize;
uniform float uWide;
varying float vWhen;
varying float vSide;
void main() {
  vec4 from = projectionMatrix * modelViewMatrix * vec4(a.xyz, 1.0);
  vec4 to = projectionMatrix * modelViewMatrix * vec4(b.xyz, 1.0);
  vec2 way = (to.xy / to.w - from.xy / from.w) * uSize;
  way = length(way) > 1e-6 ? normalize(way) : vec2(1.0, 0.0);
  vec4 here = position.x < 0.5 ? from : to;
  vec2 off = vec2(-way.y, way.x) * position.y + way * (position.x - 0.5) * 0.6;
  here.xy += off * uWide / uSize * here.w;
  // neither end may be behind the eye
  if (from.w <= 0.0 || to.w <= 0.0) here = vec4(2.0, 2.0, 2.0, 1.0);
  vWhen = position.x < 0.5 ? a.w : b.w;
  vSide = position.y;
  gl_Position = here;
}`;

const LINE_FRAGMENT = /* glsl */ `
uniform vec3 uColour;
uniform float uNow;
uniform float uSeen;
varying float vWhen;
varying float vSide;
void main() {
  float edge = 1.0 - smoothstep(0.55, 1.0, abs(vSide));
  float flown = vWhen <= uNow ? 1.0 : 0.26;
  gl_FragColor = vec4(uColour, edge * flown * uSeen);
  #include <colorspace_fragment>
}`;

/** One craft's way, in kilometres from the Earth's middle. */
export class Way {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  constructor(path: FlightPath, vehicle: Vehicle, colour: string) {
    const state = emptyState();
    // the way up is drawn once, with the craft that is followed first
    const tracks = vehicle === path.crafts[0]?.id ? tracksOf(path, vehicle) : [path.tracks[vehicle]];
    const times = tracks.flatMap((track, i) => [...(track?.t ?? [])].filter((t) => t < (tracks[i + 1]?.t[0] ?? Number.POSITIVE_INFINITY)));
    const points: number[] = [];
    for (const t of times) {
      craftAt(path, vehicle, t, state);
      const { at } = frameAt(state.latitude, state.longitude, state.height);
      points.push(at[0] / 1000, at[1] / 1000, at[2] / 1000, t);
    }
    const all = Float32Array.from(points);
    const shape = new InstancedBufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    shape.setAttribute("a", new InstancedBufferAttribute(all.slice(0, -4), 4));
    shape.setAttribute("b", new InstancedBufferAttribute(all.slice(4), 4));
    shape.instanceCount = Math.max(0, times.length - 1);
    this.mesh = new Mesh(
      shape,
      new ShaderMaterial({ vertexShader: LINE_VERTEX, fragmentShader: LINE_FRAGMENT, transparent: true, depthWrite: false, toneMapped: false, uniforms: { uSize: { value: new Vector2(1, 1) }, uWide: { value: 2 }, uColour: { value: new Color(colour) }, uNow: { value: 0 }, uSeen: { value: 0 } } }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }

  set(now: number, seen: number, width: number, height: number, ratio: number): void {
    this.mesh.visible = seen > 0.01;
    const { uniforms } = this.mesh.material;
    uniforms.uNow!.value = now;
    uniforms.uSeen!.value = seen;
    uniforms.uWide!.value = 2.6 * ratio;
    (uniforms.uSize!.value as Vector2).set(width, height);
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

const STAR_VERTEX = /* glsl */ `
uniform vec3 uEye;
uniform float uOver;
uniform float uDark;
uniform float uRatio;
varying float vBright;
void main() {
  vec3 way = normalize((modelMatrix * vec4(position, 0.0)).xyz);
  float b = dot(uEye, way);
  bool behind = b < 0.0 && b * b > uOver;
  float roll = fract(sin(float(gl_VertexID) * 12.9898) * 43758.5453);
  vBright = uDark * (0.25 + 0.75 * roll * roll * roll);
  gl_Position = behind || uDark < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(way * 1000.0, 1.0);
  gl_PointSize = uRatio * (1.0 + 1.3 * roll * roll);
}`;

const STAR_FRAGMENT = /* glsl */ `
varying float vBright;
void main() {
  gl_FragColor = vec4(vec3(0.84, 0.88, 1.0), vBright * smoothstep(0.5, 0.2, length(gl_PointCoord - 0.5)));
}`;

/** Stars, scattered and not a chart of the real sky. */
export class Stars {
  readonly points: Points<BufferGeometry, ShaderMaterial>;

  constructor() {
    const field = starField(1, { count: 2600 });
    field.material.dispose();
    this.points = new Points(
      field.geometry,
      new ShaderMaterial({ vertexShader: STAR_VERTEX, fragmentShader: STAR_FRAGMENT, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uEye: { value: new Vector3(EARTH_KM, 0, 0) }, uOver: { value: 0 }, uDark: { value: 0 }, uRatio: { value: 1 } } }),
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = -5;
  }

  dispose(): void {
    this.points.removeFromParent();
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}
