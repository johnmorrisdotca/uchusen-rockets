// Makes a shipped code-built model smaller and leaves what it draws as it was: in each primitive, vertices that are the same in every number become one, and triangles and vertices are put in the order that
// compresses best. No number is rounded again and nothing is added that a plain glTF loader would need. It reads only what src/build/glb.ts writes: each accessor on a buffer view of its own.
import { MeshoptEncoder } from "meshoptimizer";

const UINT = 5125;
const USHORT = 5123;
const LINES = 1;
const SIZE: Record<number, number> = { 5122: 2, [USHORT]: 2, [UINT]: 4 };
const PARTS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3 };

interface View {
  buffer: number;
  byteOffset: number;
  byteLength: number;
  target: number;
  byteStride?: number;
}

interface Accessor {
  bufferView: number;
  componentType: number;
  count: number;
  type: string;
}

interface Json {
  meshes: { primitives: { attributes: Record<string, number>; indices: number; mode?: number }[] }[];
  accessors: Accessor[];
  bufferViews: View[];
  buffers: { byteLength: number }[];
}

/** The same model, smaller. */
export async function slimGlb(bytes: Uint8Array): Promise<Uint8Array> {
  await MeshoptEncoder.ready;
  const jsonLength = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength))) as Json;
  const bin = bytes.subarray(28 + jsonLength);
  const views: View[] = [];
  const chunks: { at: number; data: Uint8Array }[] = [];
  let offset = 0;
  const put = (data: Uint8Array, was: View): number => {
    offset += (4 - (offset % 4)) % 4;
    chunks.push({ at: offset, data });
    views.push({ ...was, byteOffset: offset, byteLength: data.length });
    offset += data.length;
    return views.length - 1;
  };
  for (const primitive of json.meshes.flatMap((mesh) => mesh.primitives)) {
    const attributes = Object.values(primitive.attributes).map((at) => {
      const accessor = json.accessors[at];
      const view = json.bufferViews[accessor.bufferView];
      const stride = view.byteStride ?? SIZE[accessor.componentType] * PARTS[accessor.type];
      return { accessor, view, stride, data: bin.subarray(view.byteOffset, view.byteOffset + view.byteLength) };
    });
    const list = json.accessors[primitive.indices];
    const listView = json.bufferViews[list.bufferView];
    // a copy of its own, so that it starts where a number may start
    const raw = new Uint8Array(bin.subarray(listView.byteOffset, listView.byteOffset + listView.byteLength)).buffer;
    const indices = Uint32Array.from(list.componentType === UINT ? new Uint32Array(raw, 0, list.count) : new Uint16Array(raw, 0, list.count));

    // one vertex for each set of numbers: `kept` holds where each was first
    const known = new Map<string, number>();
    let kept: number[] = [];
    const welded = Array.from({ length: attributes[0].accessor.count }, (_, i) => {
      const key = attributes.map(({ data, stride }) => String.fromCharCode(...data.subarray(i * stride, (i + 1) * stride))).join("");
      let at = known.get(key);
      if (at === undefined) {
        at = kept.push(i) - 1;
        known.set(key, at);
      }
      return at;
    });
    for (const [i, index] of indices.entries()) indices[i] = welded[index];

    // the order: meshoptimizer's for triangles, first use for lines; a vertex nothing points at is left out
    const next: number[] = [];
    if (primitive.mode !== LINES) {
      const [moved, count] = MeshoptEncoder.reorderMesh(indices, true, true);
      next.length = count;
      for (const [from, to] of moved.entries()) if (to !== 0xffffffff) next[to] = kept[from];
    } else {
      const seen = new Map<number, number>();
      for (const [i, index] of indices.entries()) {
        let at = seen.get(index);
        if (at === undefined) {
          at = next.push(kept[index]) - 1;
          seen.set(index, at);
        }
        indices[i] = at;
      }
    }
    kept = next;

    for (const { accessor, view, stride, data } of attributes) {
      const out = new Uint8Array(kept.length * stride);
      for (const [to, from] of kept.entries()) out.set(data.subarray(from * stride, (from + 1) * stride), to * stride);
      accessor.bufferView = put(out, view);
      accessor.count = kept.length;
    }
    const wide = kept.length >= 65535;
    list.bufferView = put(new Uint8Array((wide ? indices : Uint16Array.from(indices)).buffer), listView);
    list.componentType = wide ? UINT : USHORT;
  }
  json.bufferViews = views;
  json.buffers = [{ byteLength: offset }];

  const text = new TextEncoder().encode(JSON.stringify(json));
  const jsonPad = (4 - (text.length % 4)) % 4;
  const binLength = offset + ((4 - (offset % 4)) % 4);
  const out = new Uint8Array(28 + text.length + jsonPad + binLength);
  const header = new DataView(out.buffer);
  for (const [i, v] of [0x46546c67, 2, out.length, text.length + jsonPad, 0x4e4f534a].entries()) header.setUint32(i * 4, v, true);
  out.set(text, 20);
  out.fill(0x20, 20 + text.length, 20 + text.length + jsonPad);
  header.setUint32(20 + text.length + jsonPad, binLength, true);
  header.setUint32(24 + text.length + jsonPad, 0x004e4942, true);
  for (const { at, data } of chunks) out.set(data, 28 + text.length + jsonPad + at);
  return out;
}
