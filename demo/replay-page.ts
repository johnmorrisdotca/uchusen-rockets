// The flight page: pick a real flight, watch it, follow one of its craft and choose the camera. The picture, its numbers and its time bar are the package's <uchusen-replay>; the choices are the family's buttons, and the address keeps them.
import "@johnmorrisdotca/kazoku-ui/choice-buttons/define";
import "@johnmorrisdotca/kazoku-ui/replay-bar/define";
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import type { ChoiceButtonsElement } from "@johnmorrisdotca/kazoku-ui/choice-buttons/element";
import type { ReplayBarElement } from "@johnmorrisdotca/kazoku-ui/replay-bar/element";
import { FLIGHT_PATHS, type FlightPathEntry } from "../src/flightpath/catalogue.ts";
import { type ReplayState, setReplayAssets, type UchusenReplay } from "../src/replay/index.ts";
import { bindStage } from "./viewBinder.ts";
import { WORDS } from "./words.ts";

setReplayAssets(new URL("assets/", document.baseURI).href);

/** How much of the end "Watch the landing" shows, seconds. */
const LANDING = 120;

const word = (language: "en" | "ja", key: string): string => WORDS[language][key] ?? key;
const chosen = (): "en" | "ja" => ((window as unknown as { uchusenLanguage?: { lang?: string } }).uchusenLanguage?.lang === "ja" ? "ja" : "en");
const find = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const address = createAddressState({ defaults: { flight: FLIGHT_PATHS[0].id, follow: "", camera: "chase", speed: "1", coast: "fast", t: "", play: "" } });
const replay = find<UchusenReplay>("replay");
const bar = find<ReplayBarElement>("replay-bar");
const flights = find("flight");
const choices = { follow: find<ChoiceButtonsElement>("follow"), camera: find<ChoiceButtonsElement>("camera"), coast: find<ChoiceButtonsElement>("coast") };
const events = find("events");
const about = find("about");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

const entry = (): FlightPathEntry => FLIGHT_PATHS.find((one) => one.id === replay.flight) ?? FLIGHT_PATHS[0];
const both = (key: string) => ({ label: word("en", key), labelJa: word("ja", key) });
choices.coast.options = ["fast", "flown"].map((value) => ({ value, ...both(`rpCoast_${value}`) }));

/** What was asked for before the flight had come: a time, or the last two minutes. */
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
  const crafts = (["stack", "booster", "ship"] as const).filter((craft) => one.ends[craft]);
  const name = (craft: "stack" | "booster" | "ship"): string => (craft === "booster" && one.rocket !== "starship" ? "stage" : craft);
  choices.follow.options = crafts.map((craft) => ({ value: craft, ...both(`rpCraft_${name(craft)}`) })).reverse();
  choices.follow.hidden = crafts.length < 2;
  choices.follow.value = replay.follow;
  // the tower's camera is the drone ship's where a stage lands on one
  choices.camera.options = ["chase", "ground", "tower", "board", "map"].map((value) => ({ value, ...both(`rpCamera_${value === "tower" && one.rocket !== "starship" ? "deck" : value}`) }));
  choices.camera.value = replay.camera;
  const day = replay.liftoff ? new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: "UTC" }).format(new Date(replay.liftoff)) : "";
  about.textContent = [day, ...crafts.map((craft) => word(language, `rpTold_${name(craft)}_${one.ends[craft]}`)), one.rocket === "starship" ? "" : word(language, "rpStand")].filter(Boolean).map((one) => one.replace(/[.。]$/, "") + (language === "ja" ? "。" : ".")).join(language === "ja" ? "" : " ");
  find("landing").textContent = word(language, (one.ends[replay.follow] ?? one.ends.stack) === "lost" ? "rpLast" : "rpLanding");
  fly();
  list();
}

/** A grid of the flights, each with its number and, under it, how its ship ended; another rocket's flight has a row to itself. */
function fly(): void {
  const language = chosen();
  flights.replaceChildren(
    ...FLIGHT_PATHS.map((one) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.dataset.flight = one.id;
      const [number, end] = [document.createElement("b"), document.createElement("small")];
      number.textContent = one.rocket === "starship" ? one.id.split("-").pop()! : word(language, `rpFlight_${one.rocket}`);
      end.textContent = word(language, `rpEnd_${one.ends.ship ?? one.ends.booster ?? one.ends.stack}`);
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

/** One button for each event of the followed craft; a press goes there. */
function list(): void {
  events.replaceChildren(
    ...replay.events
      .filter((event) => event.craft === "both" || event.craft === replay.follow)
      .map((event) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "chip";
        button.dataset.event = event.id;
        button.textContent = event.name;
        button.addEventListener("click", () => replay.jump(event.id));
        return button;
      }),
  );
  mark();
}

/** The event that was passed last is the one that is on. */
function mark(): void {
  const last = replay.passed;
  for (const button of events.children) button.setAttribute("aria-pressed", String((button as HTMLElement).dataset.event === last));
}

const start = (from: number | "landing"): void => replay.seek(from === "landing" ? replay.end - LANDING : from);

function pick(id: string): void {
  if (id === replay.flight) return;
  ask = "landing";
  replay.removeAttribute("follow");
  replay.setAttribute("flight", id);
  chose();
  address.setMany({ flight: id, follow: null, t: null });
}

for (const key of ["follow", "camera", "coast"] as const)
  choices[key].addEventListener("kazoku-choicechange", ((event: CustomEvent<{ value: string; reason: string }>) => {
    if (event.detail.reason === "user") replay.setAttribute(key, event.detail.value);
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
find("landing").addEventListener("click", () => {
  start("landing");
  replay.play();
});
find("whole").addEventListener("click", () => {
  start(replay.start);
  replay.play();
});

let shown = "";
replay.addEventListener("uchusen-replay", ((event: CustomEvent<ReplayState>) => {
  const state = event.detail;
  if (!state.ready) return;
  if (ask !== null) {
    const [from, moving] = [ask, address.get("play") !== "0" && !reduced.matches];
    ask = null;
    start(from);
    if (moving) replay.play();
    return;
  }
  bar.playing = state.playing;
  const now = `${state.flight} ${state.follow}`;
  if (now !== shown) {
    shown = now;
    speak();
  }
  mark();
  choices.camera.hidden = find("view-bar").hidden = state.flat;
  choices.camera.value = state.camera;
  choices.coast.value = state.hurry ? "fast" : "flown";
  address.setMany({ flight: state.flight, follow: state.follow === "ship" || !entry().ends.ship ? null : state.follow, camera: state.camera, speed: state.speed, coast: state.hurry ? "fast" : "flown", play: state.playing || state.ended ? null : "0", t: state.playing || state.ended ? null : Math.round(state.t) });
}) as EventListener);

for (const [name, value] of [["flight", address.get("flight")], ["follow", address.get("follow")], ["camera", address.get("camera")], ["speed", address.get("speed")], ["coast", address.get("coast")]] as const) if (value) replay.setAttribute(name, value);
bar.setAttribute("speed", String(replay.speed));
// the bar stands beside the picture, not on it, so it takes the page's colour and not the picture's
bindStage(replay, ({ yaw, tilt, zoom }) => replay.look({ yaw: yaw ?? 0, tilt: tilt ?? 0, zoom: zoom ?? 1 })).style.setProperty("--kazoku-surface", "var(--surface)");
speak();
document.addEventListener("kazoku-languagechange", () => queueMicrotask(speak));
