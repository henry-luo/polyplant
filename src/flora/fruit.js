// Port of home_flora/fruit.ls. One mesh per fruit type, with the stalk at
// local zero. Keep calyx, ribs, seeds and style scar together through fitting
// and distance sampling.
import * as orchard from './orchard_fruit.js';
import * as pineapple from './pineapple.js';
import * as life from '../botany/reproduction.js';
import * as tr from '../lambda/scene/transform.js';
import * as g from './geometry.js';
import * as p from './petals.js';
import * as stalk from './florist_bloom.js';
import { add, mul, max } from '../lambda/core.js';

const cos = Math.cos, sin = Math.sin, PI = Math.PI;
const among = (f, list) => list.includes(f);

function contour(f, z, a, t) {
  if (f === 'pod') return (0.83 + 0.12 * cos(10 * PI * t)) * (1 + 0.51 * cos(2 * a));
  if (among(f, ['capsule', 'orchid', 'ridged'])) return 1 + 0.13 * cos(3 * a) + 0.06 * cos(6 * a);
  if (f === 'beak') return (0.12 + 0.98 * max(0.0, 1 - 2.75 * t) ** 1.3) * (1 + 0.18 * cos(5 * a));
  if (f === 'winged') return 0.49 + 0.61 * max(0.0, cos(3 * a)) ** 6;
  if (f === 'ribbed') return 1 + 0.14 * cos(8 * a);
  if (f === 'star') return 1 + 0.29 * cos(5 * a);
  if (f === 'bell') return 1 + 0.42 * z + 0.052 * cos(4 * a);
  if (among(f, ['pome', 'hip', 'almond', 'poppy'])) return 1 + 0.046 * cos(5 * a) - 0.12 * z;
  if (among(f, ['pear', 'cashew', 'fig'])) return 1 + 0.39 * z - 0.12 * cos(4 * z);
  if (f === 'drupe') return 1 - 0.14 * max(0.0, cos(a)) ** 38;
  if (f === 'spiny') return 1 + 0.085 * cos(16 * a + 9 * z) * cos(48 * z);
  if (among(f, ['cactus', 'citrus', 'coconut'])) return 1 + 0.047 * cos(6 * a);
  if (f === 'lotus') return 0.58 + 0.57 * t;
  if (among(f, ['spike', 'cone', 'banksia', 'monstera'])) return 1 - 0.14 * z + 0.068 * cos(8 * a + 25 * z) * cos(9 * a - 12 * z);
  return 1.0;
}
function skin(q, w, c, small) {
  const f = q.form;
  const n = small ? 8 : f === 'pod' ? 26 : q.treeId != null ? 13 : 18;
  const m = small ? 10 : f === 'spiny' ? 48 : q.treeId != null && f !== 'star' ? 20 : 30;
  const flat = among(f, ['lotus', 'disc']);
  const pts = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m - 1; j++) {
    const t = (i + 0.007) / (n + 0.014);
    const a = -g.TAU * j / m, u = PI * (t - 0.5), z = sin(u);
    const taper = cos(u) ** (flat ? 0.39 : among(f, ['pod', 'orchid', 'date', 'spike', 'cone']) ? 0.63 : 1.0);
    const wave = cos(13 * a + 27 * z) * sin(29 * z - 7 * a);
    const r = q.r * taper * contour(f, z, a, t) * (1 + w * (0.087 * wave - 0.13 * z * z));
    const inset = among(f, ['pome', 'passion', 'drupe', 'cashew']) ? 0.14 * z ** 11 : f === 'citrus' ? -0.14 * z ** 9 : 0;
    const y = q.h * (1 + z - inset) * (1 - 0.06 * w * cos(7 * a) * t);
    const bend = f === 'pod' && q.treeId != null ? q.r * (0.93 * (1 - z * z) + 0.26 * sin(6 * t))
      : among(f, ['pod', 'orchid', 'paired', 'drupe']) ? 0.39 * q.r * (1 - z * z) : 0.0;
    const tint = 0.79 + 0.12 * z + 0.09 * cos(a + z) + 0.024 * wave + 0.072 * cos(5 * a) + (q.treeId == null ? 0 : 0.15 * g.random(i * 61 + j));
    pts.push(g.vertex(add(g.radial(a, r, y), [bend, 0, 0]), mul(c, tint)));
  }
  return g.grid(n, m, true, pts);
}
function plate(h, r, y, c, n) {
  const pts = [];
  for (let i = 0; i <= 5; i++) for (let j = 0; j <= n - 1; j++) {
    const t = PI * (i / 5 - 0.5) * 0.995, a = -g.TAU * j / n;
    pts.push(g.vertex(g.radial(a, r * cos(t), y + h * sin(t)), mul(c, 0.86 + 0.11 * sin(t))));
  }
  return g.grid(5, n, true, pts);
}
function seeds(q, small) {
  const n = q.form === 'lotus' ? 15 : small ? 27 : 96;
  const r = q.r * 0.71 / Math.sqrt(n);
  const out = [];
  for (let i = 0; i <= n - 1; i++) {
    const t = Math.sqrt((i + 0.48) / n), a = 2.399963 * i;
    const pos = g.radial(a, t * q.r * 0.91, q.h * (2 - 0.3 * t ** 5));
    const pts = [];
    for (let j = 0; j <= 4; j++) for (let k = 0; k <= 4; k++) {
      const u = 1.563 * (j * 0.5 - 1);
      pts.push(g.vertex(add(pos, g.radial(-k * g.TAU / 5, r * cos(u), 1.3 * r * sin(u))), mul([0.27, 0.18, 0.09], 0.64 + 0.18 * j)));
    }
    out.push(g.grid(4, 5, true, pts));
  }
  return out;
}
function samara(q, c) {
  const pts = [];
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 5; j++) {
    const a = -g.TAU * j / 6, u = i * 0.1;
    const w = q.r * (0.09 + 0.72 * u ** 0.6) * sin(0.01 + 3.12 * u) ** 0.39;
    pts.push(g.vertex([q.r * (0.36 * u * u) + w * sin(a), q.h * (0.35 + 1.68 * u), 0.12 * w * cos(a)], mul(c, 0.69 + 0.32 * u + 0.12 * (j % 2))));
  }
  const wing = g.grid(10, 6, true, pts);
  return g.merge([plate(q.r, 0.69 * q.r, q.r, mul(c, 0.8), 9), wing]);
}
function compound(q, c) {
  const hair = q.form === 'plume';
  const scale = q.form === 'monstera';
  const n = hair ? 44 : scale ? 144 : 27;
  const out = [];
  for (let i = 0; i <= n - 1; i++) {
    const t = (i + 0.53) / n, a = i * 2.399963;
    const r = q.r * Math.sqrt(1 - (2 * t - 1) ** 2);
    const base = g.radial(a, 0.94 * r, 2 * q.h * t);
    if (hair) {
      const path = [];
      for (let k = 0; k <= 6; k++) {
        const u = k / 6;
        path.push(add(base, g.radial(a + 0.51 * u, u * 29, 41 * u * (0.31 + t) - 14 * u * u)));
      }
      out.push(g.tube(path, [1.2, 0.95, 0.89, 0.82, 0.71, 0.55, 0.08], 4, mul(c, 0.83 + 0.17 * t)));
    } else {
      const pts = [];
      for (let k = 0; k <= 5; k++) for (let j = 0; j <= 5; j++) {
        const theta = j * g.TAU / 6;
        const width = scale ? 6 : 9;
        const u = k * 0.2;
        const side = cos(theta) * width * sin(u * PI) ** 0.39;
        pts.push(g.vertex(add(add(base, g.radial(a, 10 * u - 5, (scale ? 6 : 3) * sin(theta) * sin(PI * u))), g.radial(a + PI / 2, side, 0)),
          mul(c, 0.74 + 0.32 * u + 0.09 * cos(i * 8))));
      }
      out.push(g.grid(5, 6, true, pts));
    }
  }
  return out;
}
function single(q, s, small) {
  const f = q.form, w = life.dry(s);
  const c = life.color(s, [0.36, 0.59, 0.135], q.color, [0.36, 0.195, 0.073]);
  const scar = [0.29, 0.15, 0.07];
  const r = q.r, h = q.h;
  const cap = among(f, ['poppy', 'hip', 'cactus', 'acorn', 'cashew']) ? 0.5 : 0.14;
  const end = among(f, ['pome', 'passion', 'drupe', 'cashew']) ? 1.86 : f === 'citrus' ? 2.14 : 2.0;
  let style;
  if (f === 'aggregate') {
    style = [];
    for (let i = 0; i <= 35; i++) {
      const u = (i + 0.5) / 36, a = i * 2.399963;
      const pt = g.radial(a, 0.93 * r * Math.sqrt(1 - (2 * u - 1) ** 2), h * (0.18 + 1.64 * u));
      style.push(stalk.oval(pt, 0.29 * r, 0.28 * h, mul(c, 0.74 + 0.23 * u + 0.097 * sin(a)), 6));
    }
  } else if (among(f, ['plume', 'banksia', 'monstera'])) style = compound(q, c);
  else if (among(f, ['lotus', 'disc'])) style = seeds(q, small);
  else if (f === 'acorn') style = [plate(0.46 * h, 0.98 * r, 0.41 * h, scar, 12)];
  else if (f === 'cashew') style = [plate(0.41 * h, 0.48 * r, 2.1 * h, [0.37, 0.33, 0.23], 10)];
  else style = [plate(0.09 * r, cap * r, h * end, scar, 10)];
  const blueberry = among(q.treeId, [294, 969, 995, 1014, 1022, 1064, 1363]);
  const crown = blueberry || among(f, ['poppy', 'hip', 'cactus', 'cone']);
  const n = f === 'cone' ? 11 : f === 'poppy' ? 10 : 5;
  const leaves = [];
  if (crown || among(f, ['pome', 'orange', 'cherry', 'berry', 'drupe']) || among(q.treeId, [883, 900])) {
    for (let i = 0; i <= n - 1; i++) {
      const a = i * 2.399963, high = f === 'cone';
      const color = crown && !high ? scar : p.mix(p.GREEN, scar, w);
      const pts = [];
      for (let j = 0; j <= 4; j++) for (let k = -1; k <= 1; k++) {
        const t = j * 0.25;
        const span = r * t * (high ? 1.08 : blueberry ? 0.39 : q.treeId === 883 ? 0.88 : 0.6);
        const rise = blueberry ? 0.17 * t : high ? 2.1 * t : f === 'poppy' ? 0.09 * t : 0.36 * t * t;
        pts.push(g.vertex(g.radial(a + k * (0.01 + 0.44 * sin(PI * t)), 0.025 * r + span, h * (crown ? end - 0.04 : 0.0) + r * rise), mul(color, 0.81 + 0.16 * t)));
      }
      leaves.push(g.grid(4, 2, false, pts));
    }
  }
  if (among(f, ['samara', 'ash'])) return samara(q, c);
  if (f === 'silicle') {
    const pts = [];
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 9; j++) {
      const u = i / 8, a = j * g.TAU / 10;
      const x = cos(a), width = q.r * (0.06 + u - 0.31 * u ** 8);
      pts.push(g.vertex([x * width, q.h * (2 * u - 0.44 * u ** 5 * (1 - Math.abs(x))), 0.13 * width * sin(a)], mul(c, 0.77 + 0.21 * Math.abs(x))));
    }
    return g.grid(8, 10, true, pts);
  }
  return g.merge([skin(q, w, c, small), g.tube([p.ZERO, [0, h * 0.36, 0]], [0.018 * r, 0.071 * r], 5, p.GREEN), ...style, ...leaves]);
}
export function mesh(q, s, small = false) {
  if (q.form === 'passion') return orchard.mesh({ form: 'blue-passion', r: 23, h: 32 }, s, [1.0, 0.53, 0.045]);
  if (q.form === 'cone') return pineapple.mesh(s, true);
  const core = single(q, s, small);
  const n = among(q.form, ['paired', 'samara']) ? 2 : q.form === 'follicle' ? 5 : 1;
  const length = life.scale(s);
  if (n === 1) return { ...core, positions: mul(core.positions, length) };
  const pieces = [];
  for (let i = 0; i <= n - 1; i++) {
    const a = i * g.TAU / n;
    const pose = g.pose(p.ZERO, a, q.form === 'samara' ? 1.03 : 0.61);
    pieces.push({ ...core, positions: tr.points(pose, mul(core.positions, length)), normals: tr.points(pose, core.normals) });
  }
  return g.merge(pieces);
}
export function groups(s, poses, reach = 0) {
  if (poses.length === 0 || !life.fertile(s.sex || 'bisexual')) return [];
  const q = life.profile(s.id);
  const core = mesh(q, s);
  return [{
    ...p.group('fruit-' + q.form, reach > 0 ? stalk.mounted(core, reach, 1.8, p.GREEN) : core, poses),
    role: 'fruit', origin: 'flower', sex: s.sex || 'bisexual', maturity: life.progress(s), roughness: 0.36 + 0.5 * life.dry(s),
  }];
}
