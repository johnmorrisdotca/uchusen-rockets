// The page of launching by hand: which rocket, what decides its flight before it begins, what the computer helps with, how fast the clock runs, the hints and the camera.
import "@johnmorrisdotca/kazoku-ui/choice-buttons/define";
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import type { ChoiceButtonsElement } from "@johnmorrisdotca/kazoku-ui/choice-buttons/element";
import { MADE_BY } from "../src/data/makers.ts";
import { CAMERAS, SPEEDS, type UchusenLaunch } from "../src/launch/element.ts";
import { setReplayAssets } from "../src/launch/index.ts";
import { kiloText } from "../src/launch/words.ts";
import { LAUNCHABLE } from "../src/launchable.ts";
import { flightPage } from "./by-hand.ts";
import { WORDS } from "./words.ts";

type Language = "en" | "ja";
/** The description that flies a version, or null for the element's own rocket, which is a Falcon 9 Block 5. */
const buildOf = (rocket: string, variant: string): string | null => (rocket === "falcon-9" && variant === "block-5" ? null : JSON.stringify({ rocket, variant }));
/** The offered rocket and version that the attribute describes, or nothing for a rocket of the reader's own. */
const choiceOf = (build: string | null): readonly [rocket: string, variant: string] | undefined =>
  build === null
    ? ["falcon-9", "block-5"]
    : Object.entries(LAUNCHABLE)
        .flatMap(([rocket, variants]) => variants.map((variant) => [rocket, variant] as const))
        .find(([rocket, variant]) => JSON.stringify({ rocket, variant }) === build);
/** What a rocket's own button flies where that is not its first version: the element's own Falcon 9, and the newest Starship. */
const FIRST: Readonly<Record<string, string>> = { "falcon-9": "block-5", starship: "v2" };
const firstOf = (rocket: string): string => FIRST[rocket] ?? LAUNCHABLE[rocket]![0]!;
const makerOf = (rocket: string): string => MADE_BY[rocket]!.maker;
const rocketsOf = (maker: string): string[] => Object.keys(LAUNCHABLE).filter((rocket) => makerOf(rocket) === maker);
const node = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const flight = node<UchusenLaunch>("launch");
const address = createAddressState();
const say = (language: Language, key: string, put: Readonly<Record<string, string | number>> = {}): string => (WORDS[language][key] ?? key).replace(/\{(\w+)\}/g, (all, name: string) => String(put[name] ?? all));

/** A row of buttons whose choice the page itself keeps. */
function row(id: string, into: string, choose: (value: string) => void): ChoiceButtonsElement {
  const buttons = document.createElement("kazoku-choice-buttons") as ChoiceButtonsElement;
  buttons.id = buttons.dataset.testid = id;
  node(into).append(buttons);
  buttons.addEventListener("kazoku-choicechange", ((event: CustomEvent<{ value: string; reason: string }>) => {
    if (event.detail.reason === "user") choose(event.detail.value);
  }) as EventListener);
  return buttons;
}

let shown = address.get("show") === "settings" ? "settings" : "rocket";
/** What came with the address, for the button that brings it back. */
let yours = address.get("build");
if (yours !== null && choiceOf(yours)) yours = null;

const show = (tab: string): void => {
  shown = tab;
  node("choices").hidden = node("helps").hidden = tab !== "settings";
  // what the figures rest on belongs to the rocket
  node("rocket-tab").hidden = node("basis").hidden = tab !== "rocket";
};
const tabs = row("show", "tabs", (value) => {
  show(value);
  address.setMany({ show: value === "rocket" ? null : value });
});
tabs.setAttribute("no-label", "");
/** Another rocket takes its own load. */
function take(build: string | null): void {
  flight.removeAttribute("payload");
  if (build === null) flight.removeAttribute("build");
  else flight.setAttribute("build", build);
  address.setMany({ build, payload: null });
}
const flyRocket = (rocket: string, variant = firstOf(rocket)): void => take(buildOf(rocket, variant));
const makers = row("maker", "rockets", (value) => (value === "yours" ? take(yours) : flyRocket(rocketsOf(value)[0]!)));
const rockets = row("rocket", "rockets", (value) => flyRocket(value));
const versions = row("version", "rockets", (value) => flyRocket(choiceOf(flight.getAttribute("build"))![0], value));
for (const buttons of [makers, rockets, versions]) buttons.setAttribute("no-label", "");
const loads = row("load", "rockets", (value) => {
  flight.setAttribute("payload", value);
  address.setMany({ payload: value });
});
for (const name of ["payload", "build"]) {
  const asked = address.get(name);
  if (asked !== null) flight.setAttribute(name, asked);
}
show(shown);

/** Thousands of metres a second, with one figure after the point. */
const fast = (speed: number): string => (speed / 1000).toFixed(1);

