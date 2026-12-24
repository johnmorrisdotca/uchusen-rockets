// Parts of a model that turn, with no draw of their own: one mesh, and beside it a node at each hinge that its corners follow (a glTF skin whose corners each follow one node whole). The scene turns the nodes; what they are is in their extras.
import type { Document, mat4, Node, Primitive, Scene } from "@gltf-transform/core";

export interface Hinge {
  /** The moving group's name in this package's own shapes, and that with a number: the order there. */
  group: string;
  id: string;
  /** In the part's own metres. */
  pivot: readonly [number, number, number];
  axis: readonly [number, number, number];
  /** The least and the most it turns, in degrees. */
  range: readonly [number, number];
  /** The angle it is drawn at, when that is not 0. */
  rest?: number;
  /** A second axis, for a fin that folds and also steers round its own shaft. */
  shaft?: readonly [number, number, number];
}

/** A telescope: a node at its foot whose shape is one metre long, up its own Y; it reaches for `tip`, a point of the hinge `strut` names. */
export interface Strut {
  strut: string;
  pivot: readonly [number, number, number];
  tip: readonly [number, number, number];
}

/** Gives a part's mesh the nodes its corners follow: the first stands still, the others are the hinges, in order. */
export function hinged(doc: Document, holder: Node, scene: Scene, turns: readonly (Hinge | Strut)[]): void {
  const buffer = doc.getRoot().listBuffers()[0] ?? doc.createBuffer();
  const still = doc.createNode("still");
  const nodes = turns.map((turn) => {
    const { pivot } = turn;
    if ("strut" in turn) {
      // it stands reaching for its tip already, for a viewer that turns nothing
      const [x, y, z] = [0, 1, 2].map((k) => turn.tip[k] - pivot[k]);
      const long = Math.hypot(x, y, z);
      const q = [z / long, 0, -x / long, 1 + y / long];
      const size = Math.hypot(...q);
      return doc.createNode(`${turn.strut}-strut`).setTranslation([...pivot]).setRotation([q[0] / size, 0, q[2] / size, q[3] / size]).setScale([1, long, 1]).setExtras({ strut: turn.strut, tip: [...turn.tip] });
    }
    const { group, id, axis, range, rest, shaft } = turn;
    return doc.createNode(id).setTranslation([...pivot]).setExtras({ id, group, axis: [...axis], range: [...range], ...(rest ? { rest } : {}), ...(shaft ? { shaft: [...shaft] } : {}) });
  });
  const skin = doc.createSkin(holder.getName()).setSkeleton(still);
  const inverse: number[] = [];
  for (const [i, node] of [still, ...nodes].entries()) {
    scene.addChild(node);
    skin.addJoint(node);
    const turn = i ? turns[i - 1] : undefined;
    const [x, y, z] = turn && !("strut" in turn) ? turn.pivot : [0, 0, 0];
    inverse.push(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1);
  }
  skin.setInverseBindMatrices(doc.createAccessor().setType("MAT4").setArray(new Float32Array(inverse)).setBuffer(buffer));
  holder.setSkin(skin);
}

/** Which node each corner follows: 0 stands still, 1 is the first hinge. */
export function follow(doc: Document, primitive: Primitive, bones: readonly number[]): void {
  const buffer = doc.getRoot().listBuffers()[0] ?? doc.createBuffer();
  const four = (of: (bone: number) => number) => Uint8Array.from(bones.flatMap((bone) => [of(bone), 0, 0, 0]));
  primitive
    .setAttribute("JOINTS_0", doc.createAccessor().setType("VEC4").setArray(four((bone) => bone)).setBuffer(buffer))
    .setAttribute("WEIGHTS_0", doc.createAccessor().setType("VEC4").setNormalized(true).setArray(four(() => 255)).setBuffer(buffer));
}

/** Every corner of a model as it is drawn, [x, y, z] after [x, y, z], each where its node or the hinge it follows puts it. */
export function cornersOf(doc: Document): number[] {
  const out: number[] = [];
  const [point, joint] = [[0, 0, 0], [0, 0, 0, 0]];
  for (const node of doc.getRoot().listNodes()) {
    const skin = node.getSkin();
    const inverse = skin?.getInverseBindMatrices();
    const hinges = skin?.listJoints().map((one, i) => ({ world: one.getWorldMatrix(), bind: inverse?.getElement(i, new Array(16).fill(0)) as mat4 }));
    const own = node.getWorldMatrix();
    const put = (m: readonly number[], [x, y, z]: readonly number[]) => [0, 1, 2].map((c) => m[c] * x + m[4 + c] * y + m[8 + c] * z + m[12 + c]);
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const positions = primitive.getAttribute("POSITION");
      const follows = primitive.getAttribute("JOINTS_0");
      for (let i = 0; i < (positions?.getCount() ?? 0); i++) {
        positions?.getElement(i, point);
        const hinge = hinges?.[follows?.getElement(i, joint)[0] ?? 0];
        out.push(...(hinge ? put(hinge.world, put(hinge.bind, point)) : put(own, point)));
      }
    }
  }
  return out;
}
