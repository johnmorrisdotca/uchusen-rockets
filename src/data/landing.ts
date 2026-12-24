// Where a booster comes down: the drone ships and the landing zones. A landing is drawn on each with Falcon 9 Block 5's first stage, its legs out. The hulls, the decks and the pads have a size in a source; what stands on them is measured from photographs.
import { blank, type Figure, type Variant } from "./types.ts";

const A = "wikipedia-asds" as const;
const L = "wikipedia-lz" as const;
const V = "wikipedia-slc-4" as const;
const W = "wikipedia-slc-40" as const;
const J = "wikipedia-lpv-1" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });
const said = (value: string, source: Figure<string>["source"], extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source, ...extra });

const LANDED = blank("Falcon 9 Block 5's first stage, as its own part: its legs' span has no figure for this version in a source read here.");
/** Where a ship's name comes from: its note says it, and `more.nameFrom` keeps it with its source. */
const from = (value: string, source: Figure["source"]): Figure<string> => ({ value, source });
const BARGE = "The barge it is built on, one of three the same. Its owner's list was read only through a search engine's quote of it.";

const ship = (id: string, name: string, firstUse: Figure<string>, note: string, deckWidth: Figure, nameFrom: Figure<string>, stage = true): Variant => ({
  id,
  rocket: "droneship",
  name,
  status: "support",
  firstWord: "In service",
  firstFlight: firstUse,
  slots: stage ? ["deck", "landed"] : ["deck"],
  note: `${note} ${nameFrom.value} No name, target mark or logo is drawn: its deck carries only plain rings. The equipment is measured from photographs against the hull.`,
  facts: { height: blank("No source read here gives it."), diameter: blank("A ship has a length and a width instead."), parts: { deck: blank("No source read here gives its height."), ...(stage && { landed: LANDED }) }, engines: {}, more: { nameFrom }, sizes: { "Hull length": m(91.44, "mcdonough-barges", { note: `300 feet. ${BARGE}` }), "Hull width": m(30.48, "mcdonough-barges", { note: `100 feet. ${BARGE}` }), "Hull depth": m(6.02, "mcdonough-barges", { note: `19 feet 9 inches. ${BARGE}` }), "Deck width": deckWidth } },
});

