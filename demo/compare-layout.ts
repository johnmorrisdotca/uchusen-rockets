export interface Footprint {
  width: number;
  depth: number;
  height: number;
  back: boolean;
  /** A ship that flies: it has no ground, and is looked down on. */
  space?: boolean;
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
  // on a ground the camera stays low, so that the sky is behind what stands there
  const space = items.some((item) => item.space);
  const yaw = !back.length ? 0 : items.length === 1 ? (space ? 0.86 : 0.5) : back.length === 1 && space ? 0.58 : 0.34;
  const elevation = !back.length ? 0.08 : !space ? 0.22 : items.length === 1 ? 0.48 : 0.64;
  return { spots, height, radius, yaw, elevation, items };
}

export function fitScale(width: number, height: number, frame: ReturnType<typeof layout>, yaw: number, elevation: number, spin: number) {
  if (!frame.items.length) return { unit: 1, x: 0, y: 0, rise: 0 };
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
  return { unit, x: (left + right) / 2, y: (bottom + top) / 2, rise: top - bottom };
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

export interface Name extends Rect {
  /** Where the name is from the middle of its model, to be handed back so that a turning view keeps it there. */
  held: Point;
  lead?: [number, number, number, number];
}

const boundsOf = (outline: readonly Point[]) => {
  const xs = outline.map(([x]) => x);
  const ys = outline.map(([, y]) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), foot: Math.max(...ys) };
};

const edgesOf = (outline: readonly Point[]) => outline.map((a, i): [Point, Point] => [a, outline[(i + 1) % outline.length]]);

const cornersOf = ({ x, y, width, height }: Rect): Point[] => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];

/** Where the outline reaches along one axis, within a band of the other. */
function reach(outline: readonly Point[], along: 0 | 1, from: number, to: number) {
  const across = along === 0 ? 1 : 0;
  const found: number[] = [];
  for (const [a, b] of edgesOf(outline)) {
    if (a[across] >= from && a[across] <= to) found.push(a[along]);
    for (const at of [from, to]) {
      const t = (at - a[across]) / (b[across] - a[across]);
      if (t >= 0 && t <= 1) found.push(a[along] + (b[along] - a[along]) * t);
    }
  }
  return found.length ? [Math.min(...found), Math.max(...found)] : undefined;
}

/** Whether a line passes over a convex shape. */
function crosses([x1, y1, x2, y2]: readonly number[], shape: readonly Point[]) {
  const side = (ax: number, ay: number, bx: number, by: number, px: number, py: number) => Math.sign((bx - ax) * (py - ay) - (by - ay) * (px - ax));
  let inside = 0;
  for (const [[ax, ay], [bx, by]] of edgesOf(shape)) {
    inside += side(ax, ay, bx, by, x1, y1);
    if (side(ax, ay, bx, by, x1, y1) * side(ax, ay, bx, by, x2, y2) < 0 && side(x1, y1, x2, y2, ax, ay) * side(x1, y1, x2, y2, bx, by) < 0) return true;
  }
  return Math.abs(inside) === shape.length;
}

/** The point of an outline nearest to a place, and how far off it is. */
function nearest(outline: readonly Point[], x: number, y: number) {
  let best: [number, number, number] = [outline[0][0], outline[0][1], Infinity];
  for (const [[ax, ay], [bx, by]] of edgesOf(outline)) {
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
    const [px, py] = [ax + (bx - ax) * t, ay + (by - ay) * t];
    const d = Math.hypot(px - x, py - y);
    if (d < best[2]) best = [px, py, d];
  }
  return best;
}

/** What crossing something costs a place, and what leaving a name out costs: each more than any distance in a frame. */
const CROSSED = 10_000;
const LEFT_OUT = 1_000_000;

