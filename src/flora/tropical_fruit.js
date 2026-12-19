// Port of home_flora/tropical_fruit.ls. Botanical detail for the fruit
// cluster that Plant isolates. Local +Y runs down the peduncle. Sizes are
// multiples of the mature fruit diameter.
import * as m from '../botany/mesh.js';
import * as life from '../botany/reproduction.js';
import * as g from './geometry.js';
import * as rind from './rind.js';
import * as crop from './tree_crop.js';
import { add, sub, mul } from '../lambda/core.js';

export const IDS = [133, 658, 877, 878, 879, 880, 881, 882, 883, 887, 888, 889, 890, 891, 893, 894, 895];
const mix = (a, b, t) => add(a, mul(sub(b, a), t));
const finish = (s, rgb) => life.color(s, [0.095, 0.253, 0.017], rgb, [0.125, 0.053, 0.014]);

// Shape and pigmentation for one latitude and meridian. The persistent
// calyx is a separate surface. Recess the blossom end beneath its lobes.
function surface(id, z, d, a) {
  const lobes = Math.cos(4 * a + 0.3);
  if (id === 883) {
    const r = 0.501 * d ** 0.88 * (1 + 0.012 * lobes - 0.035 * z);
    const bloom = 0.48 + 0.29 * Math.sin(3 * a + 4 * z) + 0.22 * Math.cos(7 * a - 3 * z);
    return { p: g.radial(a, r, 0.439 * (1 + z) + 0.041 * z ** 8 - 0.071 * Math.max(z, 0.0) ** 10), c: mix([0.036, 0.007, 0.024], [0.143, 0.032, 0.057], bloom) };
  }
  if (id === 880) {
    const r = 0.471 * d * (1 - 0.051 * z + 0.022 * Math.cos(3 * a));
    return { p: g.radial(a, r, 0.561 * (1 + z)), c: mul([0.66, 0.019, 0.009], 0.95 + 0.17 * Math.sin(4 * a + 2 * z)) };
  }
  if (id === 882) {
    const r = 0.498 * d * (1 + 0.017 * lobes);
    return { p: g.radial(a, r, 0.495 * (1 + z)), c: mul([0.48, 0.277, 0.077], 0.96 + 0.12 * z) };
  }
  if (id === 133) {
    const cheek = Math.sin(a);
    const r = 0.48 * d * (1 - 0.135 * z - 0.19 * Math.max(z, 0.0) ** 4);
    const blush = Math.max(0.0, 0.16 - 0.39 * z + 0.28 * cheek);
    return {
      p: add(mul(g.radial(a, r, 0.748 * (1 + z) + 0.083 * cheek * d * z), [1.07, 1.0, 0.88]), [0.171 * d * d - 0.09 * z * (1 + z), 0, 0]),
      c: mix([0.91, 0.467, 0.013], [0.675, 0.046, 0.012], blush),
    };
  }
  if (id === 890) {
    // Five fins with a slight twist, thin amber rims and recessed valleys.
    const wing = (0.5 + 0.5 * Math.cos(5 * a + 0.39 * z)) ** 3.6;
    const r = (0.253 + 0.247 * wing) * d ** 0.81 * (1 + 0.045 * z);
    return { p: g.radial(a, r, 0.846 * (1 + z)), c: mix([0.926, 0.542, 0.012], [0.474, 0.279, 0.016], wing ** 5) };
  }
  if (id === 891) {
    const knot = 0.5 + 0.5 * Math.cos(14.7 * z + 0.41 * Math.sin(5 * z));
    const r = (0.318 + 0.128 * knot) * d ** 0.54;
    const seam = Math.abs(Math.cos(a)) ** 35;
    return {
      p: add(mul(g.radial(a, r * (1 + 0.083 * seam), 2.35 * (1 + z)), [1.0, 1.0, 0.74]), [0.91 * d * d + 0.089 * Math.sin(5 * z) * d, 0, 0]),
      c: mul([0.366, 0.161, 0.064], 0.85 + 0.22 * knot - 0.25 * seam),
    };
  }
  const rose = id === 887, wax = id === 888;
  const flare = rose ? 1.0 : wax ? 0.87 + 0.41 * z + 0.165 * z * z : 0.931 + 0.29 * z;
  const height = rose ? 0.505 : wax ? 0.665 : 0.61;
  const fullness = rose ? 0.95 : wax ? 0.72 : 0.83;
  const lip = Math.max(0.0, z) ** 6;
  const r = 0.49 * flare * d ** fullness * (1 + lobes * (0.022 + 0.056 * lip));
  const base = rose ? [0.894, 0.636, 0.079] : wax ? [0.616, 0.023, 0.029] : [0.308, 0.006, 0.037];
  const streak = 0.5 + 0.27 * Math.sin(9 * a + z) + 0.23 * Math.cos(17 * a - 2 * z);
  return {
    p: g.radial(a, r, height * (1 + z) + 0.048 * lobes * d * lip - (rose ? 0.067 : 0.158) * lip ** 3),
    c: add(mul(base, 0.91 + 0.19 * streak - 0.11 * z), mul([0.183, 0.084, 0.042], streak ** 3 * (1 - z) * 0.5)),
  };
}
function body(id, s, l) {
  const n = l === 0 ? (id === 891 ? 82 : id === 883 ? 62 : 32) : l === 1 ? 15 : 8;
  const w = id === 890 ? [100, 40, 20][l] : l === 0 ? (id === 883 ? 104 : 54) : l === 1 ? 20 : 10;
  const dry = life.dry(s);
  const pts = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= w - 1; j++) {
    const u = (i + 0.014) / (n + 0.028), a = (-g.TAU * j) / w, phi = Math.PI * (u - 0.5);
    const v = surface(id, Math.sin(phi), Math.cos(phi), a), noise = g.random(i * w + j);
    const shade = 0.93 + noise * 0.14 + dry * 0.11 * Math.sin(13 * a + 7 * u);
    const spot = l === 0 && noise > 0.977 ? (id === 883 ? [0.099, 0.042, 0.018] : mul(v.c, -0.36)) : m.ZERO;
    pts.push(g.vertex(v.p, finish(s, add(mul(v.c, shade), spot))));
  }
  return g.grid(n, w, true, pts);
}
// Curled spinterns have a stout red root, a pale shaft and a green tip.
// Each bends in its own tangent plane rather than forming a radial spike.
function spintern(s, j, n, l) {
  const z = ((j + 0.5) * 1.96) / n - 0.98, a = m.TURN * j;
  const d = Math.sqrt(1.0 - z * z);
  const root = surface(880, z, d, a).p;
  const out = m.unit(g.radial(a, d, z * 0.83));
  const axes = m.around(out);
  const flank = m.direction(axes, g.random(j + 0.52) * g.TAU);
  const twist = m.direction(axes, g.random(j + 0.72) * g.TAU);
  const len = 0.242 + 0.137 * g.random(j + 1.4);
  const k = [5, 3, 2][l];
  const path = [], radii = [];
  for (let i = 0; i <= k; i++) {
    const t = i / k;
    path.push(add(add(add(root, mul(out, len * (t - 0.26 * t ** 3) - 0.021)), mul(flank, 0.17 * t * t)), mul(twist, 0.047 * Math.sin(5.8 * t) * t)));
    radii.push(0.0017 + 0.018 * (1 - t) + 0.022 * (1 - t) ** 6);
  }
  const end = mix([0.137, 0.325, 0.008], [0.813, 0.655, 0.032], g.random(j + 0.22));
  return g.stalk(path, radii, l === 0 ? 5 : 3, finish(s, [0.65, 0.021, 0.008]), finish(s, end), false);
}
// Domed sepals and dried stigmas are closed, flattened lobes. Follow the
// shoulder of the rind so the four outer sepals sit on the fruit.
function lobe(a, r, y, w, h, bend, c, l, calyx = false) {
  const n = [12, 6, 4][l], k = [12, 7, 4][l];
  const side = g.radial(a + 1.570796, 1.0, 0.0);
  const pts = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k - 1; j++) {
    const u = (i + 0.014) / (n + 0.028), b = (-g.TAU * j) / k, span = Math.sin(Math.PI * u) ** 0.57;
    const v = Math.cos(b) * span, z = Math.sin(b) * span;
    const pt = add(g.radial(a, r * u, y + bend * (0.24 * u + 0.76 * u * u) + h * (z + 0.41 * v * v)), mul(side, w * v));
    const pigment = calyx ? mix(c, [0.351, 0.128, 0.043], u ** 4 * (0.73 + 0.25 * Math.sin(3 * a + b))) : c;
    pts.push(g.vertex(pt, mul(pigment, 0.79 + 0.18 * u + 0.13 * g.random(i * k + j) + 0.145 * Math.abs(v))));
  }
  return g.grid(n, k, true, pts);
}
function details(id, s, l) {
  if (id === 880) {
    const n = [261, 43, 16][l];
    const out = [];
    for (let j = 0; j <= n - 1; j++) out.push(spintern(s, j, n, l));
    return out;
  }
  if (id === 883) {
    const leaf = life.color(s, [0.039, 0.141, 0.008], [0.178, 0.236, 0.028], [0.114, 0.064, 0.004]);
    const out = [g.stalk([[0.0, -0.125, 0.0], m.ZERO, [0.0, 0.089, 0.0]], [0.059, 0.09, 0.135], 10, mul(leaf, 0.7), leaf)];
    for (let i = 0; i <= 3; i++) {
      const a = (i * g.TAU) / 4 + 0.28;
      out.push(lobe(a, 0.324 + 0.021 * (i % 2), -0.037 - 0.029 * (i % 2), 0.153, 0.079, 0.116, mul(leaf, 0.92 + 0.14 * i), l, true));
    }
    for (let i = 0; i <= 5; i++) out.push(lobe((i * g.TAU) / 6, 0.147, 0.849, 0.047, 0.022, 0.016, [0.217, 0.045, 0.013], l));
    return out;
  }
  if ([887, 888, 889].includes(id)) {
    const end = id === 887 ? 0.941 : id === 888 ? 1.182 : 1.066;
    const c = id === 887 ? [0.441, 0.314, 0.045] : [0.176, 0.012, 0.018];
    return [0, 1, 2, 3].map((i) => lobe((i * g.TAU) / 4, 0.203, end, 0.089, 0.041, 0.057, finish(s, c), l));
  }
  return [];
}
export function cluster(id, s, l) {
  const f = rind.profile(id);
  const green = 1.0 - life.progress(s), dry = life.dry(s);
  const shell = f != null && l === 2 ? rind.envelope(id, f, green * green, dry * 0.93)
    : f != null ? rind.build(id, f, green * green, dry * 0.93, l === 0) : body(id, s, l);
  const fruit = m.merge([shell, ...details(id, s, l)]);
  const size = life.scale(s);
  const unit = { ...fruit, positions: mul(fruit.positions, size) };
  const head = crop.suspended(unit, id, life.profile(id), l);
  const n = Math.floor(head.positions.length / 3);
  const uvs = [];
  for (let i = 1; i <= n; i++) uvs.push(0.5, 0.9375);
  return { ...head, uvs };
}
