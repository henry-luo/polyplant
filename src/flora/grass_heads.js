// Port of home_flora/grass_heads.ls. Grass inflorescences in the host's
// unit-height frame. The stalk supplies a tip and tangent, so a plume stays
// joined even on a bending reed.
import * as m from '../botany/mesh.js';
import * as s from '../botany/patch.js';
import * as plumes from './plumes.js';
import { add, sub, mul, neg, or, range } from '../lambda/core.js';

// Paired, fingered and comb-shaped heads bear grains along separate arms.
function fingers(p, k, root, axis, basis, c) {
  const f = p.f, comb = f === 'comb', paired = ['twin', 'paired'].includes(f);
  const n = paired ? 2 : f === 'turkeyFoot' ? 3 : p.s.spikelets;
  const size = or(p.s.length, 0.15);
  const ribs = p.close ? 14 : 10;
  const out = comb ? [s.tube(p, root, add(root, mul(axis, 0.055)), 0.002, 0.001, c, 4)] : [];
  for (let i = 0; i <= n - 1; i++) {
    const base = comb ? add(root, mul(axis, i * 0.055)) : root;
    const dir = comb ? basis.u : m.direction(basis, i * 2 * Math.PI / n);
    const run = comb ? 1.0 : paired ? 0.26 : f === 'spokes' ? 0.86 : 0.48;
    const end = add(base, mul(add(mul(dir, run), mul(axis, Math.sqrt(1 - run * run))), size * s.vary(p, k + i)));
    const path = s.curve(base, end, size * 0.09, comb ? neg(axis) : dir);
    for (let j = 1; j <= ribs; j++) {
      const a = s.point(path, (j - 1) / ribs), b = s.point(path, j / ribs);
      const edge = comb ? axis : mul(dir, j % 2 === 0 ? 1 : -1);
      const tip = add(add(b, mul(edge, comb ? 0.032 : 0.012)), mul(sub(b, a), 1.3));
      out.push(s.tube(p, a, b, 0.002, 0.0015, mul(c, 0.76), 4), s.tube(p, b, tip, 0.004, 0.0006, c, 4),
        ...(paired ? [s.tube(p, tip, add(tip, mul(sub(tip, b), 1.6)), 0.001, 0.00015, mul(c, 1.22), 3)] : []));
    }
  }
  return out;
}
// Pendant spikelets, awns and panicle branches on a curved central axis.
function branch(p, k, q, dir, axis, reach, c) {
  const f = p.f;
  if (['oats', 'pendant', 'pennant'].includes(f)) {
    const size = f === 'oats' ? 0.054 : f === 'pendant' ? 0.032 : 0.022;
    const end = sub(add(q, mul(dir, reach)), mul(m.UP, size));
    const width = size * (f === 'pendant' ? 0.51 : 0.31);
    return [s.tube(p, q, end, 0.0016, 0.0009, mul(c, 0.74), 4),
      ...range(0, 5).map((j) => {
        const t = j / 6, node = sub(end, mul(m.UP, t * size));
        const step = add(mul(dir, (j % 2 === 0 ? width : -width) * (1 - t)), mul(m.UP, -0.38 * size));
        return s.tube(p, node, add(node, step), 0.16 * size, 0.028 * size, mul(c, 0.7 + 0.62 * t), 5);
      })];
  }
  if (['rye', 'trident', 'whip', 'brome', 'awn', 'rice'].includes(f)) {
    const tip = add(q, mul(add(mul(dir, 0.41), mul(axis, f === 'whip' ? -0.46 : f === 'rye' ? 0.16 : 0.69)), reach));
    const ax = f === 'whip' ? neg(axis) : axis;
    return [s.tube(p, q, tip, f === 'brome' ? 0.006 : 0.0035, 0.001, c, 4),
      ...(f === 'rice' ? [s.bead(p, tip, axis, 0.004, 0.009, c, 5, 3)] : []),
      ...range(0, f === 'trident' ? 2 : 0).map((i) =>
        s.tube(p, tip, add(tip, mul(add(ax, mul(dir, 0.32 + 0.55 * i)), f === 'rice' ? 0.021 : reach)), 0.0013, 0.00014, mul(c, 1.25), 3))];
  }
  const drop = ['waterfall', 'millet'].includes(f), mist = ['mist', 'spray'].includes(f);
  const hair = ['feather', 'needleFan', 'waterfall', 'silk', 'fan', 'tassel'].includes(f);
  const tuft = ['flocks', 'crest', 'tassel'].includes(f);
  const step = add(mul(dir, reach), mul(axis, reach * (drop ? -0.76 : mist ? 0.38 : 0.89)));
  const n = tuft ? 6 : mist ? 3 : 4;
  const h = hair ? 0.061 : mist ? 0.009 : 0.021;
  return [s.tube(p, q, add(q, step), 0.0017, 0.00067, mul(c, 0.78), 3),
    ...range(1, n).map((i) => {
      const node = add(q, mul(step, tuft ? 1.0 : i / n));
      const rise = h * s.vary(p, k + i, 0.62) * (drop ? -1 : 1);
      const ray = add(m.radial(i * m.TURN, h * 0.23, rise), mul(dir, hair ? reach * 0.32 : 0.0));
      return s.tube(p, node, add(node, ray), mist ? 0.0025 : 0.0032, 0.00031, c, 4);
    })];
}
export function grow(p, k, base, axis, c) {
  const f = p.f, frame = m.around(axis);
  const spin = Math.PI * s.vary(p, k + 999, 1.6);
  const basis = { u: m.direction(frame, spin), v: m.direction(frame, spin + Math.PI / 2) };
  const n = Math.trunc(or(p.s.spikelets, plumes.count(f)));
  const plume = ['reed', 'plume', 'natal'].includes(f), brush = ['brush', 'spike', 'buffel', 'sevan', 'bunny', 'flameBlade'].includes(f);
  const arch = f === 'reed' ? 0.51 : or(p.s.arch, 0.16);
  const length = f === 'plume' ? 0.26 : ['buffel', 'sevan'].includes(f) ? p.s.length : brush ? 0.132 : 0.197;
  const tip = add(add(base, mul(axis, length * (1 - 0.81 * arch))), mul(basis.u, length * arch));
  const path = s.curve(base, tip, length * arch * 0.29, axis);
  if (['comb', 'spokes', 'twin', 'paired', 'turkeyFoot'].includes(f)) return fingers(p, k, base, axis, basis, c);
  if (f === 'tumble') return range(0, n - 1).map((i) => {
    const z = 2 * (i + 0.5) / n - 1;
    const d = add(mul(m.direction(basis, i * m.TURN), Math.sqrt(1 - z * z)), mul(axis, z));
    return s.tube(p, base, add(base, mul(d, 0.087 * s.vary(p, k + i))), 0.004, 0.00037, c, 4);
  });
  const out = [...s.stem(p, path, 0.0027, 0.00085, mul(c, 0.78), 8)];
  for (let i = 0; i <= n - 1; i++) {
    const t = (i + 0.4) / n, j = k + 10 * i;
    const q = s.point(path, t), d = ['crest', 'pennant'].includes(f) ? basis.u : m.direction(basis, m.TURN * i);
    const tone = mul(c, (0.78 + 0.32 * t) * s.vary(p, j, 0.48));
    const size = s.vary(p, j + 1, 0.63);
    if (brush || plume) {
      const width = plume ? 0.048 : f === 'bunny' ? p.s.length : f === 'brush' ? 0.031 : f === 'buffel' ? 0.019 : 0.011;
      const spread = width * size * (plume ? 1 - t * t : Math.sin(t * Math.PI) ** 0.6);
      const rise = f === 'reed' ? 0.072 * (1 - 0.84 * t) : f === 'plume' ? 0.082 : 0.028;
      const ray = add(add(mul(d, spread), mul(axis, rise)), mul(basis.u, f === 'reed' ? 0.04 * t : 0.0));
      const radius = plume || f === 'bunny' ? 0.006 : 0.0038;
      out.push(s.tube(p, q, add(q, ray), radius, 0.0004, tone, 4));
      if (!['sevan', 'spike'].includes(f))
        for (let b = 1; b <= (plume ? 3 : 1); b++) {
          const node = add(q, mul(ray, 0.23 * b)), end = add(add(node, mul(ray, 0.52)), mul(m.direction(basis, b * m.TURN), 0.009));
          out.push(s.tube(p, node, end, radius * 0.42, 0.00014, mul(tone, 1.19), 3));
        }
    } else {
      const span = or(p.s.length, ['mist', 'millet', 'weeping', 'fan', 'rice'].includes(f) ? 0.112 : f === 'fine' ? 0.033 : 0.065);
      out.push(...branch(p, j, q, d, axis, span * size * (1 - 0.57 * t), tone));
    }
  }
  return out;
}
