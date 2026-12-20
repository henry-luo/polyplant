// Port of flora/petals.ls. Local floral axis +Y. A nominal 100 mm
// bloom is scaled at the stem.
import * as organic from './variation.js';
import * as growth from './growth.js';
import * as g from './geometry.js';
import * as bloom from './bloom_stage.js';
import * as organs from '../botany/organs.js';
import { add, sub, mul, max, min, range, startsWith, truthy } from '../lambda/core.js';

export const ZERO = [0.0, 0.0, 0.0];
export const GOLD = [1.0, 0.68, 0.05];
export const GREEN = [0.28, 0.46, 0.12];
export const CREAM = [1.0, 0.97, 0.86];
export const group = (kind, mesh, matrices) => organs.group(kind, mesh, matrices);
export const single = (kind, mesh) => group(kind, mesh, [g.pose(ZERO, 0.0)]);
export const mix = (a, b, u) => add(a, mul(sub(b, a), u));
export const scaled = (p, a, pitch, s) => g.pose(p, a, pitch, s, s, s);
export const place = (groups, poses) => organs.place(groups, poses);
export function ball(color, n = 12) {
  const points = [];
  for (let i = 0; i <= 8; i++)
    for (let j = 0; j <= n - 1; j++) {
      const theta = 3.135 * (i / 8.0 - 0.5), a = (g.TAU * j) / n;
      points.push(g.vertex(g.radial(-a, Math.cos(theta), Math.sin(theta)), mul(color, 0.77 + 0.22 * Math.sin(theta))));
    }
  return g.grid(8, n, true, points);
}
export const bead = (kind, col, r, h, y) => group(kind, ball(col, 20), [g.pose([0.0, y, 0.0], 0.0, 0.0, r, h, r)]);

// Preserve the different throat markings even without a texture or at
// distance. Fine spots belong to the marked atlas, not the vertex grid.
export function tepal(s, pigment, u, d) {
  const stripe = Math.exp(-42 * d * d);
  const throat = (1 - u) ** 4.0;
  if (s.species === 'madonna-lily') return mix(pigment, [1.0, 0.999, 0.991], 0.91 * (1 - throat));
  if (s.species === 'daylily') return mix(pigment, [1.0, 0.86, 0.144], min(1.0, 1.62 * throat + 0.54 * stripe * (1 - u)));
  if (s.species === 'hippeastrum') return mix(pigment, [0.96, 1.0, 0.74], min(1.0, throat + 0.58 * stripe * (1 - u) ** 2.0));
  if (['lily', 'lily-raceme'].includes(s.species)) {
    const band = (1 - d * d) * Math.sin(Math.PI * u);
    return mix(mix(pigment, [1.0, 0.982, 0.997], 0.72 * d * d), [0.96, 0.097, 0.49], band * (0.32 + 0.28 * stripe));
  }
  return pigment;
}

