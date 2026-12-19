// Port of home_flora/amazon_grape.ls. Pourouma cecropiifolia. Paired
// lateral sprays carry short pedicels. Local +Y runs down the hanging
// panicle. Units are mature fruit diameters.
import * as g from './geometry.js';
import * as m from '../botany/mesh.js';
import * as life from '../botany/reproduction.js';
import * as crop from './tree_crop.js';
import { add, mul, pow } from '../lambda/core.js';

const STEM = [0.19, 0.25, 0.033];
const TURN = 2.39996323;

function drupe(s, q, phase, coarse) {
  const n = coarse ? 4 : s.detail === 'closeup' ? 11 : 8;
  const w = coarse ? 6 : s.detail === 'closeup' ? 14 : 10;
  const t = life.progress(s);
  // Neighbouring drupes colour at different rates on the same branch.
  const ripe = Math.min(1.0, Math.max(0.0, 2.8 * t - 0.48 - phase));
  const berry = add(mul([0.46, 0.62, 0.086], 1 - ripe), mul(q.color, ripe));
  const c = pow(add(mul(berry, 1 - 0.81 * life.dry(s)), mul([0.29, 0.14, 0.067], 0.81 * life.dry(s))), 2.2);
  const size = life.scale(s);
  const pts = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= w - 1; j++) {
    const a = (-g.TAU * j) / w;
    const u = 3.14159 * ((i + 0.024) / (n + 0.048) - 0.5), z = Math.sin(u);
    const r = 0.5 * Math.cos(u) * (1 + 0.079 * z + 0.014 * Math.cos(5 * a));
    const tint = 0.95 + 0.12 * Math.sin(2 * a + z) + 0.19 * g.random(i * 22 + j);
    const wax = 0.024 * (1 - z * z) * (0.22 + ripe);
    pts.push(g.vertex(mul(g.radial(a, r, 0.55 * (1 + z) - 0.035 * z ** 9), size), add(mul(c, tint), mul([0.81, 0.78, 1.0], wax))));
  }
  const skin = g.grid(n, w, true, pts);
  if (coarse) return skin;
  const collar = g.tube([m.ZERO, mul(m.UP, size * 0.06), mul(m.UP, size * 0.103)], [0.041, 0.152 * size, 0.192 * size], 8, mul(STEM, 0.74));
  const scar = g.tube([mul(m.UP, size * 1.047), mul(m.UP, size * 1.079)], [0.059 * size, 0.011 * size], 6, [0.097, 0.048, 0.02]);
  return m.merge([skin, collar, scar]);
}

export function panicle(s, q, bloom, coarse) {
  const fruit = life.progress(s) > 0;
  const types = fruit ? [0, 1, 2, 3, 4].map((j) => drupe(s, q, j * 0.25, coarse)) : [bloom];
  const branch = [];
  for (let j = 0; j <= 7; j++) { const t = j / 7; branch.push([0.44 * t * t, 9.9 * t, 0.19 * Math.sin(5 * t)]); }
  const radii = [];
  for (let i = 0; i <= 7; i++) radii.push(0.089 - 0.007 * i);
  const axis = g.tube(branch, radii, 6, STEM);
  const sprays = [];
  for (let j = 0; j <= 5; j++) {
    const a = j * TURN, joint = branch[j + 2];
    const end = add(joint, g.radial(a, 1.72 - 0.047 * j * j, 1.54 - 0.14 * j));
    sprays.push(g.tube([joint, end], [0.055, 0.029], 5, STEM));
    for (let i = 0; i <= 7; i++) {
      const k = j * 8 + i, theta = a + i * TURN, u = i / 7;
      const fork = add(end, g.radial(theta, 0.83 + 0.16 * Math.sin(k), 0.19 + 1.31 * u));
      const scale = fruit ? 0.88 + 0.15 * g.random(k) : 0.23;
      sprays.push(g.tube([end, fork], [0.033, 0.021], 4, STEM),
        crop.moved(types[fruit ? (i + 2 * j) % 5 : 0], fork, theta, -0.41, scale, 0.84 + 0.25 * g.random(61 + k)));
    }
  }
  return { ...m.merge([axis, ...sprays]), reach: 11.1, extent: 6.0 };
}
