// The fire and the steam of a flight: one long plume behind the engines, clouds where it meets the ground, and the glow of an entry. All of it is a picture, worked out from the time and the air, so that the same moment always looks the same and a jump along the flight needs nothing played through.
import { AdditiveBlending, BufferGeometry, Color, CustomBlending, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector2, Vector3 } from "three";

export const NOISE = /* glsl */ `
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
  return 0.55 * noise(p) + 0.3 * noise(p * 2.1 + 5.1) + 0.15 * noise(p * 4.7 + 1.7);
}`;

export const OUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

/** Rings of points round the y axis, from y = 0 down to y = -1, radius 1. */
function sleeve(steps: number, around: number): BufferGeometry {
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++)
    for (let k = 0; k <= around; k++) {
      const a = (k / around) * Math.PI * 2;
      position.push(Math.sin(a), -((i / steps) ** 1.4), Math.cos(a));
    }
  for (let i = 0; i < steps; i++)
    for (let k = 0; k < around; k++) {
      const a = i * (around + 1) + k;
      index.push(a, a + around + 1, a + 1, a + 1, a + around + 1, a + around + 2);
    }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(position, 3));
  shape.setIndex(index);
  return shape;
}

const PLUME_VERTEX = /* glsl */ `
uniform float uRadius;
uniform float uLong;
uniform float uThin;
varying float vT;
varying float vFace;
varying float vRound;
varying float vHigh;
float wide(float t) {
  // held in by the air low down; in thin air it opens like a bell and goes on opening
  float held = 1.0 + 0.55 * sqrt(t) - 0.75 * t * t;
  float open = 1.0 + 11.0 * pow(t, 0.6);
  return mix(held, open, uThin);
}
void main() {
  float t = -position.y;
  float r = uRadius * wide(t);
  float slope = uRadius * (wide(t + 0.01) - wide(max(0.0, t - 0.01))) / ((t < 0.01 ? t + 0.01 : 0.02) * uLong);
  vec3 p = vec3(position.x * r, -t * uLong, position.z * r);
  vec3 n = normalize(vec3(position.x, slope, position.z));
  vec4 view = modelViewMatrix * vec4(p, 1.0);
  vFace = abs(dot(normalize(normalMatrix * n), normalize(-view.xyz)));
  vT = t;
  vRound = atan(position.x, position.z);
  vHigh = (modelMatrix * vec4(p, 1.0)).y;
  gl_Position = projectionMatrix * view;
}`;

