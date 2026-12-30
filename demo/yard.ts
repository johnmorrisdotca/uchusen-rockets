// The yard on a page: one mesh for the bays and one for the spine that can leave. A still view draws once. While the build player plays, the frame loop stays running so the drones keep working.
import { ACESFilmicToneMapping, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, RepeatWrapping, Scene, Vector3, WebGLRenderer, SRGBColorSpace } from "three";
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import "@johnmorrisdotca/kazoku-ui/speed-buttons/define";
import { createSky } from "@johnmorrisdotca/tatemono-towers/three";
import { bindStage } from "./viewBinder.ts";
import { defineUchusenBuild, type UchusenBuild } from "../src/buildbar.ts";
import { setAssetBase } from "../src/element.ts";
import type { ViewChoice } from "../src/framing.ts";
import { DRAGON_DRAWS, capsule, trunk } from "../src/model/falcon.ts";
import { place } from "../src/model/fleet/kaminari-concepts/adapter.ts";
import { docked } from "../src/model/fleet/kaminari-concepts/c.ts";
import { MATERIALS, type MaterialName, type MaterialSpec } from "../src/model/materials.ts";
import { meshOf, type PartMesh } from "../src/model/pieces.ts";
import { BAYS, yardFixed, yardLoose } from "../src/model/fleet/shipyard-concepts/multibay.ts";
import { MAX_PIXELS, MAX_SIDE } from "../src/pixels.ts";
import { FlightSky } from "../src/replay/flight-sky.ts";
import { earthWithPan } from "./earth-model.ts";
import { mountStillEarth } from "./earth.ts";
import { everyFrame } from "./loop.ts";
import { readSky, skyAddress } from "./sky-address.ts";
import { bayWord, buildBarWords, mountYardChoice } from "./yardChoose.ts";
import { mountBays, type BayId } from "./yardShips.ts";
setAssetBase(new URL("assets/", document.baseURI).href);
defineUchusenBuild();

type ShotId = "whole" | "hall" | "spine" | "dock" | "lounge" | "visitor" | "latch" | "loose";
type Eye = { at: [number, number, number]; eye: [number, number, number]; fov: number };

const stage = document.querySelector<HTMLElement>("[data-testid=yard-stage]")!;
const canvas = document.querySelector<HTMLCanvasElement>("#yard-view")!;
const earthHolder = document.querySelector<HTMLElement>("#yard-earth")!;
const buildRow = document.querySelector<HTMLElement>("#yard-build")!;
const bar = document.querySelector<UchusenBuild>("#build-bar")!;
const motion = matchMedia("(prefers-reduced-motion: reduce)");

const dragon = DRAGON_DRAWS["dragon-2"];
const dragonNose = dragon.trunk + dragon.capsule - dragon.nest;
const visitor = place([...trunk(dragon), ...place(capsule(dragon), { at: [0, dragon.trunk - dragon.nest, 0] })], { at: [-980, 150 - dragonNose - 4, -22] });
const miyamoto = docked("miyamoto", 1, "coarse");
const fixedMesh = meshOf([...yardFixed(), ...visitor]);
const looseMesh = meshOf([...yardLoose(), ...place(miyamoto, { at: [...BAYS.loose.shipAt] })]);
const scene = new Scene();
const camera = new PerspectiveCamera(38, 1, 1, 16_000);
camera.up.set(0, 0, 1);
const upright = new Matrix4().makeRotationX(-Math.PI / 2);
const root = new Group();
const loose = new Group();
root.rotation.x = -Math.PI / 2;
scene.add(root);

const glow: { material: MeshStandardMaterial; color: string; amount: number }[] = [];

/** Bare aluminium, anodised fittings and painted white, so a truss is not one flat grey. */
const SKIN: Record<string, { color: string; metal: number; rough: number }> = {
  "hull-grey": { color: "#d7dbe0", metal: 0.88, rough: 0.32 },
  "hull-grey-dark": { color: "#3a414c", metal: 0.74, rough: 0.46 },
  "hull-white": { color: "#f4f2eb", metal: 0.42, rough: 0.38 },
  blanket: { color: "#f7f4ee", metal: 0.05, rough: 0.84 },
  "blanket-worn": { color: "#e4e0d6", metal: 0.06, rough: 0.88 },
  deck: { color: "#c5c8cc", metal: 0.35, rough: 0.62 },
};

