// A page and a WebGL renderer, as much of them as the flight view uses, for tests that run without a browser. The page has elements, frames, observers and pictures that come when the test says so. The renderer draws nothing, but it goes over a scene as three.js's own does: it counts what is drawn, and holds each shape, material and picture until it is let go.
import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { type BufferGeometry, type Camera, Frustum, InstancedMesh, type Material, Matrix4, Mesh, type Object3D, Points, type Scene, type ShaderMaterial, Texture } from "three";

export class PageNode extends EventTarget {
  readonly tagName: string;
  parentNode: PageNode | null = null;
  children: PageNode[] = [];
  readonly attributes = new Map<string, string>();
  readonly style: Record<string, string> = {};
  className = "";
  hidden = false;
  title = "";
  shadowRoot: PageNode | null = null;
  host: PageNode | null = null;
  activeElement: PageNode | null = null;
  clientWidth = 0;
  clientHeight = 0;
  offsetTop = 0;
  offsetWidth = 0;
  offsetHeight = 0;
  #text = "";
  readonly #held = new Set<number>();

  constructor(tag = "") {
    super();
    this.tagName = tag;
  }

  readonly classList = {
    contains: (name: string): boolean => this.className.split(" ").includes(name),
    remove: (name: string): void => this.classList.toggle(name, false),
    toggle: (name: string, on: boolean): void => {
      const others = this.className.split(" ").filter((one) => one && one !== name);
      this.className = [...others, ...(on ? [name] : [])].join(" ");
    },
  };

  get textContent(): string {
    return this.#text + this.children.map((one) => one.textContent).join("");
  }
  set textContent(text: string) {
    this.replaceChildren();
    this.#text = text;
  }
  get firstElementChild(): PageNode | null {
    return this.children[0] ?? null;
  }
  get lastElementChild(): PageNode | null {
    return this.children.at(-1) ?? null;
  }
  get isConnected(): boolean {
    for (let at: PageNode | null = this; at; at = at.parentNode ?? at.host) if (at === page.body) return true;
    return false;
  }

  insertBefore(node: PageNode, before: PageNode | null): PageNode {
    node.remove();
    const at = before ? this.children.indexOf(before) : this.children.length;
    if (at < 0) throw new Error("not a child of this node");
    this.children.splice(at, 0, node);
    node.parentNode = this;
    if (this.isConnected) node.#tell("connectedCallback");
    return node;
  }
  appendChild(node: PageNode): PageNode {
    return this.insertBefore(node, null);
  }
  append(...nodes: PageNode[]): void {
    for (const node of nodes) this.appendChild(node);
  }
  prepend(node: PageNode): void {
    this.insertBefore(node, this.children[0] ?? null);
  }
  replaceChildren(...nodes: PageNode[]): void {
    this.#text = "";
    for (const node of [...this.children]) node.remove();
    this.append(...nodes);
  }
  remove(): void {
    const { parentNode, isConnected } = this;
    if (!parentNode) return;
    parentNode.children.splice(parentNode.children.indexOf(this), 1);
    this.parentNode = null;
    if (isConnected) this.#tell("disconnectedCallback");
  }
  #tell(what: "connectedCallback" | "disconnectedCallback"): void {
    // what it puts into its own shadow now is told by that
    const inside = [...(this.shadowRoot?.children ?? [])];
    (this as unknown as Record<string, (() => void) | undefined>)[what]?.();
    for (const node of [...inside, ...this.children]) node.#tell(what);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }
  hasAttribute(name: string): boolean {
    return this.attributes.has(name);
  }
  setAttribute(name: string, value: string): void {
    this.#change(name, String(value));
  }
  removeAttribute(name: string): void {
    this.#change(name, null);
  }
  #change(name: string, value: string | null): void {
    const before = this.getAttribute(name);
    if (value === null) this.attributes.delete(name);
    else this.attributes.set(name, value);
    const { observedAttributes = [] } = this.constructor as { observedAttributes?: readonly string[] };
    if (observedAttributes.includes(name)) (this as unknown as { attributeChangedCallback: (name: string, before: string | null, after: string | null) => void }).attributeChangedCallback(name, before, value);
  }

  attachShadow(): PageNode {
    this.shadowRoot = new PageNode("#shadow-root");
    this.shadowRoot.host = this;
    return this.shadowRoot;
  }
  /** The nearest of these, from here up: tags such as `button, select`, or an attribute such as `[lang]`. */
  /** The pointer is over it, or it has the focus. */
  over = false;
  matches(): boolean {
    return this.over;
  }

  closest(selector: string): PageNode | null {
    const names = selector.split(", ");
    for (let at: PageNode | null = this; at; at = at.parentNode) if (names.some((name) => (name.startsWith("[") ? at!.hasAttribute(name.slice(1, -1)) : at!.tagName === name))) return at;
    return null;
  }
  querySelector(selector: string): PageNode | null {
    return this.all(selector.slice(1))[0] ?? null;
  }
  contains(node: PageNode): boolean {
    for (let at: PageNode | null = node; at; at = at.parentNode) if (at === this) return true;
    return false;
  }
  getRootNode(): PageNode {
    return this.parentNode?.getRootNode() ?? this;
  }
  /** The size it was given, from the page's corner. */
  getBoundingClientRect(): { left: number; top: number; width: number; height: number } {
    return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight };
  }
  focus(): void {
    page.focus = this.getRootNode().activeElement = this;
  }
  blur(): void {
    page.focus = this.getRootNode().activeElement = null;
  }
  click(): void {
    this.dispatchEvent(new Event("click"));
  }
  setPointerCapture(id: number): void {
    this.#held.add(id);
  }
  hasPointerCapture(id: number): boolean {
    return this.#held.has(id);
  }
  /** Lets every pointer go, as the browser does when a finger is lifted. */
  letGo(): void {
    this.#held.clear();
  }
  /** Every node under this one with all of these class names. */
  all(...names: string[]): PageNode[] {
    return this.children.flatMap((one) => [...(names.every((name) => one.classList.contains(name) || (one.getAttribute("class") ?? "").split(" ").includes(name)) ? [one] : []), ...one.all(...names)]);
  }
}

