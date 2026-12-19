// Port of home_flora/seed_cone.ls. Ovuliferous scales follow a spiral
// around the rachis. Each thick scale has a narrow heel, a flared shield and
// a raised umbo. The free edge rotates away from the axis as the cone dries.
import * as g from './geometry.js';
import * as b from './seed_surface.js';
import * as m from '../botany/mesh.js';
import { add, sub, mul } from '../lambda/core.js';

function radius(q, t) {
  const c = q.kind === 'fir' ? 0.19 : ['soft', 'douglas'].includes(q.kind) ? 0.46 : 0.59;
  const taper = q.kind === 'fir' ? 0.035 : q.kind === 'stone' ? 0.21 : 0.34;
  return Math.sin(Math.PI * t) ** c * (1 + taper * (0.45 - t));
}
const RIM = [0.17, 0.33, 0.56, 0.79, 0.97, 1.0, 0.86, 0.53, 0.22];
const RING_T = [0.0, 0.24, 0.49, 0.65, 0.74, 0.82, 0.875, 0.918, 0.967, 1.0];
const RIMLIGHT = [0.0, 0.0, 0.0, -0.06, 0.08, 0.24, 0.17, 0.08, -0.32, -0.27];
function scale_mesh(p, v, l) {
  const n = p.fixed ? [9, 8, 7][l] : [9, 3, 2][l];
  const k = p.fixed ? 12 : [12, 6, 4][l];
  const shade = v.color;
  const hard = !(p.soft || p.fir);
  const w = v.width, h = v.thick;
  const dy = v.rise, dr = v.reach;
  const normal = m.unit(sub(mul(v.ray, dy), mul(b.UP, dr)));
  const pts = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k - 1; j++) {
    const ring = l === 0 || !p.fixed ? i : l === 1 ? [0, 1, 2, 3, 4, 5, 6, 7, 9][i] : [0, 2, 3, 4, 5, 6, 7, 9][i];
    const t = l !== 0 && !p.fixed ? i / n : RING_T[ring];
    const a = (-g.TAU * j) / k;
    const rim = i === n ? 0.021 : hard && (l === 0 || p.fixed) ? RIM[ring] : (0.22 + 1.22 * t) * Math.sin(0.19 + 2.83 * t) ** 0.29;
    const bevel = hard ? 0.95 + 0.05 * Math.cos(4 * a) + 0.047 * Math.sin(5 * a + v.phase) : 1.0;
    const u = Math.sin(a) * rim * bevel, z = Math.cos(a) * rim * bevel;
    const foot = add(add(v.base, mul(v.ray, dr * t)), mul(b.UP, dy * t + 0.25 * dy * t * (1 - t)));
    const bump = hard ? 1.0 + 0.41 * t * t : 1.0;
    const pt = add(add(foot, mul(v.side, w * u)), mul(normal, h * z * bump));
    const ridge = 0.113 * Math.cos(9 * a) + 0.062 * Math.sin(32 * t + 4 * a);
    const rimlight = hard && l === 0 ? RIMLIGHT[i] : i === n - 1 ? 0.18 : 0.0;
    const light = 0.36 + 0.66 * t + ridge + 0.13 * z + rimlight + 0.088 * Math.sin(7 * a + v.phase + t);
    pts.push(g.vertex(pt, mul(shade, light)));
  }
  return g.grid(n, k, true, pts);
}
// Three teeth projecting past each Douglas fir scale are the bract,
// distinct from the scale itself.
function bract(v, tip, l) {
  const n = l === 0 ? 4 : l === 1 ? 2 : 1;
  const color = b.mix(v.color, [0.62, 0.35, 0.102], 0.51);
  const pts = [];
  for (let i = 0; i <= n; i++) for (let j = -3; j <= 3; j++) {
    const t = i / n, x = j / 3.0;
    const tooth = j === 0 ? 1.0 : Math.abs(j) === 2 ? 0.66 : 0.29;
    const pt = add(add(add(tip, mul(v.side, v.width * 0.45 * x)), mul(v.ray, v.thick * (1.22 * t * tooth - 0.64))),
      mul(b.UP, v.width * (-0.19 + t * tooth)));
    pts.push(g.vertex(pt, mul(color, 0.78 + 0.25 * t - 0.12 * x * x)));
  }
  return g.grid(n, 6, false, pts);
}
function pair(p, v, tip, l) {
  const q = p.q;
  const d = Math.min(q.seed, p.unit * 1.29);
  const w = Math.min(d * 0.29, v.width * 0.39);
  // On sparse levels the shield tapers to a single point sooner.
  const seat = p.stone ? [0.166, 0.264, 0.354][l] : 0.29;
  const mid = add(sub(sub(tip, mul(v.ray, seat * v.reach)), mul(b.UP, seat * v.rise)), mul(b.UP, v.thick * 0.61));
  const c = p.stone ? [0.105, 0.039, 0.013] : [0.102, 0.045, 0.015];
  return [-1, 1].flatMap((s) => {
    const root = sub(add(mid, mul(v.side, s * w * 1.07)), mul(b.UP, 0.18 * d));
    const out = [b.oval(root, w, d * 0.5, w * 0.88, c, l === 0 ? 1 : 2, 0, 0.0, 0.23)];
    if (!(p.stone || l > 0)) {
      const pts = [];
      for (let i = 0; i <= 3; i++) for (let j = -1; j <= 1; j++) {
        const t = i / 3.0;
        pts.push(g.vertex(add(add(add(root, mul(b.UP, (0.69 + 1.65 * t) * d)), mul(v.side, w * j * (1.3 - t))), mul(v.ray, t * t * d * 0.55)),
          mul([0.44, 0.25, 0.094], 0.7 + 0.21 * t)));
      }
      out.push(g.grid(3, 2, false, pts));
    }
    return out;
  });
}
// Turns per scale run. Bias the divergence toward the golden angle
// to prevent successive runs from stacking in exact vertical columns.
const azimuth = (p, i) => i * p.angle + 0.034 * Math.sin(i * 32);
function scale(p, i, l) {
  const q = p.q, t = (i + 0.5) / p.n, a = azimuth(p, i);
  const ray = g.radial(a, 1.0, 0), side = g.radial(a + Math.PI * 0.5, 1.0, 0);
  const u = 0.035 + 0.93 * t;
  const f = radius(q, u);
  const outer = p.r * f;
  const bias = ['sealed', 'knob'].includes(q.kind) ? (0.17 + 0.16 * Math.cos(a)) * (1 - t) ** 2 : 0.0;
  const width = Math.min(p.unit * (0.72 + 0.37 * f), outer * 0.91) * (1 - 0.066 * p.spread);
  const origin = p.stalk;
  const gap = Math.min(p.unit * (p.soft ? 1.94 : 1.61), p.h * 0.28);
  const rise = gap * (1.0 - 0.53 * p.spread) * (1.0 - 0.29 * t) * (0.93 + 0.14 * g.random(i + 54));
  const shift = ['knob', 'sealed', 'soft'].includes(q.kind) ? p.r * 0.145 * t * t : 0.0;
  const base = add([shift, origin + gap * 0.15 + (p.h - 0.94 * gap) * t, 0.0], mul(ray, outer * 0.215));
  const reach = outer * (0.685 + bias + 0.13 * p.spread);
  const thick = p.unit * (p.soft || p.fir ? 0.244 : p.stone ? 0.434 : 0.392) * (1 - 0.37 * p.spread) * Math.min(1.0, 1.6 * f);
  const end = add(add(base, mul(ray, reach)), mul(b.UP, rise));
  const color = mul(p.color, 0.61 + 0.59 * g.random(i + q.id) + 0.15 * t);
  const v = { phase: i * 1.27, base, ray, side, width, thick, rise, reach, color };
  const thorn = q.kind === 'inward' ? -0.87 : q.kind === 'hook' ? 0.86 : 0.29;
  const seeds = !p.fir && p.spread > 0.41 && p.stage < 263 && t > 0.23 &&
    t < (p.stone || q.length < 70 ? 0.66 : 0.76) && (i % p.skip === 0 || (p.cut && i % 4 === 0));
  return [scale_mesh(p, v, l),
    ...(q.kind === 'douglas' ? [bract(v, end, l)]
      : q.spine > 0 && (l === 0 || q.spine > 2) && t < 0.95
        ? [b.thorn(sub(end, mul(ray, 0.38 * thick)), add(end, mul(add(mul(ray, thorn < 0 ? 0.22 : 0.85), mul(b.UP, thorn)), q.spine)),
          Math.min(0.46 * thick, 0.44 * q.spine), mul(color, 1.14), l)] : []),
    ...(seeds ? pair(p, v, end, l) : [])];
}
function exposed(p, i, l) {
  const a = azimuth(p, i);
  const ray = g.radial(a, 1.0, 0.0), side = g.radial(a + Math.PI * 0.5, 1.0, 0.0);
  const center = mul(b.UP, p.stalk + p.h * (0.135 + (0.78 * i) / p.n));
  const width = Math.min(0.24 * p.q.seed, 0.18 * p.r);
  const reach = p.r * 0.61;
  const v = { base: center, ray, side, width: width * 2.52, thick: 0.61 * width, rise: 0.63 * width, reach, phase: a, color: p.color };
  const tip = add(add(center, mul(ray, reach)), mul(b.UP, v.rise));
  return [scale_mesh(p, v, l), ...pair(p, v, tip, l)];
}
export function build(q, s, l) {
  const stage = s.bloomStage;
  const cut = s.section === true;
  const held = ['retained', 'sealed', 'knob'].includes(q.kind);
  const fir = q.kind === 'fir', soft = ['soft', 'douglas'].includes(q.kind);
  const stone = ['stone', 'retained'].includes(q.kind) || [276, 762, 763, 768].includes(q.id);
  const size = 0.12 + 0.88 * b.ramp(stage, 0, 190);
  const spread = cut ? 1.0 : fir ? 0.10 : q.kind === 'retained' ? 0.13 : b.ramp(stage, held ? 210 : 159, held ? 252 : 209);
  const h = q.length, r = q.width * 0.5 - (q.kind === 'hook' ? q.spine * 0.65 : 0.0);
  const n = s.fixed || l === 0 || q.scales <= 24 ? q.scales : l === 1 ? Math.max(18, Math.trunc(q.scales * 0.66)) : Math.max(13, Math.trunc(q.scales * 0.33));
  const unit = Math.sqrt((Math.PI * r * h) / n) * 0.88;
  const stalk = Math.min(0.11 * h, r * 0.43);
  const fresh = fir ? [0.126, 0.048, 0.246] : [87, 784, 767].includes(q.id) ? [0.171, 0.062, 0.081] : [0.124, 0.221, 0.054];
  const ripe = fir ? [0.121, 0.069, 0.198] : q.kind === 'douglas' ? [0.251, 0.083, 0.021]
    : ['sealed', 'knob'].includes(q.kind) ? [0.218, 0.116, 0.065] : soft ? [0.281, 0.119, 0.032]
    : stone ? [0.238, 0.083, 0.031] : q.kind === 'hook' ? [0.319, 0.172, 0.066] : [0.227, 0.093, 0.033];
  const color = b.mix(b.mix(fresh, ripe, b.ramp(stage, 106, 200)), [0.144, 0.081, 0.047], b.ramp(stage, 207, 300));
  const angle = 0.62 * m.TURN + (0.38 * g.TAU * q.spiral[0]) / q.spiral[1];
  const p = {
    h, r, n, q, unit, angle, spread, soft, stone, fir, stage,
    stalk, color, fixed: s.fixed === true, skip: stone ? 3 : s.fixed ? 9 : [9, 13, 17][l], cut,
  };
  const rachis = r * (cut ? 0.256 : 0.398);
  const core = b.oval(mul(b.UP, stalk), rachis, h * 0.459, rachis, mul(color, 0.42), l, 0, 0.0, 0.21);
  // A section removes the shield over the seed pair. Keep the short
  // basal portion of that scale to support the seeds along the axis.
  const scales = [];
  for (let i = 0; i <= n - 1; i++) {
    if (fir && !(i / n < 1 - 0.92 * b.ramp(stage, 217, 300))) continue;
    const window = cut && Math.cos(azimuth(p, i)) >= 0.69;
    if (!window) scales.push(...scale(p, i, l));
    else if (stone && stage < 263 && i / n > 0.19 && i / n < 0.71) scales.push(...exposed(p, i, l));
  }
  return b.finish([b.stalk(stalk * 1.48, Math.min(r * 0.129, 5.2), b.WOOD, l), core, ...scales], size, stalk, h);
}
