// How much of the Sun's light comes through the air, by height and by how high the Sun stands: a small table for the sky's shader and for the light on the craft. The air's scattering is the usual clear-sky set (Hillaire 2020, "A Scalable and Production Ready Sky and Atmosphere Rendering Technique"), per kilometre. Pure.

export const RAYLEIGH = [5.802e-3, 13.558e-3, 33.1e-3] as const;
export const RAYLEIGH_KM = 8;
export const MIE = 3.996e-3;
const MIE_LOST = 4.44e-3;
export const MIE_KM = 1.2;
const OZONE = [0.65e-3, 1.881e-3, 0.085e-3] as const;
/** The air is taken to end here, kilometres up. */
export const AIR_KM = 100;
export const EARTH_KM = 6378.137;

export const TABLE_HEIGHTS = 48;
export const TABLE_ANGLES = 128;

/** Light left, 0 to 1 for red, green and blue, of the Sun seen from a height (km) with the sine of its angle above the level. 0 when the Earth is in the way. */
export function throughAir(height: number, sine: number): [number, number, number] {
  const r = EARTH_KM + Math.max(0, height);
  const b = r * sine;
  const ground = b * b - (r * r - EARTH_KM * EARTH_KM);
  if (sine < 0 && ground > 0) return [0, 0, 0];
  const top = b * b - (r * r - (EARTH_KM + AIR_KM) ** 2);
  const far = top > 0 ? -b + Math.sqrt(top) : 0;
  if (far <= 0) return [1, 1, 1];
  const near = Math.max(0, -b - Math.sqrt(top));
  let [rayleigh, mie, ozone] = [0, 0, 0];
  const steps = 40;
  const long = (far - near) / steps;
  for (let i = 0; i < steps; i++) {
    const t = near + (i + 0.5) * long;
    const h = Math.max(0, Math.sqrt(r * r + 2 * b * t + t * t) - EARTH_KM);
    rayleigh += Math.exp(-h / RAYLEIGH_KM) * long;
    mie += Math.exp(-h / MIE_KM) * long;
    ozone += Math.max(0, 1 - Math.abs(h - 25) / 15) * long;
  }
  return [0, 1, 2].map((k) => Math.exp(-(RAYLEIGH[k]! * rayleigh + MIE_LOST * mie + OZONE[k]! * ozone))) as [number, number, number];
}

/** The sine of the horizon's angle below the level, from a height. */
const horizon = (height: number): number => -Math.sqrt(Math.max(0, 1 - (EARTH_KM / (EARTH_KM + height)) ** 2));

/** The table: across it the Sun's sine from the horizon up, up it the height, both closer together where the light changes fast. Four numbers a place, 0 to 1. */
export function airTable(): Float32Array {
  const out = new Float32Array(TABLE_ANGLES * TABLE_HEIGHTS * 4);
  for (let j = 0; j < TABLE_HEIGHTS; j++) {
    const height = AIR_KM * ((j + 0.5) / TABLE_HEIGHTS) ** 2;
    const least = horizon(height);
    for (let i = 0; i < TABLE_ANGLES; i++) {
      const sine = least + (1 - least) * ((i + 0.5) / TABLE_ANGLES) ** 2;
      out.set([...throughAir(height, sine), 1], (j * TABLE_ANGLES + i) * 4);
    }
  }
  return out;
}

/** How dark the sky is for stars, 0 to 1: the Sun must be well down, or the air almost gone. */
export function darkness(height: number, sine: number): number {
  const night = Math.min(1, Math.max(0, (-sine - Math.sqrt(Math.max(0, 1 - (EARTH_KM / (EARTH_KM + height)) ** 2)) * 0.6 - 0.05) / 0.16));
  const space = Math.min(1, Math.max(0, (height - 45) / 45));
  return Math.max(night, space);
}

/** What the air between the eye and something does to its picture: how much of its light comes through, and the light the air adds. Heights and lengths are kilometres; `up` is the sine of the way's angle above the level, `sun` the Sun's, `towards` the cosine between the two. */
export function hazeBetween(height: number, up: number, long: number, sun: number, towards: number): { through: [number, number, number]; added: [number, number, number] } {
  const through: [number, number, number] = [1, 1, 1];
  const added: [number, number, number] = [0, 0, 0];
  const steps = 10;
  const r = EARTH_KM + Math.max(0, height);
  const ray = 0.0596831 * (1 + towards * towards);
  const g = 0.78;
  const haze = (0.1193662 * (1 - g * g) * (1 + towards * towards)) / ((2 + g * g) * Math.max(1e-4, 1 + g * g - 2 * g * towards) ** 1.5);
  for (let i = 0; i < steps; i++) {
    const t = ((i + 0.5) / steps) * long;
    const h = Math.max(0, Math.sqrt(r * r + 2 * r * up * t + t * t) - EARTH_KM);
    if (h > AIR_KM) continue;
    const [rayleigh, mie] = [Math.exp(-h / RAYLEIGH_KM), Math.exp(-h / MIE_KM)];
    const light = throughAir(h, sun);
    for (let k = 0; k < 3; k++) {
      const lost = RAYLEIGH[k]! * rayleigh + MIE_LOST * mie + 1e-9;
      const part = Math.exp((-lost * long) / steps);
      added[k]! += (through[k]! * (light[k]! * (RAYLEIGH[k]! * rayleigh * ray + MIE * mie * haze) + RAYLEIGH[k]! * rayleigh * 0.055 * Math.min(1, Math.max(0, (sun + 0.16) / 0.46))) * (1 - part)) / lost;
      through[k]! *= part;
    }
  }
  return { through, added };
}
