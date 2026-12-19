// Port of plant2/fern.ls: TreeGen plants/fern-geometry.js. Stipes, pinnae
// and fiddleheads are built in units of mature height. The two Float32
// writes straddle the spread and lean transform, before the normal
// accumulation.
import * as m from '../botany/mesh.js';
import * as grid from './grid_distance.js';
import * as rng from '../botany/random.js';
import * as v from '../lambda/scene/camera.js';
import { add, sub, mul, cumsum } from '../lambda/core.js';

const BRONZE = m.linear('#926133');
const STRAW = m.linear('#b98e4b');
const BLACK = m.linear('#382720');
const PURPLE = m.linear('#6b2942');
const f32 = Math.fround;
const clamp = (t) => Math.max(0.0, Math.min(t, 1.0));
const round_int = (t) => Math.trunc(Math.floor(t + 0.5));
const mix = (a, b, t) => add(a, mul(sub(b, a), t));
const jitter = (p, k) => rng.signed(p.seed, k) * p.variation;
function tile(k) {
  const panel = (k + Math.trunc(Math.floor(k * 0.618))) % 3;
  return panel === 2 ? 3 : panel;
}
const transform = (p, pos) => mul([pos[0] * p.ratio + pos[1] * p.lean, pos[1], pos[2] * p.ratio], p.height);
function vertex(p, pos, c, panel, u, t) {
  const q = transform(p, pos.map(f32));
  return {
    projection: p.projection, p: p.projection ? pos : q.map(f32), c,
    uv: [0.5125 + (panel % 2) * 0.25 + 0.225 * u, 0.5125 + Math.trunc(panel / 2) * 0.25 + 0.225 * t],
  };
}
// A path describes either the main rachis, a rolled tip, a secondary
// axis, or a short stalk connecting a fan to its supporting pinna.
function at(a, t) {
  const u = t * a.span;
  if (a.kind === 'frond') {
    return add(add(add(a.base, mul(a.d, a.reach * u * (0.64 + 0.36 * u))),
      mul(m.UP, Math.max(0.018 * u, a.rise * u + a.lift * Math.sin(Math.PI * u)))), mul(a.side, a.skew * Math.sin(Math.PI * u)));
  }
  if (a.kind === 'curl') {
    const angle = u * Math.PI * 3.39, r = a.radius * (1 - 0.89 * u);
    return add(add(a.base, mul(a.n, a.radius - r * Math.cos(angle))), mul(a.d, r * Math.sin(angle)));
  }
  if (a.kind === 'arm') {
    return add(add(add(a.base, mul(a.d, a.size * u)), mul(m.UP, a.size * (0.132 * Math.sin(Math.PI * u) + a.slope * u))), mul(a.side, a.bow * u * u));
  }
  if (a.kind === 'feather') return add(add(a.base, mul(a.d, u * a.size)), mul(a.n, 0.062 * a.size * Math.sin(u * Math.PI)));
  return mix(a.base, a.tip, u);
}
const tangent = (a, t, h = 0.002) => m.unit(sub(at(a, Math.min(t + h, 1.0)), at(a, Math.max(t - h, 0.0))));
const normal = (a, t) => m.unit(v.cross(tangent(a, t), a.side));
function stem(p, a, r0, r1, c, rows, cols = 5) {
  const points = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows, base = at(a, t), d = tangent(a, t);
    const n = m.unit(v.cross(d, a.side)), side = v.cross(n, d), r = r0 + (r1 - r0) * t;
    for (let i = 0; i <= cols; i++) {
      const angle = (2 * Math.PI * i) / cols, ca = Math.cos(angle);
      const pos = add(add(base, mul(side, r * ca)), mul(n, r * Math.sin(angle)));
      points.push(vertex(p, pos, mul(c, 0.69 + 0.32 * t + 0.12 * ca), 2, i / cols, t));
    }
  }
  return m.surface(points, rows, cols);
}
function segment(p, root, axis, n, size, width, col, style, roll, serial) {
  const side = m.unit(v.cross(axis, n));
  const fan = style === 'fan', rounded = style === 'round', saw = style === 'saw';
  const panel = tile(serial);
  const phase = 57 * root[1] + 31 * root[0] - 23 * root[2];
  const twist = p.variation * Math.sin(phase);
  const rows = saw ? 10 : rounded ? 6 : 5, cols = fan ? 12 : 2;
  const points = [];
  for (let j = 0; j <= rows; j++) {
    const t = rounded ? 0.5 - 0.5 * Math.cos((Math.PI * j) / rows) : j / rows;
    const arc = Math.sin(Math.PI * t);
    const span = fan ? 0.05 + 0.88 * Math.sin(1.77 * t)
      : 0.025 + Math.max(0.0, arc) ** (rounded ? 0.37 : saw ? 0.54 : 0.62) * (1.19 - 0.46 * t) * (saw && j % 2 === 1 ? 0.81 : 1.0);
    for (let i = 0; i <= cols; i++) {
      const x = (2 * i) / cols - 1;
      const notch = fan ? 0.31 * x * x * t + 0.108 * (0.5 + 0.5 * Math.cos(x * 4 * Math.PI)) ** 3 * t ** 4 : 0.0;
      const lobe = style === 'small' ? 1 + 0.12 * Math.sin(j * Math.PI * 0.92 + x * 1.74 + roll * 4) : 1.0;
      const edge = width * x * span * lobe * (1 + 0.078 * twist * Math.sin(9 * t + x));
      const point = add(add(add(add(root, mul(axis, size * (t - notch) + edge * ((fan ? -0.04 : 0.14) * x + 0.09 * roll))),
        mul(side, size * 0.069 * arc * Math.sin(roll * 8))), mul(side, edge)),
        mul(n, size * (0.061 * arc - 0.072 * t * t) + edge * (roll + 0.15 * x + twist * (0.54 * t - 0.11))));
      const rgb = mul(mul(col, (0.74 + 0.37 * t) * (0.96 - 0.084 * x * x + 0.04 * Math.sin(13 * t + roll))), [1 + 0.16 * twist, 1.0, 1 - 0.18 * twist]);
      const tint = p.form === 'painted' && !p.dry ? mix(mix(rgb, p.green, 0.48 * t * t), PURPLE, 0.43 * (1 - t) ** 3) : rgb;
      points.push(vertex(p, point, tint, panel, i / cols, t * (0.93 + 0.07 * Math.cos(phase))));
    }
  }
  return m.surface(points, rows, cols);
}
function feather(p, root, d, n, size, col, style, parts, width, serial) {
  const side = m.unit(v.cross(n, d));
  const a = { kind: 'feather', base: root, d, side, n, size, span: 1.0 };
  const painted = p.form === 'painted';
  const leaves = [];
  for (let k = 0; k <= parts - 1; k++) [-1.0, 1.0].forEach((sign, idx) => {
    const t = (k + 0.44 + 0.15 * sign + 0.105 * Math.sin(k * m.TURN + root[0] * 41)) / parts;
    const phase = k * m.TURN + sign * 1.18 + root[1] * 11;
    const dir = m.unit(add(mul(side, sign), mul(d, 0.32 + 0.54 * t + 0.08 * Math.sin(phase))));
    const w = Math.min(0.47 * size, width) * (1 - 0.43 * t) * (0.67 + 0.33 * Math.sin(Math.PI * Math.sqrt(t))) * (1 + 0.091 * Math.sin(phase));
    const rgb = mul(col, 0.88 + 0.23 * t + 0.07 * Math.cos(phase));
    const tint = painted ? mix(rgb, PURPLE, 0.25 * (1 - t) ** 3) : rgb;
    leaves.push(segment(p, at(a, t), dir, n, w, (size / parts) * (style === 'round' ? 0.49 : 0.5), tint, style,
      0.17 * sign + 0.18 * Math.sin(phase), serial + 2 * k + idx));
  });
  return [stem(p, a, 0.0024, 0.00058, painted ? PURPLE : col, 5, 3), ...leaves,
    segment(p, at(a, 0.9), d, n, size * 0.21, size * 0.079, col, 'small', 0.0, serial + 2 * parts)];
}
function maiden_arm(p, a, k) {
  const north = p.form === 'pedatum';
  const sign = k % 2 === 1 ? 1.0 : -1.0;
  const t = (k + 0.5) / p.arms;
  const root = at(a, north ? 0.96 : 0.31 + 0.62 * t);
  const d = north ? add(mul(a.d, Math.cos(sign * t * 1.82)), mul(a.side, Math.sin(sign * t * 1.82))) : m.unit(add(mul(a.side, sign), mul(a.d, 0.36 + t * 0.65)));
  const size = (north ? 0.44 : 0.34) * (1 - 0.33 * t) * a.opening;
  const side = m.unit(v.cross(m.UP, d));
  const b = { kind: 'arm', base: root, d, side, size, slope: north ? -0.08 : 0.17, bow: 0.14 * sign * size, span: 1.0 };
  const out = [stem(p, b, 0.0023, 0.0006, BLACK, 9, 4)];
  for (let j = 0; j <= p.fans - 1; j++) [-1.0, 1.0].forEach((flank, idx) => {
    const u = (j + 0.71 + 0.18 * flank) / p.fans, q = at(b, u);
    const axis = m.unit(add(mul(side, flank), mul(d, 0.48 + 0.61 * u)));
    const reach = size * (north ? 0.115 : 0.208) * (1.14 - 0.39 * u) * (1 + 0.11 * Math.cos(j * m.TURN + k));
    const base = add(q, mul(axis, reach * 0.54)), stalk = { kind: 'stalk', base: q, tip: base, side: d, span: 1.0 };
    out.push(stem(p, stalk, 0.0013, 0.00052, BLACK, 1, 3),
      segment(p, base, axis, m.UP, reach, reach * (north ? 0.57 : 0.77) * p.frondWidth, a.col, 'fan',
        0.3 * Math.sin(j * m.TURN + k), a.serial + (k * p.fans + j) * 2 + idx));
  });
  return out;
}
// Continuous lamina in three UV sections. Share the normal on each side
// of the two duplicated boundary rows, leaving their UVs independent.
function panel(p, a, pairs, section, rows) {
  const phase = a.az, hand = Math.sin(a.az) < 0 ? -1.0 : 1.0;
  const small = p.form === 'paw' && Math.sin(phase * 2.6) > 0.24;
  const tongue = p.form === 'tongue', nest = p.form === 'nest';
  const points = [];
  for (let j = 0; j <= rows; j++) {
    const t = (section + j / rows) / 3, u = p.s.stipe + (1 - p.s.stipe) * t;
    const mid = at(a, u), n = normal(a, u), along = tangent(a, u, 0.006);
    const heart = tongue ? 1.34 - 0.6 * t : nest ? 0.59 + 0.85 * t : 1.0;
    const width = p.s.width * a.scale * heart * (0.012 + Math.max(0.0, Math.sin(Math.PI * t)) ** (tongue ? 0.33 : 0.53));
    for (let i = 0; i <= 12; i++) {
      const sign = i < 6 ? -1.0 : i === 6 ? 0.0 : 1.0;
      const b = Math.abs((2 * i) / 12 - 1) ** 1.62, x = sign * b;
      const lobe = (0.5 + 0.5 * Math.cos(2 * Math.PI * (pairs * t + 0.058 * Math.sin(7 * t) + 0.138 * sign))) ** 0.82;
      const finger = small ? 0.0 : lobe * clamp((0.84 - t) * 7) * clamp(t * 12);
      const span = p.lobed ? width * (0.224 + 0.91 * finger) * (0.95 + 0.24 * Math.sin(phase + t * 14 + 3 * x)) : width;
      const wave = (33 + 4 * Math.sin(phase)) * t + phase + 2.3 * x + 0.9 * Math.sin(14 * t + phase);
      const ripple = Math.sin(wave) + 0.27 * Math.sin(1.84 * wave + 6 * x);
      const edge = span * x * (1 + 0.046 * ripple + 0.055 * Math.sin(11 * t + 2 * phase + x));
      const drift = p.lobed ? (0.58 + 0.85 * t) * Math.abs(edge) : tongue ? -0.57 * span * b * (1 - t) ** 8 : 0.0;
      const pos = add(add(add(mid, mul(a.side, edge)), mul(n, edge * (0.24 * x + 0.32 * Math.sin(phase + u * 4) + 0.065 * Math.cos(wave)) +
        span * (0.14 * b * b * ripple + (i === 6 ? 0.023 * (1 - t) : 0.0)))), mul(along, drift));
      const flush = Math.sin(8 * t + phase + 1.7 * x) * (p.lobed ? 0.38 : 0.58);
      const rgb = mul(mul(a.col, (0.63 + 0.52 * Math.sqrt(t)) * (1 + 0.04 * ripple - 0.07 * b)), [1 + 0.22 * flush, 1.0, 1 - 0.18 * flush]);
      const color = i !== 6 ? rgb : nest ? mix(rgb, BLACK, 0.9 * (1 - t) ** 0.75) : mix(rgb, p.tip, 0.22 * (1 - t));
      points.push(vertex(p, pos, color, section === 2 ? 3 : section, 0.5 + hand * x * 0.5, j / rows));
    }
  }
  return m.surface(points, rows, 12);
}
function simple(p, a) {
  const pairs = p.form === 'paw' ? Math.max(1, 2 + round_int(1.54 * jitter(p, a.cursor))) : p.s.pairs;
  const rows = p.lobed ? pairs * 6 + 6 : 24;
  const parts = [0, 1, 2].map((s) => panel(p, a, pairs, s, rows));
  const end = rows * 39;
  const seams = [0, 1].map((s) => {
    const out = [];
    for (let i = 0; i <= 12; i++) {
      const k = i * 3;
      out.push(...m.unit(add(parts[s].normals.slice(end + k, end + k + 3), parts[s + 1].normals.slice(k, k + 3))));
    }
    return out;
  });
  return parts.map((b, i) => ({
    ...b, normals: [...(i === 0 ? b.normals.slice(0, 39) : seams[i - 1]), ...b.normals.slice(39, end),
      ...(i === 2 ? b.normals.slice(end, end + 39) : seams[i])],
  }));
}
function pinna(p, a, i) {
  const f = p.form, k = Math.trunc(i / 2), sign = i % 2 === 0 ? -1.0 : 1.0;
  const stagger = 0.12 * Math.sin(k * m.TURN + sign + a.az);
  const t = 1 - (1 - (k + 0.47 + 0.135 * sign + stagger) / a.pairs) ** (p.fine ? 1.08 : 1.25);
  const u = p.s.stipe + (1 - p.s.stipe) * t;
  const root = at(a, u), axis = tangent(a, u), n = m.unit(v.cross(axis, a.side));
  const pitch = (f === 'sword' ? 0.41 : f === 'royal' ? 0.48 : 0.21) + 0.7 * stagger;
  const d = m.unit(add(add(mul(a.side, sign), mul(axis, pitch + 0.45 * t * t)), mul(n, 0.16 * Math.sin(a.az + t * 6) + 0.55 * stagger)));
  const arc = Math.sin(Math.PI * t);
  const shape = f === 'ostrich' ? arc ** 0.58 * (0.48 + 0.94 * t) : ['bracken', 'leather'].includes(f) ? 1.32 - 1.19 * t
    : f === 'deer' ? arc ** 0.43 : (0.55 + 0.48 * arc ** 0.67) * (1 - 0.86 * t ** 4);
  const size = Math.max(0.006, p.s.width * a.scale * shape * (1 + 0.14 * jitter(p, a.cursor + i)));
  const rgb = mul(a.col, (0.83 + 0.25 * t) * (1 + 0.076 * Math.sin(k * m.TURN + sign)));
  const col = f === 'painted' ? mix(rgb, p.green, 0.28 * arc ** 2) : rgb;
  const serial = a.serial + i * p.each;
  const w = a.scale * (0.56 + 0.44 * shape);
  if (a.fertile && (f !== 'royal' || t > 0.58)) {
    if (f === 'royal') return feather(p, root, d, n, size * 0.57, BRONZE, 'round', 5, 0.026, serial);
    return [segment(p, root, d, n, size * (f === 'deer' ? 0.58 : 0.31), f === 'ostrich' ? 0.014 : 0.008,
      f === 'deer' ? col : BRONZE, 'small', 0.0, serial)];
  }
  if (p.fine) {
    const half = ['royal', 'bracken'].includes(f) ? 0.056 : f === 'lady' ? 0.036 : 0.045;
    return feather(p, root, d, n, size, col, ['copper', 'royal', 'leather'].includes(f) ? 'round' : 'small', p.divisions, half * w, serial);
  }
  const half = f === 'sword' ? 0.013 : f === 'deer' ? 0.018 : f === 'boston' ? 0.016 : 0.015;
  return [segment(p, root, d, n, size, w * half, col, ['sword', 'ostrich'].includes(f) ? 'saw' : 'round',
    0.33 * Math.sin(u * 7 + a.az + 0.65 * sign), serial)];
}
function rolled(p, a) {
  const r = (0.012 + 0.048 * (1 - a.opening)) * (p.maiden ? 0.68 : 1.0);
  const tip = { kind: 'curl', base: at(a, 1.0), d: tangent(a, 1.0), n: normal(a, 1.0), side: a.side, radius: r, span: 1.0 };
  return stem(p, tip, r * 0.157, r * 0.094, p.tip, 38, 6);
}
// The blade tile sequence advances once per segment. Geometry draws and
// surface selection have independent offsets, including on closed fronds.
function plan(p, i) {
  const age = (i + 0.28) / p.count;
  const juvenile = p.count > 5 && i === Math.trunc(p.count / 4) && !p.dry;
  const fertile = ['deer', 'royal', 'ostrich'].includes(p.form) && i < Math.floor(p.count * 0.19);
  const opening = clamp(p.unfurl * (juvenile ? 0.25 : p.variant === 'unfurling' ? 0.35 + 0.59 * age : 1.0));
  const pairs = Math.max(3, round_int(p.s.pairs * (0.69 + 0.31 * opening)));
  const segments = opening <= 0.064 || p.whole ? 0 : p.maiden ? p.arms * p.fans * 2 : pairs * 2 * p.each;
  const draws = opening <= 0.064 ? 0 : p.form === 'paw' ? 1 : p.whole || p.maiden ? 0 : pairs * 2;
  return { age, juvenile, fertile, opening, pairs, segments, draws: 4 + draws };
}
function frond(p, q, i, k, serial) {
  const f = p.form, age = q.age, opening = q.opening;
  const az = p.phase + i * m.TURN + jitter(p, k) * 0.25;
  const d = [Math.sin(az), 0.0, Math.cos(az)], side = [Math.cos(az), 0.0, -Math.sin(az)];
  const vigor = 1 + 0.115 * jitter(p, k + 1);
  const base = mul(d, (f === 'bracken' ? 0.244 : f === 'nest' ? 0.099 : 0.055) * Math.sqrt(age));
  const reach = p.s.spread * (p.maiden ? 0.54 : p.fine ? 0.75 : 0.86) *
    (q.fertile ? 0.19 : 0.14 + 0.86 * age ** 0.68) * (0.25 + 0.75 * opening) * vigor;
  const slope = q.fertile ? 0.15 : p.maiden ? 0.38 : ['ostrich', 'royal'].includes(f) ? 0.51
    : f === 'sword' ? 0.825 : ['boston', 'deer', 'tongue'].includes(f) ? 0.89 : 0.765;
  const rise = (0.899 - slope * age * Math.min(1.04, p.frondArch) * opening) * vigor * (0.69 + 0.31 * opening);
  const lift = (q.fertile ? 0.041 : p.maiden ? 0.108 : f === 'boston' ? 0.16 + 0.198 * age
    : f === 'deer' ? 0.08 + 0.108 * age : 0.084 + 0.166 * age) * p.frondArch * opening;
  const fresh = f === 'copper' ? clamp(1.2 - 3.4 * age) : f === 'painted' ? 0.74 : 0.025 + 0.29 * (1 - age) ** 1.4;
  const hue = Math.sin(az * 3.1) * p.variation * (p.lobed ? 0.51 : 1.0);
  const col = mul(mul(mix(p.green, p.tip, fresh), 1.06 - 0.21 * age + 0.32 * jitter(p, k + 3)), [0.89 + 0.24 * hue, 1.0, 1.13 - 0.27 * hue]);
  const stem_color = p.maiden ? BLACK : f === 'painted' ? PURPLE : q.fertile && f !== 'deer' ? BRONZE : mix(p.green, p.tip, 0.44);
  const thick = p.maiden ? 0.0025 : p.strap ? 0.008 : 0.0048;
  const scale = (0.25 + 0.75 * opening) * p.frondWidth * vigor;
  const a = { ...q, kind: 'frond', base, d, side, span: 1.0, reach, rise, lift, skew: 0.124 * jitter(p, k + 2), az, scale, col, cursor: k + 4, serial };
  const stalk = p.whole && opening > 0.064
    ? stem(p, { ...a, span: p.s.stipe }, thick, thick * 0.68, stem_color, Math.max(3, Math.trunc(Math.ceil(28 * p.s.stipe))))
    : stem(p, a, thick, thick * 0.19, stem_color, 28);
  const blades = [];
  if (opening > 0.064) {
    if (p.whole) blades.push(...simple(p, a));
    else if (p.maiden) for (let j = 0; j <= p.arms - 1; j++) blades.push(...maiden_arm(p, a, j));
    else for (let j = 0; j <= q.pairs * 2 - 1; j++) blades.push(...pinna(p, a, j));
  }
  const t = p.maiden ? 0.86 : p.strap ? 0.51 : 0.62;
  const sight = m.unit(add(add(normal(a, t), mul(m.UP, 0.62)), mul(d, p.strap ? 0.35 : 1.18)));
  const radius = Math.max(0.13, p.s.width * scale * (p.fine ? 0.95 : p.strap ? 2.18 : 1.35));
  const pieces = [stalk, ...(opening < 0.99 ? [rolled(p, a)] : []), ...blades];
  return {
    mesh: m.merge(pieces), grids: grid.surfaces(pieces), index: i,
    score: q.fertile || q.juvenile ? -3.0 : d[2] - 0.48 * Math.abs(age - 0.55),
    focus: [...transform(p, at(a, t)), radius * p.height * Math.max(0.68, p.ratio), ...sight],
  };
}
export function grow(recipe, s) {
  const f = s.form, dry = recipe.variant === 'dry';
  const n = recipe.density === 0 ? 0 : Math.max(1, round_int(recipe.density * s.count *
    (recipe.variant === 'sparse' ? 0.55 : recipe.variant === 'lush' ? 1.32 : 1.0)));
  const fine = ['lady', 'copper', 'painted', 'leather', 'bracken', 'royal'].includes(f);
  const divisions = f === 'royal' ? 5 : f === 'bracken' ? 10 : f === 'lady' ? 6 : 7;
  const p = {
    ...recipe, s, form: f, count: n, dry, ratio: recipe.spread / s.spread,
    green: mix(m.linear(recipe.leaf), STRAW, dry ? 0.81 : 0.0),
    tip: mix(m.linear(recipe.tips), STRAW, dry ? 0.91 : 0.0), phase: rng.draw(recipe.seed, 0) * 2 * Math.PI,
    maiden: ['delta', 'pedatum'].includes(f), strap: ['nest', 'tongue'].includes(f), lobed: ['blue', 'paw'].includes(f),
    whole: ['nest', 'tongue', 'blue', 'paw'].includes(f), fine, divisions, each: fine ? 2 * divisions + 1 : 1,
    arms: f === 'pedatum' ? 8 : 6, fans: f === 'pedatum' ? 10 : 5,
  };
  const plans = [];
  for (let i = 0; i <= n - 1; i++) plans.push(plan(p, i));
  const offsets = cumsum([1, ...plans.map((q) => q.draws)]);
  const tiles = cumsum([p.seed, ...plans.map((q) => q.segments)]);
  const parts = plans.map((q, i) => frond(p, q, i, offsets[i], tiles[i]));
  const starts = cumsum([0, ...parts.map((b) => b.mesh.indices.length)]);
  const best = n > 0 ? parts.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  return {
    wood: m.EMPTY, foliage: m.merge(parts.map((b) => b.mesh)), leaves: n, method: 'fern',
    structure: n === 0 ? { surfaceGrids: [] } : { surfaceGrids: parts.flatMap((b) => b.grids), frondFocus: best.focus, frondRange: [starts[best.index], best.mesh.indices.length] },
  };
}
