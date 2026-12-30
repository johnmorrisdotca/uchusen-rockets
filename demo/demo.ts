// The demo page: a rocket large with its controls, a comparison to scale, the part builder, the parts alone and every source. Everything comes from the package's own entries.
import { builderState, check, flightOf, MAKERS, type MakerId, embedCode, embedNote, paintedCredit, rocketToParams, type RocketOptions, type Figure, figureWords, LOOK_NAMES, type LookName, MODEL_CREDITS, PART_ENTRIES, PLANNED_ROCKETS, ROCKETS, SLOT_NAMES, SOURCES, type SourceId, type Variant, VIEW_NAMES, type ViewName, showsOf, variantOf, creditLine, type CreditId, buildOf, playFrom, LAUNCHABLE } from "../src/index.ts";
import { besideBounds, besideLayout, craftName } from "../src/beside.ts";
import { canScale, SCALE_PERCENT, scalePercent } from "../src/concepts.ts";
import { dockMenu, dockPlan } from "../src/model/fleet/docked.ts";
import { SWAP_STAND_INS } from "../src/model/registry.ts";
import { motionNote, motionsOf } from "../src/model/fleet/motion.ts";
import { PICTURE_H, PICTURE_W } from "../src/framing.ts";
import { setAssetBase, setFlagLoader, type UchusenLineup, type UchusenRocket } from "../src/element.ts";
import { downloadBlob, svgToPng } from "@johnmorrisdotca/kazoku-ui/save-image";
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import "@johnmorrisdotca/kazoku-ui/speed-buttons/define";
import { bindStage, placeZoom } from "./viewBinder.ts";
import "@johnmorrisdotca/kazoku-ui/embed-panel/define";
import type { EmbedPanelElement } from "@johnmorrisdotca/kazoku-ui/embed-panel/element";
import { hasLaunchStack, isSpacecraft } from "./craftKind.ts";
import { isListed } from "./listed.ts";
import { fleetSize, isFleetVariant, keyOf } from "./sizes.ts";
import { englishName, japaneseName } from "../src/build/lineupNames.ts";
import { COMPARES, type CompareId } from "../src/build/lineup.ts";
import { comparisons, firstMix } from "./compare-show.ts";
import { catalogueMatches } from "../src/data/tagSearch.ts";
import { descriptionOf } from "../src/attrs.ts";
import type { Description } from "../src/fit.ts";
import { FLEET_KIT_ROCKETS } from "../src/data/fleet.ts";
import { KINDS, LABELS, packageKind, panelCode, pictureOf, SIZES, type Kind } from "./embed-code.ts";
import type { ViewControlsElement } from "@johnmorrisdotca/kazoku-ui/view-controls/element";
import type { EarthForm, EarthShow } from "./earth.ts";
import { aimOrbit, applyTurn, companionsFor, frameSky, orbitCatalogue, paceFromStep, paceNamed, paceStep, paintThumbs, placeSky, setTurnPace, skyCredit, skyList, type SkyList } from "./sky.ts";
import { EARTH_ORBIT, groupKm, nearestOrbit, orbitOpen, orbitQuery, parseOrbitKm, type OrbitStep } from "./orbit.ts";
import { defineUchusenBuild, type UchusenBuild } from "../src/buildbar.ts";
import { WORDS } from "./words.ts";
import { byId, rocketPanels, tabs } from "./rocket-panels.ts";
import { chip, fillEngines, fillLooks, fillParts, fillViews, launchMark, PAGE_LOOK, partLabel } from "./chip.ts";
import { mountShipPicker, type ShipPickerElement } from "./pickerView.ts";
import { hasThrusters } from "../src/thrusters.ts";
import { chosenSwap, mountsOf, swapParts, swapQuery } from "../src/swap.ts";
import { separationOf } from "../src/separation.ts";
import { hullCameras } from "../src/data/hullCameras.ts";
import { spaceSlots } from "../src/inspace.ts";
import { LENS_MARKS, lensText, say as flightWord } from "../src/replay/words.ts";

defineUchusenBuild();

setAssetBase(new URL("assets/", document.baseURI).href);
setFlagLoader(() => import("./flags.ts"));

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
};

type Chooser = { word(key: string): string | undefined; lang: string };
/** A word of the page in the language it is in now (the family's chooser), English where the chooser is not there or has none. */
const say = (key: string, values: Record<string, string | number> = {}): string => {
  const chooser = (window as unknown as { uchusenLanguage?: Chooser }).uchusenLanguage;
  return (chooser?.word(key) ?? WORDS.en[key] ?? key).replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
};
const japanese = () => document.documentElement.lang === "ja";
const slotWord = (slot: string) => (`slot_${slot}` in WORDS.en ? say(`slot_${slot}`) : (SLOT_NAMES[slot] ?? slot));
const showWord = partLabel;
/** The English name of a slot is what a builder row says; find the slot again to say it in the page's language. */
const slotOfName = new Map(Object.entries(SLOT_NAMES).map(([slot, name]) => [name, slot]));
const wordsKey = (text: string) => text.toLowerCase().replaceAll(" ", "_");
/** A source's own label (a size, a first-flight word) in the page's language when the page knows it. */
const knownWord = (prefix: string, text: string) => (`${prefix}_${wordsKey(text)}` in WORDS.en ? say(`${prefix}_${wordsKey(text)}`) : text);

const hero = byId<UchusenRocket>("hero");
const roadsterDateField = byId("roadster-date-field");
const roadsterDate = byId<HTMLInputElement>("roadster-date");
const bar = byId<HTMLElement>("view-bar") as ViewControlsElement;
// The family's view controls turn, tip, zoom and move it; the rocket follows.
/** A size change calls `fit()` to hold the new ship. That is not the Fit button, so it must not turn true scale off or replace a concept's percent. */
let fittingForSize = false;
bindStage(hero, (detail) => {
  if (detail.reason === "fit" && !fittingForSize) setScale(false);
  hero.drive(detail);
  const zoom = Math.max(0.25, detail.zoom ?? 1);
  const sky = byId("sky-back");
  sky.dataset.viewZoom = String(zoom);
  const earth = document.getElementById("earth-back");
  if (earth instanceof HTMLElement) earth.dataset.viewZoom = String(zoom);
  const node = sky.querySelector("wakusei-body:not([data-moon])");
  if (node instanceof HTMLElement) frameSky(node, sky, zoom);
  else earth?.dispatchEvent(new Event("orbit"));
  drawTurn();
});
// The auto-turn is an introduction: the controls stop it after a minute (`autoplay-for`) and keep it idle while the view is out of sight, and the Play button starts it again.
const address = createAddressState({ defaults: { ground: "dark", background: "none", moon: "", beside: "off", motion: "on", scale: "false", kscale: String(SCALE_PERCENT.default), rocket: "starship", variant: "v3", show: "together", look: PAGE_LOOK, view: "three-quarter", panel: "look", spin: "slow" } });
const requestedShow = location.hash === "#compare" ? address.get("cshow") : null;
let activeShow: string | undefined;
setTurnPace(paceNamed(address.get("spin")));
const turnButtons = byId<HTMLElement & { value: number }>("turn-pace");
turnButtons.value = paceStep(paceNamed(address.get("spin")));
// Still means nothing moves: the view bar's auto-turn (`autoplay`) is held with the Earth's. It does not start on a page opened Still or with less motion asked for, it stops when the reader chooses Still, and it starts again on leaving Still, unless less motion is asked for or the reader had stopped it.
const lessMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
let turnWanted = bar.hasAttribute("autoplay") && !lessMotion;
if (paceNamed(address.get("spin")) === "still" || lessMotion) {
  bar.removeAttribute("autoplay");
  bar.pause?.();
}
turnButtons.addEventListener("kazoku-speedchange", (event) => {
  const detail = (event as CustomEvent<{ value: number; reason: string }>).detail;
  if (detail?.reason !== "user") return;
  const pace = paceFromStep(detail.value);
  setTurnPace(pace);
  address.set("spin", pace === "slow" ? null : pace);
  applyTurn(document);
  if (pace === "still") {
    turnWanted = turnWanted || Boolean(bar.state?.turning);
    bar.pause?.();
  } else if (turnWanted && !lessMotion) {
    turnWanted = false;
    bar.play?.();
  }
});
/** What can stand beside the craft on screen. `on` is Starship with Super Heavy, the one the address has always used. The others are the same real craft the fleet band lies down. */
const BESIDE_CHOICES: readonly { id: string; rocket: string; variant: string; testid: string; key?: string }[] = [
  { id: "on", rocket: "starship", variant: "v3", testid: "beside-on", key: "beside" },
  { id: "saturn-v:saturn-v", rocket: "saturn-v", variant: "saturn-v", testid: "beside-saturn-v" },
  { id: "sls:block-1", rocket: "sls", variant: "block-1", testid: "beside-sls" },
  { id: "iss:iss", rocket: "iss", variant: "iss", testid: "beside-iss" },
];
const scaleButton = document.createElement("button");
scaleButton.type = "button";
scaleButton.className = "chip fam-chip";
scaleButton.dataset.testid = "true-scale";
scaleButton.dataset.say = "trueScale";
scaleButton.textContent = say("trueScale");
byId("turn").append(scaleButton);
function setScale(on: boolean): void {
  // A Kaminari concept's size is `scale` too, so turning the true-scale view off (every Fit does) gives the size back and does not write "false" over it.
  const size = canScale(address.get("rocket") ?? "starship", address.get("variant") ?? "v3") ? String(scalePercent(address.get("kscale"))) : "false";
  hero.setAttribute("scale", on ? "true" : size);
  scaleButton.setAttribute("aria-pressed", String(on));
  address.set("scale", on ? "true" : null);
}
scaleButton.addEventListener("click", () => setScale(hero.getAttribute("scale") !== "true"));
setScale(address.get("scale") === "true");
const showPanels = rocketPanels(address);
const askedRocket = address.get("rocket") ?? "starship";
const firstRocket = Object.hasOwn(ROCKETS, askedRocket) ? askedRocket : "starship";
const askedMaker = new URLSearchParams(location.search).get("maker") ?? "";
const askedBeside = address.get("beside") ?? "off";
const state = { rocket: firstRocket, variant: address.get("variant") ?? "v3", maker: Object.hasOwn(MAKERS, askedMaker) ? (askedMaker as MakerId) : ROCKETS[firstRocket].maker, show: address.get("show") ?? "together", form: (address.get("form") === "space" ? "space" : "stack") as "stack" | "space", look: ((LOOK_NAMES as readonly string[]).includes(address.get("look") ?? "") ? address.get("look") : PAGE_LOOK) as LookName, view: ((VIEW_NAMES as readonly string[]).includes(address.get("view") ?? "") ? address.get("view") : "three-quarter") as ViewName, background: address.get("background") ?? "none", moon: address.get("moon") ?? "", beside: BESIDE_CHOICES.some((choice) => choice.id === askedBeside) ? askedBeside : null, kscale: scalePercent(address.get("kscale")), orbitKm: parseOrbitKm(address.get("orbit")) ?? 0, docked: address.get("docked") ?? dockPlan(firstRocket) };

/** The craft standing beside the one on screen, or nothing when the choice is off or is the craft itself. */
function besideNow(): { id: string; rocket: string; variant: string } | null {
  const choice = BESIDE_CHOICES.find((one) => one.id === state.beside);
  return choice && choice.rocket !== state.rocket ? choice : null;
}
if (state.background === "earth") state.orbitKm = nearestOrbit(state.orbitKm || EARTH_ORBIT[0].km, EARTH_ORBIT);

