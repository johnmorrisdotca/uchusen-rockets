export interface Footprint {
  width: number;
  depth: number;
  height: number;
  back: boolean;
}

export function layout(items: readonly Footprint[], spinning = false) {
  const height = Math.max(1, ...items.map((item) => item.height));
  const cells = items.map((item) => Math.hypot(item.width, item.depth));
  const front = items.map((_, i) => i).filter((i) => !items[i].back);
  const back = items.map((_, i) => i).filter((i) => items[i].back).sort((a, b) => items[b].width - items[a].width);
  const longest = items[back[0]]?.width ?? 0;
  const gap = Math.max(height * 0.15, longest * 0.1);
  const spots = items.map(() => ({ x: 0, z: 0 }));
  let x = -(front.reduce((sum, i) => sum + cells[i], 0) + (front.length - 1) * gap) / 2;
  for (const i of front) {
    spots[i].x = x + cells[i] / 2;
    x += cells[i] + gap;
  }

  let depth = 0;
  for (const i of back) {
    const span = spinning ? cells[i] : items[i].depth;
    if (depth) depth += Math.max(longest * 0.035, items[i].height * 0.85);
    spots[i].z = depth + span / 2;
    depth += span;
  }
  if (back.length && front.length) {
    const reach = Math.max(...front.map((i) => cells[i])) / 2;
    depth += reach + Math.max(longest * 0.32, height * 0.55);
    for (const i of front) spots[i].z = depth;
  }
  let radius = 0;
  for (const [i, spot] of spots.entries()) {
    spot.z -= depth / 2;
    radius = Math.max(radius, Math.hypot(spot.x, spot.z) + cells[i] / 2);
  }
  const yaw = !back.length ? 0 : items.length === 1 ? 0.86 : back.length === 1 ? 0.58 : 0.34;
  const elevation = !back.length ? 0.08 : items.length === 1 ? 0.48 : 0.64;
  return { spots, height, radius, yaw, elevation, items };
}

export function fitScale(width: number, height: number, frame: ReturnType<typeof layout>, yaw: number, elevation: number, spin: number) {
  if (!frame.items.length) return { unit: 1, x: 0, y: 0 };
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const across = Math.abs(Math.cos(yaw - spin));
  const along = Math.abs(Math.sin(yaw - spin));
  const up = Math.cos(elevation);
  const down = Math.sin(elevation);
  let left = Infinity;
  let right = -Infinity;
  let bottom = Infinity;
  let top = -Infinity;
  for (const [i, { x, z }] of frame.spots.entries()) {
    const item = frame.items[i];
    const cx = x * cos - z * sin;
    const base = -(x * sin + z * cos) * down;
    // Extreme corners of the rotated box along the camera's right and up axes.
    const half = (item.width * across + item.depth * along) / 2;
    const rise = (item.width * along + item.depth * across) * down / 2;
    left = Math.min(left, cx - half);
    right = Math.max(right, cx + half);
    bottom = Math.min(bottom, base - rise);
    top = Math.max(top, base + rise + item.height * up);
  }
  const unit = Math.min(width / Math.max(0.01, right - left), height / Math.max(0.01, top - bottom));
  return { unit, x: (left + right) / 2, y: (bottom + top) / 2 };
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type Point = [x: number, y: number];

/** The smallest convex outline round the points: a model's silhouette from the corners of its box. */
export function hull(points: readonly Point[]): Point[] {
  const sorted = points.toSorted(([ax, ay], [bx, by]) => ax - bx || ay - by);
  const turn = ([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const point of list) {
      while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], point) <= 0) out.pop();
      out.push(point);
    }
    return out.slice(0, -1);
  };
  return sorted.length < 3 ? sorted : [...half(sorted), ...half(sorted.toReversed())];
}