/** What was done to a canvas, in order: the name of each call, or of each thing set, and with what. */
export type Stroke = readonly [name: string, ...rest: unknown[]];

export class PageCanvas extends PageNode {
  width = 300;
  height = 150;
  readonly strokes: Stroke[] = [];

  getContext(kind: string): unknown {
    if (kind !== "2d") return page.webgl ? { getExtension: () => null } : null;
    return new Proxy(
      {},
      {
        get: (_, name) => (...rest: unknown[]) => void this.strokes.push([String(name), ...rest]),
        set: (_, name, value) => {
          this.strokes.push([String(name), value]);
          return true;
        },
      },
    );
  }
}

export class PageImage extends PageNode {
  private url = "";
  get src(): string {
    return this.url;
  }
  set src(url: string) {
    this.url = url;
    page.images.push(this);
    if (page.pictures !== "wait") queueMicrotask(() => this.settle(page.pictures === "come"));
  }
  settle(come: boolean): void {
    this.dispatchEvent(new Event(come ? "load" : "error"));
  }
}

class Observer {
  private readonly tell: (entries: { isIntersecting: boolean }[]) => void;

  constructor(tell: (entries: { isIntersecting: boolean }[]) => void) {
    this.tell = tell;
  }
  observe(): void {
    page.observers.add(this);
  }
  disconnect(): void {
    page.observers.delete(this);
  }
  say(isIntersecting: boolean): void {
    this.tell([{ isIntersecting }]);
  }
}
class Sizes extends Observer {}

const page = {
  body: new PageNode("body"),
  document: Object.assign(new PageNode("#document"), { visibilityState: "visible" as "visible" | "hidden" }),
  /** Whether a canvas gives a WebGL context. */
  webgl: false,
  /** What becomes of a picture that is asked for. */
  pictures: "come" as "come" | "fail" | "wait",
  images: [] as PageImage[],
  /** The media queries that hold. */
  media: new Set<string>(),
  observers: new Set<Observer>(),
  /** The files fetched, and whether they are there. */
  fetched: [] as string[],
  files: true,
  /** What the keys go to. */
  focus: null as PageNode | null,
  waiting: new Map<number, (now: number) => void>(),
  now: 0,

  /** Puts everything on the page in sight, or out of it. */
  sight(seen: boolean): void {
    for (const one of [...page.observers]) if (!(one instanceof Sizes)) one.say(seen);
  },
  /** Tells everything that looks at its own size to look again. */
  resized(): void {
    for (const one of [...page.observers]) if (one instanceof Sizes) one.say(true);
  },
  tab(state: "visible" | "hidden"): void {
    page.document.visibilityState = state;
    page.document.dispatchEvent(new Event("visibilitychange"));
  },
  /** One frame of the screen, so many milliseconds after the last: runs what was asked for, and says how many that were. */
  frame(gap = 1000 / 60): number {
    page.now += gap;
    const asked = [...page.waiting.values()];
    page.waiting.clear();
    for (const one of asked) one(page.now);
    return asked.length;
  },
};