/** Places beside a model: under or over any stretch of it, or off either end. */
function places(own: readonly Point[], width: number, w: number, h: number) {
  const { left, right, top, foot } = boundsOf(own);
  const list: { x: number; y: number; cost: number }[] = [];
  for (const d of [2, 14, 28, 46, 70, 100]) {
    for (const s of [0.5, 0.35, 0.65, 0.2, 0.8, 0.05, 0.95]) {
      const x = Math.max(0, Math.min(width - w, left + (right - left) * s - w / 2));
      const [over, under] = reach(own, 1, x, x + w) ?? [top, foot];
      const cost = d + Math.abs(s - 0.5) * 24;
      list.push({ x, y: under + d, cost }, { x, y: over - h - d, cost });
    }
    for (const end of [right, left]) {
      const tip = reach(own, 1, end - 4, end + 4) ?? [top, foot];
      for (const k of [0, -0.6, 0.6, -1.3, 1.3]) {
        const y = (tip[0] + tip[1]) / 2 - h / 2 + k * h;
        const [from, to] = reach(own, 0, y, y + h) ?? [left, right];
        // at the edge of the frame the name is drawn in, as long as that keeps it off the model
        list.push({ x: Math.max(0, Math.min(width - w, end === right ? to + d : from - w - d)), y, cost: d + 6 + Math.abs(k) * 10 });
      }
    }
  }
  return list;
}

/**
 * A place for every name that covers no model and no other name: beside its own model, or farther off with a line back to it.
 * A line ends on the model itself, on its `spine` (the middle of its length), and keeps off other models and names wherever there is such a place.
 * A name stays where it was from its model, and moves no farther than it must: while the view is `turning` it does not move at all as long
 * as neither it nor its line comes to cross anything. For two seconds after a move, even a crossing line can wait. `ceiling` is where the space for names begins.
 * In a narrow frame a name that would be far from its model is left out, as is one that finds no room.
 */