/** A rocket is thin: the controls hold a pan so that a quarter of it stays in view. Its size on the screen: the picture is as wide as the box and a third taller, and the framing leaves 8% round the rocket. */
function sizeObject() {
  const variant = variantOf(state.rocket, state.variant);
  const box = hero.getBoundingClientRect();
  const size = canScale(state.rocket, state.variant) ? state.kscale / 100 : 1;
  const height = state.show === "together" ? variant?.facts.height.value : state.show === "apart" ? null : variant?.facts.parts[state.show]?.value;
  const diameter = variant?.facts.diameter.value;
  if (!box.width || typeof height !== "number" || typeof diameter !== "number") return bar.removeAttribute("object-size");
  // with a real craft beside it the picture holds both
  const chosenBeside = besideNow();
  const beside = chosenBeside ? variantOf(chosenBeside.rocket, chosenBeside.variant)?.facts : null;
  const craft: Parameters<typeof besideBounds>[0] = { min: [(-diameter * size) / 2, 0, (-diameter * size) / 2], max: [(diameter * size) / 2, height * size, (diameter * size) / 2] };
  const both = beside && typeof beside.height.value === "number" && typeof beside.diameter.value === "number" ? besideBounds(craft, besideLayout(craft, { min: [-beside.diameter.value / 2, 0, 0], max: [beside.diameter.value / 2, beside.height.value, 0] }).bounds) : craft;
  const width = both.max[0] - both.min[0];
  const tall = both.max[1];
  const scale = Math.min(box.width / width, (box.width * 4) / 3 / tall) / 1.08;
  bar.setAttribute("object-size", `${Math.round(width * scale)},${Math.round(tall * scale)}`);
}
new ResizeObserver(sizeObject).observe(hero);

/** A chip. `say` is the key of its words where the family's chooser should keep them up to date. */
const press = (group: HTMLElement, chosen: string) => {
  for (const button of group.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.testid === chosen));
};

/** The modules of every hardpoint and port the ship can change, in one wrapping row of buttons: each mount's name, then its modules. The choice stays in the address. */
function drawSwaps(): void {
  const mounts = mountsOf(state.rocket, state.variant);
  byId("swap-field").hidden = mounts.length === 0;
  const box = byId("swaps");
  box.replaceChildren();
  if (mounts.length === 0) return;
  const chosen = chosenSwap(state.rocket, state.variant, address.get("swap"));
  const known = (key: string) => key in (WORDS.en as Record<string, string>);
  for (const mount of mounts) {
    const group = el("div", { className: "swap-mount" });
    group.dataset.slot = mount.slot;
    group.setAttribute("role", "group");
    const nameKey = `swapSlot_${mount.slot}`;
    const name = known(nameKey) ? say(nameKey) : mount.name;
    group.setAttribute("aria-label", name);
    // A name that is also one of the buttons says nothing the buttons do not, and its row is then two to a line (the hauler's seven rows fit the window this way): the group's aria-label still names the mount.
    if (!mount.choices.some((one) => one.name === name)) group.append(el("span", { className: "swap-name", textContent: name }));
    for (const one of mount.choices) {
      const key = `swap_${one.id}`;
      group.append(chip(one.name, `swap-${mount.slot}-${one.id}`, () => {
        address.set("swap", swapQuery(state.rocket, state.variant, { ...chosen, [mount.slot]: one.id }));
        renderMain();
      }, known(key) ? key : undefined));
    }
    press(group, `swap-${mount.slot}-${chosen[mount.slot]}`);
    box.append(group);
  }
}

/** Slides the planned module clear of the ship. The distance stays in the address. */
function applyLeave(): void {
  const plan = separationOf(state.rocket);
  const field = byId("leave-field");
  field.hidden = plan === null;
  const range = byId<HTMLInputElement>("leave-range");
  if (!plan) {
    if (address.get("leave")) address.set("leave", null);
    hero.removeAttribute("leave");
    return;
  }
  const reason = byId("leave-reason");
  reason.dataset.say = plan.reason;
  reason.textContent = say(plan.reason);
  range.setAttribute("aria-label", say("leaveTitle"));
  const at = Math.min(1, Math.max(0, Number(address.get("leave") ?? "0") || 0));
  if (document.activeElement !== range) range.value = String(at);
  if (at > 0) hero.setAttribute("leave", `${plan.slot}:${at.toFixed(2)}`);
  else hero.removeAttribute("leave");
}

byId<HTMLInputElement>("leave-range").addEventListener("input", () => {
  const value = Number(byId<HTMLInputElement>("leave-range").value);
  address.set("leave", value > 0 ? value.toFixed(2) : null);
  applyLeave();
});

/** Puts the address's modules on the ship. A choice that is already the variant is dropped. */
function applySwap(): void {
  const raw = address.get("swap");
  const parts = swapParts(state.rocket, state.variant, raw);
  if (raw && !parts) address.set("swap", null);
  const next = parts ? { rocket: state.rocket, variant: state.variant, parts } : null;
  if (JSON.stringify(hero.description) !== JSON.stringify(next)) hero.description = next;
  drawSwaps();
}

const metres = (value: number) => `${value} m`;

/** A blank figure says why in its own English; the one blank the page words itself, "No source", is said in the page's language. */
const blankWords = (figure: Figure<number | string> | undefined) => (!figure?.brief ? say("noSource") : figureWords(figure));

const sizeFigure = (variant: Variant, pick: "length" | "beam" | "height"): Figure<number | string> => (isFleetVariant(variant) ? { value: Math.round(fleetSize(variant)[pick]), source: variant.facts.height.source, note: undefined } : { value: null, source: null, brief: say("compareNotFleet") });

function figureCell(figure: Figure<number | string> | undefined, unit: (v: number) => string = metres, plain = false): HTMLElement {
  const cell = el("td");
  if (!figure || figure.value === null) {
    cell.append(el("span", { className: "blank", textContent: blankWords(figure) }));
    if (figure?.note) cell.append(el("span", { className: "src", textContent: figure.note }));
    return cell;
  }
  const said = typeof figure.value === "number" ? unit(figure.value) : figure.value;
  cell.append(el("span", { className: "value", textContent: figure.estimate && typeof figure.value === "number" ? say("about", { value: said }) : said }));
  if (figure.brief) cell.append(el("span", { className: "brief", textContent: `, ${figure.brief}` }));
  // the SPX fleet is this package's own design, not something read from outside: it says SPX, with no date read, and a maker's line says it once
  const own = figure.source?.startsWith("uchusen-") === true;
  if (figure.source && !(own && plain)) {
    const source = SOURCES[figure.source];
    const link = el("a", { href: source.url, textContent: own ? "SPX" : `${source.publisher}${figure.date ? `, ${figure.date}` : source.date ? `, ${say("read", { date: source.date })}` : ""}`, rel: "noopener" });
    cell.append(el("span", { className: "src" }, link));
  }
  if (figure.estimate) cell.append(el("span", { className: "src", textContent: say("derived", { how: figure.derivation ?? "" }) }));
  if (figure.note) cell.append(el("span", { className: "src", textContent: figure.note }));
  for (const other of figure.others ?? []) cell.append(el("span", { className: "other", textContent: `${SOURCES[other.source].publisher}: ${typeof other.value === "number" ? unit(other.value) : other.value}. ${other.note}` }));
  return cell;
}

function factsFor(variant: Variant): HTMLElement[] {
  const show = state.show;
  const name = showWord;
  // a row is found by its English label, whatever language it is said in
  const rows2: [string, string, Figure<number | string> | undefined][] = [];
  const fleet = isFleetVariant(variant) && !Object.hasOwn(FLEET_KIT_ROCKETS, variant.rocket) && variant.rocket !== "fleet-insets-ship-03";
  if (fleet && (show === "together" || show === "apart")) rows2.push(["Length", say("length"), sizeFigure(variant, "length")], ["Beam", say("beam"), sizeFigure(variant, "beam")], ["Height", say("heightStowed"), sizeFigure(variant, "height")]);
  else if (show === "together" || show === "apart") {
    rows2.push(["Whole height", say("wholeHeight"), variant.facts.height]);
    // a ship of many modules has its heights in the apart view and its parts list, not a row each: the facts stay on the screen
    if (variant.slots.length <= 12) for (const slot of variant.slots) rows2.push([`${SLOT_NAMES[slot] ?? slot} height`, say("partHeight", { name: name(slot) }), variant.facts.parts[slot]]);
  } else if (variant.heightLabel && variant.slots.length === 1 && show === variant.slots[0]) rows2.push([variant.heightLabel, knownWord("heightLabel", variant.heightLabel), variant.facts.parts[show]]);
  else rows2.push([`${SLOT_NAMES[show] ?? show} height`, say("partHeight", { name: name(show) }), variant.facts.parts[show]]);
  if (!fleet || (show !== "together" && show !== "apart")) rows2.push(["Diameter", say("diameter"), variant.facts.diameter]);
  for (const [label, figure] of Object.entries(variant.facts.sizes ?? {})) rows2.push([label, knownWord("size", label), figure]);
  // a part with no engines of its own has no row for them
  for (const slot of show === "together" || show === "apart" ? variant.slots : [show]) if (variant.facts.engines[slot]) rows2.push([`${SLOT_NAMES[slot] ?? slot} engines`, say("partEngines", { name: name(slot) }), variant.facts.engines[slot]]);
  const payload = variant.facts.more.payload;
  if (payload?.value) rows2.push(["Payload", say("payload"), payload]);
  rows2.push([variant.firstWord ?? "First flew", knownWord("first", variant.firstWord ?? "First flew"), variant.firstFlight]);
  if (ROCKETS[variant.rocket].madeBy.value !== null) rows2.push(["Made by", say("madeBy"), ROCKETS[variant.rocket].madeBy]);
  const table = el("table", { className: "sizes" });
  for (const [key, label, figure] of rows2) {
    const row = el("tr");
    row.append(el("th", { scope: "row", textContent: label }), figureCell(figure, metres, key === "Made by"));
    row.dataset.row = key;
    table.append(row);
  }
  const heading = el("h3", { textContent: show === "together" || show === "apart" ? variant.name : `${name(show)}: ${variant.name}` });
  const out: HTMLElement[] = [heading, table];
  if (variant.note) out.push(el("p", { className: "note", textContent: variant.note }));
  return out;
}

const credit = byId("credit");
const creditsFor = (variant: Variant) => check({ rocket: variant.rocket, variant: variant.id }).credits;

