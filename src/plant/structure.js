// Port of plant/structure.ls: TreeGen grow.js crowns. Plan the scaffold
// limbs in growth order, then their forks and terminal shoots.
import * as yucca from './yucca.js';
import * as palms from './palms.js';
import * as fans from './fans.js';
import * as shoots from './shoots.js';
import * as evergreen from './evergreen.js';
import * as australian from './australian.js';
import * as axis from './axes.js';
import * as broadleaf from './broadleaf.js';
import * as m from '../botany/mesh.js';
import * as rng from '../botany/random.js';
import * as leaders from './leaders.js';
import * as conditions from './conditions.js';
import * as stubs from './stubs.js';
import { add, mul, cumsum, bxor, raise, error } from '../lambda/core.js';

const truthy = (x) => x != null && x !== false && x !== '';
const or = (a, b) => (truthy(a) ? a : b);
const unported = (what) => raise(error('Plant ' + what + ' are not ported'));

function tip(p, branch, radius, phi, extension, u, v, k, i, slot, extra, seed, cluster, light) {
  const separate = extra || p.growth != null;
  const stream = separate ? seed + 199 * (i + 1) : p.seed;
  const along = (slot + (extra ? 0.39 : 0.88) + rng.signed(stream, k) * 0.115) / p.shoots;
  const q = p.nativeBoughs && p.pine ? (i === p.shoots - 1 ? 1.0
    : 0.38 * along + (0.62 * (Math.trunc(slot / 2) + (extra ? 0.34 : 0.76))) / Math.ceil(p.shoots / 2)) : along;
  const start = axis.at(branch.axis, q);
  const jitter = rng.signed(stream, k + 1);
  const angle = !p.nativeBoughs ? 1.2 + jitter * 0.95 : i === p.shoots - 1 ? jitter * 0.12 : 0.62 + 0.46 * (1 - q) + jitter * 0.25;
  const a = phi + (i % 2 === 0 ? 1 : -1) * angle;
  const length = (0.029 * p.span + 0.28 * extension) * (1 + 0.42 * rng.signed(stream, k + 2)) *
    (p.spire ? 0.18 + 0.69 * (1 - u) : p.cypress ? 0.44 : p.shortFork ? 0.21 + 0.71 * (1 - u) : 1.0);
  const pitch = length * (0.48 + 0.8 * rng.signed(stream, k + 3) - p.droop * 1.8) * (p.layered || p.umbrella ? 0.38 : 1.0);
  let shoot;
  if (p.silver) shoot = length * (0.39 * u + 0.47 * rng.signed(stream, k + 4) - p.droop * (0.46 + 2.48 * v * q));
  else if (p.mountain) shoot = pitch + length * 0.47 * q;
  else if (p.aspen) shoot = pitch - length * 0.16;
  else if (['Paper Birch', 'Himalayan Birch'].includes(p.species)) shoot = pitch - length * p.droop * 0.31 * v;
  else if (p.thorn) shoot = pitch - Math.min(start[1] * 0.6, p.height * p.droop * (0.035 + 0.15 * rng.draw(stream, k + 4)) * (1 - u));
  else shoot = pitch;
  const lift = p.crown == null ? 0.0 : length * p.crown.tip * (0.38 + 0.62 * v) * (1 - 0.63 * u);
  const pitch0 = p.patula ? -p.height * p.droop * (0.026 + 0.134 * rng.draw(stream, k + 4)) * (1 - 0.77 * u)
    : p.nativeBoughs ? pitch * 0.73 + length * (0.21 * q - (p.pine ? 0.0 : 0.19))
    : shoot + lift + (p.oak ? length * (u * 0.39 - 0.175) : 0.0);
  let rise;
  if (p.gumFork) rise = length * (0.51 + 0.71 * rng.signed(stream, k + 4) - 1.62 * p.droop);
  else if (p.species === 'Norway Spruce') rise = pitch0 - length * (0.77 - 0.61 * v);
  else if (p.larch) rise = length * (0.31 - p.droop * (1.85 - 1.73 * v) + rng.signed(stream, k + 4) * 0.41);
  else if (p.dawn) rise = length * (0.56 * q - 0.9 * p.droop + 0.17 * u + 0.68 * rng.signed(stream, k + 4));
  else if (p.chain) rise = pitch0 - 0.3 * length;
  else if (p.silk || p.treeForm?.low) rise = (pitch0 - lift) * 0.47 + lift;
  else if (['Kauri', 'Outeniqua Yellowwood'].includes(p.species)) rise = (pitch0 - lift) * (0.44 + 0.37 * u) + lift;
  else if (p.giant) rise = pitch0 + length * (0.48 * q - 0.55 * (1 - u));
  else if (p.yew) rise = pitch0 * (0.44 + 0.37 * u);
  else if (p.cypress) rise = pitch0 * 0.52 + length * 0.435;
  else if (p.deodar) rise = pitch0 - length * (0.36 + v * 0.47);
  else if (p.redwood || p.bald) rise = pitch0 - length * (0.31 - 0.21 * q);
  else rise = pitch0;
  const reach = length * (p.cypress ? 0.52 : 1.0) * (p.narrow ? 0.56 : 1.0) * (p.silver ? 0.68 : 1.0);
  const step = p.willow
    ? m.radial(a, reach * 0.48, -Math.min(start[1] * 0.91, p.height * p.droop * (0.17 + 0.4 * rng.draw(stream, k + 4)) * (0.5 + 0.52 * q)) * (p.ghaf ? 0.65 : 1.0))
    : add(m.radial(a, reach, rise * (p.stone ? 0.47 : 1.0)), [length * ((p.swept ? 0.64 : 0.0) + (p.blackPine ? 0.51 : p.mountain ? 0.38 : 0.0)), 0.0, 0.0]);
  const minimum = p.conifer != null ? 0.009 * Math.min(1.0, p.height / 13) : 0.00011 * p.height;
  const width = Math.min(Math.max(minimum, radius * 0.061), (axis.taper(branch.radius, q, 2, p.tipRadius) * 0.9) / 1.28);
  const twig = axis.limb(separate ? { ...p, seed: stream } : p,
    k + (p.willow || p.silver || p.thorn || p.patula || p.larch || p.dawn || p.gumFork ? 5 : 4), start, step, width,
    p.willow || p.silver ? 8 : 3, 3, 3, p.willow ? 0.024 : p.silver ? 0.21 : p.nativeBoughs ? -0.055 : 0.16,
    p.conifer != null ? 0.49 : 0.0);
  return { ...twig, back: i + (p.babul ? 7 : p.thorn ? 4 : 1), fraction: q, spray: { heading: a, cluster, tint: light,
    mult: p.profile.tipSpray ? 0.59 : p.willow ? 1.86 : p.shape === 'redbud' ? 0.32 : 1.0,
    whorls: truthy(p.whorls) ? p.shape === 'redbud' || i % 2 === 0 : p.whorls,
    seed: separate ? stream + 893 : null } };
}
function fork(p, main, u, a, length, k, i, f) {
  const v = (f + 0.6 + rng.signed(p.seed, k) * 0.31) / p.forks;
  const begin = p.treeForm?.begin != null ? p.treeForm.begin : p.form != null ? (p.form.fill ? 0.19 : 0.43)
    : p.andean || p.jack || p.stone || p.silk ? 0.61 : p.oak ? 0.35 : p.willow || p.poinciana || p.blackPine ? 0.5 : 0.17;
  const t = begin + (1 - begin) * v;
  const pos = axis.at(main.axis, t);
  const jitter = rng.signed(p.seed, k + 1);
  const angle = !p.nativeBoughs ? 0.32 + (1 - v) * 1.19 + jitter * 0.35 : f === p.forks - 1 ? jitter * 0.12 : 0.48 + (1 - v) * 0.82 + jitter * 0.21;
  const phi = a + (f % 2 === 0 ? -1 : 1) * angle;
  const extension = (p.spire ? p.span * (0.012 + 0.096 * (1 - u))
    : p.form != null ? Math.max(p.span * 0.057, length * (0.26 + 0.15 * (1 - v)))
    : p.cypress ? p.span * (0.015 + 0.049 * (1 - u))
    : Math.max(p.span * (p.shortFork ? 0.009 + 0.047 * (1 - u) : 0.046), length * (0.21 + 0.17 * (1 - v)))) *
    (0.98 + 0.28 * rng.signed(p.seed, k + 2));
  const lift = or(p.woodland?.forkLift, 1.0), bias = rng.signed(p.seed, k + 3);
  const dy = lift * extension * (0.47 + p.lift * 0.55 + bias * 0.52);
  let rise;
  if (p.spire) rise = extension * (0.1 + bias * 0.18) * lift + (!p.nativeBoughs ? 0.0 : extension * (0.26 * v - 0.26 + 0.24 * Math.sin(8 * f + a * 1.43)));
  else if (p.oak) rise = extension * (0.15 + 0.68 * u + 0.54 * rng.signed(p.seed, k + 4) * 0.95 + 0.17 * Math.sin(v * Math.PI));
  else if (p.willow) rise = extension * (0.33 + rng.signed(p.seed, k + 4) * 0.54);
  else if (p.ginkgo) rise = dy * (0.37 + 0.71 * v);
  else if (p.aspen || p.birch) rise = dy * 0.69;
  else if (p.silver) rise = dy * (0.89 - 0.81 * v * p.droop);
  else if (p.mountain) rise = dy * (0.57 + 0.36 * v);
  else if (p.crown != null) rise = dy * (p.crown.fork + (1 - p.crown.fork) * u * v);
  else rise = dy;
  let y;
  if (p.form != null) y = extension * (0.68 + 0.63 * p.lift + 0.65 * rng.signed(p.seed, k + 4) - p.edge * (0.47 + 0.41 * v));
  else if (p.treeForm?.fork) y = broadleaf.fork(p, u, v, pos[1], rng.signed(p.seed, k + 4));
  else if (p.species === 'African Baobab') y = rise * 1.37;
  else if (p.species === 'Outeniqua Yellowwood') y = rise * (0.68 + 0.26 * v);
  else if (p.silk) y = p.height * (0.72 + 0.18 * u + 0.031 * rng.signed(p.seed, k + 4)) - pos[1];
  else if (p.poinciana) y = p.height * (0.69 + 0.23 * u + 0.037 * rng.signed(p.seed, k + 4)) - pos[1];
  else if (p.stone) y = p.height * (0.83 + 0.13 * u + 0.032 * rng.signed(p.seed, k + 4)) - pos[1];
  else if (p.yew) y = p.height * (0.714 - 0.344 * v + 0.242 * u + 0.045 * rng.signed(p.seed, k + 4)) - pos[1];
  else if (p.larch) y = rise * 0.29 + extension * (0.15 * u - 0.24 * p.droop * (1 - v));
  else if (p.giant) y = rise + extension * (0.32 * v - 0.19 * (1 - u));
  else if (p.layered || p.shortFork || p.swiss || p.patula) y = rise * 0.29;
  else y = rise;
  const step = add(m.radial(phi, extension * (p.spire ? 1.0 : p.narrow ? 0.42 : p.yew ? 0.66 : 0.87), y),
    [extension * ((p.swept ? 0.64 : 0.0) + (p.mountain ? 0.32 : 0.0)), 0.0, 0.0]);
  const radius = Math.min(main.radius * (0.46 - 0.26 * v), (axis.taper(main.radius, t, 1, p.tipRadius) * 0.9) / 1.28);
  const start = k + 5 + (p.treeForm?.fork || p.oak || p.poinciana || p.silk || p.stone || p.yew || p.form != null ? 1 : 0);
  const arch = p.willow ? 0.23 : -0.047 + rng.signed(p.seed, start - 1) * 0.13;
  const branch = axis.limb(p, start, pos, step, radius, 6, 7, 2, arch);
  const spines = p.thorn || p.babul ? Array.from({ length: (p.babul ? 5 : 2) + 1 }, (_, j) => {
    const z = start + 19 + j * 9;
    const u0 = 0.33 + 0.24 * (p.babul ? Math.trunc(j / 2) : j), sign = p.babul && j % 2 === 0 ? -1 : 1;
    const depth = p.height * (p.babul ? 0.009 : p.species === 'Hingot' ? 0.013 : 0.006);
    const direction = m.radial(phi + sign * (1.15 + 0.16 * rng.signed(p.seed, z)), depth, depth * (0.3 + 0.5 * rng.signed(p.seed, z + 1)));
    const spine = axis.limb(p, z + 2, axis.at(branch.axis, u0), direction, depth * 0.052, 2, 4, 3, 0.0);
    return { ...spine, fraction: u0, back: j + 1, ivory: p.babul };
  }) : [];
  const after = start + 19 + (p.babul ? 54 : p.thorn ? 27 : 0);
  const cluster = axis.at(branch.axis, 0.59);
  const light = 0.68 + 0.39 * rng.draw(p.seed, after) + 0.27 * u;
  const seed = p.growth != null ? p.seed : p.seed + 104729 * (i + 1) + 4441 * (f + 1);
  const buds = p.buds > 0 ? Math.trunc(Math.floor(p.shoots * p.buds + rng.draw(bxor(seed, 0x52ca2b), 0))) : 0;
  const shoots = [];
  for (let j = 0; j <= p.shoots + buds - 1; j++) {
    const extra = j >= p.shoots;
    const draw = extra || p.growth != null ? 0 : after + 1 + j * p.tipDraws;
    const slot = extra ? ((j - p.shoots) * (p.shoots === 5 ? 2 : 5) + seed) % p.shoots : j;
    if (p.growth == null || 1 - (slot + 1) / p.shoots <= 0.2 + p.development * 1.6)
      shoots.push(tip(p, branch, main.radius, phi, extension, u, v, draw, j, slot, extra, seed, cluster, light));
  }
  return { limb: { ...branch, fraction: t, ...(p.whorls ? { spray: { skip: true, whorls: true, cluster, tint: light + 0.18 } } : {}) },
    shoots: [...spines, ...(p.growth == null ? shoots : shoots.map((b, j) => ({ ...b, back: j + 1 + spines.length })))] };
}
function budget(p) {
  const fork_draws = 25 + (p.treeForm?.fork || p.oak || p.poinciana || p.silk || p.stone || p.yew || p.form != null ? 1 : 0) +
    p.shoots * p.tipDraws + (p.babul ? 54 : p.thorn ? 27 : 0);
  const rise_override = [p.treeForm?.rise, p.babul, p.wide, p.floss, p.poinciana, p.fig, p.shortFork, p.dawn, p.giant, p.oak, p.apple,
    p.species === 'Himalayan Rhododendron', p.ginkgo, p.aspen, p.silver, p.birch, p.redbud, p.chain, p.mangrove, p.thorn, p.crooked,
    p.species === 'Andean Oak'].some(truthy);
  const tiers = p.woodland?.tiers ?? null;
  const drawn = tiers != null || p.layered || p.kapok ? 1 : 0;
  const first = 4 + drawn + (p.species === 'Sweet Orange' ? 2
    : rise_override || (p.layered && !p.cedar && !p.maple) || p.swiss || p.patula || p.jack || p.bristle ? 1 : 0) +
    (p.treeForm?.arch != null || p.ginkgo || p.willow || p.chain || p.silver || p.stone || ((p.spire || p.redwood || p.larch) && p.woodland == null) ? 0 : 1);
  const total = p.puzzle ? 68 + 28 * p.forks
    : p.coast != null || p.parana || p.norfolk ? evergreen.draws(p) : first + 37 + fork_draws * p.forks;
  return { first, drawn, fork_draws, total };
}
// A fractured stem consumes a different number of random values. Plan
// those offsets in growth order before building the independent axes.
function plan(p, offset, tiers, b, acc, i) {
  const seed = p.growth == null ? p.seed : p.seed + 104729 * (i + 1);
  const k = p.growth == null ? acc.cursor : 0;
  const tier = tiers != null ? tiers[i] : null;
  const u = (i + 0.5 + rng.signed(seed, k) * 0.32) / p.branches;
  const a = tier != null ? tier.angle + offset + rng.signed(seed, k + 1) * 0.22 : i * 2.39996 + offset + rng.signed(seed, k + 1) * 0.44;
  const broken = conditions.fracture(p, u, a, (i * 0.754877666) % 1.0);
  const snag = truthy(p.bristle) && (p.growth == null || p.development > 0.5) && (i % 4 === 0 || (i % 3 === 0 && u > 0.64));
  // The central leader keeps the precomputed azimuth. A side leader
  // draws an extra bearing. Picking a bough replaces the normal reach draw.
  const extra = p.form == null ? 0 : i % p.leaderCount === 0 ? 2 : 3;
  const roots = broken || snag || p.habit === 'pollarded' ? 0 : leaders.root_draws(p, u);
  const omit = p.isPalm && ((p.habit === 'pollarded' && i % 3 !== 0) || (p.habit === 'pruned' && u < 0.28));
  const next = k + extra + roots + (omit ? 2 : broken ? 73 : p.isPalm ? palms.draws(p)
    : p.habit === 'pollarded' ? 487 : p.yucca || p.quiver || p.dragon ? yucca.draws(p, k) : snag ? b.first + 37 + 23 : b.total);
  return { cursor: next, items: [...acc.items, { i, tier, seed, k, u, a, broken, snag, roots, omit }] };
}
function envelope(p, u, arc, band) {
  const width = broadleaf.width(p, u, arc, band);
  if (p.woodland != null) return axis.at(p.woodland.widths, u);
  if (width != null) return width;
  if (p.oak) return (1 - u) ** 0.43 * (0.99 + 0.195 * arc);
  if (p.bristle) return (0.69 + 0.33 * arc) * (1 - 0.4 * u);
  if (p.swiss) return (0.87 + 0.26 * arc) * (1 - u) ** 0.52;
  if (p.patula) return (0.88 + 0.22 * arc) * (1 - u) ** 0.64 * (0.88 + 0.17 * Math.sin(37 * u));
  if (p.jack) return (1 - u) ** 0.42;
  if (p.larch) return (1 - u) ** (p.species === 'Tamarack' ? 0.79 : 0.67);
  if (p.cypress) return (0.966 + 0.079 * arc) * (1 - u) ** 0.31;
  if (p.redwood) return (1 - u) ** 0.59 * (0.81 + 0.29 * arc);
  if (p.bald) return (1 - u) ** 0.7;
  if (p.cedar) return (1 - u) ** 0.65;
  if (p.deodar) return (1 - u) ** 0.74;
  if (p.layered && !p.maple) return (1 - u) ** (p.blackPine ? 0.29 : 0.52);
  if (p.wide) return 1.06 - 0.74 * u;
  if (p.species === 'Southern Magnolia') return (1 - u) ** 0.5 * (0.99 + 0.15 * arc);
  if (p.floss) return 1.06 - 0.68 * u;
  if (p.poinciana) return 1 - 0.74 * u;
  if (p.stone) return 1.04 - 0.71 * u;
  if (p.spire) return (1 - u) ** 0.82;
  if (p.mangrove || p.redbud || p.chain) return 0.98 - 0.64 * u;
  if (p.aspen) return (0.88 + 0.55 * arc) * (1 - u) ** 0.43;
  if (p.mountain || p.andean) return 1.1 - 0.71 * u;
  if (p.silver) return (1 - u) ** 0.47 * (0.68 + 0.45 * arc);
  if (p.birch) return (1 - u) ** 0.52 * (0.57 + 0.28 * arc);
  if (p.species === 'Black Alder') return 0.68 * (1 - u) ** 0.48;
  if (p.willow) return 1 - 0.58 * u;
  if (p.apple || p.species === 'Himalayan Rhododendron') return (0.76 + 0.47 * arc) * (1 - 0.44 * u);
  if (p.species === 'Sweet Orange') return 0.43 + 0.69 * Math.sin(Math.PI * (0.062 + 0.934 * u)) ** 0.73;
  if (p.ginkgo) return (0.65 + 0.41 * arc) * (1 - u) ** 0.52;
  if (['European Beech', 'European Hornbeam'].includes(p.species)) return 0.58 + 0.49 * Math.sin(Math.PI * (u + 0.05)) - 0.39 * u;
  if (p.species === 'Mango') return (0.98 + 0.22 * arc) * (1 - 0.57 * u);
  if (p.species === 'Black Tupelo') return (1 - u) ** 0.61 * (0.79 + 0.41 * arc);
  if (p.species === 'Tawa') return 0.37 + 0.67 * Math.sin(Math.PI * (0.1 + 0.89 * u)) ** 0.68;
  return (1 - u) ** 0.47 * (0.84 + 0.27 * arc);
}
function initial_rise(p, u, a, band, base, k, drawn, left, jitter) {
  if (p.treeForm?.rise) return broadleaf.rise(p, u, a, band, base[1], jitter);
  if (p.swiss || p.patula) return p.height * (0.042 + p.lift * 0.22 + 0.02 * jitter);
  if (p.silk) return (p.height * (0.63 + 0.19 * u) - base[1]) * (0.51 + p.lift + 0.12 * jitter);
  if (p.wide) return left * (p.lift * (0.52 + 0.76 * u) + 0.15 * jitter) + (p.species === 'Blue Palo Verde' ? left * (0.125 * (1 - u) + 0.068 * Math.sin(a * 3)) : 0.0);
  if (p.floss) return left * (p.lift * (0.52 + 0.72 * u) + 0.17 * jitter);
  if (p.poinciana) return (p.height * (0.62 + 0.29 * u) - base[1]) * (0.47 + p.lift + 0.09 * jitter);
  if (p.stone) return (p.height * (0.77 + u * 0.15) - base[1]) * (p.lift + 0.46);
  if (p.cypress) return p.height * (1 - u) * p.lift * 0.119;
  if (p.yew) return p.height * (0.19 + p.lift * 0.29 + 0.39 * u) * (1 - 0.92 * u);
  if (p.redwood || p.bald) return p.height * (0.021 + (p.lift - 0.23) * 0.19 + 0.02 * jitter + 0.038 * u ** 18);
  if (p.larch) return p.height * (0.021 + 0.17 * (p.lift - 0.25) + 0.024 * jitter + 0.026 * u);
  if (p.giant) return p.height * (0.007 + 0.17 * (p.lift - 0.34) + 0.097 * u + 0.014 * jitter);
  if (p.dawn) return p.height * (0.034 + 0.16 * (p.lift - 0.4) + 0.041 * u + 0.012 * jitter);
  if (p.layered && !p.cedar && !p.maple) return p.height * (0.026 + 0.18 * (p.lift - 0.31) + 0.043 * jitter);
  if (p.spire || p.cedar) return p.height * (0.025 + (p.lift - 0.14) * 0.16 + 0.022 * rng.signed(p.seed, k + drawn + 3));
  if (p.mangrove || p.redbud || p.chain) return left * (p.lift * (0.66 + 0.51 * u) + 0.13 * jitter);
  if (p.babul) return (p.height * (0.405 + 0.56 * u + 0.043 * jitter) - base[1]) * (0.68 + p.lift);
  if (p.thorn) return (p.height * (0.34 + 0.6 * u + 0.087 * jitter) - base[1]) * (0.57 + p.lift);
  if (p.crooked) return (p.height * (0.64 + 0.29 * u + 0.105 * jitter) - base[1]) * (0.47 + p.lift);
  if (p.species === 'Andean Oak') return (p.height * (0.186 + 0.72 * u + 0.058 * jitter) - base[1]) * (0.43 + p.lift);
  if (p.birch) return left * (p.lift * (0.39 + 0.35 * u) + 0.077 * jitter);
  if (p.silver) return left * (p.lift * (0.54 + 0.36 * u) + 0.145 * jitter);
  if (p.aspen) return left * (0.38 * p.lift + 0.22 * u + 0.086 * jitter);
  if (p.oak) return left * (p.lift * (0.26 + 0.92 * u) + 0.1 * rng.signed(p.seed, k + 4));
  if (p.apple || p.species === 'Himalayan Rhododendron') return (p.height * (0.73 + 0.26 * u) - base[1]) * (0.26 + 0.5 * p.lift + 0.095 * rng.signed(p.seed, k + 4));
  if (p.species === 'Sweet Orange') return p.height * (0.04 + 0.12 * u + 0.04 * rng.signed(p.seed, k + 5));
  if (p.ginkgo) return left * (0.41 * p.lift + 0.047 * rng.signed(p.seed, k + 4) + 0.29 * u);
  return left * (p.lift * (0.71 + 0.27 * u) + 0.15 * u + 0.115 * rng.signed(p.seed, k + drawn + 3));
}
function branch(p, trunk, stem, item, b) {
  const i = item.i, tier = item.tier, u = item.u;
  const arm = p.form != null ? australian.bough(p, trunk, i % p.leaderCount, p.leaderCount, item) : null;
  const a = arm?.a ?? item.a;
  const k = item.k + (arm == null ? 0 : stem === 0 ? 2 : 3);
  const first = b.first, drawn = b.drawn, fork_draws = b.fork_draws, tiers = p.woodland?.tiers ?? null;
  const band = tiers != null ? (Math.floor(u * tiers) + 0.45 + 0.17 * rng.signed(p.seed, k + 2)) / tiers
    : p.kapok ? (Math.floor(u * 4) + 0.4 + 0.15 * rng.signed(p.seed, k + 2)) / 4
    : p.layered ? (Math.floor(u * 6) + 0.46 + 0.14 * rng.signed(p.seed, k + 2)) / 6 : u;
  const level = tier != null ? u + (tier.t - u) * 0.2 : p.nativeBoughs ? u + (band - u) * 0.26 : band;
  const t = arm != null ? arm.fraction : p.high ? 0.74 + 0.21 * p.start + u * (0.25 - 0.21 * p.start)
    : p.start + (0.986 - p.start) * (p.woodland?.bole != null ? 0.33 + 0.67 * level : level);
  const base = axis.at(trunk.axis, t);
  const arc = Math.sin(Math.PI * u);
  const profile = envelope(p, u, arc, band) * (p.species === 'River Birch' ? 0.76 : 1.0) *
    (p.crown != null ? p.crown.lower + (p.crown.upper - p.crown.lower) * u : 1.0);
  const reach = arm != null ? arm.reach : p.height * p.spread * profile * (0.87 + (0.11 + 0.28 * p.irregularity) * rng.signed(p.seed, k + drawn + 2));
  const left = p.height - base[1];
  const jitter = rng.signed(p.seed, k + drawn + 4);
  const initial = initial_rise(p, u, a, band, base, k, drawn, left, jitter);
  const rise = arm != null ? arm.rise : initial * (p.bristle ? 0.67 + 0.52 * jitter : p.jack ? 0.74 + 0.42 * jitter : 1.0) -
    reach * or(p.woodland?.lowerDrop, 0.0) * (1 - u) ** 2;
  if (p.growth != null) unported('grown crowns');
  const expansion = 1.0;
  const length = Math.sqrt(reach * reach + (rise * p.lateral) ** 2.0) * expansion;
  const bias = p.mountain ? 0.48 : (p.andean && !p.crooked) || p.bristle || p.species === 'Sea Grape' ? 0.3
    : p.species === 'Lenga Beech' ? 0.58 : p.species === 'Snow Gum' ? 0.43 : 0.0;
  const step = add(m.radial(a, reach * (p.umbrella ? 0.96 : 0.77), rise * (p.umbrella ? 0.97 : 0.83)),
    [reach * (bias + (p.blackPine ? 0.36 : p.swept ? 0.56 : 0.0)), 0.0, 0.0]);
  const radius = arm != null ? p.radius * arm.radius : p.radius * Math.sqrt(expansion) * (p.high || p.woodland?.bole != null ? 0.46 - 0.2 * u : 0.48 - 0.405 * u) *
    (p.spire || p.redwood ? 0.44 : p.oak || p.species === 'American Sycamore' ? 1.04 : 1.0);
  const arch = arm != null ? p.form.bend * (0.112 * rng.signed(p.seed, k + first - 1) + (p.form.fill ? 0.073 : -0.026))
    : p.treeForm?.arch != null ? p.treeForm.arch : p.silver ? 0.13 + 0.16 * (1 - u) * p.droop : p.ginkgo ? -0.093 * (1 - u)
    : p.woodland != null ? p.woodland.arch * (1 - 0.55 * u) + 0.027 * rng.signed(p.seed, k + first - 1) : p.chain ? 0.18 : p.willow ? 0.24
    : p.stone || p.larch || p.patula ? -0.12 : p.spire || p.redwood ? -0.09
    : (p.oak ? 0.094 - 0.123 * u : 0.0) - 0.012 + 0.087 * rng.signed(p.seed, k + first - 1);
  const main = axis.limb(p, k + first, base, step, radius, 12, p.close ? 24 : 16, 1, arch);
  const bare = p.dieback != null && (i * 0.414214 + 0.47) % 1.0 < p.dieback * (1 - u);
  const hanging = item.roots > 0 && !bare ? leaders.hanging(p, main, k + first + 37, a) : [];
  let forks;
  if (bare) forks = [];
  else if (item.snag) {
    const prong = m.radial(a - 0.6, p.height * 0.089, p.height * (0.12 + 0.08 * rng.signed(p.seed, k + first + 37)));
    const size = Math.min(radius * 0.38, (axis.taper(radius, 0.68, 1, p.tipRadius) * 0.9) / 1.28);
    const limb = axis.limb(p, k + first + 38, axis.at(main.axis, 0.68), prong, size, 7, 6, 2, -0.07);
    forks = [{ limb: { ...limb, fraction: 0.68 }, shoots: [] }];
  } else forks = Array.from({ length: p.forks }, (_, f) => fork(arm == null ? p:{ ...p, edge: arm.edge }, main, u, a, length, k + first + 37 + item.roots + f * fork_draws, i, f));
  const back = cumsum([1 + hanging.length, ...forks.map((q) => 1 + q.shoots.length)]);
  return [{ ...main, fraction: t, stem, ...(p.whorls && p.shape === 'redbud' && !bare && !item.snag
    ? { spray: { skip: true, whorls: true, cluster: base, tint: 1.19 } } : {}) },
  ...hanging, ...forks.flatMap((q, f) => [{ ...q.limb, back: back[f] }, ...q.shoots])];
}
export function grow(recipe) {
  const host = leaders.grow(recipe);
  const base = recipe.form != null ? australian.scaffold(recipe, host) : recipe.yucca ?
    { ...host, axes: [{ ...host.axes[0], spray: { rosette: true, a: 0, tilt: 0 } }, ...host.axes.slice(1)] } : host;
  const p = { ...recipe, leaderCount: base.stems.length, first: base.cursor + 1,
    tipDraws: recipe.willow || recipe.silver ? 30 : recipe.thorn || recipe.patula || recipe.larch || recipe.dawn || recipe.gumFork ? 15 : 14 };
  const offset = rng.signed(p.seed, base.cursor) * Math.PI;
  const tiers = (p.spire || p.shortFork || p.profile.spruce != null) && p.nativeBoughs && p.woodland?.tiers == null ? shoots.tiers(p) : null;
  const b = budget(p);
  if (p.growth != null) unported('grown crowns');
  let layout = { cursor: p.first, items: [] };
  for (let i = 0; i <= p.branches - 1; i++) layout = plan(p, offset, tiers, b, layout, i);
  if (p.branchSketch != null) unported('drawn branch sketches');

  const axes = [...base.axes, ...layout.items.flatMap((item) => {
    const stem = base.stems[item.i % base.stems.length];
    if (item.omit) return [];
    if (item.broken) return conditions.broken(p, base.axes[0], item.k, item.u, item.a);
    if (p.traveller) return fans.paddle(p, base.axes[0], item);
    if (p.fanPalm) return fans.fan(p, base.axes[stem], stem, item);
    if (p.isPalm) return palms.frond(p, base.axes[stem], stem, item);
    if (p.habit === 'pollarded') return conditions.pollard(p, base.axes[0], item.k, item.u, item.a);
    if (p.coast != null) return evergreen.monterey(p, base.axes[0], item);
    if (p.yucca || p.quiver || p.dragon) return yucca.arm(p, base.axes[0], item);
    if (p.puzzle) return evergreen.whorl(p, base.axes[0], item, offset);
    if (p.parana || p.norfolk) return evergreen.araucaria(p, base.axes[0], item, offset);
    return branch(p, base.axes[stem], stem, item, b);
  })];
  const stalks = p.species === 'Cannonball Tree' && p.paired && !p.juvenile ? leaders.stalks(p, base.axes[0], layout.cursor) : [];
  if (p.isPalm) return axes;
  return [...axes, ...stalks, ...stubs.grow(p, base.axes[0], offset)];
}
