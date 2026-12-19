// Port of botany/crown.ls. Shared TreeGen crown primitives. A template
// grows along local +Z. Plant2 chooses the site and dispatches by origin
// before building the mesh.
import * as s from './patch.js';
import * as m from './mesh.js';
import * as v from '../lambda/scene/camera.js';
import { add, mul } from '../lambda/core.js';

const UNIT = { height: 1.0, ratio: 1.0, lean: 0.0, young: false };
const GOLD = m.linear('#f3ae46');
const quant = (pt) => pt.map(Math.fround);

export function body(center, dir, basis, r, h, col, cols, rows, cone) {
  const points = [];
  for (let j = 0; j <= rows; j++) {
    const a = Math.PI * ((j + 0.016) / (rows + 0.032) - 0.5), z = Math.sin(a);
    const base = add(center, mul(dir, z * h * (cone ? 1.0 : 1 - 0.19 * z ** 10)));
    for (let i = 0; i <= cols; i++) {
      const theta = (2 * Math.PI * i) / cols;
      const lobe = cone ? 1 - 0.29 * z + 0.061 * Math.cos(theta * 6 + 14 * a) : 1 - 0.089 * z + 0.026 * Math.cos(5 * theta) * z * z;
      const pos = add(base, mul(m.direction(basis, theta), r * Math.cos(a) * lobe));
      const shade = mul(col, 0.74 + (0.4 * j) / rows);
      const tint = cone ? shade : s.mix(shade, GOLD, 0.16 * (1 - z) * (0.5 + 0.5 * Math.cos(theta * 3 + Math.sin(theta * 17))));
      points.push(s.vertex(UNIT, pos, tint, 3, i / cols, j / rows));
    }
  }
  return m.surface(points, rows, cols);
}
export function pome(item, col, small = false) {
  const basis = m.around(item.dir);
  const root = add(item.base, mul(item.dir, item.size * 0.2));
  const l = item.size, d = item.dir, green = item.green;
  const core = add(item.base, mul(d, 0.56 * l));
  const sepals = [];
  for (let i = 0; i <= 4; i++)
    sepals.push(s.blade(UNIT, add(root, mul(d, 0.063 * l)), d, m.direction(basis, (i * 2 * Math.PI) / 5),
      l * 0.16, l * 0.029, l * 0.018, -l * 0.017, green, small ? { rows: 2, cols: 2 } : {}));
  return m.merge([
    s.tube(UNIT, item.base, root, 0.018 * l, 0.012 * l, green),
    body(core, d, basis, l * 0.41, l * 0.39, col, small ? 14 : 28, small ? 9 : 18, false),
    s.bead(UNIT, add(core, mul(d, l * 0.311)), d, l * 0.061, l * 0.021, m.linear('#74462e'), small ? 4 : 7, small ? 2 : 4),
    s.tube(UNIT, root, core, 0.016 * l, 0.01 * l, green),
    ...sepals,
  ]);
}

export const unit_shoot = (p) => ({ base: m.ZERO, dir: [0.0, 0.0, 1.0], size: 1.0, green: m.linear(p.leaf), tint: [1.0, 1.0, 1.0], phase: 0.0 });
export function template(b) {
  const points = [];
  for (let i = 0; i < Math.trunc(b.positions.length / 3); i++) {
    const k = 3 * i;
    points.push({ p: quant(b.positions.slice(k, k + 3)), n: quant(b.normals.slice(k, k + 3)), c: quant(b.colors.slice(k, k + 3)) });
  }
  return { indices: b.indices, uvs: b.uvs, points };
}
const transform = (q, x, y, z) => add(add(mul(x, q[0]), mul(y, q[1])), mul(z, q[2]));
export function place(b, item) {
  const side = m.rotate(item.side, item.dir, item.phase);
  const axis = v.cross(item.dir, side);
  return {
    indices: b.indices,
    uvs: b.uvs,
    positions: b.points.flatMap((q) => add(mul(transform(q.p, side, axis, item.dir), item.size), item.base)),
    normals: b.points.flatMap((q) => transform(q.n, side, axis, item.dir)),
    colors: b.points.flatMap((q) => mul(q.c, item.tint)),
  };
}
