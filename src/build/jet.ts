// A Boeing 747-400 standing on its gear, for the lineup: this package's own drawing, in white with a plain stripe, with no airline's name or mark. Drawn in metres from points in three dimensions and seen from its left side, nose left, turned a
// little towards us so all four engines and both wings show. Heights are true; lengths along the body are foreshortened by that turn. Pure.
//
// Sizes: Boeing, 747-400 Airplane Characteristics for Airport Planning, D6-58326-1 Rev F (December 2024), sections 2.2.1 and 2.3.1:
// https://www.boeing.com/content/dam/boeing/v2/airports/acaps/747-400_Rev_F.pdf
// Length 70.67 m, span 64.44 m, tail to 19.4 m (18.80 to 19.51 m with the load), body 6.50 m wide, tailplane span 22.17 m, engines 11.68 and 21 m out with their fronts 23.01 and 32.16 m aft of the nose, GE engines 2.84 m across,
// nose gear 7.75 m aft of the nose and 25.60 m ahead of the main gear. The curves between those points are our own, by eye.

const TURN = (23 * Math.PI) / 180;
const COS = Math.cos(TURN);
const SIN = Math.sin(TURN);

const WHITE = "#eef1f4";
/** The wings are grey, as on the aeroplane, so that they stand out from the white body. */
const WING = "#bac4cf";
const SHADE = "#aab5c1";
const EDGE = "#56616d";
const DARK = "#27303a";
const STRIPE = "#3f6fa6";

/** A point: metres aft of the nose, above the ground and towards us from the centre line. */
type Point = readonly [number, number, number?];

/**
 * The drawing, in metres: the ground at 0 and the middle of its width at x 0, `left` and `right` being how far it reaches from there.
 */
