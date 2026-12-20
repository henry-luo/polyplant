// Port of flora/orchard_skin.ls. Representative ripe bodies in metres,
// excluding stems and the calyx. Keep the same shape parameters at each
// level of detail.
import * as g from './geometry.js';
import * as life from '../botany/reproduction.js';
import { add, sub, mul, min, max, or } from '../lambda/core.js';

const PROFILES = {
  '652': { shape: 'persimmon', width: 0.036, length: 0.032, stem: 0.014, ripe: [0.96, 0.59, 0.26], rind: [0.33, 0.62, 0.12] },
  '516': { shape: 'avocado', width: 0.072, length: 0.112, stem: 0.028, ripe: [0.35, 0.48, 0.15], rind: [0.37, 0.95, 0.24] },
  '515': { shape: 'pear', width: 0.067, length: 0.090, stem: 0.028, ripe: [0.79, 0.77, 0.32], rind: [0.46, 0.96, 0.67] },
  '513': { shape: 'lemon', width: 0.056, length: 0.079, stem: 0.009, ripe: [0.97, 0.84, 0.17], rind: [0.39, 1.12, 0.13] },
  '514': { shape: 'peach', width: 0.068, length: 0.066, stem: 0.010, ripe: [0.95, 0.68, 0.32], rind: [0.66, 0.66, 0.13] },
  '518': { shape: 'apricot', width: 0.040, length: 0.044, stem: 0.005, ripe: [0.96, 0.66, 0.25], rind: [0.62, 0.45, 0.10] },
  '519': { shape: 'cherry', width: 0.023, length: 0.021, stem: 0.046, ripe: [0.57, 0.14, 0.15], rind: [0.28, 0.32, 0.07] },
  '1070': { shape: 'gooseberry', width: 0.023, length: 0.022, ripe: [0.71, 0.74, 0.31], rind: [0.36, 0.39, 0.16] },
  '663': { shape: 'pitanga', width: 0.026, length: 0.019, ripe: [0.87, 0.18, 0.10], rind: [0.31, 0.33, 0.06] },
  '12': { shape: 'coconut', width: 0.174, length: 0.245, ripe: [0.66, 0.57, 0.25], rind: [0.46, 0.65, 0.12] },
};
export function profile(id) {
  const key = id === 1249 ? '12' : String(id);
  return Object.hasOwn(PROFILES, key) ? PROFILES[key] : null;
}