// Shape controls include broad ruffled margins, fluted rays and rolled quills.
function surface(s, u, v, k) {
  const d = Math.abs(v), arc = max(0.0, Math.sin(Math.PI * u));
  const vein = Math.cos(19.0 * v + 2.3 * u + k);
  const wave = Math.sin(10.0 * v + 4.0 * u + k) + 0.44 * Math.cos(25.0 * v - 6.0 * u);
  const tip = u ** 4.0;
  const broad = s.mark === 'blotch' ? 0.43 : s.point < 0.5 ? 0.7 : s.point < 0.7 ? 0.31 : 0.0;
  const width = 0.008 + 0.49 * (arc ** s.point + broad * tip) * (1.0 + s.flare * (u - 0.5));
  const x0 = v * width * (1.0 + 0.08 * Math.sin(7.0 * u + k)) + 0.035 * arc * Math.sin(3.0 * u + k);
  const cleft = ['cleft', 'primrose'].includes(s.mark) ? Math.exp(-37.0 * v * v) : Math.cos(8.0 * v);
  const z = u - broad * tip * d * d * (s.mark === 'blotch' ? 0.61 : 0.27) - s.notch * tip * cleft - s.curl * 0.37 * tip;
  const dry = s.old ? u * u * (0.24 + 0.079 * Math.sin(k + v * 4.0)) : 0.0;
  // A pointed, ruffled margin converges into a single tip.
  const rim = truthy(s.taperedRim) ? min(1.0, arc * 3.6) : 1.0;
  const y = s.curl * u * u + s.fold * (arc + 0.33 * broad * tip) * v * v + s.frill * wave * (0.36 * d * arc + 0.64 * tip) * rim +
    arc * (s.twist * v + 0.007 * vein) - dry * (1.0 - 0.21 * wave * rim) + 0.018 * tip * Math.sin(k + 4.0 * v) * rim;
  // A petal at radius r owns the arc between its two neighbours. Ease the
  // crowded edges into a consistent over/under order around the ring.
  const loadAt = s.sector == null ? 0.0 : min(1.0, max(0.0, 1.37 - (s.sector.base + s.sector.run * u) / width));
  const x = x0 * (1.0 - 0.16 * loadAt);
  const flex = s.sector == null ? y
    : y + loadAt * ((0.08 * v - s.fold * 0.59 * v * v - 0.72 * s.twist * v) * arc + 0.043 * v * tip - 0.42 * s.frill * wave * tip - s.curl * 0.37 * u * u);
  const rgb = mix(s.base, s.tip, 1.0 - (1.0 - u) ** 2.0);
  const ink = ['eye', 'primrose'].includes(s.mark) ? min(1.0, ((1.0 - u) * 1.6) ** 5.0)
    : s.mark === 'blotch' ? min(1.0, max(0.0, (0.63 - u - 0.19 * d + 0.04 * vein) * 15.0))
    : s.mark === 'iris' ? max(0.0, 1.0 - d * 4.0) * min(1.0, (1.0 - u) * 2.0) : 0.0;
  const pigment = mix(rgb, s.mark === 'iris' ? GOLD : s.base, ink);
  const spots = !bloom.ENABLED && s.mark === 'lily' && u > 0.16 && u < 0.64 && d < 0.83
    ? max(0.0, Math.sin(63 * u + Math.cos(11 * v)) * Math.cos(24 * v + 4 * Math.sin(35 * u)) - 0.68) * 2.7 : 0.0;
  const patterned = s.mark === 'poppy' ? mix(pigment, [0.12, 0.029, 0.09], min(1.0, max(0.0, 5.0 - 16.0 * u - 3.1 * d * d)))
    : s.mark === 'veined' ? mul(pigment, 1.0 - 0.16 * (0.5 + 0.5 * Math.cos(4 * Math.PI * v)) ** 5.0 * arc)
    : bloom.ENABLED && s.mark === 'lily' ? tepal(s, pigment, u, d)
    : s.mark === 'lily' ? mix(pigment, [0.49, 0.031, 0.14], spots) : pigment;
  const bright = bloom.ENABLED && s.flower !== false;
  const edge = s.old && bright ? (0.14 + 0.06 * vein) * (tip * tip + 0.25 * d ** 8.0)
    : s.old ? (0.39 + 0.13 * vein) * (tip + 0.42 * d ** 5.0) : 0.0;
  // Recurve the tips of lily tepals. Poppies wrap four paper-thin blades around the capsule.
  const bladePos = s.recurved === true ? [x * (1.0 - dry * 0.65), y - 0.55 * u * u + 0.14 * arc, 0.95 * z - 0.56 * tip - 0.24 * dry]
    : s.mark === 'lily' ? [x * (1.0 - dry * 0.65), y - 0.215 * tip + 0.123 * arc, 0.98 * z - 0.144 * tip - 0.24 * dry]
    : s.mark === 'poppy' ? g.radial(v * (0.89 + 0.16 * arc), (0.004 + u) * (1.0 - 0.07 * d ** 4.0 - dry * 0.51), y + 0.077 * u * d * d + 0.017 * arc * Math.sin(27 * v + 3 * u))
    : [x * (1.0 - dry * 0.65), flex, z * (1.0 - dry * 0.45)];
  // The narrow claw seats each petal just inside the receptacle. Suppress
  // corrugation at the joint, where adjacent petals share a growth axis.
  const run = min(1.0, u / 0.27);
  const neck = 0.007 + 0.993 * run * run * (3.0 - 2.0 * run);
  const pos = [bladePos[0] * neck, bladePos[1] * neck, bladePos[2] + 0.014 * (1.0 - u)];
  const fold = Math.cos(4.0 * v + k);
  const light = bright ? 0.977 + 0.012 * vein + 0.011 * fold : 0.90 + 0.046 * vein + 0.045 * fold;
  return g.vertex(pos, mul(mix(patterned, [0.49, 0.29, 0.105], edge), light));
}
const ROWS = 21;
const DEFAULT_SPEC = { old: false, point: 0.54, flare: 0.38, curl: 0.0, fold: 0.09, twist: 0.04, frill: 0.01, notch: 0.0, mark: '' };
export function blade(spec, k = 0.0) {
  const s = { ...DEFAULT_SPEC, ...spec };
  const steps = s.frill > 0.03 ? 30 : 16;
  const points = [];
  for (let i = 0; i <= ROWS; i++)
    for (let j = 0; j <= steps; j++) points.push(surface(s, 0.5 - 0.5 * Math.cos((i * Math.PI) / ROWS), (j * 2.0) / steps - 1.0, k));
  const mesh = g.grid(ROWS, steps, false, points);
  return { ...mesh, bladeRows: ROWS };
}
// Interpolate between adjacent centre vertices on a generated blade.
export function midrib(mesh, row, f) {
  const points = mesh.positions;
  const width = Math.trunc(points.length / (3 * (ROWS + 1)));
  const idx = (row * width + Math.trunc(width / 2)) * 3;
  return [0, 1, 2].map((c) => mix(points[idx + c], points[idx + c + 3 * width], f));
}
// Rows hold ray count, basal radius, axial height, length, width, inclination.
export function ring(kind, s, rows, seed) {
  const row0 = rows[0];
  const sector = !startsWith(kind, 'flower') || row0[0] < 4 || ['poppy', 'lily', 'iris', 'blotch'].includes(s.mark) || row0[5] > 1.51 ? null
    : { base: (Math.PI * row0[1]) / (row0[0] * row0[4]), run: (Math.PI * row0[3] * max(0.0, Math.cos(row0[5]))) / (row0[0] * row0[4]) };
  const crowded = sector != null && sector.base + 0.5 * sector.run < 0.63;
  const mesh = blade({ ...s, sector, flower: startsWith(kind, 'flower') }, seed * 0.19);
  const rolls = rows.map((row) => (sector == null ? [0.0, 0.0] : growth.whorl(row, mesh, ROWS)));
  const mats = [];
  rows.forEach((row, r) => {
    for (let j = 0; j <= row[0] - 1; j++) {
      const k = seed + r * 97 + j * 17;
      const a = (g.TAU * (j + 0.09 * g.random(k))) / row[0] + r * (s.offset ?? 2.4) + (s.phase ?? 0.0);
      const pos = g.radial(a, row[1], row[2]);
      const length = row[3] * (0.94 + 0.12 * g.random(k + 2));
      const theta = row[5] - rolls[r][1] + (crowded ? 0.061 : 0.15) * (1 - 3.2 * rolls[r][0]) * (g.random(k + 3) - 0.5) -
        (s.old ? (0.09 + 0.43 * g.random(k + 4)) * max(0.12, 1.0 - row[5] * 0.68) : 0.0);
      const m = g.pose(pos, a, theta, row[4] * (0.93 + 0.14 * g.random(k + 1)), length, length);
      mats.push(rolls[r][0] < 0.001 ? m : growth.roll(m, rolls[r][0]));
    }
  });
  return group(kind, mesh, mats);
}
export const sepals = (seed) =>
  ring('sepal', { base: [0.19, 0.29, 0.06], tip: GREEN, point: 0.95, flare: -0.57, curl: -0.23 }, [[7, 1.0, -2.0, 24.0, 11.0, 0.04]], seed);
