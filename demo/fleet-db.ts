// The fleet record: the SPX ships already in the package, then one ship's sections, chosen in one row and kept in the address. Nothing new is drawn.
import "@johnmorrisdotca/kazoku-ui/wide-layout/define";
import { ROCKETS, SLOT_NAMES, variantOf } from "../src/index.ts";
import { setAssetBase, type UchusenRocket } from "../src/element.ts";
import { build } from "../src/build/index.ts";
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import { mountSelection } from "./selection.ts";
import { bindStage } from "./viewBinder.ts";
import { isListed } from "./listed.ts";
import { fleetSize } from "./sizes.ts";
import { WORDS } from "./words.ts";
import { chip } from "./chip.ts";
import { mountShipPicker, type ShipPickerElement } from "./pickerView.ts";

setAssetBase(new URL("assets/", document.baseURI).href);

const FIRST = ["fleet-ship-01", "fleet-ship-03", "fleet-kaminari", "fleet-emiake", "fleet-romaryu", "fleet-ship-ariake", "fleet-kyotori", "fleet-drone", "fleet-atc"];
const fleetShip = (id: string) => id in ROCKETS && isListed(id) && ROCKETS[id].maker === "fleet";
const ships = () => {
  const rest = Object.keys(ROCKETS).filter((id) => fleetShip(id) && !FIRST.includes(id));
  return [...FIRST.filter(fleetShip), ...rest].map((id) => ROCKETS[id]);
};

type Chooser = { word(key: string): string | undefined };
const say = (key: string): string => {
  const chooser = (window as unknown as { uchusenLanguage?: Chooser }).uchusenLanguage;
  return chooser?.word(key) ?? WORDS.en[key] ?? key;
};
const byId = (id: string): HTMLElement => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`no #${id}`);
  return node;
};
const metres = (n: number) => `${n >= 100 ? Math.round(n) : Number(n.toFixed(1))} m`;
const slotLabel = (slot: string) => (slot === "together" ? say("show_together") : (`slot_${slot}` in WORDS.en ? say(`slot_${slot}`) : (SLOT_NAMES[slot] ?? slot)));

const address = createAddressState({ defaults: { ship: "fleet-ship-01", show: "together", module: "", cut: "" } });
let shipPicker: ShipPickerElement | undefined;

const cutawayId = (ship: string) => {
  const variants = ROCKETS[ship].variants;
  return variants.find((variant) => variant.id.includes("cutaway"))?.id ?? variants.find((variant) => variant.id.endsWith("-section"))?.id ?? "";
};

const modulesOf = (variant: ReturnType<typeof variantOf>, show: string) =>
  show === "together" ? [] : (variant?.inspector?.sections.filter((section) => section.slot === show) ?? []);

const chosen = () => {
  const list = ships();
  const asked = address.get("ship") ?? "";
  const ship = list.some((rocket) => rocket.id === asked) ? asked : list[0].id;
  const rocket = ROCKETS[ship];
  const cutId = cutawayId(ship);
  const cut = address.get("cut") === "on" && cutId !== "";
  const variant = variantOf(ship, cut ? cutId : address.get("variant") ?? rocket.defaultVariant) ?? variantOf(ship);
  const slots = ["together", ...(variant?.slots ?? [])];
  const askedShow = address.get("show") ?? "";
  const show = slots.includes(askedShow) ? askedShow : "together";
  const modules = modulesOf(variant, show);
  const askedModule = address.get("module") ?? "";
  const moduleId = modules.some((section) => section.id === askedModule) ? askedModule : "";
  return { ship, rocket, variant, show, slots, modules, moduleId, cut, cutId };
};

