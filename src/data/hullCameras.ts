// Places on the hull for a camera that rides the whole flight, for every launch vehicle, orbiter and lander. A camera is "known" where a source shows or tells of one on that part looking that way, and
// "chosen" where this package picked the place. No source gives a camera's place in metres: the metres, the angles and the angles of view are this package's own, read off its models, unless a note says otherwise.
import type { Vec3 } from "../framing.ts";
import type { SourceId } from "./sources.ts";

/**
 * A camera on the hull of a rocket: which part it is fixed to, where it stands, where it looks, and whether a real one is known there.
 *
 * @example
 * ```ts
 * import { type HullCamera, hullCameras } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const known = (camera: HullCamera): boolean => camera.basis === "known";
 * console.log(hullCameras("falcon-9", "block-5").filter(known).map(({ name }) => name.en));
 * ```
 */
export interface HullCamera {
  id: string;
  name: { en: string; ja: string };
  /** The slot of the part it is fixed to. */
  slot: string;
  /** Where it stands: metres above the part's own foot, degrees round from the front (+Z) toward +X, the hull's radius there, and how far off that skin it is. Under a skirt `off` is below 0. */
  place: { height: number; angle: number; skin: number; off: number };
  /** Where it looks, in degrees: `pitch` is 90 to the nose and -90 to the tail; `turn` is 0 straight out from the hull, 90 round it the way `angle` grows and 180 in to it. */
  look: { pitch: number; turn: number };
  /** The angle of view from the bottom of the picture to its top, in degrees. */
  fov: number;
  /** What is up in the picture: away from the hull, for a view along it, or the nose. */
  up: "out" | "nose";
  /** Nothing of the craft is in its picture, or hardly anything: it shows only what is round the craft, such as the ground or the sky. */
  away?: true;
  basis: "known" | "chosen";
  /** For a known one, where it is told of, and what is told there. */
  sources?: readonly SourceId[];
  fact?: { en: string; ja: string };
}

const SLOTS: Readonly<Record<string, readonly [en: string, ja: string]>> = {
  ascent: ["Ascent stage", "上昇段"],
  booster: ["Super Heavy", "ブースター"],
  centre: ["Centre core", "中央コア"],
  craft: ["Hull", "機体"],
  descent: ["Descent stage", "降下段"],
  fairing: ["Fairing", "フェアリング"],
  "first-stage": ["First stage", "第1段"],
  orbiter: ["Orbiter", "オービター"],
  "second-stage": ["Second stage", "第2段"],
  "service-module": ["Service module", "機械船"],
  ship: ["Ship", "宇宙船"],
  "side-left": ["Side booster 1", "ブースター1"],
  "side-right": ["Side booster 2", "ブースター2"],
  "srb-left": ["Left booster", "左ブースター"],
  "srb-right": ["Right booster", "右ブースター"],
  "third-stage": ["Third stage", "第3段"],
  "upper-stage": ["Upper stage", "上段"],
  vehicle: ["Hull", "機体"],
};

const WAYS = {
  down: { words: ["looking down", "下向き"], pitch: -87, turn: 180, up: "out" },
  up: { words: ["looking up", "上向き"], pitch: 87, turn: 180, up: "out" },
  out: { words: ["looking out", "外向き"], pitch: -18, turn: 74, up: "nose" },
} as const;

interface More {
  id?: string;
  name?: readonly [en: string, ja: string];
  pitch?: number;
  turn?: number;
  fov?: number;
  up?: HullCamera["up"];
  /** One that looks out is away from the craft unless this says otherwise. */
  away?: boolean;
  known?: { sources: readonly SourceId[]; en: string; ja: string } | false;
}

function camera(slot: string, way: keyof typeof WAYS, [height, angle, skin, off]: readonly [number, number, number, number], more: More = {}): HullCamera {
  const { words, pitch, turn, up } = WAYS[way];
  const [en, ja] = more.name ?? [`${SLOTS[slot][0]}, ${words[0]}`, `${SLOTS[slot][1]}・${words[1]}`];
  const { known } = more;
  return {
    id: more.id ?? `${slot}-${way}`,
    name: { en, ja },
    slot,
    place: { height: Math.round(height * 100) / 100, angle, skin, off },
    look: { pitch: more.pitch ?? pitch, turn: more.turn ?? turn },
    fov: more.fov ?? 74,
    up: more.up ?? up,
    ...((more.away ?? (way === "out" && more.turn === undefined)) ? { away: true as const } : {}),
    ...(known ? { basis: "known", sources: known.sources, fact: { en: known.en, ja: known.ja } } : { basis: "chosen" }),
  };
}

const RINGWATCHERS = ["ringwatchers-cameras"] as const;

