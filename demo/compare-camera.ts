// The compare page's camera. Free is the view as it was. The other choices keep craft in frame, follow one, or keep the planet with them. Follow selected only reads `data-selected` on the stage, which MODULES-476 will set. The camera orbits when Turn is Camera: the craft stay where they are and the Earth moves. Edges Wrap is only the free camera.
import { BODIES, heliocentric, moonGeocentric, type HostId } from "@johnmorrisdotca/wakusei-planets";
import type { UchusenRocket } from "../src/element.ts";
import { skyGroupOf, skyQuery, skyShown, thinSky, type SkyGroup, type SkyShown, type SkySpot } from "../src/element/solarGroups.ts";
import { beltAim, bodyScene, moonScene, type BeltKind } from "../src/element/solarPlace.ts";
import { VIEWS } from "../src/framing.ts";
import { frameSky } from "./sky.ts";
import type { ViewControlsElement } from "@johnmorrisdotca/kazoku-ui/view-controls/element";
import { chip } from "./chip.ts";
import { bindStage } from "./viewBinder.ts";

type Detail = { yaw?: number; tilt?: number; roll?: number; zoom?: number; panX?: number; panY?: number; reason?: string };
type Mode = "free" | "all" | "follow" | "selected" | "planet";
type Box = { craft: number; x: number; y: number; w: number; h: number; on: boolean };
type FlyId = "sun" | HostId | "moon" | BeltKind;

function isFly(value: string | null): value is FlyId {
  if (value === "asteroids" || value === "kuiper" || value === "moon") return true;
  return value !== null && value in BODIES && value !== "moon";
}

const HAND = new Set(["drag", "pinch", "wheel", "key", "keyboard", "pan", "zoom"]);
const MOON_M = 384_400_000;
const AU = 149_597_870_700;
const ZOOM_MIN = 1e-12;
const MARK_PX = 4;
const SOLAR: ["sun" | HostId, string][] = [
  ["sun", "cmpBodySun"],
  ["mercury", "cmpBodyMercury"],
  ["venus", "cmpBodyVenus"],
  ["mars", "cmpBodyMars"],
  ["jupiter", "cmpBodyJupiter"],
  ["saturn", "cmpBodySaturn"],
  ["uranus", "cmpBodyUranus"],
  ["neptune", "cmpBodyNeptune"],
  ["ceres", "cmpBodyCeres"],
  ["pluto", "cmpBodyPluto"],
  ["haumea", "cmpBodyHaumea"],
  ["makemake", "cmpBodyMakemake"],
  ["eris", "cmpBodyEris"],
];

const byId = (id: string): HTMLElement => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`no #${id}`);
  return node;
};

