// The journey page: choose a start, an end and a craft, then fly the trip. The line views draw with one 2D canvas and the package's own line drawing. The painted side view is the package's element, loaded the first time it is asked for and dropped on leaving. Painted Earth is the same Chikyu globe as the compare page. The other planets are wakusei stills, so they give the context back.
// It asks for a frame only while the trip plays and the page can be seen, at most 30 a second, and never when nothing moves.
import { ROCKETS, SOURCES } from "../src/index.ts";
import {
  astronomicalUnits,
  bestDate,
  burnTimer,
  CRAFTS,
  craftOf,
  duration,
  gWords,
  ignition,
  kilometres,
  lightTime,
  percentOfLight,
  planTrip,
  playSeconds,
  preheat,
  speedWords,
  stageOf,
  stateAt,
  tonnesWords,
  windows,
  type Craft,
  type PlaySpeed,
  type Quantity,
  type State,
} from "../src/journey/index.ts";
import { assistApplies, assistWindows, routeAt, routePoint, swingPoint } from "../src/journey/assist.ts";
import { conicPoint } from "../src/journey/lunar.ts";
import { cmbAhead, transferPoint } from "../src/journey/physics.ts";
import { buildCoast, drawCoast, type CoastArt } from "./journey-coast.ts";
import { WAKUSEI_SOURCE as SOURCE } from "./journey-bodies.ts";
import { hidePainted, showPainted } from "./journey-painted.ts";
import { mountShipPicker } from "./pickerView.ts";
import { viewOf, stagedSvg } from "./journey-craft.ts";
import { BODIES } from "@johnmorrisdotca/wakusei-planets";
import type { WakuseiBody } from "@johnmorrisdotca/wakusei-planets/element";
import { paintEarthDisc, type EarthShow } from "./earth.ts";
import { loadBody } from "./sky.ts";
import { bindStage, placeZoom } from "./viewBinder.ts";
import { WORDS } from "./words.ts";
import "@johnmorrisdotca/kazoku-ui/wide-layout/define";
import "@johnmorrisdotca/kazoku-ui/speed-buttons/define";
import { bodySpan, forwardStar, perceivedSpan } from "../src/journey/forward.ts";
import { chip, PAGE_LOOK } from "./chip.ts";
import { planRoute, positionKm, type PlannedTrip } from "../src/journey/trip.ts";
import { passingPlanets, passAt } from "./journey-passes.ts";

const byId = <T extends Element = HTMLElement>(id: string): T => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`no #${id}`);
  return node as unknown as T;
};
type Chooser = { word(key: string): string | undefined; lang: string };
const say = (key: string, values: Record<string, string | number> = {}): string => {
  const chooser = (window as unknown as { uchusenLanguage?: Chooser }).uchusenLanguage;
  return (chooser?.word(key) ?? WORDS.en[key] ?? key).replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
};
const japanese = () => document.documentElement.lang === "ja";
const NS = "http://www.w3.org/2000/svg";
const svgEl = (tag: string, attrs: Record<string, string | number> = {}, text?: string): SVGElement => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  if (text !== undefined) node.textContent = text;
  return node;
};
const setText = (node: Element, text: string): void => {
  if (node.textContent !== text) node.textContent = text;
};
const reduced = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A planet turns on its own axis, in its own direction, a full turn in about ten minutes. A reader who prefers less motion gets it still. */
const CALM_TURN = 360 / 600;
const turnOf = (id: string): string => {
  if (reduced()) return "0";
  const hours = (BODIES as Record<string, { rotationHours?: number }>)[id]?.rotationHours ?? 24;
  return String(Math.sign(hours || 1) * CALM_TURN);
};
const VIEWS = ["side", "front", "rear", "cockpit", "chase", "orbit", "map"] as const;
type JourneyView = (typeof VIEWS)[number];
const VIEW_WORD: Record<JourneyView, string> = { side: "jSide", front: "jFront", rear: "jRear", cockpit: "jCockpit", chase: "jChase", orbit: "jOrbit", map: "jMap" };
const isView = (value: string | null): value is JourneyView => VIEWS.some((view) => view === value);
const C_MS = 299_792_458;
const DAY = 86_400_000;
const AU_KM = 149_597_870.7;

// ---- the choices, kept in the address ----
const query = new URLSearchParams(location.search);
const stopIds = SOURCE.stops.map((stop) => stop.id);
const pickOf = (key: string, allowed: readonly string[], fallback: string): string => (allowed.includes(query.get(key) ?? "") ? (query.get(key) as string) : fallback);
const todayUtc = (): number => {
  const text = query.get("date");
  if (text && /^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const date = Date.parse(`${text}T00:00:00Z`);
    if (Number.isFinite(date) && new Date(date).toISOString().startsWith(text)) return date;
  }
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
};
const askedView = query.get("view");
const choice = {
  from: pickOf("from", stopIds, "earth"),
  to: pickOf("to", stopIds, "mars"),
  craft: pickOf("craft", CRAFTS.map((craft) => craft.id), "falcon-heavy"),
  pull: query.get("pull") === "1" ? "1" : "ship",
  via: query.get("via") === "jupiter" ? "jupiter" : "direct",
  planning: query.get("plan") === "1",
  route: (query.get("via") ?? "").split(","),
  planets: query.get("planets") === "demo" ? "demo" : query.get("planets") === "real" ? "real" : "",
  when: Math.floor(Math.max(0, Math.min(3, Number(query.get("w") ?? 0) || 0))),
  view: isView(askedView) ? askedView : query.get("plan") === "1" ? "map" : "side",
  look: query.get("look") === "line" ? "line" : PAGE_LOOK,
  size: query.get("size") === "true" ? "true" : "perceived",
  hold: query.get("hold") === "1",
  base: todayUtc(),
  dated: query.has("date"),
};
if (choice.to === choice.from) choice.to = choice.from === "earth" ? "mars" : "earth";
/** The trip opens playing, unless the address holds it (`play=0` or `speed=0`, which a reader's Pause writes) or the reader asked for less motion. */
let held = query.get("play") === "0" || query.get("speed") === "0" || (choice.planning && !query.has("play"));
let speed: PlaySpeed = [0.5, 1, 2, 4].includes(Number(query.get("speed"))) ? (Number(query.get("speed")) as PlaySpeed) : 1;
const speedButtons = byId<HTMLElement & { value: number }>("speeds");
speedButtons.value = speed;
speedButtons.addEventListener("kazoku-speedchange", (event) => {
  const detail = (event as CustomEvent<{ value: number; reason: string }>).detail;
  if (detail?.reason === "user" && detail.value !== speed) setSpeed(detail.value as PlaySpeed);
});

function writeAddress(): void {
  const next = new URLSearchParams();
  next.set("from", choice.from);
  next.set("to", choice.to);
  next.set("craft", choice.craft);
  if (choice.pull === "1" && craftNow().drive === "continuous") next.set("pull", "1");
  if (choice.planning) {
    next.set("plan", "1");
    if (choice.route.length) next.set("via", choice.route.join(","));
    next.set("date", new Date(choice.base).toISOString().slice(0, 10));
    if (!held) next.set("play", "1");
  } else if (choice.via === "jupiter" && assistApplies(choice.from, choice.to, craftNow().drive)) next.set("via", "jupiter");
  if (choice.planets) next.set("planets", choice.planets);
  if (choice.when > 0) next.set("w", String(choice.when));
  if (!choice.planning && choice.dated) next.set("date", new Date(choice.base).toISOString().slice(0, 10));
  if (choice.view !== "side" || choice.planning) next.set("view", choice.view);
  if (choice.look === "line") next.set("look", "line");
  if (choice.size === "true") next.set("size", "true");
  if (choice.hold) next.set("hold", "1");
  if (speed !== 1) next.set("speed", String(speed));
  if (held) next.set("play", "0");
  const current = new URLSearchParams(location.search);
  for (const key of ["picker", "picker-at", "layout"]) {
    const value = current.get(key);
    if (value !== null) next.set(key, value);
  }
  const wide = current.get("wide");
  if (wide !== null) next.set("wide", wide);
  const text = `${location.pathname}?${next.toString()}`;
  history.replaceState(null, "", text);
}

// ---- the plan ----
interface Option {
  id: string;
  label: string;
  ms: number;
  planned?: PlannedTrip;
}
let options: Option[] = [];
let trip!: PlannedTrip;
let total = 1;
let spanNear = { from: 1, dest: 1 };
let spanFar = { from: 2, dest: 2 };
const stopName = (id: string): string => {
  const stop = SOURCE.stops.find((one) => one.id === id);
  return stop ? (japanese() ? stop.name.ja : stop.name.en) : id;
};
function fromDistanceKm(state: State): number {
  const radius = SOURCE.stops.find((one) => one.id === trip.from)?.radiusKm ?? 6371;
  const id = state.phase.id;
  if (id === "preheat" || id === "ignition") return radius;
  if (id === "ascent") {
    const park = trip.ballistic?.parkKm ?? radius;
    return radius + (park - radius) * state.fraction;
  }
  const body = positionKm(SOURCE, trip.from, state.dateMs, trip.frame);
  const [x, y, z] = state.positionKm;
  return Math.max(radius, Math.hypot(x - body[0], y - body[1], z - body[2]));
}
const PLAY_ICON = "M4 2.2 13 8 4 13.8z";
const PAUSE_ICON = "M3 2h3.2v12H3zM9.8 2H13v12H9.8z";
let planetLoad: Promise<string> | null = null;

function loadPlanets(): Promise<string> {
  planetLoad ??= Promise.all([import("@johnmorrisdotca/wakusei-planets/element"), import("@johnmorrisdotca/wakusei-planets/saturn")]).then(([element]) => element.TEXTURE_FAR_BASE);
  return planetLoad;
}

