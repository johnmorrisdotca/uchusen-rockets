// The flight page: pick a real flight, watch it, follow one of its craft and choose the camera. The picture, its numbers and its time bar are the package's <uchusen-replay>; the choices are the family's buttons, and the address keeps them.
import { flightSky } from "./flight-sky.ts";
import "@johnmorrisdotca/kazoku-ui/choice-buttons/define";
import "@johnmorrisdotca/kazoku-ui/replay-bar/define";
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import type { ChoiceButtonsElement } from "@johnmorrisdotca/kazoku-ui/choice-buttons/element";
import type { ReplayBarElement } from "@johnmorrisdotca/kazoku-ui/replay-bar/element";
import type { ViewControlsElement } from "@johnmorrisdotca/kazoku-ui/view-controls/element";
import { FLIGHT_PATHS, type FlightPathEntry } from "../src/flightpath/catalogue.ts";
import { type Reader, type ReplayState, setReplayAssets, type UchusenReplay } from "../src/replay/index.ts";
import { bindStage, type ViewDetail } from "./viewBinder.ts";
import { LENS_MARKS, lensText } from "../src/replay/words.ts";
import { WORDS } from "./words.ts";

setReplayAssets(new URL("assets/", document.baseURI).href);

/** How much of the end to show for a lost craft or one that stays in orbit, seconds. */
const LAST = 120;

/** The clocks of the launch sites: Starbase, and Cape Canaveral. */
const ZONES: Readonly<Record<string, string>> = { starship: "America/Chicago", "falcon-9": "America/New_York", "falcon-heavy": "America/New_York" };

const word = (language: "en" | "ja", key: string): string => WORDS[language][key] ?? key;
const chosen = (): "en" | "ja" => ((window as unknown as { uchusenLanguage?: { lang?: string } }).uchusenLanguage?.lang === "ja" ? "ja" : "en");
const find = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const address = createAddressState({ defaults: { flight: FLIGHT_PATHS[0].id, follow: "", second: "", camera: "chase", "second-camera": "chase", inset: "", "inset-size": "small", "inset-side": "right", turn: "circle", speed: "1", coast: "fast", t: "", play: "" } });
const replay = find<UchusenReplay>("replay");
const bar = find<ReplayBarElement>("replay-bar");
const flights = find("flight");
const choices = { follow: find<ChoiceButtonsElement>("follow"), camera: find<ChoiceButtonsElement>("camera"), hull: find<ChoiceButtonsElement>("hull"), coast: find<ChoiceButtonsElement>("coast"), turn: find<ChoiceButtonsElement>("turn") };
const skyRows = flightSky(replay, find("hull-key"));
const events = find("events");
const about = find("about");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

const entry = (): FlightPathEntry => FLIGHT_PATHS.find((one) => one.id === replay.flight) ?? FLIGHT_PATHS[0];
const both = (key: string) => ({ label: word("en", key), labelJa: word("ja", key) });
choices.coast.options = ["fast", "flown"].map((value) => ({ value, ...both(`rpCoast_${value}`) }));
choices.turn.options = ["circle", "look"].map((value) => ({ value, ...both(`rpTurn_${value}`) }));
choices.turn.value = address.get("turn") === "look" ? "look" : "circle";

/** What was asked for before the flight had come: a time, or the way home. */
let ask: number | "landing" | null = Number.isFinite(Number.parseFloat(address.get("t") ?? "")) ? Number.parseFloat(address.get("t")!) : "landing";