export { page };

let ids = 0;
const kinds = new Map<string, new () => PageNode>();
const make = (tag: string): PageNode => {
  const Kind = kinds.get(tag);
  if (Kind) return new Kind();
  if (tag === "canvas") return new PageCanvas(tag);
  if (tag === "img") return new PageImage(tag);
  return Object.assign(new PageNode(tag), tag === "input" ? { value: "" } : {});
};

Object.assign(page.document, { body: page.body, createElement: make, createElementNS: (_: string, tag: string) => make(tag) });
Object.assign(globalThis, {
  self: globalThis,
  document: page.document,
  HTMLElement: PageNode,
  HTMLCanvasElement: PageCanvas,
  devicePixelRatio: 2,
  IntersectionObserver: Observer,
  ResizeObserver: Sizes,
  matchMedia: (query: string) => ({ matches: page.media.has(query) }),
  customElements: { get: (tag: string) => kinds.get(tag), define: (tag: string, Kind: new () => PageNode) => void kinds.set(tag, Kind) },
  requestAnimationFrame: (run: (now: number) => void) => {
    page.waiting.set(++ids, run);
    return ids;
  },
  cancelAnimationFrame: (id: number) => void page.waiting.delete(id),
  // the painted models come from this package's own folder
  fetch: async (request: Request | string) => {
    const url = typeof request === "string" ? request : request.url;
    page.fetched.push(url);
    const bytes = page.files ? await readFile(`models/${url.includes("/ground/") ? "ground/" : ""}${url.split("/").pop()}`) : null;
    return { ok: Boolean(bytes), status: bytes ? 200 : 404, statusText: "", url, headers: new Headers(), ...(url.endsWith(".bin") && bytes ? { body: new Blob([bytes]).stream() } : {}), arrayBuffer: async () => bytes!.buffer.slice(bytes!.byteOffset, bytes!.byteOffset + bytes!.byteLength) };
  },
});

/** Waits until something is so. */
export async function until(so: () => unknown, what: string): Promise<void> {
  const from = Date.now();
  while (!so()) {
    if (Date.now() - from > 20_000) throw new Error(`never came: ${what}`);
    await new Promise((done) => setTimeout(done, 2));
  }
}

/** Every number of a uniform's value. */
const numbersOf = (value: unknown): number[] => {
  if (typeof value === "number") return [value];
  if (!value || value instanceof Texture) return [];
  const { elements } = value as { elements?: number[] };
  if (elements) return [...elements];
  return Object.values(value as object).filter((one): one is number => typeof one === "number");
};

export interface Picture {
  scene: Scene;
  camera: Camera;
  /** What was drawn, and where. */
  drawn: { node: Object3D; at: Matrix4 }[];
}

export class Renderer {
  readonly domElement = make("canvas") as PageCanvas;
  readonly capabilities = { getMaxAnisotropy: () => 16 };
  readonly shadowMap = { enabled: false, type: 0, autoUpdate: true };
  readonly info = { autoReset: true, render: { calls: 0, triangles: 0 }, memory: { geometries: 0, textures: 0 }, reset: () => void Object.assign(this.info.render, { calls: 0, triangles: 0 }) };
  toneMappingExposure = 1;
  autoClear = true;
  ratio = 1;
  readonly sizes: [number, number][] = [];
  /** The scenes of the last picture, the far one first, and then those of a small picture in it. */
  pictures: Picture[] = [];
  /** Where on the canvas it draws: from its bottom left corner. */
  view: number[] = [];
  /** Only a part of the canvas is drawn on. */
  cut = false;
  /** What the graphics card would hold now. */
  readonly held = { shapes: new Set<BufferGeometry>(), materials: new Set<Material>(), textures: new Set<Texture>() };
  /** Numbers that are none, by where they were found. */
  readonly wrong: string[] = [];
  gone = false;
  lost = false;
  private fresh = false;