let sharpQueue: Promise<void> = Promise.resolve();

/** Draws the planet live until its painted map is in, then keeps that picture and gives the context back. A still taken before the map arrives is the soft shaded ball. */
function sharpen(body: WakuseiBody): void {
  sharpQueue = sharpQueue
    .then(async () => {
      if (!body.isConnected) return;
      const painted = body.getAttribute("look") === "painted";
      if (!(await body.goLive())) return;
      for (let i = 0; i < 40 && body.isConnected; i += 1) {
        const width = body.stats.textureWidth;
        if (!painted || width >= 1024 || (width >= 512 && i >= 12)) break;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (body.isConnected) body.rest();
    })
    .catch(() => undefined);
}

const earthDiscs = new Map<string, EarthShow>();
const PLANET_PX = "640";

function mountPlanet(node: HTMLElement, id: string): void {
  if (id === "earth") {
    delete node.dataset.planet;
    node.querySelector("wakusei-body")?.remove();
    if (node.querySelector("chikyu-earth-realistic")) return;
    earthDiscs.get(node.id)?.stop();
    earthDiscs.set(node.id, paintEarthDisc(node));
    return;
  }
  if (node.dataset.planet === id) return;
  node.dataset.planet = id;
  earthDiscs.get(node.id)?.stop();
  earthDiscs.delete(node.id);
  node.querySelector("chikyu-earth-realistic")?.remove();
  node.querySelector("wakusei-body")?.remove();
  void Promise.all([loadPlanets(), loadBody(id)]).then(([far]) => {
    if (node.dataset.planet !== id || !node.isConnected) return;
    const body = document.createElement("wakusei-body");
    body.setAttribute("live", "off");
    body.setAttribute("turn", turnOf(id));
    body.setAttribute("labels", "off");
    body.setAttribute("fit", "tight");
    body.setAttribute("size", PLANET_PX);
    const maps = new URL("bodies/", document.baseURI).href;
    body.setAttribute("texture-base", maps);
    body.setAttribute("texture-far-base", far);
    body.setAttribute("body", id);
    body.setAttribute("look", id === "venus" ? "realistic" : "painted");
    body.setAttribute("lang", japanese() ? "ja" : "en");
    node.prepend(body);
    sharpen(body as WakuseiBody);
  });
}

function clearPlanet(node: HTMLElement): void {
  delete node.dataset.planet;
  earthDiscs.get(node.id)?.stop();
  earthDiscs.delete(node.id);
  node.querySelector("wakusei-body")?.remove();
  node.querySelector("chikyu-earth-realistic")?.remove();
}

function spanOf(which: "from" | "dest", id: string, distanceKm: number): number {
  const radius = SOURCE.stops.find((one) => one.id === id)?.radiusKm ?? 1000;
  if (choice.size === "true") return bodySpan(radius, distanceKm);
  return perceivedSpan(distanceKm, spanFar[which], spanNear[which]);
}

function placeBody(which: "from" | "dest", id: string, distanceKm: number): void {
  const node = byId(`body-${which}`);
  const stop = SOURCE.stops.find((one) => one.id === id);
  const span = spanOf(which, id, distanceKm);
  const wide = stage.clientWidth || 1;
  node.style.setProperty("--span", span.toFixed(4));
  node.style.setProperty("--fit", ((span * wide) / Number(PLANET_PX)).toFixed(4));
  node.dataset.span = span.toFixed(4);
  if (stop) node.style.setProperty("--ink", stop.colour);
  if (choice.look === "painted") mountPlanet(node, id);
  else clearPlanet(node);
  setText(byId(`body-${which}-name`), stopName(id));
}
const craftNow = (): Craft => craftOf(choice.craft) ?? CRAFTS[0]!;
const craftName = (craft: Craft): string => ROCKETS[craft.rocket]?.name ?? craft.name;
const dateWords = (ms: number, time = false): string =>
  new Intl.DateTimeFormat(japanese() ? "ja" : "en-GB", { year: "numeric", month: "short", day: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}), timeZone: "UTC" }).format(ms) + (time ? " UTC" : "");

function flybys(): string[] {
  if (choice.from !== "earth" || craftNow().drive !== "ballistic") return [];
  const ids = SOURCE.stops.filter((stop) => stop.kind === "planet").map((stop) => stop.id);
  const from = ids.indexOf("earth");
  const to = ids.indexOf(choice.to);
  if (to < 0) return [];
  return to < from ? ids.slice(to + 1, from).reverse() : ids.slice(from + 1, to);
}

function whenOptions(): Option[] {
  const craft = craftNow();
  const base = choice.base;
  if (choice.planning && choice.from === "earth" && craft.drive === "ballistic" && choice.to !== "moon" && choice.to !== "beyond") {
    const found: Option[] = [];
    const first = choice.route[0];
    for (const { dateMs } of windows(SOURCE, "earth", first ?? choice.to, base, first ? 18 : 4)) {
      const route = first ? routeAt(SOURCE, choice.to, choice.route, dateMs) : "direct";
      if (!route) continue;
      const planned = planRoute(SOURCE, craft, choice.to, dateMs, route);
      if (planned.departMs < base) continue;
      found.push({ id: `w${found.length}`, label: dateWords(planned.departMs), ms: dateMs, planned });
      if (found.length === 3) break;
    }
    return found;
  }
  if (!choice.planning && choice.via === "jupiter" && assistApplies(choice.from, choice.to, craft.drive)) {
    const swings = assistWindows(SOURCE, choice.to, base, 3);
    if (swings.length === 0) return [{ id: "w0", label: say("jNoSwing"), ms: base }];
    return swings.map((one, index) => ({ id: `w${index}`, label: dateWords(one.dateMs), ms: one.dateMs }));
  }
  // The Moon travels with the Earth, and the window search uses a heliocentric period. A lunar period would put the windows a month apart, so a departure from the Moon uses the Earth's windows.
  if ((choice.from === "earth" || choice.from === "moon") && craft.drive === "ballistic" && choice.to !== "moon" && choice.to !== "earth" && (!choice.planning || choice.to !== "beyond")) {
    return windows(SOURCE, "earth", choice.to, base, 3).map((one, index) => ({ id: `w${index}`, label: dateWords(one.dateMs), ms: one.dateMs }));
  }
  if (craft.drive === "continuous" && choice.to !== "moon") {
    const best = bestDate(SOURCE, craft, choice.from, choice.to, base, choice.pull === "1" ? 1 : undefined);
    const list = [{ id: "w0", label: say("jSoonest"), ms: base }];
    if (best > base) list.push({ id: "w1", label: say("jShortest"), ms: best });
    return list;
  }
  return [0, 7, 14].map((days, index) => ({ id: `w${index}`, label: dateWords(base + days * DAY), ms: base + days * DAY }));
}

function plan(reuseWindows = false): void {
  const flown = craftNow();
  if (!assistApplies(choice.from, choice.to, flown.drive)) choice.via = "direct";
  choice.route = choice.planning ? flybys().filter((id) => choice.route.includes(id)) : [];
  if (!reuseWindows) options = whenOptions();
  if (choice.when >= options.length) choice.when = 0;
  const date = options[choice.when]?.ms ?? choice.base;
  const planned = options[choice.when]?.planned;
  if (planned) trip = planned;
  else if (choice.planning && !options.length && flown.drive === "ballistic") trip = planRoute(SOURCE, flown, choice.to, date, null);
  else {
    const pull = flown.drive === "continuous" && choice.pull === "1" ? 1 : undefined;
    const via = !choice.planning && choice.via === "jupiter" ? "jupiter" : undefined;
    trip = planTrip(SOURCE, flown, choice.from, choice.to, date, pull, via);
  }
  total = Math.max(1, playSeconds(trip));
  if (trip.verdict.playable && trip.phases.length > 0) {
    const opened = stateAt(trip, SOURCE, 0);
    const closed = stateAt(trip, SOURCE, total);
    const fromOpen = fromDistanceKm(opened);
    const fromShut = fromDistanceKm(closed);
    const destOpen = Math.max(1, opened.toDestinationKm);
    const destShut = Math.max(1, closed.toDestinationKm);
    spanNear = { from: Math.min(fromOpen, fromShut), dest: Math.min(destOpen, destShut) };
    spanFar = { from: Math.max(fromOpen, fromShut, spanNear.from * 1.01), dest: Math.max(destOpen, destShut, spanNear.dest * 1.01) };
  } else {
    spanNear = { from: 1, dest: 1 };
    spanFar = { from: 2, dest: 2 };
  }
}

