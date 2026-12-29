import "@johnmorrisdotca/kazoku-ui/options-window/define";
import type { OptionsWindowElement } from "@johnmorrisdotca/kazoku-ui/options-window/element";
import type { ViewControlsElement } from "@johnmorrisdotca/kazoku-ui/view-controls/element";
import { advanceSpin, initialPose, movePose, type Pose, POSE_LIMIT, readPose, type Stage, stages, writePoses } from "../src/element/placement.ts";
import { LOOK_NAMES, ROCKETS, variantOf } from "../src/index.ts";
import { dockMenu, dockPlan } from "../src/model/fleet/docked.ts";
import { lightMode } from "../src/model/fleet/lights.ts";
import { chip } from "./chip.ts";
import { isListed } from "./listed.ts";
import { everyFrame } from "./loop.ts";
import type { ShipChoice } from "./pickerView.ts";
import { WORDS } from "./words.ts";

type Page = {
  picture: HTMLElement;
  address: { get(key: string): string | null; set(key: string, value: string | null): void };
  craft: () => ShipChoice[];
  visible?: () => number;
  choose: (index: number, choice: ShipChoice) => void;
  canChoose?: (index: number, rocket: string) => boolean;
  fleet?: boolean;
  pageLook?: (look: NonNullable<Pose["look"]>) => void;
  pageLights?: (lights: string) => void;
  primaryDock?: { read: () => string; write: (spec: string) => void };
  pause?: (held: boolean) => void;
};

type Box = { index: number; left: number; top: number; right: number; bottom: number };
const word = (key: string) => (window as unknown as { uchusenLanguage?: { word(key: string): string } }).uchusenLanguage?.word(key) ?? WORDS.en[key] ?? key;
const axes = ["tilt", "angle", "roll"] as const;
const number = (n: number) => String(Number(n.toFixed(3)));

function boxesOf(picture: HTMLElement): Box[] {
  const root = picture.shadowRoot;
  const canvas = root?.querySelector("canvas");
  if (canvas && picture.dataset.state === "3d") {
    const rect = canvas.getBoundingClientRect();
    return (canvas.dataset.craftBoxes ?? "").split(" ").flatMap((entry) => {
      const [id, data] = entry.split(":");
      if (!data) return [];
      const [x, y, w, h, shown] = data.split(",").map(Number);
      if (!shown) return [];
      const left = rect.left + x;
      const top = rect.top + y;
      return [{ index: Number(id) + 1, left, top, right: left + w, bottom: top + h }];
    });
  }
  const boxes = new Map<number, Box>();
  for (const group of root?.querySelectorAll<SVGGElement>("[data-craft]") ?? []) {
    const index = Number(group.dataset.craft);
    const { left, top, right, bottom, width, height } = group.getBoundingClientRect();
    if (!width || !height) continue;
    const old = boxes.get(index);
    boxes.set(index, old ? { index, left: Math.min(left, old.left), top: Math.min(top, old.top), right: Math.max(right, old.right), bottom: Math.max(bottom, old.bottom) } : { index, left, top, right, bottom });
  }
  return [...boxes.values()];
}

function hit(boxes: Box[], x: number, y: number): number {
  let index = -1;
  let area = Infinity;
  for (const box of boxes) {
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
    const size = (box.right - box.left) * (box.bottom - box.top);
    if (size < area) {
      index = box.index;
      area = size;
    }
  }
  return index;
}

