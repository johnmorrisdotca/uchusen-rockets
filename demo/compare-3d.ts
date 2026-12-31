import type { ViewControlsElement } from "@johnmorrisdotca/kazoku-ui/view-controls/element";
import { objectOf, surroundings as towerSky } from "@johnmorrisdotca/tatemono-towers/three";
import { ACESFilmicToneMapping, Box3, CanvasTexture, DirectionalLight, Group, HemisphereLight, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, PCFShadowMap, PlaneGeometry, Raycaster, Scene, ShadowMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer } from "three";
import { CLOUD_LIGHT, cloudPlaces, PUFFS } from "../src/build/clouds.ts";
import { build } from "../src/build/index.ts";
import { REAL_CRAFT } from "../src/build/lineup.ts";
import { REAL_JA, shortName } from "../src/build/lineupNames.ts";
import { poseMeshes } from "../src/element/poseMesh.ts";
import { surroundings } from "../src/element/surround.ts";
import { check } from "../src/fit.ts";
import { variantOf } from "../src/rockets.ts";
import { pixelRatioFor } from "../src/pixels.ts";
import { jet } from "./compare-jet.ts";
import { fitScale, hull, layout, placeLabels, type Point } from "./compare-layout.ts";
import { everyFrame } from "./loop.ts";
import type { ViewDetail } from "./viewBinder.ts";

const towers: Record<string, string> = { tower: "eiffel-tower", liberty: "statue-of-liberty", building: "ten-storey-building", person: "person" };
const rad = Math.PI / 180;
const direction = new Vector3(-4, 6, 3).normalize();
/** How far to either side the slide show swings the view. */
const SWEEP = 20 * rad;
let reflected: ReturnType<typeof towerSky> | undefined;
type Item = { key: string; name: string; height?: number | null; pose?: "fleet" | "x" | "y" };

function craft(item: Item) {
  const [rocket, variant] = item.key.split(":");
  const built = build({ rocket, variant }, { detail: "coarse" });
  const group = new Group();
  for (const place of built.placesOf(built.shows[0])) {
    if (!place.shown) continue;
    const part = built.parts.find((one) => one.slot === place.slot);
    if (!part) continue;
    for (const { geometry, material } of poseMeshes(part.mesh)) {
      const mesh = new Mesh(geometry, material);
      mesh.position.set(...place.at);
      group.add(mesh);
    }
  }
  // The fleet's length is Y and its dorsal side is +Z.
  if (item.pose === "fleet") group.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  if (item.pose === "y") group.rotation.z = -Math.PI / 2;
  return group;
}

function model(item: Item, full: boolean) {
  const id = item.key.startsWith("landmark:") ? item.key.slice(9) : towers[item.key];
  const body = id ? objectOf(id, full ? "full" : "light") : item.key === "jet" ? jet() : craft(item);
  body.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    if (id && node.material instanceof MeshStandardMaterial) {
      node.material.envMap = reflected ??= towerSky();
      node.material.envMapRotation.y = Math.atan2(direction.x, direction.z);
      node.material.envMapIntensity = 1.05;
    }
    node.castShadow = !node.material.transparent && !node.userData.rib;
    node.receiveShadow = true;
  });
  const bounds = new Box3().setFromObject(body);
  const size = bounds.getSize(new Vector3());
  const centre = bounds.getCenter(new Vector3());
  body.position.sub(new Vector3(centre.x, bounds.min.y, centre.z));
  const pivot = new Group();
  pivot.name = item.key;
  pivot.add(body);
  const label = document.createElement("button");
  label.type = "button";
  label.className = "lineup-label";
  label.style.visibility = "hidden";
  label.dataset.item = item.key;
  return { pivot, label, width: size.x, depth: size.z, height: size.y, back: !!item.pose || (!!id && size.x > 2 * size.y && size.x > 500), space: item.pose === "fleet", pose: item.pose, full: !!id && full, landmark: !!id, w: 0, h: 0, movedAt: -Infinity, held: undefined as Point | undefined };
}

type Model = ReturnType<typeof model>;