// ------------------------------------------------------------- the Earth behind it: nothing of it is loaded or runs until it is chosen
const earthHolder = byId("earth-back");
let earthShown: EarthShow | null = null;
let earthForm: EarthForm | null = null;
let earthAsked = 0;
/** No WebGL here, or a picture would not load: the line globe needs neither. */
let realisticBarred = false;
hero.addEventListener("uchusen-slot", (event) => {
  const slot = (event as CustomEvent<string>).detail;
  const row = document.querySelector(`[data-slot="${slot}"]`);
  if (!(row instanceof HTMLElement)) return;
  for (const one of document.querySelectorAll("[data-slot]")) one.removeAttribute("data-picked");
  row.dataset.picked = "on";
});
hero.addEventListener("uchusen-fallback", () => {
  realisticBarred = true;
  syncEarth();
});
let skyKey = "";
let skyBodies: SkyList | null = null;
type OrbitFacts = { steps: OrbitStep[]; moons: { id: string; km: number }[] };
const orbitCache = new Map<string, OrbitFacts>();
const orbitPending = new Set<string>();
let orbitAnimate = false;
let moonOpensOrbit = state.moon !== "" && parseOrbitKm(address.get("orbit")) === null;
const factsNow = (): OrbitFacts => (state.background === "earth" ? { steps: EARTH_ORBIT.map((step) => ({ ...step })), moons: [{ id: "moon", km: 384400 }] } : (orbitCache.get(state.background) ?? { steps: [], moons: [] }));
const visibleMoonIds = (): string[] => {
  const facts = factsNow();
  const km = state.orbitKm || facts.steps[0]?.km || 0;
  return facts.moons.filter((moon) => moon.km <= km).map((moon) => moon.id);
};
const orbitLabel = (step: OrbitStep, earth: boolean) => (step.name === "low" ? say("orbitLow") : step.name === "moon" ? say("orbitMoon") : step.name === "geo" && earth ? say("orbitGeo") : say("orbitKm", { km: groupKm(step.km) }));
function drawOrbitButtons() {
  const facts = state.background === "none" ? { steps: [] as OrbitStep[], moons: [] } : factsNow();
  const row = byId("orbits");
  const heading = byId("orbit-heading");
  const note = byId("orbit-altitude");
  const show = facts.steps.length > 0;
  row.hidden = !show;
  heading.hidden = !show;
  note.hidden = !show;
  if (!show) {
    row.replaceChildren();
    return;
  }
  row.replaceChildren(
    ...facts.steps.map((step) => {
      const button = chip(orbitLabel(step, state.background === "earth"), `orbit-${step.km}`, () => pick({ orbitKm: step.km }));
      button.dataset.km = String(step.km);
      return button;
    }),
  );
  press(row, `orbit-${state.orbitKm}`);
  note.dataset.km = String(state.orbitKm);
  note.textContent = say("orbitNow", { km: groupKm(state.orbitKm) });
}
function settleOrbit(animate: boolean) {
  const facts = factsNow();
  if (facts.steps.length === 0) return;
  if (moonOpensOrbit) {
    moonOpensOrbit = false;
    const chosen = state.moon === "all" ? facts.moons : facts.moons.filter((moon) => moon.id === state.moon);
    const far = chosen.reduce((best, moon) => (moon.km > best ? moon.km : best), 0);
    if (far > state.orbitKm) state.orbitKm = far;
  }
  state.orbitKm = nearestOrbit(state.orbitKm || facts.steps[0].km, facts.steps);
  address.set("orbit", orbitQuery(state.orbitKm, facts.steps));
  drawOrbitButtons();
  const holder = state.background === "earth" ? earthHolder : byId("sky-back");
  holder.dataset.altitude = String(state.orbitKm);
  aimOrbit(orbitOpen(state.orbitKm, facts.steps), holder, animate);
}
function ensureOrbit(body: string, animate: boolean) {
  if (body === "none" || body === "earth" || orbitCache.has(body) || orbitPending.has(body)) return;
  orbitPending.add(body);
  void orbitCatalogue(body).then((facts) => {
    orbitPending.delete(body);
    orbitCache.set(body, facts);
    if (state.background !== body) return;
    settleOrbit(animate);
    skyKey = "";
    syncSky();
  });
}
/** One body at a time, from wakusei-planets. The Earth keeps the picture it already had. */
function syncSky() {
  if (state.background !== "none" && state.background !== "earth" && !orbitCache.has(state.background)) {
    ensureOrbit(state.background, orbitAnimate);
    return;
  }
  const lang = japanese() ? "ja" : "en";
  const painted = state.background !== "none" && state.look === "painted" && !realisticBarred;
  const form = painted ? "painted" : "line";
  const chosen = skyBodies ? companionsFor(state.background, state.moon, (id) => skyBodies?.moonsOf(id) ?? []) : state.moon && state.moon !== "all" ? [state.moon] : [];
  const companions = [...chosen];
  for (const id of visibleMoonIds()) if (!companions.includes(id)) companions.push(id);
  const key = `${state.background}|${companions.join(",")}|${form}|${lang}`;
  const credit = byId("sky-credit");
  const showCredit = state.background !== "none";
  if (key === skyKey) return;
  skyKey = key;
  placeSky(byId("sky-back"), byId("sky-moons"), state.background, companions, form, lang, state.moon);
  credit.hidden = !showCredit;
  credit.textContent = "";
  if (!showCredit) return;
  void skyCredit(state.background, state.moon, form).then((text) => {
    if (skyKey !== key) return;
    credit.textContent = text.trim();
    credit.hidden = credit.textContent === "";
  });
}

function syncEarth() {
  byId("earth-credit").hidden = state.background !== "earth";
  syncSky();
  const form: EarthForm | null = state.background !== "earth" ? null : state.look === "line" ? "line" : state.look === "thick" || realisticBarred ? "thick" : "realistic";
  if (form === earthForm) return;
  earthForm = form;
  const asked = ++earthAsked;
  earthShown?.stop();
  earthShown = null;
  earthHolder.hidden = form === null;
  if (form)
    void import("./earth.ts")
      .then(({ showEarth }) => {
        if (asked === earthAsked)
          earthShown = showEarth(earthHolder, form, () => {
            realisticBarred = true;
            syncEarth();
          });
      })
      .catch(() => undefined);
}

/** How far the view may be tipped follows the craft: the controls' slider and drag take the limit, and a tip beyond it, or one the address asked for before the craft was known, is brought to it. */
let askedTilt = Number(new URLSearchParams(location.search).get("tilt")) || 0;
function limitTilt(max: number) {
  if (bar.getAttribute("tilt-max") !== String(max)) bar.setAttribute("tilt-max", String(max));
  const tilt = askedTilt || bar.state.tilt;
  askedTilt = 0;
  if (Math.abs(tilt) > max || tilt !== bar.state.tilt) bar.set({ tilt: Math.max(-max, Math.min(max, tilt)) });
}

/** The chip shows the part that differs. The ship's own name is already on the rocket row, and repeating it on every variant pushes the facts off the first screen. */
function choiceLabel(rocketName: string, variantName: string): string {
  const prefix = `${rocketName}, `;
  return variantName.startsWith(prefix) ? variantName.slice(prefix.length) : variantName;
}

let oneWay = false;
function renderMain() {
  const rocket = ROCKETS[state.rocket];
  if (!rocket.variants.some((one) => one.id === state.variant)) state.variant = rocket.defaultVariant;
  const variant = variantOf(state.rocket, state.variant) as Variant;
  const variantBox = byId("variants");
  variantBox.replaceChildren(...rocket.variants.map((one) => {
    const button = chip(choiceLabel(rocket.name, one.name), `variant-${one.id}`, () => pick({ variant: one.id }));
    if (button.textContent !== one.name) button.title = one.name;
    return button;
  }));
  drawMakers();
  const shows = showsOf(variant.slots);
  // a craft of one part can be shown in one way only: the reader did not choose it, so the next craft is whole again
  if (oneWay || !shows.includes(state.show)) state.show = shows[0];
  oneWay = shows.length === 1;
  const showBox = byId("shows");
  // a ship of dozens of parts would fill the page with chips: it gets together, apart and one menu for the rest
  const MANY = 16;
  const listed = shows.length > MANY ? shows.slice(0, 2) : shows;
  fillParts(showBox, listed, state.show, (show) => pick({ show }));
  if (shows.length > MANY) {
    const rest = shows.slice(2);
    const menu = el("select", { className: "chip fam-chip", ariaLabel: "Show one part alone" }) as HTMLSelectElement;
    menu.dataset.testid = "show-menu";
    menu.append(el("option", { value: "", textContent: "One part alone..." }));
    for (const show of rest) menu.append(el("option", { value: show, textContent: showWord(show) }));
    menu.value = rest.includes(state.show) ? state.show : "";
    menu.addEventListener("change", () => (menu.value ? pick({ show: menu.value }) : pick({ show: shows[0] })));
    showBox.append(menu);
  }
  press(showBox, `show-${state.show}`);
  press(byId("variants"), `variant-${state.variant}`);
  press(byId("looks"), `look-${state.look}`);
  press(byId("forms"), `form-${state.form}`);
  // a lone craft has no stack that leaves it, so "Launch stack" and "In space" would be the same picture
  (byId("forms").closest(".field") as HTMLElement).hidden = !hasLaunchStack(state.rocket, state.variant);
  press(byId("views"), `view-${state.view}`);
  drawSkyButtons();
  limitTilt(variant.view?.tiltMax ?? 45);
  (byId("turn").querySelector('[data-testid="compare-open"]') as HTMLAnchorElement).href = `compare.html?${new URLSearchParams({ rocket: state.rocket, variant: state.variant })}`;
  const launchLink = byId("turn").querySelector('[data-testid="launch-it"]') as HTMLAnchorElement;
  launchLink.hidden = !LAUNCHABLE[state.rocket]?.includes(state.variant);
  launchLink.href = `launch.html?${new URLSearchParams({ build: JSON.stringify({ rocket: state.rocket, variant: state.variant }) })}`;
  hero.setAttribute("rocket", state.rocket);
  hero.setAttribute("variant", state.variant);
  showRoadsterSun();
  applySwap();
  applyLeave();
  hero.setAttribute("show", state.show);
  hero.setAttribute("look", state.look);
  if (state.form === "space") hero.setAttribute("form", "space");
  else hero.removeAttribute("form");
  hero.setAttribute("view", state.view);
  // a craft is not offered beside itself: Starship's own chip stays "Beside it", and the other three are Saturn V, SLS and the ISS
  const chosen = besideNow();
  for (const choice of BESIDE_CHOICES) {
    const button = byId("beside").querySelector(`[data-testid="${choice.testid}"]`);
    if (button) (button as HTMLElement).hidden = choice.rocket === state.rocket;
  }
  byId("beside-field").hidden = BESIDE_CHOICES.every((choice) => choice.rocket === state.rocket);
  hero.setAttribute("beside", chosen ? chosen.id : "off");
  const note = byId("beside-note");
  note.hidden = !chosen;
  if (chosen?.id === "on") {
    note.dataset.say = "besideNote";
    note.textContent = say("besideNote");
  } else if (chosen) {
    delete note.dataset.say;
    const tall = variantOf(chosen.rocket, chosen.variant)?.facts.height.value;
    note.textContent = craftName({ rocket: chosen.rocket, variant: chosen.variant }, typeof tall === "number" ? tall : 0);
  }
  press(byId("beside"), chosen ? (BESIDE_CHOICES.find((choice) => choice.id === chosen.id)?.testid ?? "") : "");
  drawAboard();
  showMotion();
  showDocked();
  showLights();
  showThrusters();
  // the Kaminari concepts take a size, 60 to 100 per cent. scale="true" is the true-scale view, kept in the address apart from that size; a redraw must not clear it.
  const sizeHere = canScale(state.rocket, state.variant);
  byId("kscale-field").hidden = !sizeHere;
  if (address.get("scale") === "true") hero.setAttribute("scale", "true");
  else if (sizeHere) hero.setAttribute("scale", String(state.kscale));
  else hero.removeAttribute("scale");
  byId<HTMLInputElement>("kscale").value = String(state.kscale);
  byId("kscale-out").textContent = `${state.kscale}%`;
  const full = variant.facts.height.value;
  byId("kscale-note").hidden = !sizeHere;
  if (sizeHere && typeof full === "number") byId("kscale-note").textContent = say("kscaleNote", { percent: state.kscale, length: Math.round((full * state.kscale) / 100).toLocaleString("en-US") });
  byId("facts").replaceChildren(...factsFor(variant));
  byId("flight-field").classList.toggle("has-flight", flightOf(state.rocket, state.variant) !== null);
  const built = buildOf(state.variant) ?? null;
  const buildBar = byId<UchusenBuild>("build-bar");
  byId("build-field").hidden = built === null;
  flightTitles();
  const showProgress = (at: number) => {
    address.set("build", at > 0 ? "on" : null);
    address.set("at", at > 0 ? at.toFixed(4) : null);
    if (built) hero.setAttribute("progress", at.toFixed(4));
    else hero.removeAttribute("progress");
    const fit = (hero.shadowRoot?.querySelector("canvas")?.dataset.fitout ?? "").split(" ")[0] ?? "";
    buildBar.stage = fit === "sealed" ? say("buildSealed") : fit === "air" ? say("buildAir") : fit === "pressure" ? say("buildPressure") : fit === "spin" ? say("buildSpin") : "";
  };
  buildBar.onMove = showProgress;
  buildBar.onRepeat = (on) => address.set("repeat", on ? "on" : null);
  if (buildBar.dataset.repeatReady !== "yes") {
    buildBar.dataset.repeatReady = "yes";
    buildBar.repeat = new URLSearchParams(location.search).get("repeat") === "on";
  }
  if (buildBar.dataset.forVariant !== state.variant) {
    const previous = buildBar.dataset.forVariant ?? "";
    buildBar.dataset.forVariant = state.variant;
    buildBar.steps = built;
    if (built) {
      const asked = playFrom(new URLSearchParams(location.search));
      if (asked.on) {
        buildBar.at = asked.at;
        hero.setAttribute("progress", asked.at.toFixed(4));
      } else hero.removeAttribute("progress");
    } else if (previous) {
      address.set("build", null);
      address.set("at", null);
      hero.removeAttribute("progress");
    }
  }
  credit.hidden = state.look !== "painted";
  const credits = creditsFor(variant);
  if (credits.length) {
    credit.replaceChildren(
      ...credits.flatMap((c) => [
        el(
          "span",
          { className: "one-credit" },
          say(c.usedFor.length > 1 ? "creditAll" : "creditPart"),
          el("a", { href: c.sourceUrl, textContent: c.title, rel: "noopener" }),
          say("creditBy"),
          el("a", { href: c.creatorUrl, textContent: c.creator, rel: "noopener" }),
          ", ",
          el("a", { href: c.licenceUrl, textContent: c.licence, rel: "noopener" }),
          `. ${c.changes}`,
        ),
      ]),
    );
  } else credit.textContent = say("creditOwn");
  drawEmbed();
  syncEarth();
  sizeObject();
  byId("lights-field").hidden = !state.rocket.startsWith("fleet-");
  byId("thrusters-field").hidden = !hasThrusters(state.rocket);
  showPanels();
  shipPicker?.sync({ rocket: state.rocket, variant: state.variant });
}

