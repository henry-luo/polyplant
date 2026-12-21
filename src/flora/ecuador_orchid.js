// Port of flora/ecuador_orchid.ls: TreeGen nature/ecuador-orchids.js.
// The flower faces out from its spray. Keep the lip below the column
// independent of the stalk pitch.
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as v from '../lambda/scene/camera.js';
import { add, sub, mul, min, max, or, range } from '../lambda/core.js';

export function settings(p) {
  const f = p.f, slipper = ['besseae', 'longifolium'].includes(f);
  const slots = slipper ? [0, 3, 4] : f === 'vampira' ? [0, 1, 2, 5] : [0, 1, 2, 3, 4, 5];
  return {
    ...p, spider: ['caudata', 'arcuigera'].includes(f), tailed: f === 'vampira', slipper, ribbon: f === 'longifolium',
    ruffled: ['maxima', 'sobralia'].includes(f), rounded: f === 'vexillaria', large: f === 'macrophylla',
    fringe: f === 'medusae', hook: f === 'gongora', star: f === 'nocturnum', slots,
    ivory: m.linear('#fffbe8'), gold: m.linear('#f7bb28'), maroon: m.linear('#692033'),
    draws: slots.length + (f === 'vampira' ? 3 : f === 'medusae' ? 48 : f === 'nocturnum' ? 2 : 0),
  };
}
function paint(p, lip, petal, t, x, c) {
  if (p.tailed && !lip) return b.mix(c, p.ivory, 0.34 * (1 - t) ** 4 + 0.61 * max(0.0, Math.cos(x * 21 + 2 * Math.sin(t * 6 + x))) ** 4 * (1 - t ** 3));
  if (p.spider || p.hook) return b.mix(c, p.maroon,
    (t < 0.67 || lip) && Math.sin(t * 29 + x * 5) * Math.sin(x * 11 - t * 7) > 0.37 ? 0.94 : 0.0);
  if (p.large && petal) return b.mix(c, m.linear('#b33469'), 0.97 * Math.sin(3.11 * t) ** 2 * (1 - Math.abs(x) ** 5));
  if (p.large && !lip) return b.mix(p.maroon, c, 0.066 + 0.37 * t ** 9 + 0.041 * Math.sin(27 * x));
  if (p.rounded) return b.mix(c, p.ivory, 0.85 * (1 - t) ** 3);
  if (lip && p.f === 'maxima') return b.mix(b.mix(c, p.ivory, 0.17 + 0.54 * Math.abs(x) ** 4 + 0.16 * Math.sin(27 * x + 3 * t)),
    p.gold, max(0.0, 1 - 4 * Math.abs(x)) * (1 - t * t));
  if (lip && p.ruffled) return b.mix(c, p.ivory, Math.abs(x) > 0.85 ? 0.88 : t < 0.24 ? 0.696 : 0.13 + 0.161 * Math.sin(x * 15));
  if (p.large) return b.mix(c, p.ivory, 0.713 * (1 - t) ** 2);
  if (p.ribbon && petal) return b.mix(c, p.maroon, 0.672 * t);
  return c;
}
const length = (p, j, lip, petal) =>
  lip ? (p.spider || p.tailed ? 0.568 : p.fringe ? 1.13 : 1.037)
  : p.large && petal ? 0.61 : p.tailed ? 1.15
  : p.spider ? (petal ? 1.241 : j === 0 ? 1.793 : 2.19)
  : p.ribbon && petal ? 2.478 : p.hook ? 1.186 : p.rounded ? 0.919 : 1.0;
const width = (p, lip, petal) =>
  lip ? (p.rounded ? 0.806 : p.fringe ? 0.674 : p.star ? 0.141 : p.spider ? 0.365 : 0.43)
  : p.star ? 0.055 : p.spider ? 0.086 : p.tailed ? 0.826 : p.large ? (petal ? 0.264 : 0.385)
  : p.f === 'maxima' ? (petal ? 0.31 : 0.145) : p.rounded ? (petal ? 0.48 : 0.391) : p.ribbon && petal ? 0.087 : p.slipper && petal ? 0.286
  : petal && p.ruffled ? 0.383 : p.hook ? 0.125 : 0.223;
