// Port of plant/kitchen_leaves.ls. Leaf units in mm. +Z follows the midrib.
// Instances vary in age, orientation and scale, with three independent
// margin and fold patterns.
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as b from '../flora/florist_bloom.js';
import { add, mul, max, min, idiv } from '../lambda/core.js';

const TURN = 2.39996323;

function margin(s, t, k) {
  const f = s.blade;
  const a = Math.sin(3.14159 * t);
  let notch;
  if (['lobed', 'thistle'].includes(f)) {
    const teeth = f === 'thistle' ? 7 : s.form === 'rocket' ? 4 : 3;
    notch = 1 - (f === 'thistle' || s.form === 'rocket' ? 0.78 : 0.43) * max(0.0, Math.cos(6.283 * teeth * t + 0.23 * k)) ** 3 * (1 - t ** 4);
  } else if (s.form === 'endive') notch = 1 - 0.66 * max(0.0, Math.cos(t * 42)) ** 3 + 0.086 * Math.sin(85 * t + k);
  else if (f === 'frill') notch = 1 + 0.096 * Math.sin(39 * t + k) + 0.064 * Math.sin(66 * t - k);
  else if (f === 'toothed') notch = 1 + 0.073 * Math.sin(37 * t);
  else notch = 1.0;
  const scale = f === 'strap' ? (1 - 0.98 * t ** 3) ** 0.67
    : f === 'spear' ? a ** 0.88 * (1.18 - 0.47 * t)
    : ['spoon', 'savoy', 'round', 'frill'].includes(f) ? a ** 0.46 * (0.55 + 0.84 * t)
    : f === 'arrow' ? a ** 0.68 * (1.34 - 0.8 * t) + 0.22 * (1 - t) ** 6
    : ['heart', 'cordate'].includes(f) ? a ** 0.64 * (1.33 - 0.79 * t)
    : a ** 0.64 * (f === 'lobed' ? 0.48 + 0.93 * t : 1.0);
  return 0.004 + scale * notch;
}
// A single continuous fan around the petiole. Each sector has its own
// primary vein, lateral branches and sinus separating the adjacent lobes.
function palmate(s, k) {
  const bitter = s.form === 'bitter', okra = s.form === 'okra', squash = s.form === 'butternut';
  const depth = bitter ? 0.67 : okra ? 0.43 : s.form === 'luffa' ? 0.32 : 0.21;
  const sectors = bitter ? 7 : 5;
  const half = sectors * 8;
  const tone = mul(s.green, 0.93 + 0.14 * g.random(k + 53));
  const roll = 0.13 * Math.sin(k);
  const points = [];
  for (let i = 0; i <= 18; i++)
    for (let j = -half; j <= half; j++) {
      const t = 0.009 + (0.991 * i) / 18, u = j / half, sector = j / 16;
      const v = Math.abs(sector - Math.floor(sector + 0.5)) * 2, main = max(0.0, 1 - 7 * v);
      const a = u * 2.64 + 0.046 * Math.sin(5 * u + k), finger = 1 - depth * v ** (bitter ? 2.5 : 1.61);
      const teeth = 0.036 * Math.sin(j * 2.6 + k) + 0.021 * Math.cos(j * 1.32 + k) + 0.042 * Math.sin(a * 11 + k);
      const arc = (1 - 0.54 * Math.abs(u)) * (1 + teeth) * finger * (1 - Math.abs(u) ** 18 * 0.87);
      const r = t * arc, network = Math.cos(31 * r - 5.6 * v - 1.17 * v * v);
      const side = max(0.0, network) ** 5;
      const mottle = squash ? 0.49 * max(0.0, Math.cos(26 * r + 6 * a) * Math.sin(11 * a + k) + 0.35 * side - 0.46) : 0.0;
      const vein = main * (1 - t * 0.65) * 0.72 + side * (1 - v) * 0.31;
      const color = p.mix(tone, s.rib, min(1.0, vein + mottle));
      const x = 0.82 * r * Math.sin(a), z = r * Math.cos(a);
      const y = -0.24 * r * r + roll * x + 0.072 * t * v * arc + 0.044 * r * Math.sin(5 * a + 4 * t + k) - 0.008 * side * t;
      const point = [s.width * x, s.length * y, s.length * z];
      points.push(g.vertex(point, b.paint(mul(color, 0.83 + 0.13 * t + 0.064 * Math.cos(9 * r + a) + 0.033 * Math.sin(j + 8 * r)))));
    }
  return g.grid(18, 2 * half, false, points);
}
function simple(s, k) {
  const f = s.blade, l = s.length, w = s.width;
  const ruffled = f === 'frill', cupped = s.shoot === 'head';
  const heart = ['heart', 'cordate', 'arrow'].includes(f);
  const bumpy = ['crinkle', 'savoy', 'frill', 'arrow'].includes(f);
  const vein = f === 'strap' ? 0.22 : ['chard', 'napa', 'bok', 'radicchio'].includes(s.form) ? 0.91 : 0.5;
  const n = ruffled || ['thistle', 'lobed'].includes(f) ? 48 : 30;
  const cols = bumpy || cupped ? 18 : 12;
  const bend = cupped ? 0.35 : f === 'strap' ? -0.27 - 0.46 * g.random(k) : -0.14 - 0.19 * g.random(k);
  const tone = mul(s.green, 0.88 + 0.16 * g.random(k + 53));
  const points = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, m = margin(s, t, k);
    const wave = Math.sin(6 * t + k), twist = 0.16 * Math.sin(k + 3 * t);
    for (let j = 0; j <= cols; j++) {
      const x = (2 * j) / cols - 1, u = Math.abs(x), d = u * m;
      const rib = Math.cos(6.283 * (t * (f === 'strap' ? 1 : 8) - 0.93 * d - 0.24 * d * d));
      const network = f === 'strap' ? Math.cos(29 * x) : max(0.0, rib) ** 8;
      const highlight = j * 2 === cols ? vein * (1 - 0.7 * t) : (0.13 + 0.25 * vein) * network * (1 - u);
      const green = p.mix(tone, s.rib, highlight);
      const ivory = s.form === 'radicchio' ? 0.57 * network * (1 - u) + 0.44 * max(0.0, 1 - 7 * u) * (1 - t) : 0.0;
      const colour = cupped ? p.mix(green, s.rib, min(1.0, 0.67 * (1 - t) ** 2 + 0.18 * network * (1 - u) + ivory)) : green;
      const ripple = 0.61 * Math.sin(52 * t + 6 * x + k) + 0.39 * Math.cos(91 * t + 8 * x);
      const bullae = bumpy ? 0.024 * Math.cos(21 * x + 2 * wave) * (1 - rib) * d : 0.0;
      const edge = (ruffled ? 0.089 : bumpy ? 0.047 : 0.018) * ripple * d * d;
      const side = w * (0.5 * x * m * (1 + 0.042 * wave * x) + 0.022 * t * wave);
      const y = bend * l * t * t + w * (0.059 * d + twist * x * m + edge + bullae + (cupped ? 0.22 : 0.049) * d * d - 0.009 * network);
      const z = l * (t + (heart ? -0.31 * d * d * (1 - t) ** 3 : cupped ? -0.16 * t ** 3 : 0.0));
      points.push(g.vertex([side, y, z], b.paint(mul(colour, 0.84 + 0.16 * t + 0.043 * wave + 0.04 * rib + 0.04 * ripple))));
    }
  }
  return g.grid(n, cols, false, points);
}
// Broad leaflets with a narrowed base, lobed shoulders and irregular teeth.
function leaflet(s, at, a, l, w, rise, k) {
  const celery = s.form !== 'parsnip';
  const side = g.radial(a + 1.571, 1, 0);
  const up = g.radial(a, -Math.sin(rise), Math.cos(rise));
  const along = g.radial(a, Math.cos(rise), Math.sin(rise));
  const points = [];
  for (let j = 0; j <= 32; j++)
    for (let m = -5; m <= 5; m++) {
      const t = j / 32, x = m / 5, u = Math.abs(x);
      const arc = Math.sin(t * 3.14159), vein = Math.cos(31 * t - 5 * u);
      const notch = max(0.0, Math.cos(16 * t + 0.29 * x + 0.31 * Math.sin(k))) ** 5;
      const teeth = 0.072 * Math.sin(79 * t + 2 * x) + 0.05 * Math.cos(93 * t + k);
      const width = (0.008 + arc ** 0.64) * (0.36 + 1.09 * t) * (1 + teeth - notch * (celery ? 0.44 : 0.21));
      const offset = l * (t + 0.096 * u * u * arc * Math.sin(16 * t + 0.076 * k));
      const depth = w * width * (0.16 * u * u + 0.034 * vein + 0.14 * x * Math.sin(4 * t + k)) - 0.18 * l * t * t;
      const point = add(add(add(at, mul(side, 0.5 * w * width * x)), mul(along, offset)), mul(up, depth));
      const colour = p.mix(s.green, s.rib, m === 0 ? 0.54 - 0.36 * t : 0.21 * max(0.0, vein) ** 4);
      points.push(g.vertex(point, b.paint(mul(colour, 0.86 + 0.19 * t + 0.055 * Math.sin(k + t * 9 + x)))));
    }
  return g.grid(32, 10, false, points);
}
function compound(s, k) {
  const tri = s.blade === 'triple', fan = s.blade === 'fingers', fine = s.blade === 'thread';
  const l = s.length;
  const n = fan ? 7 : tri ? 3 : fine ? 17 : ['snow', 'fava'].includes(s.form) ? 4 : s.form === 'parsnip' ? 9 : 7;
  const reach = fan || tri ? 0 : fine ? 232 : ['celery', 'parsnip', 'celeriac'].includes(s.form) ? 176 : l * 1.3;
  const parts = [];
  if (reach !== 0) parts.push(g.stalk([[0, 0, 0], [0, 3, 0.52 * reach], [0, 0, reach]], [1.86, 1.32, 0.41], 6, s.rib, s.green));
  if (s.form === 'snow') parts.push(tendril([0, 0, reach], 0, 58));
  for (let i = 0; i <= n - 1; i++) {
    const j = idiv(i, 2), sign = i % 2 === 0 ? 1 : -1;
    const t = fan || tri ? 0.0 : i === n - 1 && n % 2 === 1 ? 1.0 : 0.19 + (1.45 * j) / n;
    const a = fan ? (i - 3) * 0.64 : i === n - 1 && n % 2 === 1 ? 0.0 : sign * (1.13 - 0.38 * t + 0.08 * Math.sin(k + i));
    const at = [0, 3 * min(t / 0.52, (1 - t) / 0.48), reach * t];
    const size = fan ? 1 - 0.034 * (i - 3) ** 2 : tri && i < 2 ? 0.79 : 0.89 + 0.12 * g.random(k + i);
    const width = fan ? 0.19 * l : s.width;
    const len0 = size * l, rise = 0.23 + 0.22 * Math.sin(k + 17 * i);
    parts.push(['celery', 'celeriac', 'parsnip'].includes(s.form) ? leaflet(s, at, a, len0, width * size, rise, k + i)
      : b.blade(at, a, len0, width * size, rise, -0.19, mul(s.green, 0.81), mul(s.green, 1.12),
        fan ? 0.77 : tri ? 0.64 : 0.52, 0.16, 12));
    if (fine)
      for (let z = 1; z <= 6; z++) {
        const u = z / 7, root = add(at, g.radial(a, len0 * u * Math.cos(rise), len0 * u * (Math.sin(rise) - 0.19 * u)));
        parts.push(b.blade(root, a + (z % 2 === 0 ? -0.69 : 0.69), 39, 1.3, 0.25, -0.35, s.green, mul(s.rib, 0.65), 0.84, 0.05, 4));
      }
    else
      parts.push(g.tube([at, add(at, g.radial(a, len0 * 0.42 * Math.cos(rise), len0 * (0.42 * Math.sin(rise) - 0.033)))],
        [min(0.91, width * 0.013), 0.23], 4, p.mix(s.green, s.rib, 0.57)));
  }
  return g.merge(parts);
}
export function tendril(at, a, l) {
  const points = [], radii = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28, r = l * 0.12 * t;
    points.push(add(add(at, g.radial(a, l * t * 0.84, l * 0.27 * t + r * Math.sin(t * 24))), g.radial(a + 1.57, r * Math.cos(t * 24), 0)));
    radii.push(0.24 + l * 0.011 * (1 - i / 33));
  }
  return g.stalk(points, radii, 4, [0.41, 0.56, 0.14], [0.69, 0.76, 0.34]);
}
function unit(s, k) {
  if (['triple', 'pinnate', 'divided', 'fingers', 'thread'].includes(s.blade)) return compound(s, k);
  if (['palmate', 'dissected', 'mottled'].includes(s.blade)) return palmate(s, k);
  if (s.blade === 'tube') {
    const points = [], radii = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      points.push([s.width * Math.sin(5 * t), -s.length * 0.31 * t ** 2, s.length * t]);
      radii.push(s.width * (0.5 - 0.49 * (i / 14) ** 2));
    }
    return g.stalk(points, radii, 10, p.mix(s.rib, s.green, 0.44), s.green);
  }
  return simple(s, k);
}
// The broad succulent petioles of brassicas and celery taper to the blade.
export function node(s, at, a, rise, size, k) {
  const l = s.petiole * size;
  const w = (s.form === 'bok' ? 19 : ['celery', 'fennel', 'napa'].includes(s.form) ? 12
    : ['chard', 'celeriac', 'artichoke'].includes(s.form) ? 8 : s.shoot === 'bulb' || s.shoot === 'tussock' ? 0.72 * s.width
    : min(6.0, 0.017 * s.width + 0.75)) * size;
  const axis = s.shoot === 'bulb' ? 1.55 : min(1.53, rise + 0.21);
  const path = [];
  for (let j = 0; j <= 6; j++) {
    const u = j / 6;
    path.push(add(at, g.radial(a + 0.061 * Math.sin(k) * u, l * u * (Math.cos(axis) + 0.11 * u), l * u * (Math.sin(axis) - 0.068 * u))));
  }
  const col = s.form === 'chard' ? s.rib : p.mix(s.green, s.rib, 0.77);
  return {
    stem: g.stalk(path, [0, 1, 2, 3, 4, 5, 6].map((j) => w * (1 - (0.64 * j) / 6)), 8, col, p.mix(col, s.green, 0.34)),
    pose: g.pose(path[6], a, rise, size * (1 + 0.09 * Math.cos(k)), size, size),
  };
}
export function groups(s, nodes) {
  const out = [];
  for (let j = 0; j <= 2; j++) {
    const poses = nodes.filter((_, i) => i % 3 === j).map((node) => node.pose);
    if (poses.length > 0) out.push(p.group('leaf-' + s.blade + String(j), unit(s, s.seed + 73 * j), poses));
  }
  return out;
}