/** Starship. `h` is the booster's height, `fin` is the place over a grid fin, `nose` is where the ship's nose starts, and `flap` is the forward flap's angle, its lower edge and its hinge's middle. */
function starship({ h, ring, fin, nose, flap, chine, seen, first }: { h: number; ring: boolean; fin: readonly [number, number, number, number]; nose: number; flap: readonly [angle: number, foot: number, hinge: number, skin: number]; chine: number; seen: boolean; first: boolean }): readonly HullCamera[] {
  const [az, foot, hinge, skin] = flap;
  return [
    camera("booster", "down", fin, {
      id: "grid-fin",
      name: ["Grid fin, looking down", "グリッドフィン・下向き"],
      known: seen && { sources: RINGWATCHERS, en: "A camera stands over a catch point and a grid fin on one side of the booster, much like the one on Falcon 9.", ja: "ブースターの片側で、アームが受け止める部分とグリッドフィンの上にカメラがあります。Falcon 9 のカメラとよく似ています。" },
    }),
    camera("booster", "up", [chine, 60, 4.8, 0.6], {
      id: "chine",
      name: ["Side cover, looking up", "側面カバー・上向き"],
      known: seen && !first && { sources: RINGWATCHERS, en: "The two long covers over the carbon dioxide bottles each carry a camera that looks up at the grid fins.", ja: "二酸化炭素のボンベをおおう 2 本の長い側面カバーに、グリッドフィンを見上げるカメラが 1 台ずつあります。" },
    }),
    camera("booster", "up", ring ? [h - 3.4, 20, 4.5, 1.1] : [h - 1.4, 20, 4.5, 1.1], ring ? { id: "hot-stage-ring", name: ["Booster's top ring, looking up", "ブースター上端のリング・上向き"] } : { id: "booster-top" }),
    camera("booster", "down", [3.4, 20, 4.5, 1.9], { id: "booster-engines", name: ["Booster engines", "ブースターのエンジン"], pitch: -62 }),
    camera("ship", "down", [foot - 0.3, az, 4.5, 0.9], {
      id: "forward-flap",
      name: ["Forward flap, looking down", "前方フラップ・下向き"],
      known: seen && { sources: RINGWATCHERS, en: "A camera under the left forward flap looks down the ship.", ja: "左の前方フラップの下に、宇宙船の下の方を見るカメラがあります。" },
    }),
    ...(["forward", "aft"] as const).map((which) =>
      camera("ship", "out", which === "forward" ? [hinge, az + 38, skin, 0.5] : [9.5, 128, 4.5, 0.6], {
        id: `${which}-flap-hinge`,
        name: which === "forward" ? ["Forward flap hinge", "前方フラップの付け根"] : ["Aft flap hinge", "後方フラップの付け根"],
        pitch: which === "forward" ? -8 : -38,
        turn: -78,
        known: seen && !first && { sources: RINGWATCHERS, en: "Since the fifth flight a camera watches the hinge of each of the four flaps.", ja: "5 回目の飛行からは、4 枚のフラップの付け根を、それぞれ 1 台のカメラが見ています。" },
      }),
    ),
    camera("ship", "out", [nose - 6, 150, 4.5, 0.4], {
      id: "ship-side",
      known: seen && !first && { sources: RINGWATCHERS, en: "Two cameras on the ship's side look out. Which side they are on is not told.", ja: "宇宙船の側面に、外を見るカメラが 2 台あります。どの側かは書かれていません。" },
    }),
    camera("ship", "out", [nose - 0.6, 214, 4.44, 0.7], { id: "payload-door", name: ["Cargo door", "貨物室の扉"], pitch: -26, turn: -98 }),
    camera("ship", "up", [0.25, 20, 4.5, -0.45], { id: "ship-engines", name: ["Ship's engines", "宇宙船のエンジン"], pitch: 8, up: "nose", fov: 90 }),
  ];
}

/** Falcon 9. `h` is the first stage's height, `joint` is where the second stage's tank begins above its own foot, and `top` is its height. */
function falcon9({ h, joint, top, fairing, seen, shroud }: { h: number; joint: number; top: number; fairing: number; seen: boolean; shroud: boolean }): readonly HullCamera[] {
  return [
    camera("first-stage", "down", [h - 1.6, 297, 1.85, 0.9], {
      known: seen && { sources: ["twz-falcon-9-camera", "wccftech-falcon-9-cameras"], en: "A camera on the outside of the first stage looks to the rear, all the way down to the landing.", ja: "第1段の外側のカメラが後ろを向き、着陸まで写します。" },
    }),
    camera("first-stage", "up", [12.5, 0, 1.85, 0.6]),
    camera("second-stage", "down", [joint + 1.6, 60, 1.85, 0.9], {
      id: "second-stage-engine",
      name: ["Second-stage engine", "第2段のエンジン"],
      pitch: -74,
      known: seen && { sources: ["digitaltrends-merlin-vacuum", "wccftech-merlin-vacuum"], en: "A camera on the second stage shows its engine burning. The real one is inside, by the engine; this one is outside so that it sees something before the stages part.", ja: "第2段のカメラが、燃焼中のエンジンを写します。本物は機体の内側、エンジンの近くにありますが、ここでは切りはなしの前にも外が見えるように、外側に置きました。" },
    }),
    camera("second-stage", "out", [top - 1, 150, 1.85, 0.35]),
    ...(fairing
      ? [camera("fairing", "down", [fairing * 0.62, 0, 2.63, 0.5], {
          known: shroud && { sources: ["sfn-falcon-9-fairing-camera"], en: "In 2015 a small camera rode on a half of the fairing and showed it turning over the Earth.", ja: "2015 年には、フェアリングの片方に小型カメラが取り付けられ、その片方が地球の上で回るようすを写しました。" },
        })]
      : []),
  ];
}

