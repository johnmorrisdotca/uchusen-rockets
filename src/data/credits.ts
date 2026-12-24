// Whose models the painted parts are made from. Each is under Creative Commons Attribution 4.0, or CC0 or public domain where the row says so, and each assembled rocket's credits are generated from these rows, so an author is credited exactly for
// what is used. The package's code is MIT; these assets are not: see NOTICE.md.

/**
 * The credit for one licensed model: its title, its creator and their page, where it came from, its licence and what this package changed.
 *
 * @example
 * ```ts
 * import { MODEL_CREDITS, type ModelCredit } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const credit: ModelCredit = MODEL_CREDITS["clarence365-block3"];
 * console.log(credit.creator, credit.licence);
 * ```
 */
export interface ModelCredit {
  title: string;
  creator: string;
  creatorUrl: string;
  sourceUrl: string;
  licence: "CC BY 4.0" | "CC0 1.0" | "Public domain (NASA)" | "MIT";
  licenceUrl: string;
  /** What this package changed. */
  changes: string;
}

const LICENCE_URL = "https://creativecommons.org/licenses/by/4.0/";

/** One of NASA's own models: its source named, with no suggestion that NASA endorses anything. See NOTICE.md for what this rests on. */
const nasa = (title: string, slug: string, changes: string): ModelCredit => ({
  title,
  creator: "NASA",
  creatorUrl: "https://science.nasa.gov/3d-resources/",
  sourceUrl: slug.startsWith("https://") ? slug : `https://data.nasa.gov/dataset/${slug}`,
  licence: "Public domain (NASA)",
  licenceUrl: "https://www.nasa.gov/nasa-brand-center/images-and-media/",
  changes,
});

/**
 * Every licensed model this package paints with, by credit id. A painted rocket must carry the credit of the parts that are showing; `embedCode` writes it for you.
 *
 * @example
 * ```ts
 * import { MODEL_CREDITS } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(Object.keys(MODEL_CREDITS).length > 10);
 * ```
 */