/** The maker's row, and in the rocket's row only that maker's rockets. */
function drawMakers() {
  makers.value = state.maker;
  press(byId("rocket-choices"), `rocket-${state.rocket}`);
  press(byId("crafts"), `rocket-${state.rocket}`);
  // the lone spacecraft have their own row under the Rocket row, so a launcher is never mistaken for one
  for (const group of [byId("rocket-choices"), byId("crafts")]) {
    for (const button of group.querySelectorAll("button")) {
      const id = (button.dataset.testid ?? "").replace("rocket-", "");
      button.hidden = ROCKETS[id]?.maker !== state.maker || !isListed(id);
    }
  }
  byId("craft-field").hidden = [...byId("crafts").querySelectorAll("button")].every((button) => button.hidden);
  for (const id of ["rocket-choices", "crafts", "variants"]) {
    const row = byId(id);
    const choices = [...row.querySelectorAll<HTMLButtonElement>("button:not([hidden])")];
    if (row.previousElementSibling instanceof HTMLInputElement) row.previousElementSibling.remove();
    row.classList.toggle("long-list", choices.length > 8);
    if (choices.length <= 8) continue;
    const search = el("input", { type: "search", placeholder: say("pickerSearch"), ariaLabel: say("pickerSearch") });
    search.addEventListener("input", () => {
      const query = search.value.trim().toLowerCase();
      for (const button of choices) button.hidden = !button.firstChild?.textContent?.toLowerCase().includes(query);
    });
    row.before(search);
  }
  // the address has the rocket, and the maker only when it is not that rocket's own
  address.set("maker", state.maker === ROCKETS[state.rocket].maker ? null : state.maker);
}

function pick(change: Partial<typeof state>) {
  // A new craft, variant or view is a new picture: zoom and pan go back to Fit. The angle stays, except a new view, which is itself the angle. A page opened at a zoom (a shared link) is left as it was until one of these changes.
  const craft = (change.rocket !== undefined && change.rocket !== state.rocket) || (change.variant !== undefined && change.variant !== state.variant) || (change.form !== undefined && change.form !== state.form);
  const viewChanged = change.view !== undefined && change.view !== state.view;
  if (viewChanged) bar.set({ yaw: 0, tilt: 0, zoom: 1, panX: 0, panY: 0 });
  else if (craft) bar.set({ zoom: 1, panX: 0, panY: 0 });
  let orbitChanged = change.orbitKm !== undefined || change.background !== undefined;
  if (change.moon && change.orbitKm === undefined) {
    const moons = factsNow().moons;
    const chosen = change.moon === "all" ? moons : moons.filter((moon) => moon.id === change.moon);
    const far = chosen.reduce((best, moon) => (moon.km > best ? moon.km : best), 0);
    if (far > 0) {
      change = { ...change, orbitKm: far };
      orbitChanged = true;
    }
  }
  Object.assign(state, change);
  if (change.rocket) state.maker = ROCKETS[change.rocket].maker;
  if (change.rocket !== undefined && change.docked === undefined) state.docked = dockPlan(state.rocket);
  if (change.background !== undefined && change.moon === undefined) state.moon = "";
  if (change.background !== undefined && change.orbitKm === undefined) state.orbitKm = 0;
  if (change.background !== undefined) address.set("background", state.background);
  if (change.background !== undefined || change.moon !== undefined) address.set("moon", state.moon ? state.moon : null);
  if (change.beside !== undefined) {
    address.set("beside", state.beside ?? "off");
    // both craft are to be in the picture
    if (hero.getAttribute("scale") !== "true") bar.fit();
  }
  if (change.kscale !== undefined) address.set("kscale", String(state.kscale));
  if (orbitChanged) orbitAnimate = true;
  renderMain();
  if (orbitChanged) {
    if (state.background === "none") {
      address.set("orbit", null);
      drawOrbitButtons();
    } else if (state.background === "earth" || orbitCache.has(state.background)) settleOrbit(true);
    orbitAnimate = false;
  }
  // the ship is a new size: Fit holds it, and Starship beside it, again. This fit is the camera, not the Fit button.
  if (change.kscale !== undefined) {
    fittingForSize = true;
    bar.fit();
    fittingForSize = false;
  }
  address.set("rocket", state.rocket);
  address.set("variant", state.variant);
  address.set("show", state.show);
  address.set("look", state.look);
  address.set("form", state.form === "space" ? "space" : null);
  address.set("view", state.view);
}

/** A maker with one rocket has one answer, and it is chosen for the reader; otherwise the rocket on screen stays until another is pressed. */
function pickMaker(maker: MakerId) {
  state.maker = maker;
  const theirs = Object.values(ROCKETS).filter((rocket) => rocket.maker === maker && isListed(rocket.id));
  if (theirs.length === 1) {
    if (state.rocket !== theirs[0].id) pick({ rocket: theirs[0].id, variant: theirs[0].defaultVariant });
    else drawMakers();
    return;
  }
  drawMakers();
}

let shipPicker: ShipPickerElement | undefined;
const stageBox = document.querySelector<HTMLElement>(".stage-box .view-space");
if (stageBox) shipPicker = mountShipPicker(stageBox, { rocket: state.rocket, variant: state.variant }, (choice) => pick(choice));
const makers = byId<HTMLSelectElement>("makers");
for (const maker of Object.keys(MAKERS) as MakerId[]) {
  const option = el("option", { value: maker, textContent: say(`maker_${maker}`) });
  option.dataset.say = `maker_${maker}`;
  makers.append(option);
}
makers.addEventListener("change", () => pickMaker(makers.value as MakerId));
for (const rocket of Object.values(ROCKETS)) {
  const button = chip(rocket.name, `rocket-${rocket.id}`, () => pick({ rocket: rocket.id, variant: rocket.defaultVariant }));
  if (LAUNCHABLE[rocket.id]) button.append(launchMark());
  byId(isSpacecraft(rocket.id) ? "crafts" : "rocket-choices").append(button);
}
byId("forms").append(chip(WORDS.en.cmpStack, "form-stack", () => pick({ form: "stack" }), "cmpStack"), chip(WORDS.en.cmpSpace, "form-space", () => pick({ form: "space" }), "cmpSpace"));
for (const button of byId("forms").querySelectorAll("button")) button.classList.remove("chip", "fam-chip");
fillLooks(byId("looks"), state.look, (look) => pick({ look: look as LookName }));
fillViews(byId("views"), state.view, (view) => pick({ view: view as ViewName }));
/** The colour behind the craft: a dark one hides a dark hull. */
const GROUNDS = ["dark", "grey", "sky", "light"] as const;
function drawGrounds(ground: string): void {
  byId("grounds").replaceChildren(...GROUNDS.map((id) => chip(say(`ground_${id}`), `ground-${id}`, () => {
    address.set("ground", id);
    drawGrounds(id);
  })));
  press(byId("grounds"), `ground-${ground}`);
  document.querySelector<HTMLElement>(".stage-box .view-space")!.dataset.ground = ground;
}
drawGrounds(GROUNDS.find((id) => id === address.get("ground")) ?? "dark");
const skyButton = (id: string, testid: string, on: () => void): HTMLButtonElement => {
  const button = el("button", { type: "button", className: id === "none" ? "thumb thumb-none" : "thumb" });
  button.dataset.testid = testid;
  button.dataset.sky = id;
  const named = id === "none" || id === "earth" || id === "moon" ? say(`background_${id}`) : id === "all" ? say("moonsAll") : (skyBodies?.name(id, japanese() ? "ja" : "en") ?? id);
  button.setAttribute("aria-label", named);
  button.append(el("span", { className: "thumb-dot" }), el("span", { className: "thumb-name", textContent: named }));
  button.addEventListener("click", on);
  return button;
};
const drawSkyButtons = () => {
  const order = skyBodies?.order ?? ["none", "earth"];
  const lang = japanese() ? "ja" : "en";
  byId("backgrounds").replaceChildren(...order.map((id) => skyButton(id, `background-${id}`, () => pick({ background: id }))));
  const moons = skyBodies && state.background !== "none" && state.background !== "sun" ? skyBodies.moonsOf(state.background) : [];
  const row = byId("moons");
  const heading = byId("moon-heading");
  const planet = skyBodies?.name(state.background, lang) ?? "";
  row.hidden = moons.length === 0;
  heading.hidden = moons.length === 0;
  heading.textContent = moons.length === 0 ? "" : say("moonsOf", { name: planet });
  row.setAttribute("aria-label", heading.textContent);
  row.replaceChildren(skyButton("all", "moon-all", () => pick({ moon: state.moon === "all" ? "" : "all" })), ...moons.map((id) => skyButton(id, `moon-${id}`, () => pick({ moon: state.moon === id ? "" : id }))));
  press(byId("backgrounds"), `background-${state.background}`);
  press(row, state.moon ? `moon-${state.moon}` : "");
  void paintThumbs(byId("backgrounds"), lang);
  void paintThumbs(row, lang);
  drawOrbitButtons();
};
drawSkyButtons();
void skyList().then((got) => {
  skyBodies = got;
  if (!got.known(state.background)) {
    state.background = "none";
    state.moon = "";
  } else if (state.moon && state.moon !== "all" && !got.moonsOf(state.background).includes(state.moon)) state.moon = "";
  skyKey = "";
  drawSkyButtons();
  syncEarth();
});

