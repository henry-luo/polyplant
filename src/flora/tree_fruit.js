// Port of home_flora/tree_fruit.ls: TreeGen tree-blooms.js fruitProfiles
// and plants/surfaces.js bead.
import * as m from '../botany/mesh.js';
import * as s from '../botany/patch.js';
import * as common from '../botany/crown.js';
import { add, mul, max } from '../lambda/core.js';

const UNIT = { height: 1.0, ratio: 1.0, lean: 0.0, young: false };
const PROFILES = {
  'Indian Gooseberry': ['gooseberry', 0.19, 0.178], 'Surinam Cherry': ['ribbed', 0.425, 0.343],
  'American Persimmon': ['persimmon', 0.389, 0.371], 'Pear Tree': ['pear', 0.303, 0.423],
  'Avocado Tree': ['avocado', 0.318, 0.448], 'Lemon Tree': ['lemon', 0.326, 0.446],
  'Peach Tree': ['peach', 0.37, 0.38], 'Almond Tree': ['almond', 0.218, 0.303],
  'Apricot Tree': ['apricot', 0.29, 0.302], 'Sweet Cherry Tree': ['cherry', 0.218, 0.229] };
export const known = (name) => PROFILES[name] != null;
function lobe(form, a, z) {
  if (form === 'gooseberry') return 1 + 0.049 * Math.cos(6 * a) * (1 - z * z);
  if (form === 'ribbed') return 1 + 0.14 * Math.cos(8 * a) - 0.11 * z * z;
  if (form === 'persimmon') return 1 + 0.042 * Math.cos(4 * a) - 0.09 * z;
  if (form === 'pear') return (1 + 0.36 * z - 0.109 * Math.cos(z * 4)) * (1 + 0.19 * z);
  if (form === 'avocado') return 1 + 0.19 * z;
  if (form === 'lemon') return 1 - 0.115 * z * z + 0.032 * Math.cos(9 * a);
  if (['peach', 'apricot'].includes(form)) return 1 - 0.126 * max(0.0, Math.cos(a)) ** 64;
  if (form === 'almond') return 0.87 + 0.1 * Math.cos(2 * a) - 0.16 * z * z;
  return 1.0;
}
function body(center, d, basis, r, h, col, cols, rows, form) {
  const points = [];
  for (let j = 0; j <= rows; j++) {
    const a = Math.PI * ((j + 0.016) / (rows + 0.032) - 0.5), z = Math.sin(a);
    const base = add(center, mul(d, z * h));
    for (let i = 0; i <= cols; i++) {
      const theta = 2 * Math.PI * i / cols;
      const pos = add(base, mul(m.direction(basis, theta), r * Math.cos(a) * lobe(form, theta, z)));
      points.push(s.vertex(UNIT, pos, mul(col, 0.74 + 0.4 * j / rows), 3, i / cols, j / rows));
    }
  }
  return m.surface(points, rows, cols);
}
export function mesh(p, item, col, small) {
  const profile = PROFILES[p.species] ?? null;
  const apple = p.shape === 'apple' || p.organ === 'fruit';
  if (profile == null && apple) return common.pome(item, col, small);
  const l = item.size, d = item.dir, basis = m.around(d), green = item.green;
  const start = add(item.base, mul(d, l * 0.2)), core = add(item.base, mul(d, 0.56 * l));
  const form = profile ?? ['citrus', 0.39, 0.39];
  return m.merge([s.tube(UNIT, item.base, start, 0.018 * l, 0.012 * l, green),
    ...(profile != null ? [s.tube(UNIT, start, core, 0.012 * l, 0.008 * l, green)] : []),
    body(core, d, basis, l * form[1], l * form[2], col, small ? 14 : 28, small ? 9 : 18, form[0]),
    s.bead(UNIT, add(core, mul(d, l * form[2] * 0.99)), d, l * 0.061, l * 0.021, m.linear('#74462e'), small ? 4 : 7, small ? 2 : 4),
    ...(apple ? [s.tube(UNIT, start, core, 0.016 * l, 0.01 * l, green)] : []),
    ...[0, 1, 2, 3, 4].map((i) => s.blade(UNIT, apple ? add(start, mul(d, 0.063 * l)) : start, d, m.direction(basis, i * 2 * Math.PI / 5),
      l * 0.16, l * 0.029, l * 0.018, -l * 0.017, green, small ? { rows: 2, cols: 2 } : {}))]);
}
