// Port of home_flora/kitchen_fruit.ls. A local +Y axis runs from the
// persistent flower base to the style scar. Ribs, seams, seed swellings and
// the husk are geometry at both scales.
import * as life from '../botany/reproduction.js';
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './florist_bloom.js';
import { add, sub, mul, max, min } from '../lambda/core.js';

const TURN = 2.39996323;
const DARK = [0.32, 0.21, 0.094];

function radius(f, t, a) {
  const arc = max(0.0, Math.sin(3.14159 * t));
  const tube = arc ** 0.24;
  const tooth = Math.cos(5 * a);
  if (f === 'pepper') return tube * (1.21 - 1.04 * t) * (1 + 0.047 * Math.cos(3 * a + 3 * t));
  if (f === 'ridged') return tube * (1.19 - 0.91 * t) * (0.91 + 0.13 * tooth);
  if (f === 'fluted') return tube * (0.63 + 0.46 * t) * (0.92 + 0.092 * Math.cos(10 * a));
  if (f === 'warty') return arc ** 0.53 * (0.93 + 0.087 * Math.cos(10 * a) + 0.109 * Math.sin(21 * a + 16 * t) * Math.cos(64 * t + 3 * a));
  if (f === 'bottle') return arc ** 0.39 * (0.65 + 0.48 * t - 0.46 * Math.exp(-((t - 0.39) ** 2) * 32));
  if (f === 'pear') return arc ** 0.33 * (0.67 + 0.56 * Math.exp(-((t - 0.78) ** 2) * 20)) * (1 + 0.032 * Math.cos(9 * a));
  if (f === 'wax') return arc ** 0.32 * (1 + 0.026 * Math.sin(7 * a + 2 * t));
  if (f === 'capsule') return arc ** 0.53 * (1 + 0.19 * Math.cos(3 * a) + 0.019 * Math.sin(9 * a));
  if (f === 'bulbil') return arc ** 0.59 * (1.34 - t);
  if (f === 'silique') return tube * (1 - 0.28 * t) * (1 + 0.098 * Math.cos(2 * a)) * (1 + 0.067 * Math.sin(t * 52));
  if (f === 'lantern') return arc ** 0.54 * (0.81 + 0.14 * t);
  return arc ** 0.54;
}
function section(s, t, a) {
  const f = s.fruit;
  const pod = ['flat', 'wing', 'pod'].includes(f);
  const count = s.form === 'mung' ? 12 : s.form === 'yard' ? 19 : s.form === 'cowpea' ? 10
    : s.form === 'lima' ? 3 : s.form === 'fava' ? 5 : 7;
  const seed = 0.5 - 0.5 * Math.cos(6.283 * t * count);
  const seam = Math.abs(Math.cos(a)) ** 18;
  const size = pod ? max(0.0, Math.sin(3.14159 * t)) ** 0.28 * (0.85 + 0.15 * seed + 0.06 * seam) : radius(f, t, a);
  const wing = f === 'wing' ? 1 + 0.62 * Math.abs(Math.cos(2 * a)) ** 12 * (1 + 0.16 * Math.sin(98 * t)) : 1.0;
  const bulge = f === 'flat' ? 0.16 + 0.29 * seed : s.form === 'fava' ? 0.74 : 1.0;
  const r = s.r * (0.007 + size) * wing;
  const bend = s.form === 'yard' ? 0.046 * Math.sin(t * 6) * t : pod || f === 'pepper' ? 0.094 * t * t + 0.033 * Math.sin(5 * t)
    : ['silique', 'fluted', 'ridged', 'pear'].includes(f) ? 0.056 * t * t : 0.0;
  const point = [r * Math.sin(a) * bulge + s.h * bend, s.h * t, r * Math.cos(a) + s.r * 0.07 * Math.sin(4 * t)];
  const marks = pod ? 0.14 * seam - 0.047 * seed : 0.038 * Math.cos(5 * a);
  const color = s.form === 'pigeon' ? p.mix(s.paint, [0.35, 0.12, 0.21], 0.59 * max(0.0, Math.sin(28 * t + 4 * a))) : s.paint;
  return g.vertex(point, b.paint(mul(color, 0.84 + marks + 0.13 * Math.sin(2.9 * t) + 0.046 * Math.cos(14 * t + a) + 0.033 * Math.sin(17 * a + 40 * t))));
}
function husk(s) {
  const out = [];
  for (let i = 0; i <= 4; i++) {
    const a = (i * g.TAU) / 5, points = [];
    for (let j = 0; j <= 20; j++)
      for (let k = -5; k <= 5; k++) {
        const t = j / 20, x = k / 5, rib = Math.cos(3.14 * x);
        const r = s.r * (0.053 + 1.14 * Math.sin(3.14159 * t) ** 0.61) * (1 + 0.066 * rib);
        const split = i === 0 ? 0.78 * t : 0.091 * t;
        const angle = a - 0.651 * x * (1 - split);
        points.push(g.vertex(g.radial(angle, r, s.h * (1.31 * t - 0.25 * t ** 4 * x * x)),
          mul(p.mix([0.32, 0.48, 0.16], [0.82, 0.83, 0.45], t), 0.89 + 0.09 * rib + 0.04 * Math.cos(11 * x))));
      }
    out.push(g.grid(20, 10, false, points));
  }
  return out;
}
// Six narrow wings on the three lobes of a cassava capsule. Build the
// flanges from the actual shell so their bases follow the furrows.
function keels(s) {
  const out = [];
  for (let i = 0; i <= 5; i++) {
    const a = (i * g.TAU) / 6 + 0.47, points = [];
    for (let j = 0; j <= 23; j++)
      for (let k = -3; k <= 3; k++) {
        const t = 0.03 + (0.94 * j) / 23, v = k / 3, angle = a + 0.084 * v + 0.022 * Math.sin(11 * t + i);
        const root = section(s, t, angle).p, edge = (1 - v * v) ** 2;
        const width = s.r * Math.sin(3.14159 * t) ** 0.68 * (0.31 + 0.048 * Math.cos(36 * t + i));
        points.push(g.vertex(add(root, g.radial(angle, width * edge - 0.34, 0)),
          p.mix(mul(s.paint, 0.73), [0.84, 0.73, 0.41], 0.54 * edge)));
      }
    out.push(g.grid(23, 6, false, points));
  }
  return out;
}
function shell(s) {
  const f = s.fruit;
  const rows = f === 'warty' ? 64 : f === 'silique' ? 37 : ['wing', 'pod', 'flat'].includes(f) ? 56 : s.h < 25 ? 13 : 29;
  const sides = f === 'warty' ? 60 : ['berry', 'capsule', 'bulbil'].includes(f) ? 24 : f === 'fluted' ? 40 : f === 'wing' ? 32 : s.h < 25 ? 12 : 24;
  const points = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= sides - 1; j++) points.push(section(s, i / rows, (-j * g.TAU) / sides));
  const body = g.grid(rows, sides, true, points);
  const tip = section(s, 1.0, 0.0).p;
  let scar;
  if (['pod', 'wing', 'flat', 'silique', 'ridged'].includes(f)) {
    const h = min(s.h * 0.088, 6.0);
    scar = g.stalk([sub(tip, [0, s.h * 0.023, 0]), add(tip, [0.24 * h, 0.56 * h, 0]), add(tip, [0.61 * h, h, 0])], [s.r * 0.21, s.r * 0.11, 0.067], 6, s.paint, DARK);
  } else scar = b.oval(tip, s.r * 0.074, s.r * 0.047, DARK, 6);
  const calyx = f === 'lantern' ? husk(s) : s.form === 'cassava' ? keels(s)
    : ['pepper', 'ridged', 'capsule', 'berry', 'pod', 'flat', 'wing'].includes(f)
      ? [0, 1, 2, 3, 4].map((j) => b.blade(p.ZERO, (j * g.TAU) / 5, s.r * 1.14, s.r * 0.78, 0.31, 0.22, s.green, mul(s.green, 1.27), 0.73, 0.13, 6))
      : [];
  const bumps = [];
  if (f === 'warty')
    for (let i = 1; i <= 168; i++) {
      const a = i * TURN, t = 0.06 + 0.88 * g.random(i + 63);
      const pt = section(s, t, a).p, r = s.r * (0.051 + 0.093 * g.random(17 * i));
      bumps.push(b.oval(pt, r, 1.36 * r, mul(s.paint, 0.92 + 0.14 * g.random(i)), 5));
    }
  return g.merge([body, scar, ...calyx, ...bumps]);
}
// Chard flowers retain a corky perianth, fused into a multigerm seed ball.
function seed_ball(s) {
  const r = s.r;
  const parts = [b.oval([0, 0.59 * r, 0], r, r * 0.67, mul(s.paint, 0.74), 14)];
  for (let j = 0; j <= 3; j++) {
    const a = j * TURN, center = g.radial(a, 0.61 * r, 0.76 * r);
    parts.push(b.oval(center, 0.52 * r, 0.56 * r, mul(s.paint, 0.63), 11));
    for (let i = 0; i <= 4; i++) {
      const v = a + (i * g.TAU) / 5;
      parts.push(b.blade(add(center, g.radial(v, 0.29 * r, 0)), v, r * (0.72 + 0.23 * Math.sin(a + v)), 0.61 * r,
        0.74, 0.68, mul(s.paint, 0.45), s.paint, 0.48, 0.31, 9));
    }
  }
  return g.merge(parts);
}
// Several tiny fruits share a floral head.
function seeds(s) {
  const plume = s.fruit === 'pappus', dry = s.fruit === 'achene';
  const split = s.fruit === 'split';
  const n = plume ? 93 : dry ? 23 : split ? 2 : s.flower === 'lip' ? 4 : 1;
  const span = plume ? 47 : dry ? 5.4 : split ? 0.63 * s.r : 1.6 * s.r;
  const parts = [];
  if (s.form === 'spinach')
    for (let i = 0; i <= 3; i++)
      parts.push(b.blade(p.ZERO, i * TURN, 1.04 * s.h, 1.46 * s.r, 0.58, 0.64, mul(s.paint, 0.63), s.paint, 0.63, 0.38, 14));
  else if (plume || dry) {
    parts.push(b.oval(p.ZERO, span * 1.09, span * 0.16, mul(s.green, 0.86), 19));
    for (let i = 0; i <= 17; i++) {
      const a = i * TURN;
      parts.push(b.blade(g.radial(a, span * 0.58, -span * 0.09), a, span * 0.83, span * 0.39, 0.54, 0.36, s.green, DARK, 0.62, 0.17, 8));
    }
  } else if (s.flower === 'lip') parts.push(b.oval(p.ZERO, s.r * 1.98, 0.44 * s.r, DARK, 10));
  for (let i = 0; i <= n - 1; i++) {
    const a = i * TURN, u = Math.sqrt(i / n);
    const pt = split ? [(2 * i - 1) * span, 0, 0] : g.radial(a, span * u, 0);
    const r = split ? s.r * 0.69 : s.r;
    const h = s.h * (1 + 0.16 * Math.sin(37 * i)), end = add(pt, [0, h, 0]);
    const points = [];
    for (let j = 0; j <= 13; j++)
      for (let m = 0; m <= 19; m++) {
        const t = j / 13, v = (-m * g.TAU) / 20;
        const ridge = Math.cos(v * 5), w = r * (0.02 + Math.sin(3.1415 * t) ** 0.67) * (1 + 0.14 * ridge);
        points.push(g.vertex(add(pt, g.radial(v, w, h * t)), mul(s.paint, 0.87 + 0.1 * ridge)));
      }
    parts.push(g.grid(13, 20, true, points));
    if (s.form === 'carrot')
      for (let m = 0; m <= 3; m++)
        for (let k = 1; k <= 4; k++) {
          const t = k / 5, angle = (2 * i - 1) * (0.18 + m * 0.89), w = r * Math.sin(3.14159 * t) ** 0.67;
          const root = add(pt, g.radial(angle, w * 0.81, h * t)), tip = add(pt, g.radial(angle, w + 0.76, h * t + 0.57));
          parts.push(g.tube([root, tip, add(tip, g.radial(angle, 0.074, 0.19))], [0.094, 0.048, 0.009], 4, p.mix(s.paint, p.CREAM, 0.29)));
        }
    if (plume || dry)
      for (let j = 0; j <= (plume ? 6 : 3); j++) {
        const d = a + j * TURN, length = plume ? 28 : 1.4;
        parts.push(g.tube([end, add(end, g.radial(d, length * 0.24, length * 0.54)), add(end, g.radial(d, length * 0.72, length))],
          [r * 0.13, r * 0.079, 0.032], 4, p.CREAM));
      }
  }
  return g.merge(parts);
}
// At maturity the valves part and expose the black seeds of the alliums.
function capsule(s) {
  const gap = 0.27 * life.progress(s);
  const r = s.r, h = s.h;
  const parts = [b.oval([0, h * 0.31, 0], r * 0.77, h * 0.32, s.paint, 10)];
  for (let i = 0; i <= 2; i++) {
    const a = (i * g.TAU) / 3;
    parts.push(b.oval(g.radial(a, 0.39 * r, 0.67 * h), 0.46 * r, 0.29 * h, [0.109, 0.079, 0.058], 9));
    const points = [];
    for (let j = 0; j <= 13; j++)
      for (let m = -5; m <= 5; m++) {
        const t = j / 13, x = m / 5;
        const w = r * (0.24 + 0.74 * Math.sin(2.8 * t) + gap * t * t + 0.11 * Math.cos(2 * x));
        points.push(g.vertex(g.radial(a - x * (1.06 - gap * t), w, h * (t - 0.17 * t ** 4 * x * x)),
          p.mix(s.paint, s.rib, 0.29 * t + 0.13 * x * x)));
      }
    parts.push(g.grid(13, 10, false, points));
  }
  return g.merge(parts);
}
export function mesh(s) {
  const paint = life.color(s, [0.31, 0.54, 0.14], s.color, [0.39, 0.25, 0.11]);
  const q = { ...s, paint };
  if (s.flower === 'globe' && s.fruit === 'capsule') return capsule(q);
  if (s.form === 'chard') return seed_ball(q);
  if (['pappus', 'achene', 'nut', 'split', 'grain'].includes(q.fruit)) return seeds(q);
  return shell(q);
}