const panels = new CanvasTexture(yardPanels());
panels.colorSpace = SRGBColorSpace;
panels.wrapS = RepeatWrapping;
panels.wrapT = RepeatWrapping;

/** Panel breaks and bolt rows, drawn heavy enough to read on a truss seen from across the yard. */
function yardPanels(): HTMLCanvasElement {
  const size = 512;
  const picture = document.createElement("canvas");
  picture.width = size;
  picture.height = size;
  const ctx = picture.getContext("2d");
  if (!ctx) return picture;
  ctx.fillStyle = "#f2f3f4";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#e4e7ea";
  ctx.fillRect(0, 0, size / 2, size / 2);
  ctx.fillRect(size / 2, size / 2, size / 2, size / 2);
  ctx.fillStyle = "#2c3138";
  ctx.fillRect(0, size / 2 - 10, size, 20);
  ctx.fillRect(size / 2 - 10, 0, 20, size);
  ctx.fillStyle = "#5c656e";
  for (const [x, y] of [[70, 70], [190, 70], [330, 70], [440, 70], [70, 190], [190, 190], [70, 330], [190, 330], [330, 330], [440, 440]]) {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  return picture;
}

function faceUv(positions: ArrayLike<number>, normals: ArrayLike<number>): Float32Array {
  const count = positions.length / 3;
  const uv = new Float32Array(count * 2);
  const scale = 1 / 36;
  for (let i = 0; i < count; i++) {
    const x = positions[i * 3] ?? 0;
    const y = positions[i * 3 + 1] ?? 0;
    const z = positions[i * 3 + 2] ?? 0;
    const nx = Math.abs(normals[i * 3] ?? 0);
    const ny = Math.abs(normals[i * 3 + 1] ?? 0);
    const nz = Math.abs(normals[i * 3 + 2] ?? 0);
    const u = nx >= ny && nx >= nz ? y : x;
    const v = nz >= nx && nz >= ny ? y : z;
    uv[i * 2] = u * scale;
    uv[i * 2 + 1] = v * scale;
  }
  return uv;
}

function addMesh(mesh: PartMesh, parent: Group, station = false): void {
  for (const [name, buffers] of mesh.faces) {
    if (buffers.indices.length === 0) continue;
    const spec: MaterialSpec = MATERIALS[name as MaterialName];
    const skin = station ? SKIN[name] : undefined;
    const mapped = Boolean(skin) && buffers.normals.length === buffers.positions.length;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(buffers.positions, 3));
    if (buffers.normals.length === buffers.positions.length) geometry.setAttribute("normal", new Float32BufferAttribute(buffers.normals, 3));
    if (mapped) geometry.setAttribute("uv", new Float32BufferAttribute(faceUv(buffers.positions, buffers.normals), 2));
    geometry.setIndex(buffers.indices);
    const material = new MeshStandardMaterial({
      color: skin?.color ?? spec.color,
      metalness: skin?.metal ?? spec.metal,
      roughness: skin?.rough ?? spec.rough,
      map: mapped ? panels : null,
      transparent: (spec.opacity ?? 1) < 1,
      opacity: spec.opacity ?? 1,
      depthWrite: (spec.opacity ?? 1) > 0.5,
    });
    if (spec.glow) glow.push({ material, color: spec.glowColor ?? spec.color, amount: spec.glow });
    parent.add(new Mesh(geometry, material));
  }
}

addMesh(fixedMesh, root, true);
addMesh(looseMesh, loose, true);
root.add(loose);

