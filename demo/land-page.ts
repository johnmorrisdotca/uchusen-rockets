// The page of the hand landing: which landing, on which ship, start, pause and start again, and what the computer helps with. The flying, the numbers and the score are the package's <uchusen-land>; the choices are the family's buttons, and the address keeps them.
import { flightSky } from "./flight-sky.ts";
import "@johnmorrisdotca/kazoku-ui/choice-buttons/define";
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import type { ChoiceButtonsElement } from "@johnmorrisdotca/kazoku-ui/choice-buttons/element";
import { type LandState, setReplayAssets, type UchusenLand } from "../src/land/index.ts";
import { LANDINGS, shipsOf } from "../src/land/landings.ts";
import { RETURN } from "../src/land/return.ts";
import { loadWay } from "../src/land/way.ts";
import { WORDS } from "./words.ts";

setReplayAssets(new URL("assets/", document.baseURI).href);

const chosen = (): "en" | "ja" => ((window as unknown as { uchusenLanguage?: { lang?: string } }).uchusenLanguage?.lang === "ja" ? "ja" : "en");
const word = (key: string, language = chosen()): string => WORDS[language][key] ?? key;
const land = document.getElementById("land") as UchusenLand;
const [landing, ship, assist] = ["landing", "ship", "assist"].map((id) => document.getElementById(id)) as [ChoiceButtonsElement, ChoiceButtonsElement, ChoiceButtonsElement];
const [go, again, helps] = ["go", "again", "helps"].map((id) => document.getElementById(id)!) as [HTMLElement, HTMLElement, HTMLElement];
const [guide, watch] = ["guide", "watch"].map((id) => document.getElementById(id)) as [HTMLAnchorElement, HTMLAnchorElement];
const route = document.getElementById("route") as HTMLAnchorElement;
const address = createAddressState({ defaults: { landing: LANDINGS[0].id, ship: shipsOf(LANDINGS[0].id)[0]!, assist: "both", start: "" } });

const skyRows = flightSky(land, assist);

function speak(): void {
  const language = chosen();
  land.lang = landing.lang = ship.lang = assist.lang = language;
  // one ship alone is no choice: the words name it
  const ships = shipsOf(land.landing);
  ship.hidden = ships.length < 2;
  if (ships.join() !== ship.options.map(({ value }) => value).join()) ship.options = options("ldShip", ships);
  if (land.ship) ship.value = land.ship;
  landing.words = { group: word("ld_landing") };
  ship.words = { group: word("ld_ship") };
  assist.words = { group: word("ld_assist") };
  for (const name of ["goal", "counts", "basis"]) {
    const node = document.getElementById(name)!;
    const which = land.given && name !== "counts" ? "return" : land.landing;
    node.dataset.say = `ld${name[0]!.toUpperCase()}${name.slice(1)}_${which}`;
    node.textContent = word(node.dataset.say);
  }
  const { flight, stands } = LANDINGS.find((one) => one.id === land.landing)!;
  for (const row of skyRows) row.hidden = stands.kind === "ground";
  watch.hidden = !flight;
  if (flight) watch.href = `replay.html?flight=${flight}`;
  route.hidden = land.landing !== "starship" && land.landing !== "falcon-9";
  if (!route.hidden) {
    const falcon = land.landing === "falcon-9";
    route.dataset.say = falcon ? "ldFromSeparation" : land.given ? "ldLastPart" : "ldFromOrbit";
    route.textContent = word(route.dataset.say);
    route.href = falcon ? "mission.html?start=separation" : `land.html?landing=starship&assist=${land.assist}${land.given ? "" : "&start=orbit"}`;
  }
  helps.textContent = word(`ldHelps_${land.assist}`);
  guide.href = `docs/${language === "ja" ? "ja/" : ""}guides/land-by-hand.html`;
  go.textContent = word(land.playing ? "ldPause" : "ldStart");
}

const options = (group: string, values: readonly string[]) => values.map((value) => ({ value, label: word(`${group}_${value}`, "en"), labelJa: word(`${group}_${value}`, "ja") }));
landing.options = options("ldLanding", LANDINGS.map(({ id }) => id));
ship.options = options("ldShip", shipsOf(LANDINGS[0].id));
assist.options = options("ldAssist", ["both", "upright", "power", "none"]);
for (const [name, buttons] of [["landing", landing], ["ship", ship], ["assist", assist]] as const) {
  if (address.get(name)) land.setAttribute(name, address.get(name)!);
  buttons.value = land[name] ?? address.get(name)!;
  buttons.addEventListener("kazoku-choicechange", ((event: CustomEvent<{ value: string; reason: string }>) => {
    if (event.detail.reason !== "user") return;
    if (name === "landing" && land.given) {
      land.given = null;
      address.setMany({ start: null });
    }
    land.setAttribute(name, event.detail.value);
    address.setMany({ [name]: event.detail.value });
    speak();
  }) as EventListener);
}
if (land.landing === "starship" && address.get("start") === "orbit") {
  land.given = { landing: RETURN, load: () => loadWay(RETURN) };
}
/** All of the picture on the screen: on a phone held sideways the head of the page is above it. */
const show = (): void => land.scrollIntoView({ block: "nearest" });
go.addEventListener("click", () => {
  if (land.playing) land.pause();
  else {
    show();
    land.play();
  }
});
again.addEventListener("click", () => {
  show();
  land.restart();
});
land.addEventListener("uchusen-land", ((event: CustomEvent<LandState>) => {
  document.body.dataset.phase = event.detail.phase;
  speak();
}) as EventListener);
speak();
document.addEventListener("kazoku-languagechange", () => queueMicrotask(speak));