byId("beside").append(
  ...BESIDE_CHOICES.map((choice) => chip(variantOf(choice.rocket, choice.variant)?.name ?? choice.rocket, choice.testid, () => pick({ beside: state.beside === choice.id ? null : choice.id }), choice.key)),
);
// The flown Roadster's path is loaded only when the reader chooses that car.
let litRoadsterDate: number | null = null;
function showRoadsterSun(): void {
  const flown = state.rocket === "roadster" && state.variant === "first-generation";
  roadsterDateField.hidden = !flown;
  if (flown) roadsterDate.value = address.get("date") ?? new Date().toISOString().slice(0, 10);
  const when = flown && Number.isFinite(roadsterDate.valueAsNumber) ? roadsterDate.valueAsNumber : null;
  if (litRoadsterDate === when) return;
  litRoadsterDate = when;
  hero.removeAttribute("sun");
  if (when === null) return;

  void import("@johnmorrisdotca/wakusei-planets/roadster").then(({ ROADSTER, roadsterPosition }) => {
    if (litRoadsterDate !== when || when < ROADSTER.record.start || when > ROADSTER.record.end) return;
    const [x, y, z] = roadsterPosition(when);
    const length = Math.hypot(x, y, z);
    // Negate the Sun-centred position, then map the J2000 axes to the Y-up display frame (X, Z, -Y).
    hero.setAttribute("sun", [-x, -z, y].map((value) => (value / length).toFixed(8)).join(","));
  }, () => { /* An unavailable path leaves the showroom light in place. */ });
}
roadsterDate.addEventListener("change", () => {
  address.set("date", roadsterDate.value || null);
  showRoadsterSun();
});

// the size slider: the number follows the thumb at once, and the ship is rebuilt at the size when it is let go
byId<HTMLInputElement>("kscale").addEventListener("input", (event) => (byId("kscale-out").textContent = `${scalePercent((event.target as HTMLInputElement).value)}%`));
byId<HTMLInputElement>("kscale").addEventListener("change", (event) => pick({ kscale: scalePercent((event.target as HTMLInputElement).value) }));

// ------------------------------------------------------------- which way it turns
// The family's controls turn it at their `speed` times the speed buttons' `pace` (0.5×, 1×, 2×): positive takes the near side to the right, negative to the left. A press changes the way at once, from where it is, and starts the turn if it had stopped.
const TURN_SPEED = 5;
const turnBox = byId("turn");
const TURN_FOR_MS = 60_000;
let turnTimer = 0;
let turnWay: "left" | "right" = "right";
function drawTurn() {
  const turning = bar.state.turning;
  for (const way of ["left", "right"] as const) {
    const button = turnBox.querySelector<HTMLButtonElement>(`[data-testid="turn-${way}"]`);
    const pressed = String(turning && turnWay === way);
    if (button && button.getAttribute("aria-pressed") !== pressed) button.setAttribute("aria-pressed", pressed);
  }
}
function turnTo(way: "left" | "right") {
  turnWay = way;
  bar.setAttribute("speed", String(way === "left" ? -TURN_SPEED : TURN_SPEED));
  if (!bar.state.turning) bar.play();
  // a turn someone asked for ends too, as the first one does: a tab left open draws nothing for ever
  window.clearTimeout(turnTimer);
  turnTimer = window.setTimeout(() => bar.pause(), TURN_FOR_MS);
  drawTurn();
  drawEmbed();
}
turnBox.append(chip("Turn left", "turn-left", () => turnTo("left"), "turnLeft"), chip("Turn right", "turn-right", () => turnTo("right"), "turnRight"));
// any craft can be taken to the wide page to stand beside another
const compareLink = el("a", { className: "chip compare-open", href: "compare.html", textContent: say("cmpOpen") });
compareLink.dataset.testid = "compare-open";
compareLink.dataset.say = "cmpOpen";
turnBox.append(compareLink);
// and the version on screen to the pad, where it can be flown
const launchLink = el("a", { className: "chip launch-it", textContent: say("launchIt") });
launchLink.dataset.testid = "launch-it";
launchLink.dataset.say = "launchIt";
turnBox.append(launchLink);
// the speed buttons write the speed to the bar's `pace`
new MutationObserver(() => drawEmbed()).observe(bar, { attributes: true, attributeFilter: ["pace"] });

// ------------------------------------------------------------- the engines
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const enginesBox = byId("engines");
function lightEngines(on: boolean) {
  hero.setAttribute("engines", on ? "on" : "off");
  press(enginesBox, `engines-${on ? "on" : "off"}`);
  const note = byId("engines-note");
  note.hidden = !(on && reducedMotion);
  note.textContent = say("enginesNote");
  drawEmbed();
}
fillEngines(enginesBox, "off", (id) => lightEngines(id === "on"));

// ------------------------------------------------------------- the lamps
const lightsBox = byId("lights");
/** `off`, `running` (position lights, the white flash and the red beacon) or `all` (those plus floods and work lights). The same words as the element's `lights` attribute and the address. Left out of the address, it is `all`. */
let lightsChoice = ["off", "running", "all"].includes(address.get("lights") ?? "") ? (address.get("lights") as string) : "all";
function showLights() {
  hero.setAttribute("lights", lightsChoice);
  press(lightsBox, `lights-${lightsChoice}`);
  const note = byId("lights-note");
  note.hidden = !reducedMotion;
  note.textContent = say("lightsNote");
  address.set("lights", lightsChoice === "all" ? null : lightsChoice);
}
function chooseLights(choice: string) {
  lightsChoice = choice;
  showLights();
  drawEmbed();
}
lightsBox.append(chip("Off", "lights-off", () => chooseLights("off"), "lights_off"), chip("Running only", "lights-running", () => chooseLights("running"), "lights_running"), chip("All", "lights-all", () => chooseLights("all"), "lights_all"));

// ------------------------------------------------------------- the thrusters
const thrustersBox = byId("thrusters");
const THRUSTER_CHOICES = ["off", "show", "station-keeping"] as const;
/** `off`, `show` or `station-keeping`: the same words as the element's `thrusters` attribute. Left out of the address, it is off. */
let thrusterChoice = THRUSTER_CHOICES.includes(address.get("thrusters") as (typeof THRUSTER_CHOICES)[number]) ? (address.get("thrusters") as (typeof THRUSTER_CHOICES)[number]) : "off";
function showThrusters() {
  hero.setAttribute("thrusters", thrusterChoice);
  press(thrustersBox, thrusterChoice === "station-keeping" ? "thrusters-keep" : `thrusters-${thrusterChoice}`);
  const note = byId("thrusters-note");
  note.hidden = !reducedMotion;
  note.textContent = say("thrustersNote");
  address.set("thrusters", thrusterChoice === "off" ? null : thrusterChoice);
}
function chooseThrusters(choice: (typeof THRUSTER_CHOICES)[number]) {
  thrusterChoice = choice;
  showThrusters();
  drawEmbed();
}
thrustersBox.append(chip("Off", "thrusters-off", () => chooseThrusters("off"), "thrusters_off"), chip("Show", "thrusters-show", () => chooseThrusters("show"), "thrusters_show"), chip("Station-keeping", "thrusters-keep", () => chooseThrusters("station-keeping"), "thrusters_keep"));

// ------------------------------------------------------------- the cameras on the hull
const aboardBox = byId("aboard");
/** The cameras on the parts that are in the picture, but those that look away from the craft: here there is nothing round it to see. The choice is `aboard`, the same word on the element and in the address. */
function camerasNow() {
  const { slots } = variantOf(state.rocket, state.variant) as Variant;
  const kept = (state.form === "space" && spaceSlots(state.rocket, slots)) || slots;
  return hullCameras(state.rocket, state.variant).filter(({ slot, away }) => !away && kept.includes(slot) && (state.show === "together" || state.show === "apart" || state.show === slot));
}
function drawAboard() {
  const cameras = camerasNow();
  const lang = japanese() ? "ja" : "en";
  byId("aboard-field").hidden = cameras.length === 0;
  aboardBox.replaceChildren(chip("", "aboard-none", () => chooseAboard(null), "aboardNone"), ...cameras.map((one) => chip(`${LENS_MARKS[one.basis]} ${one.name[lang]}`, `aboard-${one.id}`, () => chooseAboard(one.id))));
  showAboard();
}
function showAboard() {
  const chosen = camerasNow().find(({ id }) => id === address.get("aboard"));
  const lang = japanese() ? "ja" : "en";
  if (chosen) hero.setAttribute("aboard", chosen.id);
  else hero.removeAttribute("aboard");
  address.set("aboard", chosen?.id ?? null);
  press(aboardBox, `aboard-${chosen?.id ?? "none"}`);
  const note = byId("aboard-note");
  note.hidden = byId("aboard-field").hidden;
  note.textContent = chosen?.fact ? `${lensText(chosen.basis, lang)}${lang === "ja" ? "：" : ": "}${chosen.fact[lang]}` : chosen ? `${LENS_MARKS[chosen.basis]} ${flightWord(lang, "lensOurs")}` : `${lensText("known", lang)}${lang === "ja" ? "　" : "  "}${lensText("chosen", lang)}`;
}
function chooseAboard(id: string | null) {
  address.set("aboard", id);
  showAboard();
  drawEmbed();
}

// ------------------------------------------------------------- the motion of a fleet ship's moving parts
const motionBox = byId("motion");
const speedBox = byId("motion-speed");
const sunTrackBox = byId("sun-track");
/** `on` (real speed), `fast` (ten times) or `off`: the same words as the element's `motion` attribute and the address. */
let motionChoice = ["on", "fast", "off"].includes(address.get("motion") ?? "") ? (address.get("motion") as string) : "on";
/** One row of buttons for each port that can take a craft. The choice is `docked` on the ship and in the address. */
function showDocked() {
  const menu = dockMenu(state.rocket);
  const field = byId("docked-field");
  field.hidden = menu.length === 0;
  const box = byId("docked");
  if (menu.length === 0) {
    hero.removeAttribute("docked");
    address.set("docked", null);
    box.replaceChildren();
    return;
  }
  const chosen = new Map(state.docked.split(",").filter(Boolean).map((pair) => {
    const [craft, port] = pair.split("@");
    return [port, craft] as const;
  }));
  box.replaceChildren(...menu.map((port) => {
    const row = el("div", { className: "chips" });
    row.dataset.testid = `docked-${port.id}`;
    const current = chosen.get(port.id) ?? "";
    const set = (craft: string) => {
      const next = new Map(chosen);
      if (craft) next.set(port.id, craft);
      else next.delete(port.id);
      const spec = menu.flatMap((one) => (next.get(one.id) ? [`${next.get(one.id)}@${one.id}`] : [])).join(",");
      pick({ docked: spec });
    };
    row.append(el("span", { className: "docked-port", textContent: port.name }), chip(say("dockedNone"), `docked-${port.id}-none`, () => set(""), "dockedNone"), ...port.craft.map((craft) => chip(craft.label, `docked-${port.id}-${craft.id}`, () => set(craft.id))));
    press(row, `docked-${port.id}-${current || "none"}`);
    return row;
  }));
  hero.setAttribute("docked", state.docked);
  address.set("docked", state.docked ? state.docked : null);
}