export function mountSelection(page: Page) {
  const { picture, address } = page;
  const host = picture.parentElement as HTMLElement;
  const target = page.fleet && picture.localName === "uchusen-lineup" ? host : picture;
  if (!target.hasAttribute("tabindex")) target.tabIndex = 0;
  const bar = document.querySelector<ViewControlsElement>(`kazoku-view-controls[for="${target.id}"]`);
  const raw = (address.get("poses") ?? "").split(";");
  const stage: Stage = { poses: page.craft().map((one, i) => readPose(raw[i] ?? "", one.rocket)), project: [] };
  stages.set(picture, stage);
  let selected = -1;
  let leave = false;
  let editing = 0;
  let resume = false;
  let space = false;
  let saved = writePoses(stage.poses);
  let coastTimer = 0;
  const count = () => page.visible?.() ?? page.craft().length;
  const save = () => {
    const value = writePoses(stage.poses);
    if (value !== saved) address.set("poses", value);
    saved = value;
  };

  const picker = host.querySelector<OptionsWindowElement>(".picker-frame");
  const card = picker ?? (document.createElement("kazoku-options-window") as OptionsWindowElement);
  if (!picker) {
    card.className = "picker-frame";
    card.setAttribute("variant", "card");
    card.setAttribute("theme", "dark");
    card.setAttribute("start", "folded");
    card.setAttribute("storage", "uchusen-lineup-options");
    card.setAttribute("title", word("craftPage"));
    host.append(card);
  }
  const panel = document.createElement("div");
  panel.className = "craft-fields";
  card.append(panel);
  const outline = document.createElement("div");
  outline.className = "craft-outline";
  outline.hidden = true;
  const rings = document.createElement("div");
  rings.className = "craft-rings";
  outline.append(rings);
  host.append(outline);
  const handles = axes.map((name, axis) => {
    const ring = document.createElement("button");
    ring.type = "button";
    ring.dataset.testid = `ring-${name}`;
    ring.dataset.axis = String(axis);
    rings.append(ring);
    return ring;
  });

  function draw() {
    if (selected < 0) return;
    const box = boxesOf(picture).find((one) => one.index === selected);
    outline.hidden = !box;
    if (!box) return;
    const rect = host.getBoundingClientRect();
    outline.style.left = `${box.left - rect.left - host.clientLeft}px`;
    outline.style.top = `${box.top - rect.top - host.clientTop}px`;
    outline.style.width = `${box.right - box.left}px`;
    outline.style.height = `${box.bottom - box.top}px`;
    const center = (box.right + box.left) / 2;
    rings.style.left = `${Math.max(42, Math.min(rect.width - 42, center - rect.left)) - (box.left - rect.left)}px`;
    rings.style.top = `${Math.max(42, Math.min(rect.height - 42, (box.bottom + box.top) / 2 - rect.top)) - (box.top - rect.top)}px`;
  }
  picture.addEventListener("uchusen-draw", draw);
  new ResizeObserver(draw).observe(host);
  bar?.addEventListener("kazoku-viewchange", draw);

  let previous = 0;
  const wake = everyFrame(picture, (ms) => {
    if (picture.dataset.state === "3d" || !stage.poses.some((pose) => pose.spin !== "off")) {
      previous = 0;
      return false;
    }
    if (previous && ms - previous < 100) return;
    const dt = previous ? Math.min(0.1, (ms - previous) / 1000) : 0;
    previous = ms;
    if (advanceSpin(stage.poses, dt)) stage.refresh?.("place");
  });
  const numbers = new Map<HTMLInputElement, () => number>();
  const updateNumbers = () => {
    for (const [input, value] of numbers) if (input !== document.activeElement) input.value = number(value());
  };
  function changed(change: "place" | "finish" | "build" = "place") {
    updateNumbers();
    save();
    stage.refresh?.(change);
    if (stage.poses.some((pose) => pose.spin !== "off")) wake?.();
  }
  stage.coast = (index) => {
    if (index === selected) updateNumbers();
    if (!coastTimer) coastTimer = window.setTimeout(() => {
      coastTimer = 0;
      save();
    }, 250);
  };
  window.addEventListener("pagehide", save);

  function select(index: number) {
    if (index >= count()) index = -1;
    if (selected < 0 && index >= 0) {
      resume = Boolean(bar?.state.turning);
      if (resume) bar?.pause();
      page.pause?.(true);
    }
    if (selected >= 0 && index < 0) {
      if (resume && address.get("spin") !== "still" && !matchMedia("(prefers-reduced-motion: reduce)").matches) bar?.play();
      page.pause?.(false);
    }
    selected = index;
    leave = false;
    if (index < 0) delete host.dataset.selected;
    else {
      host.dataset.selected = String(index);
      editing = index;
    }
    outline.hidden = index < 0;
    fields();
    card.open = index >= 0;
    draw();
    picture.dispatchEvent(new Event("uchusen-selection"));
  }

  function fields() {
    const list = page.craft();
    const current = list[editing];
    const pose = stage.poses[editing];
    const active = selected >= 0;
    card.classList.toggle("craft-editing", active);
    card.setAttribute("title", active && current ? variantOf(current.rocket, current.variant)?.name ?? word("craftEdit") : word(picker ? "pickerTitle" : "craftPage"));
    for (const [i, ring] of handles.entries()) {
      ring.title = word(`craft_${axes[i]}`);
      ring.setAttribute("aria-label", ring.title);
    }
    panel.replaceChildren();
    numbers.clear();
    if (!current || !pose) return;
    const field = (label: string, id: string, control: HTMLElement) => {
      const row = document.createElement("label");
      row.textContent = label;
      control.dataset.testid = `craft-${id}`;
      row.append(control);
      panel.append(row);
    };
    const menu = (key: string, id: string, choices: [string, string][], value: string, apply: (next: string) => void) => {
      const input = document.createElement("select");
      for (const [code, label] of choices) input.add(new Option(label, code));
      input.value = value;
      input.onchange = () => apply(input.value);
      field(word(key), id, input);
    };
    const rocket = ROCKETS[current.rocket];
    if (active) {
      const catalog = Object.values(ROCKETS).filter((one) => isListed(one.id) && (!page.fleet || one.maker === "fleet") && (page.canChoose?.(editing, one.id) ?? true));
      menu("craftName", "name", catalog.map((one) => [one.id, one.name]), rocket.id, (id) => {
        const other = page.fleet ? list.findIndex((one) => one.rocket === id) : -1;
        if (other >= 0 && other !== editing) {
          stage.poses[editing] = stage.poses[other];
          stage.poses[other] = pose;
        } else pose.docked = undefined;
        page.choose(editing, { rocket: id, variant: list[other]?.variant ?? ROCKETS[id].defaultVariant });
      });
      menu("variant", "variant", rocket.variants.map((one) => [one.id, one.name]), current.variant, (variant) => {
        page.choose(editing, { rocket: rocket.id, variant });
      });
    }
    const look = picture.getAttribute("look") ?? "painted";
    const lights = lightMode(picture.getAttribute("lights"));
    if (active || page.pageLook) menu("look", "look", LOOK_NAMES.map((id) => [id, word(`look_${id}`)]), active ? pose.look ?? look : look, (value) => {
      const next = value as NonNullable<Pose["look"]>;
      if (active) pose.look = next;
      else page.pageLook?.(next);
      changed("finish");
    });
    if (active || page.pageLights) menu("lights", "lights", ["off", "running", "all"].map((id) => [id, word(`lights_${id}`)]), active ? pose.lights ?? lights : lights, (value) => {
      if (active) pose.lights = lightMode(value);
      else page.pageLights?.(value);
      changed("finish");
    });
    if (active) {
      const dock = editing === 0 ? page.primaryDock : undefined;
      const spec = pose.docked ?? dock?.read() ?? dockPlan(rocket.id);
      const ports = dockMenu(rocket.id);
      const visitors = new Map(spec.split(",").map((pair) => {
        const [name, port] = pair.split("@");
        return [port, name] as const;
      }));
      for (const port of ports) {
        const choices: [string, string][] = [["", word("dockedNone")], ...port.craft.map((one): [string, string] => [one.id, one.label])];
        menu(port.name, `dock-${port.id}`, choices, visitors.get(port.id) ?? "", (next) => {
          visitors.set(port.id, next);
          const nextSpec = ports.flatMap((one) => visitors.get(one.id) ? [`${visitors.get(one.id)}@${one.id}`] : []).join(",");
          if (dock) {
            dock.write(nextSpec);
            return;
          }
          pose.docked = nextSpec;
          changed("build");
        });
      }
      for (const [i, id] of ["x", "y", "z", "angle", "tilt", "roll"].entries()) {
        const vector = i < 3 ? pose.at : pose.turn;
        const axis = [0, 1, 2, 1, 0, 2][i];
        const input = document.createElement("input");
        input.type = "number";
        input.step = "any";
        input.value = number(vector[axis]);
        numbers.set(input, () => vector[axis]);
        input.oninput = () => {
          if (!Number.isFinite(input.valueAsNumber) || Math.abs(input.valueAsNumber) > POSE_LIMIT) return;
          stage.stop?.(selected);
          vector[axis] = input.valueAsNumber;
          changed();
        };
        input.onblur = updateNumbers;
        field(i < 3 ? `${id.toUpperCase()} (m)` : `${word(`craft_${id}`)} (°)`, id, input);
      }
    } else if (list.length > 1) {
      menu("craftName", "which", list.map((one, i) => [String(i), variantOf(one.rocket, one.variant)?.name ?? one.rocket]), String(editing), (next) => {
        editing = Number(next);
        fields();
      });
    }
    menu("craftSpin", "spin", ["off", "long", "upright"].map((id) => [id, word(`craft_${id}`)]), pose.spin, (value) => {
      pose.spin = value as Pose["spin"];
      pose.phase = 0;
      changed();
    });
    menu("craftSpeed", "speed", [["0.5", word("craftSlow")], ["1", "1×"], ["2", "2×"]], String(pose.speed), (value) => {
      pose.speed = Number(value);
      changed();
    });
    if (active) panel.append(chip(word("craftClear"), "craft-clear", () => {
      select(-1);
      target.focus({ preventScroll: true });
    }));
  }

  function sync() {
    const list = page.craft();
    stage.poses.length = list.length;
    for (let i = 0; i < list.length; i++) stage.poses[i] ??= initialPose();
    if (editing >= list.length) editing = 0;
    if (selected >= count()) select(-1);
    else fields();
    save();
    stage.refresh?.("build");
    if (stage.poses.some((pose) => pose.spin !== "off")) wake?.();
  }

  function move(dx: number, dy: number) {
    if (stage.move && picture.dataset.state === "3d") stage.move(selected, dx, dy);
    else {
      const svg = picture.shadowRoot?.querySelector("svg");
      const matrix = svg?.getScreenCTM();
      if (!matrix) return;
      const local = new DOMPoint(dx, dy, 0, 0).matrixTransform(matrix.inverse());
      const delta = stage.project[selected]?.(local.x, local.y);
      if (!delta) return;
      const pose = stage.poses[selected];
      const [x, y, z] = pose.at;
      movePose(pose, [x + delta[0], y + delta[1], z + delta[2]]);
    }
    changed();
  }

  function turn(axis: number, degrees: number) {
    const pose = stage.poses[selected];
    pose.turn[axis] = (pose.turn[axis] + degrees) % 360;
    changed();
  }

  const keys = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey) return;
    const { key, shiftKey, altKey } = event;
    if (key === "Tab" && !altKey) {
      const size = count();
      if (!size || leave) {
        leave = false;
        return;
      }
      const next = selected < 0 ? (shiftKey ? size - 1 : 0) : selected + (shiftKey ? -1 : 1);
      select((next + size) % size);
      target.focus({ preventScroll: true });
    } else if (selected < 0) return;
    else if (key === "Enter") {
      card.open = true;
      panel.querySelector("select")?.focus();
    } else if (key === "Escape") select(-1);
    else if (key === "Home") {
      stage.stop?.(selected);
      const pose = stage.poses[selected];
      pose.at.fill(0);
      pose.turn.fill(0);
      pose.phase = 0;
      changed();
    } else {
      const x = Number(key === "ArrowRight") - Number(key === "ArrowLeft");
      const y = Number(key === "ArrowDown") - Number(key === "ArrowUp");
      if (!x && !y) return;
      stage.stop?.(selected);
      if (altKey) {
        if (shiftKey && y) return;
        turn(shiftKey ? 2 : x ? 1 : 0, x || -y);
      } else move(x * (shiftKey ? 10 : 1), y * (shiftKey ? 10 : 1));
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  target.addEventListener("keydown", (event) => {
    if (!card.contains(event.target as Node) && !rings.contains(event.target as Node)) keys(event);
  }, true);
  rings.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") keys(event);
  });
  for (const [axis, ring] of handles.entries()) {
    ring.onclick = (event) => {
      if (event.detail === 0 && selected >= 0) turn(axis, 1);
    };
  }
  document.addEventListener("keydown", (event) => {
    if (event.code === "Space") space = true;
    if (event.key === "Escape" && selected >= 0) {
      select(-1);
      target.focus({ preventScroll: true });
      leave = true;
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  document.addEventListener("keyup", (event) => {
    if (event.code === "Space") space = false;
  });
  window.addEventListener("blur", () => { space = false; });
  target.addEventListener("focusout", () => { leave = false; });

  type Point = { x: number; y: number };
  const points = new Map<number, Point>();
  let press: { start: Point; index: number; time: number; last: number; axis: number; ring: boolean; moving: boolean; twisted: boolean; dragged: boolean } | undefined;
  const angle = () => {
    const [a, b] = points.values();
    return Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  };
  const down = (event: PointerEvent) => {
    if (card.contains(event.target as Node)) return;
    if (event.button !== 0 || event.ctrlKey || event.metaKey || space) return;
    const ring = event.target instanceof HTMLElement && rings.contains(event.target) ? event.target.dataset.axis : undefined;
    const start = { x: event.clientX, y: event.clientY };
    const index = ring === undefined ? hit(boxesOf(picture), start.x, start.y) : selected;
    const moving = index >= 0 && index === selected;
    if (press) {
      if (event.pointerType !== "touch" || points.size !== 1) return;
      press.twisted = true;
      if (!press.moving || !moving) return;
    } else {
      const time = performance.now();
      press = { start, index, time, last: time, axis: ring === undefined ? (event.shiftKey ? 2 : -1) : Number(ring), ring: ring !== undefined, moving, twisted: false, dragged: false };
    }
    points.set(event.pointerId, start);
    if (!moving) return;
    stage.stop?.(selected);
    target.focus({ preventScroll: true });
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.isTrusted) target.setPointerCapture(event.pointerId);
  };
  const drag = (event: PointerEvent) => {
    const point = points.get(event.pointerId);
    if (!press || !point) return;
    if (!press.dragged && Math.hypot(event.clientX - press.start.x, event.clientY - press.start.y) < 4 && !press.twisted) return;
    press.dragged = true;
    if (!press.moving || selected !== press.index) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    press.last = performance.now();
    const before = points.size === 2 ? angle() : 0;
    const dx = event.clientX - point.x;
    const dy = event.clientY - point.y;
    points.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (points.size === 2) turn(2, (angle() - before + 540) % 360 - 180);
    else if (press.ring) {
      const rect = rings.getBoundingClientRect();
      const x = point.x - rect.left - rect.width / 2;
      const y = point.y - rect.top - rect.height / 2;
      const degrees = (Math.atan2(y + dy, x + dx) - Math.atan2(y, x)) * 180 / Math.PI;
      turn(press.axis, (degrees + 540) % 360 - 180);
    } else if (press.axis >= 0) turn(press.axis, dx);
    else move(dx, dy);
  };
  const up = (event: PointerEvent) => {
    if (!press || !points.delete(event.pointerId)) return;
    if (press.moving) event.stopImmediatePropagation();
    if (points.size) return;
    const { start, index, time, last, axis, moving, twisted, dragged } = press;
    press = undefined;
    if (event.type !== "pointerup") return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!twisted && !dragged && Math.hypot(dx, dy) < 4) select(index);
    else if (moving && dragged && !twisted && axis < 0 && selected === index && picture.dataset.state === "3d") {
      const now = performance.now();
      if (now - last < 120) stage.move?.(selected, dx, dy, (now - time) / 1000);
    }
  };
  if (target === host) card.addEventListener("pointerdown", (event) => event.stopPropagation());
  target.addEventListener("pointerdown", down, true);
  if (target !== host) rings.addEventListener("pointerdown", down);
  target.addEventListener("pointermove", drag, true);
  target.addEventListener("pointerup", up, true);
  target.addEventListener("pointercancel", up, true);
  target.addEventListener("lostpointercapture", up, true);
  document.addEventListener("kazoku-languagechange", () => queueMicrotask(fields));
  picture.addEventListener("uchusen-draw", () => {
    if (picture.dataset.state !== "3d" && stage.poses.some((pose) => pose.spin !== "off")) wake?.();
  });
  sync();
  return {
    sync,
    takeDocked() {
      const pose = stage.poses[0];
      const spec = pose?.docked;
      if (pose) pose.docked = undefined;
      return spec;
    },
    remove(index: number) {
      if (selected >= index) select(-1);
      stage.poses.splice(index, 1);
    },
  };
}
