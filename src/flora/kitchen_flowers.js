// Port of home_flora/kitchen_flowers.ls. Flower units for the Plant kitchen
// crops. All distances are mm. Preserve the base of each ovary across
// flowering, fruit set and senescence.
import * as g from './geometry.js';
import * as b from './florist_bloom.js';
import * as p from './petals.js';
import * as fruit from './kitchen_fruit.js';
import * as life from '../botany/reproduction.js';
import { add, sub, mul, max, min, unique, eq } from '../lambda/core.js';

const TURN = 2.39996323;
const WINE = [0.31, 0.049, 0.13];
const POLLEN = [0.96, 0.68, 0.13];

function petals(s, base) {
  const f = s.flower, d = s.diameter, aperture = s.opening;
  const n = f === 'cross' ? 4 : ['bell', 'globe'].includes(f) ? 6 : f === 'ray' ? 17 : 5;
  const narrow = ['cross', 'star', 'globe'].includes(f);
  const throat = f === 'mallow' ? WINE : s.form === 'tomatillo' ? [0.27, 0.17, 0.09]
    : f === 'ray' ? [0.32, 0.25, 0.69] : s.form === 'bottle' ? [0.64, 0.77, 0.36] : f === 'squash' ? [0.97, 0.61, 0.08] : p.mix(s.petal, POLLEN, 0.34);
  const lift = f === 'bell' ? 1.23 : s.form === 'butternut' ? 0.92 : ['luffa', 'bitter'].includes(s.form) ? 0.23 : ['squash', 'mallow'].includes(f) ? 0.55 : f === 'ray' ? 0.14 : 0.29;
  const width = f === 'cross' ? 0.28 + 0.11 * g.random(s.seed) : f === 'globe' ? 0.21 : f === 'ray' ? 0.123 : ['bitter', 'luffa'].includes(s.form) ? 0.43 : f === 'star' ? 0.31 : f === 'bell' ? 0.25 : 0.54;
  const rows = f === 'bell' ? 16 : d < 12 ? 5 : 12;
  const cols = ['rocket', 'daikon'].includes(s.form) ? 22 : f === 'bell' ? 10 : d < 12 ? 4 : 10;
  const out = [];
  for (let i = 0; i <= n - 1; i++) {
    const a = (i * g.TAU) / n + 0.096 * Math.sin(i + s.seed);
    const angle = lift + 0.17 * (g.random(s.seed + 19 * i) - 0.5) + (1 - aperture) * (1.5 - lift) + 0.089 * Math.sin(37 * i);
    const len0 = d * (f === 'bell' ? 0.99 : f === 'squash' ? 0.68 : 0.53) * (0.92 + 0.13 * g.random(i + s.seed));
    const points = [];
    for (let j = 0; j <= rows; j++)
      for (let k = 0; k <= cols; k++) {
        const t = j / rows, x = (2 * k) / cols - 1;
        const arch = Math.sin(3.14159 * t);
        const edge = f === 'ray' ? 0.21 + 0.67 * t + 0.25 * arch
          : 0.034 + arch ** (f === 'star' ? 0.82 : f === 'mallow' ? 0.42 : 0.58) * (narrow ? 0.68 + 0.61 * t : 0.65 + 0.74 * t);
        const side = d * x * width * 0.5 * edge * (0.53 + 0.47 * aperture);
        const notch = f === 'ray' ? 0.035 * t ** 5 * Math.cos(x * 15.7) : 0.0;
        const reach = len0 * (t - notch), curl = 0.11 * x * x * arch + 0.019 * Math.sin(11 * x + 5 * t + i) * t + 0.05 * x * t;
        const frill = f === 'squash' ? t ** 3 * (0.063 * Math.sin(11 * x + i) + 0.036 * Math.cos(18 * x + 7 * i)) : 0.0;
        const up = Math.sin(angle) * reach + len0 * (frill + curl + 0.17 * arch * (narrow ? 0.29 : 1.0));
        const radial = Math.cos(angle) * reach + len0 * (0.032 + 0.13 * arch * (1 - aperture) + (f === 'bell' ? 0.097 * arch : 0.0));
        const point = add(add(base, g.radial(a, radial, up)), g.radial(a + 1.571, side, 0));
        const black = f === 'mallow' || s.form === 'tomatillo' ? min(1.0, max(0.0, 9 * t - 1.9 + 0.29 * x * x)) : t ** 0.45;
        const line = ['rocket', 'daikon'].includes(s.form)
          ? (s.form === 'rocket' ? 0.78 : 0.35) * max(0.0, Math.cos(11 * x + 0.28 * Math.sin(8 * t))) ** 7 * arch : 0.0;
        const pigment = p.mix(p.mix(throat, s.petal, black), WINE, line);
        points.push(g.vertex(point, b.paint(mul(pigment, 0.953 + 0.045 * Math.cos(19 * x + 3 * t) + 0.029 * arch))));
      }
    out.push(g.grid(rows, cols, false, points));
  }
  return out;
}
// Raised standard with guide markings that fan out from the keel.
function banner(s, span, lift, base) {
  const d = s.diameter;
  const vein = ['snow', 'fava', 'mung'].includes(s.form) ? 0.22 : 0.43;
  const guide = s.form === 'peanut' ? [0.96, 0.39, 0.03] : ['cowpea', 'yard', 'winged'].includes(s.form) ? [0.94, 0.86, 0.43] : base;
  const points = [];
  for (let j = 0; j <= 21; j++)
    for (let k = -16; k <= 16; k++) {
      const t = j / 21, x = k / 16;
      const belt = 0.008 + Math.sin(3.14159 * t) ** 0.5, fold = belt * (0.18 * x * x + 0.037 * Math.cos(9 * x + t) * t);
      const h = t + belt * (0.013 * Math.sin(x * 17) - 0.042 * t ** 3 * Math.cos(5 * x));
      const pt = [span * (0.53 * x * belt + 0.017 * Math.sin(t * 7)), d * (0.85 * h * Math.sin(lift) + 0.16 * belt),
        d * (fold - 0.85 * h * Math.cos(lift))];
      const stripes = max(0.0, Math.cos(17 * x + t * 1.6)) ** 4 * belt;
      const pigment = p.mix(guide, s.petal, min(1.0, 0.25 * x * x + 1.75 * t));
      points.push(g.vertex(pt, b.paint(mul(p.mix(pigment, WINE, vein * stripes * (1 - t)), 0.91 + 0.09 * belt))));
    }
  return g.grid(21, 32, false, points);
}
function pea(s) {
  const d = s.diameter, c = s.petal;
  const wing = s.form === 'peanut' ? [0.99, 0.54, 0.04] : s.form === 'fava' ? [0.19, 0.083, 0.16] : s.form === 'pigeon' ? [0.72, 0.23, 0.12] : mul(c, [0.83, 0.78, 0.98]);
  const a = 1.43 - s.opening * (0.37 + 0.29 * g.random(s.seed));
  const span = d * (s.form === 'peanut' ? 1.43 : 0.94 + 0.27 * g.random(s.seed + 37));
  const out = [banner(s, span, a, wing)];
  for (const i of [-1, 1]) {
    out.push(b.blade(p.ZERO, 0.84 * i, d * 0.64, d * 0.55, 0.41 + 0.61 * (1 - s.opening), -0.23, wing, c, 0.58, 0.32, 12));
    if (s.form === 'fava') out.push(b.blade(p.ZERO, 0.84 * i, d * 0.39, d * 0.26, 0.54, -0.22, wing, [0.1, 0.066, 0.11], 0.63, 0.27, 9));
    out.push(b.blade(p.ZERO, 0.19 * i, d * 0.56, d * 0.36, 0.24, 0.23, wing, p.mix(c, p.CREAM, 0.51), 0.68, 0.32, 14));
  }
  return out;
}
function funnel(s) {
  const d = s.diameter;
  const points = [];
  for (let i = 0; i <= 20; i++)
    for (let j = 0; j <= 39; j++) {
      const t = i / 20, a = (-g.TAU * j) / 40;
      const r = d * (0.052 + 0.45 * t ** 2.7 * s.opening) * (1 + 0.087 * Math.cos(5 * a));
      const pt = g.radial(a, r, d * (0.76 * t + 0.068 * Math.cos(5 * a) * t ** 5));
      const col = p.mix([0.33, 0.047, 0.31], s.petal, min(1.0, t ** 1.6 * 1.23));
      points.push(g.vertex(pt, mul(col, 0.927 + 0.073 * Math.cos(a * 5 + 1.27 * t))));
    }
  return g.grid(20, 40, true, points);
}
function center(s, base) {
  const male = s.sex === 'male', female = s.sex === 'female', d = s.diameter;
  const f = s.flower;
  const n = female ? 0 : f === 'mallow' ? 26 : f === 'ray' ? 15 : ['globe', 'bell', 'cross'].includes(f) ? 6 : f === 'squash' ? 3 : 5;
  const middle = f === 'mallow' ? 0.63 : f === 'bell' ? 0.76 : f === 'squash' ? 0.45 : 0.29;
  const shaft = add(base, [0, d * middle, 0]);
  const knob = f === 'mallow' ? [0.68, 0.049, 0.07] : [0.77, 0.82, 0.32];
  const out = [];
  if (!male) {
    out.push(g.tube([base, shaft], [0.058 * d, 0.027 * d], 6, p.mix(s.petal, p.CREAM, 0.51)));
    for (let j = 0; j <= (f === 'mallow' ? 4 : female ? 2 : 0); j++)
      out.push(b.oval(add(shaft, g.radial(j * TURN, d * 0.032, 0)), 0.037 * d, 0.041 * d, knob, 5));
  }
  for (let i = 0; i <= n - 1; i++) {
    const a = (i * g.TAU) / n;
    const root = f === 'mallow' ? add(base, [0, (0.33 + (0.17 * i) / n) * d, 0]) : base;
    const height = f === 'mallow' ? 0.067 : middle * (0.69 + 0.18 * Math.sin(i));
    const pt = add(root, g.radial(a, d * (f === 'mallow' ? 0.091 : f === 'squash' ? 0.065 : 0.109) * s.opening, height * d));
    out.push(g.tube([root, pt], [(f === 'squash' ? 0.056 : 0.014) * d, (f === 'squash' ? 0.037 : 0.009) * d], 4, p.CREAM),
      b.oval(pt, (f === 'squash' ? 0.061 : 0.025) * d, (f === 'squash' ? 0.112 : 0.041) * d, f === 'ray' ? [0.31, 0.21, 0.64] : POLLEN, f === 'squash' ? 11 : 4));
  }
  return out;
}
function spikelet(s) {
  const d = s.diameter;
  const out = [];
  for (let j = 0; j <= 3; j++)
    out.push(b.blade(p.ZERO, j * TURN, d * (1.1 - 0.14 * j), 0.26 * d, 1.36, 0.16, s.green, s.petal, 0.84, 0.29, 9));
  for (let j = 0; j <= 2; j++) {
    const a = (j * g.TAU) / 3, pt = g.radial(a, d * 0.26, d * 0.49);
    out.push(g.tube([mul([0, 0.61, 0], d), add(pt, mul(mul([0, 0.61, 0], d), 0.39)), pt], [0.014 * d, 0.011 * d, 0.009 * d], 4, p.CREAM),
      b.oval(pt, 0.034 * d, 0.105 * d, POLLEN, 7));
  }
  return out;
}
// Tiny umbels carry paired styles. The pistillate spinach flowers have
// projecting stigmas and no stamens. A button is a head of disc florets.
function small(s) {
  const d = s.diameter, f = s.flower;
  const female = s.sex === 'female', n = f === 'cluster' && s.form === 'spinach' ? 4 : 5;
  const core = p.mix(s.green, s.petal, 0.58);
  const out = [b.oval([0, 0.121 * d, 0], 0.186 * d, 0.139 * d, core, 17)];
  if (s.sex !== 'male')
    for (let j = 0; j <= (female ? 3 : 1); j++) {
      const a = j * TURN;
      out.push(g.stalk([[0, 0.14 * d, 0], g.radial(a, 0.051 * d, 0.28 * d), g.radial(a, 0.18 * d, 0.42 * d)],
        [0.024 * d, 0.016 * d, 0.009 * d], 5, core, p.CREAM));
    }
  for (let j = 0; j <= n - 1; j++) {
    const a = (j * g.TAU) / n, tip = g.radial(a + 0.49, d * s.opening * 0.31, 0.27 * d);
    out.push(b.blade(p.ZERO, a, (0.51 + 0.024 * Math.cos(s.seed + j)) * d, 0.36 * d, 1.42 - s.opening * 1.08, 0.051, core, s.petal, 0.49, 0.16, 12));
    if (!female) out.push(g.tube([p.ZERO, tip], [0.013 * d, 0.009 * d], 4, p.CREAM), b.oval(tip, 0.033 * d, 0.051 * d, POLLEN, 6));
  }
  return out;
}
function button(s) {
  const d = s.diameter;
  const rim = p.mix(s.green, s.petal, 0.49);
  const out = [b.oval([0, d * 0.27, 0], d * 0.39, d * 0.35, s.green, 16)];
  for (let i = 0; i <= 11; i++) {
    const a = i * TURN;
    out.push(b.blade(g.radial(a, 0.13 * d, 0.10 * d), a, 0.63 * d, 0.32 * d, 0.49 + 0.018 * i, 0.69, s.green, rim, 0.54, 0.28, 8));
  }
  for (let j = 0; j <= 16; j++) {
    const t = Math.sqrt(j / 17), a = j * TURN, at = g.radial(a, t * 0.31 * d, 0.36 * d);
    const tip = add(at, g.radial(a, t * 0.074 * d, d * (0.29 + 0.13 * s.opening - 0.12 * t * t + 0.035 * Math.sin(19 * j))));
    const points = [];
    for (let i = 0; i <= 6; i++)
      for (let k = 0; k <= 14; k++) {
        const u = i / 6, v = (-g.TAU * k) / 15;
        const teeth = Math.cos(5 * v) * u ** 4, r = d * (0.053 + 0.046 * u ** 3 * s.opening + 0.014 * teeth);
        points.push(g.vertex(add(p.mix(at, tip, u), g.radial(v, r, 0.031 * d * teeth)),
          mul(p.mix(rim, s.petal, u), 0.93 + 0.07 * teeth)));
      }
    out.push(g.grid(6, 15, true, points), b.oval(add(tip, [0, 0.018 * d, 0]), 0.035 * d, 0.054 * d, POLLEN, 7));
  }
  return out;
}
function lip(s) {
  const d = s.diameter;
  const tip = [0, 0.45 * d, 0];
  const out = [g.stalk([p.ZERO, tip], [0.081 * d, 0.173 * d], 10, s.green, s.petal)];
  for (let j = -2; j <= 2; j++) {
    const a = j * 1.26, upper = Math.abs(j) === 2;
    out.push(b.blade(tip, a, (upper ? 0.46 : 0.34) * d, 0.36 * d, 1.44 - s.opening * (upper ? 0.81 : 1.41),
      -0.13, s.petal, p.mix(s.petal, p.CREAM, 0.32), 0.46, 0.17, 15));
  }
  for (const j of [-1, 1])
    for (const i of [0, 1]) {
      const end = add(tip, [j * (0.12 + 0.096 * i) * d, (0.46 - 0.13 * i) * d, (0.096 - 0.13 * i) * d]);
      out.push(g.stalk([tip, sub(p.mix(tip, end, 0.58), [0, 0.01 * d, 0.048 * d]), end], [0.014 * d, 0.011 * d, 0.008 * d], 5, s.petal, p.CREAM),
        b.oval(end, 0.029 * d, 0.046 * d, WINE, 10));
    }
  for (const j of [-1, 1])
    out.push(g.tube([tip, add(tip, [0, 0.44 * d, 0.07 * d]), add(tip, [j * 0.059 * d, 0.54 * d, 0.17 * d])], [0.013 * d, 0.01 * d, 0.004 * d], 5, p.CREAM));
  return out;
}
function scales(s) {
  const out = [];
  for (let i = 0; i <= 44; i++) {
    const a = i * TURN, t = i / 44, base = g.radial(a, 47 * Math.sqrt(t), 23 * t);
    out.push(b.blade(base, a, 86 - 39 * t, 47 - 18 * t, 0.55 + 0.73 * t, 0.41, mul(s.green, 0.84), p.mix(s.green, [0.44, 0.27, 0.37], 0.46), 0.59, 0.21, 11));
  }
  return out;
}
function thistle(s) {
  const col = s.petal;
  const base = b.oval([0, 27, 0], 49, 29, s.green, 19);
  if (s.opening < 0.47) {
    const out = [base, b.oval([0, 54, 0], 47, 44, s.green, 24)];
    for (let i = 0; i <= 50; i++) {
      const t = i / 50, a = TURN * i, radius = 43 * Math.sin(0.48 + t * 2.03);
      const start = g.radial(a, radius, 5 + 63 * t);
      out.push(b.blade(start, a, 66 - 24 * t, 46 - 15 * t, 0.69 + 1.03 * t, 0.52, mul(s.green, 0.67), s.rib, 0.72, 0.26, 12));
    }
    return out;
  }
  const out = [base, ...scales(s)];
  for (let i = 0; i <= 292; i++) {
    const t = Math.sqrt(i / 293), a = i * TURN;
    const pt = g.radial(a, 39 * t, 50), end = g.radial(a, (42 + 17 * s.opening) * t, 62 + (41 - 11 * t * t + 7 * g.random(i)) * s.opening);
    out.push(g.stalk([pt, mul(add(pt, end), 0.5), end], [1.64, 1.58, 0.63], 5, s.green, col),
      g.tube([end, add(end, g.radial(a, t * 6, 7))], [0.67, 0.15], 4, mul(col, 0.81)));
  }
  return out;
}
export function flower(s) {
  const d = s.diameter, f = s.flower;
  const female = f === 'squash' && s.sex === 'female';
  const at = female ? [0, 0.66 * d, 0] : p.ZERO;
  const coronet = ['cluster', 'umbel'].includes(f) ? small(s)
    : f === 'grass' ? spikelet(s) : f === 'button' ? button(s) : f === 'lip' ? lip(s)
    : f === 'thistle' ? thistle(s) : f === 'pea' ? pea(s)
    : f === 'funnel' ? [funnel(s), ...center(s, at)]
    : [...petals(s, at), ...center(s, at)];
  const sepals = d < 9 || f === 'thistle' ? [] : [0, 1, 2, 3, 4].map((i) =>
    b.blade(at, (i * g.TAU) / 5, 0.23 * d, 0.076 * d, 0.17, -0.16, s.green, mul(s.green, 1.26), 0.89, 0.21, 5));
  return g.merge([...sepals, ...coronet, ...(female ? [b.oval([0, 0.33 * d, 0], d * 0.164, 0.37 * d, mul(s.green, 1.12), 10)] : [])]);
}
export function groups(s, sites) {
  const ripe = s.bloomStage > 100;
  const scale = ripe ? life.scale(s) : s.form === 'artichoke' ? 0.81 + 0.19 * s.opening : 0.54 + 0.46 * s.opening;
  const sexes = unique(sites.map((u) => u.sex));
  return sexes.filter((sex) => !ripe || life.fertile(sex)).map((sex) => {
    const units = sites.filter((u) => eq(u.sex, sex));
    const poses = units.map((u) => p.scaled(u.at, u.a, -(ripe ? u.axis : u.pitch), scale * u.size));
    const q = { ...s, sex };
    const mesh = ripe ? fruit.mesh(q) : flower(q);
    return {
      ...p.group(ripe && s.fruit === 'bulbil' ? 'bulbil' : ripe ? 'fruit-' + s.fruit : 'flower-' + s.flower, mesh, poses), sex,
      tints: units.map((u) => mul([1.0, 1.0, 1.0], 0.8 + 0.2 * g.random(u.key + 11))),
    };
  });
}