function speak(language: Language): void {
  const build = flight.getAttribute("build");
  const { plan } = flight;
  const [rocket, variant] = choiceOf(build) ?? [];
  const options = (values: readonly string[], key: (value: string) => string) => values.map((value) => ({ value, label: say("en", key(value)), labelJa: say("ja", key(value)) }));
  const offered = [...new Set(Object.keys(LAUNCHABLE).map(makerOf)), ...(yours ? ["yours"] : [])];
  const several = rocket !== undefined && LAUNCHABLE[rocket]!.length > 1;
  tabs.options = options(["rocket", "settings"], (value) => `lh_show_${value}`);
  makers.options = options(offered, (value) => (value === "yours" ? "lh_rocket_yours" : value === "ula" ? "lh_maker_ula" : `maker_${value}`));
  // a rocket of the reader's own has no maker's row of rockets under it
  rockets.hidden = rocket === undefined;
  if (rocket) rockets.options = options(rocketsOf(makerOf(rocket)), (value) => `lh_rocket_${value}`);
  versions.hidden = !several;
  if (several) versions.options = options(LAUNCHABLE[rocket]!, (value) => `lh_version_${rocket}_${value}`);
  for (const [buttons, value, name] of [[tabs, shown, "lh_show"], [makers, rocket ? makerOf(rocket) : "yours", "maker"], [rockets, rocket, "lh_rocket"], [versions, variant, "variant"]] as const) {
    buttons.lang = language;
    buttons.words = { group: say(language, name) };
    if (value !== undefined) buttons.value = value;
  }
  node<HTMLAnchorElement>("parts").href = `index.html${build ? `?${new URLSearchParams({ build })}` : ""}#builder`;
  const own = build !== null;
  node("goal").textContent = say(language, own ? "lhGoalOwn" : "lhGoal", { name: plan?.label ?? "" });
  node("basis").textContent = say(language, own ? "lhBasisOwn" : "lhBasis");
  node("goal").hidden = own && !plan;
  node("basis").hidden = shown !== "rocket" || (own && !plan);
  node<HTMLButtonElement>("go").disabled = node<HTMLButtonElement>("again").disabled = document.body.dataset.phase === "refused";
  loads.hidden = !own || !plan;
  node("plan").hidden = !plan;
  if (!plan) {
    node("says").textContent = "";
    return;
  }
  const { lift, speeds, needs, load, carries, boosters, about: guessed, warnings } = plan;
  const kilos = (value: number, to: Language): string => (value >= 1000 ? `${value / 1000} t` : value ? `${value} kg` : say(to, "lhNoLoad"));
  loads.options = [...new Set([...plan.loads, load])].sort((a, b) => a - b).map((value) => ({ value: String(value), label: kilos(value, "en"), labelJa: kilos(value, "ja") }));
  loads.lang = language;
  loads.words = { group: say(language, "lh_load") };
  loads.value = String(load);
  const about = (text: string, so = guessed.flight): string => (so ? say(language, "lhAbout", { n: text }) : text);
  const all = speeds.reduce((sum, one) => sum + one, 0);
  const line = (key: string, text: string, bad: boolean): [HTMLElement, HTMLElement] => {
    const [name, value] = [document.createElement("dt"), document.createElement("dd")];
    name.textContent = say(language, key);
    value.textContent = text;
    value.classList.toggle("bad", bad);
    return [name, value];
  };
  const has = (...some: (typeof warnings)[number][]): boolean => some.some((one) => warnings.includes(one));
  const [speedName, speed] = line("lhSpeed", say(language, "lhSpeedIs", { n: about(fast(all)), m: fast(needs) }), has("small", "tight"));
  // each stage's part of the speed, on a bar with a mark where an orbit begins
  const bar = document.createElement("span");
  bar.className = "lh-bar";
  const whole = Math.max(all, needs) * 1.04;
  for (const [i, one] of speeds.entries()) {
    const part = bar.appendChild(document.createElement("i"));
    part.style.width = `${(100 * one) / whole}%`;
    part.title = say(language, "lhStage", { n: i + 1, m: fast(one) });
    part.textContent = fast(one);
  }
  bar.appendChild(document.createElement("b")).style.left = `${(100 * needs) / whole}%`;
  speed.append(bar);
  node("plan").replaceChildren(...line("lhLift", say(language, "lhLiftIs", { n: about(lift.toFixed(2)) }), has("heavy", "barely", "wild")), speedName, speed, ...line("lhCarries", about(kiloText(carries, language), guessed.load), false));
  const between = language === "ja" ? "" : " ";
  node("says").textContent = [...(warnings.length ? warnings.map((one) => say(language, `lhWarn_${one}`)) : [say(language, "lhFine")]), ...(rocket === "pegasus" ? [say(language, "lhWarnPegasus")] : []), ...(boosters ? [say(language, "lhBoosters", { n: boosters })] : []), ...(guessed.flight || guessed.load ? [say(language, "lhEstimates")] : [])].join(between);
  node("says").classList.toggle("bad", warnings.length > 0);
}

setReplayAssets(new URL("assets/", document.baseURI).href);
flightPage({
  id: "launch",
  words: "lh",
  guide: "launch-by-hand",
  choices: { assist: ["both", "tilt", "power", "none"], speed: SPEEDS.map(String), slow: ["on", "off"], hints: ["on", "off"], camera: CAMERAS },
  defaults: { assist: "both", speed: "2", slow: "on", hints: "on", camera: "chase" },
  follow: { helps: "assist" },
  also: speak,
});
