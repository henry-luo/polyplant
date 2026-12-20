// Port of plant/kitchen_harvest.ls. Vegetative organs remain Plant geometry.
// Unlike a seed pod, a swollen taproot, leaf base or lateral bud never
// replaces a flower.
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as b from '../flora/florist_bloom.js';
import { add, sub, mul, min } from '../lambda/core.js';

const TURN = 2.39996323;
const ROOTS = {
  turnip: [60, 109], parsnip: [34, 254], daikon: [42, 371], celeriac: [65, 113],
  garlic: [32, 52], shallot: [21, 66], sweet: [29, 169], cassava: [42, 368],
};
const rooted = (f) => Object.hasOwn(ROOTS, f);
function root(f) {
  const r = ROOTS[f][0], l = ROOTS[f][1];
  const bulb = ['garlic', 'shallot'].includes(f);
  const colour = f === 'sweet' ? [0.69, 0.28, 0.19] : f === 'cassava' ? [0.44, 0.29, 0.17]
    : f === 'shallot' ? [0.61, 0.18, 0.12] : f === 'celeriac' ? [0.71, 0.59, 0.39]
    : f === 'parsnip' ? [0.91, 0.81, 0.62] : [0.96, 0.93, 0.84];
  const points = [];
  for (let i = 0; i <= 34; i++)
    for (let j = 0; j <= 31; j++) {
      const t = i / 34, a = (g.TAU * j) / 32;
      const arc = Math.sin(3.14159 * t), ribs = Math.cos(9 * a + 0.31 * t);
      const rad = f === 'turnip' ? (t < 0.78 ? Math.sin(t * 3.99) ** 0.54 : 0.074 * (1 - t))
        : f === 'daikon' ? arc ** 0.34 * (1 - 0.56 * t ** 3)
        : f === 'parsnip' ? (1 - t) ** 1.37 * (1 - 0.73 * Math.exp(-t * 32))
        : bulb ? arc ** 0.44 * (0.57 + 0.84 * t) * (1 + 0.081 * ribs)
        : arc ** 0.68 * (1 + 0.048 * Math.cos(19 * t + a));
      const scar = Math.sin(62 * t + 2 * a), noise = g.random(i * 32 + j);
      const width = r * (rad + 0.008) * (1 + 0.028 * scar + (f === 'celeriac' ? 0.095 * noise : 0.024 * ribs));
      const x = bulb ? 0 : 0.053 * l * t * t * Math.sin(5 * t);
      const tip = f === 'turnip' ? [0.52, 0.22, 0.46] : f === 'daikon' ? [0.63, 0.76, 0.42] : colour;
      const rgb = p.mix(tip, colour, min(1.0, t * 3.1));
      points.push(g.vertex(add(g.radial(a, width, -l * t), [x, 0, 0]), b.paint(mul(rgb, 0.91 + 0.047 * scar + 0.085 * noise))));
    }
  const parts = [g.grid(34, 32, true, points)];
  const n = bulb ? 22 : f === 'celeriac' ? 33 : 9;
  for (let i = 0; i <= n - 1; i++) {
    const a = i * TURN, t = bulb ? 0.98 : 0.27 + 0.58 * g.random(i);
    const start = g.radial(a, r * 0.11, -t * l), w = bulb ? 8 : 0.83 * r;
    const end = add(start, g.radial(a, w + 17, -15 - 34 * g.random(i + 389)));
    parts.push(g.stalk([start, add(start, g.radial(a, w, -6)), add(mul(add(start, end), 0.5), g.radial(a, w * 0.36, -1)), end],
      [1.47, 0.83, 0.49, 0.09], 4, [0.66, 0.49, 0.27], p.CREAM));
  }
  return g.merge(parts);
}
export function storage(s, bases) {
  const f = s.form;
  if (rooted(f)) {
    const tuber = ['sweet', 'cassava'].includes(f);
    return [p.group('root-' + f, root(f), tuber
      ? [0, 1, 2, 3, 4, 5].map((i) => {
        const k = i + s.seed;
        return p.scaled(p.ZERO, i * TURN, 0.59 + 0.61 * g.random(k), 0.72 + 0.36 * g.random(k + 7));
      })
      : bases.map((pt) => g.pose(pt, 0.0)))];
  }
  if (f === 'kohlrabi') return [p.single('stem-swelling', b.oval([0, 84, 0], 73, 68, [0.64, 0.76, 0.37], 26))];
  if (f === 'fennel')
    return [p.single('stem-sheaths', g.merge([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => b.oval(g.radial(i * TURN, 29, 55), 25, 66, [0.78, 0.86, 0.58], 14))))];
  return [];
}
// Compact side heads along a sprout stalk and the immature terminal
// inflorescences of broccoli and cauliflower use nested leaf/floret scales.
export function sprouts(s, points) {
  const parts = [b.oval(p.ZERO, 18, 21, mul(s.green, 1.31), 12)];
  for (let i = 0; i <= 6; i++) parts.push(b.blade([0, -17, 0], i * TURN, 45, 32, 0.55, 0.72, s.rib, s.green, 0.47, 0.29, 9));
  const ball = g.merge(parts);
  const poses = [];
  for (let i = 1; i <= points.length - 3; i++) {
    const a = i * TURN + s.seed * 0.092 + 0.25 * g.random(s.seed + 41 * i);
    poses.push(p.scaled(add(points[i], g.radial(a, 27, 18)), a, -0.63, 0.86 + 0.25 * g.random(i)));
  }
  return p.group('leaf-sprouts', ball, poses);
}
export function curd(s, at) {
  const cream = s.form === 'cauliflower';
  const green = cream ? [0.98, 0.94, 0.79] : [0.19, 0.37, 0.224];
  const n = cream ? 33 : 56;
  const parts = [b.oval([0, 12, 0], 22, 18, green, 10)];
  for (let j = 0; j <= n - 1; j++) {
    const a = j * TURN, t = Math.sqrt(j / n), r = cream ? 6.91 : 4.14;
    parts.push(b.oval(g.radial(a, 22 * t, 16 + 12 * Math.sqrt(1 - t * t)), r, r * 1.25, mul(green, 0.91 + 0.13 * g.random(j)), 5));
  }
  const crown = g.merge(parts);
  const poses = [];
  for (let i = 0; i <= 27; i++) {
    const a = TURN * i, u = Math.sqrt(i / 28);
    poses.push(p.scaled(add(at, g.radial(a, 87 * u, 57 - 46 * u * u)), a, -u, 0.85 + 0.29 * g.random(i)));
  }
  return [p.single('stem-curd', g.merge(poses.map((pose) => g.stalk([sub(at, [0, 34, 0]), pose.slice(12, 15)], [11, 15], 6, s.rib, green)))),
    p.group('head-curd', crown, poses)];
}
export function spears(s) {
  const parts = [g.stalk([[0, 0, 0], [0, 177, 2], [0, 232, 5], [0, 253, 5]], [9, 7, 5, 1], 12, s.rib, s.green)];
  for (let i = 0; i <= 22; i++) {
    const a = i * TURN, u = i / 23, at = g.radial(a, 6, 55 + 183 * (1 - (1 - u) ** 3));
    parts.push(b.blade(at, a, 17, 12, 1.43, 0.21, s.green, [0.4, 0.25, 0.31], 0.79, 0.22, 7));
  }
  const spear = g.merge(parts);
  const poses = [];
  for (let i = 0; i <= s.branches - 1; i++) {
    const a = i * TURN;
    poses.push(p.scaled(g.radial(a, 29 + 21 * g.random(i), 0), a, -0.082, 0.53 + 0.57 * g.random(i + 5)));
  }
  return p.group('stem-spears', spear, poses);
}