/** The words that the language script does not fill: the flight's own. */
function speak(): void {
  const language = chosen();
  replay.lang = language;
  for (const [key, node] of Object.entries(choices)) {
    node.lang = language;
    node.words = { group: word(language, `rp_${key}`) };
  }
  bar.lang = language;
  const one = entry();
  const route = find<HTMLAnchorElement>("route");
  const orbit = one.id === "starship-flight-16";
  const separation = one.rocket === "falcon-9";
  route.hidden = !orbit && !separation;
  if (!route.hidden) {
    route.href = orbit ? "land.html?landing=starship&start=orbit" : "mission.html?start=separation";
    route.dataset.say = orbit ? "ldFromOrbit" : "ldFromSeparation";
    route.textContent = word(language, route.dataset.say);
  }
  const crafts = (["stack", "booster", "ship"] as const).filter((craft) => one.ends[craft]);
  const heavy = one.rocket === "falcon-heavy";
  const name = (craft: "stack" | "booster" | "ship"): string => (one.rocket === "starship" || craft === "stack" ? craft : craft === "booster" ? "stage" : "second");
  const flown = replay.crafts;
  choices.follow.options = flown.map((craft) => ({ value: craft.id, label: craft.name, labelJa: craft.name }));
  choices.follow.hidden = flown.length < 2;
  choices.follow.value = replay.follow;
  cameras();
  find("hull-key").textContent = `${lensText("known", language)}${language === "ja" ? "　" : "  "}${lensText("chosen", language)}`;
  // the launch site's own day
  const day = replay.liftoff ? word(language, `rpDay_${one.rocket}`).replace("{day}", new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: ZONES[one.rocket] ?? "UTC" }).format(new Date(replay.liftoff))) : "";
  about.textContent = [day, ...(heavy ? [word(language, "rpTold_heavy")] : crafts).map((craft) => (heavy ? craft : word(language, `rpTold_${name(craft as (typeof crafts)[number])}_${one.ends[craft as (typeof crafts)[number]]}`))), one.rocket === "starship" ? "" : word(language, "rpStand")].filter(Boolean).map((one) => one.replace(/[.。]$/, "") + (language === "ja" ? "。" : ".")).join(language === "ja" ? "" : " ");
  find("landings").replaceChildren(
    ...(flown.length ? flown : [{ id: "ship", name: "", ending: "lost" }]).map((craft) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip fam-chip";
      button.dataset.landing = craft.id;
      button.textContent = word(language, `rp${craft.ending === "lost" ? "Last" : craft.ending === "orbit" ? "Orbit" : "Landing"}${craft.name ? "Of" : ""}`).replace("{craft}", craft.name);
      button.addEventListener("click", () => {
        replay.setAttribute("follow", craft.id);
        start("landing");
        replay.play();
      });
      return button;
    }),
  );
  fly();
  list();
}

/** The cameras for the craft that is followed: the tower's is the drone ship's where a stage lands on one, and the landing pad's for a booster that lands on land. */
function cameras(): void {
  const pad = replay.crafts.find(({ id }) => id === replay.follow)?.pad;
  choices.camera.options = ["chase", "ground", "tower", "board", "map"].map((value) => ({ value, ...both(`rpCamera_${value !== "tower" ? value : pad ? "pad" : entry().rocket !== "starship" ? "deck" : value}`) }));
  choices.camera.value = replay.camera;
  choices.hull.options = replay.hullCameras.map(({ id, name, basis }) => ({ value: id, label: `${LENS_MARKS[basis]} ${name.en}`, labelJa: `${LENS_MARKS[basis]} ${name.ja}` }));
}

/** A grid of the flights, each with its number and, under it, how its ship ended; another rocket's flight is as wide as two of them. */
function fly(): void {
  const language = chosen();
  flights.replaceChildren(
    ...FLIGHT_PATHS.map((one) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip fam-chip";
      button.dataset.flight = one.id;
      const [number, end] = [document.createElement("b"), document.createElement("small")];
      number.textContent = one.rocket === "starship" ? one.id.split("-").pop()! : word(language, `rpFlight_${one.rocket}`);
      end.textContent = word(language, `rpEnd_${one.rocket === "starship" ? (one.ends.ship ?? one.ends.booster ?? one.ends.stack) : one.rocket === "falcon-heavy" ? "heavy" : one.ends.booster}`);
      if (one.rocket !== "starship") button.classList.add("wide");
      button.append(number, " ", end);
      button.addEventListener("click", () => pick(one.id));
      return button;
    }),
  );
  chose();
}

const chose = (): void => {
  for (const button of flights.children) button.setAttribute("aria-pressed", String((button as HTMLElement).dataset.flight === replay.flight));
};

/** One button for each event of every craft, a row for each craft; a press goes there and follows that craft. */
function list(): void {
  const rows = [{ id: "both", name: word(chosen(), "rpRocket") }, ...replay.crafts].map(({ id, name }) => ({ name, own: replay.events.filter((event) => event.craft === id) }));
  events.replaceChildren(
    ...rows.filter(({ own }) => own.length).sort((a, b) => a.own[0]!.t - b.own[0]!.t).map(({ name, own }) => {
      const [row, of, chips] = [document.createElement("div"), document.createElement("span"), document.createElement("div")];
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", name);
      of.setAttribute("aria-hidden", "true");
      of.textContent = name;
      chips.className = "chips";
      for (const event of own) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "chip fam-chip";
        button.dataset.event = event.id;
        button.textContent = event.name;
        button.addEventListener("click", () => replay.jump(event.id));
        chips.append(button);
      }
      row.append(of, chips);
      return row;
    }),
  );
  mark();
}