function segment(p, k, at, r, axis, d, j) {
  const lip = j === 5, petal = j === 3 || j === 4;
  const size = length(p, j, lip, petal) * r;
  const rise = (lip ? 0.584 : p.tailed ? 0.459 : p.large && petal ? 0.41 : p.fringe ? -0.043 : 0.143) * r;
  const c = lip && (p.spider || p.tailed || p.large || p.star) ? p.ivory
    : lip && p.ruffled ? m.linear(p.f === 'maxima' ? '#be2895' : '#bd67d6')
    : p.large && petal ? p.ivory : p.fringe && !lip ? m.linear('#d1806d') : p.accent;
  const blade = b.blade(p, k, at, d, size, rise, r * width(p, lip, petal), c, {
    axis, arch: r * (lip ? -0.073 : 0.084), power: p.tailed ? 0.742 : p.rounded ? 0.52 : p.spider ? 0.818 : 0.722,
    flare: lip || p.rounded ? 0.574 : p.tailed ? -0.91 : p.spider ? -1.32 : -0.039,
    fold: lip && p.ruffled ? 0.734 : p.tailed ? 0.28 : 0.251,
    twist: p.ribbon && petal ? 2.21 : p.spider ? 0.382 : 0.094,
    ripple: lip && p.ruffled ? 0.205 : p.ruffled ? 0.084 : 0.019,
    rows: p.close ? 16 : 9, cols: p.tailed ? 24 : p.close ? 10 : 6,
    minRows: p.flowering == null ? 5 : 3, minCols: p.flowering == null ? 4 : p.tailed ? 7 : p.spider && !lip ? 1 : 2,
    paint: (t, x, c) => paint(p, lip, petal, t, x, c),
  });
  if (p.tailed && !lip) return [blade, b.blade(p, k + 1, add(add(at, mul(d, 0.976 * size)), mul(axis, rise)), d, r * 1.13, -0.196 * r, 0.038 * r, p.maroon,
    { axis, curve: r * 0.303, arch: 0.034 * r })];
  return [blade];
}
// Gongora has a recurved column, an inflated lip and paired horns.
// On a pendant raceme the lip sits above the column.
function gongora(p, k, at, r, axis, right, vertical) {
  const path = (t) => add(at, mul(mul(sub(mul(axis, Math.sin(2.43 * t)), mul(vertical, 0.85 * Math.sin(3.57 * t))), r), 0.76));
  const lip = add(add(at, mul(axis, 0.31 * r)), mul(vertical, 0.18 * r));
  const lobes = [-1, 1].flatMap((sign, i) => {
    const side = mul(right, sign);
    const hook = (t) => add(lip, mul(sub(add(mul(axis, 0.61 * t), mul(side, 0.15 + 0.2 * t)), mul(vertical, 0.28 * Math.sin(3.24 * t))), r));
    return [b.blade(p, k + i, at, side, r * 0.87, -0.65 * r, 0.18 * r, p.accent,
      { axis, arch: 0.34 * r, curve: 0.26 * r, twist: 1.27 * sign, rows: 10, cols: 6, tile: 2,
        paint: (t, x, c) => paint(p, false, false, t, x, c) }),
    b.sweep(p, hook, (t) => r * (0.064 - 0.055 * t), p.gold, { rows: 7, cols: 4, tile: 2, fine: true })];
  });
  return [...lobes, b.sweep(p, path, (t) => r * (0.053 + 0.042 * t * t), p.ivory, { rows: 10, cols: 5, tile: 2, minRows: 4 }),
    b.blade(p, k + 2, at, vertical, 0.83 * r, -0.46 * r, 0.19 * r, p.accent,
      { axis, arch: 0.24 * r, tile: 2, rows: 10, cols: 5, paint: (t, x, c) => paint(p, false, false, t, x, c) }),
    b.bead(p, lip, 0.239 * r, 0.4 * r, p.accent, { axis, tile: 2, rows: 8, cols: 8,
      paint: (t, a, c) => paint(p, true, false, t, Math.cos(a), c) })];
}
// A bilobed lip opens below the central column. Use a single sheet
// across its notch so the white mask and veins join at the midline.
function mask(p, at, r, axis, right, up) {
  const rose = m.linear('#ad2468');
  return b.patch(15, 20, 2, (u, t) => {
    const x = 2 * u - 1, border = Math.abs(x), fold = Math.sin(t * Math.PI);
    const width = p.large ? 0.207 : 0.784;
    const y = t * (p.large ? 0.48 : 1.04) * (1 - 0.21 * (1 - border) ** 4 * t - 0.19 * border ** 4 * t * t);
    const w = x * width * (0.035 + (p.large ? fold ** 0.46 : Math.sin(2.36 * t) ** 0.69)) * (0.61 + 0.53 * t);
    const curled = p.large ? 0.128 * border ** 2 : 0.049 * Math.cos(14 * x + 6 * t) * border;
    const z = 0.12 + 0.32 * Math.sin(t * 1.76) + curled;
    const base = p.large ? p.ivory : b.mix(p.accent, p.ivory, min(1.0, max(0.0, 1.6 - 2.18 * t - 1.13 * border)));
    const stripe = p.large ? border ** 1.3 * (0.66 + 0.31 * Math.sin(23 * t + 7 * x))
      : max(0.0, Math.cos(23 * x + 1.6 * t)) ** 5 * max(0.0, 1.0 - 4.5 * Math.abs(t - 0.33));
    const gold = max(0.0, 1 - t * 3.3 - border * 1.1);
    return [add(at, mul(add(sub(mul(right, w), mul(up, y)), mul(axis, z)), r)), b.mix(b.mix(base, rose, stripe), p.gold, gold)];
  }, { minRows: 4, minCols: 4 });
}
// A ruffled, nearly round lip bears hairs on its outer rim. Compute
// their insertions on the same curved surface as the lip itself.
function medusa(p, k, at, r, axis, right, up) {
  const rose = m.linear('#eb7692');
  const point = (angle, t) => {
    const x = Math.sin(angle), y = Math.cos(angle);
    const radius = t * (1 + 0.047 * Math.sin(angle * 9) - 0.314 * max(0.0, y) ** 6);
    const depth = 0.32 + 0.182 * t * t + 0.066 * Math.sin(12 * angle) * t * t;
    return add(at, mul(add(add(mul(axis, depth), mul(right, 0.647 * x * radius)), mul(up, 0.575 * y * radius - 0.492)), r));
  };
  const lip = b.patch(8, 48, 2, (u, t) => {
    const a = 2 * Math.PI * u;
    const tint = b.mix(p.accent, rose, 0.64 * t ** 3 + 0.076 * (1 + Math.sin(a * 17)));
    return [point(a, t), b.mix(tint, p.gold, max(0.0, Math.cos(a) * t * 2 - 1.37))];
  }, { wrap: true, minRows: 3, minCols: 12 });
  const fringe = range(0, 47).map((i) => {
    const a = b.TAU * i / 48, d = add(mul(right, Math.sin(a)), mul(up, Math.cos(a)));
    const root = point(a, 1.0), length = r * (0.076 + 0.116 * b.draw(p, k + i));
    return b.blade(p, k + i, root, d, length, r * 0.059, r * 0.014, rose,
      { axis, tile: 2, rows: 6, cols: 2, curve: 0.076 * r * Math.sin(i * 3), arch: 0.064 * r,
        twist: 1.6 * Math.sin(i * 7), minCols: 1, fine: true, closeOnly: i % 3 !== 0 });
  });
  return [lip, ...fringe];
}
export function bloom(p, k, at, a, radius) {
  const r = radius * or(p.bloomScale, 1.0) * or(p.opening, 1.0);
  const axis = m.unit(m.radial(a, 1.0, p.tailed ? -0.137 : 0.249));
  const right = m.radial(a + Math.PI / 2), vertical = v.cross(right, axis);
  const dir = (t) => add(mul(vertical, Math.cos(t)), mul(right, Math.sin(t)));
  const delta = p.large ? 0.76 : p.f === 'maxima' ? 1.51 : p.rounded ? 1.04 : p.spider ? 0.79 : 1.423;
  const tilt = p.large ? 2.06 : p.tailed ? 2.09 : p.spider ? 2.69 : 2.346;
  const angles = [0.0, -tilt, tilt, -delta, delta, Math.PI];
  const parts = p.hook ? gongora(p, k, at, r, axis, right, vertical)
    : p.slots.flatMap((j, i) => (j !== 5 || !(p.fringe || p.rounded || p.large)
      ? segment(p, p.tailed ? k + 2 * i : k + i, at, r, axis, dir(angles[j]), j) : []));
  let pouch = [];
  if (p.slipper || p.tailed) {
    const pt = add(sub(at, mul(vertical, r * 0.358)), mul(axis, r * 0.314));
    pouch = [b.bead(p, pt, (p.tailed ? 0.216 : 0.329) * r, (p.tailed ? 0.224 : 0.454) * r, p.slipper ? p.accent : p.ivory,
      { axis: vertical, depth: 0.783, rows: 9, paint: (t, a, c) => b.mix(c, p.gold, 0.584 * t ** 3) }),
    b.bead(p, add(add(pt, mul(axis, 0.225 * r)), mul(vertical, 0.237 * r)), 0.166 * r, 0.083 * r, p.maroon, { axis: vertical })];
  }
  const fringe = p.fringe ? medusa(p, k + 6, at, r, axis, right, vertical)
    : p.rounded || p.large ? [mask(p, at, r, axis, right, vertical)]
    : p.star ? range(0, 1).map((i) => {
      const d = dir(i === 1 ? -2.39 : 2.39);
      return b.blade(p, k + 6 + i, sub(add(at, mul(axis, 0.334 * r)), mul(vertical, 0.54 * r)), d, 0.64 * r, 0.184 * r,
        r * 0.107, p.ivory, { axis, rows: 8, cols: 2, arch: 0.092 * r * Math.sin(11 * i), curve: 0.131 * r * Math.sin(8 * i) });
    }) : [];
  const column = add(at, mul(axis, 0.312 * r));
  const core = p.hook ? [] : [b.stem(p, at, column, 0.107 * r, 0.087 * r, p.ivory),
    p.flowering == null ? b.bead(p, column, 0.115 * r, 0.127 * r, p.gold, { axis })
    : b.bead(p, column, 0.096 * r, 0.109 * r, p.large || p.fringe ? p.ivory : p.gold, { axis, fine: true })];
  const result = b.tagged([...parts, ...pouch, ...fringe, ...core], 'flower', null, p.f);
  return [{ ...result[0], face: axis }, ...result.slice(1)];
}