function radius(form, z, a) {
  if (form === 'pear') return 0.936 * (1.0 + 0.47 * z - 0.17 * Math.exp(0.0 - ((z + 0.43) * 3.7) ** 2));
  if (form === 'avocado') return 0.97 * (1.0 + 0.29 * z + 0.028 * Math.cos(2 * a + 0.5));
  if (form === 'coconut') return 0.93 * (1.0 + 0.13 * z + 0.074 * Math.cos(3 * a) * (0.43 + 0.57 * z * z));
  if (form === 'pitanga') return 0.873 * (1.0 + 0.146 * Math.cos(8 * a));
  if (form === 'gooseberry') return 0.98 * (1.0 + 0.024 * Math.cos(6 * a));
  if (form === 'persimmon') return 0.98 * (1.0 + 0.035 * Math.cos(4 * a) * (1 - z * z));
  if (form === 'lemon') return 1.0 - 0.20 * z * z;
  return 0.991 * (1 - 0.10 * max(0.0, Math.cos(a)) ** 70 * (1 - z * z));
}
function paint(shape, c, a, z, t) {
  const cloud = 0.55 * Math.sin(3 * a + 4.1 * z) * Math.cos(4.9 * z - 2 * a) + 0.45 * Math.sin(6 * a - 9.2 * z) * Math.sin(7 * z + 3 * a);
  const grain = Math.sin(25 * a + 31 * t + 0.8 * Math.sin(7 * a - 4 * z)) * Math.sin(37 * t - 15 * a);
  const side = 0.5 + 0.5 * Math.cos(a - 0.4 - 0.48 * z);
  const peach = ['peach', 'apricot'].includes(shape);
  const blush = peach ? smoothstep(0.19, 0.9, side + 0.18 * cloud) * 0.68 : shape === 'pear' ? 0.18 * side * side : 0.0;
  const warm = peach ? [0.83, 0.29, 0.16] : [0.83, 0.53, 0.28];
  const base = mul(b_mix(c, warm, blush), 0.93 + 0.055 * z + 0.10 * cloud + (['pear', 'avocado', 'lemon'].includes(shape) ? 0.06 : 0.026) * grain);
  const stripes = shape === 'gooseberry' ? 0.24 * max(0.0, Math.cos(6 * a)) ** 18 : 0.0;
  const streak = shape === 'coconut' ? 0.09 * Math.sin(6 * a + 0.35 * Math.sin(8 * t)) + 0.045 * grain : 0.0;
  return mul(b_mix(base, [0.82, 0.81, 0.55], stripes), 1 + streak).map((v) => min(1.0, max(0.0, v)));
}
const b_mix = (a, b, t) => add(a, mul(sub(b, a), t));
function smoothstep(a, b, x) {
  const t = max(0.0, min(1.0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function body(q, s, l) {
  const shape = q.shape;
  const h = q.length / q.width;
  const rows = [28, 15, 8][l], cols = [48, 24, 16][l];
  const size = life.scale(s);
  const ripe = or(s.fruitTint, q.ripe);
  const green = shape === 'avocado' || shape === 'coconut' ? [0.37, 0.60, 0.17] : [0.45, 0.64, 0.22];
  const c = life.color(s, green, ripe, [0.43, 0.27, 0.12]);
  const points = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols - 1; i++) {
      const t = (j + 0.035) / (rows + 0.07), a = (-g.TAU * i) / cols;
      const u = Math.PI * (t - 0.5), z = Math.sin(u);
      const taper = Math.cos(u) ** (shape === 'coconut' ? 0.85 : 1.0);
      const fine = l === 0 && shape === 'avocado' ? 0.009 * Math.sin(19 * a + 19 * z) * Math.cos(29 * z - 11 * a) : 0.0;
      const r = 0.5 * taper * radius(shape, z, a) * (1 + fine);
      const scar = ['pear', 'persimmon', 'peach', 'apricot', 'cherry', 'gooseberry', 'pitanga'].includes(shape) ? 0.035 * z ** 11
        : shape === 'lemon' ? -0.085 * max(0.0, z) ** 18 : 0.0;
      const y = h * (0.5 + 0.5 * z - scar);
      const bend = shape === 'avocado' || shape === 'pear' ? 0.038 * z * z : 0.0;
      points.push(g.vertex(mul(add(g.radial(a, r, y), [bend, 0.0, 0.0]), size), paint(shape, c, a, z, t)));
    }
  return g.grid(rows, cols, true, points);
}
function calyx(form, stage, size, l) {
  const persimmon = form === 'persimmon';
  const count = form === 'coconut' ? 3 : 4;
  const length = persimmon ? 0.47 : 0.26;
  const shade = life.color(stage, [0.30, 0.47, 0.16], persimmon ? [0.40, 0.40, 0.17] : [0.45, 0.36, 0.16], [0.30, 0.19, 0.09]);
  const out = [];
  for (let i = 0; i <= count - 1; i++) {
    const a = (g.TAU * i) / count, row = [10, 6, 3][l], col = [6, 4, 2][l];
    const points = [];
    for (let j = 0; j <= row; j++)
      for (let k = 0; k <= col; k++) {
        const t = j / row, x = (k / col) * 2 - 1;
        const half = 0.026 + 0.34 * Math.sin(Math.PI * t) ** 0.8;
        const y = 0.028 + 0.16 * t * (1 - 0.55 * t) - 0.049 * t ** 4 + 0.049 * x * x * Math.sin(Math.PI * t);
        points.push(g.vertex(mul(g.radial(a + x * half, length * t + 0.032, y), size),
          mul(shade, 0.76 + 0.23 * t + 0.12 * Math.exp(-27 * x * x) + 0.10 * Math.sin(21 * t + 3 * x) ** 2)));
      }
    out.push(g.grid(row, col, false, points));
  }
  return out;
}
export function mesh(q, s, l) {
  const form = q.shape;
  const size = life.scale(s);
  const shell = body(q, s, l);
  const collar = ['persimmon', 'coconut'].includes(form) ? calyx(form, s, size, l) : [];
  return g.merge([shell, ...collar]);
}
