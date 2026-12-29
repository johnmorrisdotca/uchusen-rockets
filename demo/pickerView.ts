// The ship picker, drawn two ways from one model. layout=browser uses three columns. layout=card is the Card stack. The window around it is the Card frame.
import "@johnmorrisdotca/kazoku-ui/options-window/define";
import { LAUNCHABLE, MAKERS, ROCKETS, variantOf, figureWords } from "../src/index.ts";
import { launchMark } from "./chip.ts";
import { WORDS } from "./words.ts";
import { craftPicture } from "./shipPicker.ts";
import { familiesOf, filterCraft, parseLayout, pickerCatalogue, pickerKind, pickerKinds, PickerModel, type PickerCraft, type PickerKind, type PickerLayout } from "./pickerModel.ts";

type Chooser = { word(key: string): string | undefined };

const word = (key: string): string => {
  const chooser = (window as unknown as { uchusenLanguage?: Chooser }).uchusenLanguage;
  return chooser?.word(key) ?? (WORDS.en as Record<string, string>)[key] ?? key;
};

const KIND_KEY: Record<PickerKind, string> = { rocket: "pickerKindRocket", craft: "pickerKindCraft", station: "pickerKindStation", fleet: "pickerKindFleet" };

export interface ShipChoice {
  rocket: string;
  variant: string;
}

type PickerOptions = {
  inline?: HTMLElement;
  choices?: readonly ShipChoice[];
  selected?: () => readonly ShipChoice[];
  count?: () => string;
};

export class ShipPickerElement extends HTMLElement {
  static observedAttributes = ["layout"];

  #model = new PickerModel();
  #options: PickerOptions = {};
  #expanded = false;
  #ready = false;
  #focusSearch = false;
  #initialized = false;

  configure(options: PickerOptions): void {
    this.#options = options;
    if (options.choices) this.#model.rows = pickerCatalogue(options.choices);
  }

  expand(): void {
    this.#expanded = true;
    this.#paint();
    this.querySelector<HTMLInputElement>(".pk-search")?.focus();
  }

  onChoose: (choice: ShipChoice, toggle: boolean) => void = () => undefined;