export function stamens(n, r, h, y, color, seed) {
  const paths = range(0, n - 1).map((i) => {
    const a = i * 2.39996, f = Math.sqrt((i + 1.0) / n);
    const pos = g.radial(a, f * r, y + h * (0.74 + 0.26 * g.random(seed + i)));
    return { p: pos, tube: g.tube([g.radial(a, 0.29 * r * f, y), g.radial(a, 0.6 * r * f, y + h * 0.56), pos], [0.48, 0.38, 0.29], 5, mix(color, CREAM, 0.48)) };
  });
  return [
    single('filament', g.merge(paths.map((item) => item.tube))),
    group('anther', ball(color, 7), paths.map((item, i) => g.pose(item.p, i * 2.4, -0.48, 0.84, 1.45, 0.85))),
  ];
}
// A spiral of individual, tapered disc florets follows the receptacle.
export function disc(n, r, h, center, outer) {
  const cells = range(0, n - 1).map((i) => {
    const f = Math.sqrt((i + 0.5) / n), a = i * 2.399963;
    const w = (1.12 * r) / Math.sqrt(n), y = h * Math.sqrt(1.0 - f * f);
    return g.pose(g.radial(a, r * f, y), a, -0.88 * f, w, w * (1.4 + 0.7 * g.random(i)), w);
  });
  return [
    bead('receptacle', center, r, h, 0.0),
    ...[center, outer].map((col, j) => group('disc' + String(j), ball(col, 6), cells.filter((m, i) => i > n * 0.73 === (j === 1)))),
  ];
}

