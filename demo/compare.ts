// The wide comparison page: up to eight craft, chosen from one browser, stand in one 3D view at their true size, with the Earth behind them and one set of view controls. What is chosen is kept in the address. A phone shows one craft on the stage and the rest in the line.
import { BESIDE_MOST, LOOK_NAMES, ROCKETS, spaceLength, variantOf, type LookName, type Variant } from "../src/index.ts";
import { setAssetBase, type UchusenRocket } from "../src/element.ts";
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import type { ViewControlsElement } from "@johnmorrisdotca/kazoku-ui/view-controls/element";
import { hasLaunchStack } from "./craftKind.ts";
import { pickerCatalogue } from "./pickerModel.ts";
import { fleetSize, isFleetVariant } from "./sizes.ts";
import { applyTurn, applyWorldTurn, companionsFor, paceFromStep, paceNamed, paceStep, paintThumbs, placeSky, setTurnPace, skyCredit, skyList, type SkyList } from "./sky.ts";
import { mountCamera } from "./compare-camera.ts";
import "@johnmorrisdotca/kazoku-ui/speed-buttons/define";
import { WORDS } from "./words.ts";
import { chip, fillLooks, PAGE_LOOK } from "./chip.ts";
import { mountSelection } from "./selection.ts";
import { bindStage } from "./viewBinder.ts";
import { craftPicture, drawingBudget, type CraftCost } from "./shipPicker.ts";
import { mountShipPicker, type ShipChoice } from "./pickerView.ts";

setAssetBase(new URL("assets/", document.baseURI).href);