// ---- the pickers ----
function drawPickers(): void {
  byId("from").replaceChildren(...SOURCE.stops.filter((stop) => stop.id !== choice.to).map((stop) => chip(stopName(stop.id), `from-${stop.id}`, stop.id === choice.from, () => change({ from: stop.id }))));
  byId("to").replaceChildren(...SOURCE.stops.filter((stop) => stop.id !== choice.from).map((stop) => chip(stopName(stop.id), `to-${stop.id}`, stop.id === choice.to, () => change({ to: stop.id }))));
  picker.sync(craftNow());
  const continuous = craftNow().drive === "continuous";
  byId("pull-field").hidden = !continuous;
  const swingChoice = assistApplies(choice.from, choice.to, craftNow().drive);
  const available = flybys();
  byId("via-field").hidden = choice.planning ? available.length === 0 : !swingChoice;
  byId("via-note").hidden = !choice.planning;
  byId("vias").replaceChildren(
    ...(choice.planning
      ? [
          chip(say("jViaDirect"), "via-direct", !choice.route.length, () => change({ route: [] })),
          ...available.map((id) => chip(stopName(id), `via-${id}`, choice.route.includes(id), () => change({
            route: choice.route.includes(id) ? choice.route.filter((one) => one !== id) : [...choice.route, id],
          }))),
        ]
      : swingChoice
      ? [
          chip(say("jViaDirect"), "via-direct", choice.via !== "jupiter", () => change({ via: "direct" })),
          chip(say("jViaJupiter"), "via-jupiter", choice.via === "jupiter", () => change({ via: "jupiter" })),
        ]
      : []),
  );
  byId("pulls").replaceChildren(
    ...(continuous
      ? [
          chip(say("jPullShip"), "pull-ship", choice.pull !== "1", () => change({ pull: "ship" })),
          chip(say("jPullOne"), "pull-1", choice.pull === "1", () => change({ pull: "1" })),
        ]
      : []),
  );
  pullLonger(continuous);
  byId("planner").replaceChildren(chip(say("jPlan"), "plan-flight", choice.planning, () => change({
    planning: !choice.planning,
    route: !choice.planning && choice.via === "jupiter" ? ["jupiter"] : [],
  })));
  byId("departure-field").hidden = !choice.planning;
  byId<HTMLInputElement>("departure").value = new Date(choice.base).toISOString().slice(0, 10);
  byId("no-route").hidden = !choice.planning || options.length !== 0;
  byId("planet-modes").replaceChildren(
    chip(say("jReal"), "planets-real", choice.planets !== "demo", () => setPlanets("real")),
    chip(say("jDemo"), "planets-demo", choice.planets === "demo", () => setPlanets("demo")),
  );
  byId("demo-note").hidden = choice.planets !== "demo";
  byId("when").replaceChildren(...options.map((option, index) => chip(option.label, `when-${index}`, index === choice.when, () => change({ when: index }))));
  byId("views").replaceChildren(...VIEWS.map((view) => chip(say(VIEW_WORD[view]), `view-${view}`, choice.view === view, () => setView(view))));
  const holdButton = byId("hold");
  holdButton.setAttribute("aria-pressed", String(choice.hold));
  const painted = choice.look === "painted";
  byId("looks").replaceChildren(chip(say(painted ? "look_line" : "look_painted"), "look-painted", painted, () => setLook(painted ? "line" : "painted")));
  byId("sizes").replaceChildren(
    chip(say("jSizePerceived"), "size-perceived", choice.size !== "true", () => setSize("perceived")),
    chip(say("jSizeTrue"), "size-true", choice.size === "true", () => setSize("true")),
  );
}

function pullLonger(continuous: boolean): void {
  const node = byId("pull-longer");
  if (!continuous) {
    node.hidden = true;
    return;
  }
  const craft = craftNow();
  const date = options[choice.when]?.ms ?? choice.base;
  const via = choice.via === "jupiter" ? "jupiter" : undefined;
  const rated = choice.pull === "1" ? planTrip(SOURCE, craft, choice.from, choice.to, date, undefined, via) : trip;
  const one = choice.pull === "1" ? trip : planTrip(SOURCE, craft, choice.from, choice.to, date, 1, via);
  const extra = rated.frameS - one.frameS;
  node.hidden = false;
  if (extra > 60) setText(node, say("jPullLonger", { extra: duration(extra) }));
  else if (-extra > 60) setText(node, say("jPullShorter", { extra: duration(-extra) }));
  else setText(node, say("jPullSame"));
}

function change(next: Partial<{ from: string; to: string; craft: string; when: number; pull: "ship" | "1"; via: "direct" | "jupiter"; planning: boolean; route: string[]; base: number }>): void {
  if (next.planning !== undefined) {
    choice.planning = next.planning;
    choice.via = "direct";
  }
  if (next.route) {
    choice.route = next.route;
    choice.when = 0;
  }
  if (next.base !== undefined) {
    choice.base = next.base;
    choice.dated = true;
    choice.when = 0;
  }
  if (choice.planning) {
    held = true;
    choice.view = "map";
  }
  if (next.from !== undefined) {
    choice.from = next.from;
    choice.when = 0;
  }
  if (next.to !== undefined) {
    choice.to = next.to;
    choice.when = 0;
  }
  if (next.craft !== undefined) {
    choice.craft = next.craft;
    choice.when = 0;
  }
  if (next.when !== undefined) choice.when = next.when;
  if (next.pull !== undefined) choice.pull = next.pull;
  if (next.via !== undefined) {
    choice.via = next.via;
    choice.when = 0;
  }
  stop();
  playhead = 0;
  hideSummary();
  start(next.when !== undefined);
  autoplay();
}

function setPlanets(mode: "real" | "demo"): void {
  choice.planets = mode;
  writeAddress();
  drawPickers();
  if (trip.verdict.playable) buildMap();
  draw(true);
}

function setView(view: JourneyView): void {
  choice.view = view;
  stage.dataset.view = view;
  for (const button of byId("views").querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.testid === `view-${view}`));
  writeAddress();
  layout();
  draw(true);
}

function setSize(size: "perceived" | "true"): void {
  choice.size = size;
  writeAddress();
  drawPickers();
  draw(true);
}

function rocketView(): "side" | "front" | "back" {
  if (choice.view === "front") return "front";
  if (choice.view === "rear") return "back";
  return "side";
}

function syncPainted(turn: string, lit: boolean, phase: string): void {
  const host = byId("painted");
  const bar = byId("painted-bar");
  const credit = byId("painted-credit");
  const note = byId("painted-note");
  const on = choice.look === "painted" && choice.view !== "map" && choice.view !== "cockpit";
  stage.dataset.look = choice.look;
  if (!on) {
    if (!host.hidden || host.childElementCount > 0) hidePainted(host, bar, credit);
    note.hidden = true;
    note.textContent = "";
    return;
  }
  const craft = craftNow();
  const shown = stageOf(craft, phase, onPad());
  showPainted(host, bar, credit, { rocket: shown.rocket, variant: shown.variant, view: onPad() && choice.view === "side" ? viewOf(craft) : rocketView(), engines: lit ? "on" : "off" }, turn, craft.drive === "continuous" ? 90 : 45);
  const whole = shown.slots != null;
  note.hidden = !whole;
  note.textContent = whole ? say("jPaintWhole") : "";
}

function setLook(look: "line" | "painted"): void {
  choice.look = look;
  stage.dataset.look = look;
  for (const button of byId("looks").querySelectorAll("button")) button.setAttribute("aria-pressed", String(choice.look === "painted"));
  writeAddress();
  layout();
  draw(true);
}

function setSpeed(value: PlaySpeed): void {
  speed = value;
  if (speedButtons.value !== value) speedButtons.value = value;
  writeAddress();
}