const PLUME_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uThin;
uniform float uPower;
uniform float uFloor;
uniform float uSoft;
uniform vec3 uHot;
uniform vec3 uFan;
uniform vec3 uCool;
varying float vT;
varying float vFace;
varying float vRound;
varying float vHigh;
${NOISE}
void main() {
  if (vHigh < uFloor) discard;
  float lick = rough(vec2(vRound * 2.0, vT * 9.0 - uTime * 7.0)) * 0.6 + rough(vec2(vRound * 5.0 + 3.0, vT * 24.0 - uTime * 15.0)) * 0.4;
  float core = pow(vFace, mix(1.5, 2.4, uThin));
  float along = mix(pow(1.0 - vT, 1.25), pow(1.0 - vT, 2.6) * 0.55, uThin);
  float ragged = mix(1.0, 0.45 + 1.1 * lick, smoothstep(0.02, 0.45, vT));
  float white = exp(-vT * mix(4.5, 16.0, uThin));
  // in thin air there is little left to burn with: the plume is a pale, nearly clear fan, blue-violet at its edge and faintly orange along its middle
  vec3 fan = mix(uFan, vec3(1.0, 0.66, 0.45), core * (1.0 - vT) * 0.8);
  vec3 tone = mix(mix(uCool, fan, smoothstep(0.15, 0.7, uThin)), uHot, clamp(core * white * 1.4, 0.0, 1.0));
  float strength = core * along * ragged * mix(1.5, 0.13 + 1.6 * white, uThin) * uPower * smoothstep(uFloor, uFloor + uSoft, vHigh);
  gl_FragColor = vec4(tone * strength, 1.0);${OUT}
}`;

const FLARE_VERTEX = /* glsl */ `
uniform float uRadius;
uniform float uTime;
varying vec2 vCorner;
varying float vStrong;
varying float vBehind;
void main() {
  vec4 view = modelViewMatrix * vec4(0.0, -0.4 * uRadius, 0.0, 1.0);
  // most of the light goes the way the flame goes
  float into_ = smoothstep(-0.25, 1.0, dot(normalize(normalMatrix * vec3(0.0, -1.0, 0.0)), normalize(-view.xyz)));
  vBehind = smoothstep(0.965, 0.995, dot(normalize(normalMatrix * vec3(0.0, -1.0, 0.0)), normalize(-view.xyz)));
  // far off it is still a spark, a few dots wide however far in the camera has zoomed
  float size = max(uRadius * (2.0 + 3.6 * into_ * into_), -view.z * 0.022 / projectionMatrix[1][1]);
  view.xy += position.xy * size;
  vCorner = position.xy;
  vStrong = (0.12 + 1.1 * into_ * into_) * (0.94 + 0.06 * sin(uTime * 41.0));
  gl_Position = projectionMatrix * view;
}`;

const FLARE_FRAGMENT = /* glsl */ `
uniform float uThin;
uniform vec3 uHot;
uniform vec3 uFan;
uniform vec3 uCool;
varying vec2 vCorner;
varying float vStrong;
varying float vBehind;
void main() {
  float r = length(vCorner);
  float light = exp(-r * r * 26.0) * 2.2 + 0.05 * pow(max(0.0, 1.0 - r), 2.0) / (r + 0.06);
  // from right behind the light is so strong that what stands round the engines, the fins above all, is lost in it
  float veil = vBehind * pow(smoothstep(0.75, 0.0, r), 1.6);
  vec3 cool = mix(uCool, uFan, 0.8 * uThin);
  vec3 colour = mix(cool, uHot, exp(-r * r * 14.0)) * light * vStrong + mix(cool, uHot, smoothstep(0.6, 0.1, r)) * veil * (0.8 + 3.0 * exp(-r * r * 22.0));
  gl_FragColor = vec4(colour * step(r, 1.0), veil);${OUT}
}`;

/** One long plume for all the engines of a craft that burn. Its own height 0 is the engines' end, and it points down. */
export class Plume {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  /** The glare of the burning engines, brightest from right behind them. */
  private flare: Mesh<BufferGeometry, ShaderMaterial>;

  constructor(hot = "#ffe9c9", cool = "#ff7a2c", fan = "#a2aaf9") {
    const material = new ShaderMaterial({
      vertexShader: PLUME_VERTEX,
      fragmentShader: PLUME_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { uRadius: { value: 1 }, uLong: { value: 1 }, uThin: { value: 0 }, uTime: { value: 0 }, uPower: { value: 0 }, uFloor: { value: -1e9 }, uSoft: { value: 1 }, uHot: { value: new Color(hot) }, uCool: { value: new Color(cool) }, uFan: { value: new Color(fan) } },
    });
    this.mesh = new Mesh(sleeve(36, 24), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.visible = false;
    const square = new BufferGeometry();
    square.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    square.setIndex([0, 1, 2, 0, 2, 3]);
    const { uRadius, uTime, uThin, uHot, uFan, uCool } = material.uniforms;
    this.flare = new Mesh(square, new ShaderMaterial({ vertexShader: FLARE_VERTEX, fragmentShader: FLARE_FRAGMENT, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { uRadius: uRadius!, uTime: uTime!, uThin: uThin!, uHot: uHot!, uFan: uFan!, uCool: uCool! } }));
    this.flare.frustumCulled = false;
    this.flare.renderOrder = 7;
    this.mesh.add(this.flare);
  }

  /** `radius` is how far out the burning engines reach, 0 for none; `air` how thick the air is, 1 at the ground. The flame ends at the height `floor`, fading over the last `soft` metres. */
  set(radius: number, air: number, time: number, floor: number, soft = 1): void {
    this.mesh.visible = radius > 0;
    if (!radius) return;
    const thin = 1 - Math.min(1, air ** 0.32);
    const { uniforms } = this.mesh.material;
    uniforms.uRadius!.value = radius * 0.94;
    uniforms.uLong!.value = radius * (32 + 18 * thin);
    uniforms.uThin!.value = thin;
    uniforms.uTime!.value = time % 1000;
    uniforms.uPower!.value = 1.15 - 0.35 * thin;
    uniforms.uFloor!.value = floor;
    uniforms.uSoft!.value = soft;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    for (const one of [this.mesh, this.flare]) {
      one.geometry.dispose();
      one.material.dispose();
    }
  }
}

/** How far apart the same wisp comes back, metres. */
const WISP_BOX = 2_400;

const CLOUD_VERTEX = /* glsl */ `
attribute vec4 seed;
uniform float uAge;
uniform float uBurst;
uniform float uReach;
uniform vec3 uWind;
uniform vec2 uHearth;
varying vec2 vCorner;
varying float vAlpha;
varying float vSeed;
varying float vLow;
varying float vFire;
void main() {
  // each puff is born while the engines blow at the ground, rolls out along it and rises slowly
  float age = uAge - seed.x * uBurst;
  float life = 26.0 + 30.0 * seed.y;
  float grown = 1.0 - exp(-max(age, 0.0) / (5.0 + 4.0 * seed.y));
  float turn = seed.z * 6.2831853;
  float away = uReach * (0.12 + grown * (0.45 + 0.75 * seed.w));
  vec3 middle = vec3(sin(turn) * away, 0.0, cos(turn) * away) + uWind * max(age, 0.0);
  float size = uReach * (0.1 + 0.36 * grown) * (0.6 + 0.8 * seed.y);
  middle.y = size * 0.42 + uReach * 0.5 * grown * seed.y * seed.w + max(age, 0.0) * 0.5 * seed.y;
  vec4 view = modelViewMatrix * vec4(middle, 1.0);
  view.xy += position.xy * size;
  vCorner = position.xy;
  vSeed = seed.z * 37.0;
  vLow = position.y * size + middle.y;
  vec3 off = middle + vec3(position.x * size * 0.6, position.y * size * 0.8 - uHearth.x, 0.0);
  vFire = 1.0 / (1.0 + dot(off, off) / (uHearth.y * uHearth.y));
  // a puff that has rolled up to the eye clears away
  vAlpha = smoothstep(30.0, 190.0, -view.z) * step(0.0, age) * smoothstep(0.0, 1.2, age) * (1.0 - smoothstep(life * 0.45, life, age));
  gl_Position = projectionMatrix * view;
}`;

const CLOUD_FRAGMENT = /* glsl */ `
uniform vec3 uSun;
uniform vec3 uSky;
uniform vec3 uFire;
uniform vec3 uToSun;
uniform float uThick;
varying vec2 vCorner;
varying float vAlpha;
varying float vSeed;
varying float vLow;
varying float vFire;
${NOISE}
void main() {
  float r = length(vCorner);
  float lumps = rough(vCorner * 2.6 + vSeed);
  float body = smoothstep(1.0, 0.2, r + (lumps - 0.5) * 0.9) * smoothstep(1.0, 0.7, r);
  float alpha = body * vAlpha * uThick * smoothstep(-2.0, 6.0, vLow);
  if (alpha < 0.004) discard;
  vec3 n = normalize(vec3(vCorner + (lumps - 0.5) * 0.9, sqrt(max(0.05, 1.0 - r * r))));
  float lit = 0.5 + 0.5 * dot(n, uToSun);
  vec3 colour = 0.82 * (uSun * lit * lit + uSky) / 3.14159 + uFire * vFire * (1.0 - smoothstep(0.0, 0.8, r));
  gl_FragColor = vec4(colour, alpha);${OUT}
}`;

const PUFFS = 90;

/** Steam and dust thrown up where a plume meets the ground. */
export class Cloud {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  constructor() {
    const shape = new InstancedBufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    // the same puffs every time
    const part = (i: number, k: number) => Math.abs((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1);
    shape.setAttribute("seed", new InstancedBufferAttribute(Float32Array.from({ length: PUFFS * 4 }, (_, i) => part(Math.floor(i / 4) + 1, (i % 4) + 1)), 4));
    shape.instanceCount = PUFFS;
    const material = new ShaderMaterial({
      vertexShader: CLOUD_VERTEX,
      fragmentShader: CLOUD_FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: { uAge: { value: -1 }, uBurst: { value: 1 }, uReach: { value: 1 }, uThick: { value: 0 }, uHearth: { value: new Vector2(0, 1e6) }, uWind: { value: new Vector3() }, uSun: { value: new Color() }, uSky: { value: new Color() }, uFire: { value: new Color() }, uToSun: { value: new Vector3(0, 0, 1) } },
    });
    this.mesh = new Mesh(shape, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.visible = false;
  }

  /** Where the fire is that lights the steam: its height, and how far its light reaches, metres. */
  hearth(high: number, reach: number): void {
    (this.mesh.material.uniforms.uHearth!.value as Vector2).set(high, reach);
  }

  /** `age` is the seconds since the plume first met the ground, `burst` how long it did, `reach` how far the cloud rolls, metres. */
  set(age: number, burst: number, reach: number, thick: number): void {
    this.mesh.visible = age > 0 && age < burst + 56 && thick > 0;
    const { uniforms } = this.mesh.material;
    uniforms.uAge!.value = age;
    uniforms.uBurst!.value = burst;
    uniforms.uReach!.value = reach;
    uniforms.uThick!.value = thick;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

const WISP_VERTEX = /* glsl */ `
attribute vec4 seed;
uniform vec3 uAt;
uniform float uMuch;
varying vec2 vCorner;
varying float vAlpha;
varying float vSeed;
varying float vLow;
varying float vFire;
void main() {
  // fixed to the world: the same few wisps over and over, every ${WISP_BOX} m, thinning out before one has to jump
  vec2 off = mod(seed.xy * ${WISP_BOX}.0 - uAt.xz + ${WISP_BOX / 2}.0, ${WISP_BOX}.0) - ${WISP_BOX / 2}.0;
  float size = 60.0 + 190.0 * seed.w * seed.w;
  vec3 middle = vec3(off.x, 1650.0 + 1050.0 * seed.z - uAt.y, off.y);
  vec4 view = modelViewMatrix * vec4(middle, 1.0);
  view.xy += position.xy * vec2(1.35, 0.8) * size;
  vCorner = position.xy;
  vSeed = seed.z * 37.0;
  vLow = 100.0;
  vFire = 1.0;
  vAlpha = uMuch * smoothstep(20.0, 160.0, -view.z) * smoothstep(${WISP_BOX / 2}.0, ${(WISP_BOX * 0.3).toFixed(1)}, length(off));
  gl_Position = projectionMatrix * view;
}`;

const WISPS = 46;

/** The small clouds a craft goes through on its way up and down: something close by to see its speed on. Ours, not the weather of the day. */
export class Wisps {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  constructor() {
    const shape = new InstancedBufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    const part = (i: number, k: number) => Math.abs((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1);
    shape.setAttribute("seed", new InstancedBufferAttribute(Float32Array.from({ length: WISPS * 4 }, (_, i) => part(Math.floor(i / 4) + 101, (i % 4) + 1)), 4));
    shape.instanceCount = WISPS;
    const material = new ShaderMaterial({
      vertexShader: WISP_VERTEX,
      fragmentShader: CLOUD_FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: { uAt: { value: new Vector3() }, uMuch: { value: 0 }, uThick: { value: 0.5 }, uSun: { value: new Color() }, uSky: { value: new Color() }, uFire: { value: new Color(0, 0, 0) }, uToSun: { value: new Vector3(0, 0, 1) } },
    });
    this.mesh = new Mesh(shape, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
  }

  /** Where the craft is, metres from a place on the ground: east, up, south. */
  set(x: number, height: number, z: number): void {
    const much = Math.min(1, Math.max(0, Math.min((height - 700) / 500, (4_600 - height) / 900)));
    this.mesh.visible = much > 0;
    const { uniforms } = this.mesh.material;
    uniforms.uMuch!.value = much;
    (uniforms.uAt!.value as Vector3).set(x % WISP_BOX, height, z % WISP_BOX);
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

const GLOW_VERTEX = /* glsl */ `
uniform vec3 uFrom;
uniform float uWake;
uniform float uOff;
varying float vInto;
varying float vFace;
varying float vBack;
varying float vSoft;
varying vec2 vAt;
void main() {
  // the same shell three times: close to the hull, and twice further out and fainter, for a soft edge
  vSoft = float(gl_InstanceID);
  float into_ = dot(normal, uFrom);
  // stood off the hull into the wind, and drawn out behind it down the wind
  float back = pow(clamp(0.35 - into_, 0.0, 1.35) / 1.35, 1.5);
  vec3 p = position + normal * uOff * (1.0 + 2.4 * vSoft) * (0.3 + 0.7 * max(into_, 0.0)) - uFrom * back * uWake * (1.0 + 0.35 * vSoft);
  p -= normal * back * (2.2 - 0.9 * vSoft);
  vInto = into_;
  vBack = back;
  vAt = vec2(position.y, atan(normal.x, normal.z));
  vec4 view = modelViewMatrix * vec4(p, 1.0);
  vFace = abs(dot(normalize(normalMatrix * normal), normalize(-view.xyz)));
  gl_Position = projectionMatrix * view;
}`;

const GLOW_FRAGMENT = /* glsl */ `
uniform float uGlow;
uniform float uTime;
uniform float uTall;
varying float vInto;
varying float vFace;
varying float vBack;
varying float vSoft;
varying vec2 vAt;
${NOISE}
void main() {
  // in front of the side that meets the wind, and gone where the hull turns away from it: the steel keeps its own colour
  float shock = smoothstep(0.05, 0.9, vInto);
  // seen edge on the thin shell is deep, seen flat it is not
  float edge = pow(1.0 - vFace, 1.6);
  float flow = rough(vec2(vAt.x * 0.13, vAt.y * 1.6 + vBack * 4.5 - uTime * 3.5));
  // it thins out all along its length, and towards the nose and the tail, so that it ends nowhere in a line
  float rim = smoothstep(0.0, 0.34, vAt.x / uTall) * smoothstep(1.0, 0.72, vAt.x / uTall);
  float wake = smoothstep(0.0, 0.1, vBack) * mix(0.42, 1.0, smoothstep(0.04, 0.4, vBack)) * pow(1.0 - vBack, 3.0) * (0.42 + 0.7 * flow * flow) * pow(vFace, 1.6) * rim * mix(1.9, 0.9, uGlow);
  vec3 hot = mix(vec3(1.0, 0.24, 0.06), vec3(1.0, 0.6, 0.28), clamp(uGlow * shock * 1.2, 0.0, 1.0));
  vec3 cool = mix(vec3(1.0, 0.36, 0.14), vec3(0.8, 0.3, 0.36), smoothstep(0.1, 0.7, vBack));
  // far out it is only a haze, thickest where one looks straight through it
  float shell = vSoft < 0.5 ? 0.35 + 2.6 * edge : 0.6 * vFace * vFace / (vSoft * vSoft);
  vec3 colour = hot * shock * shell + cool * wake * (vSoft < 0.5 ? 0.34 : 0.2);
  gl_FragColor = vec4(colour * uGlow, 1.0);${OUT}
}`;

/** The glow of an entry: a thin shell on the side that faces the wind, and what streams off it. In the craft's own metres. */
export class EntryGlow {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  /** `profile` is the hull's outline as [radius, height]; `tail` is how far the wake streams, metres. */
  constructor(profile: readonly (readonly [number, number])[], tail: number) {
    const position: number[] = [];
    const normal: number[] = [];
    const index: number[] = [];
    const around = 48;
    profile.forEach(([r, y], i) => {
      const [before, after] = [profile[Math.max(0, i - 1)]!, profile[Math.min(profile.length - 1, i + 1)]!];
      const [out, up] = [after[1] - before[1], before[0] - after[0]];
      const size = Math.hypot(out, up) || 1;
      for (let k = 0; k <= around; k++) {
        const a = (k / around) * Math.PI * 2;
        position.push(Math.sin(a) * r, y, Math.cos(a) * r);
        normal.push((Math.sin(a) * out) / size, up / size, (Math.cos(a) * out) / size);
      }
    });
    for (let i = 0; i + 1 < profile.length; i++)
      for (let k = 0; k < around; k++) {
        const a = i * (around + 1) + k;
        index.push(a, a + 1, a + around + 1, a + 1, a + around + 2, a + around + 1);
      }
    const shape = new InstancedBufferGeometry();
    shape.instanceCount = 3;
    shape.setAttribute("position", new Float32BufferAttribute(position, 3));
    shape.setAttribute("normal", new Float32BufferAttribute(normal, 3));
    shape.setIndex(index);
    const material = new ShaderMaterial({
      vertexShader: GLOW_VERTEX,
      fragmentShader: GLOW_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { uFrom: { value: new Vector3(0, 0, 1) }, uWake: { value: tail }, uOff: { value: 0.55 }, uGlow: { value: 0 }, uTime: { value: 0 }, uTall: { value: Math.max(...profile.map(([, y]) => y)) } },
    });
    this.mesh = new Mesh(shape, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.visible = false;
  }

  /** `from` is where the wind comes from, in the craft's own axes. */
  set(glow: number, from: readonly [number, number, number], time: number): void {
    this.mesh.visible = glow > 0.012;
    const { uniforms } = this.mesh.material;
    uniforms.uGlow!.value = glow;
    uniforms.uTime!.value = time % 1000;
    (uniforms.uFrom!.value as Vector3).set(...from);
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