const byId = <T extends HTMLElement>(id: string): T => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`no #${id}`);
  return node as T;
};
type Chooser = { word(key: string): string | undefined; lang: string };
const say = (key: string, values: Record<string, string | number> = {}): string => {
  const chooser = (window as unknown as { uchusenLanguage?: Chooser }).uchusenLanguage;
  return (chooser?.word(key) ?? WORDS.en[key] ?? key).replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
};
type Craft = { rocket: string; variant: string; line?: boolean; form: "stack" | "space" };
const MOST = BESIDE_MOST + 1;
/** What a craft added is, in turn: the first of these that is not on screen yet. */
const NEXT: readonly Craft[] = [
  { rocket: "saturn-v", variant: "saturn-v", form: "stack" },
  { rocket: "starship", variant: "v3", form: "stack" },
  { rocket: "fleet-ship-03", variant: "miyamoto", form: "stack" },
  { rocket: "iss", variant: "iss", form: "stack" },
  { rocket: "space-shuttle", variant: "stack", form: "stack" },
];
const lineupPage = new URLSearchParams(location.search).get("layout") === "lineup";
if (lineupPage) {
  document.body.classList.add("fleet-cmp");
  document.title = "Uchusen Rockets 宇宙船: three ships at one scale";
}
const lineupStage = document.getElementById("cmp-view");
const lineupPicture = document.getElementById("lineup");
if (lineupStage && lineupPicture) {
  bindStage(lineupStage, (detail) => {
    const zoom = detail.zoom ?? 1;
    const svg = lineupPicture.shadowRoot?.querySelector("svg");
    const moved = Math.abs(zoom - 1) > 0.001 || Boolean(detail.panX) || Boolean(detail.panY);
    if (svg instanceof SVGElement) svg.style.transform = moved ? `translate(${detail.panX ?? 0}px, ${detail.panY ?? 0}px) scale(${zoom})` : "";
  }, { flat: true, theme: "dark", controls: "basic", zoomMin: "0.25", zoomMax: "8" });
}
if (lineupPage) {
  const wide = document.getElementById("wide");
  const fold = document.getElementById("lineup-fold");
  if (wide) wide.hidden = true;
  if (fold) fold.hidden = false;
  // The wide stage stays in the page, hidden. It still wears the view mark.
  const parked = document.getElementById("hero");
  if (parked instanceof HTMLElement) bindStage(parked, () => undefined);
  // the parked stage is not shown on this layout: its bar's auto-turn has nothing to turn
  (document.getElementById("view-bar") as ViewControlsElement | null)?.pause?.();
  await import("./fleet-compare.ts");
} else {
const hero = byId<UchusenRocket>("hero");
const bar = byId<HTMLElement>("view-bar") as ViewControlsElement;
const address = createAddressState({ defaults: { rocket: "starship", variant: "v3", with: "saturn-v:saturn-v", look: PAGE_LOOK, background: "earth", moon: "", place: "float", labels: "on", spin: "slow" } });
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

const known = (rocket: string | null | undefined, variant: string | null | undefined): Omit<Craft, "form"> | null => {
  if (!rocket || !Object.hasOwn(ROCKETS, rocket)) return null;
  const found = variantOf(rocket, variant || undefined);
  return found ? { rocket, variant: found.id } : null;
};
const first = known(address.get("rocket"), address.get("variant")) ?? { rocket: "starship", variant: "v3" };
// `with` lists the craft beside the first: absent is Saturn V, `none` is nothing. `craft=0` is an empty stage.
const asked = new URLSearchParams(location.search);
const askedWith = asked.get("with");
const others = (askedWith === null ? "saturn-v:saturn-v" : askedWith).split(",").flatMap((key) => {
  const [rocket, variant] = key.split(":");
  const one = known(rocket, variant);
  return one ? [one] : [];
});
const askedForm = (address.get("form") ?? "").split(",");
const lines = new Set(asked.get("line")?.split(","));
let budget = drawingBudget([], 8192, 0);
const state = {
  craft: asked.get("craft") === "0" ? [] : [first, ...others].slice(0, Math.min(MOST, budget.limit)).map((craft, index) => ({ ...craft, line: lines.has(String(index)), form: askedForm[index] === "space" ? "space" as const : "stack" as const })),
  editing: 0,
  asking: null as number | null,
  refused: false,
  chipNames: true,
  glass: null as number | null,
  look: ((LOOK_NAMES as readonly string[]).includes(address.get("look") ?? "") ? address.get("look") : PAGE_LOOK) as LookName,
  background: address.get("background") || "earth",
  moon: address.get("moon") || "",
  place: (address.get("place") === "ground" ? "ground" : "float") as "ground" | "float",
  labels: address.get("labels") !== "off",
};
// one craft on a phone
const phone = matchMedia("(max-width: 820px)");
const room = () => Math.min(MOST, phone.matches ? budget.memory : Math.max(state.craft.length, budget.limit));
const additions = new Set<Craft>();
const shown = (): Craft[] => (phone.matches ? state.craft.slice(state.editing, state.editing + 1) : state.craft);
const variantFor = (craft: Craft) => variantOf(craft.rocket, craft.variant) as Variant;

/** The length the table prints: the whole rocket, or, in space, the parts still flying. */
function drawnMetres(craft: Craft, variant: Variant): number | string | null {
  if (isFleetVariant(variant)) return Math.round(fleetSize(variant).length);
  const whole = variant.facts.height.value;
  if (craft.form !== "space") return whole ?? null;
  return spaceLength(craft.rocket, variant.slots, variant.facts.parts) ?? whole ?? null;
}

// ------------------------------------------------------------- the Earth behind: nothing of it is loaded until it is chosen
const earthHolder = byId("earth-back");
let realisticBarred = false;
hero.addEventListener("uchusen-fallback", () => {
  realisticBarred = true;
  syncEarth();
});
let skyBodies: SkyList | null = null;
let skyKey = "";
function syncSky() {
  const sky = byId("sky-back");
  const moons = byId("sky-moons");
  const credit = byId("sky-credit");
  if (state.background === "none" || state.background === "earth") {
    sky.hidden = true;
    moons.hidden = true;
    credit.hidden = true;
    skyKey = "";
    return;
  }
  const lang = (window as unknown as { uchusenLanguage?: { lang: string } }).uchusenLanguage?.lang === "ja" ? "ja" : "en";
  const form = state.look === "painted" && !realisticBarred ? "painted" : "line";
  const companions = skyBodies ? companionsFor(state.background, state.moon, (id) => skyBodies?.moonsOf(id) ?? []) : state.moon && state.moon !== "all" ? [state.moon] : [];
  const key = `${state.background}|${companions.join(",")}|${form}|${lang}`;
  if (key === skyKey) return;
  skyKey = key;
  placeSky(sky, moons, state.background, companions, form, lang, state.moon);
  credit.hidden = false;
  credit.textContent = "";
  void skyCredit(state.background, state.moon, form).then((text) => {
    if (skyKey !== key) return;
    credit.textContent = text.trim();
    credit.hidden = credit.textContent === "";
  });
}
function syncEarth() {
  byId("earth-credit").hidden = state.background !== "earth";
  syncSky();
  earthHolder.hidden = true;
  hero.setAttribute("world", state.background === "earth" ? "earth" : "off");
  applyWorldTurn(hero);
}

// ------------------------------------------------------------- what is chosen
function keep() {
  if (state.craft.length === 0) {
    address.set("craft", "0");
    address.set("with", "none");
  } else {
    address.set("craft", null);
    address.set("rocket", state.craft[0].rocket);
    address.set("variant", state.craft[0].variant);
    address.set("with", state.craft.slice(1).map((craft) => `${craft.rocket}:${craft.variant}`).join(",") || "none");
  }
  address.set("line", state.craft.flatMap((craft, index) => craft.line ? [index] : []).join(",") || null);
  address.set("look", state.look);
  address.set("background", state.background);
  address.set("moon", state.moon);
  address.set("place", state.place);
  const forms = state.craft.map((craft) => craft.form);
  address.set("form", forms.some((form) => form === "space") ? forms.join(",") : null);
  address.set("labels", state.labels ? "on" : "off");
}

function magnifierIcon(): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  circle.setAttribute("cx", "6.5");
  circle.setAttribute("cy", "6.5");
  circle.setAttribute("r", "4");
  const handle = document.createElementNS("http://www.w3.org/2000/svg", "line");
  handle.setAttribute("x1", "9.6");
  handle.setAttribute("y1", "9.6");
  handle.setAttribute("x2", "13.5");
  handle.setAttribute("y2", "13.5");
  svg.append(circle, handle);
  return svg;
}

