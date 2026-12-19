// Port of plant2/axes.ls. Centrelines use their original segment counts.
// Retessellating the surface must not resample branch attachments or
// consume more random draws.
import * as rng from '../botany/random.js';
import * as m from '../botany/mesh.js';
import * as v from '../lambda/scene/camera.js';
import { add, sub, mul, cumsum } from '../lambda/core.js';

export const at = (points, t) => m.at(points, t);
// Centripetal Catmull-Rom, with reflected endpoints (Three CatmullRomCurve3).
function distance(a, b) {
  const d = sub(a, b), t = v.dot(d, d) ** 0.25;
  return t < 0.0001 ? 1.0 : t;
}
export function catmull(path, t) {
  const n = path.length - 1;
  const i = Math.min(n - 1, Math.trunc(Math.floor(t * n))), u = t * n - i;
  const a = path[i], b = path[i + 1];
  const before = i === 0 ? sub(mul(a, 2.0), b) : path[i - 1];
  const after = i + 1 === n ? sub(mul(b, 2.0), a) : path[i + 2];
  const x = distance(a, before), y = distance(b, a), z = distance(after, b);
  const d1 = mul(add(sub(mul(sub(a, before), 1.0 / x), mul(sub(b, before), 1.0 / (x + y))), mul(sub(b, a), 1.0 / y)), y);
  const d2 = mul(add(sub(mul(sub(b, a), 1.0 / y), mul(sub(after, a), 1.0 / (y + z))), mul(sub(after, b), 1.0 / z)), y);
  return add(add(add(a, mul(d1, u)), mul(sub(sub(mul(sub(b, a), 3.0), mul(d1, 2.0)), d2), u * u)),
    mul(add(add(mul(sub(a, b), 2.0), d1), d2), u * u * u));
}
function interval(table, d, lo, hi) {
  const mid = Math.trunc((lo + hi) / 2);
  if (hi - lo <= 1) return lo;
  return table[mid] > d ? interval(table, d, lo, mid) : interval(table, d, mid, hi);
}
function distances(pts) {
  const out = [0.0];
  for (let i = 1; i <= pts.length - 1; i++) out.push(m.norm(sub(pts[i], pts[i - 1])));
  return cumsum(out);
}
function station(table, t) {
  const stop = table.length - 1;
  const d = table[stop] * t;
  const i = interval(table, d, 0, stop);
  const delta = table[i + 1] - table[i];
  return (i + (delta === 0 ? 0.0 : (d - table[i]) / delta)) / stop;
}
// Three's Curve.getSpacedPoints inverts the 200-interval chord table.
const arc = (path) => distances(Array.from({ length: 201 }, (_, i) => catmull(path, i / 200)));
export const arc_length = (path) => arc(path)[200];
export function stroke(base, brush, h, trunk = false) {
  const path = [base, ...brush.points.map((q) => add(base, mul(q, h)))];
  const table = arc(path);
  const length = table[200];
  const n = trunk ? 36 : Math.min(44, Math.max(8, Math.trunc(Math.floor(0.5 + (length / h) * 44 + path.length * 0.6))));
  const points = [base];
  for (let i = 1; i <= n; i++) {
    const q = catmull(path, station(table, i / n));
    points.push([q[0], Math.max(q[1], 0.0001 * h), q[2]]);
  }
  return { length, points };
}
function rings(path, n, smooth) {
  if (smooth >= 1) return Array.from({ length: n + 1 }, (_, i) => catmull(path, i / n));
  const table = distances(path);
  return Array.from({ length: n + 1 }, (_, i) => {
    const q = at(path, station(table, i / n));
    return smooth <= 0 ? q : add(q, mul(sub(catmull(path, i / n), q), smooth));
  });
}
export const taper = (radius, t, level, tip) =>
  radius * (level > 0 && level < 3 ? 1.0 + 0.28 * Math.exp(-t * 15) : 1.0) *
  (tip + (1.0 - tip) * (1.0 - t) ** (level > 0 ? 0.86 : 0.76));