const shots: Record<ShotId, Eye> = {
  whole: { at: [760, 1000, 40], eye: [900, -1800, 1100], fov: 46 },
  hall: { at: [0, 1070, 20], eye: [2600, 1070, 520], fov: 32 },
  spine: { at: [760, 370, 20], eye: [1700, 370, 280], fov: 32 },
  dock: { at: [1520, 490, 30], eye: [2500, 490, 340], fov: 32 },
  lounge: { at: [...BAYS.lounge.at], eye: [...BAYS.lounge.eye], fov: 64 },
  visitor: { at: [-980, 140, -22], eye: [-1016, 108, 12], fov: 28 },
  latch: { at: [...BAYS.latch.at], eye: [...BAYS.latch.eye], fov: 42 },
  loose: { at: [-720, 400, 10], eye: [-980, -40, 120], fov: 42 },
};

let shot: ShotId = "whole";
let choice: ViewChoice = { yaw: 0, tilt: 0, zoom: 1, panX: 0, panY: 0 };
let looseGoal = 0;
let looseNow = 0;
const address = createAddressState();
let sky = readSky(address);
address.setMany(skyAddress(sky));
let building = false;
let ship: BayId | undefined;
let dirty = false;
let wake: (() => void) | null = null;
const forward = new Vector3();
const right = new Vector3();
const up = new Vector3();

const painted = mountStillEarth(earthHolder, "placed");

function frameEarth(): void {
  painted.setNight(sky.time === "night");
}

function applySky(): void {
  const night = sky.time === "night";
  for (const button of skyButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.sky === sky.sky || button.dataset.time === sky.time));
  }
  frameEarth();
  for (const lamp of glow) {
    lamp.material.emissive = new Color(night ? lamp.color : "#000000");
    lamp.material.emissiveIntensity = night ? lamp.amount * 0.55 : 0;
  }
  stage.dataset.sky = sky.time;
  stage.dataset.weather = sky.sky;
}

function aim(): void {
  const here = shots[shot];
  const dx = here.eye[0] - here.at[0];
  const dy = here.eye[1] - here.at[1];
  const dz = here.eye[2] - here.at[2];
  const dist = Math.hypot(dx, dy, dz) || 1;
  const baseTilt = Math.asin(Math.min(1, Math.max(-1, dz / dist)));
  const baseYaw = Math.atan2(dx, -dy);
  const yaw = baseYaw + (choice.yaw * Math.PI) / 180;
  const tilt = baseTilt + (choice.tilt * Math.PI) / 180;
  const away = dist / Math.max(0.25, choice.zoom);
  const ct = Math.cos(tilt);
  camera.position.set(here.at[0] + away * ct * Math.sin(yaw), here.at[1] - away * ct * Math.cos(yaw), here.at[2] + away * Math.sin(tilt));
  camera.up.set(0, 0, 1);
  if (choice.roll) {
    forward.set(here.at[0] - camera.position.x, here.at[1] - camera.position.y, here.at[2] - camera.position.z).normalize();
    right.crossVectors(forward, new Vector3(0, 0, 1));
    if (right.lengthSq() < 1e-8) right.set(1, 0, 0);
    right.normalize();
    up.crossVectors(right, forward).normalize().applyAxisAngle(forward, (choice.roll * Math.PI) / 180);
    camera.up.copy(up);
  }
  camera.lookAt(here.at[0], here.at[1], here.at[2]);
  camera.applyMatrix4(upright);
  const w = canvas.clientWidth || 1;
  const h = canvas.clientHeight || 1;
  if (choice.panX || choice.panY) camera.setViewOffset(w, h, -choice.panX, -choice.panY, w, h);
  else camera.clearViewOffset();
  earthHolder.style.transform = earthWithPan(choice.panX, choice.panY);
  camera.fov = here.fov;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "low-power" });
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x000000, 0);
renderer.autoClear = false;
const weather = new FlightSky(renderer, createSky, sky, true);
const { dome, sun, environment } = weather.sky;
scene.add(dome, sun, sun.target);
scene.environment = environment;
weather.sky.aim(new Vector3(760, 40, -1000), 2200);