/** The event that was passed last is the one that is on. */
function mark(): void {
  const last = replay.passed;
  for (const button of events.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.event === last));
}

function start(from: number | "landing"): void {
  if (from !== "landing") {
    replay.seek(from);
    return;
  }
  const craft = replay.crafts.find(({ id }) => id === replay.follow);
  if (!craft || craft.ending === "lost" || craft.ending === "orbit") {
    replay.seek(replay.end - LAST);
    return;
  }
  // Start before the burn that takes the ship out of orbit, including the whole burn.
  const own = replay.events.filter(({ craft: id }) => id === craft.id);
  const entry = own.find(({ id }) => id === "entry");
  const deorbit = own.find(({ id }) => id === "deorbit");
  const before = entry && own.findLast(({ t }) => t < entry.t);
  replay.seek((deorbit?.t ?? before?.t ?? craft.parted) - 2);
}

function pick(id: string): void {
  if (id === replay.flight) return;
  for (const name of ["follow", "second"]) replay.removeAttribute(name);
  // Clearing the old craft can send a ready event for the old flight.
  ask = "landing";
  replay.setAttribute("flight", id);
  chose();
  address.setMany({ flight: id, follow: null, second: null, t: null });
}

for (const key of ["follow", "camera", "coast"] as const)
  choices[key].addEventListener("kazoku-choicechange", ((event: CustomEvent<{ value: string; reason: string }>) => {
    if (event.detail.reason === "user") replay.setAttribute(key, event.detail.value);
  }) as EventListener);
choices.hull.addEventListener("kazoku-choicechange", ((event: CustomEvent<{ value: string; reason: string }>) => {
  if (event.detail.reason === "user") replay.setAttribute("camera", `board:${event.detail.value}`);
}) as EventListener);
// the tower pressed once more, while the ground's camera stands in for it, is the tower's and stays so
choices.camera.addEventListener("click", () => {
  if (choices.camera.value === "tower" && replay.camera === "tower") replay.setAttribute("camera", "tower");
});
bar.addEventListener("kazoku-replay", ((event: CustomEvent<{ action: string; reason: string }>) => {
  if (event.detail.reason !== "user") return;
  if (event.detail.action === "play") replay.play();
  else if (event.detail.action === "pause") replay.pause();
  else if (event.detail.action === "start") replay.seek(replay.start);
}) as EventListener);
bar.addEventListener("kazoku-speedchange", ((event: CustomEvent<{ value: number; reason: string }>) => {
  if (event.detail.reason === "user") replay.setAttribute("speed", String(event.detail.value));
}) as EventListener);
find("whole").addEventListener("click", () => {
  start(replay.start);
  replay.play();
});

/** How the reader has moved the main picture's camera. */
let view: Reader = { yaw: 0, tilt: 0, zoom: 1, pan: 0, nod: 0, roll: 0 };
/** The bar's own numbers, as it said them last or was told them. */
let said = { yaw: 0, tilt: 0, roll: 0, zoom: 1, panX: 0, panY: 0 };
/** The bar is speaking: it is told nothing until it has done so. */
let hears = false;
const looksAround = (): boolean => choices.turn.value === "look";
/** Tells the bar how the camera stands. */
function tell(): void {
  const { yaw, tilt, pan, nod, roll, zoom } = view;
  const detail = looksAround() ? { yaw: pan, tilt: nod, roll, zoom } : { yaw, tilt, roll, zoom };
  said = { ...said, ...detail };
  replay.dispatchEvent(new CustomEvent("kazoku-viewshow", { detail }));
}