const draw = (): void => {
  const { ship, rocket, variant, show, slots, modules, moduleId, cut, cutId } = chosen();
  const shipsRow = byId("db-ships");
  const sectionsRow = byId("db-sections");
  const modulesRow = byId("db-modules");
  shipsRow.replaceChildren(...ships().map((one) => chip(one.name, `db-ship-${one.id}`, one.id === ship, () => {
    address.set("variant", null);
    address.set("ship", one.id);
    address.set("show", "together");
    address.set("module", "");
    address.set("cut", "");
    draw();
  })));
  sectionsRow.replaceChildren(...slots.map((slot) => chip(slotLabel(slot), `db-show-${slot}`, slot === show, () => {
    address.set("ship", ship);
    address.set("show", slot);
    address.set("module", "");
    draw();
  })));
  const cutButton = byId("db-cutaway") as HTMLButtonElement;
  cutButton.disabled = cutId === "";
  cutButton.setAttribute("aria-pressed", String(cut));
  modulesRow.replaceChildren(...modules.map((section) => chip(section.name, `db-module-${section.id}`, section.id === moduleId, () => {
    address.set("ship", ship);
    address.set("show", show);
    address.set("module", section.id);
    draw();
  })));
  const picked = modules.find((section) => section.id === moduleId);
  byId("db-module-job").textContent = picked?.job ?? "";
  byId("db-profile-rows").replaceChildren(...(variant?.inspector?.spec ?? []).map(([name, value]) => {
    const row = document.createElement("tr");
    const head = document.createElement("th");
    head.textContent = name;
    const cell = document.createElement("td");
    cell.textContent = value;
    row.append(head, cell);
    return row;
  }));
  const hero = byId("hero") as UchusenRocket;
  hero.setAttribute("rocket", ship);
  hero.setAttribute("variant", variant?.id ?? rocket.defaultVariant);
  shipPicker?.sync({ rocket: ship, variant: variant?.id ?? rocket.defaultVariant });
  hero.setAttribute("show", show);
  hero.setAttribute("look", address.get("look") ?? "painted");
  hero.setAttribute("lights", address.get("lights") ?? "all");
  selection.sync();
  if (variant) {
    const size = fleetSize(variant);
    byId("db-length").textContent = metres(size.length);
    byId("db-beam").textContent = metres(size.beam);
    byId("db-height").textContent = metres(size.height);
    const part = byId("db-part-facts");
    if (show === "together") {
      part.hidden = true;
      part.replaceChildren();
    } else {
      const box = build({ rocket: variant.rocket, variant: variant.id }).boundsOf(show);
      const row = (key: string, n: number) => {
        const tr = document.createElement("tr");
        const head = document.createElement("th");
        head.textContent = say(key);
        const cell = document.createElement("td");
        cell.textContent = metres(n);
        tr.append(head, cell);
        return tr;
      };
      const caption = document.createElement("tr");
      const title = document.createElement("th");
      title.colSpan = 2;
      title.textContent = slotLabel(show);
      caption.append(title);
      part.replaceChildren(caption, row("length", box.max[1] - box.min[1]), row("beam", box.max[0] - box.min[0]), row("heightStowed", box.max[2] - box.min[2]));
      part.hidden = false;
    }
  }
  if (picked && variant) {
    const box = build({ rocket: variant.rocket, variant: variant.id }).boundsOf(picked.slot);
    const span = Math.max(box.max[0] - box.min[0], box.max[1] - box.min[1], box.max[2] - box.min[2], 8);
    const at = picked.at;
    const flat = Math.hypot(at[0], at[2]);
    const direction: [number, number, number] = flat > 4 ? [(at[0] / flat) * 0.85, 0.35, (at[2] / flat) * 0.85] : [0.35, 0.45, 1];
    const distance = Math.max(110, Math.min(span * 0.9, 150));
    hero.focusAt({ slots: [picked.slot], target: [at[0], at[1], at[2]], direction, distance }, picked.name);
  } else hero.focusAt(null);
};

{
  const rocket = byId("hero") as UchusenRocket;
  bindStage(rocket, (detail) => rocket.drive(detail));
}

byId("db-cutaway").addEventListener("click", () => {
  const now = chosen();
  if (!now.cutId) return;
  address.set("ship", now.ship);
  address.set("cut", now.cut ? "" : "on");
  draw();
});

const fleetStage = document.querySelector<HTMLElement>(".stage-box .view-space");
if (fleetStage) {
  const first = chosen();
  shipPicker = mountShipPicker(fleetStage, { rocket: first.ship, variant: first.variant?.id ?? first.rocket.defaultVariant }, (choice) => {
    if (!isListed(choice.rocket) || ROCKETS[choice.rocket]?.maker !== "fleet") return;
    address.set("variant", null);
    address.set("ship", choice.rocket);
    address.set("show", "together");
    address.set("module", "");
    address.set("cut", "");
    draw();
  });
}

const selection = mountSelection({
  picture: byId("hero"),
  address,
  fleet: true,
  pageLook: (look) => {
    address.set("look", look === "painted" ? null : look);
    draw();
  },
  pageLights: (lights) => {
    address.set("lights", lights === "all" ? null : lights);
    draw();
  },
  craft: () => {
    const { ship, rocket, variant } = chosen();
    return [{ rocket: ship, variant: variant?.id ?? rocket.defaultVariant }];
  },
  choose: (_, choice) => {
    address.set("ship", choice.rocket);
    address.set("variant", choice.variant === ROCKETS[choice.rocket].defaultVariant ? null : choice.variant);
    address.set("show", "together");
    address.set("module", "");
    address.set("cut", "");
    draw();
  },
});
draw();