function remove(one: Model) {
  one.label.remove();
  one.pivot.removeFromParent();
  one.pivot.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    if (node instanceof InstancedMesh) node.dispose();
    node.geometry.dispose();
    node.material.dispose();
  });
}

function daylight(scene: Scene, renderer: WebGLRenderer) {
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  scene.environment = surroundings(renderer, direction);
  scene.environmentIntensity = 0.75;
  const sun = new DirectionalLight("#fff6e6", 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 2;
  sun.shadow.bias = -0.0003;
  // the ground itself is painted behind the drawing; this takes the shadows that fall on it
  const ground = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ opacity: 0.34 }));
  ground.rotation.order = "YXZ";
  ground.receiveShadow = true;
  // a light from behind, so that a dark hull stands out against a dark sky
  const rim = new DirectionalLight("#cfe2ff", 1.6);
  rim.position.set(5, 3, -4);
  const fill = new HemisphereLight("#d7e6ff", "#737477", 0.85);
  scene.add(ground, sun, sun.target, rim, fill);
  const relight = ({ radius, height }: ReturnType<typeof layout>, landmarks: boolean) => {
    renderer.toneMappingExposure = landmarks ? 0.95 : 1;
    sun.color.set(landmarks ? "#ffe6c2" : "#fff6e6");
    sun.intensity = landmarks ? 3.4 : 2.4;
    rim.visible = !landmarks;
    fill.visible = !landmarks;
    const extent = Math.hypot(radius, height);
    sun.position.copy(direction).multiplyScalar(extent * 3);
    const camera = sun.shadow.camera;
    Object.assign(camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: extent, far: extent * 5 });
    camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  };
  return {
    relight,
    /** Lays the shadows' ground out to `far` metres behind the middle, or takes it away. */
    lay(far: number | null, yaw: number, size: number) {
      ground.visible = far !== null;
      if (far === null) return;
      ground.scale.setScalar(size);
      ground.rotation.set(-Math.PI / 2, yaw, 0);
      ground.position.set(-Math.sin(yaw) * (far - size / 2), 0, -Math.cos(yaw) * (far - size / 2));
    },
  };
}

function cloudTexture(puffs: typeof PUFFS[number]) {
  const tile = document.createElement("canvas");
  tile.width = 240;
  tile.height = 96;
  const ctx = tile.getContext("2d")!;
  for (const [x, y, rx, ry, shade] of puffs) {
    const [sun, middle, base] = CLOUD_LIGHT[shade];
    ctx.setTransform(rx, 0, 0, ry, x, y);
    const mist = ctx.createRadialGradient(-0.22, -0.52, 0, 0, 0, 1);
    mist.addColorStop(0, sun);
    mist.addColorStop(0.46, middle + "f0");
    mist.addColorStop(0.79, base + "a1");
    mist.addColorStop(1, base + "00");
    ctx.fillStyle = mist;
    ctx.fillRect(-1, -1, 2, 2);
  }
  const { width, height } = tile;
  const source = ctx.getImageData(0, 0, width, height).data;
  const image = ctx.createImageData(width, height);
  const noise = new Float32Array(width * height);
  let seed = 71;
  for (let i = 0; i < noise.length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    noise[i] = seed / 4294967296 - 0.5;
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let billow = 0;
      for (let size = 16; size >= 2; size /= 2) {
        const a = (x % size) / size;
        const b = (y % size) / size;
        const k = Math.floor(y / size) * width + Math.floor(x / size) + size * 3;
        const above = noise[k] * (1 - a) + noise[k + 1] * a;
        const below = noise[k + width] * (1 - a) + noise[k + width + 1] * a;
        billow += (above * (1 - b) + below * b) * Math.sqrt(size);
      }
      const i = (y * width + x) * 4;
      const row = Math.round(y + billow * 1.7);
      if (row < 0 || row >= height) continue;
      const j = (row * width + x) * 4;
      for (let c = 0; c < 3; c++) image.data[i + c] = source[j + c] + billow * 6;
      image.data[i + 3] = source[j + 3] * (0.94 + billow * 0.15);
    }
  }
  ctx.putImageData(image, 0, 0);
  const map = new CanvasTexture(tile);
  map.colorSpace = SRGBColorSpace;
  return map;
}

