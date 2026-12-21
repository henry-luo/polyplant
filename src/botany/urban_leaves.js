// Port of botany/urban_leaves.ls. Unit lamina along +Z. An attachment is a
// leaf or the entire rachis of a compound leaf. The same surfaces serve the
// two growth generators.
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as ages from '../flora/leaf_stages.js';
import * as bloom from '../flora/bloom_stage.js';
import { add, mul, max, idiv, range } from '../lambda/core.js';

function blade(sp, s, age) {
  const shape = sp.outline;
  const scallop = ['lobe', 'zone', 'split', 'coral'].includes(shape);
  const ribbed = ['heart', 'shield'].includes(shape);
  const narrow = ['strap', 'needle'].includes(shape);
  const n = shape === 'pinna' ? 12 : scallop || ribbed || shape === 'splash' ? 18 : s.woody ? 7 : 12;
  const m = narrow ? 4 : scallop || ribbed || shape === 'splash' ? 14 : s.woody ? 4 : 8;
  const hue = shape === 'redtip' && age === 2 ? [0.9, 0.12, 0.08] : sp.green;
  const tonal = ['redtip', 'shield', 'coral', 'splash'].includes(shape) || sp.id === 'purple-heart' ? { ...s, leafColor: 23 } : s;
  // Evergreen leaves survive the flower flush. Only tender annuals
  // and herbaceous tops collapse with the spent flowers.
  const wilt = s.woody || shape === 'strap' ? 0.0
    : ['hosta', 'coral-bells', 'lesser-periwinkle', 'creeping-phlox', 'purple-heart', 'lambs-ear'].includes(sp.id) ? 0.19
    : sp.habit === 'mat' ? 0.5 : 0.86;
  const tone = { ...tonal, bloomStage: 200 + 100 * wilt * bloom.season(s) };
  const points = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const t = i / n, d = 2.0 * j / m - 1.0, v = Math.abs(d);
      const u = max(0.0, (t - 0.1) / 0.9), arc = max(0.0, Math.sin(Math.PI * u));
      const wave = Math.cos((shape === 'split' ? 5 : 3) * Math.PI * u + v * 1.5);
      const edge = scallop ? 1 + (shape === 'split' ? 0.41 : 0.19) * wave
        : ['tooth', 'splash', 'redtip', 'shield'].includes(shape) ? 1 - 0.116 * (i % 2) : 1.0;
      const body = shape === 'pinna' ? (0.10 + 0.92 * (i % 2)) * arc ** 0.47 : shape === 'strap' ? (1.0 - 0.97 * t ** 6)
        : shape === 'needle' ? (0.57 + 0.43 * arc) * (1 - 0.89 * t ** 14)
        : t <= 0.1 ? 0.038 : (0.024 + arc ** (scallop || shape === 'round' ? 0.41 : 0.71)) * edge *
          (shape === 'spoon' ? 0.51 + 0.86 * u : shape === 'clover' ? 0.35 + 1.32 * u : shape === 'heart' ? 1.51 - 1.14 * u : 1.0);
      const vein = ribbed ? Math.cos(24 * d + 2 * t) : Math.cos(39 * u - 9 * v - 5 * v * v);
      const x = 0.5 * d * body;
      const y = (shape === 'strap' ? 0.11 * t - 0.58 * t * t * t : 0.14 * arc - 0.12 * t * t) +
        arc * (v * v * 0.099 + 0.04 * d + 0.014 * vein) * (shape === 'strap' ? sp.width / sp.blade : 1.0) + (shape === 'needle' ? 0.05 * v * v : 0.0);
      const z = t + (shape === 'heart' || scallop ? -0.18 * body * v * (1 - u) + 0.074 * wave * v * arc : 0.0) -
        (shape === 'clover' ? 0.15 * t ** 6 * (1 - v) : shape === 'strap' ? t ** 5 * 0.28 : 0.0);
      const pigment = shape === 'splash' && v > 0.62 + 0.14 * vein ? (sp.id === 'coleus' ? [0.72, 0.89, 0.18] : [0.98, 0.52, 0.26])
        : shape === 'edge' && v > 0.76 ? [0.96, 0.92, 0.57]
        : shape === 'zone' && Math.abs(u - 0.69 + 0.21 * v * v) < 0.084 ? mul(hue, [0.83, 0.45, 0.4])
        : shape === 'shield' && (vein > 0.72 || v > 0.91) ? [0.16, 0.28, 0.17]
        : shape === 'wool' ? p.mix(hue, [0.88, 0.92, 0.83], 0.22 + 0.14 * vein)
        : hue;
      const light = (0.78 + 0.18 * t + 0.055 * vein) * (j === idiv(m, 2) ? 1.11 : 1.0);
      points.push(ages.point(tone, age, t, v, sp.width / sp.blade, 1.0, [x, y, z], mul(pigment, light)));
    }
  return g.grid(n, m, false, points);
}
function parts(sp) {
  const shape = sp.outline;
  if (['clover', 'triple'].includes(shape)) return [-1, 0, 1].map((i) =>
    g.pose(add([0.0, 0.0, 0.09], g.radial(i * 2.094, 0.012, 0)), i * (shape === 'clover' ? 2.094 : 1.15), 0.23, 0.51, 0.68, shape === 'clover' ? 0.51 : 0.82));
  if (['pinnate', 'bipinnate'].includes(shape)) return range(1, 4).flatMap((i) => [-1, 1].map((side) =>
    g.pose([0.0, 0.0, i * 0.19], side * 1.08, 0.18, 0.211, 0.38, 0.41)));
  return [];
}
export function groups(sp, s, leaves) {
  const divided = parts(sp);
  const rachis = ['pinnate', 'bipinnate'].includes(sp.outline);
  const leaf = divided.length === 0 || sp.outline === 'clover' ? sp
    : { ...sp, outline: sp.outline === 'bipinnate' ? 'pinna' : rachis ? 'lance' : 'round' };
  return range(0, 3).flatMap((age) => {
    const poses = leaves.filter((q) => q.age === age).map((q) => q.pose);
    if (poses.length === 0) return [];
    if (divided.length === 0) return [p.group(ages.NAMES[age], blade(sp, s, age), poses)];
    return p.place([p.single('rachis' + String(age), g.stalk([p.ZERO, [0.0, 0.0, rachis ? 0.81 : 0.11]], [0.018, 0.008], 4, sp.green, sp.green)),
      p.group(ages.NAMES[age], blade(leaf, s, age), divided)], poses);
  });
}
export function node(sp, s, pos, a, tilt, f, k, scale = 1.0) {
  const age = ages.phase(k, f);
  const size = scale * s.leafSize * 0.01 * ages.scale(s, k, age);
  return { age, pose: g.pose(pos, a, tilt, sp.width * size, sp.blade * size, sp.blade * size) };
}
