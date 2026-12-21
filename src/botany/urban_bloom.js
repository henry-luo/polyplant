// Port of botany/urban_bloom.ls. Each flower grows at one persistent
// attachment. Tubes keep their continuous throat while free petals roll or
// shed independently.
import * as life from './reproduction.js';
import * as oval from '../flora/florist_bloom.js';
import * as fruit from '../flora/fruit.js';
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as stages from '../flora/stages.js';
import * as bloom from '../flora/bloom_stage.js';
import * as buds from '../flora/buds.js';
import { add, sub, mul, pow, min, max, sum, or, range } from '../lambda/core.js';

function tube(v) {
  const n = v.petals * 6;
  const h = v.form === 'trumpet' ? 114 : v.form === 'bell' ? 99 : v.form === 'pin' ? 61 : 58;
  const bell = v.form === 'bell';
  const aperture = v.opening * (1 - 0.35 * v.wilt);
  // On privet, pittosporum and tembusu the fused corolla drops
  // as a unit. Leave the short spent base attached to its pedicel.
  const retained = v.dry === 'shed' ? 1.0 - 0.82 * v.wilt ** 3 : 1.0;
  const points = [];
  for (let i = 0; i <= 12; i++)
    for (let j = 0; j <= n - 1; j++) {
      const t = retained * i / 12, lip = t ** 4, wave = Math.cos(g.TAU * j / 6);
      const a = -g.TAU * j / n + (v.form === 'pin' ? 0.96 * lip : 0.09 * t);
      const radius = bell ? 6 + 28 * Math.sin(2.1 * t) + lip * (17 * aperture - 6)
        : 5 + (v.form === 'pin' ? 4 : 19) * t * t + aperture * lip * (v.form === 'pin' ? 42 : 25);
      const r = radius * (1 + 0.08 * wave + lip * 0.092 * wave);
      const y = h * (t + 0.34 * t * (1 - t)) + (7 * wave - 10 * aperture) * lip;
      const color = p.mix(v.base, v.tip, min(1.0, t ** 1.8 * 1.36));
      points.push(g.vertex(g.radial(a, r, y), mul(color, 0.79 + 0.16 * t + 0.045 * wave)));
    }
  return [p.single('flower-tube', g.grid(12, n, true, points))];
}
function filaments(v, n, radius, length, col, tilt) {
  const slim = v.form === 'floss' || v.form === 'corona';
  const points = [];
  for (let i = 0; i <= 6; i++)
    for (let j = 0; j <= 4; j++) {
      const t = i / 6;
      points.push(g.vertex(add(g.radial(-g.TAU * j / 5, slim ? 0.97 : v.form === 'tuft' ? 1.17 + 3.5 * t : 2.8 + t * t * 2.5, length * t), [0, 0, 8 * t * t]),
        p.mix(v.base, col, t)));
    }
  const stalk = g.grid(6, 5, true, points);
  return p.group('flower-filament', stalk, range(0, n - 1).map((i) => {
    const a = g.TAU * i / n, k = v.key + i;
    return g.pose(g.radial(a, radius, 1.0), a, -tilt * (0.35 + 0.71 * g.random(k)), 1, 0.72 + 0.32 * g.random(k + 11), 1);
  }));
}
function free(v) {
  const f = v.form;
  const ray = f === 'ray';
  const w = ray ? 230 / v.petals : f === 'ribbon' ? 5.5 : f === 'star' ? 183 / v.petals
    : f === 'double' ? 32 : f === 'wing' ? 34 : f === 'corona' ? 18 : 47;
  const reach = ray ? 37 : f === 'wing' ? 63 : 49;
  const spread = ['ray', 'ribbon'].includes(f) ? 0.03 : f === 'cup' ? 0.47 : 0.21;
  const rise = spread + (1 - v.opening) * 1.16;
  const whorls = f === 'double' ? 3 : 1;
  const keep = v.dry === 'shed' ? 1 - 0.89 * v.wilt ** 1.45 : 1.0;
  const points = [];
  for (let i = 0; i <= 10; i++)
    for (let j = 0; j <= 6; j++) {
      const u = i / 10, d = j / 3 - 1.0, arc = max(0.0, Math.sin(Math.PI * u));
      const notch = f === 'notch' || v.id === 'hardy-geranium' ? (v.id === 'common-chickweed' ? 0.53 : 0.18) : 0.0;
      const side = f === 'ribbon' ? 0.65 + 0.28 * arc : (0.045 + arc ** (ray ? 0.39 : 0.61)) * (0.4 + 0.99 * u);
      const x = 0.5 * d * side * (['double', 'wing'].includes(f) ? 0.11 + 0.89 * min(1.0, u * 3.1) : 1.0) + (f === 'ribbon' ? 0.81 * Math.sin(4 * u) : 0.08 * u * u);
      const y = 0.09 * arc + 0.098 * d * d * u + (f === 'frill' ? 0.093 * Math.sin(d * 8 + 9 * u) * u : f === 'ribbon' ? 0.18 * Math.sin(8 * u) : ray ? -0.173 * u * u : 0.0);
      const z = u - u ** 4 * (0.081 * d * d + notch * (1 - Math.abs(d)));
      const color = p.mix(v.base, v.tip, min(1.0, 1.37 * u));
      points.push(g.vertex([x, y, z], mul(color, 0.88 + 0.071 * u + 0.044 * Math.cos(13 * d + u))));
    }
  const blade = g.grid(10, 6, false, points);
  const petals = [];
  for (const j of range(0, whorls - 1))
    for (const i of range(0, v.petals - 1)) {
      const k = v.key + 13 * i + j;
      const a = f === 'wing' ? (i - 1.5) * 0.75 : i * g.TAU / v.petals + 0.45 * j;
      const size = (1 - 0.146 * j) * (0.91 + 0.13 * g.random(k));
      const lift = ['lip', 'beak'].includes(f) && i >= 3 ? 1.01 : f === 'fan' && i >= 3 ? 0.35 : 0.0;
      if (!(i === 0 || g.random(k + 893) < keep)) continue;
      petals.push(g.pose(g.radial(a, ray ? 12 : f === 'double' ? 4 - j : f === 'wing' ? 3.0 : 1, 1 + j * 2), a, rise + 0.28 * j + lift + 0.16 * (g.random(k + 9) - 0.5),
        w * size, reach * size, reach * size));
    }
  const disc = ray ? 17 : v.id === 'clematis' ? 12 : 7;
  const core = ray ? v.base : [0.99, 0.74, 0.16];
  const eye = p.group('pollen', p.ball(core, 10), [g.pose([0, 4, 0], 0, 0, disc, ray ? 8 : 6, disc)]);
  return [p.group('flower-petal', { ...blade, bladeRows: 10 }, petals), eye,
    ...(f === 'corona' ? [filaments(v, 36, 10, 32, [0.82, 0.77, 1.0], 1.31), p.bead('style', p.GREEN, 5, 17, 16)]
      : ['wing', 'beak'].includes(f) || v.id === 'clematis' ? [filaments(v, v.id === 'clematis' ? 19 : 7, 4, 31, p.GOLD, 0.66)]
      : f === 'spur' ? [p.single('spur', g.tube([[0, 0, 0], [0, -10, -11], [2, -27, -19], [6, -37, -10]], [5, 4, 2, 0.55], 6, v.base))]
      : [])];
}
function flower(v) {
  if (v.stage === 'bud') return buds.build(v);
  if (['funnel', 'bell', 'pin', 'trumpet'].includes(v.form)) return tube(v);
  if (['tuft', 'floss'].includes(v.form)) return [filaments(v, v.petals, v.form === 'tuft' ? 10 : 5, 49, v.tip, 1.26), p.bead('pollen', v.base, 10, 8, 5)];
  return free(v);
}

