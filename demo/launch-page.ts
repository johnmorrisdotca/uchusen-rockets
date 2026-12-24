// The page of launching by hand: which rocket, what decides its flight before it begins, what the computer helps with, how fast the clock runs, the hints and the camera.
import "@johnmorrisdotca/kazoku-ui/choice-buttons/define";
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import type { ChoiceButtonsElement } from "@johnmorrisdotca/kazoku-ui/choice-buttons/element";
import { CAMERAS, SPEEDS, type UchusenLaunch } from "../src/launch/element.ts";
import { setReplayAssets } from "../src/launch/index.ts";
import { kiloText } from "../src/launch/words.ts";
import { flightPage } from "./by-hand.ts";
import { WORDS } from "./words.ts";

type Language = "en" | "ja";
/** What a first visit can try. The Falcon 9 is the element's own, and the Pegasus is made to be let go by an aircraft: from the ground the air breaks it. */
const ROCKETS: Readonly<Record<string, string | null>> = {
  falcon: null,
  saturn: JSON.stringify({ rocket: "saturn-v", variant: "saturn-v" }),
  soyuz: JSON.stringify({ rocket: "soyuz", variant: "soyuz-2" }),
  pegasus: JSON.stringify({ rocket: "pegasus", variant: "pegasus-xl" }),
};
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
if (yours !== null && Object.values(ROCKETS).includes(yours)) yours = null;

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
const rockets = row("rocket", "rockets", (value) => {
  const build = value === "yours" ? yours : ROCKETS[value]!;
  flight.removeAttribute("payload");
  if (build === null) flight.removeAttribute("build");
  else flight.setAttribute("build", build);
  address.setMany({ build, payload: null });
});
rockets.setAttribute("no-label", "");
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
  const chosen = Object.keys(ROCKETS).find((name) => ROCKETS[name] === build) ?? "yours";
  const options = (group: string, values: readonly string[]) => values.map((value) => ({ value, label: say("en", `lh_${group}_${value}`), labelJa: say("ja", `lh_${group}_${value}`) }));
  tabs.options = options("show", ["rocket", "settings"]);
  rockets.options = options("rocket", [...Object.keys(ROCKETS), ...(yours ? ["yours"] : [])]);
  for (const [buttons, value, name] of [[tabs, shown, "show"], [rockets, chosen, "rocket"]] as const) {
    buttons.lang = language;
    buttons.words = { group: say(language, `lh_${name}`) };
    buttons.value = value;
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
  node("says").textContent = [...(warnings.length ? warnings.map((one) => say(language, `lhWarn_${one}`)) : [say(language, "lhFine")]), ...(chosen === "pegasus" ? [say(language, "lhWarnPegasus")] : []), ...(boosters ? [say(language, "lhBoosters", { n: boosters })] : []), ...(guessed.flight || guessed.load ? [say(language, "lhEstimates")] : [])].join(between);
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
