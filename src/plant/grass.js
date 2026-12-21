// Port of the meadows of plant/grass.ls: TreeGen plants/meadow.js and
// surfaces.js. The draw cursor is independent of tessellation. Grow in unit
// height, then scale each vertex.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as grid from './grid_distance.js';
import * as v from '../lambda/scene/camera.js';
import * as rng from '../botany/random.js';
import { add, sub, mul } from '../lambda/core.js';

const at = (p, i) => rng.draw(p.seed, i);
const vary = (p, i) => 1.0 + (at(p, i) - 0.5) * p.variation;
const quant = Math.fround;
function vertex(p, pos, c, u, t) {
  // The reference writes a unit-height Float32 buffer, then scales it in place.
  const y = quant(pos[1]) * p.h;
  return {
    projection: p.projection, p: p.projection ? pos : [quant(quant(pos[0]) * p.scale + y * p.drift), quant(y), quant(quant(pos[2]) * p.scale)],
    c, uv: [0.51375 + 0.2225 * u, 0.51375 + 0.2225 * t],
  };
}
function tube(p, base, end, r, tip, c, n) {
  const axes = m.around(m.unit(sub(end, base)));
  const points = [];
  for (let row = 0; row <= 1; row++) for (let i = 0; i <= n; i++) {
    const a = (i * 2.0 * Math.PI) / n;
    const pos = add(row === 0 ? base : end, mul(m.direction(axes, a), row === 0 ? r : tip));
    points.push(vertex(p, pos, mul(c, row === 0 ? 0.91 : 1.08), i / n, row));
  }
  return m.surface(points, 1, n);
}
function ribbon(p, base, dir, reach, rise, arch, width, c, phase, twist, rows, fold, shape, flare) {
  const side = m.unit(v.cross(dir, m.UP));
  const points = [];
  for (let j = 0; j <= rows; j++) for (const x of [-1.0, 0.0, 1.0]) {
    const t = j / rows;
    const half = width * (0.022 + Math.max(0.0, Math.sin(Math.PI * t)) ** shape * (1 + flare * (t - 0.5)));
    const mid = add(add(base, mul(dir, reach * t)), mul(m.UP, rise * t + arch * 4 * t * (1 - t)));
    const a = twist * t * t;
    const pos = add(add(mid, mul(side, x * half * Math.cos(a))), mul(m.UP, half * (fold * x * x + x * Math.sin(a))));
    const light = (0.65 + 0.48 * Math.sqrt(t)) * (1 - 0.11 * Math.abs(x) + 0.045 * Math.sin(x * 12 + phase + t * 6));
    points.push(vertex(p, pos, mul(c, light), (x + 1) * 0.5, t));
  }
  return m.surface(points, rows, 2);
}
function meadow_leaf(p, s, i) {
  const k = 1 + i * 11, a = i * m.TURN + p.phase;
  const outer = Math.sqrt((i + at(p, k)) / p.blades);
  const carpet = s.form === 'carpet';
  const node = (Math.trunc(i / 18) % 10) + 1, bearing = (i % 9) * m.TURN;
  const foot = carpet ? m.radial(bearing, node * 0.073 * s.spread) : m.radial(a, s.spread * outer * (0.09 + 0.14 * at(p, k + 1)));
  const age = outer ** (p.stiff ? 3.1 : 2.36);
  const reach = s.spread * (0.04 + outer ** 1.7 * (0.37 + 0.42 * at(p, k + 2)));
  const direction = add(m.radial(a + 0.63 * (at(p, k + 3) - 0.5)), [p.push / Math.max(0.21, reach), 0.0, 0.0]);
  const rise = s.rise * (0.72 + 0.34 * at(p, k + 4)) * (1 - age * (p.stiff ? 0.69 : 0.96));
  const arch = s.arch * outer * (0.54 + 0.74 * at(p, k + 5));
  const dry = age > (p.lush ? 0.92 : 0.68) + at(p, k + 6) * 0.32;
  const col = mul(add(p.green, mul(sub(dry ? p.straw : p.gold, p.green), dry ? 0.31 + 0.52 * at(p, k + 7) : 0.057 * at(p, k + 7))), vary(p, k + 8));
  const width = s.size * (0.54 + 0.68 * at(p, k + 9));
  const turn = (at(p, k + 10) - 0.5) * (p.stiff ? 0.67 : 1.71);
  return [...(carpet && i % 18 < 9 ? [tube(p, m.radial(bearing, (node - 1) * 0.073 * s.spread), foot, 0.005, 0.004, p.green, 4)] : []),
    ribbon(p, foot, direction, reach, rise, arch, width, col, a, turn, p.stiff ? 6 : 9, s.form === 'spike' ? 0.87 : 0.34, 0.42, -0.65)];
}
function rays(p, f, base, axis, basis, c, length, start) {
  const cloud = f === 'cloud', fan = f === 'fan', silk = f === 'silk';
  const n = cloud ? 15 : fan ? 16 : silk ? 14 : 9;
  const hairs = fan ? 11 : cloud ? 4 : 5;
  const out = [];
  for (let j = 0; j <= n - 1; j++) {
    const k = start + j * (2 + 3 * hairs), t = j / n;
    const pos = add(base, mul(axis, length * t * 0.89));
    const width = length * (cloud ? 0.31 : fan ? 0.43 : silk ? 0.156 : 0.124) * (1 - 0.72 * t) * vary(p, k);
    const ray = add(mul(m.direction(basis, m.TURN * j), width), mul(axis, length * (1 - t) * (silk ? 0.91 : fan ? 0.79 : 0.41)));
    const colour = mul(c, vary(p, k + 1));
    out.push(tube(p, pos, add(pos, ray), fan ? 0.0029 : 0.00119, 0.00054, colour, 3));
    for (let b = 0; b <= hairs - 1; b++) {
      const r = k + 2 + 3 * b, node = add(pos, mul(ray, 0.18 + 0.79 * at(p, r)));
      const hair = add(add(node, mul(m.direction(basis, m.TURN * b), (cloud ? 0.034 : fan ? 0.016 : 0.011) * vary(p, r + 1))),
        mul(axis, (fan ? 0.044 : silk ? 0.072 : 0.024) * vary(p, r + 2)));
      out.push(tube(p, node, hair, fan ? 0.0029 : cloud ? 0.0015 : 0.00196, 0.00022, colour, 3));
    }
  }
  return out;
}
function spike(p, f, base, axis, basis, c, length, start) {
  const plume = f === 'brush', n = plume ? 112 : 39;
  const out = [];
  for (let j = 0; j <= n - 1; j++) {
    const t = j / n, pos = add(base, mul(axis, length * t));
    const width = (plume ? 0.023 : 0.008) * (0.56 + 0.45 * Math.sin(Math.PI * t)) * (1 - 0.62 * t ** 5.0);
    const tip = add(add(pos, mul(m.direction(basis, j * m.TURN), width * vary(p, start + j * 2))), mul(axis, 0.026 * vary(p, start + j * 2 + 1)));
    out.push(tube(p, pos, tip, plume ? 0.0036 : 0.003, 0.00049, c, 3));
    if (plume) out.push(tube(p, tip, add(tip, mul(sub(tip, pos), 0.47)), 0.00093, 0.00016, c, 3));
  }
  return out;
}
function raceme(p, f, base, side, axis, basis, c, stem, length) {
  const single = f === 'inflexa', carpet = f === 'carpet';
  const n = single ? 1 : carpet ? 2 : p.species === 'Dallisgrass' ? 5 : p.species === 'Brownseed Paspalum' ? 6 : 9;
  const out = single || carpet ? [] : [tube(p, base, add(base, mul(axis, length)), 0.0021, 0.0008, stem, 4)];
  for (let k = 0; k <= n - 1; k++) {
    const node = carpet ? base : add(base, mul(axis, length * k / n));
    const dir = single || carpet ? side : m.direction(basis, k * m.TURN);
    const step = carpet ? add(mul(axis, length), mul(side, (k * 2 - 1) * 0.091))
      : add(mul(dir, length * (single ? 0.88 : 0.53 - 0.17 * k / n)), mul(axis, length * (single ? -0.23 : 0.35)));
    out.push(tube(p, node, add(node, step), carpet ? 0.0024 : 0.0023, carpet ? 0.00087 : 0.0007, stem, 4));
    for (let j = 0; j <= (carpet ? 14 : 13); j++) {
      const sign = j % 2 === 0 ? -1.0 : 1.0;
      const root = add(node, mul(step, j / (carpet ? 15.0 : 14.0)));
      const tip = add(add(root, mul(dir, carpet ? sign * 0.008 : 0.008)), mul(axis, carpet ? 0.016 : single ? -0.027 : 0.012 * sign));
      out.push(tube(p, root, tip, 0.0039, carpet ? 0.0016 : 0.0017, c, 4));
    }
  }
  return out;
}
function plumes(p, f, base, axis, basis, c, stem, length, a, start) {
  const out = [];
  if (f === 'matRush') {
    out.push(tube(p, base, add(base, mul(axis, length)), 0.0034, 0.0012, stem, 5));
    for (let j = 0; j <= 6; j++) {
      const q = add(base, mul(axis, length * j / 7)), b = j * m.TURN + a;
      out.push(tube(p, q, add(add(q, mul(m.direction(basis, b), 0.023)), mul(axis, 0.058)), 0.0047, 0.00025, stem, 4));
      for (let k = 0; k <= 7; k++) {
        const r = start + j * 16 + k * 2;
        out.push(tube(p, q, add(add(q, mul(m.direction(basis, b + k * m.TURN), 0.009 + 0.009 * at(p, r))), mul(axis, 0.009 + 0.017 * at(p, r + 1))), 0.0042, 0.0029, c, 5));
      }
    }
  } else if (f === 'featherAwn') {
    const pale = add(c, mul(sub(m.linear('#fff7e8'), c), 0.64));
    out.push(tube(p, base, add(base, mul(axis, length)), 0.0023, 0.0008, c, 4));
    for (let k = 0; k <= 6; k++) {
      const q = add(base, mul(axis, length * 0.125 * k)), d = m.direction(basis, m.TURN * k);
      const cross = m.direction(basis, m.TURN * k + Math.PI / 2), root = add(add(q, mul(d, 0.016)), mul(axis, 0.056));
      const curve = [];
      for (let j = 0; j <= 15; j++) {
        const t = j / 15, ang = 3 * Math.PI * t;
        curve.push(add(add(add(root, mul(d, 0.069 * t + 0.012 * Math.sin(ang))), mul(axis, 0.099 * t * (1 - 1.4 * t) + 0.014 * (1 - Math.cos(ang)))), mul(cross, 0.009 * Math.sin(ang))));
      }
      out.push(tube(p, q, root, 0.0039, 0.00094, c, 4));
      for (let j = 1; j <= 15; j++) out.push(tube(p, curve[j - 1], curve[j], 0.00104 - 0.00058 * j / 15, 0.00093 - 0.00058 * j / 15, pale, 3));
    }
  } else if (f === 'bluestem') {
    const pale = add(c, mul(sub(m.linear('#ffefd8'), c), 0.62));
    out.push(tube(p, base, add(base, mul(axis, length)), 0.0019, 0.00067, c, 4));
    for (let j = 0; j <= 5; j++) {
      const q = add(base, mul(axis, length * j * 0.156)), ray = add(mul(m.direction(basis, m.TURN * j), 0.023), mul(axis, 0.081));
      out.push(tube(p, q, add(q, ray), 0.0022, 0.00042, c, 4));
      for (let b = 0; b <= 8; b++) {
        const root = add(q, mul(ray, b / 10));
        out.push(tube(p, root, add(add(root, mul(m.direction(basis, b * m.TURN), 0.0073)), mul(axis, 0.023)), 0.00116, 0.00027, pale, 3));
      }
    }
  } else {
    for (let k = 0; k <= 5; k++) {
      const q = add(base, mul(axis, length * k / 6)), d = m.direction(basis, k * m.TURN);
      const elbow = add(add(q, mul(d, 0.044 * vary(p, start + 11 * k))), mul(axis, 0.035));
      out.push(tube(p, q, elbow, 0.003, 0.0015, stem, 3));
      for (let b = 0; b <= 4; b++) {
        const r = start + 11 * k + 1 + 2 * b;
        const tip = add(add(elbow, mul(m.direction(basis, b * m.TURN), 0.022 * vary(p, r))), mul(axis, 0.049 * vary(p, r + 1)));
        const knee = add(add(tip, mul(d, 0.016)), mul(axis, 0.017));
        out.push(tube(p, elbow, tip, 0.0064, 0.0009, c, 4), tube(p, tip, knee, 0.0012, 0.00061, mul(c, 0.26), 3),
          tube(p, knee, add(knee, mul(axis, 0.032)), 0.00062, 0.00018, mul(c, 0.26), 3));
      }
    }
  }
  return out;
}
function droop(p, a, base, side, length, stem, c, start) {
  const curve = [];
  for (let j = 0; j <= 10; j++) {
    const t = j / 10;
    curve.push(add(add(base, mul(side, length * 0.81 * t)), mul(m.UP, length * t * (0.72 - 1.14 * t))));
  }
  const out = [];
  for (let j = 1; j <= 10; j++) {
    const q = curve[j];
    out.push(tube(p, curve[j - 1], q, 0.002, 0.0017, stem, 4));
    for (let k = 0; k <= 1; k++) {
      const r = start + (j - 1) * 4 + 2 * k;
      const d = m.radial(a + 1.64 * (k - 0.5), 0.019 + 0.04 * at(p, r), -0.022 - 0.062 * at(p, r + 1));
      out.push(tube(p, q, add(q, d), 0.0017, 0.0011, stem, 3));
      for (let b = 0; b <= 2; b++) {
        const grain = add(q, mul(d, 1 - 0.17 * b)), awn = add(m.radial(a + m.TURN * b, 0.017), mul(d, 0.55));
        out.push(tube(p, grain, add(grain, awn), 0.0058, 0.0011, c, 4), tube(p, add(grain, awn), add(grain, mul(awn, 2)), 0.001, 0.00021, c, 3));
      }
    }
  }
  return out;
}
// Number of random draws in the head after the four stem draws.
const DRAWS = { fine: 153, cloud: 210, fan: 560, silk: 238, brush: 224, spike: 78, forked: 66, matRush: 112, drooping: 40 };
function head(p, s, i) {
  const f = s.form;
  const k = 1 + p.blades * 11 + i * (4 + (DRAWS[f] ?? 0));
  const a = p.phase + m.TURN * i;
  const side = m.radial(a);
  const foot = mul(side, at(p, k) * s.spread * 0.19);
  const length = s.panicle * (0.81 + 0.31 * at(p, k + 1));
  const lean = (p.stiff ? 0.34 : 0.58) * s.spread * (0.1 + 0.9 * Math.sqrt((i + 0.2) / p.heads));
  const tall = f === 'matRush' ? 0.48 + 0.345 * at(p, k + 2) : f === 'silk' ? 0.61 + 0.39 * at(p, k + 2) - lean * 0.37 : 0.77 + 0.211 * at(p, k + 2);
  const c = mul(p.gold, vary(p, k + 3));
  const stem = add(p.green, mul(sub(c, p.green), f === 'cloud' ? 0.27 : 0.41));
  const base = add(add(foot, mul(side, lean * 0.74)), [p.push, tall - (f === 'drooping' ? 0.07 : length), 0.0]);
  const axis = m.unit(add(mul(side, lean * 1.6), [f === 'silk' ? p.push * 2.5 + lean * 0.61 : p.push, 1.0, 0.0]));
  const basis = m.around(axis);
  const r = ['cloud', 'silk'].includes(f) ? 0.0011 : 0.0023;
  return [tube(p, foot, base, r * 1.2, r, stem, 4),
    ...(['paspalum', 'inflexa', 'carpet'].includes(f) ? raceme(p, f, base, side, axis, basis, c, stem, length)
      : f === 'drooping' ? droop(p, a, base, side, length, stem, c, k + 4)
      : ['matRush', 'featherAwn', 'bluestem'].includes(f) ? plumes(p, f, base, axis, basis, c, stem, length, a, k + 4)
      : [tube(p, base, add(base, mul(axis, length)), r, r * 0.36, c, 4),
        ...(['brush', 'spike'].includes(f) ? spike(p, f, base, axis, basis, c, length, k + 4)
          : f === 'forked' ? plumes(p, f, base, axis, basis, c, stem, length, a, k + 4)
          : rays(p, f, base, axis, basis, c, length, k + 4))])];
}
export function grow(recipe, s) {
  const h = recipe.height * (recipe.variant === 'short' ? 0.58 : 1.0);
  const lean = recipe.lean + (recipe.variant === 'windswept' ? 0.3 : 0.0);
  const leaf = m.linear(recipe.leaf), seed = m.linear(recipe.tips), straw = m.linear('#bea061');
  const dry = recipe.variant === 'dry', lush = recipe.variant === 'lush';
  const n = Math.trunc(Math.ceil(s.count * recipe.density * (lush ? 1.28 : 1.0)));
  const b = Math.trunc(Math.ceil(s.heads * recipe.density * (recipe.variant === 'seeded' ? 1.65 : lush ? 0.34 : 1.0)));
  const p = {
    ...recipe, h, scale: (h * recipe.spread) / s.spread, drift: lean, lush, blades: n, heads: b,
    phase: 2 * Math.PI * at(recipe, 0), stiff: ['fine', 'spike'].includes(s.form), straw,
    push: s.form === 'silk' ? 0.156 : s.form === 'spike' ? 0.11 : 0.0,
    green: dry ? add(leaf, mul(sub(straw, leaf), 0.84)) : leaf, gold: dry ? add(seed, mul(sub(straw, seed), 0.62)) : seed,
  };
  const blades = [];
  for (let i = 0; i <= n - 1; i++) blades.push(...meadow_leaf(p, s, i));
  const heads = [];
  for (let i = 0; i <= b - 1; i++) heads.push(...head(p, s, i));
  return { wood: m.EMPTY, foliage: m.merge([...blades, ...heads]), leaves: n + b, structure: { surfaceGrids: grid.surfaces([...blades, ...heads]) }, method: 'meadow' };
}

