// What the reader's hands do to the view of one picture: a drag, two fingers, the wheel and the keys. They are the moves that the family's view bar knows, for a picture that has no bar.
import type { Reader } from "./cameras.ts";
import { RAD } from "./place.ts";

export interface Hands {
  reader: () => Reader;
  /** Dots of the picture for one radian from its middle, as it is zoomed now. */
  focal: () => number;
  look: (reader: Partial<Reader>) => void;
  /** Turns the view back to its craft. */
  centre: () => void;
  /** Whether a view bar has the picture in its hands. A picture without this stands inside another: what is done to it goes no further. */
  barred?: () => boolean;
  /** Whether the flight is over. Then the wheel moves the page again, and a pinch still brings the picture nearer. */
  over?: () => boolean;
}

/** One press of a zoom button makes everything so many times larger. */
export const ZOOM_STEP = 1.4;
const between = (low: number, value: number, high: number): number => Math.max(low, Math.min(high, value));
export const zoomBy = (zoom: number, times: number): number => between(0.4, zoom * times, 20);

export function bindHands(node: HTMLElement, { reader, focal, look, centre, barred, over }: Hands): void {
  const fingers = new Map<number, { x: number; y: number }>();
  /** What a drag with one pointer does. */
  let drag: "turn" | "move" | "roll" = "turn";
  const middle = () => {
    const [a, b = a] = [...fingers.values()] as [{ x: number; y: number }, { x: number; y: number }?];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  /** Moves the picture by so many dots. */
  const move = (x: number, y: number, from = reader()): Partial<Reader> => ({ pan: from.pan - x / focal() / RAD, nod: between(-179, from.nod + y / focal() / RAD, 179) });
  const own = (event: Event): boolean => Boolean((event.target as Element | null)?.closest?.(event.type === "keydown" ? "select" : "button, select"));
  const on = (names: string, run: (event: never) => void): void => {
    for (const name of names.split(" "))
      node.addEventListener(name, (event) => {
        if (!barred) event.stopPropagation();
        if (!own(event) && !barred?.()) run(event as never);
      }, { passive: false });
  };

  on("pointerdown", (event: PointerEvent) => {
    if (event.button > 2) return;
    node.focus({ preventScroll: true });
    node.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    drag = event.shiftKey ? "roll" : event.button || event.ctrlKey || event.metaKey ? "move" : "turn";
  });
  on("pointermove", (event: PointerEvent) => {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    const before = middle();
    [finger.x, finger.y] = [event.clientX, event.clientY];
    const after = middle();
    const [x, y, from] = [after.x - before.x, after.y - before.y, reader()];
    const { left, top, width, height } = node.getBoundingClientRect();
    if (fingers.size > 1) {
      // what is between the fingers stays between them
      const zoom = zoomBy(from.zoom, after.apart / (before.apart || 1));
      const held = 1 - from.zoom / zoom;
      look({ ...move(x - (after.x - left - width / 2) * held, y - (after.y - top - height / 2) * held, from), zoom });
    } else if (drag === "move") look(move(x, y, from));
    else if (drag === "roll") look({ roll: from.roll + (x / width) * 180 });
    else look({ yaw: from.yaw + (x / width) * 180, tilt: between(-89, from.tilt - (y / height) * 60, 89) });
  });
  on("pointerup pointercancel", (event: PointerEvent) => {
    fingers.delete(event.pointerId);
    // the finger that stays goes on moving the picture
    if (fingers.size) drag = "move";
  });
  on("wheel", (event: WheelEvent) => {
    if (over?.() && !event.ctrlKey) return;
    event.preventDefault();
    const dots = (delta: number, line: number): number => delta * [1, line, 800][event.deltaMode]!;
    if (event.shiftKey) look(move(-dots(event.deltaY + event.deltaX, 16), 0));
    else if (event.deltaY) look({ zoom: zoomBy(reader().zoom, event.ctrlKey ? Math.exp(-dots(event.deltaY, 5) * 0.01) : between(0.5, Math.exp(-dots(event.deltaY, 33) * 0.002), 2)) });
  });
  // a trackpad's pinch in Safari; on its touch screens the fingers have done it already
  let size = 1;
  on("gesturestart gesturechange gestureend", (event: Event & { scale: number }) => {
    event.preventDefault();
    if (event.type === "gesturechange" && !fingers.size) look({ zoom: zoomBy(reader().zoom, event.scale / size) });
    size = event.type === "gesturechange" ? event.scale : 1;
  });
  on("dblclick", () => look(reader().zoom > 1.05 ? { zoom: 1, pan: 0, nod: 0 } : { zoom: 2 }));
  on("contextmenu mousedown", (event: MouseEvent) => {
    if (event.type === "contextmenu" || event.button === 1) event.preventDefault();
  });
  on("keydown", (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { yaw, tilt, roll, zoom } = reader();
    const aside = (way: number): Partial<Reader> => (event.shiftKey ? { roll: roll + 15 * way } : { yaw: yaw + 15 * way });
    const moves: Record<string, () => Partial<Reader>> = {
      ArrowLeft: () => aside(-1),
      ArrowRight: () => aside(1),
      ArrowUp: () => ({ tilt: Math.min(89, tilt + 5) }),
      ArrowDown: () => ({ tilt: Math.max(-89, tilt - 5) }),
      "+": () => ({ zoom: zoomBy(zoom, 1.25) }),
      "=": () => ({ zoom: zoomBy(zoom, 1.25) }),
      "-": () => ({ zoom: zoomBy(zoom, 1 / 1.25) }),
      _: () => ({ zoom: zoomBy(zoom, 1 / 1.25) }),
    };
    if (event.key === "0" || event.key === "Home") centre();
    else if (moves[event.key]) look(moves[event.key]!());
    else return;
    event.preventDefault();
  });
}