function showMotion() {
  const moves = motionsOf(state.rocket).length > 0;
  const slots = variantOf(state.rocket, state.variant)?.slots ?? [];
  const arrays = (state.rocket === "fleet-ship-03" || state.rocket === "fleet-kaminari") && (slots.includes("chute") || slots.includes("kit"));
  const sunTrack = address.get("sun-track") === "off" ? "off" : "on";
  byId("motion-field").hidden = !moves;
  byId("motion-speed-field").hidden = !moves || motionChoice === "off";
  const note = byId("motion-note");
  note.hidden = !moves;
  note.textContent = moves ? `${reducedMotion ? `${say("motionReduced")} ` : ""}${motionNote(state.rocket)}` : "";
  hero.setAttribute("motion", moves ? motionChoice : "off");
  byId("sun-track-field").hidden = !arrays;
  if (arrays) hero.setAttribute("sun-track", sunTrack);
  else hero.removeAttribute("sun-track");
  press(sunTrackBox, `sun-track-${sunTrack}`);
  press(motionBox, motionChoice === "off" ? "motion-off" : "motion-on");
  press(speedBox, motionChoice === "fast" ? "motion-fast" : "motion-real");
  address.set("motion", motionChoice === "on" ? null : motionChoice);
}
function chooseMotion(choice: string) {
  motionChoice = choice;
  showMotion();
  drawEmbed();
}
motionBox.append(chip("", "motion-off", () => chooseMotion("off"), "motion_off"), chip("", "motion-on", () => chooseMotion(motionChoice === "off" ? "on" : motionChoice), "motion_on"));
speedBox.append(chip("", "motion-real", () => chooseMotion("on"), "motion_real"), chip("", "motion-fast", () => chooseMotion("fast"), "motion_fast"));
sunTrackBox.append(...(["on", "off"] as const).map((choice) => chip("", `sun-track-${choice}`, () => {
  address.set("sun-track", choice === "off" ? "off" : null);
  showMotion();
  drawEmbed();
}, `sunTrack_${choice}`)));

// ------------------------------------------------------------- copy the rocket that is on screen
const embedStatus = byId("embed-status");
const panel = byId<EmbedPanelElement>("embed-panel");
const here = new URL(".", location.href).href;
function embedOptions(): RocketOptions {
  const flying = hero.flightState;
  const engines = hero.getAttribute("engines");
  const lights = hero.getAttribute("lights");
  const thrusters = hero.getAttribute("thrusters");
  const motion = hero.getAttribute("motion");
  const sunTrack = hero.getAttribute("sun-track");
  // what turns here by the controls turns there by itself, as fast: left is `cw`, the near side going left
  const turning = bar.state.turning ? { spin: String(Math.round(360 / (TURN_SPEED * (Number(bar.getAttribute("pace")) || 1)))), way: turnWay === "left" ? "cw" : "ccw" } : {};
  return { rocket: state.rocket, variant: state.variant, show: state.show, look: state.look, view: state.view, ...turning, ...(engines === "on" ? { engines } : {}), ...(lights === "off" || lights === "running" ? { lights } : {}), ...(thrusters === "show" || thrusters === "station-keeping" ? { thrusters } : {}), ...(motion === "on" || motion === "fast" ? { motion } : {}), ...(sunTrack ? { "sun-track": sunTrack } : {}), ...(hero.hasAttribute("aboard") ? { aboard: hero.getAttribute("aboard") as string } : {}), ...(flying.active ? { phase: flying.phase } : {}) };
}
panel.kinds = KINDS;
panel.labels = LABELS;
panel.sizes = SIZES;
panel.size = 480;
panel.generate = ({ kind, size, preview }) => panelCode(kind as Kind, embedOptions(), { size, ...(preview ? { site: here } : {}) });
// The picture is the drawing itself, never the 3D view or an iframe: it adds no WebGL context and no frame loop to the page.
panel.preview = () => {
  const holder = document.createElement("div");
  holder.innerHTML = embedCode(embedOptions(), "svg");
  return pictureOf(holder);
};
panel.note = ({ kind }) => {
  const options = embedOptions();
  const own = kind === "html" || kind === "iframe" || kind === "module" || kind === "svg" || kind === "data" || kind === "link";
  const noteKey = kind === "link" && options.view && options.view !== "three-quarter" ? "note_linkView" : own ? `note_${packageKind(kind as Kind)}` : "note_framework";
  const text = japanese() || !own ? say(noteKey) : embedNote(packageKind(kind as Kind), options);
  return `${text}${state.background === "earth" ? say("embedEarth") : ""}`;
};
panel.credits = () => {
  const credit = paintedCredit(embedOptions());
  return credit === "" ? "" : `${say("embedKeep")}${credit}`;
};
// The panel is kept up to date only while it is near the screen: a page of 3D views changes the code often (every phase of a flight), and nothing is made for a section nobody can see.
// It catches up when it comes near. The drawing beside the code appears with it.
let embedNear = false;
let embedStale = true;
panel.setAttribute("no-preview", "");
new IntersectionObserver((seen) => {
  embedNear = seen.some((one) => one.isIntersecting);
  if (!embedNear) return;
  panel.removeAttribute("no-preview");
  if (embedStale) drawEmbed();
}, { rootMargin: "400px" }).observe(panel);
function drawEmbed() {
  if (!embedNear) {
    embedStale = true;
    return;
  }
  embedStale = false;
  panel.setAttribute("lang", japanese() ? "ja" : "en");
  panel.openHref = `embed.html?${rocketToParams(embedOptions()).toString()}`;
  embedStatus.textContent = "";
  panel.update();
}
const fileName = () => ["uchusen", state.rocket, state.variant, state.show === "together" ? "" : state.show, state.look].filter(Boolean).join("-");
const drawingText = () => embedCode(embedOptions(), "svg");
byId("embed-svg").addEventListener("click", () => {
  downloadBlob(new Blob([drawingText()], { type: "image/svg+xml" }), `${fileName()}.svg`);
  embedStatus.textContent = say("saved");
});
byId("embed-png").addEventListener("click", async () => {
  try {
    downloadBlob((await svgToPng(drawingText(), PICTURE_W, PICTURE_H, 2)).blob, `${fileName()}.png`);
    embedStatus.textContent = say("saved");
  } catch {
    embedStatus.textContent = say("pngFail");
  }
});
// a phase of flight is part of what is copied: it is said when it changes, not on every step of the slider
let embedPhase = "";
hero.addEventListener("uchusen-flight", () => {
  const { active, phase } = hero.flightState;
  const now = active ? phase : "";
  if (now === embedPhase) return;
  embedPhase = now;
  drawEmbed();
});
if (state.background === "earth") {
  address.set("orbit", orbitQuery(state.orbitKm, EARTH_ORBIT));
  earthHolder.dataset.altitude = String(state.orbitKm);
  aimOrbit(orbitOpen(state.orbitKm, EARTH_ORBIT), earthHolder, false);
}
renderMain();

