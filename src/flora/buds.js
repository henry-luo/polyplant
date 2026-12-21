// Port of flora/buds.ls. Length and radius are fractions of a nominal
// 100 mm open flower. cover is the reach of the protective tissue along the
// closed corolla.
import * as g from './geometry.js';
import * as p from './petals.js';
import { mul, max, min } from '../lambda/core.js';

const profile = (h, r, cover, n, turn, style) => ({ h, r, cover, n, turn, style });
const among = (x, list) => list.includes(x);

function bud_profile(v) {
  const f = v.form, id = v.id;
  if (id === 'lavender') return profile(48, 10, 0.86, 5, 0.26, 'flute');
  if (id === 'bluebell') return profile(69, 12, 0.08, 6, 0.24, 'bulb');
  if (id === 'orchid') return profile(38, 14.3, 0.14, 3, 0.19, 'ovate');
  if (id === 'campion') return profile(49, 10.7, 0.91, 5, 0.32, 'spire');
  if (f === 'campion') return profile(v.calyxLength + 18, v.calyxWidth + 5.7, 0.84, 5, 0.28, 'spire');
  if (id === 'cherry') return profile(38, 14.1, 0.51, 5, 0.64, 'round');
  if (id === 'buttercup') return profile(32, 14, 0.85, 5, 0.42, 'round');
  if (id === 'angel-trumpet') return profile(118, 6.9, 0.47, 5, 1.29, 'flute');
  if (id === 'balloon-flower') return profile(55, 21, 0.23, 5, 0.06, 'balloon');
  if (among(id, ['morning-glory', 'moonflower'])) return profile(67, 7.8, 0.46, 5, 3.65, 'flute');
  if (among(id, ['iceland-poppy', 'blue-poppy'])) return profile(26, 10.1, 1.02, 2, 0.11, 'poppy');
  if (id === 'california-poppy') return profile(49, 8.4, 0.93, 2, 0.09, 'spire');
  if (among(id, ['lupin', 'wild-indigo'])) return profile(39, 13, 0.57, 5, 0.23, 'pea');
  if (f === 'pea') return profile(54, 14, 0.45, 5, 0.78, 'pea');
  if (among(id, ['cabbage-rose', 'damask-rose', 'banks-rose'])) return profile(43, 17, 0.84, 5, 1.68, 'rose');
  if (f === 'rose' || among(id, ['rugosa-rose', 'dog-rose'])) return profile(53, 13.5, 1.02, 5, 1.49, 'rose');
  if (among(id, ['magnolia', 'southern-magnolia'])) return profile(68, 15.4, 0.53, 3, 0.59, 'spire');
  if (id === 'gardenia') return profile(59, 12, 0.72, 6, 2.45, 'rose');
  if (f === 'lotus') return profile(58, 17, 0.79, 4, 0.67, 'water');
  if (id === 'african-marigold') return profile(37, 12, 0.81, 8, 0.27, 'disc');
  if (id === 'cornflower') return profile(47, 15, 0.8, 9, 0.0, 'disc');
  if (f === 'ligulate') return profile(34, 12, 0.87, 9, 0.18, 'disc');
  if (f === 'ray' || among(id, ['strawflower', 'yarrow'])) return profile(26, 17, 0.94, 11, 0.15, 'disc');
  if (f === 'fuchsia') return profile(74, 10.5, 0.13, 4, 0.2, 'flute');
  if (f === 'urn') return profile(38, 15, 0.15, 6, 0.2, 'round');
  if (f === 'crocus') return profile(88, 11, 0.04, 3, 0.44, 'bulb');
  if (f === 'nod') return profile(59, 11, 0.22, 3, 0.24, 'bulb');
  if (among(id, ['frangipani', 'crepe-jasmine', 'periwinkle'])) return profile(58, 7.8, 0.18, 5, 2.08, 'flute');
  if (among(id, ['ixora', 'pentas', 'phlox', 'lilac', 'firebush', 'flowering-tobacco'])) return profile(77, 7, 0.19, v.petals, 1.1, 'flute');
  if (among(id, ['gladiolus', 'madonna-lily']) || among(f, ['lily', 'iris', 'recurved', 'spider', 'trumpet']))
    return profile(f === 'spider' ? 44 : 68, f === 'spider' ? 5 : 9.1, f === 'iris' ? 0.59 : 0.13, 3, 0.53, 'bulb');
  if (among(f, ['bell', 'funnel', 'tube', 'hood', 'lip'])) return profile(60, 10, 0.37, 5, 1.02, 'flute');
  if (f === 'paper' || f === 'show') return profile(44, 11, 0.18, 3, 0.86, 'paper');
  if (among(f, ['cone', 'beak', 'torch']) || id === 'canna') return profile(57, 13, 0.68, 3, 0.34, 'bract');
  if (among(id, ['carnation', 'sweet-william'])) return profile(43, 10.6, 0.8, 5, 0.42, 'spire');
  if (among(id, ['almond', 'crabapple', 'japanese-quince', 'peacock-flower', 'mock-orange'])) return profile(32, 14, 0.43, 5, 0.74, 'round');
  if (among(f, ['pin', 'star'])) return profile(35, 9.4, 0.34, 5, 1.15, 'flute');
  return profile(39, 13.1, 0.57, 5, 0.87, 'ovate');
}

