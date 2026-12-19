// Port of plant2/wild_grass.ls. The fifty grasses with hand-painted distance
// atlases. Use the same growth forms, colours, density and spikelet
// measurements in three dimensions.
import * as m from '../botany/mesh.js';
import * as grid from './grid_distance.js';
import * as s from '../botany/patch.js';
import * as rng from '../botany/random.js';
import * as plumes from '../flora/plumes.js';
import * as heads from '../flora/grass_heads.js';
import { add, sub, mul, idiv, or, range } from '../lambda/core.js';

const JOINTED = ['sasa', 'reed', 'basket', 'floating', 'oats', 'tier'];
function culm_leaf(p, node, dir, size, width, rise, tone, turn) {
  const bamboo = p.f === 'sasa';
  const cols = bamboo ? 8 : 4;
  const blade = s.blade(p, node, m.UP, dir, size, width, rise, size * 0.28, tone,
    { rows: p.close ? 12 : 8, cols, fold: 0.36, shape: 0.63, torsion: turn });
  if (!bamboo) return blade;
  const edges = blade.colors.map((x, j) => {
    const col = idiv(j, 3) % (cols + 1);
    return col === 0 || col === cols ? s.mix(x, p.gold[j % 3], 0.72) : x;
  });
  return { ...blade, colors: edges };
}
// Alternate broad leaves along each culm. The lowest joints of a floating
// runner stay on the ground. A flowering reed carries its own terminal plume.
function culm(p, i, k, a, d, foot) {
  const f = p.f, bamboo = f === 'sasa', creeping = ['floating', 'basket'].includes(f), reed = f === 'reed';
  const height = (creeping ? 0.44 : reed ? 0.79 : 0.69) * s.vary(p, k, 0.46);
  const reach = p.s.spread * (creeping ? 0.86 : bamboo ? 0.44 : 0.36) * s.vary(p, k + 1, 0.74);
  const r = bamboo ? 0.006 : reed ? 0.0046 : 0.0031;
  const n = ['oats', 'tier'].includes(f) ? 4 : 5;
  const plume = reed && i % 3 === 0;
  const joints = plume ? n + 1 : n;
  const nodes = range(0, joints).map((j) => {
    const t = j / joints;
    return add(add(foot, mul(d, reach * t * (1.22 - 0.22 * t))), mul(m.UP, height * (creeping ? t * t * t : t)));
  });
  const end = nodes[joints];
  const stalk = mul(p.green, 1.19);
  return [...range(0, joints - 1).map((j) => s.tube(p, nodes[j], nodes[j + 1], r * (1 - 0.38 * j / joints), r * (1 - 0.38 * (j + 1) / joints), stalk, 6)),
    ...range(1, n).flatMap((j) => {
      const t = j / n, q = k + 4 * j, node = nodes[j];
      const dir = m.radial(a + j * Math.PI + 0.76 + 0.4 * rng.signed(p.seed, q));
      const size = (reed ? 0.162 : bamboo ? 0.287 : 0.223) * s.vary(p, q + 1, 0.48);
      const width = p.s.size * (reed ? 0.41 : 0.83) * s.vary(p, q + 2);
      const rise = size * (0.6 * t - 0.12), tone = mul(p.green, s.vary(p, q + 3, 0.61));
      return [s.tube(p, node, add(node, mul(m.UP, r * 1.8)), r * 1.26, r * 1.15, stalk, 6),
        culm_leaf(p, node, dir, size, width, rise, tone, 0.61 * Math.sin(a + j))];
    }),
    ...(plume ? heads.grow(p, 100000 + 1000 * i, end, m.unit(sub(end, nodes[n])), p.gold) : [])];
}
function shoot(p, i) {
  const f = p.f, k = 1 + 32 * i, a = p.phase + i * m.TURN;
  const age = Math.sqrt((i + rng.draw(p.seed, k)) / p.count);
  const foot = m.radial(a, p.s.spread * age * (0.09 + 0.13 * rng.draw(p.seed, k + 1)));
  const d = m.radial(a + 0.39 * rng.signed(p.seed, k + 2));
  if (JOINTED.includes(f)) return culm(p, i, k + 3, a, d, foot);
  const cascade = ['cascade', 'weeping', 'hakone'].includes(f), upright = ['flameBlade', 'fine', 'hummock'].includes(f);
  const arch = cascade ? 0.29 : ['plume', 'fan', 'brush', 'silk'].includes(f) ? 0.18 : or(p.s.arch, 0.42) * 0.21;
  const tall = f === 'mist' ? 0.42 : ['plume', 'millet', 'hummock'].includes(f) ? 0.59 : 0.78;
  const rise = tall * (1 - age * age * (upright ? 0.63 : 0.94)) * s.vary(p, k + 3, 0.42);
  const reach = p.s.spread * (0.07 + 0.74 * age ** 1.54) * s.vary(p, k + 4, 0.44);
  const axis = f === 'hakone' ? add(mul(d, 0.78), [0.54, 0.0, 0.0]) : d;
  const width = p.s.size * s.vary(p, k + 5, 0.62);
  const tone = mul(s.mix(p.green, p.straw, p.lush || f === 'flameBlade' ? 0.0 : 0.68 * age ** 10), s.vary(p, k + 6, 0.6));
  const rows = p.close ? 14 : 9;
  const blade = s.blade(p, foot, m.UP, axis, reach, width, rise, arch * age, tone,
    { shape: 0.49, flare: -0.61, rows, cols: p.close ? 4 : 2, fold: 0.56,
      torsion: rng.signed(p.seed, k + 7) * (upright ? 0.41 : 1.23) });
  if (f !== 'flameBlade') return [blade];
  const stride = idiv(blade.colors.length, rows + 1);
  const colors = blade.colors.map((x, j) => {
    const t = idiv(j, stride) / rows;
    return s.mix(x, p.gold[j % 3], t * t * (2 - t));
  });
  return [{ ...blade, colors }];
}
function stalk(p, i) {
  const k = 500000 + i * 1000, a = p.phase + i * m.TURN;
  const d = m.radial(a), age = Math.sqrt((i + 0.5) / p.heads);
  const root = mul(d, age * 0.14 * p.s.spread);
  const h = (p.f === 'plume' ? 0.69 : 0.84) * s.vary(p, k, 0.29);
  const end = add(add(root, mul(d, age * p.s.spread * 0.47)), mul(m.UP, h));
  const path = s.curve(root, end, -age * 0.052, d);
  const axis = m.unit(sub(end, s.point(path, 0.8)));
  const tone = mul(p.gold, s.vary(p, k + 1, 0.51));
  const r = p.f === 'plume' ? 0.004 : p.f === 'mist' ? 0.0013 : 0.0023;
  return [...s.stem(p, path, r, r * 0.58, s.mix(p.green, tone, 0.32), 5), ...heads.grow(p, k + 4, end, axis, tone)];
}
export function grow(recipe, profile) {
  const dry = recipe.variant === 'dry', lush = recipe.variant === 'lush';
  const n = Math.trunc(Math.ceil(profile.count * recipe.density * (lush ? 1.4 : 1.0)));
  const straw = m.linear('#c08b42');
  const setup = { ...recipe, s: profile, f: profile.form, count: n, lush, seeded: recipe.variant === 'seeded',
    close: recipe.detail === 'closeup', phase: rng.draw(recipe.seed, 0) * 2 * Math.PI,
    height: recipe.height * (recipe.variant === 'short' ? 0.58 : 1.0), ratio: recipe.spread / profile.spread,
    lean: recipe.lean + (recipe.variant === 'windswept' ? 0.3 : 0.0), straw,
    green: s.mix(m.linear(recipe.leaf), straw, dry ? 0.86 : 0.0),
    gold: s.mix(m.linear(recipe.tips), m.linear('#e0bf88'), dry ? 0.85 : 0.0) };
  const b = plumes.stalks(setup);
  const p = { ...setup, heads: b };
  const blades = n === 0 ? [] : range(0, n - 1).flatMap((i) => shoot(p, i));
  const flowers = b === 0 ? [] : range(0, b - 1).flatMap((i) => stalk(p, i));
  const parts = [...blades, ...flowers];
  return { wood: m.EMPTY, foliage: m.merge(parts), leaves: n + b, structure: { surfaceGrids: grid.surfaces(parts) }, method: 'meadow' };
}