const SHUTTLE = ["nasa-shuttle-cameras"] as const;
const SLS = ["nasa-artemis-1-cameras"] as const;
const APOLLO_6 = ["nasa-apollo-6-cameras"] as const;

const ariane5 = (second: number): readonly HullCamera[] => [
  camera("first-stage", "down", [21.5, 25, 2.7, 0.7]),
  camera("first-stage", "up", [2.5, 25, 2.7, 0.7]),
  camera("second-stage", "down", [second, 25, 2.7, 0.6]),
  camera("second-stage", "out", [second, 0, 2.7, 0.4], { turn: 20, away: true }),
];

const ariane6 = (angle: number): readonly HullCamera[] => [
  camera("first-stage", "down", [45, angle, 2.7, 0.7], {
    name: SLOTS["upper-stage"].map((word, i) => (i ? `${word}・下向き` : `${word}, looking down`)) as [string, string],
    id: "upper-stage-down",
    known: { sources: ["esa-ariane-6-cameras"], en: "The rocket carries six cameras. One on the upper stage filmed the first flight from liftoff to orbit.", ja: "ロケットには 6 台のカメラがあります。上段の 1 台が、初飛行を打ち上げから軌道まで写しました。" },
  }),
  camera("first-stage", "up", [3, angle, 2.7, 0.7]),
  camera("first-stage", "out", [46, angle + 20, 2.7, 0.4], { id: "upper-stage-out", name: ["Upper stage, looking out", "上段・外向き"] }),
];

const falcon1 = (h: number, top: number): readonly HullCamera[] => [
  camera("first-stage", "down", [h - 1.2, 45, 0.85, 0.4]),
  camera("first-stage", "up", [2.6, 45, 0.85, 0.4]),
  camera("second-stage", "down", [top - 0.4, 45, 0.85, 0.35]),
  camera("second-stage", "out", [top - 0.4, 100, 0.85, 0.2]),
];

const h3: readonly HullCamera[] = [
  camera("first-stage", "down", [34, 0, 2.64, 0.7]),
  camera("first-stage", "up", [3, 0, 2.64, 0.7]),
  camera("second-stage", "down", [10.6, 0, 2.63, 0.7]),
  camera("second-stage", "out", [10.8, 50, 2.63, 0.4]),
];

const soyuz = (known: More["known"]): readonly HullCamera[] => [
  camera("first-stage", "down", [25, 0, 1.48, 0.6]),
  camera("first-stage", "up", [3.2, 0, 1.25, 0.9]),
  camera("third-stage", "down", [5.6, 0, 1.33, 0.5], { known }),
  camera("third-stage", "out", [6, 60, 1.33, 0.3]),
];

/** An orbiter's back is its -Z side. */
const orbiter = (slot: string, [bay, back]: readonly [number, number], [nose, front]: readonly [number, number]): readonly HullCamera[] => [
  camera(slot, "up", [bay, 180, back, 0.8], { name: ["Back, looking forward", "背中・前向き"], pitch: 88 }),
  camera(slot, "down", [nose, 180, front, 1.4], { name: ["Back, looking at the tail", "背中・後ろ向き"], pitch: -84 }),
];

const heavy: readonly HullCamera[] = [
  camera("centre", "down", [46.1, 20, 1.85, 0.8], {
    known: { sources: ["spacecom-falcon-heavy-cameras"], en: "One picture of the June 2019 launch comes from a camera on the centre core.", ja: "2019 年 6 月の打ち上げの画像の 1 枚は、中央コアのカメラのものです。" },
  }),
  ...(["side-left", "side-right"] as const).map((slot) =>
    camera(slot, "down", [42.6, 0, 1.8, 0.9], {
      known: { sources: ["wccftech-falcon-heavy-cameras", "spacecom-falcon-heavy-cameras"], en: "Each side booster carries a camera that shows it leaving the centre core.", ja: "左右のブースターに 1 台ずつカメラがあり、中央コアから離れるようすを写します。" },
    }),
  ),
  camera("centre", "up", [12.5, 0, 1.85, 0.6]),
  camera("centre", "down", [49.4, 60, 1.85, 0.8], { id: "upper-stage-down", name: ["Upper stage, looking down", "上段・下向き"] }),
  camera("centre", "out", [55, 0, 1.85, 0.35], { id: "upper-stage-out", name: ["Upper stage, looking out", "上段・外向き"] }),
];

const DRIVING = camera("craft", "out", [0.95, 11, 1, 0.05], {
  id: "driving",
  name: ["Driving camera", "運転用カメラ"],
  pitch: -16,
  turn: 0,
  away: true,
  known: { sources: ["rand-lunokhod"], en: "The crew on the Earth drove by the pictures of the television cameras at the front.", ja: "地球にいる操縦チームは、車体の前にあるテレビカメラの画像を見て運転しました。" },
});