function cloudLayer(camera: OrthographicCamera) {
  const maps = PUFFS.map(cloudTexture);
  const geometry = new PlaneGeometry(1, 0.4);
  const planes: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  return (places: ReturnType<typeof cloudPlaces>, unit: number, head: number, drift: number, opacity: number) => {
    for (const plane of planes) plane.visible = false;
    places.forEach(({ x, y, width, shape, front, strength }, i) => {
      if (!planes[i]) {
        const material = new MeshBasicMaterial({ map: maps[shape], transparent: true, depthWrite: false, toneMapped: false });
        planes[i] = new Mesh(geometry, material);
        camera.add(planes[i]);
      }
      const plane = planes[i];
      plane.visible = true;
      plane.material.opacity = opacity * strength;
      plane.renderOrder = front ? 2 : -2;
      plane.scale.setScalar(width / unit);
      plane.position.set(camera.left + (x + drift) / unit, camera.top - (head + y) / unit, -camera.far * (front ? 0.16 : 0.75));
    });
  };
}

export function compare3d(host: HTMLElement, bar: ViewControlsElement, fail: () => void, onPick: () => void) {
  const canvas = document.createElement("canvas");
  canvas.dataset.testid = "compare-canvas";
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) throw new Error("WebGL 2");
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera();
  const ruler = document.createElement("div");
  ruler.setAttribute("aria-hidden", "true");
  const leads = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  leads.classList.add("lineup-leads");
  leads.setAttribute("aria-hidden", "true");
  const land = document.createElement("div");
  land.className = "lineup-land";
  land.setAttribute("aria-hidden", "true");
  land.hidden = true;
  host.replaceChildren(land, canvas, ruler, leads);
  scene.add(camera);
  let sky: ReturnType<typeof cloudLayer> | undefined;
  let clouds = 0;
  let drift = 0;
  let lastDraw = 0;
  let light: ReturnType<typeof daylight> | undefined;
  let models: Model[] = [];
  let priority: Model[] = [];
  let items: Item[] = [];
  let focus = "";
  let ja = false;
  let head = 0;
  let width = 0;
  let height = 0;
  let frame = layout([]);
  let mode = "off";
  let pace = 1;
  let spin = 0;
  let orbit = 0;
  let swung = 0;
  let last = 0;
  let dirty = false;
  let seen = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  function arrange() {
    const old = new Map(models.map((one) => [one.pivot.name, one]));
    models = items.map((item) => {
      const full = item.key === focus;
      let one = old.get(item.key);
      old.delete(item.key);
      if (one && (one.pose !== item.pose || (one.landmark && one.full !== full))) {
        remove(one);
        one = undefined;
      }
      if (!one) {
        one = model(item, full);
        scene.add(one.pivot);
        host.append(one.label);
        one.label.addEventListener("click", () => select(item.key));
      }
      // what lies is as long as it is wide here
      const metres = item.pose && item.height == null ? Math.round(one.width * 10) / 10 : item.height;
      const [, named, sized] = (one.landmark || item.key === "jet" ? /^(.*)(?:, |、)(.*)$/.exec(item.name) : null) ?? [];
      const name = named ?? shortName(item.key, item.name, ja);
      const size = sized ?? (metres == null ? "" : `${metres.toLocaleString("en-US")} m`);
      const small = document.createElement("small");
      small.textContent = size;
      // where a Japanese name has to break, it breaks before its last word
      one.label.replaceChildren(name.replace("大聖堂", "\u200b大聖堂"), ...(size ? [small] : []));
      one.held = undefined;
      one.movedAt = -Infinity;
      one.pivot.visible = !focus || full;
      one.label.hidden = !one.pivot.visible;
      return one;
    });
    for (const one of old.values()) remove(one);
    const shown = models.filter((one) => one.pivot.visible);
    frame = layout(shown, mode === "spin" || spin !== 0);
    shown.forEach((one, i) => {
      const spot = frame.spots[i];
      one.pivot.position.set(spot.x, 0, spot.z);
      one.w = one.label.offsetWidth;
      one.h = one.label.offsetHeight;
    });
    priority = shown.toSorted((a, b) => b.height - a.height);
    canvas.dataset.items = models.map((one) => one.pivot.name).join(",");
    canvas.dataset.focus = focus;
    light?.relight(frame, shown.every((one) => one.landmark));
    invalidate();
  }

  function select(key: string) {
    if (key) onPick();
    if (key === focus) return;
    bar.set({ zoom: 1, panX: 0, panY: 0 });
    focus = key;
    arrange();
  }

  /** The outline of a model on the screen, from the corners of its box as it stands turned. */
  function outline(one: Model) {
    const point = new Vector3();
    const corners: Point[] = [];
    for (const x of [-0.5, 0.5]) for (const y of [0, 1]) for (const z of [-0.5, 0.5]) {
      point.set(x * one.width, y * one.height, z * one.depth).applyQuaternion(one.pivot.quaternion).add(one.pivot.position).project(camera);
      corners.push([(point.x + 1) * width / 2, (1 - point.y) * height / 2]);
    }
    return hull(corners);
  }

  /** The middle of a model's length on the screen: where a line to its name ends. */
  function spine(one: Model): [Point, Point] {
    const flat = one.back ? one.width / 2 : 0;
    return [-1, 1].map((end): Point => {
      const point = new Vector3(end * flat * 0.94, one.back ? one.height / 2 : one.height * (0.5 + end * 0.4), 0).applyQuaternion(one.pivot.quaternion).add(one.pivot.position).project(camera);
      return [(point.x + 1) * width / 2, (1 - point.y) * height / 2];
    }) as [Point, Point];
  }

  function overlay(base: number, per: number, ms: number) {
    // metre marks mean something where everything stands on one line, not where rows lie behind one another
    const ruled = !priority.some((one) => one.back);
    const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].find((v) => v * per >= 32) ?? 10000;
    let count = 0;
    for (let i = Math.max(0, Math.ceil((base - height + 8) / (step * per))); ruled && i * step <= frame.height && priority.length; i++) {
      const y = base - i * step * per;
      if (y < head + 8) break;
      let mark = ruler.children[count++] as HTMLElement | undefined;
      if (!mark) {
        mark = document.createElement("div");
        mark.className = "lineup-mark";
        ruler.append(mark);
      }
      const text = `${Math.round(i * step * 10) / 10} m`;
      if (mark.textContent !== text) mark.textContent = text;
      mark.style.transform = `translateY(${y - 5.5}px)`;
    }
    while (ruler.childElementCount > count) ruler.lastElementChild?.remove();
    const outlines = priority.map(outline);
    const boxes = placeLabels(outlines, priority.map(spine), priority, priority.map((one) => one.held), width - 4, height - 4, head + 2, mode !== "off" && !reduced.matches, ms, priority.map((one) => one.movedAt));
    let lines = 0;
    priority.forEach((one, i) => {
      const box = boxes[i];
      one.label.hidden = !box;
      if (!box) return;
      if (one.held && Math.hypot(box.held[0] - one.held[0], box.held[1] - one.held[1]) > 0.001) one.movedAt = ms;
      one.held = box.held;
      one.label.style.transform = `translate(${box.x}px, ${box.y}px)`;
      one.label.style.visibility = "visible";
      if (!box.lead) return;
      const line = leads.children[lines++] ?? leads.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "line"));
      for (const [j, name] of ["x1", "y1", "x2", "y2"].entries()) line.setAttribute(name, box.lead[j].toFixed(1));
    });
    while (leads.childElementCount > lines) leads.lastElementChild?.remove();
    // what the browser tests read: each model's outline, so that they can hold the names to stay off them
    canvas.dataset.outlines = JSON.stringify(outlines.map((points) => points.map(([x, y]) => [Math.round(x), Math.round(y)])));
  }

  function draw(ms: number) {
    if (!light) {
      light = daylight(scene, renderer);
      light.relight(frame, priority.every((one) => one.landmark));
    }
    const view = bar.state;
    const yaw = frame.yaw + orbit - view.yaw * rad;
    const elevation = Math.max(2 * rad, Math.min(75 * rad, frame.elevation - view.tilt * rad));
    const distance = Math.hypot(frame.radius, frame.height) * 3;
    camera.position.set(distance * Math.sin(yaw) * Math.cos(elevation), distance * Math.sin(elevation), distance * Math.cos(yaw) * Math.cos(elevation));
    camera.lookAt(0, 0, 0);
    // on a desk a row of ships leaves room over the farthest one for its name
    const top = head + 8 + (width >= 500 && models.filter((one) => one.space).length > 1 ? 44 : 0);
    const bottom = 50;
    const fit = fitScale(Math.max(1, width - 56), Math.max(1, height - top - bottom), frame, yaw, elevation, spin);
    const unit = fit.unit * view.zoom;
    const dx = 16 + view.panX;
    const space = models.some((one) => one.space);
    // on a ground, what is left over goes mostly to the sky
    const sink = space ? 0 : Math.max(0, height - top - bottom - fit.rise * fit.unit) / 4;
    const dy = (top - bottom) / 2 + sink + view.panY;
    camera.left = fit.x + (-width / 2 - dx) / unit;
    camera.right = fit.x + (width / 2 - dx) / unit;
    camera.top = fit.y + (height / 2 + dy) / unit;
    camera.bottom = fit.y + (-height / 2 + dy) / unit;
    camera.near = distance / 10;
    camera.far = distance * 3;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const per = unit * Math.cos(elevation);
    const foot = priority[0]?.pivot.position.clone().project(camera);
    const base = foot ? (1 - foot.y) * height / 2 : 0;
    for (const one of priority) one.pivot.rotation.y = spin;
    // the horizon lies just behind the farthest thing that stands
    let horizon: number | null = null;
    if (!space && priority.length) {
      const far = Math.max(...priority.map((one) => -(one.pivot.position.x * Math.sin(yaw) + one.pivot.position.z * Math.cos(yaw)) + (one.width * Math.abs(Math.sin(yaw - spin)) + one.depth * Math.abs(Math.cos(yaw - spin))) / 2));
      const middle = (1 - new Vector3().project(camera).y) * height / 2;
      horizon = Math.round(Math.max(head + 24, Math.min(height - 36, middle - far * Math.sin(elevation) * unit - 18)));
      light.lay((middle - horizon) / (Math.sin(elevation) * unit), yaw, distance * 4);
      land.style.top = `${horizon}px`;
    } else light.lay(null, yaw, 0);
    land.hidden = horizon === null;
    canvas.dataset.horizon = horizon === null ? "" : String(horizon);
    if (clouds && priority.length) sky ??= cloudLayer(camera);
    if (sky) {
      const towerX = foot && frame.height >= 600 ? (foot.x + 1) * width / 2 : null;
      // no cloud comes down to the horizon: one that would is lifted over it, or left out
      const places = (clouds && priority.length ? cloudPlaces(width, base - head, per, towerX) : []).flatMap((place) => {
        if (horizon === null) return [place];
        const y = Math.min(place.y, horizon - 10 - head - place.width * 0.2);
        return y >= place.width * 0.1 ? [{ ...place, y }] : [];
      });
      sky(places, unit, head, width * 0.025 * (1 - Math.cos(drift * Math.PI / 26000)), clouds);
      if (canvas.dataset.clouds !== String(places.length)) canvas.dataset.clouds = String(places.length);
    }
    renderer.render(scene, camera);
    overlay(base, per, ms);
  }

  const wake = everyFrame(host, (ms) => {
    if (!seen || host.hidden || !width || height <= head) return false;
    const awake = priority.length > 0 && !reduced.matches;
    const turning = awake && mode !== "off";
    const moving = turning || (awake && clouds > 0);
    const elapsed = last ? Math.min(80, ms - last) : 0;
    last = moving ? ms : 0;
    if (awake && clouds) drift += elapsed;
    if (turning) {
      const delta = elapsed * pace * rad * 0.012;
      if (mode === "spin") {
        spin += delta;
        renderer.shadowMap.needsUpdate = true;
      } else if (mode === "sweep") {
        const was = Math.cos(swung * Math.PI / 9000);
        swung += elapsed;
        orbit += SWEEP * (was - Math.cos(swung * Math.PI / 9000));
      } else orbit -= delta;
    }
    if (dirty || turning || (moving && ms - lastDraw >= 100)) {
      dirty = false;
      lastDraw = ms;
      try {
        draw(ms);
      } catch {
        fail();
        return false;
      }
    }
    return moving;
  }, () => dirty);
  function invalidate() {
    dirty = true;
    wake?.();
  }
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    last = 0;
    if (seen) wake?.();
  }).observe(host);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    fail();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    scene.environment?.dispose();
    scene.environment = surroundings(renderer, direction);
    renderer.shadowMap.needsUpdate = true;
    invalidate();
  });

  const stage = host.parentElement!;
  let tap: PointerEvent | undefined;
  stage.addEventListener("pointerdown", (event) => {
    tap = event.target === canvas && event.isPrimary && event.button === 0 ? event : undefined;
  });
  stage.addEventListener("pointercancel", () => { tap = undefined; });
  stage.addEventListener("pointermove", (event) => {
    if (tap && Math.hypot(event.clientX - tap.clientX, event.clientY - tap.clientY) > 5) tap = undefined;
  });
  stage.addEventListener("pointerup", (event) => {
    if (!tap || tap.pointerId !== event.pointerId) return;
    tap = undefined;
    const rect = canvas.getBoundingClientRect();
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(2 * (event.clientX - rect.left) / width - 1, 1 - 2 * (event.clientY - rect.top) / height), camera);
    const hit = ray.intersectObjects(priority.map((one) => one.pivot))[0]?.object;
    if (!hit) return;
    let root = hit;
    while (root.parent && root.parent !== scene) root = root.parent;
    select(root.name);
  });

  return {
    show(craftItems: Item[], things: Item[], real: boolean, japanese: boolean, covered: number, opacity: number) {
      if (clouds !== opacity) {
        clouds = opacity;
        if (!clouds) drift = 0;
        invalidate();
      }
      const standing = craftItems.filter((one) => !one.key.startsWith("fleet-"));
      const ships = craftItems.filter((one) => one.key.startsWith("fleet-")).map((one): Item => ({ key: one.key, name: one.name, pose: "fleet" }));
      const beside = ships.length && real ? REAL_CRAFT.filter(({ key }) => !standing.some((one) => one.key.split(":")[0] === key.split(":")[0])).map(({ key, name, axis }) => {
        const facts = variantOf(...(key.split(":") as [string, string]))?.facts;
        const sourced = axis === "y" ? facts?.height.value : facts?.diameter.value;
        return { key, name: japanese ? REAL_JA[key] : name, pose: axis, height: typeof sourced === "number" ? sourced : null };
      }) : [];
      const next = [...standing, ...things, ...ships, ...beside];
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      if (canvas.dataset.focus === focus && width === w && height === h && head === covered && ja === japanese && JSON.stringify(next) === JSON.stringify(items)) return;
      if (width !== w || height !== h) renderer.setDrawingBufferSize(w, h, pixelRatioFor(w, h, devicePixelRatio));
      width = w;
      height = h;
      head = covered;
      ja = japanese;
      items = next.filter((one) => {
        if (one.key.startsWith("landmark:") || !one.key.includes(":")) return true;
        const [rocket, variant] = one.key.split(":");
        return check({ rocket, variant }).ok;
      });
      if (!items.some((one) => one.key === focus)) focus = "";
      arrange();
    },
    resetFocus() {
      focus = "";
    },
    view(detail: ViewDetail) {
      if (detail.reason === "fit") {
        orbit = mode === "sweep" ? -SWEEP : 0;
        swung = 0;
        spin = 0;
        bar.front();
        if (focus) select("");
        else arrange();
        renderer.shadowMap.needsUpdate = true;
      }
      invalidate();
    },
    turn(value: string, speed: number) {
      const repack = !spin && (mode === "spin") !== (value === "spin");
      if (value === "sweep" && mode !== "sweep") {
        orbit = -SWEEP;
        swung = 0;
        dirty = true;
      }
      mode = value;
      if (repack) arrange();
      pace = speed;
      last = 0;
      canvas.dataset.turn = mode;
      wake?.();
    },
  };
}
