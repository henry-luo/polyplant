// Port of home_flora/variation.ls. A detail seed is independent of the
// planting layout. Index each channel directly so adding a mark cannot
// change the next organ's growth.
import * as batch from './mesh_batch.js';
import * as g from './geometry.js';
import { add, sub, mul, div, max, min, sum, range, startsWith, contains } from '../lambda/core.js';

export const CONTROLS = [
  ['shapeVariation', 'Shape variation (%)', 0, 100, 5],
  ['asymmetry', 'Asymmetry (%)', 0, 100, 5],
  ['deformation', 'Deformation (%)', 0, 100, 5],
  ['irregularity', 'Surface variation (%)', 0, 100, 5],
  ['imperfections', 'Imperfections (%)', 0, 100, 5],
  ['weathering', 'Weathering (%)', 0, 100, 5],
  ['variationSeed', 'Variation seed', 1, 99999, 1],
];
export function defaults(sp) {
  const dense = sp.form === 'rose' || ['rose', 'peony', 'ranunculus'].includes(sp.id);
  const cactus = sp.radius != null;
  return {
    shapeVariation: dense ? 80 : 60, asymmetry: cactus ? 45 : 65, deformation: dense ? 75 : 55,
    irregularity: cactus ? 40 : 55, imperfections: cactus ? 35 : 25, weathering: 35, variationSeed: 1,
  };
}
export const signed = (k) => 2.0 * g.random(k) - 1.0;
export const key = (s) => s.seed * 109 + s.variationSeed * 937;
export const active = (s) => s.shapeVariation + s.asymmetry + s.deformation + s.irregularity + s.imperfections + s.weathering > 0;
export const variant = (kind, i) => (i === 0 ? kind : kind + '-var' + String(i));
export function spot(x) {
  const d = max(0.0, 1.0 - x * x);
  return d * d;
}
// The azimuthal wave ties neighbouring layers together. The seed changes
// the strength, side and extent of local creases independently for each blade.
export function petal(s, k, a, old) {
  const sun = key(s) * 0.47;
  const age = old ? 1.0 : 0.31;
  const wear = s.weathering * 0.01 * age;
  const torn = g.random(k + 7) < age * s.imperfections * 0.006;
  return {
    reach: s.shapeVariation * 0.0011 * signed(k) + s.asymmetry * 0.001 * (0.65 * Math.sin(a + sun) + 0.44 * Math.cos(2 * a - sun)),
    skew: s.asymmetry * 0.0013 * signed(k + 1),
    curl: s.deformation * 0.0012 * signed(k + 2),
    wave: s.irregularity * 0.00059,
    phase: 6.28 * g.random(k + 3),
    side: 0.78 * signed(k + 4),
    tear: torn ? 0.05 + 0.085 * g.random(k + 5) : 0.0,
    stain: wear * (0.18 + 0.72 * g.random(k + 6)),
  };
}
export function margin(v, u, d) {
  const rim = u ** 4.0;
  const crease = spot((d - v.side) * 7.0);
  const ripples = Math.sin(7 * d + v.phase + 2 * u) + 0.39 * Math.cos(16 * d + v.phase);
  return v.reach * u * u + rim * (d * v.skew + v.curl * (1.0 - 1.4 * d * d) + v.wave * ripples - v.tear * crease);
}
export function pigment(v, c, u, d) {
  const wear = u ** 7.0 * (v.stain * (0.29 + 0.71 * spot((d - v.side) * 2.4)) + v.tear * 3 * spot((d - v.side) * 5.5));
  return add(c, mul(sub([0.55, 0.31, 0.14], c), min(0.92, wear)));
}
// Limit the number of shapes for the dense inner whorls. A coprime stride
// breaks up a repeated sequence without changing the organ count.
export const slots = (s, n, f) => (!active(s) ? 1 : min(n, f < 0.36 ? 5 : f < 0.75 ? 4 : 3));
export const slot = (j, n) => (j * (n === 5 ? 3 : n === 3 ? 2 : 1)) % n;