export const MODEL_CREDITS = {
  "clarence365-block3": {
    title: "SpaceX Starship Block 3",
    creator: "Clarence365",
    creatorUrl: "https://sketchfab.com/clarence365",
    sourceUrl: "https://sketchfab.com/3d-models/spacex-starship-block-3-6f6c6f88a3eb4b4d822fdca66733fbb2",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "Reduced from 913,217 triangles; logos, wordmark and serial number removed; rescaled to sourced sizes; separated into booster and ship; unseen payload bay interior removed; materials merged and renamed. Block 2's ship is made from the Block 3 ship: docking cones, dark payload bay panels and lower nose band taken off, a payload slot added in this package's code, engines from Spacex Starship Ship 24 & Booster 7 V4 by the same creator. Block 4 is Block 3 lengthened in its plain hull to the announced heights, its three vacuum engines repeated to the announced six.",
  },
  "clarence365-s24b7": {
    title: "Spacex Starship Ship 24 & Booster 7 V4",
    creator: "clarence365",
    creatorUrl: "https://sketchfab.com/clarence365",
    sourceUrl: "https://sketchfab.com/3d-models/spacex-starship-ship-24-booster-7-v4-97875d14b63e4b9ca9ed425ef4253306",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "Reduced from 870,993 triangles; logo, serial number and engine decals removed; rescaled to sourced sizes, with the added length in the ship's plain hull; the booster's chines shortened after photographs; separated into booster and ship; unseen payload bay interior removed; materials merged and renamed. Block 1's booster also has a vented hot-staging ring, made in this package's code, on top.",
  },
  "mikenotbrick-tower": {
    title: "Starship Launch Tower & Launch Pad with Functional Chopsticks (1:144 scale)",
    creator: "MikeNotBrick",
    creatorUrl: "https://www.thingiverse.com/mikenotbrick",
    sourceUrl: "https://www.thingiverse.com/thing:5908857",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "Put together from its print files and scaled to the tower's sourced height; pins, sockets, wheels, spools and stands left out; the Ship's feeding arm made shorter; lightning rod and concrete added in this package's code; materials added; reduced.",
  },
  "martiandays-2019": {
    title: "SpaceX Starship",
    creator: "MartianDays",
    creatorUrl: "https://sketchfab.com/MartianDays",
    sourceUrl: "https://sketchfab.com/3d-models/spacex-starship-a8a0b69f776841a1a465cd9fb3762fd2",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "Rescaled to the sourced height; turned to this package's axes; material renamed. Its triangles are otherwise unchanged; its pictures are written again as WebP.",
  },
  "stanley-falcon-9": {
    title: "Falcon 9 - SpaceX",
    creator: "Stanley Creative",
    creatorUrl: "https://sketchfab.com/Stanley_Creative",
    sourceUrl: "https://sketchfab.com/3d-models/falcon-9-spacex-394f7cf52d124bbd9db69f24d1ff2f08",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "Reduced from 157,889 triangles; the wordmark, logos, flags and mission marks removed with the two textures that carried them; rescaled to sourced sizes; separated into first stage, second stage and fairing; its materials made into one new picture drawn by this package. Changed further by this package into the earlier Falcon 9s, Falcon Heavy and a landed first stage.",
  },
  "kubaha-dragon-2": {
    title: "SpaceX - Dragon 2",
    creator: "KUBAHA",
    creatorUrl: "https://sketchfab.com/KUBAHA",
    sourceUrl: "https://sketchfab.com/3d-models/spacex-dragon-2-1b125e30a2cb442288580290536fbe5d",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "Reduced from 42,974 triangles; rescaled to sourced sizes; separated into capsule and trunk; its materials made into one new picture drawn by this package. Changed further by this package into the cargo version.",
  },
  "progressth-dragon-1": {
    title: "SpaceX Cargo Dragon",
    creator: "ProgressTH",
    creatorUrl: "https://sketchfab.com/ProgressTH",
    sourceUrl: "https://sketchfab.com/3d-models/spacex-cargo-dragon-0ca8951e47b343dc8a41e23b3e9c55e5",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "Merged from 414 meshes; the logo decal and the hidden pressure vessel removed; rescaled to sourced sizes; stood upright; separated into capsule and trunk; materials merged and renamed.",
  },
  "echo3-grasshopper": {
    title: "SpaceX Grasshopper",
    creator: "Echo_3",
    creatorUrl: "https://sketchfab.com/Echo_3",
    sourceUrl: "https://sketchfab.com/3d-models/spacex-grasshopper-35c07a68cdb246c59bb425610b934bf8",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "The wordmark and logo removed with the texture that carried them; rescaled to the sourced height; reduced from 55,455 triangles; materials merged and renamed.",
  },
  "smithsonian-discovery": {
    title: "Orbiter, Space Shuttle, OV-103, Discovery",
    creator: "Smithsonian Institution, National Air and Space Museum",
    creatorUrl: "https://3d.si.edu/",
    sourceUrl: "https://3d.si.edu/object/3d/orbiter-space-shuttle-ov-103-discovery:d8c636ce-4ebc-11ea-b77f-2e728ce88125",
    licence: "CC0 1.0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    changes: "The agency mark, the flags, the country's name and the orbiter's name painted out of its picture; reduced from 150,000 triangles; its pictures shrunk; stood upright and scaled to the sourced length; materials renamed.",
  },
  "nasa-shuttle-hi-res": nasa("Shuttle (Hi-Res)", "nasa-3d-models-shuttle-hi-res", "The agency mark, the flag, the country's name and the rest of the lettering painted out of its pictures; its open bay closed with its own doors and what was inside it left out; its engines put in place; reduced; rescaled to the sourced length; stood upright; its materials made into one picture."),
  "nasa-shuttle-parts": nasa("Shuttle Parts (Hi-Res)", "nasa-3d-models-shuttle-parts-hi-res", "Its external tank and solid rocket booster only; rescaled to the sourced lengths; stood upright; the tank's nose cap made dark and its spike bare metal, as in photographs; its materials made into one picture; its pictures shrunk."),
  "nasa-lunar-module": nasa("Apollo Lunar Module", "nasa-3d-models-apollo-lunar-module", "The flag and the country's name removed with the two plates that carried them; reduced from 97,588 triangles; rescaled to the sourced height; separated into its two stages; its materials made into one picture."),
  "nasa-apollo-soyuz": nasa("Apollo Soyuz", "nasa-3d-models-apollo-soyuz", "The flags and the countries' names painted out of its pictures; reduced from 32,996 triangles; rescaled to the sourced lengths and widths; stood on end; separated into its three craft; its materials made into one picture."),
  "nasa-gemini": nasa("Gemini", "nasa-3d-models-gemini", "The flag and the country's name painted out of its picture; reduced from 38,840 triangles; rescaled to the sourced length; separated into adapter and capsule; its materials made into one picture."),
  "nasa-friendship-7": nasa("Friendship 7", "nasa-3d-models-friendship-7", "Reduced from 164,622 triangles; rescaled to the sourced length and width; its materials, which NASA's copy leaves all one grey, given plain colours judged from photographs. It carried no mark to remove."),
  "nasa-jupiter-c": nasa("Jupiter-C", "nasa-3d-models-jupiter-c", "The lettering removed with the two pictures that carried it, which are plain white here; rescaled to the sourced height; separated into its tail unit, Redstone body, spinning tub and top stage by its own named objects; its materials made into one picture a part."),
  "nasa-iss": nasa("ISS", "nasa-3d-models-iss", "Reduced from 174,440 triangles; a ball of stray pieces far above it left out; rescaled to the sourced length; separated into its modules, truss segments, arrays, radiators and visiting craft by where each stands; its materials, which NASA's copy leaves all one grey, given plain colours judged from photographs. It carried no mark to remove."),
  "robo-reboot-hubble": {
    title: "Hubble space telescope",
    creator: "Cybertron B-127",
    creatorUrl: "https://sketchfab.com/robo-reboot",
    sourceUrl: "https://sketchfab.com/3d-models/hubble-space-telescope-e22236fab9634c959c0525c7ab9c83d7",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "The agency's wordmark and the agencies' logos painted out of its picture, the agency's logo decal and a lettered plate left out; rescaled to the sourced length and width; its aperture door turned shut; separated into its aft shroud, equipment section, forward shell, light shield, aperture door, two solar arrays and two high-gain antennas; its materials made into one picture a part.",
  },
  "w29572227-tiangong": {
    title: "tianGong",
    creator: "w29572227",
    creatorUrl: "https://sketchfab.com/w29572227",
    sourceUrl: "https://sketchfab.com/3d-models/tiangong-aca22b1dd6d242c1ae7b88de2f483b77",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "The flags and the agency's mark left out with the picture that carried them; reduced from 4,425,408 triangles; stood on end; each module and craft rescaled to its own sourced length and width; separated into Tianhe, its node, Wentian, Mengtian, the three pairs of solar wings, two Shenzhou and a Tianzhou; its materials made into one picture a part.",
  },
  "nasa-cluster-ii": nasa("Cluster II", "https://science.nasa.gov/3d-resources/cluster-ii/", "Only the drum, its lid and the instruments on it kept, the booms left out; turned over so its gold foil faces down; squeezed to a third of its height and a third of its size across; its materials made into one picture with this package's own. No mark was on it."),
  "nasa-insight": nasa("InSight Cruise and Lander, arm deployed", "https://science.nasa.gov/3d-resources/insight-cruise-lander/", "Only the arm's links, its five-claw grapple and a leg kept; each moved and scaled to the drone's arms; its materials made into one picture with this package's own. The lettering and flag plates were left out."),
  "nasa-curiosity": nasa("Curiosity Rover (Detailed)", "https://science.nasa.gov/3d-resources/curiosity-rover-detailed/", "Only the arm's two links, its tool turret and a swivel kept, from NASA's printable parts (STL, no textures); painted by this package; moved and scaled to the drone's arms. No mark was on it."),
  "nasa-hete": nasa("High Energy Transient Explorer", "https://science.nasa.gov/3d-resources/high-energy-transient-explorer/", "Its body kept as the drone's equipment block, turned and scaled; its materials made into one picture with this package's own. No mark was on it."),
  "nasa-grease-gun": nasa("Grease Gun", "https://science.nasa.gov/3d-resources/grease-gun/", "Scaled from millimetres to the drone's welding tool and given a welding nozzle of this package's own; its materials made into one picture. No mark was on it."),
  "the86guy-roadster": {
    title: "2008 Roadster",
    creator: "the 86 guy",
    creatorUrl: "https://sketchfab.com/the_86_guy",
    sourceUrl: "https://sketchfab.com/3d-models/2008-tesla-roadster-317dabbe5e824948a92091f7bd39c2de",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "Reduced from 502,492 triangles; the badges, lettering and dial faces removed with the materials that carried them; the roof panel, the lamps' insides and the wheel nuts left out; rescaled to the sourced length; the bonnet made bare carbon; materials merged and renamed.",
  },
  "metarex4d-roadster": {
    title: "Roadster 2020",
    creator: "metarex.4d",
    creatorUrl: "https://sketchfab.com/metarex.4d",
    sourceUrl: "https://sketchfab.com/3d-models/tesla-roadster-2020-1fbf29e297bd4a17ac39a00a378441d8",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "Reduced from 608,850 triangles; the badge on the nose, the lettering on the tail and the marks on the wheels and the steering wheel removed; its textures left out; rescaled to the sourced wheelbase; repainted in the first generation's red; materials merged and renamed.",
  },
  "gmmichaelonearth-roadster": {
    title: "Roadster 2.0 (Will be enchanced soon)",
    creator: "Michael (gmmichaelonearth)",
    creatorUrl: "https://sketchfab.com/gmmichaelonearth",
    sourceUrl: "https://sketchfab.com/3d-models/tesla-roadster-20-will-be-enchanced-soon-8d5da3904e434fc3830edf558cb9014d",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "Reduced from 552,876 triangles; the wheels' middle caps, which carry a mark, removed; its body's picture shrunk and its white made the first generation's red; rescaled to the sourced wheelbase; materials merged and renamed. Its wheels are minchou19's, credited on their own.",
  },
  "minchou19-wheels": {
    title: "Roadster fly wheels",
    creator: "minchou19",
    creatorUrl: "https://sketchfab.com/minchou19",
    sourceUrl: "https://sketchfab.com/3d-models/tesla-roadster-fly-wheels-31a0476f5fd14fc282e799b8ae4ae4f3",
    licence: "CC BY 4.0",
    licenceUrl: LICENCE_URL,
    changes: "Used as Michael's model has them, on its second-generation Roadster: their middle caps, which carry a mark, removed; reduced; rescaled with the car; materials merged and renamed.",
  },
  "nasa-voyager": nasa("Voyager Probe (A)", "https://science.nasa.gov/3d-resources/voyager-probe-a/", "The record is a plain gold disc with no mark; reduced from 29,911 triangles; rescaled so the high-gain antenna is the sourced 3.7 m; its bronze blankets and struts changed to the black of NASA's photographs of the flight craft."),
  "nasa-juno": nasa("Juno (B)", "https://science.nasa.gov/3d-resources/juno-b/", "Reduced from 29,856 triangles; rescaled so the arrays' tip-to-tip is the sourced 20 m; its yellow body and blue arrays changed to the silver-grey blankets and dark cells of NASA's photographs. It carried no mark to remove."),
  "nasa-jwst": nasa("James Webb Space Telescope (B)", "https://science.nasa.gov/3d-resources/james-webb-space-telescope-b/", "Reduced from 99,239 triangles; rescaled so the sunshield's long side is the sourced 21.197 m; plain colours kept. It carried no mark to remove."),
  "nasa-roman": nasa("Nancy Grace Roman Space Telescope 3D Model (A)", "https://science.nasa.gov/3d-resources/nancy-grace-roman-space-telescope-a/", "Reduced from 301,586 triangles; rescaled so the primary mirror is the sourced 2.4 m; stood on its bus; its solar array's plate drawn as the six panels it stands for, with fewer and larger cells, in the brown of NASA's photographs; its other plain colours kept. It carried no mark to remove."),
  "nasa-parker": nasa("Parker Solar Probe", "https://science.nasa.gov/3d-resources/parker-solar-probe/", "Its pictures left out and plain colours kept; reduced from 39,257 triangles; rescaled so the heat shield is the sourced 2.4 m. It carried no mark to remove."),
  "nasa-cassini": nasa("Cassini-Huygens (A)", "https://science.nasa.gov/3d-resources/cassini/", "Its pictures left out; reduced from 25,736 triangles; rescaled so the high-gain antenna is the sourced 4 m; its foil the amber of NASA's photographs. It carried no mark to remove."),
  "nasa-mir": nasa("Mir", "https://science.nasa.gov/3d-resources/mir/", "Its one grey changed to the white, blanket and metal colours of NASA's photographs, and its plain solar arrays drawn with cells; rescaled so the base block is the sourced 4.15 m across, and turned to stand on its node. It carried no mark to remove."),
  "nasa-galileo": nasa("Galileo", "https://science.nasa.gov/3d-resources/galileo/", "Reduced from 13,414 triangles; rescaled so its longest side is the sourced 11 m magnetometer boom; the flat plate across the high-gain antenna's mouth left out; its violet and orange working colours changed to the black and gold blankets of NASA's photographs. It carried no mark to remove."),
  "nasa-pioneer": nasa("Pioneer 10", "https://science.nasa.gov/3d-resources/pioneer/", "Its pictures left out; the high-gain antenna is already the sourced 2.74 m; its foils and metals coloured from NASA's photographs. One model for Pioneer 10 and 11. It carried no mark to remove."),
  "nasa-new-horizons": nasa("New Horizons 3D Model", "https://science.nasa.gov/resource/new-horizons-3d-model/", "By NASA Visualization Technology Applications and Development (VTAD). Its pictures left out, so the flag one carried is removed; its clear box left out; reduced from 8,268 triangles; rescaled so the high-gain antenna is the sourced 2.1 m; the loose pieces under 7 cm left out; its foil and its black generator coloured from NASA's photographs. No lettering or logo is drawn."),
  "nasa-europa-clipper": nasa("Europa Clipper", "https://science.nasa.gov/resource/europa-clipper-3d-model/", "Its pictures left out and plain colours kept, so no wordmark, logo or flag remains; reduced from 203,662 triangles; rescaled so the solar arrays span the sourced about 30 m; the loose pieces under 7 cm left out. It carried no mark to remove."),
  "nasa-viking-lander": nasa("Viking Lander", "https://science.nasa.gov/3d-resources/viking-lander/", "Reduced from 99,526 triangles; rescaled so the footpad triangle is the sourced 2.21 m and set so the pads sit on the ground; plain colours kept. Looked at from three sides of the source and four sides of the result: the file has no pictures and no lettering. One model for both landers. It carried no mark to remove."),
  "nasa-skylab": nasa("Skylab", "https://data.nasa.gov/dataset/nasa-3d-models-skylab", "Reduced from 25,292 triangles; rescaled so the round body is the sourced 6.70 m and stood on the workshop's far end; coloured as in NASA's photographs from orbit, the workshop's middle the gold that showed after its shield tore off, the docked Apollo silver, and the solar arrays drawn with cells. The file has no pictures and no lettering. It carried no mark to remove. Looked at from three sides of the source and two sides of the result."),
  "nasa-crawler": nasa("Crawler", "https://science.nasa.gov/3d-resources/crawler/", "Reduced from 279,800 triangles; rescaled so the length is the fact sheet's 131 feet and set so the tracks sit on the ground. Looked at from three sides of the source: the file has no pictures and no lettering. The blue is the windows. It carried no mark to remove."),
  "nasa-agena": nasa("Agena Target Vehicle", "https://science.nasa.gov/3d-resources/agena-target-vehicle/", "The flag painted out of its picture; reduced from 31,290 triangles; rescaled so the length is the sourced 9.75 m and the round body is the sourced 1.5 m, and stood on the engine. Looked at from three sides of the source and of the result: no lettering. The flag is gone."),
  "nasa-freedom-7": nasa("Freedom 7", "https://science.nasa.gov/3d-resources/redstone-3-freedom-7/", "Reduced from 163,880 triangles; rescaled so the length is the early-years table's 2.9 m and the width is its 1.9 m, and stood on the heat shield. Looked at from NASA's picture and from the result: the file has no pictures and no lettering. It carried no mark to remove. NASA's copy leaves its materials all one grey, so they are given plain dark colours judged from photographs. The trapezoid in its side is the hatch, as NASA's photograph S61-02727 shows it open; this capsule had two round portholes and no large window."),
  "wjacobs-starlink-v3": {
    title: "Starlink V3 (starlink_v3.glb, from Starship-Simulator)",
    creator: "William Jacobs",
    creatorUrl: "https://github.com/wjacobs20301",
    sourceUrl: "https://github.com/wjacobs20301/Starship-Simulator/blob/10bff7dccde445422650967d142f5a93706a6ce5/public/models/starlink_v3.glb",
    licence: "MIT",
    licenceUrl: "https://github.com/wjacobs20301/Starship-Simulator/blob/10bff7dccde445422650967d142f5a93706a6ce5/LICENSE",
    changes: "Its one solar panel and one yoke built into two wings of ten panels, open or folded on the bus's back; its normal and roughness pictures left out; its pictures shrunk and made into one. It carried no logo or lettering to remove.",
  },
  // new rows go here
} as const satisfies Record<string, ModelCredit>;

/**
 * The id of one model's credit in `MODEL_CREDITS`.
 *
 * @example
 * ```ts
 * import type { CreditId } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const id: CreditId = "clarence365-block3";
 * console.log(id);
 * ```
 */
export type CreditId = keyof typeof MODEL_CREDITS;

/**
 * One credit as a line of text.
 *
 * @param id The id of a credit in `MODEL_CREDITS`.
 * @returns The credit as one line of text.
 * @example
 * ```ts
 * import { creditLine } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(creditLine("clarence365-block3"));
 * ```
 */
export function creditLine(id: CreditId): string {
  const c: ModelCredit = MODEL_CREDITS[id];
  return `"${c.title}" by ${c.creator} (${c.sourceUrl}), ${c.licence} (${c.licenceUrl}). ${c.changes}`;
}