// ------------------------------------------------------------- compare
const lineup = byId<UchusenLineup>("lineup");
const every = Object.values(ROCKETS).flatMap((rocket) => rocket.variants);
/** The people, aircraft and buildings that are always in the list. The others come from Tatemono Towers. */
const SCALE: readonly CompareId[] = ["tower", "liberty", "jet", "building", "person"];
// the first view is a mix that fits its frame: three rockets, a statue, a tower and a person
let compared = new Set(firstMix);
const comparePicks = byId("compare-picks");
const compareSearch = byId<HTMLInputElement>("compare-search");
type CompareFilter = "all" | "rockets" | "fleet" | "starbase" | "towers";
const FILTERS: readonly CompareFilter[] = ["all", "rockets", "fleet", "starbase", "towers"];
const askedFilter = new URLSearchParams(location.search).get("cmp") ?? "all";
let compareFilter: CompareFilter = (FILTERS as readonly string[]).includes(askedFilter) ? (askedFilter as CompareFilter) : "all";
// real craft for scale lie in the fleet band: on unless the address says `real=off`
let compareReal = new URLSearchParams(location.search).get("real") !== "off";
const compareRealBox = byId<HTMLInputElement>("compare-real");
const compareFrame = byId("compare-view");
const compareBar = byId<ViewControlsElement>("compare-bar");
const compareTools = byId("compare-tools");
const compareScene = byId("compare-scene");
const compareMotion = byId("compare-motion");
const comparePace = byId<HTMLElement & { value: number }>("compare-pace");
const compareColour = byId("compare-colour");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let chart: ReturnType<typeof import("./compare-3d.ts").compare3d> | undefined;
let wants3d = address.get("dim") === "3d";
let loading = false;
const cloudButton = byId("compare-clouds");
let clouds = address.get("clouds") === "on";
cloudButton.setAttribute("aria-pressed", String(clouds));
// the sky is the ground under clouds until a colour is chosen
let pickedGround = GROUNDS.find((id) => id === address.get("cg"));
// the SPX ships fly in space: their comparison starts dark and clear, and what is chosen there stays there
let space: { clouds: boolean; ground?: (typeof GROUNDS)[number] } | undefined;
const cloudy = () => (space ?? { clouds }).clouds;
function paintGround() {
  const ground = (space ? space.ground : pickedGround) ?? (cloudy() ? "sky" : "dark");
  compareFrame.dataset.ground = ground;
  press(compareColour, `compare-colour-${ground}`);
  cloudButton.setAttribute("aria-pressed", String(cloudy()));
}
compareColour.replaceChildren(...GROUNDS.map((id) => chip("", `compare-colour-${id}`, () => {
  if (space) space.ground = id;
  else {
    pickedGround = id;
    address.set("cg", id);
  }
  paintGround();
  if (cloudy() && !compareScene.hidden) renderCompare();
}, `ground_${id}`)));
paintGround();
cloudButton.addEventListener("click", () => {
  if (space) space.clouds = !space.clouds;
  else {
    clouds = !clouds;
    address.set("clouds", clouds ? "on" : null);
  }
  paintGround();
  renderCompare();
});
const turn = address.get("turn");
let motion = turn === "row" || turn === "spin" ? turn : "off";
compareMotion.replaceChildren(...[["off", "compareOff"], ["spin", "compareSpin"], ["row", "compareRow"]].map(([id, word]) => chip("", `compare-motion-${id}`, () => {
  motion = id;
  setCompareTurn();
}, word)));
/** The chosen turn; while the slide show plays with none chosen, a slow swing of its own. */
function turnChart() {
  chart?.turn(motion === "off" && playing && !reduced.matches ? "sweep" : motion, motion === "off" ? 1 : comparePace.value);
}
function setCompareTurn() {
  if (reduced.matches) motion = "off";
  for (const button of compareMotion.querySelectorAll("button")) button.disabled = reduced.matches;
  press(compareMotion, `compare-motion-${motion}`);
  comparePace.hidden = motion === "off";
  if ((address.get("turn") ?? "off") !== motion) address.set("turn", motion === "off" ? null : motion);
  turnChart();
}
reduced.addEventListener("change", setCompareTurn);
comparePace.addEventListener("kazoku-speedchange", setCompareTurn);
function showDimension() {
  const active = wants3d && !!chart;
  lineup.hidden = active;
  compareScene.hidden = !active;
  byId("compare-turn").hidden = !active;
  compareBar.toggleAttribute("flat", !active);
  compareBar.toggleAttribute("immersive", active);
  press(byId("compare-dim"), wants3d ? "compare-3d" : "compare-2d");
  compareFrame.style.setProperty("touch-action", compareBar.state.zoom > 1.01 ? "none" : active ? "pan-y" : "pan-x pan-y", "important");
  if (active) {
    setCompareTurn();
    chart?.view({});
  } else placeZoom(lineup, compareBar.state);
  renderCompare();
  // a slide's time starts when it is drawn, which the first 3D view can take a while to do
  if (chart) scheduleShow();
}
function fallback() {
  wants3d = false;
  address.set("dim", null);
  byId("compare-error").hidden = false;
  showDimension();
}
async function dimension(three: boolean) {
  wants3d = three;
  byId("compare-error").hidden = true;
  if (three !== (address.get("dim") === "3d")) address.set("dim", three ? "3d" : null);
  if (three && !chart) {
    if (loading) return;
    loading = true;
    press(byId("compare-dim"), "compare-3d");
    try {
      const { compare3d } = await import("./compare-3d.ts");
      if (wants3d) chart = compare3d(compareScene, compareBar, fallback, pauseShow);
    } catch {
      if (wants3d) fallback();
      return;
    } finally {
      loading = false;
    }
  }
  showDimension();
}
byId("compare-dim").replaceChildren(...["2d", "3d"].map((id) => chip("", `compare-${id}`, () => void dimension(id === "3d"), `compare${id}`)));
bindStage(compareFrame, (detail) => {
  if (compareScene.hidden) placeZoom(lineup, detail);
  else {
    if ((detail.zoom ?? 1) <= 1.01) compareFrame.style.setProperty("touch-action", "pan-y", "important");
    chart?.view(detail);
  }
}, { touch: "pan-x pan-y" });
const controls = new CSSStyleSheet();
controls.replaceSync(`
  .bar > :is(.field, .axes, .play, .pacing, .pace-now, .front) { display: none; }
  @media (max-width: 640px) {
    :host([data-layout="classic"]) .bar { grid-template-areas: "zoom zoom more" "pan pan pan"; padding: 0 4px; column-gap: 4px; }
  }
  @media (max-width: 455px) {
    .zoom .level { display: none; }
    :host([data-layout="classic"]) .zoom [data-b="fit"] { padding: 0 4px; font-size: 13px; }
  }
  @media (max-width: 380px) { .bar .more { display: none; } :host([data-layout="classic"]) .bar { grid-template-areas: "zoom zoom zoom" "pan pan pan"; } }
`);
compareBar.shadowRoot?.adoptedStyleSheets.push(controls);
const listed = every.filter((variant) => isListed(variant.rocket));
const inFilter = (variant: Variant): boolean => {
  if (compareFilter === "all") return true;
  if (compareFilter === "towers") return false;
  if (compareFilter === "starbase") return variant.rocket === "starbase" || variant.rocket === "launch-tower";
  return (compareFilter === "fleet") === isFleetVariant(variant);
};
/** The name the chart, the list and the table give a craft, in the page's language. */
const compareName = (variant: Variant): string => (japanese() ? japaneseName(keyOf(variant), variant.name).replaceAll("\u200b", "") : englishName(keyOf(variant), variant.name));
/** A tower, a building or another thing to measure by. The tallest comes first. */
interface Standing {
  key: string;
  height: number;
  name: () => string;
  words: string[];
}
let standing: Standing[] = SCALE.map((id) => ({ key: id, height: COMPARES[id].height, name: () => (japanese() ? COMPARES[id].ja.replaceAll("\u200b", "") : COMPARES[id].name), words: [COMPARES[id].name, COMPARES[id].ja.replaceAll("\u200b", "")] })).sort((a, b) => b.height - a.height);
const pickButtons = new Map<string, HTMLButtonElement>();
function pickButton(key: string): HTMLButtonElement {
  let button = pickButtons.get(key);
  if (!button) {
    const made = chip("", `compare-${key}`, () => {
      editShow();
      if (compared.has(key)) compared.delete(key);
      else compared.add(key);
      renderCompare();
      // the list has moved it: it keeps the focus, and a keyboard sees where it went
      made.focus({ preventScroll: true });
      if (made.matches(":focus-visible")) made.scrollIntoView({ block: "nearest" });
    });
    pickButtons.set(key, made);
    button = made;
  }
  return button;
}
/** The chosen ones first, in the order of the chart, then the rest. */
function renderNames() {
  const craft = listed.filter(inFilter);
  const things = compareFilter === "all" || compareFilter === "towers" ? standing : [];
  const names = [...craft.map((variant) => ({ key: keyOf(variant), name: compareName(variant), words: [variant.name, englishName(keyOf(variant), variant.name), japaneseName(keyOf(variant), variant.name).replaceAll("\u200b", ""), ROCKETS[variant.rocket].name, MAKERS[ROCKETS[variant.rocket].maker]], tags: ROCKETS[variant.rocket].tags ?? [] })), ...things.map((thing) => ({ key: thing.key, name: thing.name(), words: thing.words, tags: [] }))];
  const found = new Set(catalogueMatches(names, compareSearch.value, (one) => ({ words: one.words, tags: one.tags })).map((one) => one.key));
  const order = [...names.filter((one) => compared.has(one.key)), ...names.filter((one) => !compared.has(one.key))];
  const shown = new Set(order.map((one) => one.key));
  for (const one of order) {
    const button = pickButton(one.key);
    button.textContent = one.name;
    button.setAttribute("aria-pressed", String(compared.has(one.key)));
    button.hidden = !found.has(one.key);
  }
  for (const [key, button] of pickButtons) if (!shown.has(key)) button.remove();
  comparePicks.append(...order.map((one) => pickButton(one.key)));
  byId("compare-none").hidden = found.size > 0;
}
const showButton = byId<HTMLButtonElement>("compare-show");
const playButton = byId<HTMLButtonElement>("compare-play");
let shows = comparisons([]);
let slide = 0;
let beforeShow: { picks: Set<string>; filter: CompareFilter; query: string; real: boolean } | undefined;
let playing = false;
let inView = false;
let timer = 0;
let fade: Animation | undefined;

function showControls() {
  showButton.textContent = say(beforeShow ? "compareStop" : "compareShow");
  byId("compare-playback").hidden = !beforeShow;
  playButton.textContent = say(playing ? "flightPause" : "flightPlay");
  playButton.disabled = reduced.matches;
  byId("compare-caption").textContent = say(activeShow ? shows[slide].title : "compareSelection");
  turnChart();
}

function scheduleShow() {
  clearTimeout(timer);
  if (playing && inView && !document.hidden && !reduced.matches) {
    timer = window.setTimeout(() => changeSlide(slide + 1), compareScene.hidden ? 6000 : 9000);
  } else fade?.cancel();
}

function pauseShow() {
  if (!playing) return;
  playing = false;
  scheduleShow();
  showControls();
}

function editShow() {
  if (!beforeShow) return;
  pauseShow();
  activeShow = undefined;
  address.set("cshow", null);
}

function fitSlide() {
  chart?.resetFocus();
  compareBar.fit();
  compareFrame.scrollLeft = 0;
  renderCompare();
  scheduleShow();
  fade?.cancel();
  if (inView && !document.hidden && !reduced.matches) fade = (compareScene.hidden ? lineup : compareScene).animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 400, easing: "ease-out" });
}

function changeSlide(index: number) {
  if (!beforeShow) {
    beforeShow = { picks: compared, filter: compareFilter, query: compareSearch.value, real: compareReal };
    playing = !reduced.matches;
  }
  slide = (index + shows.length) % shows.length;
  const current = shows[slide];
  activeShow = current.id;
  space = current.id === "fleet" ? { clouds: false } : undefined;
  paintGround();
  compared = new Set(current.keys);
  compareFilter = "all";
  compareSearch.value = "";
  compareReal = current.id !== "fleet" && beforeShow.real;
  comparePicks.scrollTop = 0;
  address.setMany({ cshow: current.id, cmp: null, real: compareReal ? null : "off" });
  fitSlide();
}

showButton.addEventListener("click", () => {
  if (!beforeShow) return changeSlide(0);
  playing = false;
  activeShow = undefined;
  compared = beforeShow.picks;
  compareFilter = beforeShow.filter;
  compareSearch.value = beforeShow.query;
  compareReal = beforeShow.real;
  beforeShow = undefined;
  space = undefined;
  paintGround();
  address.setMany({ cshow: null, cmp: compareFilter === "all" ? null : compareFilter, real: compareReal ? null : "off" });
  fitSlide();
});
byId("compare-back").addEventListener("click", () => changeSlide(slide - 1));
byId("compare-next").addEventListener("click", () => changeSlide(slide + 1));
playButton.addEventListener("click", () => {
  if (playing) return pauseShow();
  playing = true;
  if (!activeShow) return changeSlide(slide + 1);
  showControls();
  scheduleShow();
});
lineup.addEventListener("click", pauseShow);
new IntersectionObserver((entries) => {
  inView = entries[entries.length - 1].isIntersecting;
  if (inView && activeShow && address.get("cshow") !== activeShow) address.set("cshow", activeShow);
  scheduleShow();
}).observe(compareFrame);
document.addEventListener("visibilitychange", scheduleShow);
reduced.addEventListener("change", () => {
  if (reduced.matches) {
    fade?.cancel();
    pauseShow();
  }
  showControls();
});

