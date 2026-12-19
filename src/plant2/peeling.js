// Port of plant2/peeling.ls: TreeGen peeling.js. Open strips hang from
// actual trunk vertices. Append their grids after all limbs to preserve
// the numbering of shoot supports.
import * as rng from '../botany/random.js';
import * as m from '../botany/mesh.js';
import { add, sub, mul } from '../lambda/core.js';

function strip(p, trunk, i, paper, fibre) {
  const seed = p.seed + 80731, shag = p.barkType === 'shaggy';
  const k = i * (paper ? 6 : 5), next = k + (paper ? 3 : 2);
  const t = p.barkTransition < 1 ? p.barkTransition * (0.5 + 0.54 * rng.draw(seed, k)) : 0.19 + 0.56 * rng.draw(seed, k);
  const row = Math.min(trunk.rows - 1, Math.max(2, Math.trunc(Math.floor(t * trunk.rows + 0.5))));
  const cols = paper ? 5 : fibre ? 1 : 3;
  const side = Math.trunc(Math.floor(rng.draw(seed, k + 1) * (trunk.sides - cols)));
  const rows = paper ? 10 : 7;
  const roll = paper ? 3.6 + 1.72 * rng.draw(seed, k + 2) : shag ? 1.35 : 0.47;
  const length = Math.min(Math.min(p.height * 0.21, p.height * t * 0.86), p.radius * (0.6 + rng.draw(seed, next)) *
    (paper ? 0.59 : shag ? 1.9 : fibre ? 2.2 : 3.75));
  const width = (fibre ? 0.19 : paper ? 0.89 : 0.66) * (0.69 + 0.3 * rng.draw(seed, next + 1));
  const c = mul([1.16, 0.95, 0.73], 0.72 + rng.draw(seed, next + 2) * 0.55);
  const stride = trunk.sides + 1, base = row * stride + side;
  const axis = m.unit(sub(trunk.pts[base + stride].p, trunk.pts[base - stride].p));
  const a = trunk.pts[base];
  const pts = [];
  for (let j = 0; j <= rows; j++)
    for (let s = 0; s <= cols; s++) {
      const b = trunk.pts[base + s];
      const z = (j / rows) * (0.93 + 0.07 * Math.sin(s * 5.3 + i)), angle = z * roll;
      const w = width * (1 - z * (0.23 + 0.1 * Math.sin(j * 4 + i))), n = m.unit(add(a.n, mul(sub(b.n, a.n), w)));
      const pt = add(add(add(a.p, mul(sub(b.p, a.p), w)), mul(axis, (-length * Math.sin(angle)) / roll)),
        mul(n, p.peelLift * length * (((1 - Math.cos(angle)) / roll) * (shag ? 0.45 : 1.0) + 0.09 * z + 0.042 * z * Math.sin((Math.PI * s) / cols))));
      pts.push(m.vertex([pt[0], Math.max(0.001, pt[1]), pt[2]], m.unit(add(mul(n, Math.cos(angle)), mul(axis, Math.sin(angle)))), c,
        a.uv[0] + w * (b.uv[0] - a.uv[0]), a.uv[1] - (length * z) / p.barkScale));
    }
  return { rows, sides: cols, level: 4, parent: 0, fraction: row / trunk.rows, extra: 0, pts };
}
export function grow(p, trunk) {
  const paper = ['paper', 'scroll'].includes(p.barkType), fibre = ['stringybark', 'fibrous'].includes(p.barkType);
  const development = p.barkDevelopment != null ? p.barkDevelopment : 1.0;
  const n = Math.trunc(Math.floor(p.peelAmount * (fibre ? 112 : paper ? 54 : 34) * (p.close ? 1.0 : 0.57) * development + 0.5));
  if (n === 0 || p.peelLift === 0 || trunk.rows < 10 || !(paper || fibre || ['shaggy', 'ribbon'].includes(p.barkType))) return [];
  return Array.from({ length: n }, (_, i) => strip(p, trunk, i, paper, fibre));
}