export const DRONESHIP_VARIANTS: readonly Variant[] = [
  ship("ocisly", "Of Course I Still Love You", said("2015-06", A, { brief: "entered service", note: "On the Marmac 304 hull. It incorporated a steel blast wall." }), "The first drone ship to carry a rocket stage that landed on one, in 2016. It has been based at Long Beach since 2021. Its thrusters fold up along its sides, and the corners of its deck have been cut back since it moved.", m(46, "space-offshore-ocisly", { note: "150 feet.", others: [{ value: 51.82, source: A, note: "170 feet, for the first barge of this kind; this ship's size is said to be nearly identical." }] }), from("It is named after a spaceship in Iain M. Banks' novel The Player of Games.", "space-offshore-ocisly")),
  ship("jrti", "Just Read the Instructions", said("2016-01-17", A, { brief: "first use", note: "On the Marmac 303 hull, the third of these ships and the second of this name. Refitted with four larger thrusters in 2019 and 2020." }), "It made its last landing on 21 April 2026. It is to carry Starship and Super Heavy from Texas to Florida instead, as You'll Thank Me Later does. Its deck has straight sides, and its thrusters stand in drums at its corners.", m(46, "space-offshore-jrti", { note: "150 feet." }), from("It is named after a spaceship in Iain M. Banks' novel The Player of Games.", "space-offshore-jrti")),
  ship("asog", "A Shortfall of Gravitas", said("2021-07-09", A, { brief: "first sea trials", note: "On the Marmac 302 hull." }), "It needs no tug to reach the landing area. The robot that holds a landed stage lives with the ship's other equipment under one black housing.", m(40, "space-offshore-asog", { brief: "estimated by its source", note: "130 feet. Photographs from above show about 44 metres against the hull's sourced width, and it is drawn so." }), from("Its name plays on that of a spaceship in Iain M. Banks' novel Look to Windward, Experiencing A Significant Gravitas Shortfall.", "space-offshore-asog")),
  ship("jrti-2015", "Just Read the Instructions (2015)", said("2015-01-10", A, { brief: "first landing attempt", note: "On the Marmac 300 hull. It was in service from November 2014 to May 2015." }), "SpaceX's first drone ship, used for two landing attempts, on 10 January and 14 April 2015. Neither stage was left standing, so none stands on it here. Its deck's wings then went to the second ship of this name. It is drawn as it was in April 2015. Its source gives it four thrusters; the two that the photographs show are drawn, one down in the water and one swung up.", m(51.82, A, { note: "170 feet. Photographs show the deck itself about 46 metres wide against the hull's sourced width, and open frames at its sides that reach about 52 metres. It is drawn so." }), from("It is named after a spaceship in Iain M. Banks' novel The Player of Games.", "space-offshore-jrti"), false),
  {
    id: "jacklyn",
    rocket: "droneship",
    name: "Jacklyn",
    status: "support",
    firstWord: "In service",
    firstFlight: said("2025-11-13", J, { brief: "first landing", note: "New Glenn's first stage, on its second flight." }),
    slots: ["deck", "landed"],
    note: "New Glenn's landing barge, built for that work; its papers call it Landing Platform Vessel 1. She is named after Jacklyn Bezos, the mother of Blue Origin's founder. A ship tows it out, and it then holds its own place at sea. No name, feather or logo is drawn. Its houses and equipment are measured from a photograph against the hull; its stern is not in that photograph and is drawn plain.",
    facts: { height: blank("No source read here gives it."), diameter: blank("A ship has a length and a width instead."), parts: { deck: blank("No source read here gives its height."), landed: blank("New Glenn's first stage, as its own part: its legs' span has no figure in a source read here.") }, engines: {}, more: { nameFrom: from("She is named after Jacklyn Bezos, the mother of Blue Origin's founder.", J) }, sizes: { "Hull length": m(115.9, J), "Hull width": m(45.72, J), "Hull depth": m(6.706, J) } },
  },
  {
    id: "roi",
    rocket: "droneship",
    name: "Return On Investment",
    status: "support",
    firstWord: "In service",
    firstFlight: blank("It was still being built when this was read, on 2026-12-24, and no landing on it is planned before Neutron's second flight.", "not yet"),
    slots: ["deck", "landed"],
    note: "The landing barge for Neutron, still being built and not yet used, as read on 2026-12-24. It is made from Oceanus, a barge that carried cargo, and is to have thrusters that hold it in place and shields for what stands on its deck. Its name is a business term, and fits a ship that brings a rocket back to fly again. No photograph of the finished ship was found, so all that stands on the hull is drawn from the maker's own picture, and may change. No name or logo is drawn, on the deck either.",
    facts: { height: blank("No source read here gives it."), diameter: blank("A ship has a length and a width instead."), parts: { deck: blank("No source read here gives its height. The hull is drawn 7.62 m deep, 25 feet, by eye."), landed: blank("Neutron's first stage with its fairing, as its own part: its legs' span has no figure in a source read here.") }, engines: {}, more: { nameFrom: from("Its name is a business term, and fits a ship that brings a rocket back to fly again.", "orbital-radar-return-on-investment") }, sizes: { "Hull length": m(121.92, "satnews-return-on-investment", { brief: "announced", note: "400 feet." }), "Hull width": m(32, "marinelink-oceanus", { note: "105 feet: the barge that it is made from." }) } },
  },
];

const zone = (id: string, name: string, firstLanding: Figure<string>, note: string, diameter: Figure, sizes: NonNullable<Variant["facts"]["sizes"]> = {}): Variant => ({
  id,
  rocket: "landing-zone",
  name,
  status: "support",
  firstWord: "In service",
  firstFlight: firstLanding,
  slots: ["pad", "landed"],
  note,
  facts: { height: blank("A pad on the ground."), diameter, parts: { pad: blank("A pad on the ground."), landed: LANDED }, engines: {}, more: {}, sizes },
});