  constructor() {
    if (!page.webgl) throw new Error("Error creating WebGL context.");
    renderers.push(this);
  }

  setPixelRatio(ratio: number): void {
    this.ratio = ratio;
  }
  setSize(width: number, height: number): void {
    this.sizes.push([width, height]);
  }
  setViewport(...box: number[]): void {
    this.view = box;
  }
  setScissor(...box: number[]): void {
    assert.deepEqual(box, this.view);
  }
  setScissorTest(on: boolean): void {
    this.cut = on;
  }
  clear(): void {
    if (!this.cut) this.pictures = [];
    this.fresh = true;
  }
  readonly setClearColor = (): void => undefined;
  /** Where it draws: on the page, or on a picture of its own. */
  readonly setRenderTarget = (): void => undefined;
  clearDepth(): void {
    this.fresh = true;
  }
  compile(): Set<Material> {
    return new Set();
  }
  dispose(): void {
    this.gone = true;
  }
  forceContextLoss(): void {
    this.lost = true;
  }

  render(scene: Scene, camera: Camera): void {
    if (this.gone) throw new Error("drawn after it was let go");
    if (!this.fresh && !this.autoClear) throw new Error("drawn behind what is there already");
    this.fresh = false;
    scene.updateMatrixWorld();
    if (!camera.parent) camera.updateMatrixWorld();
    const seen = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const drawn: Picture["drawn"] = [];
    if (scene.environment) this.hold("textures", scene.environment);
    scene.traverseVisible((node) => {
      if (!(node instanceof Mesh || node instanceof Points)) return;
      if (node.frustumCulled && !seen.intersectsObject(node)) return;
      if (node instanceof InstancedMesh && !node.count) return;
      const { geometry, material } = node as Mesh<BufferGeometry, Material>;
      this.hold("shapes", geometry);
      this.hold("materials", material);
      const { uniforms = {} } = material as ShaderMaterial;
      for (const value of [...Object.values(material), ...Object.values(uniforms).map((one) => one.value)]) if (value instanceof Texture) this.hold("textures", value);
      for (const [name, { value }] of Object.entries(uniforms)) if (!numbersOf(value).every(Number.isFinite)) this.wrong.push(name);
      if (!node.matrixWorld.elements.every(Number.isFinite)) this.wrong.push(node.name || node.type);
      drawn.push({ node, at: node.matrixWorld.clone() });
      this.info.render.calls++;
      this.info.render.triangles += (geometry.index?.count ?? geometry.getAttribute("position").count) / 3;
    });
    this.pictures.push({ scene, camera, drawn });
  }

  hold<K extends "shapes" | "materials" | "textures">(kind: K, one: BufferGeometry | Material | Texture): void {
    const held = this.held[kind] as Set<unknown>;
    if (held.has(one)) return;
    held.add(one);
    const letGo = () => {
      held.delete(one);
      (one as Texture).removeEventListener("dispose", letGo);
      this.count();
    };
    (one as Texture).addEventListener("dispose", letGo);
    this.count();
  }
  private count(): void {
    Object.assign(this.info.memory, { geometries: this.held.shapes.size, textures: this.held.textures.size });
  }
}

export const renderers: Renderer[] = [];

/** Makes the pictures that the hull reflects: here only counted, each until it is let go. */
export class Reflections {
  static made = 0;
  static held = 0;
  static gone = 0;
  private readonly renderer: Renderer;

  constructor(renderer: Renderer) {
    this.renderer = renderer;
  }
  fromScene(scene: Scene): { texture: Texture; dispose: () => void } {
    Reflections.made++;
    Reflections.held++;
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      this.renderer.hold("shapes", node.geometry);
      this.renderer.hold("materials", node.material as Material);
    });
    const texture = new Texture();
    return {
      texture,
      dispose: () => {
        Reflections.held--;
        texture.dispose();
      },
    };
  }
  dispose(): void {
    Reflections.gone++;
  }
}