/** The cameras of each rocket, or of one of its variants as `rocket/variant`, the most telling first. */
export const HULL_CAMERAS: Readonly<Record<string, readonly HullCamera[]>> = {
  "starship/v1-flight1": starship({ h: 69, ring: false, fin: [68.4, 270, 4.5, 1.2], nose: 35, flap: [90, 37.8, 40.6, 4.2], chine: 26, seen: true, first: true }),
  "starship/v1": starship({ h: 71, ring: true, fin: [68.6, 270, 4.5, 1.2], nose: 35, flap: [90, 37.8, 40.6, 4.2], chine: 26, seen: true, first: false }),
  "starship/v2": starship({ h: 71, ring: true, fin: [68.6, 270, 4.5, 1.2], nose: 36.5, flap: [110, 40.9, 43.6, 3.9], chine: 26, seen: true, first: false }),
  "starship/v3": starship({ h: 72.3, ring: true, fin: [70.1, 291, 4.5, 1.7], nose: 36.5, flap: [110, 40.9, 43.6, 3.9], chine: 27.6, seen: false, first: false }),
  "starship/v4": starship({ h: 81, ring: true, fin: [78.8, 291, 4.5, 1.7], nose: 45.4, flap: [110, 49.8, 52.5, 3.9], chine: 27.6, seen: false, first: false }),
  "starship/2019": [
    camera("ship", "down", [33, 90, 4.53, 0.8], { id: "forward-flap", name: ["Forward flap, looking down", "前方フラップ・下向き"] }),
    camera("ship", "up", [16, 45, 4.5, 0.8]),
    camera("ship", "out", [28, 150, 4.47, 0.4]),
  ],
  "falcon-9/v1.0": falcon9({ h: 44.5, joint: 3, top: 7, fairing: 6.4, seen: false, shroud: false }),
  "falcon-9/v1.0-dragon": falcon9({ h: 44.5, joint: 3, top: 7, fairing: 0, seen: false, shroud: false }),
  "falcon-9/v1.1": falcon9({ h: 46, joint: 4.5, top: 13.8, fairing: 13.1, seen: false, shroud: true }),
  "falcon-9/ft": falcon9({ h: 47.7, joint: 4.8, top: 13.8, fairing: 13.1, seen: true, shroud: false }),
  "falcon-9/block-5": falcon9({ h: 47.7, joint: 4.8, top: 13.8, fairing: 13.1, seen: true, shroud: false }),
  "falcon-9/block-5-dragon-2": falcon9({ h: 47.7, joint: 4.8, top: 13.8, fairing: 0, seen: true, shroud: false }),
  "falcon-heavy": heavy,
  grasshopper: [camera("vehicle", "down", [28, 0, 1.56, 0.6]), camera("vehicle", "up", [7, 0, 1.6, 0.9]), camera("vehicle", "out", [28, 60, 1.56, 0.4])],
  "falcon-1/falcon-1": falcon1(15.8, 4.5),
  "falcon-1/falcon-1e": falcon1(20.8, 4.7),
  "saturn-v": [
    camera("second-stage", "down", [2, 20, 5.03, 0.9], {
      pitch: -80,
      known: { sources: APOLLO_6, en: "On Apollo 6 two film cameras inside the second stage showed the first stage and the ring between them fall away. Here the camera is outside, so that it sees something before that.", ja: "アポロ 6 号では、第2段の内側の 2 台のフィルムカメラが、第1段と段間部の輪が落ちていくようすを写しました。ここでは切りはなしの前にも外が見えるように、外側に置きました。" },
    }),
    camera("first-stage", "up", [39.5, 20, 5.03, 0.9], {
      known: { sources: APOLLO_6, en: "Two film cameras on Apollo 6's first stage looked at the stages as they parted.", ja: "アポロ 6 号の第1段には、段が離れるようすを写すフィルムカメラが 2 台ありました。" },
    }),
    camera("first-stage", "down", [38, 20, 5.03, 1.2]),
    camera("third-stage", "down", [16, 20, 3.3, 0.8]),
    camera("third-stage", "out", [16, 70, 3.3, 0.4]),
  ],
  "space-shuttle/stack": [
    camera("external-tank", "down", [32, 205, 4.13, 0.9], {
      name: ["External tank, looking down", "外部燃料タンク・下向き"],
      pitch: -72,
      turn: 0,
      fov: 84,
      known: { sources: SHUTTLE, en: "A camera in the cover of the oxygen line, near the tank's middle, saw the orbiter's struts and its underside. Its view was about 100 degrees wide.", ja: "タンクの中ほど、酸素の管のカバーの中にあるカメラが、オービターの支柱と腹の側を写しました。写る範囲は約 100 度でした。" },
    }),
    ...(["srb-left", "srb-right"] as const).map((slot) =>
      camera(slot, "out", [39.4, slot === "srb-left" ? 130 : 230, 1.9, 0.3], {
        name: [`${SLOTS[slot][0]}, looking at the tank`, `${SLOTS[slot][1]}・タンク向き`],
        pitch: -14,
        turn: 0,
        known: { sources: SHUTTLE, en: "A camera near the top of each booster saw the tank's middle, the orbiter's nose and, as they parted, the other booster. Its view was 90 degrees wide.", ja: "左右のブースターの上の方のカメラが、タンクの中ほどとオービターの機首、そして切りはなしのときに反対側のブースターを写しました。写る範囲は 90 度でした。" },
      }),
    ),
    ...orbiter("orbiter", [13, 3.4], [29, 3.3]),
  ],
  "space-shuttle/discovery": orbiter("orbiter", [13, 3.4], [29, 3.3]),
  "energia/buran": [
    camera("first-stage", "down", [50, 0, 3.77, 0.9]),
    camera("first-stage", "up", [8, 0, 3.79, 0.9]),
    ...orbiter("orbiter", [13, 2.8], [28, 2.8]),
  ],
  "energia/energia": [camera("first-stage", "down", [50, 0, 3.77, 0.9]), camera("first-stage", "up", [8, 0, 3.79, 0.9]), camera("first-stage", "out", [50, 40, 3.77, 0.5])],
  buran: orbiter("orbiter", [13, 2.8], [28, 2.8]),
  "x-37b": orbiter("craft", [2.6, 0.78], [6.6, 0.78]),
  "dream-chaser": orbiter("craft", [6, 0.5], [11.4, 0.7]),
  "sls": [
    camera("service-module", "down", [3.5, 45, 2.51, 0.5], {
      known: { sources: SLS, en: "A camera on the ring between Orion's two parts looks down the rocket as it climbs.", ja: "オリオンの 2 つの部分の間の輪にあるカメラが、上昇中のロケットを見下ろします。" },
    }),
    camera("first-stage", "up", [7, 45, 4.2, 0.9], {
      known: { sources: SLS, en: "Four cameras round the engine section look up toward Orion.", ja: "エンジン部のまわりの 4 台のカメラが、オリオンの方を見上げます。" },
    }),
    camera("first-stage", "out", [47, 50, 4.2, 0.5], {
      id: "booster-tops",
      name: ["Booster tops", "ブースターの先端"],
      pitch: -24,
      turn: 48,
      known: { sources: SLS, en: "Two cameras between the core's tanks, by the tops of the boosters, watch them leave.", ja: "コアステージの 2 つのタンクの間、ブースターの先端の近くにある 2 台のカメラが、ブースターが離れるようすを写します。" },
    }),
    camera("upper-stage", "down", [2.6, 45, 3.7, 0.9], {
      known: { sources: SLS, en: "Two cameras on the cone over the core stage watch it fall away.", ja: "コアステージの上の円すい部にある 2 台のカメラが、コアステージが離れるようすを写します。" },
    }),
  ],
  "new-glenn": [camera("first-stage", "down", [48, 20, 3.83, 0.8]), camera("first-stage", "up", [12, 20, 3.83, 0.8]), camera("second-stage", "down", [21, 20, 3.71, 0.7]), camera("second-stage", "out", [21, 70, 3.5, 0.4])],
  electron: [camera("first-stage", "down", [11.2, 45, 0.6, 0.3]), camera("first-stage", "up", [1.2, 45, 0.6, 0.3]), camera("second-stage", "down", [2, 45, 0.6, 0.25]), camera("second-stage", "out", [2, 100, 0.6, 0.15])],
  "vulcan-centaur": [camera("first-stage", "down", [31, 0, 2.7, 0.7]), camera("first-stage", "up", [3, 0, 2.7, 0.7]), camera("second-stage", "down", [9.4, 0, 2.7, 0.6]), camera("second-stage", "out", [9.6, 50, 2.7, 0.4])],
  "ariane-5/eca": ariane5(4),
  "ariane-5/es": ariane5(3),
  "ariane-6/a62": ariane6(0),
  "ariane-6/a64": ariane6(45),
  "atlas-v": [
    camera("first-stage", "down", [30.5, 20, 1.9, 0.6], {
      known: { sources: ["sfn-atlas-v-cameras"], en: "An Atlas V of 2015 carried three cameras. One outside looked to the rear and saw the ice fall off at liftoff; on which stage it stood is not told.", ja: "2015 年の Atlas V には 3 台のカメラがありました。外側の 1 台は後ろを向き、打ち上げで氷が落ちるようすを写しました。どの段にあったかは書かれていません。" },
    }),
    camera("second-stage", "down", [2.6, 20, 1.6, 0.7], {
      id: "second-stage-engine",
      name: ["Second-stage engine", "第2段のエンジン"],
      pitch: -76,
      known: { sources: ["sfn-atlas-v-cameras"], en: "A camera by the Centaur stage's engine saw the first stage leave and the engine light. This one is outside, so that it sees something before that.", ja: "セントール段のエンジンのそばのカメラが、第1段の切りはなしとエンジンの点火を写しました。ここでは切りはなしの前にも外が見えるように、外側に置きました。" },
    }),
    camera("first-stage", "up", [3.2, 20, 1.9, 0.6]),
    camera("second-stage", "out", [10.8, 60, 1.64, 0.3]),
  ],
  "atlas-lv-3b": [camera("first-stage", "down", [16, 0, 1.45, 0.5]), camera("first-stage", "up", [5.5, 0, 1.52, 0.5]), camera("first-stage", "out", [15, 50, 1.52, 0.3])],
  "delta-iv-heavy": [camera("first-stage", "down", [38, 0, 2.55, 0.8]), camera("first-stage", "up", [4, 0, 2.55, 0.8]), camera("second-stage", "down", [12, 0, 2.55, 0.7]), camera("second-stage", "out", [12, 50, 2.55, 0.4])],
  "delta-ii": [camera("first-stage", "down", [24, 0, 1.22, 0.5]), camera("first-stage", "up", [14.6, 0, 1.22, 0.5]), camera("adapter", "down", [3.8, 0, 1.22, 0.4], { name: ["Second stage, looking down", "第2段・下向き"] }), camera("adapter", "out", [3.8, 60, 1.22, 0.25], { name: ["Second stage, looking out", "第2段・外向き"] })],
  h3,
  h2a: [camera("first-stage", "down", [30, 0, 2, 0.6]), camera("first-stage", "up", [3, 0, 2, 0.6]), camera("second-stage", "down", [8.4, 0, 2, 0.6]), camera("second-stage", "out", [8.4, 50, 2, 0.35])],
  h2b: [camera("first-stage", "down", [28.6, 45, 2.6, 0.7]), camera("first-stage", "up", [3, 45, 2.7, 0.8]), camera("second-stage", "down", [10.2, 45, 2, 0.7]), camera("second-stage", "out", [10.2, 80, 2, 0.35])],
  "long-march-5": [camera("first-stage", "down", [31, 0, 2.5, 0.7]), camera("first-stage", "up", [3, 0, 2.53, 0.7]), camera("second-stage", "down", [10, 0, 2.5, 0.6]), camera("second-stage", "out", [10, 50, 2.5, 0.4])],
  "long-march-2f": [camera("first-stage", "down", [21.8, 20, 1.72, 0.6]), camera("first-stage", "up", [2.4, 0, 1.68, 0.6]), camera("second-stage", "down", [14.4, 20, 1.67, 0.6]), camera("second-stage", "out", [14.4, 60, 1.67, 0.35])],
  "long-march-3b": [camera("first-stage", "down", [21, 45, 1.8, 0.6]), camera("first-stage", "up", [2.6, 45, 1.69, 0.6]), camera("third-stage", "down", [11.4, 45, 1.62, 0.6]), camera("third-stage", "out", [11.4, 80, 1.62, 0.35])],
  n1: [camera("first-stage", "down", [24, 20, 5.8, 1]), camera("first-stage", "up", [3.6, 20, 8.1, 1]), camera("second-stage", "down", [15, 20, 4.2, 1]), camera("third-stage", "down", [9.6, 20, 3.1, 0.9]), camera("third-stage", "out", [9.6, 70, 3.1, 0.5])],
  "titan-ii-glv": [camera("first-stage", "down", [19.6, 45, 1.52, 0.5]), camera("first-stage", "up", [2.6, 45, 1.52, 0.5]), camera("second-stage", "down", [5, 45, 1.52, 0.5]), camera("second-stage", "out", [5, 90, 1.52, 0.3])],
  "saturn-ib": [camera("first-stage", "down", [22.6, 20, 3.4, 1]), camera("first-stage", "up", [9, 20, 3.4, 1.1]), camera("second-stage", "down", [16, 20, 3.3, 0.8]), camera("second-stage", "out", [16, 70, 3.3, 0.4])],
  "new-shepard/new-shepard": [camera("first-stage", "down", [13.4, 20, 2, 0.7]), camera("first-stage", "up", [4.6, 20, 1.9, 0.8]), camera("capsule", "out", [1.4, 40, 1.66, 0.4], { name: ["Capsule, looking out", "カプセル・外向き"] })],
  "new-shepard/landed": [camera("first-stage", "down", [14.9, 20, 2, 0.7]), camera("first-stage", "up", [6, 20, 1.9, 0.8]), camera("first-stage", "out", [14.9, 60, 2, 0.4])],
  "vostok-k": [camera("first-stage", "down", [24.6, 0, 1.45, 0.6]), camera("first-stage", "up", [3.2, 0, 1.25, 0.9]), camera("third-stage", "down", [2.9, 0, 1.3, 0.5]), camera("third-stage", "out", [2.9, 60, 1.3, 0.3])],
  "soyuz/soyuz-2": soyuz({ sources: ["sfn-soyuz-cameras"], en: "A camera on a Soyuz-2 of 2016 looked down and saw the four boosters leave. On which stage it stood is not told.", ja: "2016 年のソユーズ 2 のカメラが下を向き、4 本のブースターが離れるようすを写しました。どの段にあったかは書かれていません。" }),
  "soyuz/soyuz-fg": soyuz(false),
  proton: [camera("first-stage", "down", [19.6, 30, 2.05, 0.7]), camera("second-stage", "up", [4.4, 30, 2.08, 0.6]), camera("third-stage", "down", [3.6, 30, 2.21, 0.6]), camera("third-stage", "out", [3.6, 70, 2.21, 0.35])],
  lvm3: [camera("first-stage", "down", [18, 0, 2.01, 0.6]), camera("first-stage", "up", [4, 0, 2.01, 0.7]), camera("second-stage", "down", [12.6, 0, 2, 0.6]), camera("second-stage", "out", [12.6, 50, 2, 0.35])],
  pslv: [camera("first-stage", "down", [18.8, 0, 1.4, 0.5]), camera("first-stage", "up", [9.2, 0, 1.4, 0.5]), camera("second-stage", "down", [11.8, 0, 1.4, 0.5]), camera("second-stage", "out", [11.8, 60, 1.4, 0.3])],
  "vega-c": [camera("first-stage", "down", [12.4, 20, 1.71, 0.6]), camera("first-stage", "up", [1.6, 20, 1.72, 0.6]), camera("second-stage", "down", [6.8, 20, 1.16, 0.6]), camera("third-stage", "out", [3.5, 60, 1.02, 0.3])],
  antares: [camera("first-stage", "down", [25.8, 45, 1.95, 0.6]), camera("first-stage", "up", [3.2, 45, 1.95, 0.6]), camera("adapter", "down", [5.8, 45, 1.96, 0.6], { name: ["Second stage, looking down", "第2段・下向き"] }), camera("adapter", "out", [5.8, 90, 1.96, 0.35], { name: ["Second stage, looking out", "第2段・外向き"] })],
  "firefly-alpha": [camera("first-stage", "down", [17.6, 45, 0.91, 0.4]), camera("first-stage", "up", [2, 45, 0.91, 0.4]), camera("second-stage", "down", [4.9, 45, 0.91, 0.35]), camera("second-stage", "out", [4.9, 100, 0.91, 0.2])],
  pegasus: [camera("first-stage", "down", [8.8, 180, 0.64, 0.4]), camera("first-stage", "up", [1.6, 180, 0.64, 0.6]), camera("second-stage", "down", [2.6, 90, 0.64, 0.35]), camera("second-stage", "out", [2.6, 45, 0.64, 0.2])],
  neutron: [camera("first-stage", "down", [34, 45, 2.98, 0.8]), camera("first-stage", "up", [10, 45, 3.45, 0.8]), camera("first-stage", "out", [34, 45, 2.98, 0.5], { away: false })],
  "jupiter-c": [camera("first-stage", "down", [11.4, 45, 0.9, 0.4]), camera("tail", "up", [2.8, 45, 0.98, 0.4], { name: ["Tail, looking up", "尾部・上向き"] }), camera("first-stage", "out", [11.4, 90, 0.9, 0.2])],
  "mercury-redstone": [camera("first-stage", "down", [15.6, 45, 0.89, 0.4]), camera("first-stage", "up", [3.4, 45, 0.89, 0.4]), camera("first-stage", "out", [15.6, 90, 0.89, 0.2])],
  "lunar-module": [
    camera("ascent", "out", [2.6, 340, 1.87, 0.15], {
      id: "window",
      name: ["Right window", "右の窓"],
      pitch: -38,
      turn: 0,
      fov: 41,
      away: true,
      known: { sources: ["nasa-apollo-11-camera"], en: "A film camera with a 10 mm lens stood behind the right window and filmed the landing.", ja: "10 mm レンズのフィルムカメラが右の窓の内側にあり、着陸を写しました。" },
    }),
    camera("descent", "down", [2.9, 45, 2.15, 0.6], { pitch: -66, turn: 0, away: true }),
    camera("ascent", "down", [3.6, 135, 1.1, 1.2], { pitch: -60, turn: 180 }),
  ],
  surveyor: [
    camera("craft", "out", [1.8, 331, 0.98, 0.12], {
      id: "television",
      name: ["Television camera", "テレビカメラ"],
      pitch: -30,
      turn: 0,
      away: true,
      known: { sources: ["hughes-surveyor-a21a", "nssdca-surveyor-3"], en: "The television camera's place is on the maker's drawing. It looked round through a mirror on its top.", ja: "テレビカメラの位置は製造会社の図面にのっています。上についた鏡を使って、まわりを見ました。" },
    }),
    camera("craft", "down", [1.3, 60, 0.9, 0.5], { pitch: -62, turn: 0 }),
  ],
  "viking-lander": [
    ...[1, 2].map((n) =>
      camera("craft", "out", [1.3, n === 1 ? 30 : 330, 0.75, 0.1], {
        id: `camera-${n}`,
        name: [`Camera ${n}`, `カメラ ${n}`],
        pitch: -22,
        turn: 0,
        away: true,
        known: { sources: ["nasa-viking-spacecraft"], en: "Two cameras that could turn all the way round stood near one long side of the body.", ja: "ぐるりと 1 周見られるカメラが 2 台、本体の長い辺の近くに立っていました。" },
      }),
    ),
    camera("craft", "down", [0.7, 60, 1.03, 0.3], { pitch: -58, turn: 0 }),
  ],
  "luna-9/luna-9": [
    camera("craft", "out", [0.68, 0, 0.05, 0.03], {
      id: "turret",
      name: ["Television camera", "テレビカメラ"],
      pitch: -12,
      turn: 0,
      known: { sources: ["nasa-luna-9-photographs"], en: "The camera looked out of a small turret on the top and turned to take in the whole horizon.", ja: "カメラは頂上の小さな塔から外を見て、回りながら地平線をすべて写しました。" },
    }),
    camera("craft", "down", [0.66, 45, 0.05, 0.1], { pitch: -52, turn: 0 }),
  ],
  "luna-9/flight": [camera("craft", "down", [2.2, 0, 0.33, 0.5]), camera("craft", "up", [0.5, 0, 0.5, 0.35]), camera("craft", "out", [1.7, 60, 0.4, 0.2])],
  "lunokhod-1/lunokhod-1": [
    DRIVING,
    camera("craft", "out", [0.95, 180, 0.9, 0.35], { id: "rear", name: ["Looking back", "後ろ向き"], pitch: -24, turn: 0, away: true }),
    camera("craft", "down", [1.4, 90, 1.08, 0.7], { id: "wheels", name: ["Wheels, looking down", "車輪・下向き"], pitch: -64, turn: 180 }),
  ],
  "lunokhod-1/luna-17": [DRIVING, camera("descent", "down", [1, 45, 1.5, 0.4], { pitch: -58, turn: 0, away: true })],
  "change-5": [camera("descent", "down", [1.9, 0, 1.3, 0.5], { pitch: -62, turn: 0, away: true }), camera("ascent", "out", [1.1, 45, 0.8, 0.3], { pitch: -14, away: false }), camera("ascent", "down", [1.2, 0, 0.8, 0.5], { pitch: -70, turn: 0 })],
  vikram: [camera("craft", "down", [1.7, 45, 0.99, 0.5], { pitch: -66, turn: 0, away: true }), camera("craft", "out", [1.7, 90, 0.92, 0.25])],
  slim: [camera("craft", "down", [2, 0, 0.66, 0.5], { pitch: -76, turn: 0, away: true }), camera("craft", "out", [1.4, 90, 1.02, 0.25])],
  "blue-moon-mark-1": [camera("craft", "down", [6.6, 45, 1.8, 0.9]), camera("craft", "up", [3, 45, 2.22, 0.7]), camera("craft", "out", [6.6, 45, 1.8, 0.9])],
  "starship-hls": [camera("craft", "down", [36, 45, 4.5, 1]), camera("craft", "up", [12, 45, 4.5, 1]), camera("craft", "out", [36, 20, 4.5, 0.5])],
};