export function placeLabels(models: readonly (readonly Point[])[], spines: readonly (readonly [Point, Point])[], sizes: readonly { w: number; h: number }[], held: readonly (Point | undefined)[], width: number, height: number, ceiling: number, turning = false, now = 0, movedAt: readonly number[] = []): (Name | undefined)[] {
  const bounds = models.map(boundsOf);
  const recent = models.map((_, i) => turning && now - (movedAt[i] ?? -Infinity) < 2_000);
  const farthest = width < 500 ? height / 6 : Infinity;
  const touches = (rect: Rect, i: number, margin: number) => {
    const b = bounds[i];
    return rect.x - margin < b.right && rect.x + rect.width + margin > b.left && rect.y - margin < b.foot && rect.y + rect.height + margin > b.top && covers(rect, models[i], margin);
  };
  const middles = spines.map(([[ax, ay], [bx, by]]): Point => [(ax + bx) / 2, (ay + by) / 2]);
  const candidates = models.map((own, i) => {
    const { left, right, top, foot } = bounds[i];
    const { w, h } = sizes[i];
    if (right < 0 || left > width || top > height || foot < ceiling || w > width) return [];
    const list = places(own, width, w, h);
    const was = held[i];
    if (was) {
      const [x, y] = [middles[i][0] + was[0] - w / 2, middles[i][1] + was[1] - h / 2];
      for (const spot of list) spot.cost += Math.hypot(spot.x - x, spot.y - y);
      list.push({ x, y, cost: 0 });
      for (const step of [3, 7, 14, 24, 36, 50]) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) list.push({ x: x + dx * step, y: y + dy * step, cost: step });
    }
    return list.sort((a, b) => a.cost - b.cost);
  });
  const kept = (i: number) => (turning && held[i] ? [{ x: middles[i][0] + held[i][0] - sizes[i].w / 2, y: middles[i][1] + held[i][1] - sizes[i].h / 2, cost: 0 }] : []);
  const elsewhere: { x: number; y: number; cost: number }[][] = [];
  // every place in the frame that is off all the models, nearest first
  const anywhere = (i: number) => {
    if (elsewhere[i]) return elsewhere[i];
    const { w, h } = sizes[i];
    const was = held[i];
    const list: { x: number; y: number; cost: number }[] = [];
    for (let y = ceiling; y + h <= height; y += 14) {
      for (let x = 0; x + w <= width; x += 14) {
        if (models.some((_, j) => touches({ x, y, width: w, height: h }, j, 1))) continue;
        list.push({ x, y, cost: nearest(spines[i], x + w / 2, y + h / 2)[2] + (was ? Math.hypot(x + w / 2 - middles[i][0] - was[0], y + h / 2 - middles[i][1] - was[1]) : 0) });
      }
    }
    elsewhere[i] = list.sort((a, b) => a.cost - b.cost);
    return elsewhere[i];
  };
  const fill = (order: number[]) => {
    const out: (Name | undefined)[] = models.map(() => undefined);
    const used: Name[] = [];
    let total = 0;
    // Give the names still in their two seconds first claim on their places.
    for (const i of order.toSorted((a, b) => Number(recent[b]) - Number(recent[a]))) {
      const { w, h } = sizes[i];
      let best: Name | undefined;
      let least = Infinity;
      // the places come nearest first, and a place only costs more than its distance, so the search can stop early
      const tried = (spots: Iterable<{ x: number; y: number; cost: number }>) => {
        for (const spot of spots) {
          if (spot.cost >= least) break;
          const rect = { x: spot.x, y: spot.y, width: w, height: h };
          if (rect.x < 0 || rect.x + w > width || rect.y < ceiling || rect.y + h > height) continue;
          if (used.some((box) => rect.x < box.x + box.width + 4 && rect.x + w + 4 > box.x && rect.y < box.y + box.height + 4 && rect.y + h + 4 > box.y)) continue;
          if (models.some((_, j) => touches(rect, j, 1))) continue;
          let cost = spot.cost;
          let lead: Name["lead"];
          const [mx, my] = [rect.x + w / 2, rect.y + h / 2];
          const [tx, ty, off] = nearest(spines[i], mx, my);
          // beside its model and near its middle line, a name needs no line
          if (!touches(rect, i, 9) || off > Math.hypot(w, h) / 2 + 16) {
            lead = [Math.max(rect.x, Math.min(rect.x + w, tx)), Math.max(rect.y, Math.min(rect.y + h, ty)), tx, ty];
            const long = Math.hypot(tx - lead[0], ty - lead[1]);
            if (long > farthest && !(recent[i] && spot.cost === 0)) continue;
            cost += long * 2;
            cost += CROSSED * models.filter((outline, j) => j !== i && crosses(lead!, outline)).length;
            cost += CROSSED * used.filter((box) => crosses(lead!, cornersOf(box))).length;
          } else {
            // a name with no line has to read as this model's, so none other may be nearer
            const mine = nearest(models[i], mx, my)[2];
            if (models.some((outline, j) => j !== i && nearest(outline, mx, my)[2] < mine)) cost += 60;
          }
          cost += CROSSED * used.filter((box) => box.lead && crosses(box.lead, cornersOf(rect))).length;
          if (cost < least) {
            least = cost;
            best = { ...rect, held: [mx - middles[i][0], my - middles[i][1]], lead };
          }
        }
      };
      if (candidates[i].length) tried(kept(i));
      const locked = recent[i] && best !== undefined;
      // a place that has come to cross something is given up for one that does not
      if (!locked && least >= CROSSED) tried(candidates[i]);
      // with nothing clean beside the model, anywhere in the frame will do
      if (!locked && least >= CROSSED && candidates[i].length) tried(anywhere(i));
      if (best) used.push(best);
      out[i] = best;
      total += best ? least : LEFT_OUT;
    }
    return { out, total };
  };
  // the first time, try each model first and keep the tidiest
  let order = models.map((_, i) => i);
  let best = fill(order);
  // names that have places are only shuffled when something crosses or one is left out
  const turns = held.some(Boolean) && best.total < CROSSED ? 0 : order.length * 2 - 1;
  for (let turn = 1; turn <= turns && !(turn > models.length && best.total < CROSSED); turn++) {
    order = turn === models.length ? order.toReversed() : [...order.slice(-1), ...order.slice(0, -1)];
    const next = fill(order);
    if (next.total < best.total) best = next;
  }
  return best.out;
}