function renderCompare() {
  showControls();
  renderNames();
  compareSearch.placeholder = say("compareSearch");
  compareSearch.setAttribute("aria-label", say("compareSearch"));
  (byId("compare-clear").firstElementChild as HTMLButtonElement).disabled = compared.size === 0;
  press(byId("compare-filter"), `compare-filter-${compareFilter}`);
  compareRealBox.checked = compareReal;
  const chosen = every.filter((variant) => compared.has(keyOf(variant)) && (compareFilter === "towers" || inFilter(variant)));
  // they lie in the fleet band, which there is only with a fleet ship in the chart
  byId("compare-real-row").hidden = !chosen.some(isFleetVariant);
  const things = compareFilter === "fleet" ? [] : standing.filter((thing) => compared.has(thing.key));
  const headRoom = getComputedStyle(compareTools).position === "absolute" ? compareTools.offsetHeight + 14 : 0;
  if (chart && !compareScene.hidden) {
    const opacity = cloudy() ? Number(getComputedStyle(compareFrame).getPropertyValue("--uchusen-cloud-opacity") || 0.32) : 0;
    chart.show(chosen.map((variant) => ({ key: keyOf(variant), name: compareName(variant), height: variant.facts.height.value })), things.map((thing) => ({ key: thing.key, name: thing.name() })), compareReal, japanese(), headRoom, opacity);
  } else {
    lineup.toggleAttribute("clouds", cloudy());
    lineup.setAttribute("real", compareReal ? "on" : "off");
    lineup.setAttribute("lang", japanese() ? "ja" : "en");
    lineup.setAttribute("items", [...chosen.map(keyOf), ...things.map((thing) => thing.key)].join(","));
    lineup.setAttribute("filter", compareFilter === "rockets" || compareFilter === "fleet" ? compareFilter : "all");
    if (compareFrame.clientWidth) lineup.setAttribute("fill", `${compareFrame.clientWidth},${compareFrame.clientHeight},${Math.max(0, headRoom - 16)}`);
    lineup.setAttribute("look", state.look === "painted" ? "painted" : "line");
  }
  const table = byId("compare-table");
  const head = el("tr", {}, el("th", { textContent: "" }), ...chosen.map((variant) => el("th", { scope: "col", textContent: compareName(variant) })));
  const slots = [...new Set(chosen.flatMap((variant) => variant.slots))];
  const anyFleet = chosen.some(isFleetVariant);
  const rows: [string, (variant: Variant) => Figure<number | string> | undefined][] = [
    [say("wholeHeight"), (variant) => (isFleetVariant(variant) ? { value: null, source: null, brief: say("compareLengthwise") } : variant.facts.height)],
    ...(anyFleet ? ([[say("length"), (variant) => sizeFigure(variant, "length")], [say("beam"), (variant) => sizeFigure(variant, "beam")], [say("heightStowed"), (variant) => sizeFigure(variant, "height")]] as [string, (variant: Variant) => Figure<number | string> | undefined][]) : []),
    ...slots.map((slot): [string, (variant: Variant) => Figure<number | string> | undefined] => [slotWord(slot), (variant) => (variant.slots.includes(slot) ? variant.facts.parts[slot] : { value: null, source: null, brief: say("compareNone") })]),
    [say("diameter"), (variant) => variant.facts.diameter],
    [say("first_first_flew"), (variant) => variant.firstFlight],
  ];
  const body = rows.map(([label, read]) =>
    el(
      "tr",
      {},
      el("th", { scope: "row", textContent: label }),
      ...chosen.map((variant) => {
        const figure = read(variant);
        const cell = el("td");
        if (!figure || figure.value === null) cell.append(el("span", { className: "blank", textContent: blankWords(figure) }));
        else cell.textContent = figureWords(figure, " m");
        return cell;
      }),
    ),
  );
  table.replaceChildren(el("thead", {}, head), el("tbody", {}, ...body));
}
byId("compare-filter").replaceChildren(
  ...FILTERS.map((filter) =>
    chip("", `compare-filter-${filter}`, () => {
      editShow();
      compareFilter = filter;
      address.set("cmp", filter === "all" ? null : filter);
      renderCompare();
    }, `compare${filter[0].toUpperCase()}${filter.slice(1)}`),
  ),
);
compareRealBox.addEventListener("change", () => {
  editShow();
  compareReal = compareRealBox.checked;
  address.set("real", compareReal ? null : "off");
  renderCompare();
});
byId("compare-clear").replaceChildren(
  chip("", "compare-clear", () => {
    editShow();
    compared.clear();
    renderCompare();
    compareSearch.focus();
  }, "compareClear"),
);
new ResizeObserver(() => renderCompare()).observe(compareFrame);
new ResizeObserver(() => renderCompare()).observe(compareTools);
compareSearch.addEventListener("input", renderNames);
void dimension(wants3d);
// every other tower and building, from the package's own list, so that one added there appears here by itself
void import("@johnmorrisdotca/tatemono-towers").then(({ LANDMARKS }) => {
  const own: Readonly<Record<string, string>> = { "eiffel-tower": "tower", "statue-of-liberty": "liberty", "ten-storey-building": "building" };
  const added: Standing[] = [];
  for (const one of LANDMARKS) {
    const words = [one.name.en, one.name.ja, one.place.en, one.place.ja, ...one.tags];
    const there = standing.find((thing) => thing.key === own[one.id]);
    if (there) there.words.push(...words);
    else added.push({ key: `landmark:${one.id}`, height: one.height, name: () => `${japanese() ? one.name.ja : one.name.en}${japanese() ? "、" : ", "}${one.height.toLocaleString("en-US")} m`, words });
  }
  standing = [...standing, ...added].sort((a, b) => b.height - a.height);
  shows = comparisons(LANDMARKS);
  const start = shows.findIndex(({ id }) => id === requestedShow);
  if (start >= 0) changeSlide(start);
  else renderCompare();
}, () => undefined).finally(() => { showButton.disabled = false; });

// ------------------------------------------------------------- builder
const builderRocket = byId<UchusenRocket>("builder-rocket");
const builderRows = byId("builder-rows");
// the launch page leads back here with the rocket that it flew
const sent = new URLSearchParams(location.search).get("build");
let builderPicks: string[] = sent ? check(descriptionOf({ build: sent })).parts.map(({ part }) => part.id) : [];
/** The button that flies it, or why it cannot be flown. */
async function renderFly(description: Description) {
  const [{ builtOf }, { say: launchWord }] = await Promise.all([import("../src/launch/own.ts"), import("../src/launch/words.ts")]);
  const built = builtOf(description);
  const grounded = "why" in built;
  byId<HTMLAnchorElement>("builder-fly").href = `launch.html?${new URLSearchParams({ build: JSON.stringify(description) })}`;
  byId("builder-fly").hidden = grounded;
  byId("builder-grounded").hidden = !grounded;
  byId("builder-grounded").textContent = grounded ? launchWord(japanese() ? "ja" : "en", `no-${built.why}`, { p: built.part ?? "" }) : "";
}
function renderBuilder() {
  const { rows, description, report } = builderState(builderPicks);
  // what the builder chose is what stands: a later change starts from here
  builderPicks = rows.map((row) => row.chosen);
  builderRows.replaceChildren(
    ...rows.map((row, index) => {
      const label = el("label", {}, row.label.split(" or ").map((name) => (slotOfName.has(name) ? slotWord(slotOfName.get(name) as string) : name)).join(say("builderOr")));
      if (row.auto) {
        // one answer: no question to ask
        label.append(el("output", { className: "builder-only", textContent: row.options[0].name }));
        label.dataset.testid = `pick-${index}-only`;
        return label;
      }
      const select = el("select");
      select.dataset.testid = `pick-${index}`;
      for (const rocket of new Set(row.options.map((option) => option.rocket))) {
        const group = el("optgroup", { label: rocket });
        for (const option of row.options) if (option.rocket === rocket) group.append(el("option", { value: option.id, textContent: option.name }));
        select.append(group);
      }
      select.value = row.chosen;
      select.addEventListener("change", () => {
        builderPicks[index] = select.value;
        renderBuilder();
      });
      label.append(select);
      return label;
    }),
  );
  const box = byId("builder-report");
  box.dataset.kind = report.custom ? "custom" : "real";
  box.textContent = say("builderReport", { label: report.label, height: report.size?.height.toFixed(1) ?? "" });
  byId("builder-code").textContent = `build(${JSON.stringify(description)})`;
  builderRocket.description = description;
  void renderFly(description);
}
renderBuilder();

// ------------------------------------------------------------- the parts alone
const assets = new URL("assets/", document.baseURI).href;
// a stand-in for a module on a kit ship is that module's own part drawn in another place: the module has its tile, the stand-in ships no picture
const gallery = () =>
  PART_ENTRIES.filter(({ record }) => record.trueTo.length === 0 && !SWAP_STAND_INS.has(record.id)).map(({ record }) =>
    el(
      "figure",
      { className: "tile" },
      el("img", { src: `${assets}parts/${record.id}.svg`, alt: record.name, loading: "lazy", width: 240, height: 320 }),
      el("figcaption", {}, record.name, el("small", { textContent: record.sourced.height.value === null ? say("partJudged") : say("partSize", { height: record.sourced.height.value, width: record.sourced.diameter.value as number }) })),
    ),
  );
byId("gallery").append(...gallery());

// ------------------------------------------------------------- what is coming, and where it all comes from
byId("planned").hidden = PLANNED_ROCKETS.length === 0;
const planned = () =>
  PLANNED_ROCKETS.map((rocket) =>
    el(
      "li",
      {},
      el("strong", { textContent: rocket.name }),
      say("plannedLine", { height: rocket.height.value as number, width: rocket.diameter.value as number, note: rocket.diameter.note ? ` (${rocket.diameter.note.toLowerCase()})` : "", first: rocket.firstFlight.value as string }),
      el("a", { href: SOURCES[rocket.source].url, textContent: SOURCES[rocket.source].publisher, rel: "noopener" }),
      say("plannedEnd"),
    ),
  );
byId("planned-list").append(...planned());
const sourceItems = () =>
  (Object.keys(SOURCES) as SourceId[]).map((id) => {
    const source = SOURCES[id];
    return el("li", {}, el("a", { href: source.url, textContent: source.title, rel: "noopener" }), `, ${source.publisher}${source.date ? `, ${source.date}` : ""}.${source.read === "search" ? say("sourceSearch") : source.read === "cited" ? say("sourceCited") : ""}`);
  });
byId("source-list").append(...sourceItems());
byId("credit-list").append(...(Object.keys(MODEL_CREDITS) as CreditId[]).map((id) => el("li", { textContent: creditLine(id) })));

// ------------------------------------------------------------- one section at a time, chosen in a row, and kept in the address
const MORE = ["builder", "details", "planned", "sources"];
const moreTabs = byId("more-tabs");
for (const id of MORE) {
  const tab = el("button", { type: "button", className: "chip fam-chip", textContent: say(`more_${id}`) });
  tab.dataset.say = `more_${id}`;
  tab.dataset.testid = `more-${id}`;
  tab.setAttribute("role", "tab");
  moreTabs.append(tab);
}
const showMore: (id: string) => void = tabs("more-tabs", (id) => {
  showMore(id);
  history.replaceState(history.state, "", `${location.pathname}${location.search}#${id}`);
});
const askedTab = location.hash.slice(1);
showMore(MORE.includes(askedTab) ? askedTab : MORE[0]);
const anchor = document.getElementById(askedTab);
const anchoredPanel = anchor?.closest<HTMLElement>("#main-view [data-panel]")?.dataset.panel;
if (anchoredPanel) {
  address.set("panel", anchoredPanel === "parts" ? null : anchoredPanel);
  showPanels();
  anchor?.scrollIntoView({ block: "nearest" });
}

// ------------------------------------------------------------- the language: the family's chooser has filled every data-say; what the page draws itself is drawn again
const flightBar = byId<HTMLElement & { words: Record<string, string> }>("flight");
function setWords() {
  for (const option of makers.options) option.textContent = say(`maker_${option.value}`);
  byId("data-note").hidden = !japanese();
  flightBar.words = Object.fromEntries(["play", "pause", "again", "back", "next", "leave", "range", "none", "sourced", "reduced", "from"].map((key) => [key, say(`flight${key[0].toUpperCase()}${key.slice(1)}`)]));
  byId<UchusenBuild>("build-bar").words = {
    play: say("buildPlay"),
    pause: say("buildPause"),
    start: say("buildStart"),
    repeat: say("buildRepeat"),
    range: say("buildRange"),
    day: say("buildDay"),
    done: say("buildDone"),
    rate: say("buildRate"),
    flight: say("buildFlight"),
  };
  flightTitles();
}
/** The page's names for flights, in the reader's language. A step that carries its own title (the kit ships, the first design, Kyotori) keeps it: the table is the generic one. */
function flightTitles() {
  const own = new Set((buildOf(state.variant) ?? []).filter((step) => step.title !== undefined).map((step) => step.slot));
  const titles: Record<string, string> = {};
  for (const key of Object.keys(WORDS.en)) if (key.startsWith("flight_") && !own.has(key.slice("flight_".length))) titles[key.slice("flight_".length)] = say(key);
  byId<UchusenBuild>("build-bar").titles = titles;
}
function speak() {
  setWords();
  renderMain();
  renderCompare();
  renderBuilder();
  lightEngines(hero.getAttribute("engines") === "on");
  showMotion();
  showLights();
  showThrusters();
  drawTurn();
  byId("gallery").replaceChildren(...gallery());
  byId("planned-list").replaceChildren(...planned());
  byId("source-list").replaceChildren(...sourceItems());
}
document.addEventListener("kazoku-languagechange", () => queueMicrotask(speak));
setWords();