function shortName(craft: Craft): string {
  return variantFor(craft).name.split(",")[0].replace(/^ISV (?:[^a-zA-Z]+ )?/, "");
}

function renderCraft() {
  const row = byId("cw-craft");
  const limit = room();
  const chips: HTMLElement[] = [];
  for (const [index, craft] of state.craft.entries()) {
    const name = shortName(craft);
    const group = document.createElement("span");
    group.className = "cw-craft-chip";
    group.dataset.testid = `cw-craft-${index}`;
    group.tabIndex = 0;
    const frame = document.createElement("span");
    frame.className = "cw-pic";
    const picture = document.createElement("button");
    picture.type = "button";
    picture.className = "cw-picture";
    picture.setAttribute("aria-label", name);
    picture.setAttribute("aria-pressed", String(index === state.editing));
    picture.append(craftPicture(craft.rocket, craft.variant));
    picture.addEventListener("click", () => edit(index));
    frame.append(picture);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "cw-remove";
    remove.dataset.testid = `cw-remove-${index}`;
    remove.textContent = "×";
    remove.setAttribute("aria-label", say("cmpRemove", { name }));
    remove.addEventListener("click", () => askRemove(index));
    const glass = document.createElement("button");
    glass.type = "button";
    glass.className = "cw-magnify";
    glass.dataset.testid = `cw-glass-${index}`;
    glass.setAttribute("aria-label", say("cmpGlass"));
    glass.setAttribute("aria-pressed", String(state.glass === index));
    glass.append(magnifierIcon());
    glass.addEventListener("click", () => {
      state.glass = state.glass === index ? null : index;
      renderGlass();
      renderCraft();
    });
    frame.append(remove, glass);
    group.append(frame);
    const label = document.createElement("button");
    label.type = "button";
    label.className = "chip fam-chip";
    label.textContent = `${index + 1}. ${name}`;
    label.hidden = !state.chipNames;
    label.title = variantFor(craft).name;
    label.setAttribute("aria-pressed", String(index === state.editing));
    label.addEventListener("click", () => edit(index));
    group.append(label);
    group.addEventListener("keydown", (event) => {
      if (event.key === "Delete") askRemove(index);
    });
    chips.push(group);
  }
  row.replaceChildren(...chips);
  const scroll = row.parentElement;
  if (scroll) scroll.classList.toggle("is-overflowing", row.scrollWidth > row.clientWidth + 1);
  const tools = byId("cw-craft-tools");
  const count = document.createElement("p");
  count.dataset.testid = "cw-count";
  count.textContent = say("cmpCount", { n: state.craft.length, limit });
  const extras: HTMLElement[] = [count, chip(say("pickerTitle"), "cw-picker", () => {
    shipPicker.expand();
    shipPicker.scrollIntoView({ block: "nearest" });
  })];
  if (state.craft.length < limit) extras.push(chip(say("cmpAdd"), "cw-add", add));
  tools.replaceChildren(...extras);
  const note = byId("cw-budget");
  note.hidden = !state.refused;
  const full = state.craft.length >= budget.memory;
  note.textContent = state.refused ? say(full ? "cmpMemory" : "cmpBudget", { limit }) : "";
  if (state.refused && !full && !phone.matches && budget.heaviest >= 0 && state.look !== "line") {
    const heavy = state.craft[budget.heaviest];
    if (heavy) note.append(chip(say("cmpLighten", { name: shortName(heavy) }), "cw-lighten", () => {
      heavy.line = true;
      state.refused = false;
      renderAll();
    }));
  }
  const ask = byId("cw-ask");
  const pending = state.asking === null ? undefined : state.craft[state.asking];
  ask.hidden = !pending;
  ask.replaceChildren();
  if (pending && state.asking !== null) {
    const name = shortName(pending);
    const actions = document.createElement("span");
    actions.className = "cw-ask-actions";
    actions.append(chip(say("cmpYes"), "cw-remove-yes", confirmRemove), chip(say("cmpNo"), "cw-remove-no", cancelRemove));
    ask.setAttribute("aria-label", say("cmpAsk", { name }));
    ask.append(document.createTextNode(say("cmpAsk", { name })), actions);
    const anchor = row.querySelector(`[data-testid="cw-craft-${state.asking}"] .cw-pic`);
    if (anchor) {
      anchor.scrollIntoView({ block: "nearest", inline: "nearest" });
      placeAsk(anchor, ask);
      actions.querySelectorAll("button")[1]?.focus({ preventScroll: true });
    }
  }
  byId("cw-chip-look").replaceChildren(
    chip(say("cmpNamed"), "cw-named", () => {
      state.chipNames = true;
      renderCraft();
    }, state.chipNames),
    chip(say("cmpPicture"), "cw-picture", () => {
      state.chipNames = false;
      renderCraft();
    }, !state.chipNames),
  );
  renderGlass();
}