// ---- the stage ----
const stage = byId("stage");
const picker = mountShipPicker(stage, craftNow(), (choice) => {
  const craft = CRAFTS.find((one) => one.rocket === choice.rocket && one.variant === choice.variant);
  if (craft) change({ craft: craft.id });
}, { inline: byId<HTMLElement>("crafts"), choices: CRAFTS });
const picture = byId("jr-picture");
// Ctrl or Command and the wheel zoom the drawing. The painted model has its own bar and zooms with the same wheel, about the same point; a move of the stage that keeps its zoom (the wheel, a drag) carries the model's
// layer with the picture, and Fit puts it back.
const paintedLayer = byId("painted");
let stageWas = { zoom: 1, panX: 0, panY: 0 };
let layerAt = { x: 0, y: 0 };
bindStage(stage, (detail) => {
  placeZoom(picture, detail);
  const now = { zoom: detail.zoom ?? 1, panX: detail.panX ?? 0, panY: detail.panY ?? 0 };
  if (now.zoom <= 1 && now.panX === 0 && now.panY === 0) layerAt = { x: 0, y: 0 };
  else if (Math.abs(now.zoom - stageWas.zoom) < 1e-6) layerAt = { x: layerAt.x + now.panX - stageWas.panX, y: layerAt.y + now.panY - stageWas.panY };
  stageWas = now;
  paintedLayer.style.translate = `${layerAt.x}px ${layerAt.y}px`;
}, { overlay: true, flat: true, theme: "dark", controls: "basic", zoomMin: "0.25", zoomMax: "4", testid: "view-bar" });
const sky = byId<HTMLCanvasElement>("sky");
const craftBox = byId("craft");
const pose = { yaw: 0, pitch: 0, roll: 0, nx: 0, ny: 0 };
let poseEase = 0;
function applyPose(): void {
  craftBox.style.setProperty("--yaw", `${pose.yaw.toFixed(2)}deg`);
  craftBox.style.setProperty("--pitch", `${pose.pitch.toFixed(2)}deg`);
  craftBox.style.setProperty("--roll", `${pose.roll.toFixed(2)}deg`);
  craftBox.style.setProperty("--nx", `${pose.nx.toFixed(1)}px`);
  craftBox.style.setProperty("--ny", `${pose.ny.toFixed(1)}px`);
  craftBox.dataset.yaw = String(Math.round(pose.yaw));
}
function easePose(): void {
  if (choice.view === "orbit" || choice.hold || reduced()) return;
  const from = { ...pose };
  const began = performance.now();
  const token = ++poseEase;
  const step = (now: number): void => {
    if (token !== poseEase) return;
    const t = Math.min(1, (now - began) / 320);
    const left = 1 - t;
    pose.yaw = from.yaw * left;
    pose.pitch = from.pitch * left;
    pose.roll = from.roll * left;
    pose.nx = from.nx * left;
    pose.ny = from.ny * left;
    applyPose();
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
let drag: { x: number; y: number; nudge: boolean } | null = null;
craftBox.addEventListener("pointerdown", (event) => {
  if (choice.view === "map" || choice.view === "cockpit") return;
  if ((event.target as Element).closest("button")) return;
  drag = { x: event.clientX, y: event.clientY, nudge: event.altKey };
  poseEase += 1;
  craftBox.setPointerCapture(event.pointerId);
});
craftBox.addEventListener("pointermove", (event) => {
  if (!drag) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  drag.x = event.clientX;
  drag.y = event.clientY;
  if (drag.nudge) {
    pose.nx += dx;
    pose.ny += dy;
  } else if (event.shiftKey) pose.roll += dx * 0.45;
  else {
    pose.yaw += dx * 0.45;
    pose.pitch = Math.max(-80, Math.min(80, pose.pitch + dy * 0.35));
  }
  applyPose();
});
const endDrag = (): void => {
  if (!drag) return;
  drag = null;
  easePose();
};
craftBox.addEventListener("pointerup", endDrag);
craftBox.addEventListener("pointercancel", endDrag);
byId("hold").addEventListener("click", () => {
  choice.hold = !choice.hold;
  byId("hold").setAttribute("aria-pressed", String(choice.hold));
  writeAddress();
  if (!choice.hold) easePose();
});
const mapSvg = byId<SVGSVGElement>("map");
const routeSvg = byId<SVGSVGElement>("route");
let litNow = false;
let stageNow = "";

/** A ballistic craft leaving the Moon is already in orbit, so the drawing is the payload, seen from the side, for the whole trip. */
function onPad(): boolean {
  return !(trip.from === "moon" && craftNow().drive === "ballistic");
}

let faceNow = "";

function setCraft(lit: boolean, phase = "ascent"): void {
  litNow = lit;
  const facing = choice.view === "front" ? "front" : choice.view === "rear" ? "back" : "side";
  faceNow = facing;
  const shown = stagedSvg(craftNow(), phase, lit, onPad(), facing);
  stageNow = shown.stage.name;
  const template = document.createElement("template");
  template.innerHTML = shown.svg;
  craftBox.replaceChildren(template.content);
  craftBox.setAttribute("aria-label", `${craftName(craftNow())}: ${shown.stage.name}`);
  craftBox.dataset.stage = shown.stage.name;
  layout();
}

function layout(): void {
  const box = stage.getBoundingClientRect();
  const paintedSide = stage.dataset.look === "painted" && stage.dataset.view === "side";
  const topBand = 96;
  // The speed readout and what is under it (the view controls on a phone) are kept clear of the painted craft.
  const bottomBand = Math.max(168, Math.round(box.bottom - byId("speed").getBoundingClientRect().top) + 4);
  const sideBand = 12;
  const roomW = Math.max(120, box.width - sideBand * 2);
  const roomH = Math.max(96, box.height - topBand - bottomBand);
  const turn = (parseFloat(craftBox.style.getPropertyValue("--turn")) || 90) * Math.PI / 180;
  const across = Math.abs(Math.sin(turn)) + 0.75 * Math.abs(Math.cos(turn));
  const down = Math.abs(Math.cos(turn)) + 0.75 * Math.abs(Math.sin(turn));
  const length = paintedSide ? Math.min(roomW / across, roomH / down) : Math.max(120, Math.min(box.width * 0.86, box.height * 1.45));
  stage.style.setProperty("--len", `${Math.round(length)}px`);
  if (paintedSide) stage.style.setProperty("--craft-y", `${Math.round(topBand + (box.height - topBand - bottomBand) / 2)}px`);
  const ratio = Math.min(2, devicePixelRatio || 1);
  const w = Math.round(box.width * ratio);
  const h = Math.round(box.height * ratio);
  if (sky.width !== w || sky.height !== h) {
    sky.width = w;
    sky.height = h;
  }
}

// the stars: placed by a fixed seed so every visit and every picture has the same sky
const stars = (() => {
  let seed = 20261104;
  const next = (): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: 460 }, () => ({ x: next(), y: next(), size: 0.6 + next() * 1.6, alpha: 0.25 + next() * 0.7, depth: 0.3 + next() * 1.2, warm: next() < 0.16 }));
})();
let skyOffset = 0;

