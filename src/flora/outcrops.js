// Port of flora/outcrops.ls: TreeGen nature/outcrops.js. Hollow,
// scalloped bell flowers.
import * as v from '../lambda/scene/camera.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as stalk from './flower_stalk.js';
import { add, mul, min, range } from '../lambda/core.js';

// Match the initial tangent, including the upward arch of the tube.
const throat = (a, tilt) => m.unit(m.radial(a, Math.cos(tilt), Math.sin(tilt) + 0.27 * Math.PI));

function bell(p, at, a, size, c, tilt, flare) {
  const dir = m.radial(a, Math.cos(tilt), Math.sin(tilt));
  const path = (t) => add(add(at, mul(dir, t * size)), mul(m.UP, 0.27 * size * Math.sin(Math.PI * t)));
  // Tightly packed florets have a slender neck at the rachis.
  const radius = (t) => size * (p.bells || p.scallops ? 1.0 : min(1.0, 0.092 + 1.42 * t)) * (p.scallops
    ? 0.081 + 0.171 * Math.sin(Math.PI * t ** 0.73) ** 2 + 0.104 * t ** 5
    : 0.074 + 0.076 * Math.sin(Math.PI * t) + flare * t ** 5);
  return b.tagged([b.sweep(p, path, radius, c, {
    rows: 7, cols: 10, tile: 2, minRows: p.pigment ? 3 : 4, minCols: p.pigment ? 5 : 6,
    sculpt: (pt, o, t, x) => add(pt, mul(dir, size * (p.white ? 0.16 * Math.cos(5 * x) : 0.093 * Math.sin(5 * x)) * t ** 5)),
    paint: (t, x, color) => mul(p.scallops ? b.mix(color, m.linear('#ff9346'), t ** 3) : color, 0.78 + 0.44 * t + 0.065 * Math.cos(5 * x)),
  })], 'flower', null, 'bell');
}
export function aloe(p, path, a) {
  const n = p.flowerCount ?? (p.head ? 36 : p.single ? 62 : p.tree ? 27 : p.narrow ? 15 : 19);
  const gold = m.linear('#ffcd32');
  const size = p.tree || p.branch ? 0.043 : p.single ? 0.064 : p.head ? 0.073 : 0.084;
  const out = [];
  for (let j = 0; j <= n - 1; j++) {
    const q = j / n;
    const start = path(1 - (1 - q) * (p.head ? 0.196 : p.single ? 0.966 : 0.648));
    const tint = p.single ? b.mix(gold, p.accent, q ** 1.65)
      : p.head ? b.mix(gold, m.linear('#eb5b26'), q)
      : p.white ? p.accent
      : p.branch ? b.mix(p.accent, m.linear('#ee7a78'), 0.58 * q)
      : p.pigment ? b.mix(p.accent, gold, 0.29 * (1 - q)) : p.accent;
    if (p.bells) {
      const angle = a + m.TURN * j, foot = add(start, m.radial(angle, 0.057, 0.009));
      const tilt = -1.38 + q ** 5 * 1.58;
      out.push(stalk.lateral(p, start, foot, throat(angle, tilt), 0.0019, 0.0019, p.accent, { rows: 12, cols: 4, lift: 0.23 }));
      if (p.white) out.push(b.stem(p, foot, add(foot, mul(m.radial(angle, Math.cos(tilt), Math.sin(tilt)), 0.101)), 0.0014, 0.0009, gold, { cols: 3, closeOnly: true }));
      out.push(...bell(p, foot, angle, p.white ? 0.081 : 0.07, tint, tilt, 0.152));
    } else
      out.push(...bell(p, add(start, m.radial(a + m.TURN * j, (p.branch ? 0.49 : 1.0) * (0.0057 + 0.003 * (1 - q)))), a + m.TURN * j, size, tint,
        p.single ? 0.37 + q * 0.86 : p.head ? -0.87 + q * 1.78 : p.branch ? -1.2 + q * 1.88 : -1.07 + q ** 3 * 1.7,
        p.white ? 0.236 : p.narrow ? 0.165 : 0.081));
  }
  return out;
}
function katy(p, k, pt, a, j) {
  const axis = m.unit(m.radial(a, 0.25 + 0.44 * b.draw(p, k), 1.0));
  const frame = m.around(axis);
  const color = b.mix(p.accent, m.linear('#ffb2c8'), b.draw(p, k + 1) * 0.42);
  const r = 0.037 + 0.006 * b.signed(p, k + 2);
  const corolla = b.patch(7, 24, 1, (u, t, row) => {
    const x = u * b.TAU, spread = t * t * (0.28 + 0.77 * (0.51 + 0.49 * Math.cos(4 * x)) ** 0.4);
    const tint = row < 3 ? p.base : mul(color, 0.68 + 0.48 * t);
    return [add(pt, mul(add(mul(axis, 0.89 * t - 0.25 * t ** 4 + 0.07 * Math.cos(4 * x) * t), mul(m.direction(frame, a + x + 0.2 * t), 0.067 + spread)), r)), tint];
  }, { wrap: true, minCols: 7 });
  if (j % 5 === 1)
    return b.tagged([b.bead(p, add(pt, mul(axis, 0.011)), 0.01, 0.018, p.base,
      { axis, rows: 6, cols: 8, paint: (t, x, c) => b.mix(c, color, t ** 3) })], 'flower', null, 'bud');
  return b.tagged([corolla, ...range(0, 4).map((i) => {
    const at = add(pt, mul(m.direction(frame, (i * b.TAU) / 5), 0.004));
    return b.stem(p, at, add(at, mul(axis, 0.021)), 0.001, 0.0018, m.linear('#f1c65f'), { cols: 3, closeOnly: true });
  })], 'flower', null, 'katy');
}
export function cluster(p, k, at, a) {
  const out = [];
  for (let j = 0; j <= (p.katy ? 15 : 10); j++) {
    const angle = a + m.TURN * j, r = 0.033 * Math.sqrt(j);
    const pt = add(at, m.radial(angle, r, 0.092 - 0.5 * r));
    const axis = p.katy ? m.unit(m.radial(angle, 0.25 + 0.44 * b.draw(p, k + 20 * j), 1.0))
      : throat(angle, -1.18 + 0.22 * Math.cos(j));
    out.push(stalk.lateral(p, at, pt, axis, 0.005, 0.008, p.base, { rows: p.katy ? 15 : 20, ease: 0.56 }));
    out.push(...(p.katy ? katy(p, k + 20 * j, pt, angle, j)
      : bell({ ...p, pigment: true }, pt, angle, 0.076 + 0.012 * Math.sin(7 * j), p.accent, -1.18 + 0.22 * Math.cos(j), 0.227)));
  }
  return out;
}