export function mountCamera(opts: {
  hero: UchusenRocket;
  bar: ViewControlsElement;
  address: { get(key: string): string | null; set(key: string, value: string | null): void };
  say(key: string, values?: Record<string, string | number>): string;
  names(): string[];
  editing(): number;
  phone(): boolean;
  show(index: number): void;
  picture(index: number): HTMLElement;
  earth(): void;
}): () => void {
  const { hero, bar, address, say } = opts;
  const stage = hero.parentElement ?? hero;
  let mode: Mode = readMode(address.get("camera"));
  let follow = readFollow(address.get("camera"), opts.editing());
  let held: Mode | null = null;
  let following = mode === "follow" || mode === "planet" && address.get("follow") !== null;
  if (mode === "planet" && following) follow = Number(address.get("follow"));
  let edges: "open" | "wrap" = address.get("edges") === "wrap" ? "wrap" : "open";
  let deep = false;
  let turn: "craft" | "camera" = address.get("turn") === "craft" ? "craft" : "camera";
  let when = Date.now();
  let playing = false;
  let paths = true;
  let shown: SkyShown = skyShown(address.get("groups"));
  let playFrame = 0;
  let steppedAt = 0;

  const back = byId("cw-camera-back");
  const note = byId("cw-edges-note");
  const arrows = byId("cw-arrows");
  const distance = byId("cw-distance");

  function readBoxes(): Box[] {
    const raw = hero.shadowRoot?.querySelector("canvas")?.dataset.craftBoxes ?? "";
    return raw.split(" ").filter(Boolean).map((part) => {
      const [id, rest] = part.split(":");
      const [x, y, w, h, on] = (rest ?? "").split(",").map(Number);
      return { craft: Number(id), x, y, w, h, on: on === 1 };
    });
  }

  const buttons = new Map<number, HTMLButtonElement>();

  function edgeButton(index: number, name: string): HTMLButtonElement {
    const old = buttons.get(index);
    if (old?.lastElementChild?.textContent === name) return old;
    old?.remove();
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cw-edge";
    button.dataset.testid = `edge-${index}`;
    const arrow = document.createElement("span");
    arrow.textContent = "→";
    const title = document.createElement("span");
    title.textContent = name;
    button.append(arrow, opts.picture(index), title);
    button.addEventListener("click", () => {
      follow = index;
      following = true;
      choose("follow");
    });
    buttons.set(index, button);
    return button;
  }

  function selectedIndexes(): number[] {
    const raw = stage.dataset.selected ?? "";
    const count = opts.names().length;
    const indexes = raw.split(",").filter(Boolean).map((part) => Number(part)).filter((n) => Number.isInteger(n) && n >= 0 && n < count);
    return indexes;
  }

  function applyEdges(): void {
    deep = bar.state.zoom < 0.2;
    const wrapOk = mode === "free" && !deep;
    if (!wrapOk && edges === "wrap") edges = "open";
    hero.setAttribute("edges", edges);
    if (edges === "wrap") arrows.querySelectorAll(".cw-edge").forEach((node) => { node.remove(); });
    address.set("edges", edges === "wrap" ? "wrap" : null);
    note.hidden = wrapOk;
    note.textContent = wrapOk ? "" : say(deep ? "cmpDeepNote" : "cmpWrapNote");
    byId("cw-edges").querySelectorAll("button").forEach((button) => {
      const which = (button as HTMLButtonElement).dataset.testid === "edges-wrap" ? "wrap" : "open";
      button.setAttribute("aria-pressed", String(which === edges));
      if (which === "wrap") {
        button.toggleAttribute("data-unavailable", !wrapOk);
        (button as HTMLButtonElement).disabled = deep;
      }
    });
  }

  function applyTurn(): void {
    address.set("turn", turn === "craft" ? "craft" : null);
    stage.dataset.turn = turn;
    hero.dataset.turn = turn;
    hero.dispatchEvent(new Event("compare-change"));
    byId("cw-turn").querySelectorAll("button").forEach((button) => {
      const which = (button as HTMLButtonElement).dataset.testid === "turn-craft" ? "craft" : "camera";
      button.setAttribute("aria-pressed", String(which === turn));
    });
  }

  function paintModes(): void {
    const modes: [Mode, string, string][] = [
      ["free", "cmpCamFree", "cam-free"],
      ["all", "cmpCamAll", "cam-all"],
      ["follow", "cmpCamFollow", "cam-follow"],
      ["selected", "cmpCamSelected", "cam-selected"],
      ["planet", "cmpCamPlanet", "cam-planet"],
    ];
    byId("cw-camera").replaceChildren(...modes.map(([id, key, testid]) => chip(say(key), testid, mode === id, () => choose(id))));
    if (following && opts.phone() && mode !== "free") opts.show(follow);
    const selected = selectedIndexes();
    const picks = opts.phone() ? (selected.includes(opts.editing()) ? [0] : []) : selected;
    const waiting = mode === "selected" && picks.length === 0;
    stage.dataset.cameraHook = waiting ? "waiting" : "ready";
    back.hidden = held === null;
    back.textContent = held ? say("cmpCamBack", { mode: say(labelKey(held)) }) : "";
    const camera = mode === "follow" ? `follow:${follow}` : mode === "free" ? null : mode;
    address.set("camera", camera);
    address.set("follow", mode === "planet" && following ? String(follow) : null);
    hero.dataset.camera = mode;
    hero.dataset.follow = following ? String(opts.phone() ? 0 : follow) : "";
    hero.dataset.picks = picks.join(",");
    if (mode === "planet") opts.earth();
    applyEdges();
    applyTurn();
  }

  function choose(next: Mode): void {
    delete hero.dataset.hand;
    if (next === "follow" && !following && held !== "follow") follow = opts.editing();
    if (next === "follow") following = true;
    if (next === "all" || next === "selected" || next === "free") following = false;
    if (next !== "free" && flown) {
      flown = null;
      delete hero.dataset.at;
      address.set("at", null);
      hero.setPivot(null);
      paintMarks();
    }
    if (edges === "wrap" && next !== "free") edges = "open";
    held = null;
    mode = next;
    paintModes();
  }

  function dropToFree(): void {
    if (mode === "free") return;
    hero.dataset.hand = "true";
    held = mode;
    mode = "free";
    paintModes();
  }

  function paintOverlay(): void {
    const canvas = hero.shadowRoot?.querySelector("canvas");
    const names = opts.names();
    arrows.querySelectorAll(".cw-mark").forEach((node) => { node.remove(); });
    const boxes = readBoxes();
    const visible = new Set<number>();
    if (!canvas) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    names.forEach((name, index) => {
      if (opts.phone() && index !== opts.editing()) return;
      const box = boxes.find((one) => one.craft === (opts.phone() ? -1 : index - 1));
      const off = Boolean(box && box.on && (box.x + box.w < 0 || box.y + box.h < 0 || box.x > width || box.y > height));
      if (shown.craft && edges === "open" && off && box) {
        visible.add(index);
        const button = edgeButton(index, name);
        const arrow = button.firstElementChild as HTMLElement;
        const cx = box.x + box.w / 2;
        const cy = box.y + box.h / 2;
        const dx = cx - width / 2;
        const dy = cy - height / 2;
        if (!button.isConnected) arrows.append(button);
        const scale = Math.min((width - button.offsetWidth - 8) / (2 * Math.abs(dx)), (height - button.offsetHeight - 8) / (2 * Math.abs(dy)));
        arrow.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
        button.style.left = `${width / 2 + dx * scale}px`;
        button.style.top = `${height / 2 + dy * scale}px`;
      }
      if (shown.craft && !off && box && box.on && box.w < MARK_PX && box.h < MARK_PX) {
        const mark = document.createElement("span");
        mark.className = "cw-mark";
        mark.dataset.testid = `mark-${index}`;
        mark.textContent = name;
        mark.style.left = `${box.x}px`;
        mark.style.top = `${box.y}px`;
        arrows.append(mark);
      }
    });
    for (const [index, button] of buttons) {
      if (visible.has(index)) continue;
      button.remove();
      buttons.delete(index);
    }
    const metres = Number(canvas.dataset.distance ?? "0");
    const zoom = Math.max(ZOOM_MIN, bar.state.zoom || 1);
    const far = canvas.dataset.pivot === "craft" ? Number(canvas.dataset.reach ?? metres / zoom) : metres / zoom;
    distance.textContent = far >= 1000 ? say("cmpKm", { n: Math.round(far / 1000).toLocaleString("en-US") }) : say("cmpM", { n: Math.round(far).toLocaleString("en-US") });
    paintMoon(width, height, far);
    paintSolar(width, height, far);
  }

  function paintMoon(width: number, height: number, far: number): void {
    if (!shown.moons) return;
    if (hero.getAttribute("world") === "earth") {
      const pivot = hero.shadowRoot?.querySelector("canvas")?.dataset.pivot ?? "craft";
      if (pivot !== "craft" && pivot !== "moon") return;
      if (far < 100_000_000) return;
      const raw = hero.shadowRoot?.querySelector("canvas")?.dataset.moon ?? "";
      const [nx, ny] = raw.split(",").filter(Boolean).map(Number);
      if (!raw || Math.abs(nx) > 1 || Math.abs(ny) > 1) return;
      const mark = document.createElement("button");
      mark.type = "button";
      mark.className = "cw-mark cw-moon";
      mark.dataset.testid = "moon-mark";
      mark.textContent = say("background_moon");
      mark.style.left = `${((nx + 1) / 2) * width}px`;
      mark.style.top = `${((1 - ny) / 2) * height}px`;
      mark.style.transform = "translate(-50%, -140%)";
      mark.addEventListener("click", () => goTo("moon"));
      arrows.append(mark);
      return;
    }
    if (far < 20_000_000) return;
    const [x, y] = moonGeocentric(when);
    const range = Math.hypot(x, y, 0) * 1000;
    const yaw = ((turn === "camera" ? bar.state.yaw : 0) * Math.PI) / 180;
    const angle = Math.atan2(x, y) - yaw;
    const span = (range / Math.max(far, 1)) * width;
    const px = width / 2 + Math.sin(angle) * span;
    const py = height / 2;
    const mark = document.createElement("span");
    mark.className = "cw-mark cw-moon";
    mark.dataset.testid = "moon-mark";
    mark.textContent = say("background_moon");
    mark.style.left = `${Math.min(width - 8, Math.max(8, px))}px`;
    mark.style.top = `${py}px`;
    arrows.append(mark);
    if (far < MOON_M * 0.5) mark.dataset.place = "far";
  }

  const asked = address.get("at");
  let flown: FlyId | null = isFly(asked) ? asked : null;
  let flownZoomed = flown === null;

  function placeOf(id: FlyId): readonly [number, number, number] {
    if (id === "moon") return moonScene(when);
    if (id === "asteroids" || id === "kuiper") return beltAim(id, when);
    return bodyScene(id, when);
  }

  function reachOf(id: FlyId): number {
    if (id === "asteroids") return 0.25 * AU;
    if (id === "kuiper") return 2 * AU;
    const km = BODIES[id].radiusKm;
    return Math.max(km * 1000 * 6, 50_000);
  }

  /** The camera stands on the lit side. The view's yaw is measured from the craft's three-quarter angle. */
  function litSide(id: FlyId): { yaw: number; tilt: number } {
    const at = placeOf(id);
    const lamp = id === "sun" ? bodyScene("earth", when) : bodyScene("sun", when);
    const dx = lamp[0] - at[0];
    const dy = lamp[1] - at[1];
    const dz = lamp[2] - at[2];
    const span = Math.hypot(dx, dy, dz) || 1;
    const az = (Math.atan2(dx / span, dz / span) * 180) / Math.PI;
    const el = (Math.asin(Math.max(-1, Math.min(1, dy / span))) * 180) / Math.PI;
    const home = VIEWS["three-quarter"];
    return { yaw: home.az - az, tilt: home.el - el };
  }

  function goTo(id: FlyId): void {
    flown = id;
    flownZoomed = false;
    hero.dataset.at = id;
    address.set("at", id);
    hero.setPivot(placeOf(id), id);
    paintMarks();
    const fit = Number(hero.shadowRoot?.querySelector("canvas")?.dataset.distance ?? "");
    if (!Number.isFinite(fit) || fit <= 0) return;
    flownZoomed = true;
    const face = litSide(id);
    bar.set({ zoom: Math.max(ZOOM_MIN, Math.min(8, fit / Math.max(reachOf(id), 1))), yaw: face.yaw, tilt: face.tilt });
  }

  function park(metres: number): void {
    flown = null;
    flownZoomed = true;
    delete hero.dataset.at;
    address.set("at", null);
    hero.setPivot(null);
    paintMarks();
    const fit = Number(hero.shadowRoot?.querySelector("canvas")?.dataset.distance ?? "400");
    bar.set({ zoom: Math.max(ZOOM_MIN, Math.min(8, fit / Math.max(metres, 1))) });
  }

  function fromEarth(id: "sun" | HostId, ms: number): [number, number, number] {
    const earth = heliocentric("earth", ms);
    const there = id === "sun" ? [0, 0, 0] : heliocentric(id, ms);
    return [(there[0] - earth[0]) * AU, (there[1] - earth[1]) * AU, (there[2] - earth[2]) * AU];
  }

  function paintSolar(width: number, height: number, far: number): void {
    const pivot = hero.shadowRoot?.querySelector("canvas")?.dataset.pivot ?? "craft";
    if (pivot !== "craft" || far < 20_000_000) return;
    const ms = when;
    const yaw = ((turn === "camera" ? bar.state.yaw : 0) * Math.PI) / 180;
    const spots: SkySpot[] = [];
    const placed = new Map<string, { key: string; px: number; angle: number }>();
    for (const [id, key] of SOLAR) {
      const group = skyGroupOf(id);
      if (!group || !shown[group]) continue;
      const [x, y] = fromEarth(id, ms);
      const range = Math.hypot(x, y, 0);
      const angle = Math.atan2(x, y) - yaw;
      const span = (range / Math.max(far, 1)) * width;
      const px = width / 2 + Math.sin(angle) * span;
      spots.push({ id, x: px, y: height / 2, range, radius: BODIES[id].radiusKm });
      placed.set(id, { key, px, angle });
    }
    let stacked = 0;
    for (const spot of thinSky(spots, 8, 36)) {
      const place = placed.get(spot.id);
      if (!place) continue;
      const left = Math.min(width - 16, Math.max(16, place.px));
      const off = Math.abs(place.px - left) > 1;
      const top = off ? 16 + stacked * 22 : height / 2;
      if (off) stacked += 1;
      const mark = document.createElement("button");
      mark.type = "button";
      mark.className = "cw-mark";
      mark.dataset.testid = `body-${spot.id}`;
      mark.dataset.angle = place.angle.toFixed(5);
      mark.setAttribute("aria-label", say(place.key));
      mark.style.left = `${left}px`;
      mark.style.top = `${top}px`;
      mark.style.width = "14px";
      mark.style.height = "14px";
      mark.style.padding = "0";
      const bodyId = spot.id as "sun" | HostId;
      mark.style.borderColor = bodyId === "sun" ? "#e6d38a" : BODIES[bodyId].colour;
      mark.addEventListener("click", () => goTo(bodyId));
      const name = document.createElement("span");
      name.className = "cw-mark";
      name.textContent = say(place.key);
      name.style.pointerEvents = "none";
      name.style.left = `${left + 16}px`;
      name.style.top = `${top}px`;
      name.style.border = "0";
      name.style.background = "transparent";
      arrows.append(mark, name);
    }
  }

  function onView(detail: Detail): void {
    if (HAND.has(detail.reason ?? "")) dropToFree();
    if (detail.zoom !== undefined && deep !== (detail.zoom < 0.2)) applyEdges();
    hero.drive(detail);
    const zoom = Math.max(ZOOM_MIN, detail.zoom ?? bar.state.zoom ?? 1);
    const sky = byId("sky-back");
    sky.dataset.viewZoom = String(zoom);
    const node = sky.querySelector("wakusei-body:not([data-moon])");
    if (node instanceof HTMLElement) frameSky(node, sky, zoom);
    paintOverlay();
  }

  byId("cw-camera").replaceChildren();
  byId("cw-edges").replaceChildren(
    chip(say("cmpOpenSpace"), "edges-open", edges === "open", () => {
      edges = "open";
      applyEdges();
    }),
    chip(say("cmpWrap"), "edges-wrap", edges === "wrap", () => {
      edges = "wrap";
      delete hero.dataset.hand;
      mode = "free";
      following = false;
      held = null;
      paintModes();
    }),
  );
  byId("cw-turn").replaceChildren(
    chip(say("cmpTurnCraft"), "turn-craft", turn === "craft", () => {
      turn = "craft";
      applyTurn();
    }),
    chip(say("cmpTurnCamera"), "turn-camera", turn === "camera", () => {
      turn = "camera";
      applyTurn();
    }),
  );
  const flyMark: Record<string, FlyId> = {
    cmpMarkMoon: "moon",
    cmpBodyJupiter: "jupiter",
    cmpBodyNeptune: "neptune",
    cmpBodyCeres: "ceres",
    cmpMarkAsteroids: "asteroids",
    cmpMarkKuiper: "kuiper",
  };
  const marks: [string, number][] = [
    ["cmpMark100", 100],
    ["cmpMark1k", 1_000],
    ["cmpMark100k", 100_000],
    ["cmpMarkEarth", 12_742_000],
    ["cmpMarkMoon", MOON_M],
    ["cmpMarkAu", AU],
    ["cmpBodyJupiter", 0],
    ["cmpBodyNeptune", 0],
    ["cmpBodyCeres", 0],
    ["cmpMarkAsteroids", 0],
    ["cmpMarkKuiper", 0],
  ];
  function paintMarks(): void {
    byId("cw-marks").replaceChildren(
      ...marks.map(([key, metres]) => chip(say(key), `mark-${key}`, flyMark[key] === flown, () => {
        const id = flyMark[key];
        if (id) goTo(id);
        else park(metres);
      })),
    );
  }
  paintMarks();
  back.addEventListener("click", () => {
    if (held) choose(held);
  });
  hero.addEventListener("pointerdown", dropToFree);
  hero.addEventListener("compare-choice", () => {
    if (mode === "follow" || mode === "planet") {
      follow = opts.editing();
      following = true;
    }
    if (mode === "follow" || mode === "planet" || opts.phone()) paintModes();
  });
  hero.addEventListener("compare-remove", (event) => {
    const removed = (event as CustomEvent<number>).detail;
    if (removed === follow) follow = opts.editing();
    else if (removed < follow) follow--;
    paintModes();
  });
  new MutationObserver(paintModes).observe(stage, { attributes: true, attributeFilter: ["data-selected"] });
  bindStage(hero, onView);
  hero.drive(bar.state);
  if (flown) goTo(flown);
  hero.addEventListener("uchusen-draw", () => {
    paintOverlay();
    if (flown && !flownZoomed) goTo(flown);
  });
  const day = document.createElement("button");
  day.type = "button";
  day.className = "chip fam-chip";
  day.dataset.testid = "cmp-day";
  day.textContent = say("cmpDay");
  const stepDay = (): void => {
    when += 86_400_000;
    hero.setWhen(when);
    paintOverlay();
  };
  day.addEventListener("click", stepDay);
  const pathsButton = chip(say("cmpPaths"), "cmp-paths", true, () => {
    paths = !paths;
    pathsButton.setAttribute("aria-pressed", String(paths));
    hero.setPaths(paths);
  });
  const playButton = chip(say("cmpPlay"), "cmp-play", false, () => {
    playing = !playing;
    playButton.textContent = say(playing ? "cmpPause" : "cmpPlay");
    playButton.setAttribute("aria-pressed", String(playing));
    if (!playing) {
      window.cancelAnimationFrame(playFrame);
      return;
    }
    steppedAt = 0;
    const loop = (now: number): void => {
      if (!playing) return;
      if (!document.hidden && now - steppedAt >= 1000) {
        steppedAt = now;
        stepDay();
      }
      playFrame = window.requestAnimationFrame(loop);
    };
    playFrame = window.requestAnimationFrame(loop);
  });
  const groupKeys: [SkyGroup, string][] = [
    ["planets", "cmpGroupPlanets"],
    ["moons", "cmpGroupMoons"],
    ["dwarfs", "cmpGroupDwarfs"],
    ["belts", "cmpGroupBelts"],
    ["craft", "cmpGroupCraft"],
  ];
  const paintGroups = (): void => {
    byId("cw-groups").replaceChildren(...groupKeys.map(([id, key]) => chip(say(key), `group-${id}`, shown[id], () => {
      shown = { ...shown, [id]: !shown[id] };
      hero.setGroups(shown);
      address.set("groups", skyQuery(shown));
      paintGroups();
      paintOverlay();
    })));
  };
  paintGroups();
  hero.setGroups(shown);
  distance.insertAdjacentElement("afterend", day);
  day.insertAdjacentElement("afterend", pathsButton);
  pathsButton.insertAdjacentElement("afterend", playButton);
  if (follow >= opts.names().length || !Number.isInteger(follow) || follow < 0) follow = opts.editing();
  paintModes();
  paintOverlay();
  return paintModes;
}

function readMode(value: string | null): Mode {
  if (value === "all" || value === "selected" || value === "planet") return value;
  if (value?.startsWith("follow:")) return "follow";
  return "free";
}

function readFollow(value: string | null, editing: number): number {
  if (!value?.startsWith("follow:")) return editing;
  const index = Number(value.slice("follow:".length));
  return Number.isInteger(index) && index >= 0 ? index : editing;
}

function labelKey(mode: Mode): string {
  if (mode === "all") return "cmpCamAll";
  if (mode === "follow") return "cmpCamFollow";
  if (mode === "selected") return "cmpCamSelected";
  if (mode === "planet") return "cmpCamPlanet";
  return "cmpCamFree";
}