function renderGlass() {
  const box = byId("cw-glass");
  const craft = state.glass === null ? undefined : state.craft[state.glass];
  box.hidden = !craft;
  box.replaceChildren();
  if (!craft) return;
  box.append(craftPicture(craft.rocket, craft.variant));
  const note = document.createElement("p");
  const variant = variantFor(craft);
  const height = drawnMetres(craft, variant);
  note.textContent = typeof height === "number" ? `${variant.name}, ${height.toLocaleString("en-US")} m` : variant.name;
  box.append(note);
}

function renderPickers() {
  const editing = state.craft[state.editing];
  if (editing) shipPicker.sync(editing);
  shipPicker.refresh();
  byId("places").replaceChildren(
    chip(say("cmpFloat"), "place-float", () => pickPlace("float"), state.place === "float"),
    chip(say("cmpGround"), "place-ground", () => pickPlace("ground"), state.place === "ground"),
  );
  byId("forms").replaceChildren(
    chip(say("cmpStack"), "form-stack", () => pickForm("stack"), editing?.form !== "space"),
    chip(say("cmpSpace"), "form-space", () => pickForm("space"), editing?.form === "space"),
  );
  // a lone craft has no stack that leaves it, so "Launch stack" and "In space" would be the same picture
  (byId("forms").closest(".field") as HTMLElement).hidden = editing !== undefined && !hasLaunchStack(editing.rocket, editing.variant);
  byId("label-toggle").replaceChildren(
    chip(say("cmpLabelsOn"), "labels-on", () => pickLabels(true), state.labels),
    chip(say("cmpLabelsOff"), "labels-off", () => pickLabels(false), !state.labels),
  );
  fillLooks(byId("looks"), state.look, (look) => pickLook(look as LookName));
  drawSky();
}