export function jetDrawing(): { svg: string; left: number; right: number } {
  let min = 0;
  let max = 0;
  const across = (x: number, z: number): number => {
    const u = x * COS + z * SIN;
    min = Math.min(min, u);
    max = Math.max(max, u);
    return u;
  };
  const n = (v: number): string => String(Math.round(v * 100) / 100);
  const at = ([x, y, z = 0]: Point): string => `${n(across(x, z))} ${n(-y)}`;
  /** A path from its first point: each later entry is a point to draw straight to, or a control point and the point to curve to. */
  const d = (first: Point, ...rest: (Point | readonly [Point, Point])[]): string =>
    `M${at(first)}${rest.map((step) => (typeof step[0] === "number" ? `L${at(step as Point)}` : `Q${at(step[0] as Point)} ${at(step[1] as Point)}`)).join("")}`;
  const solid = (path: string, fill: string): string => `<path d="${path}Z" fill="${fill}" stroke="${EDGE}" stroke-width=".8" vector-effect="non-scaling-stroke"/>`;
  const stroke = (path: string, colour: string, width: number, dash = ""): string => `<path d="${path}" fill="none" stroke="${colour}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;

  const wheel = (x: number, z: number): string => `<circle cx="${n(across(x, z))}" cy="-0.62" r="0.62" fill="${DARK}"/><circle cx="${n(across(x, z))}" cy="-0.62" r="0.22" fill="${SHADE}"/>`;
  /** A leg with its wheels: two axles for a main truck, one for the nose. */
  const gear = (x: number, z: number, top: number, axles: readonly number[]): string =>
    stroke(d([x, 0.62, z], [x, top, z]), EDGE, 0.45) + stroke(d([x + axles[0]!, 0.62, z], [x + axles[axles.length - 1]!, 0.62, z]), EDGE, 0.35) + axles.map((off) => wheel(x + off, z)).join("");

  // the wing: how far aft its leading edge is and how high it lies at a distance out from the centre line
  const out = (z: number): number => (Math.abs(z) - 3.25) / (32.2 - 3.25);
  const lead = (z: number): number => 20 + 26.5 * out(z);
  const rise = (z: number): number => 4.3 + 1.4 * out(z);
  const wing = (side: 1 | -1, fill: string): string => {
    const z = (v: number): number => v * side;
    // the three pointed fairings that carry the flaps, under the trailing edge
    const fairings = [8.5, 16, 24].map((v) => {
      const aft = v < 12 ? 36.9 : 38 + ((v - 12) / 20.2) * 12.6;
      const y = rise(v) - 0.75;
      return solid(d([aft - 4.2, y + 0.25, z(v)], [[aft - 1.5, y - 0.7, z(v)], [aft + 1.7, y - 0.05, z(v)]], [[aft - 1.2, y + 0.45, z(v)], [aft - 4.2, y + 0.25, z(v)]]), SHADE);
    }).join("");
    const blade = solid(d([20, 4.95, z(3.25)], [lead(11.68), rise(11.68) + 0.55, z(11.68)], [46.5, 5.85, z(32.2)], [50.6, 5.55, z(32.2)], [38.2, rise(12) - 0.45, z(12)], [36.6, 3.25, z(3.25)]), fill);
    return fairings + blade + stroke(d([21.5, 4.75, z(3.25)], [lead(11.68) + 1.2, rise(11.68) + 0.4, z(11.68)], [47.2, 5.75, z(32.2)]), WHITE, 0.3);
  };
  const winglet = (side: 1 | -1, fill: string): string => solid(d([46.5, 5.85, 32.2 * side], [50.15, 7.3, 32.95 * side], [51.1, 7.25, 32.95 * side], [50.6, 5.55, 32.2 * side]), fill);
  const engine = (x: number, y: number, z: number, fill: string): string => {
    const wingAt = lead(z);
    const pylon = solid(d([x + 1.3, y + 1.3, z], [wingAt + 1, rise(z) + 0.15, z], [wingAt + 4.2, rise(z) - 0.35, z], [x + 4.8, y + 0.5, z]), SHADE);
    const nozzle = solid(d([x + 3.5, y + 0.95, z], [x + 5.1, y + 0.68, z], [x + 5.1, y - 0.68, z], [x + 3.5, y - 0.95, z]), "#7d8793") + solid(d([x + 5.1, y + 0.42, z], [x + 6.1, y, z], [x + 5.1, y - 0.42, z]), DARK);
    const cowl = solid(d([x, y + 1.3, z], [[x + 1.3, y + 1.62, z], [x + 3.9, y + 1.12, z]], [x + 3.9, y - 1.12, z], [[x + 1.3, y - 1.62, z], [x, y - 1.3, z]]), fill);
    // the turn shows the mouth of each engine
    const mouth = `<ellipse cx="${n(across(x, z))}" cy="${n(-y)}" rx="0.62" ry="1.3" fill="${DARK}" stroke="#dfe4ea" stroke-width="0.26"/><circle cx="${n(across(x + 0.05, z))}" cy="${n(-y)}" r="0.22" fill="${SHADE}"/>`;
    return pylon + nozzle + cowl + mouth;
  };
  const tailplane = (side: 1 | -1, fill: string): string => solid(d([57.5, 8.15, side], [66.6, 8.95, 11.08 * side], [69.85, 8.95, 11.08 * side], [65.8, 7.5, side]), fill);

  const far = tailplane(-1, SHADE) + wing(-1, SHADE) + winglet(-1, "#96a2af") + engine(23.01, 2.25, -11.68, "#bcc5cf") + engine(32.16, 2.95, -21, "#bcc5cf") + gear(31.8, -5.5, 3, [-0.73, 0.73]) + gear(34.9, -1.9, 3, [-0.73, 0.73]);
  const fin =
    solid(d([47.5, 8.95], [[52.5, 9.2], [54.5, 10.9]], [65.9, 19.4], [70.67, 19.4], [66.9, 8.8]), WHITE) +
    stroke(d([68.7, 18.5], [64.2, 9.4]), SHADE, 0.3);
  // the body, with the upper deck's hump from the cockpit to ahead of the wing
  const body = solid(
    d(
      [0, 5.2],
      [[0.1, 6.6], [1.5, 7.5]],
      [[2.4, 8], [3.2, 8.45]],
      [[5.4, 10.15], [10, 10.23]],
      [21, 10.23],
      [[25, 10.2], [28, 9.55]],
      [[30, 9.1], [33, 9.1]],
      [58, 9.1],
      [[64, 9.05], [68.6, 8.75]],
      [68.65, 8.3],
      [[62, 6.4], [54, 4.45]],
      [[48, 2.95], [40, 2.75]],
      [[37, 2.1], [30, 2.1]],
      [[24, 2.15], [21, 2.75]],
      [[10, 2.75], [6, 3]],
      [[0.3, 3.7], [0, 5.2]],
    ),
    WHITE,
  );
  const dress =
    stroke(d([0.45, 5.55], [57, 5.55]), STRIPE, 0.75) +
    stroke(d([6.5, 6.55], [56, 6.55]), DARK, 0.55, "0.34 0.42") +
    stroke(d([9.5, 8.9], [22.5, 8.9]), DARK, 0.5, "0.34 0.42") +
    solid(d([2.7, 8.05], [[3.6, 8.85], [4.7, 9.15]], [5.5, 9.1], [5, 8.35]), DARK) +
    [7.8, 17.6, 28.8, 43.2, 55].map((x) => stroke(d([x, 5], [x, 7.2], [x + 1.05, 7.2], [x + 1.05, 5], [x, 5]), EDGE, 0.1)).join("");
  const near =
    gear(7.75, 0, 3.1, [0]) +
    gear(31.8, 5.5, 3.4, [-0.73, 0.73]) +
    gear(34.9, 1.9, 2.4, [-0.73, 0.73]) +
    wing(1, WING) +
    engine(23.01, 2.25, 11.68, "#dde2e8") +
    engine(32.16, 2.95, 21, "#dde2e8") +
    tailplane(1, WHITE) +
    winglet(1, SHADE);

  const mid = (min + max) / 2;
  return { svg: `<g transform="translate(${n(-mid)} 0)" stroke-linejoin="round" stroke-linecap="butt">${far}${fin}${body}${dress}${near}</g>`, left: mid - min, right: max - mid };
}