export const lily_bracts = (sites, wilt) =>
  group('bract', blade({
    flower: false, base: mix(GREEN, [0.41, 0.32, 0.102], wilt),
    tip: mix([0.22, 0.42, 0.113], [0.65, 0.43, 0.16], wilt), curl: -0.23 - 0.61 * wilt, fold: 0.093 + 0.21 * wilt,
    point: 0.81, flare: -0.69,
  }), sites.map((item) => item.bract));

// Close-packed whorls grow along nested curves in a radial section of the
// head. The two margins of a petal occupy opposite sides of the same layer.
// A shared distance along the curve keeps rolled tips in their own layer.
// Variants share the radial section, pigment and corrugation of a whorl.
// Evaluate that section once per vertex before applying wear.
function section(s, k, row, outer, inner, rank, layers, u, d) {
  const q = surface(s, u, d, k);
  const edge = u ** 4.0;
  const wave = Math.sin(9.0 * d + k + 4.0 * u) + 0.43 * Math.cos(21.0 * d - 3.0 * u + k);
  const fringe = edge * (s.frill * wave - 0.16 * d * d - s.notch * Math.cos(8.0 * d));
  const bias = 0.31 * d + 0.058 * d * d + 0.04 * wave * u;
  const t = (rank + bias) / (layers - 1.0);
  const base = mix(outer[1], inner[1], t);
  const h = mix(outer[2], inner[2], t);
  const lift = mix(outer[5], inner[5], t);
  const cap = (1.5 * Math.PI) / row[0];
  return { u, d, c: q.c, fringe, base, h, lift, x: q.p[0] * row[4], cap, turn: 0.12 * u * Math.sin(k) };
}
function nested(pt, detail, span, reach, curl, length0) {
  const length = span * (pt.u + reach * organic.margin(detail, pt.u, pt.d) + pt.fringe);
  const angle = min(1.49, pt.lift + (curl * length) / length0);
  const r = pt.base + length * Math.cos(angle);
  const height = pt.h + length * Math.sin(angle);
  const w = pt.x / max(1.0, r);
  const a = pt.cap * Math.tanh(w / pt.cap) + pt.turn;
  return g.vertex(g.radial(a, r, height), organic.pigment(detail, pt.c, pt.u, pt.d));
}
export function tier(kind, spec, rows, i, seed, settings) {
  const s = { ...DEFAULT_SPEC, ...spec };
  const row = rows[i], n = row[0];
  const steps = s.frill > 0.03 ? 30 : 16;
  const countShapes = organic.slots(settings, n, i / rows.length);
  const layers = rows.length, outer = rows[0], inner = rows[layers - 1];
  const reach = 1.0 - (0.44 * i) / (layers - 1);
  const curl = s.curl - (s.old ? 0.27 : 0.0);
  const sectionPoints = [];
  for (let r = 0; r <= ROWS; r++)
    for (let c = 0; c <= steps; c++) {
      const u = 0.5 - 0.5 * Math.cos((r * Math.PI) / ROWS);
      sectionPoints.push(section(s, seed * 0.19, row, outer, inner, i, layers, u, (c * 2.0) / steps - 1.0));
    }
  return range(0, countShapes - 1).map((v) => {
    const detail = organic.petal(settings, organic.key(settings) + seed * 13 + v * 71, i * 2.4 + (g.TAU * v) / countShapes, s.old);
    const mesh = g.grid(ROWS, steps, false, sectionPoints.map((pt) => nested(pt, detail, row[3], reach, curl, outer[3])));
    const poses = [];
    for (let j = 0; j <= n - 1; j++) {
      const a = (g.TAU * (j + 0.08 * g.random(seed + j))) / n + i * 2.4;
      if (organic.slot(j, countShapes) === v) poses.push(g.pose(ZERO, a));
    }
    return group(organic.variant(kind, v), { ...mesh, layerRows: ROWS }, poses);
  });
}