function skyName(id: string): string {
  if (id === "none" || id === "earth" || id === "moon") return say(`background_${id}`);
  if (id === "all") return say("moonsAll");
  const lang = (window as unknown as { uchusenLanguage?: { lang: string } }).uchusenLanguage?.lang === "ja" ? "ja" : "en";
  return skyBodies?.name(id, lang) ?? id;
}
function skyButton(id: string, testid: string, on: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = id === "none" ? "thumb thumb-none" : "thumb";
  button.dataset.testid = testid;
  button.dataset.sky = id;
  button.setAttribute("aria-label", skyName(id));
  const dot = document.createElement("span");
  dot.className = "thumb-dot";
  const name = document.createElement("span");
  name.className = "thumb-name";
  name.textContent = skyName(id);
  button.append(dot, name);
  button.addEventListener("click", on);
  if ((id !== "all" && id === state.background) || (id === "all" && state.moon === "all") || (id !== "all" && id === state.moon)) button.setAttribute("aria-pressed", "true");
  return button;
}
function drawSky() {
  const order = skyBodies?.order ?? ["none", "earth"];
  const lang = (window as unknown as { uchusenLanguage?: { lang: string } }).uchusenLanguage?.lang === "ja" ? "ja" : "en";
  byId("backgrounds").replaceChildren(...order.map((id) => skyButton(id, `background-${id}`, () => pickBackground(id))));
  const moons = skyBodies && state.background !== "none" && state.background !== "sun" ? skyBodies.moonsOf(state.background) : [];
  const row = byId("moons");
  const heading = byId("moon-heading");
  heading.hidden = moons.length === 0;
  row.hidden = moons.length === 0;
  const planet = skyBodies?.name(state.background, lang) ?? "";
  heading.textContent = moons.length === 0 ? "" : say("moonsOf", { name: planet });
  row.replaceChildren(skyButton("all", "moon-all", () => pickMoon(state.moon === "all" ? "" : "all")), ...moons.map((id) => skyButton(id, `moon-${id}`, () => pickMoon(state.moon === id ? "" : id))));
  void paintThumbs(byId("backgrounds"), lang);
  void paintThumbs(row, lang);
}
void skyList().then((got) => {
  skyBodies = got;
  if (!got.known(state.background)) {
    state.background = "earth";
    state.moon = "";
  } else if (state.moon && state.moon !== "all" && !got.moonsOf(state.background).includes(state.moon)) state.moon = "";
  skyKey = "";
  drawSky();
  syncEarth();
});

function renderTable() {
  const head = document.createElement("tr");
  for (const text of ["", say("length"), say("madeBy")]) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = text;
    head.append(th);
  }
  const rows = state.craft.map((craft) => {
    const variant = variantFor(craft);
    const tr = document.createElement("tr");
    tr.dataset.craft = `${craft.rocket}:${craft.variant}`;
    const name = document.createElement("th");
    name.scope = "row";
    name.textContent = variant.name;
    const height = drawnMetres(craft, variant);
    const length = tr.insertCell();
    length.textContent = typeof height === "number" ? `${height.toLocaleString("en-US")} m` : say("noSource");
    const made = tr.insertCell();
    made.textContent = ROCKETS[craft.rocket].madeBy.value ?? "";
    tr.prepend(name);
    return tr;
  });
  const table = byId("cw-table");
  const thead = document.createElement("thead");
  thead.append(head);
  const tbody = document.createElement("tbody");
  tbody.append(...rows);
  table.replaceChildren(thead, tbody);
}

/** The view controls tip as far as the first craft allows. */
function limitTilt() {
  const one = shown()[0];
  if (!one) return;
  const max = variantFor(one).view?.tiltMax ?? 45;
  if (bar.getAttribute("tilt-max") !== String(max)) bar.setAttribute("tilt-max", String(max));
  if (Math.abs(bar.state.tilt) > max) bar.set({ tilt: Math.sign(bar.state.tilt) * max });
}