function bracts(p, end, axis, side) {
  const up = m.unit(v.cross(axis, side));
  const center = add(end, mul(axis, 0.004));
  return b.tagged([
    ...[-1, 1].map((sign) => b.patch(6, 12, 1, (u, t) => {
      const a = b.TAU * u, span = t * (p.pink ? 0.025 : p.bare ? 0.036 : 0.032);
      const pt = add(add(add(end, mul(side, sign * (p.pink ? 0.019 : p.bare ? 0.014 : 0.023) + Math.cos(a) * span)), mul(up, Math.sin(a) * span)), mul(axis, 0.007 * t * t + 0.003 * Math.sin(a * 3) * t));
      return [pt, mul(p.accent, 0.73 + 0.32 * t)];
    }, { wrap: true, minCols: 5, minRows: 2 })),
    b.bead(p, center, 0.009, 0.006, m.linear('#b85b21'), { axis, rows: 4, cols: 7 }),
    ...range(0, 4).map((i) => {
      const dir = m.direction(m.around(axis), (i * b.TAU) / 5);
      return b.bead(p, add(add(center, mul(axis, 0.005)), mul(dir, 0.005)), 0.0017, 0.002, m.linear('#ffcb39'), { rows: 3, cols: 4, closeOnly: true });
    })], 'flower', null, 'cyathium');
}
export function euphorbia(p, k, at, a) {
  const angle = m.radial(a + Math.PI * 0.5);
  const end = add(at, m.radial(a, 0.065 + 0.036 * b.signed(p, k), 0.059 + 0.047 * b.signed(p, k + 1)));
  const axis = m.unit(m.radial(a, 0.69, 0.738));
  return [stalk.lateral(p, at, end, axis, 0.005, 0.004, p.base, { rows: 10 }), ...bracts(p, end, axis, angle)];
}
export function puya(p, k, root, top, dry, narrow) {
  const n = narrow ? 116 : 93;
  const out = [];
  for (let i = 0; i <= n - 1; i++) {
    const a = p.phase + i * m.TURN, t = i / n, r = (narrow ? 0.032 : 0.052) * (0.93 - 0.5 * t ** 6);
    const start = b.mix(root, top, 1 - (1 - t) * (narrow ? 0.445 : 0.413));
    out.push(...b.tagged([b.blade(p, k + i, start, a, r, r * 0.762, r * 0.263, dry, { rows: 4, cols: 2, fold: 0.78 }),
      b.bead(p, add(start, m.radial(a, r * 0.76, 0.007)), r * 0.247, r * 0.53, p.accent,
        { axis: m.unit(m.radial(a, 1.0, 0.5)), rows: 4, cols: 5 })], 'flower', null, 'puya'));
  }
  return out;
}
