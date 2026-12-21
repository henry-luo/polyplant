// Port of flora/andean_orchids.ls: TreeGen nature/ecuador-orchids.js.
// Flower stalks retain the mounting origin. Grounding is applied only to
// the finished free-standing specimen.
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flora from './ecuador_orchid.js';
import * as stalk from './flower_stalk.js';
import { add, sub, mul, min, range } from '../lambda/core.js';

export const FORMS = ['vampira', 'maxima', 'besseae', 'longifolium', 'vexillaria', 'macrophylla', 'sobralia',
  'caudata', 'arcuigera', 'gongora', 'nocturnum', 'medusae'];
// Flower count, size, rise, reach, arc.
const PLANS = {
  vampira: [1, 0.151, -0.173, 0.339, 0.041], maxima: [4, 0.136, 0.697, 0.374, 0.073],
  besseae: [2, 0.163, 0.937, 0.206, 0.033], longifolium: [1, 0.134, 0.939, 0.278, 0.073],
  vexillaria: [4, 0.137, 0.689, 0.382, 0.109], macrophylla: [1, 0.143, 0.282, 0.464, 0.054],
  caudata: [4, 0.131, 0.47, 0.572, 0.115], arcuigera: [7, 0.104, 0.468, 0.694, 0.163],
  gongora: [11, 0.080, -0.746, 0.395, 0.108],
};
function foliage(p, i) {
  const a = p.phase + i * m.TURN, t = (i + 0.5) / p.n;
  const k = 1 + i * (p.cane ? 11 + p.draws : 3);
  const foot = m.radial(a, (p.fringe ? 0.067 + 0.034 * b.draw(p, k) : 0.078 * b.draw(p, k)) * (p.mount ? 0.14 : 1.0));
  if (p.cane) {
    const h = (0.88 + 0.161 * b.signed(p, k + 1)) * (p.fringe ? -0.46 : 1.0);
    const tip = m.radial(a, (p.fringe ? 0.285 : 0.151) + 0.292 * t, h);
    const leaves = range(0, 8).map((j) =>
      b.blade(p, k + 2 + j, b.mix(foot, tip, 0.176 + (p.fringe || p.star ? 0.078 : 0.096) * j), a + 0.947 + j * Math.PI,
        p.fringe ? 0.152 : 0.276, p.fringe ? -0.098 : 0.105, p.w, p.base,
        { flutter: true, ripple: 0.096, fold: 0.346, arch: p.fringe ? 0.033 : 0.073, power: 0.714 }));
    const head = p.flowering === false ? [] : flora.bloom(p, k + 11, tip, a, p.f === 'sobralia' ? 0.11 : p.fringe ? 0.152 : 0.165);
    const cane = head.length === 0 ? b.stem(p, foot, tip, 0.011, 0.008, p.base)
      : stalk.terminal(p, (t) => b.mix(foot, tip, t), p.fringe || p.star ? 0.80 : 0.944, tip, head[0].face,
        (t) => 0.011 - 0.003 * t, 0.008, p.base, { rows: 4, steps: 20 });
    return [cane, ...leaves, ...head];
  }
  const pt = p.bulb ? m.radial(a, 0.133, p.f === 'maxima' ? 0.294 : 0.165) : foot;
  const bulb = p.bulb ? [b.bead(p, b.mix(foot, pt, 0.5), p.w * (p.f === 'maxima' ? 0.47 : 0.659), m.norm(sub(pt, foot)) * 0.534, mul(p.base, 1.24),
    { axis: m.unit(sub(pt, foot)) })] : [];
  const fall = ['caudata', 'longifolium'].includes(p.f);
  return [...bulb, b.blade(p, k + 2, pt, a, (fall ? 0.614 : 0.462) * (0.978 - t * 0.552),
    (p.slipper ? 0.036 + 0.436 * t : 0.092 + 0.489 * t) * (p.hanging ? 1.27 : fall ? 0.541 : p.large ? 1.48 : 1.0), p.w * (p.large || p.hook ? 1.35 : 1.0), p.base, {
      flutter: true, rows: p.slipper ? 14 : 16, cols: p.large || p.hook ? 16 : 8,
      paint: p.slipper ? null : (s, x, c) => mul(c, 1 + (p.large || p.hook ? 0.19 : 0.07) * Math.cos(x * 23 + s * 1.7)),
      arch: fall ? 0.163 : 0.097, ripple: p.bulb ? 0.082 : 0.029,
      flare: p.bulb ? 0.37 : -0.28, twist: 0.312 * b.signed(p, k + 1), power: 0.549,
    })];
}
function spray(p, j, plan) {
  const n = plan[0], size = plan[1], stride = p.draws + (p.tailed ? 0 : 1);
  const k = 1 + 3 * p.n + j * (1 + stride * n);
  const a = p.phase + m.TURN * j, h = plan[2] * (1 + 0.143 * b.signed(p, k));
  const path = (t) => m.radial(a, plan[3] * (p.hanging ? Math.sin(t * 1.52) : t ** 1.54), t * h + plan[4] * Math.sin(Math.PI * t));
  const flowers = range(0, n - 1).map((i) => {
    const z = k + 1 + i * stride, pt = path(1 - 0.647 * i / n);
    const d = p.tailed ? a : a + (0.21 * b.signed(p, z) + (i % 2 === 1 ? 0.826 : -0.586));
    const tip = add(pt, m.radial(d, size * 0.638, (p.hanging ? -0.36 : 0.25) * size));
    return { root: pt, end: tip, parts: flora.bloom(p, p.tailed ? z : z + 1, tip, d, size * (1 - 0.219 * i / n)) };
  });
  const tip = flowers[0];
  const shoot = stalk.terminal(p, path, 1 - min(0.3, 0.647 / n), tip.end, tip.parts[0].face,
    () => 0.008, 0.004, p.base, { rows: 13, minRows: 7 });
  return [shoot, ...tip.parts, ...flowers.slice(1).flatMap((q) =>
    [stalk.lateral(p, q.root, q.end, q.parts[0].face, 0.006, 0.004, p.base, { rows: 9 }), ...q.parts])];
}
export function grow(settings) {
  const f = settings.m.form;
  const p = flora.settings({ ...settings, f, n: settings.m.count, w: settings.m.width, cane: ['sobralia', 'nocturnum', 'medusae'].includes(f),
    hanging: ['gongora', 'vampira'].includes(f), bulb: ['maxima', 'macrophylla', 'gongora', 'caudata', 'arcuigera'].includes(f) });
  const stems = p.hook || p.spider ? 2 : 3;
  const base = range(0, p.n - 1).flatMap((i) => foliage(p, i));
  if (p.cane || p.flowering === false) return base;
  return [...base, ...range(0, stems - 1).flatMap((j) => spray(p, j, PLANS[f]))];
}