let framed = "";
function renderStage() {
  const list = shown();
  const empty = byId("cw-empty");
  if (list.length === 0) {
    framed = "";
    byId("cw-arrows").replaceChildren();
    hero.hidden = true;
    empty.hidden = false;
    return;
  }
  hero.hidden = false;
  empty.hidden = true;
  const [one, ...rest] = list;
  limitTilt();
  hero.setAttribute("rocket", one.rocket);
  hero.setAttribute("variant", one.variant);
  hero.setAttribute("show", "together");
  hero.setAttribute("look", state.look);
  const lights = address.get("lights");
  if (lights) hero.setAttribute("lights", lights);
  else hero.removeAttribute("lights");
  hero.setAttribute("beside", rest.length ? rest.map((craft) => `${craft.rocket}:${craft.variant}${craft.form === "space" ? ":space" : ""}`).join(",") : "off");
  if (one.form === "space") hero.setAttribute("form", "space");
  else hero.removeAttribute("form");
  if (state.place === "float") hero.setAttribute("float", "");
  else hero.removeAttribute("float");
  if (state.labels) hero.removeAttribute("names");
  else hero.setAttribute("names", "off");
  hero.setAttribute("scale-note", say("cmpPlinth"));
  hero.setAttribute("off-screen", say("cmpOffScreen"));
  // the whole row is in the picture whenever it changes
  const now = list.map((craft) => `${craft.rocket}:${craft.variant}:${craft.form}`).join(",");
  if (now !== framed) {
    framed = now;
    if (!hero.parentElement?.dataset.selected) bar.fit();
  }
  syncEarth();
  hero.dataset.line = list.flatMap((craft, index) => craft.line ? [index] : []).join(",");
  hero.dispatchEvent(new Event("compare-change"));
}

function renderAll() {
  state.asking = null;
  renderCraft();
  renderPickers();
  renderTable();
  renderStage();
  keep();
  selection.sync();
}

// ------------------------------------------------------------- the choices
function edit(index: number) {
  state.editing = index;
  if (!state.craft[index]) return;
  renderAll();
  hero.dispatchEvent(new Event("compare-choice"));
}

function placeAsk(anchor: Element, ask: HTMLElement) {
  const rect = anchor.getBoundingClientRect();
  ask.style.left = `${Math.max(8, Math.min(innerWidth - ask.offsetWidth - 8, rect.left))}px`;
  ask.style.top = `${rect.bottom + ask.offsetHeight + 6 < innerHeight ? rect.bottom + 6 : Math.max(8, rect.top - ask.offsetHeight - 6)}px`;
}

function askRemove(index: number) {
  state.asking = index;
  renderCraft();
}
function cancelRemove() {
  const index = state.asking;
  state.asking = null;
  renderCraft();
  byId("cw-craft").querySelector<HTMLElement>(`[data-testid="cw-craft-${index}"]`)?.focus();
}
function confirmRemove() {
  const index = state.asking;
  if (index === null) return;
  additions.delete(state.craft[index]);
  selection.remove(index);
  state.craft.splice(index, 1);
  state.editing = Math.max(0, Math.min(state.editing - Number(index < state.editing), state.craft.length - 1));
  state.glass = null;
  state.refused = false;
  renderAll();
  hero.dispatchEvent(new CustomEvent("compare-remove", { detail: index }));
}
function add() {
  const taken = new Set(state.craft.map((craft) => craft.rocket));
  const next = [...NEXT, ...pickerCatalogue()].find((craft) => !taken.has(craft.rocket));
  if (next) chooseFromPicker(next, true);
}
function pickForm(form: "stack" | "space") {
  const editing = state.craft[state.editing];
  if (!editing) return;
  editing.form = form;
  renderAll();
}
function pickPlace(place: "ground" | "float") {
  state.place = place;
  renderAll();
}
function pickLabels(on: boolean) {
  state.labels = on;
  renderAll();
}
function pickLook(look: LookName) {
  state.look = look;
  renderAll();
}
function pickBackground(background: string) {
  state.background = background;
  state.moon = "";
  skyKey = "";
  renderAll();
}
function pickMoon(moon: string) {
  state.moon = moon;
  skyKey = "";
  renderAll();
}