  connectedCallback(): void {
    this.#ready = true;
    const current = this.#model.current;
    if (!this.#initialized && current) this.#model.kind = current.kind;
    this.#initialized = true;
    this.#paint();
  }

  attributeChangedCallback(): void {
    if (this.#ready) this.#paint();
  }

  /** Keep the current choice in step with the page. */
  sync(choice: ShipChoice): void {
    if (this.#ready && this.childElementCount > 0 && choice.rocket === this.#model.rocket && choice.variant === this.#model.variant) return;
    this.#model.choose(choice.rocket, choice.variant);
    if (this.#ready) this.#paint();
  }

  /** Draw again, for a language change. */
  refresh(): void {
    if (this.#ready) this.#paint();
  }

  #layout(): PickerLayout {
    return parseLayout(this.getAttribute("layout"));
  }

  #paint(): void {
    const layout = this.#layout();
    const focus = this.#focusSearch || this.querySelector(".pk-search") === document.activeElement;
    this.#focusSearch = false;
    this.dataset.layout = layout;
    this.dataset.testid = "ship-picker";
    const inline = this.parentElement === this.#options.inline;
    const root = document.createElement("div");
    if (inline) {
      const chosen = this.#options.selected?.().find((one) => one.rocket === this.#model.rocket);
      const variant = variantOf(this.#model.rocket, this.#model.variant);
      const title = this.#options.selected && !chosen ? "" : variant?.name;
      const toggle = this.#press(word("pickerTitle"), this.#expanded, () => {
        this.#expanded = !this.#expanded;
        this.#paint();
        this.querySelector<HTMLButtonElement>(".pk-summary")?.focus();
      });
      toggle.className = "pk-summary";
      toggle.dataset.testid = "picker-inline";
      toggle.removeAttribute("aria-pressed");
      toggle.setAttribute("aria-expanded", String(this.#expanded));
      if (title) toggle.prepend(craftPicture(this.#model.rocket, this.#model.variant), document.createTextNode(title + " · " + figureWords(variant?.facts.height, " m") + " "));
      this.replaceChildren(toggle);
      if (!this.#expanded) return;
    }
    root.className = `pk pk-${layout}`;
    const shown = filterCraft(this.#model.rows, this.#model);
    if (layout === "browser") root.append(this.#side());
    const mid = document.createElement("div");
    mid.className = "pk-mid";
    mid.append(this.#searchBox(), ...(layout === "card" || layout === "grid" ? [this.#chips()] : []), this.#grid(shown));
    root.append(mid, this.#facts());
    if (this.#options.count) {
      const count = document.createElement("output");
      count.textContent = this.#options.count();
      mid.prepend(count);
    }
    if (inline) this.append(root);
    else this.replaceChildren(root);
    if (focus) this.querySelector<HTMLInputElement>(".pk-search")?.focus();
  }

  #searchBox(): HTMLInputElement {
    const input = document.createElement("input");
    input.type = "search";
    input.className = "pk-search";
    input.dataset.testid = "ship-picker-search";
    input.setAttribute("aria-label", word("pickerSearch"));
    input.placeholder = word("pickerSearch");
    input.value = this.#model.search;
    input.addEventListener("input", () => {
      if (!this.#model.search) {
        this.#model.kind = "all";
        this.#model.family = "all";
      }
      this.#model.search = input.value;
      this.#focusSearch = true;
      this.#paint();
    });
    return input;
  }

  #side(): HTMLElement {
    const side = document.createElement("div");
    side.className = "pk-side";
    side.setAttribute("role", "group");
    side.setAttribute("aria-label", word("pickerKinds"));
    side.append(...this.#kindButtons(), ...this.#familyButtons());
    return side;
  }

  #chips(): HTMLElement {
    const box = document.createElement("div");
    box.className = "pk-kinds";
    box.append(...this.#kindButtons(), ...this.#familyButtons());
    return box;
  }

  #kindButtons(): HTMLButtonElement[] {
    const all = this.#press(word("pickerAllKinds"), this.#model.kind === "all", () => {
      this.#model.kind = "all";
      this.#paint();
    });
    all.dataset.testid = "pick-kind-all";
    return [all, ...pickerKinds().filter((kind) => this.#model.rows.some((row) => row.kind === kind)).map((kind) => {
      const button = this.#press(word(KIND_KEY[kind]), this.#model.kind === kind, () => {
        this.#model.kind = kind;
        if (this.#model.family !== "all" && !familiesOf(this.#model.rows, kind).includes(this.#model.family)) this.#model.family = "all";
        this.#paint();
      });
      button.dataset.testid = `pick-kind-${kind}`;
      return button;
    })];
  }

  #familyButtons(): HTMLButtonElement[] {
    const families = familiesOf(this.#model.rows, this.#model.kind);
    const all = this.#press(word("pickerAllFamilies"), this.#model.family === "all", () => {
      this.#model.family = "all";
      this.#paint();
    });
    all.dataset.testid = "pick-family-all";
    return [all, ...families.map((id) => {
      const button = this.#press(MAKERS[id], this.#model.family === id, () => {
        this.#model.family = id;
        this.#paint();
      });
      button.dataset.testid = `pick-family-${id}`;
      return button;
    })];
  }

  #grid(shown: readonly PickerCraft[]): HTMLElement {
    const grid = document.createElement("div");
    grid.className = "pk-grid";
    const selected = this.#options.selected?.();
    grid.setAttribute("role", selected ? "group" : "listbox");
    grid.setAttribute("aria-label", word("pickerTitle"));
    if (shown.length === 0) {
      const empty = document.createElement("p");
      empty.className = "pk-empty";
      empty.textContent = word("pickerEmpty");
      grid.append(empty);
      return grid;
    }
    for (const row of shown) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pk-craft";
      button.dataset.testid = `pick-${row.rocket}`;
      const choice = selected?.find((one) => one.rocket === row.rocket);
      if (selected) button.setAttribute("aria-pressed", String(!!choice));
      else {
        button.setAttribute("role", "option");
        button.setAttribute("aria-selected", String(row.rocket === this.#model.rocket));
      }
      const model = choice?.variant ?? (row.rocket === this.#model.rocket ? this.#model.variant : row.variant);
      button.append(craftPicture(row.rocket, model), document.createElement("span"));
      button.lastElementChild!.textContent = row.name;
      if (LAUNCHABLE[row.rocket]) button.append(launchMark());
      button.addEventListener("click", () => this.#choose(row.rocket, model, true));
      grid.append(button);
    }
    return grid;
  }

  #facts(): HTMLElement {
    const facts = document.createElement("div");
    facts.className = "pk-facts";
    facts.dataset.testid = "ship-picker-facts";
    const row = this.#model.current;
    const entry = ROCKETS[this.#model.rocket];
    const variant = variantOf(this.#model.rocket, this.#model.variant);
    const name = document.createElement("strong");
    if (this.#options.selected && !this.#options.selected().length) {
      name.textContent = word("cmpEmpty");
      facts.append(name);
      return facts;
    }
    name.textContent = variant?.name ?? row?.name ?? this.#model.rocket;
    const kind = document.createElement("span");
    kind.textContent = word(KIND_KEY[row?.kind ?? pickerKind(this.#model.rocket)]);
    const fact = document.createElement("span");
    fact.textContent = figureWords(variant?.facts.height, " m");
    const family = document.createElement("span");
    family.textContent = row?.familyName ?? "";
    facts.append(name, kind, family, fact);
    const variants = document.createElement("div");
    variants.className = "pk-variants";
    if (this.#options.choices) return facts;
    for (const one of entry?.variants ?? []) {
      const button = this.#press(one.name, one.id === this.#model.variant, () => this.#choose(this.#model.rocket, one.id));
      button.dataset.testid = `pick-variant-${one.id}`;
      variants.append(button);
    }
    facts.append(variants);
    return facts;
  }

  #press(label: string, on: boolean, run: () => void): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pk-pill";
    button.textContent = label;
    button.setAttribute("aria-pressed", String(on));
    button.addEventListener("click", run);
    return button;
  }

  #choose(rocket: string, variant: string, toggle = false): void {
    if (!this.#options.selected) this.#expanded = false;
    this.onChoose({ rocket, variant }, toggle);
    this.#paint();
  }
}

const TAG = "uchusen-ship-picker";

export function defineShipPicker(): void {
  if (customElements.get(TAG) === undefined) customElements.define(TAG, ShipPickerElement);
}

/**
 * The floating Ship picker, on the Card window. `layout` on the picker switches Card and Browser. It starts folded, and folds again when a craft is chosen, so the craft is seen.
 * @param host The view the window floats over. A static host is made the positioning parent.
 * @param choice The craft on screen now.
 * @param onChoose What the page does with a new craft.
 */
export function mountShipPicker(host: HTMLElement, choice: ShipChoice, onChoose: (choice: ShipChoice, toggle: boolean) => void, options: PickerOptions = {}): ShipPickerElement {
  defineShipPicker();
  if (getComputedStyle(host).position === "static") host.classList.add("picker-host");
  const frame = document.createElement("kazoku-options-window");
  frame.className = "picker-frame";
  frame.dataset.testid = "ship-picker-window";
  frame.setAttribute("variant", "card");
  frame.setAttribute("title", word("pickerTitle"));
  frame.setAttribute("theme", "dark");
  frame.setAttribute("start", "folded");
  frame.setAttribute("address", "");
  frame.setAttribute("address-keys", "open:picker,place:picker-at");
  const picker = document.createElement(TAG) as ShipPickerElement;
  picker.configure(options);
  picker.sync(choice);
  const asked = parseLayout(new URLSearchParams(location.search).get("layout"));
  picker.setAttribute("layout", asked);
  picker.onChoose = (next, toggle) => {
    onChoose(next, toggle);
    if (!options.selected) frame.removeAttribute("open");
  };
  const help = document.createElement("p");
  help.slot = "help";
  help.dataset.say = "pickerHelp";
  help.textContent = word("pickerHelp");
  frame.append(help);
  const place = (): void => {
    const parent = frame.hasAttribute("open") ? frame : options.inline ?? frame;
    if (picker.parentElement !== parent) parent.prepend(picker);
  };
  new MutationObserver(place).observe(frame, { attributes: true, attributeFilter: ["open"] });
  host.append(frame);
  const layout = (): void => {
    frame.dataset.layout = parseLayout(picker.getAttribute("layout"));
  };
  layout();
  place();
  new MutationObserver(layout).observe(picker, { attributes: true, attributeFilter: ["layout"] });
  document.addEventListener("kazoku-languagechange", () => {
    frame.setAttribute("title", word("pickerTitle"));
    help.textContent = word("pickerHelp");
    picker.refresh();
  });
  return picker;
}