function turn({ reason = "", final, ...numbers }: ViewDetail): void {
  const [before, now] = [said, { ...said, ...numbers }];
  said = now;
  hears = true;
  if (reason === "centre") replay.centre();
  else if (reason === "fit") replay.look({ zoom: 1, pan: 0, nod: 0 });
  else {
    const [yaw, tilt] = [now.yaw - before.yaw - 360 * Math.round((now.yaw - before.yaw) / 360), now.tilt - before.tilt];
    // what is under the pointer goes along with it, so the camera turns the other way
    const way = reason === "drag" ? -1 : 1;
    const to = looksAround() ? { ...view, pan: view.pan + way * yaw, nod: view.nod + way * tilt } : { ...view, yaw: view.yaw + yaw, tilt: view.tilt + tilt };
    // a zoom by the wheel or a button leaves the craft where it is; fingers and drags move the picture along
    if (["drag", "pinch", "wheel", "pan"].includes(reason)) {
      const degrees = 180 / Math.PI / (replay.grab || 1);
      to.pan -= (now.panX / now.zoom - before.panX / before.zoom) * degrees;
      to.nod += (now.panY / now.zoom - before.panY / before.zoom) * degrees;
    }
    // two fingers that turn a little do not tip the horizon
    replay.look({ ...to, zoom: now.zoom, roll: reason === "pinch" ? view.roll : now.roll });
  }
  hears = false;
  if (final !== false) tell();
}

let shown = "";
let aboard = "";
replay.addEventListener("uchusen-replay", ((event: CustomEvent<ReplayState>) => {
  const state = event.detail;
  if (!state.ready) return;
  const crafts = replay.crafts;
  const landingFollow = entry().rocket === "falcon-9" ? "booster" : crafts[0]?.id;
  if (ask !== null) {
    const [from, moving] = [ask, address.get("play") !== "0" && !reduced.matches];
    ask = null;
    if (from === "landing" && landingFollow && state.follow !== landingFollow && !replay.hasAttribute("follow")) replay.setAttribute("follow", landingFollow);
    start(from);
    if (moving) replay.play();
    return;
  }
  bar.playing = state.playing;
  const turned = JSON.stringify(view) !== JSON.stringify(state.view);
  view = state.view;
  if (turned && !hears) tell();
  if (state.flight !== shown) {
    shown = state.flight;
    speak();
  }
  // a camera on the fairing goes with it
  const now = `${state.follow} ${replay.hullCameras.length}`;
  if (now !== aboard) {
    aboard = now;
    cameras();
  }
  choices.follow.value = state.follow;
  mark();
  for (const row of skyRows) row.hidden = state.flat;
  choices.camera.hidden = find("view-bar").hidden = state.flat;
  choices.camera.value = state.camera;
  choices.hull.hidden = find("hull-key").hidden = !state.hullCamera;
  if (state.hullCamera) choices.hull.value = state.hullCamera;
  choices.coast.value = state.hurry ? "fast" : "flown";
  address.setMany({ flight: state.flight, follow: state.follow === landingFollow || !crafts.length ? null : state.follow, second: crafts.length > 2 ? replay.getAttribute("second") : null, camera: state.hullCamera ? `board:${state.hullCamera}` : state.camera, "second-camera": state.secondHullCamera ? `board:${state.secondHullCamera}` : (replay.getAttribute("second-camera") ?? state.secondCamera), inset: state.inset ? null : "off", "inset-size": state.insetSize, "inset-side": state.insetSide, speed: state.speed, coast: state.hurry ? "fast" : "flown", play: state.playing || state.ended ? null : "0", t: state.playing || state.ended ? null : Math.round(state.t) });
}) as EventListener);

for (const [name, value] of [["flight", address.get("flight")], ["follow", address.get("follow")], ["second", address.get("second")], ["camera", address.get("camera")], ["second-camera", address.get("second-camera")], ["inset", address.get("inset")], ["inset-size", address.get("inset-size")], ["inset-side", address.get("inset-side")], ["speed", address.get("speed")], ["coast", address.get("coast")]] as const) if (value) replay.setAttribute(name, value);
bar.setAttribute("speed", String(replay.speed));
// the bar stands beside the picture, not on it, so it takes the page's colour and not the picture's
const viewBar = bindStage(replay, turn);
viewBar.style.setProperty("--kazoku-surface", "var(--surface)");
// a double press on a zoomed picture brings it back to its craft, not only out
replay.addEventListener("kazoku-doublepress", ((event: CustomEvent<{ next: number }>) => {
  if (event.detail.next !== 1) return;
  event.preventDefault();
  (viewBar as ViewControlsElement).fit();
}) as EventListener);
replay.addEventListener("pointerdown", () => viewBar.setAttribute("grab-radius", String(looksAround() ? replay.grab : 0)), { capture: true });
choices.turn.addEventListener("kazoku-choicechange", () => {
  // round the craft again: the camera looks at it once more
  if (!looksAround()) replay.centre({ ...view, pan: 0, nod: 0 });
  tell();
  address.setMany({ turn: choices.turn.value });
});
speak();
document.addEventListener("kazoku-languagechange", () => queueMicrotask(speak));