export const LANDING_ZONE_VARIANTS: readonly Variant[] = [
  zone("lz-1", "Landing Zone 1, Cape Canaveral", said("2015-12-22", L, { brief: "first landing", note: "On the old Launch Complex 13. Its lease ended in July 2025." }), "Retired in August 2025, and used once more in October 2026 for a Falcon Heavy booster. It is drawn as photographs show it from late 2017: painted dark, with a white ring at its edge and a yellow one inside. Its real pad also carries a stylised letter from the company's logo, and that is not drawn.", m(85.95, L, { note: "282 feet." })),
  zone("lz-2", "Landing Zone 2, Cape Canaveral", said("2018-02-06", L, { brief: "first landing", note: "One of Falcon Heavy's two side boosters, on its first flight." }), "About 310 metres northwest of Landing Zone 1, for Falcon Heavy's second side booster. No photograph seen here shows how it is painted, so it is drawn as plain concrete. No mark or logo is drawn.", m(85.95, L, { note: "282 feet, given for both pads. The same article also calls this one smaller, with no size." })),
  zone("lz-4", "Landing Zone 4, Vandenberg", said("2018-10-07", V, { brief: "first landing" }), "On the old Space Launch Complex 4W, close by the pad the rocket leaves from. A photograph from the air shows pale bare concrete on a low mound; the mound's height is judged from it. Its real pad carries the company's logo, and that is not drawn.", m(91.44, "faa-slc-4w-landing", { note: "300 feet, as planned in 2016." }), { "Road width": m(12.19, "faa-slc-4w-landing", { brief: "as planned", note: "Widened to approximately 40 feet." }) }),
  zone("lz-40", "Landing Zone 40, Cape Canaveral", said("2026-02-13", W, { brief: "first landing", note: "Crew-12's first stage." }), "Beside Space Launch Complex 40, in place of Landing Zones 1 and 2. It is drawn from the plan in its environmental assessment: a round pad in a gravel apron that a road cuts off on the west. No photograph seen here shows its surface, so its concrete is plain, with no mark or logo.", m(85.34, "faa-slc-40-landing", { note: "280 feet, as planned in 2025." }), { "Apron diameter": m(121.92, "faa-slc-40-landing", { brief: "as planned", note: "400 feet: the pad and 60 feet of gravel round it." }) }),
];

const helper = (id: string, name: string, firstUse: Figure<string>, note: string, sizes: NonNullable<Variant["facts"]["sizes"]>, nameFrom: Figure<string>, capsule = false, more: Variant["facts"]["more"] = {}): Variant => ({
  id,
  rocket: "recovery-ship",
  name,
  status: "support",
  firstWord: "In service",
  firstFlight: firstUse,
  slots: capsule ? ["deck", "capsule"] : ["deck"],
  note: `${note} ${nameFrom.value ?? nameFrom.note} Drawn from photographs against its length. No name or logo is drawn.`,
  facts: { height: blank("No source read here gives it."), diameter: blank("A ship has a length and a width instead."), parts: { deck: blank("No source read here gives its height."), ...(capsule ? { capsule: m(4.5, "wikipedia-dragon-2") } : {}) }, engines: {}, more: { nameFrom, ...more }, sizes },
});
const netTwin = (source: Figure["source"]): NonNullable<Variant["facts"]["sizes"]> => ({ "Hull length": m(62.5, source, { note: "205 feet." }), "Hull width": m(10.4, source, { note: "34 feet." }) });
const twin = (source: Figure["source"]): NonNullable<Variant["facts"]["sizes"]> => ({ "Hull length": m(85, source, { note: "280 feet." }), "Hull width": m(18, source, { note: "60 feet." }) });

const BOOSTER_SHIP: NonNullable<Variant["facts"]["sizes"]> = { "Hull length": m(53.6, "nasa-srb-ships", { note: "176 feet." }), "Hull width": m(11.3, "nasa-srb-ships", { note: "37 feet." }), "Hull depth": m(4.6, "nasa-srb-ships", { note: "15 feet, from the main deck to the bottom of the keel." }) };
const PLANS = said("NASA's own drawings of the main deck, the raised deck and the bridge", "nasa-srb-ships-drawings");
const UNNAMED = blank<string>("No source read here says where its name comes from.");

