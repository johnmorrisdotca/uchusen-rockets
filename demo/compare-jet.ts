// Metres aft of the nose, up and out from the centre line. Sizes and profile from src/build/jet.ts (D6-58326-1, sections 2.2.1 and 2.3.1).
import { BoxGeometry, type BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Shape, SphereGeometry, Vector2 } from "three";

export function jet() {
  const plane = new Group();
  const white = new MeshStandardMaterial({ color: "#f5f6fa" });
  const wing = new MeshStandardMaterial({ color: "#bcc7d4" });
  const blue = new MeshStandardMaterial({ color: "#3969a2" });
  const dark = new MeshStandardMaterial({ color: "#202b38" });
  function part(shape: BufferGeometry, paint: MeshStandardMaterial, x: number, y: number, z: number) {
    const mesh = new Mesh(shape, paint);
    mesh.position.set(x, y, z);
    plane.add(mesh);
    return mesh;
  }
  function panel(points: number[][], thickness: number) {
    const outline = new Shape(points.map(([x, y]) => new Vector2(x, y)));
    return new ExtrudeGeometry(outline, { depth: thickness, bevelEnabled: false }).translate(0, 0, -thickness / 2);
  }

  const profile = [[0, 0], [0.45, 1.25], [1.5, 2.2], [3.5, 2.85], [7, 3.25], [49, 3.25], [55, 2.65], [62, 1.65], [68.65, 0.24], [68.65, 0]];
  const body = new LatheGeometry(profile.map(([x, r]) => new Vector2(r, x)), 48).rotateZ(-Math.PI / 2);
  const vertices = body.getAttribute("position");
  for (let i = 0; i < vertices.count; i++) vertices.setY(i, vertices.getY(i) + Math.max(0, vertices.getX(i) - 49) * 0.132);
  body.computeVertexNormals();
  part(body, white, 0, 5.95, 0);
  part(new SphereGeometry(1, 32, 16), white, 16, 7.2, 0).scale.set(14.8, 3.03, 2.82);
  part(new SphereGeometry(1, 24, 10), dark, 4.65, 8.52, 0).scale.set(1.36, 0.42, 1.78);
  part(panel([[48, 8.6], [54.5, 10.9], [65.9, 19.4], [70.67, 19.4], [66.9, 8.5]], 0.58), white, 0, 0, 0);

  for (const side of [-1, 1]) {
    for (let i = 1; i < 7; i++) {
      const [x, radius] = profile[i];
      const [end, next] = profile[i + 1];
      const stripe = part(new BoxGeometry(Math.hypot(end - x, next - radius), 0.68, 0.065), blue, (x + end) / 2, 5.95, side * (radius + next) / 2);
      stripe.rotation.y = -side * Math.atan2(next - radius, end - x);
    }
    const blade = panel([[20, 2], [46.5, 32.22], [50.6, 32.22], [38.2, 12], [36.6, 2]], 0.62).rotateX(side * Math.PI / 2);
    const points = blade.getAttribute("position");
    for (let i = 0; i < points.count; i++) points.setY(i, points.getY(i) + Math.abs(points.getZ(i)) * 0.048);
    blade.computeVertexNormals();
    part(blade, wing, 0, 4.1, 0);
    part(panel([[55, 0], [65.5, 11.085], [68, 11.085], [64, 0]], 0.45), white, 0, 8, 0).rotation.x = side * Math.PI / 2;
    for (const [x, y, out] of [[23.01, 2.25, 11.68], [32.16, 2.95, 21]]) {
      const z = side * out;
      part(new CylinderGeometry(1.42, 1.12, 4.8, 24), white, x + 2.4, y, z).rotation.z = Math.PI / 2;
      part(new CylinderGeometry(1.18, 1.18, 0.08, 24), dark, x, y, z).rotation.z = Math.PI / 2;
      part(panel([[x + 1, y + 1], [x + 5, y + 2.65], [x + 8, y + 2], [x + 4, y + 0.7]], 0.55), wing, 0, 0, z);
    }
  }
  for (const z of [0, -1.9, 1.9, -5.5, 5.5]) {
    const x = z === 0 ? 7.75 : Math.abs(z) < 2 ? 34.9 : 31.8;
    part(new CylinderGeometry(0.21, 0.21, 3.8, 12), wing, x, 2.5, z);
    for (const offset of z === 0 ? [0] : [-0.73, 0.73]) part(new CylinderGeometry(0.62, 0.62, 1, 16), dark, x + offset, 0.62, z).rotation.x = Math.PI / 2;
  }
  plane.rotation.y = (23 * Math.PI) / 180;
  return plane;
}
