// Port of the vines of plant2/tropical.ls: TreeGen nature/canopy.js.
// PolyPlant ports the climbing rose. The other canopy forms (split and
// heart leaves, rosettes) are not ported.
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flower from '../flora/tropical.js';
import { add, sub, mul, raise, error } from '../lambda/core.js';

export const FORMS = ['banana', 'ear', 'bromeliad', 'vase', 'caladium', 'croton', 'taro',
  'split', 'prayer', 'ti', 'pandanus', 'peace', 'waterLettuce', 'ivy', 'grape', 'wisteria', 'climbingRose', 'pothos', 'liana'];
const HEIGHT = { pandanus: 0.56, ti: 0.64, croton: 0.83 };

function node(p, path, a, acc, i) {
  const t = i / 24, pt = path(t);
  const dir = a + i * 2.93, k = acc.k;
  const size = p.w * (1.27 + b.draw(p, k));
  const tip = add(add(pt, mul(m.radial(dir), size * 0.43)), mul(m.UP, size * 0.19));
  const stem = b.stem(p, pt, tip, 0.0018, 0.001, p.base, { cols: 4 });
  const pair = ['wisteria', 'liana'].includes(p.f), pothos = p.f === 'pothos';
  const z = k + (pair ? 8 : pothos ? 3 : 2);
  let leaves;
  if (pair) {
    const end = sub(add(tip, mul(m.radial(dir), size * 1.72)), mul(m.UP, size * 0.37));
    leaves = [b.stem(p, tip, end, 0.002, 0.001, p.base)];
    for (let q = 0; q <= 6; q++)
      leaves.push(b.blade(p, k + 1 + q, b.mix(tip, end, q / 7), dir + (q % 2 === 1 ? -1 : 1), size * 0.66, -size * 0.23,
        p.w * 0.29, p.base, { cols: 2, rows: 5, fine: q % 3 === 0 }));
  } else {
    leaves = [b.blade(p, z - 1, tip, dir, size, -size * 0.84, p.w, pothos ? b.mix(p.base, p.accent, b.draw(p, k + 1) * 0.63) : p.base, {
      flare: -0.54, power: 0.54, ripple: 0.12, rows: 16,
      edge: (u, x) => (['ivy', 'grape'].includes(p.f) ? 0.82 + 0.21 * Math.cos(14 * u + 0.38 * x) : 1.0),
    })];
  }
  const head = t > 0.42 && i % 6 === 0 ? flower.raceme(p, z, tip) : { k: z, parts: [] };
  return { k: head.k, parts: [...acc.parts, stem, ...leaves, ...head.parts] };
}
function vine(p, acc, i) {
  const a = p.phase + i * m.TURN;
  const h = i === 0 ? 1.0 : 0.68 + 0.32 * b.draw(p, acc.k);
  const path = (t) => [(i - (p.n - 1) * 0.5) * 0.068 + 0.077 * Math.sin(9 * t + a) + 0.035 * Math.cos(16 * t + 3 * a),
    t * h, 0.077 * Math.cos(7 * t + a) + 0.021 * Math.sin(23 * t - a)];
  const main = b.sweep(p, path, (t) => (p.f === 'liana' ? 0.014 : 0.006) * (1 - 0.73 * t), m.linear('#735037'), { rows: 38, minRows: 12 });
  let axis = { k: acc.k + (i === 0 ? 0 : 1), parts: [main] };
  for (let j = 1; j <= 23; j++) axis = node(p, path, a, axis, j);
  return { k: axis.k, parts: [...acc.parts, ...axis.parts] };
}
export function grow(settings) {
  const f = settings.m.form;
  const p = {
    ...settings, f, n: settings.m.count, w: settings.m.width, h: HEIGHT[f] ?? 0.0,
    screw: f === 'pandanus', croton: f === 'croton', rosette: ['vase', 'bromeliad', 'waterLettuce'].includes(f),
    heart: ['ear', 'taro', 'caladium'].includes(f),
  };
  if (!['ivy', 'grape', 'wisteria', 'climbingRose', 'pothos', 'liana'].includes(f)) raise(error(`Plant2 canopy form ${f} is not ported to PolyPlant`));
  let acc = { k: 1, parts: [] };
  for (let i = 0; i <= p.n - 1; i++) acc = vine(p, acc, i);
  return acc.parts;
}
