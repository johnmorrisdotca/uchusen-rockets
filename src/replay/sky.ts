// Everything far away, in one look at each pixel: the Earth with its land, sea, cloud and night lights, the air that scatters the Sun's light, the Sun itself. The same shader makes the picture and the reflections on the hull. Distances are kilometres; the eye's height comes in from double-precision numbers, so the horizon is steady from two metres up to a few Earths away.
import { BufferGeometry, ClampToEdgeWrapping, DataTexture, DataUtils, Float32BufferAttribute, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Matrix3, Mesh, RepeatWrapping, RGBAFormat, ShaderMaterial, SRGBColorSpace, type Texture, Vector2, Vector3, Vector4 } from "three";
import { AIR_KM, airTable, EARTH_KM, MIE, MIE_KM, RAYLEIGH, RAYLEIGH_KM, TABLE_ANGLES, TABLE_HEIGHTS } from "./air.ts";
import { NEAR_REACH, SITE_REACH } from "./ground.ts";

/** Half the drone ship's length and width where the water meets it, metres. */
const HULL = [42.4, 15.25] as const;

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
// the pad from the middle of the three photographs; how much of them and of the map of the pad itself there is to show
uniform vec2 uPadAt;
uniform vec2 uGround;
uniform sampler2D uNear;
uniform sampler2D uSite;
uniform sampler2D uCoast;
uniform sampler2D uRegion;
// the same for the low clouds, which have a middle of their own
uniform vec3 uFromLow;
uniform mat3 uLowTurn;
uniform float uLow;
uniform float uOrbit;
uniform bool uWeather;
uniform float uMoon;
uniform float uGroundFade;
uniform float uTime;
// where a craft comes down on the sea, metres from the low clouds' middle; how far the foam reaches there and how much of it there is
uniform vec2 uSpot;
uniform vec2 uFoam;
// engines that burn low over the sea by night: where they are, metres from the low clouds' middle and over the sea, and how bright
uniform vec4 uBlaze;
// the way a ship lying there points, or nothing
uniform vec2 uHull;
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

// a thin, broken layer of small clouds, in kilometres: how thick it is at a place
float puffs(vec2 at) {
  float where = noise(at * 0.055 + 4.7);
#ifdef LIGHT
  float d = 0.52 * noise(at * 0.5) + 0.29 * noise(at * 1.45 + 5.1) + 0.19 * noise(at * 4.6 + 1.7);
#else
  float d = 0.5 * noise(at * 0.5) + 0.27 * noise(at * 1.35 + 5.1) + 0.15 * noise(at * 3.4 + 1.7) + 0.08 * noise(at * 9.1 + 8.3) + 0.035 * (noise(at * 27.0 + 2.9) - 0.5);
#endif
  return smoothstep(0.71 - 0.2 * where, 0.89 - 0.12 * where, d);
}

// the slope of small waves so many metres long, none where they are too small to see
vec2 swell(vec2 p, float long_, float dot_, float drift) {
  vec2 q = p / long_ + vec2(drift, 0.6 * drift);
  return vec2(noise(q + vec2(0.5, 0.0)) - noise(q - vec2(0.5, 0.0)), noise(q + vec2(0.0, 0.5)) - noise(q - vec2(0.0, 0.5))) * (1.0 - smoothstep(0.3, 0.9, dot_ / long_));
}

