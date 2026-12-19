// Port of plant2/shrub.ls: TreeGen plants/shrub.js. A shared root collar
// supports independent canes. Each five-shoot fork consumes 4 growth draws,
// 19 axis draws, then 5 shoots. Pilu takes a third direction draw and six
// axis rows per shoot. Branch sketches (drawn.ls) are not part of this port.
import * as m from '../botany/mesh.js';
import * as axis from './axes.js';
import * as rng from '../botany/random.js';
import { add, sub, mul, cumsum, sum, raise, error } from '../lambda/core.js';

function thorn(p, b, angle, k, i) {
  const t = i === 0 ? 0.36 : 0.72;
  const d = m.radial(angle + (i === 0 ? 1.4 : -1.4), p.height * (p.gugal ? 0.036 : 0.014),
    p.height * 0.009 * rng.signed(p.seed, k));
  return { ...axis.limb(p, k + 1, axis.at(b.axis, t), d, p.height * 0.0011, 2, 3, 3, p.ber ? -0.14 : 0.0), back: i + 1, fraction: t };
}
function caper_tip(p, b, angle, k, i, tint) {
  const t = 0.26 + i * 0.28, a = angle + i * 2.4;
  const pos = axis.at(b.axis, t);
  const d = m.radial(a, p.height * (0.064 + rng.signed(p.seed, k) * 0.026), p.height * (0.037 + 0.065 * rng.signed(p.seed, k + 1)));
  return { ...axis.limb(p, k + 2, pos, d, p.height * 0.00123, 3, 3, 3, 0.045, 0.35), back: i + 1, fraction: t,
    spray: { angle: a, cluster: pos, tint, skip: true } };
}
const spike_count = (p, i, f) => (!p.spikes ? 0 : (i + 2 * f) % 4 < 2 ? 1 : 2);
function twig(p, fork, angle, radius, v, u, k, j, a, back, spike) {
  const t = p.twigs === 5 ? 0.18 + 0.18 * j : (0.9 * (j + 1)) / p.twigs;
  const base = axis.at(fork.axis, t);
  const h = p.height;
  const kind = p.shrub.bloom;
  const d = mul(m.radial(angle + j * 2.4, h * (0.092 + 0.048 * rng.signed(p.seed, k)),
    h * (0.066 + 0.082 * p.lift + 0.076 * rng.signed(p.seed, k + 1) - 0.063 * u) * (kind === 'pendant' ? 1 - (1.75 * j) / 4 : 1.0)),
    p.box ? 0.58 : p.shrub.berries != null && j >= 3 ? 1.33 : kind === 'bracts' && j === 4 ? 1.62
      : p.shrub.bellScale != null && j >= 3 ? 1.28 : 1.0);
  const z = d[2] * (p.hedge ? 0.55 : 1.0);
  const y = d[1] + (p.low ? 0.052 * h : p.arch ? -0.055 * h * v : 0.0);
  const step = p.pilu ? [0.68 * d[0], Math.max(0.059 * h - base[1], -h * (0.19 + 0.29 * u + 0.11 * rng.signed(p.seed, k + 2))), 0.68 * z]
    : p.kerda ? [1.28 * d[0], h * (0.097 + 0.11 * rng.signed(p.seed, k + 2) - 0.094 * u), 1.28 * z]
    : [d[0], p.cushion ? y * 0.68 : y, z];
  const shoot = p.pilu ? axis.limb(p, k + 3, base, step, Math.max(0.0004, radius * 0.14), 6, 3, 2, 0.21)
    : p.kerda ? axis.limb(p, k + 3, base, step, Math.max(0.0004, radius * 0.14), 6, 3, 2, 0.04, 0.42)
    : axis.limb(p, k + 2, base, step, Math.max(0.0004, radius * (p.gugal ? 0.19 : 0.14)), 3, 3, p.gugal ? 2 : 3, 0.04);
  const next = k + (p.kerda || p.pilu ? 23 : 13);
  const light = 0.68 + 0.3 * v + 0.15 * rng.signed(p.seed, next - 1);
  const density = kind === 'globe' ? 0.6 : kind === 'bracts' ? (j === 4 ? 0.19 : 0.64) : 1.26;
  const ring = kind === 'rings';
  let stalk = null;
  if (spike) {
    const ds = mul(mul(mul(mul(m.unit(m.radial(angle, ring ? 0.22 : 0.79, 1.0)), h), p.shrub.leafSize), 0.1), ring ? 5.3 : 3.8);
    stalk = axis.limb(p, next, shoot.axis[shoot.axis.length - 1], ds, radius * 0.094, 4, 3, 3, 0.0);
  }
  const golden = kind === 'forsythia' && p.shape === 'bloom';
  const site = { cluster: base, tint: light, mult: golden ? 0.24 : p.gugal ? 0.28 : density * (p.variant === 'sparse' ? 0.43 : 1.0),
    lateral: j === 0 && !golden && !p.gugal, v, bearing: a, angle, shoot: j,
    skip: golden && j !== 0, gugal: p.gugal, spike: stalk?.axis ?? null };
  const b = { ...shoot, back, fraction: t };
  if (p.kerda) return [b, ...[0, 1, 2].map((i) => caper_tip(p, b, angle + j, next + i * 12, i, light))];
  return [{ ...b, spray: site }, ...(spike ? [{ ...stalk, back: 1, fraction: 1.0 }] : [])];
}
function fork(p, cane, k, f, a, u, i, back) {
  const v = (f + 0.72 + 0.2 * rng.signed(p.seed, k)) / p.forks;
  const t = p.start + (1 - p.start) * v;
  const base = axis.at(cane.axis, t);
  const sign = f % 2 === 0 ? -1 : 1;
  const angle = a + sign * (1.38 - 0.83 * v + 0.43 * rng.signed(p.seed, k + 1));
  const h = p.height;
  const raw = m.radial(angle, h * p.spread * (0.67 - 0.5 * v + 0.15 * rng.signed(p.seed, k + 2)),
    h * (0.012 + 0.23 * p.lift + 0.074 * rng.signed(p.seed, k + 3) - 0.115 * u + 0.08 * v));
  const y = 0.5 + 0.39 * Math.cos(Math.PI * u) + 0.105 * (v - 0.5);
  const d = p.box ? sub(m.radial(a + sign * (0.21 + 0.32 * u), h * p.spread * 0.86 * Math.sqrt(1 - ((y - 0.5) / 0.5) ** 2.0), h * y), base)
    : p.hedge ? [raw[0], raw[1], raw[2] * 0.46] : raw;
  const shaped = p.low ? [1.3 * d[0], h * (0.043 + 0.062 * v), 1.3 * d[2]]
    : p.arch ? add(d, mul(m.UP, h * (0.16 - 0.35 * v) * u))
    : p.architecture === 'columnar' ? add(mul(d, 0.57), mul(m.UP, 0.126 * h))
    : p.vase ? add(d, mul(m.UP, 0.055 * h))
    : p.architecture === 'layered' ? [d[0], d[1] * 0.47, d[2]] : d;
  const arch = p.pilu && p.arch ? mul(sub(shaped, mul(m.UP, h * (0.02 + 0.24 * u))), 1.28)
    : p.cushion ? [shaped[0] * 1.23, h * (0.36 - 0.38 * u + 0.058 * rng.signed(p.seed, k + 4)), shaped[2] * 1.23]
    : p.gugal ? [shaped[0], shaped[1] * 0.73, shaped[2]]
    : p.kerda ? add(shaped, mul(m.UP, h * (0.023 + 0.067 * rng.signed(p.seed, k + 4)))) : shaped;
  const step = p.pilu || p.ber ? [arch[0], Math.max(arch[1], 0.085 * h - base[1]), arch[2]] : arch;
  const draw = k + (p.cushion || p.kerda ? 5 : 4);
  const branch = axis.limb(p, draw, base, step, cane.radius * (0.56 - 0.35 * v) * (p.kerda ? 0.65 : 1.0), 6, 5, 2,
    p.arch && p.pilu ? 0.22 : p.arch ? 0.36 : p.shrub.bloom === 'pendant' ? 0.29 : p.low ? 0.015 : 0.11);
  const b = { ...branch, back, fraction: t };
  const spurs = p.thorns ? [0, 1].map((n) => thorn(p, b, angle, draw + 19 + n * 8, n)) : [];
  const first = draw + 19 + spurs.length * 8;
  if (p.aak) return [{ ...b, spray: { tint: 0.76 + 0.27 * v, mult: p.variant === 'sparse' ? 0.21 : 0.42, angle, cluster: base, shoot: 0 } }];
  const out = [b, ...spurs];
  for (let j = 0; j <= p.twigs - 1; j++) {
    const extra = p.spikes && j === 4 && (i + 2 * f + 3) % 4 !== 0 ? 1 : 0;
    const spike = p.spikes && j >= 3 && (i + 2 * f + j) % 4 !== 0;
    out.push(...twig(p, b, angle, cane.radius, v, u, first + p.twigDraws * j + 13 * extra, j, a, 1 + spurs.length + j * (p.kerda ? 4 : 1) + extra, spike));
  }
  return out;
}
function cane(p, trunk, k, i, offset) {
  const a = i * 2.39996 + offset + rng.signed(p.seed, k + 1) * 0.44;
  const u = (i + 0.45) / p.branches, h = p.height;
  const r = Math.sqrt(u) * h * p.spread;
  const dist = r * (p.low ? 0.68 : p.vase ? 0.09 : p.arch ? 0.16 : p.hedge ? 0.53 : 0.28);
  const footScale = p.kerda || p.gugal || p.aak ? 0.44 : 1.0;
  const base = [dist * Math.cos(a) * footScale + p.lean * h * 0.12, -0.008 * h * footScale, dist * Math.sin(a) * footScale * (p.hedge ? 0.46 : 1.0)];
  const reach = r * (0.58 + p.irregularity * rng.signed(p.seed, k + 2) * 0.17);
  const sway = rng.signed(p.seed, k + 4 + (p.mound ? 1 : 0));
  const y = p.mound ? h * (0.74 - 0.41 * u + 0.035 * rng.signed(p.seed, k + 4))
    : h * (0.72 - (1 - p.lift) * u * 0.94 + 0.064 * rng.signed(p.seed, k + 3)) - base[1];
  const shaped = p.hedge ? [1.56 * r * Math.cos(a), h * (0.68 + 0.04 * sway) - base[1], 0.41 * r * Math.sin(a)]
    : p.low ? m.radial(a, reach * 1.94, h * (0.35 - 0.29 * u + 0.046 * sway))
    : p.arch ? m.radial(a, reach * 1.34, h * (0.77 - 0.48 * u + 0.06 * sway - (p.pilu ? 0.071 : 0.0)))
    : p.vase ? m.radial(a, reach * 1.21, h * (0.71 - 0.11 * u + 0.09 * sway))
    : p.architecture === 'columnar' ? m.radial(a, reach * 0.47, h * (0.78 - 0.21 * u + 0.08 * sway))
    : p.architecture === 'cushion' ? m.radial(a, reach, h * (0.63 * Math.sqrt(1 - 0.93 * u) + 0.024 * sway))
    : p.architecture === 'layered' ? m.radial(a, reach * 1.12, h * (0.71 - 0.17 * Math.floor(3 * u) + 0.04 * sway))
    : m.radial(a, reach, y);
  const cursor = k + p.before;
  const detail = rng.signed(p.seed, cursor - 2);
  const scale = p.species === 'Rosemary' ? 1.22 : p.species === 'Big Sagebrush' ? 1.18 : p.species === 'Dwarf Birch' ? 1.19
    : p.cushion ? 1.58 : p.gugal || p.kerda ? 1.24 : 1.0;
  const top = p.box ? 0.73 - 0.21 * u * u + 0.055 * detail : p.species === 'Rosemary' ? 0.86 - 0.36 * u + 0.128 * detail
    : p.species === 'Big Sagebrush' ? 0.74 - 0.32 * u + 0.19 * detail : 0.39 - 0.28 * u + 0.083 * detail;
  const step = [shaped[0] * scale, p.special ? h * top - base[1] : p.kerda ? 0.94 * shaped[1] : shaped[1], shaped[2] * scale];
  const radius = p.radius * ((p.gugal ? 0.72 : p.kerda ? 0.55 : 0.3) + 0.18 * rng.signed(p.seed, cursor - 1));
  const neck = axis.at(trunk.axis, 0.16);
  const caudex = p.shrub.caudex != null;
  const location = caudex ? axis.at(trunk.axis, 0.98 - 0.38 * u) : base;
  const direction = caudex ? [step[0], Math.max(0.13 * h, step[1] - location[1]), step[2]] : step;
  const foot = u > 0.24 && !caudex ? axis.limb(p, cursor, neck, sub(base, neck), radius * 1.3, 4, 5, 1, 0.03, 0.6) : null;
  const start = cursor + (foot != null ? 13 : 0);
  const main = axis.limb(p, start, location, direction, radius, 10, 7, 1, p.arch && p.pilu ? 0.36 : p.arch ? 0.48 : p.vase ? -0.22 : p.low ? 0.04 : -0.046);
  const extra = cumsum([0, ...Array.from({ length: p.forks }, (_, j) => spike_count(p, i, j))]);
  // shrubStem copies the caudex position into the cane's own origin.
  // It has no trunk attachment record and therefore no collar.
  const out = [...(foot == null ? [] : [{ ...foot, fraction: 0.16 }]), main];
  for (let j = 0; j <= p.forks - 1; j++)
    out.push(...fork(p, main, start + 31 + j * p.forkDraws + extra[j] * 13, j, a, u, i, 1 + j * p.grids + extra[j]));
  return out;
}
export function grow(recipe) {
  if (recipe.branchSketch != null) raise(error('Plant2 branch sketches are not ported'));
  const base = axis.base(recipe);
  const offset = rng.signed(recipe.seed, 361) * Math.PI;
  const v = recipe.variant;
  const form = ['natural', 'sparse', 'compact', 'spreading'].includes(v) ? recipe.shrub.architecture : v;
  const box = recipe.species === 'Common Box' && v !== 'hedge';
  const mound = box || ['rays', 'single', 'flat', 'panicle'].includes(recipe.shrub.bloom);
  const trained = v === 'hedge' || ['columnar', 'vase', 'fountain', 'prostrate', 'layered', 'cushion'].includes(form);
  const special = form === recipe.shrub.architecture && v !== 'hedge' && ['Common Box', 'Rosemary', 'Big Sagebrush', 'Dwarf Birch'].includes(recipe.species);
  const pilu = recipe.species === 'Pilu';
  const kerda = recipe.shrub.bloom === 'capparis', aak = recipe.shrub.bloom === 'calotropis';
  const ber = recipe.species === 'Ber', gugal = recipe.species === 'Gugal';
  const thorns = kerda || ber || gugal, cushion = ber && form === 'cushion';
  const twigs = aak ? 0 : kerda ? 9 : gugal ? 3 : 5;
  const twigDraws = pilu ? 23 : kerda ? 59 : 13;
  const p = { ...recipe, architecture: form, mound, special, pilu, twigDraws,
    kerda, aak, ber, gugal, cushion, thorns, twigs,
    spikes: ['rings', 'cylinder'].includes(recipe.shrub.bloom),
    grids: 1 + (thorns ? 2 : 0) + twigs * (kerda ? 4 : 1),
    forkDraws: 23 + twigs * twigDraws + (thorns ? 16 : 0) + (kerda || cushion ? 1 : 0),
    low: form === 'prostrate', arch: form === 'fountain', vase: form === 'vase',
    hedge: v === 'hedge', box, spread: recipe.spread * (v === 'compact' ? 0.7 : v === 'spreading' ? 1.26 : 1.0),
    before: 5 + (mound ? 1 : 0) + (trained ? 1 : 0) + (special ? 1 : 0) };
  const offsets = cumsum([362, ...Array.from({ length: p.branches }, (_, i) => p.before + 31 + p.forks * p.forkDraws +
    13 * sum(Array.from({ length: p.forks }, (_, j) => spike_count(p, i, j))) +
    ((i + 0.45) / p.branches > 0.24 && p.shrub.caudex == null ? 13 : 0))]);
  const canes = [];
  for (let i = 0; i <= p.branches - 1; i++) canes.push(...cane(p, base[0], offsets[i], i, offset));
  return [...base, ...canes];
}