/** Whether a rectangle, grown by `margin`, touches a convex outline. */
export function covers(rect: Rect, outline: readonly Point[], margin = 0) {
  const corners: Point[] = [[rect.x - margin, rect.y - margin], [rect.x + rect.width + margin, rect.y - margin], [rect.x + rect.width + margin, rect.y + rect.height + margin], [rect.x - margin, rect.y + rect.height + margin]];
  const axes: Point[] = [[1, 0], [0, 1], ...outline.map(([x, y], i): Point => {
    const [nx, ny] = outline[(i + 1) % outline.length];
    return [y - ny, nx - x];
  })];
  return axes.every(([ax, ay]) => {
    const on = (list: readonly Point[]) => list.map(([x, y]) => x * ax + y * ay);
    const one = on(corners);
    const two = on(outline);
    return Math.max(...one) > Math.min(...two) && Math.max(...two) > Math.min(...one);
  });
}

/**
 * A place for a name that covers no model and no other name: beside its own model if there is room, otherwise farther off with a line back to it.
 * `ceiling` is where the space for names begins. Nothing is returned when there is no room.
 */
export function placeLabel(used: Rect[], models: readonly (readonly Point[])[], own: readonly Point[], width: number, height: number, ceiling: number, w: number, h: number) {
  const xs = own.map(([x]) => x);
  const ys = own.map(([, y]) => y);
  const [left, right, top, foot] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const [cx, cy] = [(left + right) / 2, (top + foot) / 2];
  if (right < 0 || left > width || top > height || foot < ceiling || w > width) return;
  const edges = own.map((a, i): [Point, Point] => [a, own[(i + 1) % own.length]]);
  // under or over the middle, then under or over any stretch of a long slanting outline, then farther off
  const spots: Point[] = [[cx - w / 2, foot + 4], [cx - w / 2, top - h - 4]];
  for (const t of [0.5, 0.25, 0.75]) {
    for (const [[ax, ay], [bx, by]] of edges) {
      const [x, y] = [ax + (bx - ax) * t, ay + (by - ay) * t];
      if (Math.abs(bx - ax) > w) spots.push([x - w / 2, y + 4 + (Math.abs(by - ay) * w) / Math.abs(bx - ax) / 2], [x - w / 2, y - h - 4 - (Math.abs(by - ay) * w) / Math.abs(bx - ax) / 2]);
    }
  }
  for (const d of [0, 14, 30, 50, 76, 108]) {
    const below = foot + 4 + d;
    const above = top - h - 4 - d;
    spots.push([cx - w / 2, below], [cx - w / 2, above], [right + 6 + d, cy - h / 2], [left - w - 6 - d, cy - h / 2]);
    if (d) spots.push([cx, below], [cx - w, below], [cx, above], [cx - w, above]);
  }
  for (const [px, py] of spots) {
    const rect = { x: Math.max(0, Math.min(width - w, px)), y: py, width: w, height: h };
    if (rect.y < ceiling || rect.y + h > height) continue;
    if (used.some((box) => rect.x < box.x + box.width + 4 && rect.x + w + 4 > box.x && rect.y < box.y + box.height + 4 && rect.y + h + 4 > box.y)) continue;
    if (models.some((outline) => covers(rect, outline, 1))) continue;
    used.push(rect);
    if (covers(rect, own, 9)) return { ...rect, lead: undefined };
    // the line runs back to the nearest place on the model's outline
    const [mx, my] = [rect.x + w / 2, rect.y + h / 2];
    let [tx, ty] = [cx, cy];
    for (const [[ax, ay], [bx, by]] of edges) {
      const t = Math.max(0, Math.min(1, ((mx - ax) * (bx - ax) + (my - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
      const [x, y] = [ax + (bx - ax) * t, ay + (by - ay) * t];
      if (Math.hypot(x - mx, y - my) < Math.hypot(tx - mx, ty - my)) [tx, ty] = [x, y];
    }
    const lead: [number, number, number, number] = [Math.max(rect.x, Math.min(rect.x + w, tx)), Math.max(rect.y, Math.min(rect.y + h, ty)), tx, ty];
    return { ...rect, lead };
  }
}
