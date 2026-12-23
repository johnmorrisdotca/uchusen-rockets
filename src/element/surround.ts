// What a painted hull reflects: a clear day at a launch site by the sea, worked out by our own code. A deep blue sky that pales to the horizon with broken cloud, the Sun's glow, pale ground that darkens under the rocket, a strip of sea, and tall dark buildings and towers standing round, which put the long upright streaks on a steel hull. It is drawn once into the reflection picture and then thrown away. No real place is shown.
import { BackSide, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, type Texture, type Vector3, type WebGLRenderer } from "three";

const VERTEX = /* glsl */ `
varying vec3 vWay;
void main() {
  vWay = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAGMENT = /* glsl */ `
varying vec3 vWay;
uniform vec3 sun;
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
float cloudy(vec2 p) {
  return 0.5 * noise(p) + 0.27 * noise(p * 2.1 + 3.7) + 0.15 * noise(p * 4.3 + 9.1) + 0.08 * noise(p * 8.7 + 1.3);
}
// a dark upright thing on the horizon: where, half its width, its top, all in radians
float stands(float turn, float up, float at, float wide, float top) {
  float away = abs(mod(turn - at + 3.14159265, 6.2831853) - 3.14159265);
  // on the ground its shade runs in towards the rocket, wider and softer
  float soft = 1.0 + 0.8 * smoothstep(0.0, -0.8, up);
  float inTop = up > 0.0 ? 1.0 - smoothstep(top * 0.9, top, up) : 1.0 - 0.75 * smoothstep(0.0, -1.2, up);
  return (1.0 - smoothstep(wide * 0.7, wide * soft, away)) * inTop;
}
void main() {
  vec3 way = normalize(vWay);
  float up = asin(clamp(way.y, -1.0, 1.0));
  float turn = atan(way.x, way.z);
  float toSun = max(dot(way, normalize(sun)), 0.0);
  vec3 colour;
  if (up > 0.0) {
    colour = mix(vec3(0.74, 0.86, 1.0), vec3(0.13, 0.26, 0.55), pow(clamp(up / 1.3, 0.0, 1.0), 0.55));
    float cover = smoothstep(0.47, 0.68, cloudy(way.xz / (way.y + 0.22) * 1.5 + 4.0));
    colour = mix(colour, mix(vec3(0.72, 0.76, 0.82), vec3(1.5, 1.47, 1.42), 0.35 + 0.65 * toSun), cover * 0.85 * smoothstep(0.02, 0.2, up));
    colour += vec3(1.0, 0.93, 0.8) * (0.55 * pow(toSun, 6.0) + 5.0 * pow(toSun, 90.0));
  } else {
    float near = clamp(-up / 1.45, 0.0, 1.0);
    colour = mix(vec3(0.5, 0.49, 0.47), vec3(0.12, 0.12, 0.125), pow(near, 0.5));
    // bright pads and roads, and darker scrub, each running out from the rocket
    float round = turn * 6.0 / 3.14159265;
    float lie = mix(noise(vec2(mod(round, 12.0), 2.0)), noise(vec2(mod(round * 3.0, 36.0), 8.0)), 0.35);
    colour *= 0.55 + 1.05 * smoothstep(0.2, 0.8, lie) + 0.7 * pow(toSun, 2.0);
    colour *= 0.92 + 0.16 * noise(vec2(turn * 9.0, up * 14.0));
    float sea = smoothstep(-0.075, -0.06, up) * smoothstep(0.25, 0.5, abs(turn + 0.6));
    colour = mix(colour, vec3(0.2, 0.31, 0.4), sea * 0.8);
  }
  float dark = 0.0;
  dark = max(dark, stands(turn, up, 0.22, 0.05, 0.95));
  dark = max(dark, stands(turn, up, 1.35, 0.2, 0.5));
  dark = max(dark, stands(turn, up, 2.45, 0.07, 0.8));
  dark = max(dark, stands(turn, up, -2.75, 0.26, 0.45));
  dark = max(dark, stands(turn, up, -1.75, 0.06, 1.0));
  dark = max(dark, stands(turn, up, -0.72, 0.14, 0.4));
  colour = mix(colour, vec3(0.085, 0.09, 0.105), dark * 0.9);
  gl_FragColor = vec4(colour, 1.0);
}`;

/** The reflection picture, with its Sun where the scene's own light comes from. */
export function surroundings(renderer: WebGLRenderer, sun: Vector3): Texture {
  const pmrem = new PMREMGenerator(renderer);
  const scene = new Scene();
  const shape = new SphereGeometry(50, 48, 24);
  const paint = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { sun: { value: sun.clone().normalize() } }, side: BackSide, depthWrite: false, toneMapped: false });
  scene.add(new Mesh(shape, paint));
  const made = pmrem.fromScene(scene, 0.008).texture;
  pmrem.dispose();
  shape.dispose();
  paint.dispose();
  return made;
}