/**
 * The cameras on the hull of one rocket, each fixed to one of its parts, the most telling first.
 *
 * @param rocket A rocket's id.
 * @param variant A variant's id.
 * @returns Its cameras, or none for a craft that has no list.
 * @example
 * ```ts
 * import { hullCameras } from "@johnmorrisdotca/uchusen-rockets";
 *
 * for (const { id, name, basis } of hullCameras("starship", "v3")) console.log(id, name.en, basis);
 * ```
 */
export const hullCameras = (rocket: string, variant: string): readonly HullCamera[] => HULL_CAMERAS[`${rocket}/${variant}`] ?? HULL_CAMERAS[rocket] ?? [];

const RAD = Math.PI / 180;

/**
 * Where a camera stands, a point 10 m along its view and what is up in its picture, in the metres of the part it is fixed to.
 *
 * @param camera One of the cameras of `hullCameras`.
 * @param lift Metres to add to its height, where the picture's own height 0 is not the part's foot.
 * @returns The place, the point it looks at and the way up.
 * @example
 * ```ts
 * import { aboard, hullCameras } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const { from, to, up } = aboard(hullCameras("falcon-9", "block-5")[0]);
 * console.log(from, to, up);
 * ```
 */
export function aboard({ place, look, up }: HullCamera, lift = 0): { from: Vec3; to: Vec3; up: Vec3 } {
  const [a, pitch, turn] = [place.angle * RAD, look.pitch * RAD, look.turn * RAD];
  const [out, round, r] = [Math.cos(pitch) * Math.cos(turn), Math.cos(pitch) * Math.sin(turn), place.skin + place.off];
  const from: Vec3 = [r * Math.sin(a), place.height + lift, r * Math.cos(a)];
  const way: Vec3 = [out * Math.sin(a) + round * Math.cos(a), Math.sin(pitch), out * Math.cos(a) - round * Math.sin(a)];
  return { from, to: [from[0] + 10 * way[0], from[1] + 10 * way[1], from[2] + 10 * way[2]], up: up === "nose" ? [0, 1, 0] : [Math.sin(a), 0, Math.cos(a)] };
}
