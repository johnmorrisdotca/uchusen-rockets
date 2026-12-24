// Puts a found model's faces in order when its own normals cannot be trusted: some of these files store a surface twice, once for each side, or turn neighbouring triangles opposite ways, which shows as a patchwork of light and dark once a surface shines.

const at = (positions: ArrayLike<number>, v: number) => `${positions[v * 3].toFixed(4)},${positions[v * 3 + 1].toFixed(4)},${positions[v * 3 + 2].toFixed(4)}`;

/** Which triangles of a flat list of corners to keep: the first of those that stand in the very same place, and none that has no area. */
export function onceEach(positions: ArrayLike<number>): number[] {
  const seen = new Set<string>();
  const keep: number[] = [];
  for (let f = 0; f < positions.length / 9; f++) {
    const corners = [0, 1, 2].map((k) => at(positions, f * 3 + k)).sort();
    if (corners[0] === corners[1] || corners[1] === corners[2]) continue;
    const key = corners.join(" ");
    if (seen.has(key)) continue;
    seen.add(key);
    keep.push(f);
  }
  return keep;
}

/**
 * Turns every triangle the way its neighbours face, outwards where the piece is closed, and gives each corner the mean normal of the faces round it that lie within `crease` degrees of its own.
 * @returns A corner for each index: the vertex it came from and its normal.
 */
export function faceNormals(positions: ArrayLike<number>, indices: Uint32Array, crease = 40): { from: number[]; normals: number[] } {
  const faces = indices.length / 3;
  const place = new Map<string, number>();
  const spot = Array.from(indices, (v) => {
    const key = at(positions, v);
    if (!place.has(key)) place.set(key, place.size);
    return place.get(key) as number;
  });
  const edges = new Map<string, number[]>();
  const edge = (f: number, k: number) => [spot[f * 3 + k], spot[f * 3 + ((k + 1) % 3)]] as const;
  for (let f = 0; f < faces; f++)
    for (let k = 0; k < 3; k++) {
      const key = [...edge(f, k)].sort((a, b) => a - b).join();
      edges.set(key, [...(edges.get(key) ?? []), f]);
    }
  const turned = new Int8Array(faces);
  const normalOf = (f: number) => {
    const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((d) => positions[indices[f * 3 + k] * 3 + d]));
    const u = b.map((v, d) => v - a[d]);
    const w = c.map((v, d) => v - a[d]);
    return { n: [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], middle: a.map((v, d) => (v + b[d] + c[d]) / 3) };
  };
  const raw = Array.from({ length: faces }, (_, f) => normalOf(f));
  for (let first = 0; first < faces; first++) {
    if (turned[first]) continue;
    turned[first] = 1;
    const piece = [first];
    for (const f of piece)
      for (let k = 0; k < 3; k++) {
        const [a, b] = edge(f, k);
        const beside = edges.get([a, b].sort((x, y) => x - y).join()) as number[];
        if (beside.length !== 2) continue;
        const g = beside[0] === f ? beside[1] : beside[0];
        if (turned[g]) continue;
        const same = [0, 1, 2].some((j) => edge(g, j)[0] === a && edge(g, j)[1] === b);
        turned[g] = (same ? -turned[f] : turned[f]) as 1 | -1;
        piece.push(g);
      }
    // a piece faces away from its own middle
    const centre = [0, 1, 2].map((d) => piece.reduce((sum, f) => sum + raw[f].middle[d], 0) / piece.length);
    const out = piece.reduce((sum, f) => sum + turned[f] * raw[f].n.reduce((s, v, d) => s + v * (raw[f].middle[d] - centre[d]), 0), 0);
    if (out < 0) for (const f of piece) turned[f] = -turned[f];
  }
  const round = new Map<number, number[]>();
  spot.forEach((s, i) => {
    if (!round.has(s)) round.set(s, []);
    round.get(s)?.push(Math.floor(i / 3));
  });
  const least = Math.cos((crease * Math.PI) / 180);
  const long = raw.map(({ n }) => Math.hypot(...n) || 1);
  const from: number[] = [];
  const normals: number[] = [];
  for (let f = 0; f < faces; f++)
    for (const k of turned[f] > 0 ? [0, 1, 2] : [0, 2, 1]) {
      const sum = [0, 0, 0];
      for (const g of round.get(spot[f * 3 + k]) as number[]) {
        const cos = (raw[f].n[0] * raw[g].n[0] + raw[f].n[1] * raw[g].n[1] + raw[f].n[2] * raw[g].n[2]) / (long[f] * long[g]);
        if (Math.abs(cos) >= least) for (let d = 0; d < 3; d++) sum[d] += raw[g].n[d] * Math.sign(cos) * turned[f];
      }
      const l = Math.hypot(...sum) || 1;
      from.push(indices[f * 3 + k]);
      normals.push(...sum.map((v) => v / l));
    }
  return { from, normals };
}