export const RECOVERY_SHIP_VARIANTS: readonly Variant[] = [
  helper("bob", "Bob", said("2021", "space-offshore-bob", { brief: "first year", note: "Built in 2009 to supply platforms at sea, and changed for this work between May and August 2021." }), "It tows a drone ship out, and lifts the two halves of a fairing from the sea with its crane. It has room for four halves.", twin("space-offshore-bob"), from("It is named after Bob Behnken, one of the first two astronauts to fly on Dragon.", "space-offshore-bob")),
  helper("doug", "Doug", said("2021", "space-offshore-doug", { brief: "first year", note: "Built in 2009 to supply platforms at sea." }), "Bob's twin, for the same work. The two are drawn alike, but for how the crane lies.", twin("space-offshore-doug"), from("It is named after Doug Hurley, one of the first two astronauts to fly on Dragon.", "space-offshore-doug")),
  helper("shannon", "Shannon", said("2018", "wikipedia-mv-shannon", { brief: "first year with SpaceX", note: "Built in 2009. Called GO Navigator until 2022." }), "It meets a Dragon capsule in the sea. The frame at its stern lifts the capsule aboard, and a helicopter can land on it.", { "Hull length": m(49.85, "wikipedia-mv-shannon"), "Hull width": m(10.97, "wikipedia-mv-shannon"), "Hull depth": m(3.66, "wikipedia-mv-shannon") }, from("It is named after Shannon Walker, the first of NASA's women to fly on Dragon.", "space-offshore-shannon"), true),
  helper("megan", "Megan", said("2016", "wikipedia-mv-megan", { brief: "first year with SpaceX", note: "Launched in 2010. Called GO Searcher until 2022." }), "Shannon's twin, for the same work. Retired in June 2025. The two are drawn alike but for their length.", { "Hull length": m(52, "wikipedia-mv-megan"), "Hull width": m(11, "wikipedia-mv-megan"), "Hull depth": m(3.66, "wikipedia-mv-megan", { note: "12 feet." }) }, from("It is named after Megan McArthur, the second of NASA's women to fly on Dragon.", "space-offshore-megan"), true),
  helper("ms-tree", "Ms. Tree", said("2017", "space-offshore-ms-tree", { brief: "first year with SpaceX", note: "Built in 2014 as a fast crew boat, and called Mr. Steven until June 2019. Its first catch was on 2019-06-25." }), "It caught falling halves of Falcon's fairings in a net of about 3,600 square metres, held up by four arms. Seven landed in it before the work ended in April 2021. It is drawn with the arms and the net of its later years.", netTwin("space-offshore-ms-tree"), from("Its name is a play on the word mystery.", "wikipedia-fairing-recovery")),
  helper("ms-chief", "Ms. Chief", said("2019", "space-offshore-ms-chief", { brief: "first year with SpaceX", note: "Built in 2014 as a fast crew boat. Its first catch was on 2020-07-20." }), "Ms. Tree's twin, for the same work, so that both halves of one fairing could be caught. It caught two, and left with Ms. Tree in April 2021. A post on its bow holds the front arms with cables.", netTwin("space-offshore-ms-chief"), from("Its name is a play on the word mischief.", "space-offshore-ms-chief")),
  helper("youll-thank-me-later", "You'll Thank Me Later", said("2025-12-30", "cenap-starship-barge", { brief: "first seen at work", note: "It brought equipment to Brownsville, before it had its cover. The barge is Marmac 31." }), "It takes Starships and Super Heavies from Texas to Florida, lying down under its white cover. It has no engines, so a tug tows it. Just Read the Instructions is to join it in this work.", { "Hull length": m(79.25, "cenap-starship-barge", { note: "260 feet." }), "Hull width": m(21.95, "cenap-starship-barge", { note: "72 feet." }) }, from("Its name carries on the custom of naming SpaceX's ships in the manner of the spaceships in Iain M. Banks' novels.", "orbital-radar-youll-thank-me-later")),
  helper("liberty-star", "Liberty Star", said("1981-01", "wikipedia-nasa-recovery-ship", { brief: "delivered", note: "Built in 1980 near Jacksonville, Florida." }), "It brought back one of the Space Shuttle's two boosters after each launch: divers made the empty booster float on its side, and the ship towed it home. The four reels on its deck wound up the parachutes. In August 2012 it was given to the U.S. Merchant Marine Academy, to train sailors.", BOOSTER_SHIP, UNNAMED, false, { plans: PLANS, after: said("Training ship of the U.S. Merchant Marine Academy", "marad-liberty-star", { note: "Agreed on 21 August 2012." }) }),
  helper("freedom-star", "Freedom Star", said("1981-01", "wikipedia-nasa-recovery-ship", { brief: "delivered", note: "Built in 1980 near Jacksonville, Florida." }), "Liberty Star's twin, which brought back the other booster. Between launches the two also towed the Shuttle's orange tanks from Louisiana to Florida. The two are drawn alike, but for how the crane stands. It has been a sailors' training ship in Maryland since 2015.", BOOSTER_SHIP, UNNAMED, false, { plans: PLANS, after: said("Training ship at Piney Point, Maryland", "wikipedia-freedom-star", { note: "Since 6 November 2015." }) }),
  helper("harvey-stone", "Harvey Stone", said("2024-06", "space-offshore-harvey-stone", { brief: "first month with Blue Origin", note: "Built in 2016 to serve an oil field in the Gulf of Mexico." }), "It tows Jacklyn, the barge that New Glenn's first stage lands on, and looks after her at sea. It first towed her from France to Florida, in August 2024. It is drawn as it was that year, with the deck, the containers and the domes that were added for this work.", { "Hull length": m(64.8, "robert-allan-harvey-stone"), "Hull width": m(18, "robert-allan-harvey-stone"), "Hull depth": m(7.8, "robert-allan-harvey-stone") }, UNNAMED, false, { plans: said("Its designer's own drawing of the decks and the side", "robert-allan-harvey-stone") }),
];