// one of the photographs of the ground: its colour, and in w how much of it is seen here, less towards its edges
vec4 sheet(sampler2D from, vec2 at, float reach, float soft, vec2 dx, vec2 dy) {
  vec2 uv = at / reach * 0.5 + 0.5;
  vec2 edge = smoothstep(vec2(0.0), vec2(soft), uv) * (1.0 - smoothstep(vec2(1.0 - soft), vec2(1.0), uv));
  return vec4(textureGrad(from, uv, dx / reach * 0.5, dy / reach * 0.5).rgb, edge.x * edge.y);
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
  if (uHas.z > 0.5 && uHigh > 0.0) {
    float c = textureGrad(uCloud, uv, dx, dy).r;
    c = mix(c, clamp(c * (0.35 + 1.3 * rough(km * 0.06 + 3.0)) , 0.0, 1.0), closer);
    cloud = smoothstep(0.08, 0.85, c) * uHigh;
  }
  // round the pad photographs, one inside the other, and in the middle our own map of the pad
  vec3 m = uFromPad + uPad * way * far * 1000.0;
  vec2 dmx = dFdx(m.xz);
  vec2 dmy = dFdy(m.xz);
  float dot_ = max(length(dmx), length(dmy));
  if (far > 0.0 && m.y > -1e6) {
    vec2 p = m.xz + uPadAt;
    vec4 one = vec4(0.0);
    if (uGround.x > 0.0) {
      one = sheet(uRegion, p, 6e5, 0.16, dmx, dmy);
      colour = mix(colour, one.rgb, one.w * uGround.x);
      float seen = one.w * uGround.x;
      one = sheet(uCoast, p, 6e4, 0.12, dmx, dmy);
      colour = mix(colour, one.rgb, one.w * uGround.x);
      one = sheet(uSite, p, ${SITE_REACH.toFixed(1)}, 0.08, dmx, dmy);
      colour = mix(colour, one.rgb, one.w * uGround.x);
      // water is the only thing in them that is bluer than it is red
      wet = mix(wet, smoothstep(0.0, 0.05, colour.b - colour.r), seen);
    }
    float pad = 0.0;
    if (uGround.y > 0.0) {
      one = sheet(uNear, m.xz, ${NEAR_REACH.toFixed(1)}, 0.12, dmx, dmy);
      pad = one.w * uGround.y;
      colour = mix(colour, one.rgb, pad);
      wet = mix(wet, smoothstep(0.0, 0.05, one.b - one.r), pad);
    }
    // closer than their dots the ground gets a grain of its own
    float fine = (1.0 - smoothstep(12.0, 60.0, dot_)) * max(uGround.x, pad);
    if (fine > 0.0) {
      float grain = 0.55 * rough(p * 0.011) + 0.45 * rough(p * 0.09 + 7.0);
      grain += (1.0 - smoothstep(0.3, 3.0, dot_)) * 0.35 * (rough(m.xz * 1.3) - 0.5);
      colour *= mix(1.0, mix(0.72 + 0.56 * grain, 0.94 + 0.12 * grain, wet), fine);
    }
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
  float rimWidth = max(fwidth(hit) * uGroundFade, 1e-9);
  float ground = b < 0.0 && hit > 0.0 ? uOver / (-b + sqrt(hit)) : -1.0;
  float topOver = uOver - TOP * (2.0 * R + TOP);
  float topHit = b * b - topOver;
  if (uOrbit == 0.0 && ground < 0.0) discard;
  float opacity = uOrbit;
#ifndef ROUND
  if (ground >= 0.0) opacity = 1.0;
  if (ground >= 0.0 && uGroundFade > 0.0) {
    // The local cloud sheet ends 24 km along the ray, whatever the eye's height.
    float distant = smoothstep(18.0, 24.0, ground / stretch);
    opacity = mix(uOrbit, 1.0 - uGroundFade * distant, smoothstep(0.0, rimWidth, hit));
  }
#endif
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

  float puff = 0.0;
  float puffAt = -1.0;
  vec3 puffLight = vec3(0.0);
#ifndef ROUND
  if (uLow > 0.0) {
    const float LAYER = 2.2;
    float over = uOver - LAYER * (2.0 * R + LAYER);
    float inside = b * b - over;
    // from above the near side of the layer, from below the far one
    if (inside > 0.0 && (over < 0.0 || b < 0.0)) puffAt = over > 0.0 ? over / (-b + sqrt(inside)) : b < 0.0 ? sqrt(inside) - b : -over / (b + sqrt(inside));
    if (ground >= 0.0 && puffAt > ground) puffAt = -1.0;
    vec2 at = (uFromLow + uLowTurn * seen * (max(puffAt, 0.0) / stretch) * 1000.0).xz * 0.001;
    // too far off to tell one from the next: an even veil
    float apart = 1.0 - smoothstep(0.25, 1.6, max(length(dFdx(at)), length(dFdy(at))));
    if (puffAt > 0.0 && (!uWeather || ground >= 0.0)) {
      float thick = mix(0.16, puffs(at), apart);
      vec3 toSun = uLowTurn * (uSun * uEarth);
      float behind = puffs(at + toSun.xz * 0.32);
      float sine = (sunEye + puffAt * sunWay) / (R + LAYER);
      // the layer has no thickness to fly through: it opens where the eye comes to it
      puff = thick * 0.86 * uLow * smoothstep(0.1, 1.3, puffAt) * (1.0 - smoothstep(120.0, 260.0, puffAt));
      float direct = smoothstep(uWeather ? -0.2 : -0.02, 0.25, sine);
      puffLight = (sunThrough(LAYER, sine) * mix(1.0, 0.42, behind * thick) * direct * 0.8 + vec3(0.09, 0.13, 0.2) * smoothstep(-0.12, 0.35, sine)) * 1.08 / 3.14159;
    }
  }
#endif

  if (ground >= 0.0) {
    vec3 on = uEye + round * ground;
    vec3 ball = normalize(on);
    vec3 up = normalize(vec3(ball.xy, ball.z * 1.0033640898));
    float wet;
    float cloud;
    vec3 base = land(on, up, seen, ground / stretch, wet, cloud);
    float high = dot(ball, uSun);
    vec3 sun = sunThrough(0.0, high) * uLight;
#ifndef ROUND
    if (uLow > 0.0 && high > 0.08) {
      vec3 toSun = uLowTurn * (uSun * uEarth);
      vec2 at = (uFromLow + uLowTurn * seen * (ground / stretch) * 1000.0).xz * 0.001 + toSun.xz / max(toSun.y, 0.08) * 2.2;
      float apart = 1.0 - smoothstep(0.25, 1.6, max(length(dFdx(at)), length(dFdy(at))));
      sun *= 1.0 - 0.5 * uOrbit * uLow * mix(0.16, puffs(at), apart) * (1.0 - smoothstep(60.0, 200.0, ground));
    }
#endif
    vec3 sky = uLight * vec3(0.05, 0.09, 0.17) * smoothstep(-0.12, 0.35, high);
    // the sea: dark, with the sky in it at a low angle and the Sun on its waves
    float bare = wet * (1.0 - cloud);
    vec3 face = up;
    float crest = 0.0;
    vec2 blaze = vec2(0.0);
#ifndef ROUND
    if (bare > 0.0 && ground < 60.0) {
      vec2 p = (uFromLow + uLowTurn * seen * (ground / stretch) * 1000.0).xz;
      float dot_ = max(length(dFdx(p)), length(dFdy(p)));
      vec2 slope = 0.07 * swell(p, 52.0, dot_, uTime * 0.06) + 0.13 * swell(p, 12.0, dot_, uTime * 0.16);
#ifndef LIGHT
      slope += 0.16 * swell(p, 2.7, dot_, uTime * 0.4);
#endif
      face = normalize(up - uEarth * (vec3(slope.x, 0.0, slope.y) * uLowTurn));
      vec2 q = vec2(0.8 * p.x + 0.6 * p.y, 0.8 * p.y - 0.6 * p.x);
      crest = smoothstep(0.34, 0.62, noise(q * vec2(0.05, 0.13) + uTime * 0.05) * rough(q * vec2(0.35, 0.8) - uTime * 0.1)) * (1.0 - smoothstep(0.5, 3.0, dot_)) * bare * 0.35;
      if (uBlaze.w > 0.0) {
        vec3 to = vec3(uBlaze.x - p.x, uBlaze.y, uBlaze.z - p.y);
        float off = dot(to, to) + 30.0;
        vec3 wave = normalize(vec3(-slope.x, 1.0, -slope.y));
        vec3 from = to / sqrt(off);
        blaze = uBlaze.w / off * vec2(max(dot(from, wave), 0.0), pow(max(dot(normalize(from - uLowTurn * seen), wave), 0.0), mix(70.0, 14.0, smoothstep(0.4, 5.0, dot_))));
      }
      p -= uSpot;
      float far = length(p);
      if (uFoam.y > 0.0 && far < uFoam.x * 1.6) {
        float torn = rough(p * 0.055 + uTime * 0.02);
        float reach = far / uFoam.x + (torn - 0.5) * 0.35;
        float lace = smoothstep(0.32, 0.62, rough(p * 0.16 - uTime * 0.05));
        crest = max(crest, uFoam.y * bare * (smoothstep(1.0, 0.25, reach) * mix(lace, 1.0, smoothstep(0.7, 0.1, reach)) + 0.7 * lace * exp(-pow((reach - 1.0) * 6.0, 2.0))));
      }
      if (dot(uHull, uHull) > 0.0 && far < 70.0) {
        // the water breaks along the hull, ${HULL[0] * 2} m by ${HULL[1] * 2} m at the waterline
        vec2 at = abs(vec2(dot(p, uHull), dot(p, vec2(-uHull.y, uHull.x)))) - vec2(${HULL[0].toFixed(2)}, ${HULL[1].toFixed(2)});
        float off = length(max(at, 0.0)) + 2.6 * (noise(p * 0.5 + uTime * 0.25) - 0.5);
        crest = max(crest, bare * 0.85 * (1.0 - smoothstep(0.3, 2.4, off)));
      }
    }
#endif
    float view = max(dot(-round, face), 0.0);
    float mirror = 0.02 + 0.98 * pow(1.0 - view, 5.0);
    vec3 half_ = normalize(uSun - round);
    float glint = pow(max(dot(half_, face), 0.0), mix(90.0, 260.0, smoothstep(0.0, 40.0, ground)));
    vec3 lit = base * (sun * max(high, 0.0) + sky) / 3.14159;
    lit = mix(lit, base * 0.55 * (sun * max(high, 0.0) + sky) / 3.14159 + min(mirror, 0.4) * uLight * mix(vec3(0.075, 0.115, 0.17), vec3(0.035, 0.07, 0.13), sqrt(max(dot(reflect(round, face), up), 0.0))) * smoothstep(-0.1, 0.25, high) + sun * glint * (0.25 + 3.0 * mirror) * mix(1.0, 0.3, smoothstep(1500.0, 9000.0, ground)) * step(0.0, high), bare);
    lit += vec3(1.0, 0.5, 0.2) * bare * (0.012 * blaze.x + (0.05 + mirror) * blaze.y);
    lit = mix(lit, vec3(0.6, 0.66, 0.69) * (sun * max(high, 0.0) + sky + vec3(1.0, 0.5, 0.2) * blaze.x) / 3.14159, min(crest, 0.92));
    lit = mix(lit, vec3(0.86) * (sun * max(high * 0.85 + 0.1, 0.0) + sky * 1.4) / 3.14159, cloud);
    float night = max(uMoon, 1.0 - smoothstep(-0.14, 0.02, high));
    // the sea at night has a little of the sky in it, more the flatter one looks: it can be told from the sky
    lit += uLight * mix(vec3(0.0024, 0.0038, 0.006), vec3(0.0125, 0.019, 0.029), sqrt(mirror)) * bare * smoothstep(0.12, -0.08, high);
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
  if (uOrbit > 0.0 && end > start) {
    vec3 gained = vec3(0.0);
    vec3 last = vec3(0.0);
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
      vec3 glow = here / max(lost, vec3(1e-7));
      last = glow;
      float until = t + 0.5 * long_;
      if (puff > 0.0 && puffAt >= until - long_ && puffAt < until) {
        vec3 first = exp(-lost * (puffAt - until + long_));
        gained += through * (glow * (1.0 - first) + first * puffLight * puff);
        through *= first * (1.0 - puff);
        part = exp(-lost * (until - puffAt));
      }
      gained += through * glow * (1.0 - part);
      through *= part;
    }
    // the horizon from low down runs soft into the air behind it, not in steps of a pixel
    float rim = ground >= 0.0 && uOver < 40000.0 ? clamp(hit / max(1.5 * fwidth(hit), 1e-9), 0.0, 1.0) : 1.0;
    // The dome already supplies the rest of the sky wherever the ground fades out.
    vec3 scattered = mix(last * uLight, colour, rim) * through + gained * uLight;
    colour = mix(colour, scattered, uOrbit / max(uOrbit, opacity));
  }
  if (ground < 0.0 && uDisc > 0.0) {
    float off = acos(clamp(sunWay, -1.0, 1.0));
    float disc = 1.0 - smoothstep(0.0046, 0.0056, off);
    float bloom = 0.012 / (1.0 + pow(off / 0.012, 2.0)) + 0.0016 / (1.0 + pow(off / 0.07, 2.0));
    colour += through * uLight * (disc * 60.0 + bloom * 9.0 * uDisc);
  }
  // a little light from the stars and a faint band where the air ends, so that a hull at night still shows its shape: in the reflections, and low down in the sky itself
  vec3 least = uLeast * vec3(0.7, 0.85, 1.15) * (0.3 + 1.6 * exp(-pow((seen.y - 0.05) * 4.5, 2.0)));
#ifndef ROUND
  least *= vec3(0.55, 0.85, 1.4) * (ground < 0.0 ? 1.0 : 0.5);
#endif
  colour += least;
  gl_FragColor = vec4(colour, opacity);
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
    uPadAt: { value: new Vector2() },
    uGround: { value: new Vector2(0, 0) },
    uNear: { value: blank(120, 110, 90) as Texture },
    uSite: { value: blank(120, 110, 90) as Texture },
    uCoast: { value: blank(120, 110, 90) as Texture },
    uRegion: { value: blank(120, 110, 90) as Texture },
    uFromLow: { value: new Vector3() },
    uLowTurn: { value: new Matrix3() },
    uLow: { value: 0 },
    uOrbit: { value: 1 },
    uWeather: { value: false },
    uMoon: { value: 0 },
    uGroundFade: { value: 0 },
    uTime: { value: 0 },
    uSpot: { value: new Vector2() },
    uFoam: { value: new Vector2() },
    uBlaze: { value: new Vector4() },
    uHull: { value: new Vector2() },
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
    const material = new ShaderMaterial({ ...common, uniforms: this.uniforms, defines: { STEPS: light ? 9 : 16, ...(light && { LIGHT: "" }) } });
    this.screen = new Mesh(shape, material);
    this.screen.frustumCulled = false;
    this.screen.renderOrder = -10;
    this.round = new ShaderMaterial({ ...common, uniforms: { ...this.uniforms, uDisc: { value: 0 }, uLeast: { value: 0.11 } }, defines: { STEPS: 8, ROUND: "" }, side: 1, toneMapped: false });
  }

  /** Swaps a picture in, and lets the one it takes the place of go. */
  picture(name: "uDay" | "uNight" | "uCloud" | "uNear" | "uSite" | "uCoast" | "uRegion", texture: Texture): void {
    this.uniforms[name].value.dispose();
    this.uniforms[name].value = texture;
    if (name === "uDay") this.uniforms.uHas.value.x = 1;
    if (name === "uNight") this.uniforms.uHas.value.y = 1;
    if (name === "uCloud") this.uniforms.uHas.value.z = 1;
  }

  dispose(): void {
    for (const name of ["uAir", "uDay", "uNight", "uCloud", "uNear", "uSite", "uCoast", "uRegion"] as const) this.uniforms[name].value.dispose();
    this.screen.geometry.dispose();
    this.screen.material.dispose();
    this.round.dispose();
  }
}