// An entire cluster shares a stage clock with the other axes, so a
// young tip can coexist with spent lower flowers at intermediate values.
export function build(sp, s, raw) {
  const phases = bloom.sites(s, raw);
  const sites = phases.map((q) => (q.sex === 'male' && q.phase === 'fruit' ? { ...q, phase: 'shed' } : q));
  const heads = sites.map((q, i) => {
    const k = i * 53 + s.seed;
    const dry = bloom.depth(s, q.phase);
    const sag = sp.dry === 'seed' ? 0.21 : sp.dry === 'shed' ? 0.43 : sp.dry === 'pleat' ? 0.83 : 1.0;
    const hanging = sp.id === 'passionflower' && q.phase === 'fruit';
    const tilt = hanging ? 2.95 + 0.16 * g.random(k) : q.phase === 'bud' ? q.tilt * 0.54 : p.mix(q.tilt, 2.76, sag * dry);
    const pos = hanging ? sub(q.tip, [0, sp.diameter * (0.83 + 0.71 * life.progress(s)), 0])
      : sub(q.tip, [0, 0.32 * sag * dry * Math.sqrt(sum(pow(sub(q.tip, q.base), 2))), 0]);
    const size = sp.diameter * s.size * 0.0001 * (0.85 + 0.21 * g.random(k)) * (q.phase === 'bud' ? 0.77 : 1.0);
    return { stage: q.phase, sex: or(q.sex, 'bisexual'), pos, matrix: p.scaled(pos, q.a, -tilt, size) };
  });
  const pedicels = sites.map((q, i) => {
    const tip = heads[i].pos, w = min(sp.diameter * 0.031, sp.blade * 0.019);
    if (sp.id === 'passionflower' && heads[i].stage === 'fruit')
      return g.stalk(range(0, 8).map((k) => g.cubic(q.base, p.mix(q.base, q.tip, 0.59), q.tip, tip, k / 8)),
        range(0, 8).map((k) => w * (0.45 + 0.34 * (k / 8) ** 6)), 8, mul(sp.green, 0.72), sp.green);
    return g.stalk([q.base, add(p.mix(q.base, tip, 0.53), [0, w * 1.5, 0]), tip], [w * 1.16, w, 0.81 * w], 4, mul(sp.green, 0.8), sp.green);
  });
  const sexes = sp.id === 'japanese-spurge' ? ['male', 'female'] : ['bisexual'];
  const parts = [];
  for (const phase of stages.NAMES)
    for (const sex of sexes) {
      const poses = heads.filter((h) => h.stage === phase && h.sex === sex).map((h) => h.matrix);
      if (poses.length === 0) continue;
      const v = stages.profile(sp, s, phase);
      const shapes = phase === 'bud' || sex === 'bisexual' ? flower(v)
        : sex === 'male' ? [filaments(v, 4, 8, 59, [0.98, 0.94, 0.76], 0.39)]
        : [p.single('flower-ovary', oval.oval([0, 13, 0], 14, 15, v.base, 8)), filaments(v, 3, 5, 33, v.tip, 0.86)];
      for (const part of stages.tag(phase, p.place(shapes, poses), s)) parts.push({ ...part, sex });
    }
  return { heads, stalks: pedicels, flowers: [...parts, ...fruit.groups({ ...s, sex: sp.id === 'japanese-spurge' ? 'female' : 'bisexual' },
    heads.filter((h) => h.stage === 'fruit' && h.sex !== 'male').map((h) => h.matrix))] };
}
export function site(s, base, tip, a, tilt, t, k) {
  const f = t + 0.15 * (g.random(k) - 0.5);
  return { base, tip, a, tilt, phase: f > 0.86 ? 'bud' : f > 0.68 ? 'half' : f < 0.11 ? 'fading' : g.random(k + 8) < 0.3 ? 'alternate' : 'open' };
}