const B = "baird-interstellar-return" as const;
const C = "china-in-space-linghangzhe" as const;
const T = "sohu-tianju" as const;
const chinese = (id: string, name: string, firstUse: Figure<string>, note: string, sizes: NonNullable<Variant["facts"]["sizes"]>, nameFrom: Figure<string>): Variant => ({ ...helper(id, name, firstUse, note, sizes, nameFrom), rocket: "china-recovery-ship" });

export const CHINA_RECOVERY_SHIP_VARIANTS: readonly Variant[] = [
  chinese("linghangzhe", "Linghangzhe", said("2026-07-10", "chinadaily-sea-catch", { brief: "first catch", note: "The first stage of Long March 10B, on its first flight. The ship was delivered in late 2025, before its frame was put on." }), "It does not have a stage land on its deck: hooks on the stage catch wires stretched across the tall frame, and the wires move on rails to meet it. How high the frame is, and where the wires lie, are judged from photographs.", { "Hull length": m(144, C), "Hull width": m(50, C, { note: "Taken as the width over the orange boxes on its sides." }) }, from("Its name is also given as Pathfinder.", C)),
  chinese("xingji-guihang", "Xingji Guihang", said("2025", B, { brief: "delivered", note: "The review of it is from January 2026, after its delivery." }), "It is a barge that holds its own place at sea, made for the first stage of iSpace's Hyperbola-3. Its landing deck lies between two walls that shield what is behind them.", { "Hull length": m(100, B), "Hull width": m(42, B), "Hull depth": m(6.5, B) }, from("Its name means Interstellar Return.", B)),
  chinese("tianju", "Tianju", said("2026-11-26", T, { brief: "launched at the shipyard", note: "It had not begun its work when this was read, on 2026-12-24." }), "It sails under its own power and holds its own place at sea, for rockets that leave from Hainan's commercial launch site. Its landing deck stands out over both sides of its hull, between two rows of walls against the blast. It is drawn as it was at its launch, with its deck still in its first coat of paint, and its stern is drawn plain, since it was not finished in the one photograph of it.", { "Hull length": m(140, T, { brief: "over everything", note: "130 metres is given as well, for the hull." }), "Hull width": m(40, T), "Hull depth": m(9.6, T), "Deck width": m(52, T) }, from("Its name is written with the Chinese characters for sky and for lifting.", "baird-tianju")),
];
