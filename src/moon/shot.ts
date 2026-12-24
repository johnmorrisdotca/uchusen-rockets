// The camera of the landing on the Moon. It stays behind the craft and looks the way that it flies, so that left on the picture is always the same left; it rises where the craft comes over the place to land, and comes down with it. Pure.
import type { Vec3 } from "../physics/vector.ts";
import type { Shot } from "../replay/cameras.ts";
import { ease, mix, RAD } from "../replay/place.ts";
import type { Sides } from "../land/judge.ts";

/** What a picture is made from. */
export interface Behind {
  /** The middle of the craft, metres from the place to land, and how far it still has to go down. */
  at: Vec3;
  gap: number;
  sides: Sides;
  aspect: number;
  /** How much of the picture lies under words or controls, at its top and at its lower end, 0 to 1, and how far the craft is moved to the left, as a part of its width. */
  covered: readonly [top: number, foot: number];
  aside: number;
  /** How much farther off the camera stands than for a whole craft. */
  far: number;
  heightAt: (east: number, south: number) => number;
}

const FAR = 34;
/** The least and the most that the picture is high, degrees. */
const [CLOSE, WIDE] = [40, 66];

/** Where the camera stands, in metres from the middle of the craft. */
export function shotBehind({ at, gap, sides: { away, right }, aspect, covered: [top, foot], aside, far, heightAt }: Behind): Shot {
  const flat = Math.hypot(at[0], at[2]);
  // over the place to land it looks down on it, past the craft
  const steep = mix(mix(23, 40, ease(420, 90, flat) * ease(8, 45, gap)), 17, ease(12, 0, gap)) * RAD;
  const off = FAR * far * (aspect < 0.8 ? 1.3 : 1) * (1 + (top + foot) * 0.3);
  const [back, up] = [off * Math.cos(steep), off * Math.sin(steep)];
  const eye: Vec3 = [-away[0] * back, up, -away[1] * back];
  const floor = heightAt(at[0] + eye[0], at[2] + eye[2]) - at[1] + 2;
  const high = Math.max(eye[1], floor);
  /** How far under level the eye sees something ahead of it, degrees. */
  const under = (ahead: number, down: number): number => Math.atan2(down, ahead) / RAD;
  const ahead = Math.max(1, back - at[0] * away[0] - at[2] * away[1]);
  const craft = under(back, high);
  const place = under(ahead, high + at[1]);
  const below = under(back, high + gap + 3);
  const [from, to] = [Math.min(craft - 9, Math.max(place - 7, craft - 24)), Math.min(craft + 24, Math.max(craft + 8, Math.min(below, craft + 16), Math.min(place, craft + 20)))];
  const seen = Math.max(0.3, 1 - top - foot);
  const fov = Math.min(WIDE, Math.max(CLOSE, (to - from) / seen));
  const middle = (from + to) / 2 - (foot - top) * 0.5 * fov * -1;
  const [ways, down] = [Math.cos(middle * RAD), Math.sin(middle * RAD)];
  const turn = 2 * aside * Math.tan((fov / 2) * RAD) * aspect;
  return { eye: [eye[0], high, eye[2]], look: [eye[0] + (away[0] * ways + right[0] * turn) * off, high - down * off, eye[2] + (away[1] * ways + right[1] * turn) * off], up: [0, 1, 0], fov };
}