function section(b, t) {
  const arc = max(0.0, Math.sin(Math.PI * t));
  if (b.style === 'flute') return 0.37 * (1 - t ** 5.0) + 0.73 * max(0.0, Math.sin(Math.PI * t ** 2.1)) ** 0.65;
  if (b.style === 'balloon') return arc ** 0.61 * (0.58 + 0.94 * t);
  if (among(b.style, ['round', 'poppy', 'disc'])) return arc ** 0.55;
  if (among(b.style, ['bulb', 'spire', 'rose', 'water'])) return arc ** 0.72 * (1.31 - 0.69 * t);
  return arc ** 0.71 * (1.12 - 0.32 * t);
}
function panel(v, b, outer, rank, u, d) {
  const edge = Math.abs(d);
  const arc = max(0.0, Math.sin(Math.PI * u));
  const disc = b.style === 'disc';
  const height = outer ? b.cover * (1 - 0.23 * rank) : 1.0;
  const t = min(1.0, u * height);
  const taper = outer ? 1.0 - 0.98 * u ** (disc ? 4.3 : b.style === 'rose' ? 1.63 : 2.7) : 1.0 - 0.48 * u ** 7.0;
  const keel = (1 - edge) ** 3.0;
  const theta = (Math.PI / b.n) * d * taper * (outer ? 1.34 : 1.18) + (outer ? 0.18 * u : b.turn * t);
  const seam = b.style === 'balloon' ? 0.28 : b.style === 'flute' ? 0.14 : 0.075;
  const lift = outer ? 0.09 + 0.113 * rank + u ** 5.0 * (b.style === 'rose' ? 0.44 : 0.09) : 0.0;
  const radius = b.r * (0.018 + 0.146 * (1 - t) ** 5.0 + lift + section(b, t) * (1 + seam * keel + 0.048 * d));
  const y = b.h * (u * height - 0.033 * edge * edge * u * u + 0.011 * d * arc);
  const grain = 0.038 * Math.cos(16 * d + 2 * t) + 0.021 * Math.sin(31 * d - 4 * t);
  const vein = 0.109 * keel + grain;
  const base = b.style === 'bract' ? p.mix(v.base, v.tip, 0.39) : b.style === 'water' ? [0.21, 0.41, 0.18] : [0.17, 0.31, 0.085];
  const skin = v.id === 'lavender' ? p.mix(p.GREEN, v.base, 0.74) : v.id === 'cherry' ? [0.64, 0.182, 0.26] : b.style === 'bract' ? v.tip
    : b.style === 'water' ? p.mix(v.tip, base, 0.5) : [0.46, 0.61, 0.21];
  const tip = v.form === 'fuchsia' ? v.tip : p.mix(v.base, v.tip, 0.81);
  const tint = b.style === 'bulb' ? 0.57 : b.style === 'flute' ? 0.33 : 0.12;
  const color = outer ? p.mix(base, skin, 0.13 + 0.68 * u + 0.13 * keel) : p.mix(p.mix(tip, p.GREEN, tint), tip, t);
  const shade = min(1.0, 0.78 + 0.106 * t + vein + 0.058 * d);
  return g.vertex(g.radial(theta, radius, y), mul(color, shade));
}
// One instanced bud in the shared frame. Use the species' seams, folds,
// protective tissue and colour break at a bounded cost per repeated bud.
export function closed(v) {
  const b = bud_profile(v);
  const unit = { ...b, h: 1.0, r: 1.0 };
  const meshes = [];
  for (const outer of [false, true]) for (let i = 0; i <= b.n - 1; i++) {
    const a = ((i + (outer ? 0.52 : 0.0)) * g.TAU) / b.n;
    const points = [];
    for (let row = 0; row <= 12; row++) for (let j = 0; j <= 6; j++) {
      const q = panel(v, unit, outer, 0, row / 12, j / 3 - 1);
      const x = q.p[0], z = q.p[2];
      points.push(g.vertex([x * Math.cos(a) + z * Math.sin(a), q.p[1], z * Math.cos(a) - x * Math.sin(a)], q.c));
    }
    meshes.push(g.grid(12, 6, false, points));
  }
  return g.merge(meshes);
}
function wrap(v, b, outer, rank) {
  const n = b.n;
  const key = v.key + 71 * rank;
  const points = [];
  for (let i = 0; i <= 18; i++) for (let j = 0; j <= 10; j++) points.push(panel(v, b, outer, rank, i / 18.0, j / 5.0 - 1.0));
  const mesh = g.grid(18, 10, false, points);
  const poses = [];
  for (let i = 0; i <= n - 1; i++) {
    const k = key + i;
    poses.push(g.pose(p.ZERO, ((i + (outer ? 0.52 - 0.48 * rank : 0.0)) * g.TAU) / n, 0.024 * (g.random(k) - 0.5), 1, 0.966 + 0.053 * g.random(k + 92), 1));
  }
  return p.group(outer ? (rank === 0 ? 'calyx' : 'involucre') : 'bud', mesh, poses);
}
// Three keeled outer tepals overlap the three inner ones all the way to
// the apex. Colour breaks through the green along the panel edges first.
function folded(v, outer, t, d) {
  const arc = max(0.0, Math.sin(Math.PI * t));
  const ridge = (1 - Math.abs(d)) ** 2.0;
  const angle = d * (outer ? 1.134 : 1.19) + 0.28 * t;
  const r = (1.64 * (1 - t) + 0.22 + 8.1 * arc ** 0.73 * (1.14 - 0.26 * t)) * (outer ? 1.0 + 0.17 * ridge + 0.042 * d : 0.89);
  const h = 62 * t - 0.43 * d * d * arc;
  const green = p.mix([0.25, 0.43, 0.119], [0.73, 0.79, 0.39], t ** 0.61);
  const color = p.mix(green, p.mix(v.base, v.tip, 0.78), min(1.0, t ** 1.32 * (1.29 - 0.69 * ridge)));
  return g.vertex(g.radial(angle, r, h), mul(color, 0.934 + 0.027 * Math.cos(19 * d + t) - 0.076 * d * d));
}
export const lily = (v) => [true, false].map((outer) => {
  const points = [];
  for (let i = 0; i <= 24; i++) for (let j = 0; j <= 16; j++) points.push(folded(v, outer, i / 24.0, j / 8.0 - 1));
  return p.group(outer ? 'bud' : 'inner-tepal', g.grid(24, 16, false, points),
    [0, 1, 2].map((i) => g.pose(p.ZERO, ((i + (outer ? 0 : 0.5)) * g.TAU) / 3.0)));
});
export function build(v) {
  const b = bud_profile(v);
  if (among(v.id, ['madonna-lily', 'tiger-lily'])) return lily(v);
  return [wrap(v, b, false, 0), wrap(v, b, true, 0), ...(b.style === 'disc' ? [wrap(v, b, true, 1)] : [])];
}