function size(): void {
  const w = canvas.clientWidth || 1;
  const h = canvas.clientHeight || 1;
  let ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  let rw = Math.floor(w * ratio);
  let rh = Math.floor(h * ratio);
  while (rw * rh > MAX_PIXELS || rw > MAX_SIDE || rh > MAX_SIDE) {
    ratio *= 0.9;
    rw = Math.floor(w * ratio);
    rh = Math.floor(h * ratio);
  }
  renderer.setPixelRatio(1);
  renderer.setSize(Math.max(1, rw), Math.max(1, rh), false);
  frameEarth();
}

function draw(): void {
  loose.position.x = looseNow;
  aim();
  weather.set(sky);
  weather.begin(canvas.width, canvas.height);
  renderer.render(scene, camera);
  weather.finish(camera, camera.position.y);
}

function poke(): void {
  dirty = true;
  wake?.();
}

let playing = false;
let playFrames = 0;
const droneMark = document.createElement("div");
droneMark.dataset.testid = "yard-drone";
droneMark.hidden = true;
droneMark.style.position = "absolute";
droneMark.style.width = "12px";
droneMark.style.height = "12px";
droneMark.style.margin = "-6px 0 0 -6px";
droneMark.style.borderRadius = "50%";
droneMark.style.background = "#ffd36a";
droneMark.style.pointerEvents = "none";
droneMark.style.zIndex = "4";
stage.append(droneMark);
const droneSpot = new Vector3();

/** The first working drone, in the picture's own pixels, so a test can see it move. */
function placeDrone(where: readonly [number, number, number] | null): void {
  if (!where) {
    droneMark.hidden = true;
    return;
  }
  droneSpot.set(where[0], where[1], where[2]).applyMatrix4(upright).project(camera);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const x = ((droneSpot.x + 1) / 2) * w;
  const y = ((1 - droneSpot.y) / 2) * h;
  if (droneSpot.z > 1 || w < 2 || h < 2 || x < 0 || y < 0 || x > w || y > h) {
    droneMark.hidden = true;
    return;
  }
  droneMark.hidden = false;
  droneMark.style.left = `${x}px`;
  droneMark.style.top = `${y}px`;
}

let lastFrame = 0;
function frame(ms: number): boolean {
  if (renderer.getContext().isContextLost()) return false;
  if (!dirty && !playing && looseNow === looseGoal) return false;
  dirty = false;
  weather.drift((ms - lastFrame) / 1000, motion.matches);
  lastFrame = ms;
  if (looseNow !== looseGoal) slide();
  let where: readonly [number, number, number] | null = null;
  if (playing && ship) {
    const age = performance.now() / 1000;
    where = bays.paint(ship, along[ship] ?? 0, motion.matches, age);
    bays.step(ship, age);
    if (where) stage.dataset.drone = where.map((n) => n.toFixed(2)).join(",");
    playFrames += 1;
    stage.dataset.frames = String(playFrames);
  }
  draw();
  if (playing) placeDrone(where);
  return playing || looseNow !== looseGoal;
}

function setPlaying(on: boolean): void {
  playing = on;
  stage.dataset.playing = on ? "yes" : "no";
  if (on) wake?.();
}

function slide(): void {
  if (motion.matches || Math.abs(looseNow - looseGoal) < 0.5) {
    looseNow = looseGoal;
    stage.dataset.loose = looseGoal === 0 ? "home" : "out";
    return;
  }
  looseNow += (looseGoal - looseNow) * 0.18;
}

const bays = mountBays(root, addMesh, poke);
const along: Partial<Record<ShotId, number>> = { hall: bays.rest("hall"), spine: bays.rest("spine"), dock: bays.rest("dock") };

function showShip(): void {
  const bay = ship ?? "hall";
  buildRow.hidden = !building;
  stage.dataset.build = building ? "on" : "off";
  stage.dataset.ship = bays.variant(bay);
  placeDrone(null);
  if (building) {
    ship = bay;
    bar.lead = `${bays.name(bay)}, ${bayWord(bay)}`;
    bar.steps = bays.steps(bay);
    bar.at = along[bay] ?? bays.rest(bay);
    bar.onMove = (at) => {
      along[bay] = at;
      if (playing && at < 1) return;
      placeDrone(null);
      bays.paint(bay, at, motion.matches);
      poke();
    };
    bar.onPlay = setPlaying;
    bar.onRepeat = () => undefined;
  } else bar.steps = null;
  bays.paint(building ? bay : null, along[bay] ?? 0, motion.matches);
}

