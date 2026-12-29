// The builder and the Embed page share this screen: the same rows, the same live rocket and the same embed panel.
// Both pages keep the choice in the address. The copied code still points at the bare frame, embed.html.
import "@johnmorrisdotca/kazoku-ui/wide-layout/define";
import "@johnmorrisdotca/kazoku-ui/embed-panel/define";
import type { EmbedPanelElement } from "@johnmorrisdotca/kazoku-ui/embed-panel/element";
import { embedCode, embedNote, LOOK_NAMES, OPTION_ATTRIBUTES, ROCKETS, VIEW_NAMES, attributesFromOptions, paintedCredit, rocketFromParams, rocketToParams, showsOf, variantOf, type LookName, type RocketOptions } from "../src/index.ts";
import { setAssetBase, type UchusenRocket } from "../src/element.ts";
import { isListed } from "./listed.ts";
import { KINDS, LABELS, packageKind, panelCode, pictureOf, SIZES, type Kind } from "./embed-code.ts";
import { fillEngines, fillLooks, fillParts, fillViews, PAGE_LOOK } from "./chip.ts";
import { bindStage } from "./viewBinder.ts";
import { mountShipPicker, type ShipPickerElement } from "./pickerView.ts";

export function mountCodePage(options: { address: boolean }): void {
  setAssetBase(new URL("assets/", document.baseURI).href);

  const byId = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
  const rocketNode = byId<UchusenRocket>("rocket");
  bindStage(rocketNode, (detail) => rocketNode.drive(detail), { theme: "dark", controls: "basic", testid: "view-bar" });
  const state = { rocket: "starship", variant: "v3", show: "together", look: PAGE_LOOK, view: "three-quarter", engines: "off" };
  const panel = byId<EmbedPanelElement>("embed-panel");
  let shipPicker: ShipPickerElement | undefined;
  const here = new URL(".", location.href).href;

  function chosenOptions(): RocketOptions {
    return { rocket: state.rocket, variant: state.variant, show: state.show, look: state.look, view: state.view, ...(state.engines === "on" ? { engines: "on" } : {}) };
  }

  function readAddress(): void {
    const asked = rocketFromParams(new URLSearchParams(location.search));
    const entry = asked.rocket ? ROCKETS[asked.rocket] : undefined;
    if (!entry || !isListed(entry.id)) return;
    state.rocket = entry.id;
    state.variant = entry.variants.some((variant) => variant.id === asked.variant) ? asked.variant ?? entry.defaultVariant : entry.defaultVariant;
    const shows = showsOf(variantOf(state.rocket, state.variant)?.slots ?? []);
    state.show = asked.show && shows.includes(asked.show) ? asked.show : "together";
    state.look = asked.look && (LOOK_NAMES as readonly string[]).includes(asked.look) ? (asked.look as LookName) : PAGE_LOOK;
    state.view = asked.view && (VIEW_NAMES as readonly string[]).includes(asked.view) ? asked.view : "three-quarter";
    state.engines = asked.engines === "on" ? "on" : "off";
  }

  let picked = false;

  function writeAddress(chosen: RocketOptions): void {
    const params = rocketToParams(chosen);
    const current = new URLSearchParams(location.search);
    if (!options.address) {
      if (!picked && !current.has("rocket")) return;
      for (const key of [...params.keys()]) if (key !== "rocket" && key !== "variant") params.delete(key);
    }
    for (const key of ["wide", "picker", "picker-at", "layout"]) {
      const value = current.get(key);
      if (value !== null) params.set(key, value);
    }
    const next = `?${params.toString()}`;
    if (location.search !== next) history.replaceState(null, "", next);
  }

  function draw(): void {
    const entry = ROCKETS[state.rocket];
    if (!entry) return;
    const slots = variantOf(state.rocket, state.variant)?.slots ?? [];
    const shows = showsOf(slots);
    if (!shows.includes(state.show)) state.show = shows[0] ?? "together";
    fillParts(byId("shows"), shows, state.show, (id) => {
      state.show = id;
      draw();
    });
    fillLooks(byId("looks"), state.look, (id) => {
      state.look = id as LookName;
      draw();
    });
    fillViews(byId("views"), state.view, (id) => {
      state.view = id;
      draw();
    });
    fillEngines(byId("engines"), state.engines, (id) => {
      state.engines = id;
      draw();
    });
    const chosen = chosenOptions();
    const attributes = attributesFromOptions(chosen);
    for (const name of OPTION_ATTRIBUTES) {
      if (Object.hasOwn(attributes, name)) rocketNode.setAttribute(name, attributes[name] as string);
      else rocketNode.removeAttribute(name);
    }
    rocketNode.setAttribute("spin", "off");
    byId("builder-label").textContent = `${entry.name}, ${variantOf(state.rocket, state.variant)?.name ?? state.variant}`;
    panel.openHref = `embed.html?${rocketToParams(chosen).toString()}`;
    panel.update();
    writeAddress(chosen);
    shipPicker?.sync({ rocket: state.rocket, variant: state.variant });
  }

  panel.kinds = KINDS;
  panel.labels = LABELS;
  panel.sizes = SIZES;
  panel.size = 480;
  panel.generate = ({ kind, size, preview }) => panelCode(kind as Kind, chosenOptions(), { size, ...(preview ? { site: here } : {}) });
  panel.preview = () => {
    const holder = document.createElement("div");
    holder.innerHTML = embedCode(chosenOptions(), "svg");
    return pictureOf(holder);
  };
  panel.note = ({ kind }) => {
    const own = kind === "html" || kind === "iframe" || kind === "module" || kind === "svg" || kind === "data" || kind === "link";
    return own ? embedNote(packageKind(kind as Kind), chosenOptions()) : "The rocket's element from the package, for a page built with a bundler. The 3D view needs three.js; the drawing does not.";
  };
  panel.credits = () => {
    const credit = paintedCredit(chosenOptions());
    return credit === "" ? "" : `Keep this credit with a painted rocket, however you use it. ${credit}`;
  };

  function pick(rocket: string, variant?: string): void {
    const entry = ROCKETS[rocket];
    if (!entry) return;
    picked = true;
    state.rocket = rocket;
    state.variant = variant && entry.variants.some((one) => one.id === variant) ? variant : entry.defaultVariant;
    state.show = "together";
    draw();
  }

  readAddress();
  const codeStage = document.querySelector<HTMLElement>(".stage-box .view-space");
  if (codeStage) shipPicker = mountShipPicker(codeStage, { rocket: state.rocket, variant: state.variant }, (choice) => pick(choice.rocket, choice.variant), { inline: byId("ship-choice") });
  draw();
  queueMicrotask(() => {
    document.documentElement.dataset.ready = "true";
  });
}