// Páramo Grass uses the separate tussock.js stream. A mature clump has
// drooping outer blades and nine branches per seed head, each with four grains.
function tussock_leaf(p, s, i) {
  const k = 1 + 12 * i;
  const age = ((i + at(p, k)) / p?.blades) ** 0.4;
  const a = p?.phase + i * m.TURN;
  const root = m.radial(a, age * (0.064 + 0.066 * at(p, k + 1)));
  const d = m.radial(a + 0.46 * (at(p, k + 2) - 0.5));
  const reach = (0.046 + 0.35 * age) * (0.42 + 0.88 * at(p, k + 3));
  const arch = (0.216 + 0.289 * at(p, k + 4)) * age ** 2.04;
  const rise = (0.57 + 0.235 * at(p, k + 5)) * (1 - L.min(1.0, age ** 2.4 * 1.29)) + 0.051 * at(p, k + 6);
  const straw = age > (L.truthy(p?.lush) ? 0.85 : 0.7) + 0.23 * (at(p, k + 7) - 0.5);
  const c = L.mul(
    L.add(p?.green, L.mul(L.sub(p?.gold, p?.green), L.truthy(straw) ? 0.44 + at(p, k + 8) * 0.56 : at(p, k + 8) * 0.34)),
    vary(p, k + 9) - 0.19
  );
  return ribbon(
    p,
    root,
    d,
    reach,
    rise,
    arch,
    s?.size * (0.45 + 0.82 * at(p, k + 10)),
    c,
    a,
    1.1 * (at(p, k + 11) - 0.5),
    8,
    0.48,
    0.49,
    0.0
  );
}
function tussock_head(p, i) {
  const k = 1 + p?.blades * 12 + i * 94;
  const a = p?.phase + i * m.TURN;
  const foot = m.radial(a, 0.074 * at(p, k));
  const axis = m.radial(a, 0.092 + 0.282 * at(p, k + 1), 0.77 + 0.21 * at(p, k + 2));
  const c = L.mul(p?.gold, 0.53 + 0.51 * at(p, k + 3));
  return [
    tube(p, foot, L.add(foot, axis), 0.0024, 0.00053, c, 5),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 8; j <= jEnd; j++) {
        const t = j / 9;
        const r = k + 4 + 10 * j;
        const start = L.add(foot, L.mul(axis, 0.72 + 0.26 * t));
        const step = m.radial(a + m.TURN * j, (0.05 + 0.079 * at(p, r)) * (1 - 0.71 * t), 0.032 + 0.037 * at(p, r + 1));
        for (const partValue of [
          tube(p, start, L.add(start, step), 0.0012, 0.00056, c, 3),
          ...(() => {
            const items = [];
            for (let b = 0, bEnd = 3; b <= bEnd; b++) {
              const pos = L.add(start, L.mul(step, 0.4 + b * 0.2));
              const q = r + 2 + b * 2;
              const end = L.add(pos, m.radial(a + b * m.TURN, 0.012 * at(p, q), 0.009 + 0.018 * at(p, q + 1)));
              items.push(tube(p, pos, end, 0.0028, 0.0005, c, 4));
            }
            return items;
          })(),
        ])
          items.push(partValue);
      }
      return items;
    })(),
  ];
}
export function tussock(recipe, s) {
  const h = recipe?.height * (recipe?.variant === 'short' ? 0.58 : 1.0);
  const leaf = m.linear(recipe?.leaf);
  const tip = m.linear(recipe?.tips);
  const lush = recipe?.variant === 'lush';
  const n = Math.trunc(Math.ceil(s?.count * recipe?.density * (L.truthy(lush) ? 1.35 : 1.0)));
  const heads = Math.trunc(Math.ceil(recipe?.density * (recipe?.variant === 'seeded' ? 23 : L.truthy(lush) ? 4 : 11)));
  const p = {
    ...recipe,
    phase: at(recipe, 0) * 2 * Math.PI,
    blades: n,
    lush,
    h,
    scale: (h * recipe?.spread) / s?.spread,
    drift: recipe?.lean + (recipe?.variant === 'windswept' ? 0.3 : 0.0),
    green: recipe?.variant === 'dry' ? L.add(leaf, L.mul(L.sub(tip, leaf), 0.78)) : leaf,
    gold: tip,
  };
  const parts =
    n === 0
      ? []
      : [
          ...L.range(0, n - 1).map((i) => tussock_leaf(p, s, i)),
          ...(() => {
            const items = [];
            for (let i = 0, iEnd = heads - 1; i <= iEnd; i++) {
              for (const partValue of tussock_head(p, i)) items.push(partValue);
            }
            return items;
          })(),
        ];
  return {
    wood: m.EMPTY,
    foliage: m.merge(parts),
    leaves: n + heads,
    structure: {
      surfaceGrids: grid.surfaces(parts),
    },
    method: 'tussock',
  };
}