function pressShot(id: ShotId, replaced = false): void {
  shot = id;
  stage.dataset.shot = id;
  if (id === "loose") {
    looseGoal = looseGoal === 0 ? -160 : 0;
    if (motion.matches) slide();
  }
  if ((id === "hall" || id === "spine" || id === "dock") && (id !== ship || replaced)) {
    ship = id;
    if (building) showShip();
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-shot]")) button.setAttribute("aria-pressed", String(button.dataset.shot === id && id !== "loose"));
  const looseButton = document.querySelector<HTMLButtonElement>("[data-testid=yard-loose]");
  if (looseButton) looseButton.setAttribute("aria-pressed", String(looseGoal !== 0));
  poke();
}

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-shot]")) {
  button.addEventListener("click", () => pressShot(button.dataset.shot as ShotId));
}

const skyButtons = document.querySelectorAll<HTMLButtonElement>("button[data-sky], button[data-time]");
for (const button of skyButtons) {
  button.addEventListener("click", () => {
    sky = readSky({ get: (key) => button.dataset[key] ?? address.get(key) });
    address.setMany(skyAddress(sky));
    applySky();
    poke();
  });
}
document.querySelector<HTMLButtonElement>("[data-testid=yard-build]")!.addEventListener("click", () => {
  building = !building;
  document.querySelector("[data-testid=yard-build]")!.setAttribute("aria-pressed", String(building));
  showShip();
  poke();
});

// The turn, the free spine and the build share one draw even when all three move.
bindStage(canvas, (detail) => {
  choice = {
    yaw: detail.yaw ?? choice.yaw,
    tilt: detail.tilt ?? choice.tilt,
    zoom: detail.zoom ?? choice.zoom,
    panX: detail.panX ?? choice.panX,
    panY: detail.panY ?? choice.panY,
    ...(detail.roll === undefined ? {} : { roll: detail.roll }),
  };
  poke();
});

canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
});
canvas.addEventListener("webglcontextrestored", poke);
window.addEventListener("pagehide", (event) => {
  if (!event.persisted) weather.dispose();
});
motion.addEventListener("change", () => {
  if (motion.matches && looseNow !== looseGoal) poke();
});

const watch = document.querySelector<HTMLButtonElement>("[data-testid=yard-watch]");
watch?.addEventListener("click", () => {
  bar.watch = !bar.watch;
  watch.setAttribute("aria-pressed", String(bar.watch));
  if (bar.watch && bar.dataset.playing !== "true") bar.shadowRoot?.querySelector<HTMLButtonElement>("[data-testid=build-play]")?.click();
});
document.querySelector("kazoku-speed-buttons")?.addEventListener("kazoku-speedchange", (event) => {
  if ((event as CustomEvent<{ reason?: string }>).detail?.reason !== "user") return;
  bar.watch = false;
  watch?.setAttribute("aria-pressed", "false");
});

new ResizeObserver(() => {
  size();
  poke();
}).observe(stage);

applySky();
mountYardChoice(() => ship, (id, rocket, variant) => {
  if (!bays.place(id, rocket, variant)) return;
  along[id] = 0;
  building = true;
  const framed = bays.frame(id);
  if (framed) shots[id] = { at: framed.at, eye: [framed.at[0] + framed.span, framed.at[1], framed.at[2] + framed.span * 0.3], fov: 32 };
  document.querySelector("[data-testid=yard-build]")!.setAttribute("aria-pressed", "true");
  pressShot(id, true);
});
showShip();
size();
draw();
dirty = false;
wake = everyFrame(stage, frame, () => dirty);
stage.dataset.ready = "yes";

document.addEventListener("kazoku-languagechange", () => queueMicrotask(() => buildBarWords(bar)));
buildBarWords(bar);
