import type { ViewControlsElement } from "@johnmorrisdotca/kazoku-ui/view-controls/element";
import { objectOf } from "@johnmorrisdotca/tatemono-towers/three";
import { ACESFilmicToneMapping, Box3, CanvasTexture, CircleGeometry, DirectionalLight, Group, HemisphereLight, InstancedMesh, Mesh, MeshBasicMaterial, OrthographicCamera, PCFShadowMap, PlaneGeometry, Raycaster, Scene, ShadowMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer } from "three";
import { cloudPlaces, PUFFS } from "../src/build/clouds.ts";
import { build } from "../src/build/index.ts";
import { REAL_CRAFT } from "../src/build/lineup.ts";
import { REAL_JA, shortName } from "../src/build/lineupNames.ts";
import { poseMeshes } from "../src/element/poseMesh.ts";
import { surroundings } from "../src/element/surround.ts";
import { check } from "../src/fit.ts";
import { variantOf } from "../src/rockets.ts";
import { pixelRatioFor } from "../src/pixels.ts";
import { jet } from "./compare-jet.ts";
import { fitScale, layout, placeLabel } from "./compare-layout.ts";
import { everyFrame } from "./loop.ts";
import type { ViewDetail } from "./viewBinder.ts";

const towers: Record<string, string> = { tower: "eiffel-tower", liberty: "statue-of-liberty", building: "ten-storey-building", person: "person" };
const rad = Math.PI / 180;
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
  return { pivot, label, width: size.x, depth: size.z, height: size.y, back: !!item.pose, pose: item.pose, full: !!id && full, landmark: !!id, w: 0, h: 0 };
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
  const direction = new Vector3(-4, 6, 3).normalize();
  scene.environment = surroundings(renderer, direction);
  scene.environmentIntensity = 0.75;
  const sun = new DirectionalLight("#fff6e6", 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 2;
  sun.shadow.bias = -0.0003;
  const floor = new Mesh(new CircleGeometry(1, 96), new MeshBasicMaterial({ color: "#b1c2d4", transparent: true, opacity: 0.22, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = -1;
  const ground = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ opacity: 0.34 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  // a light from behind, so that a dark hull stands out against a dark sky
  const rim = new DirectionalLight("#cfe2ff", 1.6);
  rim.position.set(5, 3, -4);
  scene.add(floor, ground, sun, sun.target, rim, new HemisphereLight("#d7e6ff", "#737477", 0.85));
  return ({ radius, height }: ReturnType<typeof layout>) => {
    const extent = Math.hypot(radius, height);
    floor.scale.setScalar(radius * 1.08 + height * 0.06);
    floor.visible = radius > 0;
    ground.scale.setScalar(extent * 5);
    sun.position.copy(direction).multiplyScalar(extent * 3);
    const camera = sun.shadow.camera;
    Object.assign(camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: extent, far: extent * 5 });
    camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  };
}

function cloudLayer(camera: OrthographicCamera) {
  const tile = document.createElement("canvas");
  tile.width = 240;
  tile.height = 72;
  const ctx = tile.getContext("2d")!;
  for (const [x, y, rx, ry] of PUFFS) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const mist = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    mist.addColorStop(0, "white");
    mist.addColorStop(0.55, "rgba(232,238,247,.8)");
    mist.addColorStop(1, "rgba(158,179,204,0)");
    ctx.fillStyle = mist;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  const map = new CanvasTexture(tile);
  map.colorSpace = SRGBColorSpace;
  const material = new MeshBasicMaterial({ map, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false });
  const geometry = new PlaneGeometry(1, 0.3);
  const layer = new Group();
  camera.add(layer);
  return (places: ReturnType<typeof cloudPlaces>, unit: number, head: number, drift: number, opacity: number) => {
    material.opacity = opacity;
    for (const plane of layer.children) plane.visible = false;
    places.forEach(({ x, y, width }, i) => {
      if (!layer.children[i]) layer.add(new Mesh(geometry, material));
      const plane = layer.children[i];
      plane.visible = true;
      plane.renderOrder = -2;
      plane.scale.setScalar(width / unit);
      plane.position.set(camera.left + (x + drift) / unit, camera.top - (head + y) / unit, -camera.far * 0.75);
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
  host.replaceChildren(canvas, ruler);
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
      const heightLine = metres == null ? "" : `\n${metres.toLocaleString("en-US")} m`;
      one.label.textContent = one.landmark || item.key === "jet" ? item.name.replace(/, |、/, "\n") : shortName(item.key, item.name, ja) + heightLine;
      one.pivot.visible = !focus || full;
      one.label.hidden = !one.pivot.visible;
      return one;
    });
    for (const one of old.values()) remove(one);
    const shown = models.filter((one) => one.pivot.visible);
    frame = layout(shown);
    shown.forEach((one, i) => {
      const spot = frame.spots[i];
      one.pivot.position.set(spot.x, 0, spot.z);
      one.w = one.label.offsetWidth;
      one.h = one.label.offsetHeight;
    });
    priority = shown.sort((a, b) => b.height - a.height);
    canvas.dataset.items = models.map((one) => one.pivot.name).join(",");
    canvas.dataset.focus = focus;
    light?.(frame);
    invalidate();
  }

  function select(key: string) {
    if (key) onPick();
    if (key === focus) return;
    bar.set({ zoom: 1, panX: 0, panY: 0 });
    focus = key;
    arrange();
  }

  function overlay(unit: number, elevation: number) {
    const point = new Vector3();
    const project = (y: number) => (1 - point.set(0, y, 0).project(camera).y) * height / 2;
    const base = project(0);
    const per = unit * Math.cos(elevation);
    const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].find((v) => v * per >= 32) ?? 10000;
    let count = 0;
    for (let i = Math.max(0, Math.ceil((base - height + 8) / (step * per))); i * step <= frame.height && priority.length; i++) {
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
    const used: Parameters<typeof placeLabel>[0] = [];
    for (const one of priority) {
      point.copy(one.pivot.position).project(camera);
      const x = (point.x + 1) * width / 2;
      const foot = (1 - point.y) * height / 2 - head;
      const box = placeLabel(used, width - 8, height - head - 5, x - 4, foot, foot - one.height * per, one.w, one.h);
      one.label.hidden = !box;
      if (box) {
        one.label.style.transform = `translate(${box.x + 4}px, ${box.y + head}px)`;
        one.label.style.visibility = "visible";
      }
    }
  }

  function draw() {
    if (!light) {
      light = daylight(scene, renderer);
      light(frame);
    }
    const view = bar.state;
    const yaw = orbit - view.yaw * rad;
    const elevation = Math.max(2, Math.min(75, (frame.spots.some((s) => s.z) ? 18 : 7) - view.tilt)) * rad;
    const distance = Math.hypot(frame.radius, frame.height) * 3;
    const centre = frame.height / 2;
    camera.position.set(distance * Math.sin(yaw) * Math.cos(elevation), centre + distance * Math.sin(elevation), distance * Math.cos(yaw) * Math.cos(elevation));
    camera.lookAt(0, centre, 0);
    const unit = fitScale(Math.max(1, width - 56), Math.max(1, height - head - 72), frame.radius, frame.height, elevation) * view.zoom;
    const dx = 16 + view.panX;
    const dy = (head - 46) / 2 + view.panY;
    camera.left = (-width / 2 - dx) / unit;
    camera.right = (width / 2 - dx) / unit;
    camera.top = (height / 2 + dy) / unit;
    camera.bottom = (-height / 2 + dy) / unit;
    camera.near = distance / 10;
    camera.far = distance * 3;
    camera.updateProjectionMatrix();
    for (const one of priority) one.pivot.rotation.y = spin;
    if (clouds && priority.length) sky ??= cloudLayer(camera);
    if (sky) {
      const per = unit * Math.cos(elevation);
      const base = height / 2 + dy + centre * per;
      const places = clouds && priority.length ? cloudPlaces(width, base - head, per) : [];
      sky(places, unit, head, width * 0.025 * (1 - Math.cos(drift * Math.PI / 26000)), clouds);
      if (canvas.dataset.clouds !== String(places.length)) canvas.dataset.clouds = String(places.length);
    }
    renderer.render(scene, camera);
    overlay(unit, elevation);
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
      } else orbit -= delta;
    }
    if (dirty || turning || (moving && ms - lastDraw >= 100)) {
      dirty = false;
      lastDraw = ms;
      try {
        draw();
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
    scene.environment = surroundings(renderer, new Vector3(-4, 6, 3));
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
        orbit = 0;
        spin = 0;
        bar.front();
        if (focus) select("");
        renderer.shadowMap.needsUpdate = true;
      }
      invalidate();
    },
    turn(value: string, speed: number) {
      mode = value;
      pace = speed;
      last = 0;
      canvas.dataset.turn = mode;
      wake?.();
    },
  };
}