function chooseFromPicker(choice: ShipChoice, toggle: boolean): void {
  const at = toggle ? state.craft.findIndex((craft) => craft.rocket === choice.rocket) : state.editing;
  if (at >= 0 && toggle) {
    askRemove(at);
    return;
  }
  if (at < 0 && state.craft.length >= room()) {
    state.refused = true;
    renderCraft();
    byId("cw-budget").scrollIntoView({ block: "nearest" });
    return;
  }
  state.refused = false;
  if (at >= 0) state.craft[at].variant = choice.variant;
  else {
    const craft = { ...choice, line: false, form: "stack" as const };
    state.craft.push(craft);
    if (!phone.matches) additions.add(craft);
  }
  edit(at >= 0 ? at : state.craft.length - 1);
}

const shipPicker = mountShipPicker(hero.parentElement!, state.craft[0] ?? first, chooseFromPicker, {
  inline: byId("ship-choice"),
  selected: () => state.craft,
  count: () => say("cmpCount", { n: state.craft.length, limit: room() }),
});

let timings: number[] = [];
let lastCosts = "";
hero.addEventListener("uchusen-draw", () => {
  const canvas = hero.shadowRoot?.querySelector("canvas");
  const raw = canvas?.dataset.craftCost;
  if (!canvas || !raw || phone.matches) return;
  const costs: CraftCost[] = raw.split(",").map((item, index) => {
    const [triangles, textures] = item.split(":").map(Number);
    return { triangles, textures, line: state.look === "line" || !!state.craft[index]?.line };
  });
  if (costs.length !== state.craft.length) return;
  if (lastCosts !== raw) timings = [];
  lastCosts = raw;
  timings.push(Number(canvas.dataset.frameMs));
  if (timings.length > 7) timings.shift();
  const measured = timings.length < 5 ? 0 : [...timings].sort((a, b) => a - b)[Math.floor(timings.length / 2)];
  const before = room();
  const textureSize = Number(canvas.dataset.maxTexture);
  budget = drawingBudget(costs, textureSize, measured);
  // Only a draw of the new list can tell us how much the added craft cost.
  const count = state.craft.length;
  while (budget.limit < state.craft.length && additions.has(state.craft[state.craft.length - 1])) {
    state.craft.pop();
    costs.pop();
    budget = drawingBudget(costs, textureSize, measured);
  }
  additions.clear();
  if (state.craft.length < count) {
    state.editing = state.craft.length - 1;
    state.glass = null;
    state.refused = true;
    renderAll();
    for (let index = count - 1; index >= state.craft.length; index--) {
      hero.dispatchEvent(new CustomEvent("compare-remove", { detail: index }));
    }
    return;
  }
  if (before !== room() && state.asking === null) {
    renderCraft();
    shipPicker.refresh();
  }
});

const selection = mountSelection({
  picture: hero,
  address,
  craft: () => state.craft,
  visible: () => shown().length,
  pageLook: pickLook,
  pageLights: (lights) => {
    address.set("lights", lights === "all" ? null : lights);
    hero.setAttribute("lights", lights);
  },
  choose: (index, choice) => {
    state.craft[index] = { ...state.craft[index], ...choice };
    state.editing = index;
    renderAll();
  },
});

const refreshCamera = mountCamera({
  hero,
  bar,
  address,
  say,
  names: () => state.craft.map(shortName),
  picture: (index) => craftPicture(state.craft[index].rocket, state.craft[index].variant),
  editing: () => state.editing,
  phone: () => phone.matches,
  show: (index) => {
    if (index !== state.editing && state.craft[index]) {
      state.editing = index;
      renderAll();
    }
  },
  earth: () => { if (state.background !== "earth") pickBackground("earth"); },
});
phone.addEventListener("change", () => {
  additions.clear();
  renderAll();
  refreshCamera();
});
document.addEventListener("kazoku-languagechange", () => queueMicrotask(renderAll));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.asking !== null) cancelRemove();
});
byId("cw-craft").parentElement?.addEventListener("scroll", () => {
  if (state.asking === null) return;
  const anchor = document.querySelector(`[data-testid="cw-craft-${state.asking}"] .cw-pic`);
  const ask = byId("cw-ask");
  if (!anchor || ask.hidden) return;
  placeAsk(anchor, ask);
});
renderAll();
document.documentElement.dataset.ready = "true";
}