export function limb(p, cursor, origin, delta, radius, n, sides, level, arch, end = 0.0, guide = null) {
  const phase = rng.signed(p.seed, cursor) * Math.PI;
  const length = m.norm(delta);
  const lateral = m.unit(v.cross(delta, m.UP));
  const rough = p.twist * (level === 0 ? 0.017 : 0.075);
  const fuzz = (level === 0 ? p.bend : 1.0) * length * rough * 0.32;
  const noise = length * p.trunkNoise * 0.085 * (level === 0 ? 1.0 : level === 1 ? 0.35 : 0.0);
  let raw = guide;
  if (guide == null) {
    raw = [origin];
    for (let i = 1; i <= n; i++) {
      const t = i / n, k = cursor + 1 + (i - 1) * 3;
      let pt = add(add(add(origin, mul(delta, t)), mul(m.UP, length * arch * Math.sin(t * Math.PI))),
        mul(lateral, length * rough * (Math.sin(5 * t + phase) - Math.sin(phase)) * 0.65));
      pt = add(pt, level > 0 && i < n && p.zigzag ? mul(lateral, length * rough * (i % 2 === 1 ? 1 : -1) * (level === 3 ? 0.68 : 1.2)) : m.ZERO);
      const sway = level === 0 ? add(m.radial(phase + 6 * t, length * p.bend * 0.098 * t), [(Math.sin(8 * t + phase) - Math.sin(phase)) * length * 0.022 * p.bend, 0.0, 0.0])
        : level === 3 && p.willow ? [Math.sin(t * 10 + phase) * length * 0.015, 0.0, 0.0] : m.ZERO;
      const u = t * p.trunkNoiseScale;
      const crook = noise === 0 ? m.ZERO : add(m.radial(phase + 11 * u, noise * Math.sin(7 * u + phase), noise * 0.28 * Math.sin(9 * u + phase * 0.6)),
        mul(lateral, noise * 0.72 * (Math.sin(13 * u + phase * 1.7) - Math.sin(phase * 1.7))));
      let q = add(add(add(pt, sway), mul([rng.signed(p.seed, k), rng.signed(p.seed, k + 1) * 0.6, rng.signed(p.seed, k + 2)], fuzz)), crook);
      q = add(q, p.form != null && level < 3
        ? mul(level === 0 ? m.radial(phase + 3.4 * t, 0.057) : add(mul(lateral, 0.067 * Math.sin(8 * t + phase) + 0.055), mul(m.UP, 0.059 * Math.cos(phase + 9 * t))),
          length * p.form.bend * (level === 0 ? p.bend : p.twist) * Math.sin(Math.PI * t)) : m.ZERO);
      q = add(q, p.coast != null && level <= 2
        ? mul(level === 0 ? mul(p.coast, -0.113) : add(add(mul(p.coast, -0.072), mul(m.UP, 0.074 * Math.sin(t * 7 + phase) + 0.047 * Math.cos(phase))),
          mul(lateral, 0.066 * Math.sin(t * 8 + phase))), length * p.coastalExposure * Math.sin(Math.PI * t)) : m.ZERO);
      q = add(q, p.crooked && level <= 1
        ? mul(m.radial(phase + 8 * t, level === 0 ? 0.084 : 0.102, 0.058 * Math.sin(phase + 10 * t)),
          length * Math.sin(Math.PI * t) * (level === 0 ? p.bend : p.twist)) : m.ZERO);
      raw.push(q);
    }
  }
  let path = raw;
  if (!(guide != null || level >= 3 || p.trunkSmooth <= 0)) {
    path = [origin];
    for (let i = 1; i <= n - 1; i++) {
      const sm = add(add(mul(raw[i], 0.48), mul(raw[i - 1], 0.26)), mul(raw[i + 1], 0.26));
      path.push(p.trunkSmooth >= 1 ? sm : add(raw[i], mul(sub(sm, raw[i]), p.trunkSmooth)));
    }
    path.push(raw[n]);
  }
  const samples = p.bush ? (p.close ? 16 : 8) : n * (p.close ? 4 : 2);
  const axis = level !== 0 ? path : rings(path, samples, p.trunkSmooth);
  const cols = level !== 0 ? sides : p.bush ? (p.close ? 28 : 16) : p.close ? 104 : 64;
  return { axis, phase, radius, level, end, sides: Math.max(3, Math.trunc(Math.floor(cols * p.ringRes + 0.5))), fraction: 0.0 };
}
export function base(p) {
  const h = p.height, sp = p.species;
  const leader = p.treeForm?.stem != null ? p.treeForm.stem : p.form != null ? p.form.height : p.bush ? p.shrub?.caudex ?? 0.028 : p.oak ? 0.82
    : p.apple || sp === 'Sweet Orange' ? 0.68 : p.yucca ? 0.64 : p.quiver ? 0.406 : p.dragon ? 0.53
    : sp === 'Desert Ironwood' ? 0.66 : p.wide || sp === 'Himalayan Rhododendron' ? 0.68 : p.poinciana ? 0.76 : p.mangrove || p.redbud || p.chain ? 0.74
    : p.mountain || p.andean ? 0.61 : p.stone ? 0.83
    : p.coast != null ? 0.9 - 0.29 * p.coastalExposure
    : p.yew ? 0.689 : p.blackPine || p.floss ? 0.79 : p.woodland?.stem ?? 0.97;
  const rise = p.isPalm ? p.palmHeight : p.habit === 'pollarded' ? 0.51 : p.habit === 'charred' ? leader * 0.85 : leader;
  const brush = p.branchSketch?.trunk ?? null;
  const guide = brush != null ? stroke(m.ZERO, brush, h, true).points : null;
  const delta = add([h * p.lean * (p.bush ? 0.14 : 1.0), h * rise, h * (p.leanZ ?? 0.0)],
    p.coast != null ? mul(p.coast, h * 0.24 * p.coastalExposure) : m.ZERO);
  const trunk = limb(p, 0, m.ZERO, delta,
    p.radius, 36, 32, 0, 0.0, p.habit === 'pollarded' ? 0.62 : p.shrub?.caudex != null ? 0.42 : 0.0, guide);
  // 109 draws for the trunk followed by 28 per anchor. The surface root
  // builder uses its own stream and only needs the sampled horizontal bearing.
  const start = (guide != null ? 1 : 109) + (p.habit === 'uprooted' ? 17 * 135 : 0);
  const count = p.isPalm ? 5 : 9;
  const roots = Array.from({ length: count }, (_, i) => {
    const k = start + i * 28, a = ((i + 0.16 * rng.signed(p.seed, k)) * Math.PI * 2) / count;
    const t = p.wax ? 0.002 + 0.004 * rng.draw(p.seed, k + 1) : 0.015 + 0.026 * rng.draw(p.seed, k + 1);
    const anchor = p.growth != null ? 1 + 0.52 * p.exposure * Math.max(0.0, -Math.cos(a)) : 1.0;
    const d = m.radial(a, p.radius * anchor * (1.72 + p.flare + rng.signed(p.seed, k + 2) * 0.48), -p.radius * h * 0.063);
    const root = limb(p.form != null ? { ...p, form: null } : p, k + 3, at(trunk.axis, t), d, p.radius * (0.24 + p.flare * 0.21), 8, 10, 1, -0.06);
    return { ...root, root: i, fraction: p.grounded ? 0.0 : t };
  });
  return [trunk, ...roots];
}
