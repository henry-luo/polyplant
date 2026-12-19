// Port of home_flora/seed_nut.ls. Female reproductive units in the same
// insertion frame as seed cones. The husk moves as a set of valves. Its
// spines use the very same surface function so that opening the burr cannot
// strand them in mid-air.
import * as b from './seed_surface.js';
import * as g from './geometry.js';
import * as m from '../botany/mesh.js';
import { add, sub, mul } from '../lambda/core.js';

function cup(p, l) {
  const q = p.q;
  const fringe = ['fringe', 'spiky'].includes(q.pattern);
  const ring = q.pattern === 'ring';
  const depth = q.pattern === 'flat' ? 0.012 : q.pattern === 'wart' ? 0.067 : 0.044;
  const deep = q.cup * 0.01;
  const h = p.h * deep;
  const n = [20, 10, 5][l], k = [48, 24, 12][l];
  const c = b.mix(p.hull, b.WOOD, 0.45);
  const pts = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k - 1; j++) {
    const t = i / n, a = (-g.TAU * j) / k, y = deep * t, z = 2 * y - 1;
    const row = t * (ring ? 6 : q.pattern === 'wart' ? 5 : 8);
    const tile = ring ? 0.0 : 0.23 * Math.cos(12 * a + Math.PI * Math.floor(row));
    const ridge = (0.5 - 0.5 * Math.cos(g.TAU * (row + tile))) ** 2;
    const lip = i === n ? 0.018 : 0.072;
    const radius = p.r * (Math.sqrt(1 - z * z) * (1 - 0.135 * z) + 0.105 + lip + ridge * (deep < 0.29 ? 0.012 : depth));
    const v = g.radial(a, radius, h * t);
    pts.push(g.vertex(add(p.base, v), mul(c, 0.73 + 0.34 * ridge + 0.23 * t + 0.08 * Math.cos(17 * a))));
  }
  const body = g.grid(n, k, true, pts);
  const count = fringe ? [59, 32, 14][l] : 0;
  const out = [body];
  if (fringe) for (let i = 0; i <= count - 1; i++) {
    const t = (i + 0.5) / count, a = i * m.TURN, y = t * deep;
    const z = 2 * y - 1, r = p.r * (Math.sqrt(1 - z * z) * (1 - 0.135 * z) + 0.14);
    const pos = add(p.base, g.radial(a, r, h * t));
    const tip = add(pos, g.radial(a, p.r * 0.43, p.r * (q.pattern === 'spiky' ? 0.46 : -0.53)));
    out.push(b.thorn(pos, tip, p.r * 0.115, mul(c, 0.84 + 0.21 * t), l));
  }
  return out;
}
function acorn(p, l) {
  const deep = [53, 708, 716, 720, 725, 988].includes(p.q.id);
  const color = b.mix([0.186, 0.32, 0.047], deep ? [0.128, 0.031, 0.014] : [0.249, 0.079, 0.012], p.ripe);
  const core = b.oval(p.base, p.r, p.h * 0.5, p.r, color, l, 11, 0.012, 0.135);
  const tip = b.oval(add(p.base, mul(b.UP, p.h * 0.978)), p.r * 0.079, p.r * 0.063, p.r * 0.079, b.WOOD, l);
  return [core, tip, ...cup(p, l)];
}
function shell(p, i, l) {
  const q = p.q;
  const bee = q.kind === 'beech', chest = q.kind === 'chestnut';
  const wrinkled = q.kind === 'walnut';
  const w = q.diameter * 0.5, d = q.seed * 0.5;
  const x = bee ? w * (2 * i - 1) : chest ? w * (i - 1) * 1.44 : 0.0;
  const base = add(p.base, [x, q.kind === 'hazel' ? 0.0 : (p.h - q.seed) * 0.48, 0.0]);
  const c = wrinkled ? [0.317, 0.155, 0.052] : q.kind === 'almond' ? [0.44, 0.26, 0.092]
    : q.kind === 'buckeye' ? [0.158, 0.041, 0.012] : [0.253, 0.075, 0.017];
  const color = b.mix([0.41, 0.39, 0.106], c, p.ripe);
  const cap = q.kind === 'buckeye' ? 0.64 : chest || q.kind === 'hazel' ? 0.53 : 0.21;
  const flatten = chest ? 0.717 : q.kind === 'almond' ? 0.66 : 0.94;
  const ribs = bee ? 3 : q.kind === 'hickory' ? 4 : wrinkled ? 10 : 8;
  const core = b.oval(base, w * flatten, d, w, color, l, ribs, bee ? 0.16 : wrinkled ? 0.095 : 0.034,
    q.kind === 'buckeye' ? 0.031 : wrinkled ? 0.09 : 0.19, q.kind === 'almond' ? 0.18 * w : 0.0);
  const eye = q.kind === 'buckeye'
    ? b.oval(add(base, [0.0, d * 0.23, w * 0.749]), w * 0.536, d * 0.53, w * 0.248, [0.57, 0.302, 0.108], Math.min(l + 1, 2))
    : b.oval(sub(base, mul(b.UP, w * 0.015)), cap * w * flatten, w * cap * 0.15, cap * w, [0.45, 0.246, 0.093], 2);
  const out = [core, eye];
  if (chest) for (let j = 0; j <= 2; j++) {
    const pt = add(base, mul(b.UP, q.seed * 0.98));
    out.push(b.thorn(pt, add(pt, g.radial(2.09 * j, 0.88, 2.9)), 0.39, b.WOOD, l));
  }
  return out;
}
function valve_point(p, a, t, x) {
  const q = p.q;
  const hazel = q.kind === 'hazel';
  const z = 2 * t - 1;
  const arc = hazel ? 0.05 + Math.sin(2.60 * t) ** 0.71 + 0.18 * t * t : 0.025 + Math.sqrt(Math.max(0.0, 1 - z * z));
  const groove = hazel ? 0.08 * Math.cos(7 * x) : 0.037 * Math.cos(x * Math.PI);
  const width = ((0.997 - 0.08 * p.gape * t) * Math.PI) / p.panels;
  const r = p.r * arc * (1 + groove - 0.066 * z);
  const theta = p.gape * (hazel ? 0.19 : q.kind === 'chestnut' ? 0.69 : 0.49) * t;
  const dist = p.h * t;
  const ray = g.radial(a, 1.0, 0.0);
  const dr = r * Math.cos(width * x);
  const height = dist * Math.cos(theta) - dr * Math.sin(theta);
  return add(add(p.base, g.radial(a + width * x, r, height)), mul(ray, dist * Math.sin(theta) + dr * (Math.cos(theta) - 1)));
}
// Line the inside of split walls with a pale endocarp. The return
// along each free edge is anchored to the very same two surfaces.
function lining(p, a, n, k, color) {
  const center = add(p.base, mul(b.UP, p.h * 0.48));
  const thick = ['hickory', 'brazil', 'walnut'].includes(p.q.kind) ? 0.14 : 0.088;
  const c = b.mix(color, [0.61, 0.427, 0.224], 0.57);
  const pts = [];
  for (let j = 0; j <= n; j++) for (let z = 0; z <= k; z++) {
    const t = j / n, pt = valve_point(p, a, t, (2 * z) / k - 1);
    pts.push(g.vertex(b.mix(pt, center, thick), mul(c, 0.62 + 0.33 * t)));
  }
  const inside = g.grid(n, k, false, pts);
  return [inside, ...[-1, 1].map((sign) => {
    const edge = [];
    for (let j = 0; j <= n; j++) for (let z = 0; z <= 1; z++) {
      const pt = valve_point(p, a, j / n, sign);
      edge.push(g.vertex(b.mix(pt, center, sign === 1 ? thick * z : thick * (1 - z)), mul(c, 1.06)));
    }
    return g.grid(n, 1, false, edge);
  })];
}
function panel(p, i, l) {
  const q = p.q;
  const hazel = q.kind === 'hazel';
  const n = [15, 9, 5][l], k = hazel ? [10, 6, 4][l] : [12, 7, 4][l];
  const a = (g.TAU * (i + 0.5)) / p.panels;
  const color = mul(p.hull, 0.82 + 0.25 * g.random(i * 31));
  const pts = [];
  for (let j = 0; j <= n; j++) for (let z = 0; z <= k; z++) {
    const x = 1 - (2 * z) / k;
    const edge = hazel ? 0.71 + 0.31 * (1 - x * x) + 0.079 * (z % 2) + 0.055 * Math.cos(11 * x) : 1.0;
    const t = (j / n) * edge, pt = valve_point(p, a, t, x);
    const grain = g.random(j * 107 + z * 7 + i), seam = z === 0 || z === k ? 0.68 : 1.0;
    pts.push(g.vertex(pt, mul(color, (0.65 + 0.27 * grain + 0.21 * t) * seam)));
  }
  const shellMesh = g.grid(n, k, false, pts);
  const count = q.kind === 'chestnut' ? [125, 43, 12][l] : q.kind === 'beech' ? [27, 10, 4][l] : q.id === 573 ? [23, 11, 5][l] : 0;
  const out = [shellMesh, ...(hazel || l === 2 || (!p.cut && p.gape === 0) ? [] : lining(p, a, n, k, color))];
  for (let j = 0; j <= count - 1; j++) {
    const t = 0.035 + (0.94 * (j + 0.5)) / count;
    const x = 1.82 * ((j * 0.618034) % 1.0) - 0.91;
    const at = valve_point(p, a, t, x), z = 2 * t - 1;
    const amount = q.kind === 'chestnut' ? 0.32 : q.kind === 'beech' ? 0.226 : 0.169;
    const axis = g.radial(a + (x * Math.PI) / p.panels, Math.sqrt(1 - z * z) + p.gape * t, z - p.gape * 0.29);
    const delta = mul(axis, amount * p.r * (0.72 + 0.44 * g.random(311 + j)));
    out.push(b.thorn(sub(at, mul(delta, 0.09)), add(at, delta), p.r * (q.id === 573 ? 0.061 : l === 0 ? 0.024 : 0.045),
      mul(color, 0.89 + 0.62 * g.random(j)), l));
  }
  return out;
}
// The woody capsule encloses tightly packed wedges around the
// central placenta. Keep the two rows and seed count at every LOD.
function brazil(p, l) {
  const q = p.q, n = Math.floor(q.count / 2);
  const w = q.diameter * 0.5;
  const rows = [10, 6, 4][l], cols = [12, 8, 5][l];
  const core = b.oval(p.base, p.r * 0.211, p.h * 0.41, p.r * 0.211, [0.34, 0.164, 0.049], l);
  const out = [core];
  for (let i = 0; i <= q.count - 1; i++) {
    const upper = i >= n;
    const a = (g.TAU * (i + (upper ? 0.5 : 0.0))) / n, side = g.radial(a + Math.PI * 0.5, 1.0, 0);
    const y = p.h * (upper ? 0.61 : 0.39);
    const pts = [];
    for (let j = 0; j <= rows; j++) for (let k = 0; k <= cols - 1; k++) {
      const t = j / rows, angle = (-g.TAU * k) / cols, rib = Math.cos(angle * 3);
      const r = p.r * 0.147 + q.seed * t, f = (0.16 + Math.sin(Math.PI * t) ** 0.38) * (1 + 0.113 * rib);
      const v = add(g.radial(a, r, y + Math.sin(angle) * w * f * 1.17), mul(side, Math.cos(angle) * f * r * 0.387));
      pts.push(g.vertex(add(p.base, v), mul([0.212, 0.075, 0.019], 0.79 + 0.22 * rib + 0.24 * t + 0.21 * g.random(i))));
    }
    out.push(g.grid(rows, cols, true, pts));
  }
  return out;
}
function cashew(p, l) {
  const q = p.q;
  const c = b.mix([0.171, 0.273, 0.03], q.id === 892 ? [0.826, 0.088, 0.006] : [0.915, 0.411, 0.024], p.ripe);
  const apple = b.oval(p.base, p.r, 0.5 * p.h, p.r * 0.95, c, l, 5, 0.027, -0.42);
  const w = q.diameter * 0.44;
  const body = b.oval(add(p.base, mul(b.UP, p.h * 0.972)), w, q.seed * 0.5, w * 0.76, [0.146, 0.139, 0.074], l, 2, 0.044, 0.07, 0.94 * w);
  return [apple, body];
}
export function build(q, s, l) {
  const stage = s.bloomStage;
  const green = b.ramp(stage, 100, 166), ripe = b.ramp(stage, 150, 212), dry = b.ramp(stage, 200, 293);
  const size = (0.131 + 0.869 * green) * (1 - 0.079 * dry);
  const stalk = q.id === 0 ? 26 : q.id === 699 ? 3 : Math.min(0.32 * q.length, 16);
  const base = mul(b.UP, stalk);
  const whole = q.valves === 0;
  const hazel = q.kind === 'hazel';
  const cut = s.section === true;
  const split = whole ? 0.0 : hazel ? 0.44 + 0.41 * ripe : b.ramp(stage, 171, 220);
  const young = q.kind === 'brazil' ? [0.146, 0.112, 0.036] : [0.11, 0.24, 0.032];
  const mature = q.kind === 'walnut' || q.kind === 'buckeye' ? [0.287, 0.299, 0.056]
    : q.kind === 'gevuina' ? [0.132, 0.021, 0.012] : hazel ? [0.248, 0.284, 0.038]
    : q.kind === 'brazil' ? [0.112, 0.052, 0.018] : [0.37, 0.196, 0.044];
  const hull = b.mix(b.mix(young, mature, ripe), [0.139, 0.052, 0.009], dry);
  const panels = whole ? 8 : q.valves;
  const p = { cut, base, h: q.length, r: q.width * 0.5, q, hull, gape: split, panels, ripe };
  let parts;
  if (q.kind === 'acorn') parts = acorn(p, l);
  else if (q.kind === 'cashew') parts = cashew(p, l);
  else if (whole && !cut) parts = [b.oval(base, p.r, 0.5 * p.h, p.r, hull, l, q.kind === 'brazil' ? 13 : 7, q.kind === 'brazil' ? 0.061 : 0.026, 0.04)];
  else {
    parts = [];
    for (let i = 0; i <= panels - 1; i++) if (!cut || Math.cos((g.TAU * (i + 0.5)) / panels) < 0.49) parts.push(...panel(p, i, l));
    if (!(split === 0 && !cut)) {
      if (q.kind === 'brazil') parts.push(...brazil(p, l));
      else {
        if (!hazel) parts.push(b.oval(base, p.r * 0.55, (q.length - q.seed) * 0.34, p.r * 0.53, b.mix(hull, [0.594, 0.399, 0.172], 0.6), l));
        for (let j = 0; j <= q.count - 1; j++) parts.push(...shell(p, j, l));
      }
    }
  }
  return b.finish([b.stalk(stalk * 1.09, Math.min(0.091 * q.width, 3.9), b.STEM, l), ...parts], size, stalk, q.length);
}