// Open petal grids grow along their rows. Fold the exposed margin around
// the midrib, then let grid reconstruct the normals on the final surface.
function point(mesh, i, u, d, v, pressed) {
  const xyz = mesh.positions;
  const x = xyz[i], y = xyz[i + 1], z = xyz[i + 2];
  const rim = u * u * d * d;
  const curl = pressed ? (mesh.layerRows != null ? 0.039 * z : 0.16) * rim : 0.0;
  const reach = pressed ? 0.0 : margin(v, u, d);
  const width = pressed ? -0.25 * rim : u * (0.46 * v.reach + v.skew * d * 0.51);
  const bend = pressed ? curl : u * u * (v.curl + v.skew * d + v.wave * Math.sin(d * 8 + v.phase + u * 3));
  const rgb = [mesh.colors[i], mesh.colors[i + 1], mesh.colors[i + 2]];
  return g.vertex([x * (1 + width), y + bend, z + reach], pressed ? rgb : pigment(v, rgb, u, d));
}
function reshape_grid(mesh, v, pressed) {
  const rows = mesh.bladeRows ?? mesh.layerRows;
  const cols = Math.trunc(mesh.positions.length / (3 * (rows + 1))) - 1;
  const points = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) points.push(point(mesh, 3 * (i * (cols + 1) + j), i / rows, (2 * j) / cols - 1, v, pressed));
  const out = g.grid(rows, cols, false, points);
  return { ...out, bladeRows: mesh.bladeRows, layerRows: mesh.layerRows };
}
export const folded = (mesh) => reshape_grid(mesh, null, true);
function blades(s, part, k) {
  const n = part.matrices.length;
  const shapes = min(n, n > 30 ? 2 : 3);
  const old = contains(part.kind, 'fad');
  return range(0, shapes - 1).map((i) => {
    const v = petal(s, k + 71 * i, (g.TAU * i) / shapes, old);
    return { ...part, kind: variant(part.kind, i), mesh: reshape_grid(part.mesh, v, false), matrices: part.matrices.filter((m, j) => j % shapes === i) };
  });
}
// Bells and composite florets have no rectangular blade grid. Warp the
// connected tissue in local space, with a zero displacement and slope at
// the receptacle. Apply the inverse transpose to each normal.
function floret(mesh, s, k, old) {
  const xyz = mesh.positions;
  const nx = mesh.normals;
  const span = max(0.001, max(max(xyz), -min(xyz)));
  const field = displacement(s, k, old);
  const { direction, shift, freq, tint, damage } = field;
  const dshift = sum(mul(direction, shift));
  const positions = [], normals = [], colors = [];
  for (let j = 0; j <= Math.trunc(xyz.length / 3) - 1; j++) {
    const i = 3 * j;
    const x = [xyz[i], xyz[i + 1], xyz[i + 2]], normal = [nx[i], nx[i + 1], nx[i + 2]];
    const t = sum(mul(direction, x)) / span, wave = 1.0 + freq * Math.sin(k + 8 * t);
    const slope = 2 * t * wave + 8 * freq * t * t * Math.cos(k + 8 * t);
    const n = sub(normal, mul(direction, (sum(mul(normal, shift)) * slope) / (1.0 + slope * dshift)));
    const shade = [mesh.colors[i], mesh.colors[i + 1], mesh.colors[i + 2]];
    const wear = min(0.8, t * t * t * t * tint + damage * spot(9 * (t - 0.72)));
    positions.push(...add(x, mul(shift, span * t * t * wave)));
    normals.push(...div(n, Math.sqrt(sum(mul(n, n)) + 1e-28)));
    colors.push(...add(shade, mul(sub([0.51, 0.27, 0.16], shade), wear)));
  }
  return { ...mesh, positions, normals, colors };
}
function florets(s, part, k) {
  const n = s.id === 'turkish-sage' || part.matrices.length < 2 || part.mesh.positions.length > 12000 ? 1 : 2;
  return range(0, n - 1).map((i) => ({
    ...part,
    kind: variant(part.kind, i),
    mesh: floret(part.mesh, s, k + 53 * i, contains(part.kind, 'fad')),
    matrices: part.matrices.filter((m, j) => j % n === i),
  }));
}
export function expand(model) {
  const s = model.settings;
  if (!active(s) || s.id === 'bougainvillea') return model;
  return {
    ...model,
    groups: model.groups.flatMap((part, i) =>
      startsWith(part.kind, 'flower-falls')
        ? [part]
        : part.mesh.bladeRows != null && startsWith(part.kind, 'flower')
          ? blades(s, part, key(s) + i * 157)
          : ['flower', 'flower-half', 'flower-fading', 'flower-alternate'].includes(part.kind)
            ? florets(s, part, key(s) + i * 157)
            : [part],
    ),
  };
}
export const rose_slots = (s, n) => (active(s) ? n : 1);

function displacement(s, k, old) {
  const direction = g.radial(k, 0.64, 0.36);
  const shift = [s.asymmetry * 0.0012 * signed(k + 7), s.deformation * 0.0013 * signed(k + 8), s.shapeVariation * 0.001 * signed(k + 9)];
  const freq = s.irregularity * 0.004;
  const tint = s.weathering * (old ? 0.003 : 0.00055);
  const damage = g.random(k + 5) < s.imperfections * 0.006 ? 0.23 : 0.0;
  return { direction, shift, freq, tint, damage };
}
function velvet(part, s, k) {
  const m = part.mesh;
  const warp = active(s) && ['flower', 'flower-half', 'flower-fading', 'flower-alternate'].includes(part.kind);
  const f = displacement(s, k, contains(part.kind, 'fad'));
  const data = batch.query([batch.VELVET, m.down, s.preparation === 3 ? 1 : 0, warp ? 1 : 0, k, f.direction, f.shift, f.freq, f.tint, f.damage,
    Math.trunc(m.positions.length / 3), m.positions, m.normals, m.colors, Math.trunc(m.indices.length / 3), m.indices], true);
  if (data.length !== 4) throw new Error('Incomplete trichome query');
  const count = m.down[0] * 3;
  return { ...part, mesh: { positions: data[0], normals: data[1], colors: data[2], indices: data[3], patches: [...m.patches, [0, 0, 0, count, count]] } };
}
export function live(model) {
  if (model.settings.id !== 'cockscomb') return expand(model);
  const s = model.settings;
  // A drying crest already includes its hair vertices. Give it the same
  // local variation as the export path, without appending hair twice.
  return {
    ...model, groups: model.groups.map((part, i) => {
      const k = key(s) + i * 157;
      return part.mesh.down != null ? velvet(part, s, k) : part.kind === 'flower-fading' && active(s) ? florets(s, part, k)[0] : part;
    }),
  };
}