function drawSky(streak: number, forward: boolean, beta: number): void {
  const ctx = sky.getContext("2d");
  if (!ctx) return;
  const w = sky.width;
  const h = sky.height;
  const ratio = w / Math.max(1, stage.clientWidth);
  ctx.clearRect(0, 0, w, h);
  for (const star of stars) {
    if (forward) {
      const place = forwardStar(star.x, star.y, beta);
      const red = Math.round(255 - place.blue * 90);
      const green = Math.round(200 + place.blue * 30);
      const blue = Math.round(170 + place.blue * 85);
      ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${star.alpha})`;
      const size = Math.max(1, star.size * ratio * (1 + place.blue * beta));
      ctx.fillRect(place.x * w, place.y * h, size, size);
      continue;
    }
    const x = (((star.x * w - skyOffset * star.depth * ratio) % w) + w) % w;
    const y = star.y * h;
    ctx.fillStyle = star.warm ? `rgba(255, 214, 160, ${star.alpha})` : `rgba(206, 224, 255, ${star.alpha})`;
    if (streak > 1) ctx.fillRect(x, y, streak * star.depth * ratio, Math.max(1, star.size * 0.6 * ratio));
    else ctx.fillRect(x, y, star.size * ratio, star.size * ratio);
  }
}

// ---- the map ----
interface MapParts {
  scale: number;
  cx: number;
  cy: number;
  bodies: Map<string, SVGElement>;
  doneLine: SVGElement;
  mark: SVGElement;
  rule: SVGElement;
  ruleText: SVGElement;
  points: [number, number][];
}
let map: MapParts | null = null;

const BODY_COLOUR: Record<string, string> = { sun: "#ffcf4d" };

function buildMap(): void {
  mapSvg.replaceChildren();
  const earthFrame = trip.frame === "earth";
  const W = 1000;
  const H = 560;
  const cx = W / 2;
  const cy = H * 0.46;
  const sunFrame = !earthFrame;
  const ids = sunFrame ? SOURCE.stops.filter((stop) => stop.kind === "planet" && SOURCE.positionAu(stop.id, trip.departMs).length > 0).map((stop) => stop.id) : ["moon"];
  const orbit = (id: string): [number, number][] => {
    const days = id === "moon" ? 27.32 * DAY : ({ mercury: 87.969, venus: 224.701, earth: 365.256, mars: 686.98, jupiter: 4332.589, saturn: 10759.22, uranus: 30685.4, neptune: 60189 }[id] ?? 365.256) * DAY;
    return Array.from({ length: 181 }, (_, i) => {
      const t = trip.departMs + (i / 180) * days;
      if (id === "moon") {
        const p = SOURCE.offsetKm("moon", t);
        return [p[0], p[1]] as [number, number];
      }
      const p = SOURCE.positionAu(id, t);
      return [p[0] * AU_KM, p[1] * AU_KM] as [number, number];
    });
  };
  // In the Earth's frame the Moon's orbit is the whole map: the Earth's own reach is its path round the Sun, which would shrink the Moon to a dot. In the Sun's frame, keep the planets out to the far end of the route and no farther.
  const reach = (id: string): number => Math.max(...orbit(id).map(([x, y]) => Math.hypot(x, y)));
  const farthest = earthFrame ? reach("moon") : Math.max(reach(trip.from), reach(trip.to));
  const labelled = new Set([trip.from, trip.to, ...choice.route, ...(trip.ballistic?.swing ? ["jupiter"] : [])]);
  const shown = sunFrame ? ids.filter((id) => reach(id) <= farthest * 1.02 && (choice.planets !== "demo" || id === trip.from || id === trip.to)) : ids;
  const scale = Math.min(W * 0.4, H * 0.34) / (farthest * 1.04);
  const bodies = new Map<string, SVGElement>();
  const defs = svgEl("defs");
  const glow = svgEl("radialGradient", { id: "jr-sunglow" });
  glow.append(svgEl("stop", { offset: "0", "stop-color": "#ffd77a", "stop-opacity": "0.9" }), svgEl("stop", { offset: "0.4", "stop-color": "#ffb457", "stop-opacity": "0.25" }), svgEl("stop", { offset: "1", "stop-color": "#ffb457", "stop-opacity": "0" }));
  defs.append(glow);
  mapSvg.append(defs);
  const point = (x: number, y: number): [number, number] => [cx + x * scale, cy - y * scale];
  // the orbits
  for (const id of shown) {
    const pts = orbit(id).map(([x, y]) => point(x, y));
    const lit = labelled.has(id);
    mapSvg.append(svgEl("path", { class: lit ? "orbit orbit-lit" : "orbit", d: `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z` }));
  }
  const centre = point(0, 0);
  if (sunFrame) {
    mapSvg.append(svgEl("circle", { cx: centre[0], cy: centre[1], r: 46, fill: "url(#jr-sunglow)" }), svgEl("circle", { cx: centre[0], cy: centre[1], r: 9, fill: "#fff1c4" }));
    mapSvg.append(svgEl("text", { x: centre[0], y: centre[1] + 30, "text-anchor": "middle", class: "warm" }, say("jSun").toUpperCase()));
  } else {
    mapSvg.append(svgEl("circle", { cx: centre[0], cy: centre[1], r: 9, fill: "#4c88c4" }), svgEl("circle", { cx: centre[0] - 2.5, cy: centre[1] - 2.5, r: 4, fill: "#9ed0ff", opacity: 0.8 }));
  }
  // the path
  const pathPoints: [number, number][] = [];
  if (trip.ballistic) {
    const b = trip.ballistic;
    for (let i = 0; i <= 360; i += 1) {
      const t = (b.transitS * i) / 360;
      const p = trip.route ? routePoint(trip.route, t) : b.swing ? swingPoint(b.mu, b.swing, t) : b.conic ? conicPoint(b.mu, b.conic, t) : transferPoint(b.mu, b.r1, b.r2, b.theta0, t);
      const [x, y] = point(p.r * Math.cos(p.theta), p.r * Math.sin(p.theta));
      pathPoints.push([x, y]);
    }
  } else if (trip.continuous) {
    const c = trip.continuous;
    for (let i = 0; i <= 2; i += 1) {
      const f = i / 2;
      pathPoints.push(point(c.from[0] + (c.to[0] - c.from[0]) * f, c.from[1] + (c.to[1] - c.from[1]) * f));
    }
  }
  const ahead = svgEl("path", { class: "path-ahead", d: `M${pathPoints.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}` });
  const doneLine = svgEl("path", { class: "path-done", d: "" });
  mapSvg.append(ahead, doneLine);
  if (choice.planets === "demo") {
    for (const { stop, at } of passingPlanets(SOURCE, trip)) {
      const arc = trip.ballistic?.arc;
      const index = arc ? arc.findIndex((km) => km >= at * trip.pathKm) : 1;
      if (index < 1) continue;
      const [x, y] = pathPoints[index - 1]!;
      const [x1, y1] = pathPoints[index]!;
      const f = arc ? (at * trip.pathKm - arc[index - 1]!) / (arc[index]! - arc[index - 1]!) : at * 2;
      const dot = svgEl("circle", { cx: x + (x1 - x) * f, cy: y + (y1 - y) * f, r: 5, fill: stop.colour, "data-demo-planet": stop.id });
      dot.append(svgEl("title", {}, stopName(stop.id)));
      mapSvg.append(dot);
    }
  }
  for (const encounter of trip.route?.encounters ?? []) {
    const p = routePoint(trip.route!, encounter.seconds);
    const [x, y] = point(p.x, p.y);
    const text = `${stopName(encounter.id)} · ${changeWords(encounter.changeMs)} · ${say("jEst")}`;
    mapSvg.append(svgEl("circle", { cx: x, cy: y, r: 8, fill: "none", stroke: "#ffb457", "stroke-width": 2 }));
    mapSvg.append(svgEl("text", { x, y: y - 16, "text-anchor": "middle", class: "warm", "data-assist": encounter.id }, text));
  }
  const swing = trip.ballistic?.swing;
  if (swing && trip.ballistic && pathPoints.length > 1) {
    const at = Math.round((pathPoints.length - 1) * (swing.leg1S / trip.ballistic.transitS));
    const [x, y] = pathPoints[Math.min(pathPoints.length - 1, Math.max(0, at))]!;
    mapSvg.append(svgEl("text", { x, y: y - 16, "text-anchor": "middle", class: "warm", "data-assist": "jupiter" }, say("jAssist").toUpperCase()));
  }
  // a ruler: one astronomical unit from the Sun, or the Moon's distance from the Earth
  const ruleLen = sunFrame ? AU_KM : 384_400;
  const x0 = 40;
  const rule = svgEl("line", { class: "rule", x1: x0, y1: H - 40, x2: x0 + ruleLen * scale, y2: H - 40 });
  mapSvg.append(rule, svgEl("line", { class: "rule", x1: x0, y1: H - 46, x2: x0, y2: H - 34 }), svgEl("line", { class: "rule", x1: x0 + ruleLen * scale, y1: H - 46, x2: x0 + ruleLen * scale, y2: H - 34 }));
  const ruleText = svgEl("text", { x: x0, y: H - 52, "text-anchor": "start" }, sunFrame ? `1 AU · ${kilometres(AU_KM)}` : kilometres(384_400));
  mapSvg.append(ruleText);
  // the places
  for (const id of earthFrame ? ["moon"] : shown) {
    const stop = SOURCE.stops.find((one) => one.id === id);
    const group = svgEl("g", { class: "body" });
    const r = id === trip.to ? 7 : 5;
    group.append(svgEl("circle", { r, fill: BODY_COLOUR[id] ?? stop?.colour ?? "#aab", stroke: "#05080f", "stroke-width": 1.5 }));
    if (labelled.has(id)) group.append(svgEl("text", { x: 12, y: -10, class: id === trip.to ? "warm" : "" }, stopName(id).toUpperCase()));
    mapSvg.append(group);
    bodies.set(id, group);
  }
  if (earthFrame) mapSvg.append(svgEl("text", { x: centre[0] + 14, y: centre[1] + 26 }, stopName("earth").toUpperCase()));
  const mark = svgEl("g", { class: "craft-mark-group" });
  mark.append(svgEl("path", { class: "craft-mark", d: "M-9 -8L1 0L-9 8M-2 -8L8 0L-2 8" }));
  mapSvg.append(mark);
  map = { scale, cx, cy, bodies, doneLine, mark, rule, ruleText, points: pathPoints };
}

function drawMap(state: State): void {
  if (!map) return;
  const { scale, cx, cy } = map;
  const at = (x: number, y: number): [number, number] => [cx + x * scale, cy - y * scale];
  for (const [id, node] of map.bodies) {
    const p: readonly [number, number, number] = id === "moon" ? SOURCE.offsetKm("moon", state.dateMs) : (SOURCE.positionAu(id, state.dateMs).map((v) => v * AU_KM) as unknown as readonly [number, number, number]);
    const [x, y] = at(p[0], p[1]);
    node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  }
  const [mx, my] = at(state.positionKm[0], state.positionKm[1]);
  const ahead = map.points;
  let whole = 0;
  const arc = trip.ballistic?.arc;
  if (arc) while (whole < arc.length - 1 && arc[whole + 1]! <= state.doneKm) whole += 1;
  const done = arc ? ahead.slice(0, whole + 1) : [ahead[0]!];
  done.push([mx, my]);
  map.doneLine.setAttribute("d", done.length > 1 ? `M${done.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}` : "");
  const next = ahead[Math.min(ahead.length - 1, whole + 1)]!;
  const prev = ahead[Math.min(ahead.length - 1, whole)]!;
  const angle = (Math.atan2(next[1] - prev[1], next[0] - prev[0]) * 180) / Math.PI;
  map.mark.setAttribute("transform", `translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${angle.toFixed(1)})`);
}

// ---- the route bar ----
const ROUTE_X0 = 70;
const ROUTE_X1 = 930;
let routeMarker: SVGElement | null = null;
let routeDone: SVGElement | null = null;
let coastOn = false;
let coastArt: CoastArt | null = null;

function refreshRoute(): void {
  const show = trip.drive === "continuous" && trip.verdict.playable && trip.phases.length > 0;
  const button = byId("no-brake");
  button.hidden = !show;
  if (!show) {
    coastOn = false;
    button.setAttribute("aria-pressed", "false");
  }
  if (!trip.verdict.playable || trip.phases.length === 0) {
    routeSvg.replaceChildren();
    routeSvg.removeAttribute("data-coast");
    coastArt = null;
    return;
  }
  if (coastOn) coastArt = buildCoast(routeSvg, trip, say);
  else {
    coastArt = null;
    buildRoute();
  }
}

function buildRoute(): void {
  routeSvg.replaceChildren();
  routeSvg.removeAttribute("data-coast");
  const y = 70;
  const x = (f: number): number => ROUTE_X0 + (ROUTE_X1 - ROUTE_X0) * f;
  const add = (...nodes: SVGElement[]): void => routeSvg.append(...nodes);
  add(svgEl("line", { class: "rail", x1: ROUTE_X0, y1: y, x2: ROUTE_X1, y2: y }));
  routeDone = svgEl("line", { class: "rail-done", x1: ROUTE_X0, y1: y, x2: ROUTE_X0, y2: y });
  add(routeDone);
  const bracket = (f0: number, f1: number, label: string): void => {
    add(svgEl("path", { class: "bracket", d: `M${x(f0)} ${y - 18}V${y - 28}H${x(f1)}V${y - 18}` }), svgEl("text", { x: x((f0 + f1) / 2), y: y - 36, "text-anchor": "middle" }, label));
  };
  if (trip.continuous) {
    bracket(0.01, 0.485, say("jPhase_accelerate"));
    bracket(0.515, 0.99, say("jPhase_decelerate"));
    add(svgEl("text", { x: x(0.5), y: y - 40, "text-anchor": "middle", "data-testid": "route-flip" }, say("jPhase_flip")));
  } else if (trip.ballistic) {
    bracket(0.04, 0.96, say("jPhase_coast"));
  }
  add(svgEl("line", { class: "tick", x1: x(0.5), y1: y - 8, x2: x(0.5), y2: y + 8 }), svgEl("text", { x: x(0.5), y: y + 30, "text-anchor": "middle" }, say("jHalfway")));
  if (trip.ballistic) {
    add(svgEl("text", { x: ROUTE_X0, y: y + 56, "text-anchor": "start", class: "warm burn-label" }, `${say("jPhase_burn")} · ${speedWords(trip.dv.departure)}`));
    const arrival = trip.ballistic.entry ? say("jEntry") : trip.verdict.level === "flyby" ? say("jPhase_flyby") : `${say("jPhase_brake")} · ${speedWords(trip.dv.arrival)}`;
    add(svgEl("text", { x: ROUTE_X1, y: y + 56, "text-anchor": "end", class: "warm burn-label" }, arrival));
  }
  add(svgEl("circle", { cx: ROUTE_X0, cy: y, r: 9, fill: SOURCE.stops.find((s) => s.id === trip.from)?.colour ?? "#8fc9ff" }), svgEl("circle", { cx: ROUTE_X1, cy: y, r: 9, fill: SOURCE.stops.find((s) => s.id === trip.to)?.colour ?? "#ffb457" }));
  add(svgEl("text", { x: ROUTE_X0, y: y + 30, "text-anchor": "middle" }, stopName(trip.from).toUpperCase()), svgEl("text", { x: ROUTE_X1, y: y + 30, "text-anchor": "middle", class: "warm" }, stopName(trip.to).toUpperCase()));
  routeMarker = svgEl("g", { transform: `translate(${ROUTE_X0} ${y})` });
  routeMarker.append(svgEl("path", { class: "chev", d: "M-9 -10L2 0L-9 10M-1 -10L10 0L-1 10" }));
  add(routeMarker);
  routeSvg.setAttribute("viewBox", "0 0 1000 138");
}

function drawRoute(state: State): void {
  const x = ROUTE_X0 + (ROUTE_X1 - ROUTE_X0) * state.progress;
  const spin = (state.turned * 180).toFixed(1);
  routeMarker?.setAttribute("transform", `translate(${x.toFixed(1)} 70) rotate(${spin})`);
  routeMarker?.setAttribute("data-turned", spin);
  routeDone?.setAttribute("x2", x.toFixed(1));
}

// ---- the panel ----
type Row = { dd: HTMLElement; est?: HTMLElement };
const nowRows = new Map<string, Row>();

// The two live clocks sit side by side, and the one sentence sits under them.
function placeClocks(sentence: string): void {
  const ship = nowRows.get("ship")?.dd.parentElement;
  const frame = nowRows.get("frame")?.dd.parentElement;
  if (!ship || !frame) return;
  const box = document.createElement("div");
  box.className = "clocks";
  const note = document.createElement("p");
  note.dataset.testid = "now-clocks";
  note.textContent = sentence;
  ship.replaceWith(box);
  box.append(ship, frame, note);
}

function rows(listId: string, spec: [string, string][]): Map<string, Row> {
  const list = byId(listId);
  const map2 = new Map<string, Row>();
  list.replaceChildren(
    ...spec.map(([key, label]) => {
      const wrap = document.createElement("div");
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.dataset.testid = `${listId}-${key}`;
      wrap.append(dt, dd);
      map2.set(key, { dd });
      return wrap;
    }),
  );
  return map2;
}

function cmbWords(speedMs: number): string {
  const sky = cmbAhead(speedMs);
  if (!sky.fast) return say("jCmbRest");
  return say("jCmbAhead", { temp: sky.kelvin.toFixed(2) });
}

function changeWords(ms: number): string {
  return `${ms < 0 ? "−" : "+"}${speedWords(Math.abs(ms))}`;
}

function buildPanel(): void {
  const preview = byId("plan-preview");
  preview.hidden = !choice.planning;
  if (choice.planning) {
    const time = `${say("jDuration")} ${duration(trip.frameS)} ${say("jEst")}`;
    const fuel = `${say("jFuel")} ${fuelWords()}${trip.fuel.usedT === null ? "" : ` ${say("jEst")}`}`;
    setText(preview, `${dateWords(trip.departMs, true)} · ${time} · ${fuel}`);
  }
  const keys: [string, string][] = [
    ["date", "jDate"],
    ["since", trip.from === "moon" ? "jSinceDepart" : "jSince"],
    ["speed", "jSpeed"],
    ["light", "jLight"],
    ["gamma", "jGamma"],
    ["accel", "jAccelNow"],
    ["flown", "jFlown"],
    ["togo", "jToGo"],
    ["signal", "jSignal"],
    ["ship", "jShip"],
    ["frame", "jEarthT"],
  ];
  nowRows.clear();
  for (const [key, row] of rows("now", keys.map(([k, w]) => [k, say(w)]))) nowRows.set(key, row);
  if (trip.drive === "continuous") placeClocks(duration(trip.shipS) === duration(trip.frameS) ? `${say("jTwin")} ${say("jTwinSmall")}` : say("jTwin"));
  const tripRows: [string, string, string, boolean?][] = [
    ["leaves", say("jDeparts"), dateWords(trip.departMs, true), choice.planning],
    ["arrives", say("jArrives"), dateWords(arrivalMs(), true), choice.planning],
    ["straight", say("jStraight"), `${kilometres(trip.straightKm)} · ${astronomicalUnits(trip.straightKm)} · ${lightTime(trip.straightKm)}`],
    ["path", say("jPath"), kilometres(trip.pathKm), choice.planning],
    ["time", say("jDuration"), trip.drive === "continuous" ? `${duration(trip.shipS)} / ${duration(trip.frameS)}` : duration(trip.frameS), choice.planning],
    ["dvout", say("jDvOut"), speedWords(trip.dv.departure), choice.planning],
    ["dvin", say("jDvIn"), speedWords(trip.dv.arrival), choice.planning && trip.dv.arrival > 0],
    ...(trip.assist
      ? ([[
          "swing",
          say("jSwing"),
          trip.assist.savedMs >= 0 ? say("jSwingSaves", { speed: speedWords(trip.assist.savedMs) }) : say("jSwingCosts", { speed: speedWords(Math.abs(trip.assist.savedMs)) }),
          true,
        ]] as [string, string, string, boolean][])
      : []),
    ...(trip.ballistic ? ([["burnout", say("jBurnOut"), duration(trip.ballistic.burnS), trip.estimated.includes("departure burn length")], ["burnin", say("jBurnIn2"), trip.ballistic.brakeS > 0 ? duration(trip.ballistic.brakeS) : "–", trip.estimated.includes("braking acceleration")]] as [string, string, string, boolean][]) : []),
    ["peakg", say("jPeakG"), gWords(trip.peakG), trip.estimated.includes("departure burn length") || trip.estimated.includes("braking acceleration")],
    ...(trip.escape ? ([[ "escsurf", say("jEscapeSurface"), speedWords(trip.escape.surfaceKmS * 1000) ], [ "escpark", say("jEscapePark"), speedWords(trip.escape.parkingKmS * 1000) ]] as [string, string, string][]) : []),
    ["peak", say(trip.route ? "jPeakSun" : "jPeakSpeed"), `${speedWords(trip.peakSpeed)} · ${percentOfLight(trip.peakSpeed)}`, !!trip.route],
    ["radiation", say("jRadiation"), say("jRadiationNone")],
    ["cmb", say("jCmb"), cmbWords(trip.peakSpeed)],
    ["fuel", say("jFuel"), fuelWords(), choice.planning && trip.fuel.usedT !== null],
    ["ratio", say("jMassRatio"), ratioWords()],
    ["payload", say("jPayloadTo", { to: stopName(trip.to) }), payloadWords()],
  ];
  for (const encounter of trip.route?.encounters ?? []) {
    const label = say("jGain", { body: stopName(encounter.id) });
    const date = trip.departMs + (trip.ballistic!.burnS + encounter.seconds) * 1000;
    const value = `${changeWords(encounter.changeMs)} · ${dateWords(date)} · ${say("jClosest", { distance: kilometres(encounter.radiusKm) })}`;
    tripRows.push([`gain-${encounter.id}`, label, value, true]);
  }
  const swing = trip.ballistic?.swing;
  if (swing && trip.ballistic) {
    const mu = trip.ballistic.mu;
    const changeMs = (conicPoint(mu, swing.leg2, 0).v - swingPoint(mu, swing, swing.leg1S).v) * 1000;
    tripRows.push(["gain-jupiter", say("jGain", { body: stopName("jupiter") }), changeWords(changeMs), true]);
  }
  const list = byId("trip");
  list.replaceChildren(
    ...tripRows.map(([key, label, value, estimated]) => {
      const wrap = document.createElement("div");
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.dataset.testid = `trip-${key}`;
      dd.textContent = value;
      if (estimated) {
        const est = document.createElement("span");
        est.className = "est";
        est.textContent = say("jEst");
        dd.append(est);
      }
      wrap.append(dt, dd);
      return wrap;
    }),
  );
}

function arrivalMs(): number {
  return trip.departMs - trip.liftoffBeforeS * 1000 + trip.frameS * 1000;
}

function gammaWords(gamma: number): string {
  return gamma.toFixed(gamma < 1.0001 ? 9 : 6).replace(/(\d{3})(?=\d)/g, "$1\u202f").replace(/^(\d)\u202f/, "$1");
}

function ratioWords(): string {
  if (trip.massRatio === null) return `${say("jNA")}: ${trip.fuel.note}`;
  const text = trip.massRatio >= 100 ? trip.massRatio.toFixed(0) : trip.massRatio.toFixed(3);
  const sep = japanese() ? "、" : ", ";
  if (trip.drive === "ballistic") return `${text}${sep}${say("jBrakeOnly")}`;
  if (trip.propellantUsedT !== undefined && trip.propellantCarriedT !== undefined) return `${text}${sep}${say(trip.propellantUsedT <= trip.propellantCarriedT ? "jTanksHold" : "jTanksShort")}`;
  return text;
}

function fuelWords(): string {
  const fuel = trip.fuel;
  if (choice.planning && trip.drive === "ballistic" && fuel.usedT === null) return say(trip.verdict.level === "flyby" ? "jNoBrakeFuel" : "jUnknownFuel");
  if (fuel.usedT === null) return `${say("jNA")}: ${fuel.note}`;
  if (fuel.carriedT !== null) return `${tonnesWords(fuel.usedT)} / ${tonnesWords(fuel.carriedT)}`;
  if (choice.planning) return `${tonnesWords(fuel.usedT)} · ${say("jBrakeOnly")}${japanese() ? "。" : ". "}${say("jUnknownFuel")}`;
  return `${tonnesWords(fuel.usedT)}${japanese() ? "、" : ", "}${say("jBrakeOnly")}`;
}

function payloadWords(): string {
  const payload = trip.payload;
  if (payload.kg === null) return `${say("jNA")}: ${payload.note}`;
  const t = tonnesWords(payload.kg / 1000);
  return payload.atLeast ? say("jAtLeast", { t }) : t;
}

function drawPanel(state: State): void {
  const set = (key: string, text: string): void => {
    const row = nowRows.get(key);
    if (row) setText(row.dd, text);
  };
  const t = state.missionS;
  set("date", dateWords(state.dateMs, true));
  set("since", t < 0 ? `T−${duration(-t)}` : `T+${duration(t)}`);
  set("speed", speedWords(state.speedMs));
  set("light", percentOfLight(state.speedMs));
  set("gamma", gammaWords(state.gamma));
  set("accel", state.accelG === 0 ? "0 g" : `${state.accelG < 0 ? "−" : "+"}${gWords(state.accelG)}`);
  set("flown", `${kilometres(state.doneKm)} · ${astronomicalUnits(state.doneKm)}`);
  set("togo", `${kilometres(state.toDestinationKm)} · ${lightTime(state.toDestinationKm)}`);
  set("signal", duration(state.signalS));
  set("ship", duration(state.shipS));
  set("frame", duration(state.frameS));
}

// ---- the verdict ----
function drawVerdict(): void {
  const box = byId("verdict");
  box.dataset.level = trip.verdict.level;
  setText(byId("verdict-level"), say(`jLevel_${trip.verdict.level}`));
  setText(byId("verdict-line"), choice.planning && !options.length ? say("jNoRoute") : trip.verdict.line);
  byId("verdict-because").replaceChildren(
    ...trip.verdict.because
      .filter((line) => line !== trip.verdict.line)
      .map((line) => {
        const li = document.createElement("li");
        li.textContent = line;
        return li;
      }),
  );
}

// ---- the credit: every figure of the craft, and where it is from ----
function drawCredit(): void {
  const craft = craftNow();
  const ids = new Set<string>();
  const walk = (value: unknown): void => {
    if (value && typeof value === "object") {
      const q = value as Quantity;
      if (typeof q.value === "number" && "source" in q) {
        if (q.source) ids.add(q.source);
      } else for (const inner of Object.values(value)) walk(inner);
    }
  };
  walk(craft);
  const credit = byId("jr-credit");
  credit.replaceChildren(document.createTextNode(`${say("jCredit")} `));
  let first = true;
  for (const id of ids) {
    const source = SOURCES[id as keyof typeof SOURCES];
    if (!source) continue;
    if (!first) credit.append(document.createTextNode("; "));
    first = false;
    const a = document.createElement("a");
    a.href = source.url;
    a.rel = "noopener";
    a.textContent = `${source.publisher}, ${source.title.replace(/\s*\(.*$/, "")}`;
    credit.append(a);
  }
}

// ---- the summary ----
const VOYAGER_KMS = 17.11;
function showSummary(): void {
  const end = stateAt(trip, SOURCE, total);
  setText(byId("summary-route"), `${[trip.from, ...choice.route, trip.to].map(stopName).join(" → ")} · ${craftName(craftNow())}`);
  const facts: { key: string; label: string; value: string; wide?: boolean }[] = [
    { key: "leaves", label: say("jDeparts"), value: dateWords(trip.departMs, true) },
    { key: "arrives", label: say("jArrives"), value: dateWords(arrivalMs(), true) },
    { key: "verdict", label: say(`jLevel_${trip.verdict.level}`), value: trip.verdict.line, wide: true },
    { key: "straight", label: say("jStraight"), value: `${kilometres(trip.straightKm)} (${astronomicalUnits(trip.straightKm)})` },
    { key: "path", label: say("jPath"), value: kilometres(trip.pathKm) },
    { key: "ship", label: say("jShip"), value: duration(trip.shipS) },
    { key: "frame", label: say("jEarthT"), value: duration(trip.frameS) },
    ...(trip.drive === "continuous" ? [{ key: "clocks", label: say("jClocks"), value: duration(trip.shipS) === duration(trip.frameS) ? `${say("jTwin")} ${say("jTwinSmall")}` : say("jTwin"), wide: true }] : []),
    { key: "peak", label: say(trip.route ? "jPeakSun" : "jTopSpeed"), value: `${speedWords(trip.peakSpeed)} · ${percentOfLight(trip.peakSpeed)}` },
    { key: "gamma", label: say("jGamma"), value: gammaWords(trip.peakGamma) },
    { key: "peakg", label: say("jPeakG"), value: gWords(trip.peakG) },
    { key: "dv", label: say("jDvAll"), value: speedWords(trip.dv.total) },
    { key: "fuel", label: say("jFuel"), value: fuelWords() },
    { key: "ratio", label: say("jMassRatio"), value: ratioWords() },
    { key: "payload", label: say("jPayloadTo", { to: stopName(trip.to) }), value: payloadWords() },
    { key: "signal", label: say("jSignalEnd"), value: duration(end.signalS) },
    { key: "compare", label: say("jCompare"), value: `${say("jLightTakes", { t: duration(trip.pathKm / 299_792.458) })} ${say("jVoyager", { t: duration(trip.pathKm / VOYAGER_KMS) })}`, wide: true },
  ];
  byId("summary-facts").replaceChildren(
    ...facts.map(({ key, label, value, wide }) => {
      const wrap = document.createElement("div");
      if (wide) wrap.className = "wide";
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.dataset.testid = `summary-${key}`;
      dd.textContent = value;
      wrap.append(dt, dd);
      return wrap;
    }),
  );
  byId("summary").hidden = false;
  byId("summary-open").hidden = true;
}
function hideSummary(): void {
  byId("summary").hidden = true;
  byId("summary-open").hidden = !(trip.verdict.playable && playhead >= total);
}

// ---- drawing a frame ----
let playhead = 0;
let playing = false;
let raf = 0;
let lastTs = 0;
let lastDraw = 0;
let visible = true;
let lastPhase = "";

let passes: ReturnType<typeof passingPlanets> = [];

function buildPasses(): void {
  passes = trip.verdict.playable ? passingPlanets(SOURCE, trip) : [];
  const strip = byId("passes");
  strip.hidden = true;
  strip.replaceChildren(...passes.map(({ stop }) => {
    const node = document.createElement("div");
    node.hidden = true;
    node.dataset.testid = `pass-${stop.id}`;
    node.style.setProperty("--colour", stop.colour);
    node.append(document.createElement("i"), document.createElement("span"));
    return node;
  }));
}

function drawPasses(state: State): void {
  const strip = byId("passes");
  let visible = false;
  for (const [index, planet] of passes.entries()) {
    const node = strip.children[index] as HTMLElement;
    const pass = passAt(SOURCE, trip, state, planet, choice.planets === "demo");
    node.hidden = !pass;
    if (!pass) continue;
    visible = true;
    const radius = planet.stop.radiusKm;
    const span = choice.size === "true" ? pass.span : perceivedSpan(pass.distanceKm, 1000 * radius, 5 * radius);
    node.style.setProperty("--span", `${span * 100}%`);
    const distance = choice.planets === "demo" ? say("jDemo") : `${kilometres(pass.distanceKm)} · ${say(pass.projected ? "jProjected" : "jEst")}`;
    setText(node.lastElementChild!, `${stopName(planet.stop.id)} · ${distance}`);
  }
  strip.hidden = !visible;
}

function draw(force = false): void {
  if (!trip.verdict.playable || trip.phases.length === 0) {
    syncPainted("90deg", false, "ascent");
    return;
  }
  const state = stateAt(trip, SOURCE, playhead);
  drawPasses(state);
  const id = state.phase.id;
  if (id !== lastPhase || force) {
    lastPhase = id;
    stage.dataset.phase = id;
  }
  setText(byId("phase"), playhead === 0 && !playing ? say("jPhase_ready") : say(`jPhase_${id}`));
  // the countdown
  const pre = byId("preheat");
  pre.hidden = id !== "preheat" || (playhead === 0 && !playing);
  if (!pre.hidden) {
    const p = preheat(state.missionS);
    const segments = byId("segments");
    if (segments.childElementCount !== 10) segments.replaceChildren(...Array.from({ length: 10 }, () => document.createElement("i")));
    [...segments.children].forEach((node, i) => {
      (node as HTMLElement).dataset.on = i < p.full ? "1" : i === p.full && p.partial > 0.2 ? "half" : "0";
    });
    setText(byId("preheat-percent"), `${p.percent} %`);
  }
  const ign = byId("ignition");
  ign.hidden = id !== "ignition";
  if (!ign.hidden) {
    const g = ignition(state.missionS);
    setText(byId("count"), String(g.count));
    byId("ring").style.strokeDashoffset = String(reduced() ? 0 : 100 - g.ring * 100);
  }
  // the engine's push
  const acc = byId("accel");
  const pushing = state.burn !== "off";
  acc.hidden = !pushing;
  if (pushing) {
    acc.dataset.way = state.accelG < 0 ? "back" : "forward";
    setText(byId("accel-label"), say(state.accelG < 0 ? "jDecel" : "jAccel"));
    setText(byId("accel-value"), gWords(state.accelG));
  }
  const timer = burnTimer(trip, state.missionS);
  const timerBox = byId("timer");
  timerBox.hidden = timer === null;
  if (timer) {
    setText(byId("timer-label"), say(trip.verdict.level === "flyby" ? "jFlybyIn" : timer.kind === "burn-in" ? "jBurnIn" : "jCompleteIn"));
    setText(byId("timer-value"), duration(timer.seconds));
  }
  setText(byId("speed-label"), say(`jSpeedFrame_${state.speedFrame}`));
  setText(byId("speed-value"), speedWords(state.speedMs));
  setText(byId("speed-sub"), say("jOfLight", { pct: percentOfLight(state.speedMs) }));
  // the craft: which way it faces, and whether its engines burn
  const lit = state.burn !== "off";
  const facing = choice.view === "front" ? "front" : choice.view === "rear" ? "back" : "side";
  if (lit !== litNow || stageOf(craftNow(), id, onPad()).name !== stageNow || facing !== faceNow) setCraft(lit, id);
  const turn = `${(90 - 180 * state.turned).toFixed(1)}deg`;
  craftBox.style.setProperty("--turn", turn);
  if (choice.look === "painted" && choice.view === "side") layout();
  syncPainted(turn, lit, id);
  if (coastOn && coastArt) drawCoast(coastArt, trip, state, say);
  else drawRoute(state);
  if (choice.view === "map") drawMap(state);
  drawPanel(state);
  setText(byId("when-date"), dateWords(state.dateMs, true));
  const tripDays = Math.max(1, Math.ceil(trip.frameS / 86_400));
  const sinceDepart = state.dateMs - trip.departMs;
  const tripDay = sinceDepart < 0 ? 0 : Math.min(tripDays, Math.floor(sinceDepart / DAY) + 1);
  setText(byId("when-day"), say("jDayOf", { day: tripDay, days: tripDays }));
  const scrub = byId<HTMLInputElement>("scrub");
  scrub.value = String(Math.round((playhead / total) * 1000));
  scrub.setAttribute("aria-valuetext", `${say(`jPhase_${id}`)}, ${duration(Math.abs(state.missionS))}`);
  // the sky: still when nothing moves, and always still for a reader who asked for less motion
  const moving = playing && !reduced() && state.speedMs > 0;
  const streak = moving ? Math.min(70, Math.log10(1 + state.speedMs / 50) * 14) : 0;
  const forward = choice.view === "cockpit";
  const beta = Math.min(0.99, Math.max(0, state.speedMs / C_MS));
  placeBody("from", trip.from, fromDistanceKm(state));
  placeBody("dest", trip.to, state.toDestinationKm);
  if (choice.view !== "map") drawSky(forward || reduced() ? 0 : streak, forward, beta);
  else if (force) drawSky(0, false, 0);
}

function frame(ts: number): void {
  raf = 0;
  if (!playing) return;
  if (document.hidden || !visible) {
    lastTs = 0;
    return;
  }
  if (lastTs === 0) {
    lastTs = ts;
    lastDraw = 0;
  }
  if (ts - lastDraw < 33) {
    raf = requestAnimationFrame(frame);
    return;
  }
  const dt = Math.min(0.25, (ts - lastTs) / 1000);
  lastTs = ts;
  lastDraw = ts;
  playhead = Math.min(total, playhead + dt * speed);
  skyOffset += dt * 60 * Math.min(2, Math.log10(1 + (stateAt(trip, SOURCE, playhead).speedMs || 0) / 50));
  draw();
  if (playhead >= total) {
    playing = false;
    syncPlay();
    showSummary();
    return;
  }
  raf = requestAnimationFrame(frame);
}

function syncPlay(): void {
  const button = byId("play");
  const key = playing ? "jPause" : playhead >= total ? "jAgain" : "jPlay";
  const word = say(key);
  // the name says what a press does (Pause, Play, Fly it again), so it is not also a toggle: aria-pressed on top would be read twice. `data-lit` is only the look of playing
  button.dataset.lit = String(playing);
  // the label keeps the word of its state, so that a change of language fills it again with the right one
  const label = byId("play-label");
  label.dataset.say = key;
  setText(label, word);
  byId("play-icon").setAttribute("d", playing ? PAUSE_ICON : PLAY_ICON);
  button.toggleAttribute("disabled", !trip.verdict.playable);
  button.title = trip.verdict.playable ? word : choice.planning && !options.length ? say("jNoRoute") : trip.verdict.line;
}

function play(): void {
  if (!trip.verdict.playable) return;
  if (held) {
    held = false;
    writeAddress();
  }
  if (playhead >= total) {
    playhead = 0;
    hideSummary();
  }
  playing = true;
  lastTs = 0;
  syncPlay();
  if (!raf) raf = requestAnimationFrame(frame);
}
/** Pauses. A reader's Pause is held in the address, so a reload stays still. */
function pause(byReader = false): void {
  if (byReader && !held) {
    held = true;
    writeAddress();
  }
  playing = false;
  syncPlay();
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}
function stop(): void {
  pause();
}
/** Every view opens moving: the trip plays from the start at the first speed step (1x, a trip of about a minute), unless held or the reader prefers reduced motion. */
function autoplay(): void {
  if (held || reduced() || !trip.verdict.playable || trip.phases.length === 0 || playhead >= total) return;
  play();
}

function start(reuseWindows = false): void {
  plan(reuseWindows);
  buildPasses();
  writeAddress();
  drawPickers();
  drawVerdict();
  drawCredit();
  stage.dataset.view = choice.view;
  stage.dataset.look = choice.look;
  hideSummary();
  const ok = trip.verdict.playable && trip.phases.length > 0;
  byId("plan-preview").hidden = !ok || !choice.planning;
  const blocked = byId("blocked");
  blocked.hidden = ok;
  if (!ok) {
    setText(byId("blocked-title"), say("jPhase_none"));
    setText(byId("blocked-why"), choice.planning && !options.length ? say("jNoRoute") : trip.verdict.line);
    byId("leave-earth").hidden = choice.from === "earth";
  }
  byId("controls").toggleAttribute("data-off", !ok);
  byId<HTMLInputElement>("scrub").disabled = !ok;
  byId("restart").toggleAttribute("disabled", !ok);
  litNow = false;
  setCraft(false);
  if (ok) {
    buildMap();
    refreshRoute();
    buildPanel();
    setCraft(false);
  } else {
    coastOn = false;
    coastArt = null;
    byId("no-brake").hidden = true;
    byId("no-brake").setAttribute("aria-pressed", "false");
    routeSvg.replaceChildren();
    routeSvg.removeAttribute("data-coast");
    mapSvg.replaceChildren();
    byId("now").replaceChildren();
    byId("trip").replaceChildren();
    for (const id of ["accel", "timer", "preheat", "ignition"]) byId(id).hidden = true;
    setText(byId("phase"), "");
    setText(byId("speed-label"), "");
    setText(byId("speed-value"), "");
    setText(byId("speed-sub"), "");
  }
  syncPlay();
  lastPhase = "";
  layout();
  draw(true);
  if (!ok) drawSky(0, false, 0);
}

byId("play").addEventListener("click", () => (playing ? pause(true) : play()));
byId<HTMLInputElement>("departure").addEventListener("change", (event) => {
  const input = event.currentTarget as HTMLInputElement;
  if (input.validity.valid) change({ base: input.valueAsNumber });
  else input.value = new Date(choice.base).toISOString().slice(0, 10);
});
byId("summary-close").addEventListener("click", () => hideSummary());
byId("summary-open").addEventListener("click", () => showSummary());
byId("leave-earth").addEventListener("click", () => change({ from: "earth" }));
stage.addEventListener("click", (event) => {
  const card = byId("summary");
  const target = event.target as Element;
  if (card.hidden || card.contains(target) || target.closest("#summary-open")) return;
  hideSummary();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") hideSummary();
});
byId("no-brake").addEventListener("click", () => {
  coastOn = !coastOn;
  byId("no-brake").setAttribute("aria-pressed", String(coastOn));
  refreshRoute();
  draw(true);
});
byId("restart").addEventListener("click", () => {
  pause(true);
  playhead = 0;
  skyOffset = 0;
  hideSummary();
  syncPlay();
  draw(true);
});
byId("again").addEventListener("click", () => {
  hideSummary();
  playhead = 0;
  play();
});
byId("copy").addEventListener("click", () => {
  const done = (): void => {
    setText(byId("copied"), say("jCopied"));
    setTimeout(() => setText(byId("copied"), ""), 2500);
  };
  if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, () => undefined);
});
byId<HTMLInputElement>("scrub").addEventListener("input", (event) => {
  const was = playing;
  if (was) pause(true);
  playhead = (Number((event.target as HTMLInputElement).value) / 1000) * total;
  hideSummary();
  syncPlay();
  draw(true);
  if (playhead >= total) showSummary();
});
new ResizeObserver(() => {
  layout();
  draw(true);
}).observe(stage);
new IntersectionObserver((entries) => {
  visible = entries.some((entry) => entry.isIntersecting);
  if (visible && playing && !raf) {
    lastTs = 0;
    raf = requestAnimationFrame(frame);
  }
}).observe(stage);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && playing && !raf) {
    lastTs = 0;
    raf = requestAnimationFrame(frame);
  }
});
document.addEventListener("kazoku-languagechange", () =>
  queueMicrotask(() => {
    if (options[0]?.planned) {
      for (const option of options) option.label = dateWords(option.planned!.departMs);
    } else options = whenOptions();
    drawPickers();
    drawVerdict();
    drawCredit();
    if (trip.verdict.playable && trip.phases.length > 0) {
      buildMap();
      refreshRoute();
      buildPanel();
    }
    syncPlay();
    draw(true);
    if (!byId("summary").hidden) showSummary();
  }),
);

start();
const seek = Number(query.get("t"));
if (Number.isFinite(seek) && seek > 0 && trip.verdict.playable) {
  playhead = Math.min(total, seek);
  draw(true);
  if (playhead >= total) showSummary();
}
autoplay();
