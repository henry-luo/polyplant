// Port of plant2/leaf_mask.ls: shared leaf silhouettes for close-up
// contours, painted rows and workers. Keep mesh and recipe dependencies out
// of the numeric texture loop.
import * as flora from '../flora/organ_surface.js';
import { add, sub, mul } from '../lambda/core.js';

const PI = Math.PI;
const clamp = (x) => Math.max(0.0, Math.min(1.0, x));
const truthy = (x) => x != null && x !== false && x !== '';
const has = (list, x) => list.includes(x);
// These silhouettes depend only on position along the blade. A null
// result means the form or the pixel itself determines the edge.
export function blade_width(b, f, arch) {
  const blade = b.blade, form = b.form;
  if (has(['Canary Island Date Palm', 'Date Palm'], blade)) return (blade === 'Date Palm' ? 0.87 : 0.94) * (1 - f) ** 0.64 * (0.67 + 1.04 * f);
  if (blade === 'Kauri') return 0.906 * arch ** 0.26 * (0.69 + 0.58 * f) * (1 - 0.135 * f ** 12);
  if (blade === 'Outeniqua Yellowwood') return 0.823 * arch ** 0.44 * (1.22 - 0.59 * f) * (1 - 0.55 * f ** 7);
  if (blade != null && form === 'lance') return (0.87 - Math.abs(b.bend ?? 0.0) * 0.49) * arch ** 0.72 * (1.25 - 0.56 * f);
  if (blade === 'Lenga Beech') return 0.91 * arch ** 0.46 * (1.09 - 0.15 * f);
  if (blade === 'Black Alder') return 0.91 * arch ** 0.42 * (0.71 + 0.55 * f);
  if (blade === 'Cork Oak') return 0.84 * arch ** 0.46 * (1.07 - 0.11 * f);
  if (blade === 'Sweet Orange') return f < 0.134 ? 0.157 * Math.sin((f * PI) / 0.134) + 0.028 : 0.88 * Math.sin(((f - 0.134) * PI) / 0.866) ** 0.57;
  if (blade === 'Eastern Cottonwood') return 0.94 * Math.min(f / 0.214, (1 - f) / 0.786) ** 0.86;
  if (has(['Indian Banyan', 'Southern Magnolia', 'Moreton Bay Fig'], blade)) return 0.87 * arch ** 0.44 * (0.86 + 0.24 * f) * (1 - 0.33 * f ** 10);
  if (has(['Coast Banksia', 'Old Man Banksia'], blade)) return 0.92 * arch ** 0.32 * (0.52 + 0.81 * f);
  if (has(['Golden Wattle', 'Himalayan Rhododendron'], blade)) return 0.75 * arch ** 0.58 * (0.69 + 0.6 * f);
  if (has(['Lilly Pilly', 'Surinam Cherry', 'Chilean Firebush'], blade)) return 0.86 * arch ** 0.59 * (1.08 - 0.2 * f) * (1 - 0.53 * f ** 6);
  if (blade === 'Orchid Tree') return 0.92 * arch ** 0.4 * (1.12 - 0.2 * f);
  if (blade === 'Silver Birch') return 0.91 * Math.min(f / 0.27, (1 - f) / 0.73) ** 0.84;
  if (blade === 'River Birch') return 0.92 * Math.min(f / 0.53, (1 - f) / 0.47) ** 0.75;
  if (blade === 'Paper Birch') return 0.89 * arch ** 0.5 * (1.23 - 0.46 * f) * (1 - 0.32 * f ** 6);
  if (blade === 'Himalayan Birch') return 0.86 * arch ** 0.62 * (1.13 - 0.27 * f) * (1 - 0.54 * f ** 8);
  if (blade === 'Mountain Birch') return 0.92 * arch ** 0.48 * (1.07 - 0.17 * f);
  if (blade === 'Quaking Aspen') return 0.91 * arch ** 0.45 * (1.16 - 0.38 * f) * (1 - 0.49 * f ** 6);
  if (blade === 'Dwarf Birch') return 0.92 * arch ** 0.43 * (0.91 + 0.21 * f);
  if (blade === 'Rosemary') return 0.84 * arch ** 0.19 * (0.8 + 0.3 * f);
  if (has(['European Beech', 'American Beech', 'European Hornbeam'], blade)) return 0.9 * arch ** 0.57 * (1.13 - 0.26 * f) * (1 - 0.4 * f ** 7);
  if (has(['Black Tupelo', 'Common Box', 'Argan Tree'], blade)) return 0.9 * arch ** 0.46 * (0.76 + 0.45 * f);
  if (has(['Apple Tree', 'Japanese Zelkova'], blade)) return 0.87 * arch ** 0.59 * (1.2 - 0.42 * f) * (1 - 0.34 * f ** 6);
  return null;
}
export function form_width(form, f, side, k, arch, teeth) {
  if (form === 'elm') {
    const base = 0.054 * (1 + side * (k % 2 === 1 ? 1 : -1)), u = clamp((f - base) / (1 - base));
    return u === 0 ? -0.05 : 0.91 * Math.sin(PI * u) ** 0.56 * (1.27 - 0.61 * u);
  }
  if (form === 'chestnut') return arch ** 0.54 * (1 - 0.33 * f) + 0.09 * (0.5 + 0.5 * Math.cos(f * teeth * PI * 2)) ** 6;
  if (form === 'triangle') return 0.93 * arch ** 0.245 * (1.36 - 1.24 * f);
  if (form === 'diamond') return 0.92 * arch ** 0.71 * (1.47 - 0.99 * f);
  if (form === 'pointed') return 0.91 * arch ** 0.64 * (1.27 - 0.69 * f);
  if (form === 'ovate') return 0.91 * arch ** 0.64 * (1.29 - 0.61 * f);
  if (has(['obovate', 'mucronate'], form)) return 0.87 * arch ** (form === 'mucronate' ? 0.56 : 0.48) * (0.59 + 0.75 * f);
  if (form === 'oblong') return 0.87 * arch ** 0.45;
  if (form === 'lance') return 0.83 * arch ** 0.72 * (1.28 - 0.63 * f);
  if (form === 'strap') return 0.8 * arch ** 0.24 * (1.16 - 0.43 * f);
  return 0.9 * arch ** 0.64;
}

export function pattern(p, q, ribs, noise) {
  const x = q.x, f = q.f, w = p.veinWidth;
  const middle = Math.exp((-x * 64) / w);
  const t = p.venation === 'parallel' ? x * (0.67 + 0.26 * f)
    : p.venation === 'palmate' ? Math.atan2(q.signed, (f - 0.095) * 1.53) / PI
    : p.venation === 'arcuate' ? f - 0.64 * x * x - 0.14 * x
    : f - 0.27 * x - 0.11 * x * x + 0.009 * noise;
  const border = p.venation === 'marginal' ? Math.exp((-Math.abs(x - q.outline * 0.89) * 57) / w) : 0.0;
  if (p.venation === 'forked') {
    const r = Math.sqrt(x * x + f * f);
    const a = Math.atan2(x, f) * ribs;
    return 0.8 * Math.exp((-Math.abs(Math.sin(a * (r > 0.66 ? 4 : r > 0.31 ? 2 : 1))) * 9) / w);
  }
  return middle + 0.72 * Math.exp((-dist(t * ribs) * 23) / w) * (1 - 0.6 * x) + 0.81 * border +
    0.137 * Math.exp(-Math.abs(Math.sin(133 * t + 35 * x + noise)) * 8);
}
export function edge(p, a) {
  const x = a - Math.floor(a), d = p.toothDepth, s = p.margin;
  if (s === 'serrate') return d * (x - 0.72);
  if (s === 'double') return d * (0.66 * x + 0.34 * (x * 3 - Math.floor(x * 3)) - 0.66);
  if (s === 'scalloped') return d * (Math.sin(x * PI) - 0.84);
  if (s === 'spiny') return d * (Math.abs(2 * x - 1) ** 0.62 - 0.64 + Math.abs(2 * x - 1) ** 14 * 0.41);
  if (s === 'wavy') return d * Math.sin(a * PI * 2);
  return 0.0;
}
export function raceme(b, f, z) {
  const y = (f - 0.21) * 1.64, a = Math.atan2(z, y), rad = Math.sqrt(z * z + y * y);
  const finger = Math.max(-1, Math.min(1, Math.floor(a / 1.17 + 0.5))), d = a - finger * 1.17;
  const along = (rad * Math.cos(d)) / (1.24 - 0.27 * Math.abs(finger)), across = rad * Math.abs(Math.sin(d));
  const width = (b.blade === 'Golden Chain Tree' ? 0.244 : 0.31) * Math.sin(PI * clamp(along)) ** 0.71;
  return { inside: across < width && along > 0 && along < 1, t: 0.0,
    vein: Math.exp(-across * 82) + 0.49 * Math.exp(-Math.abs(Math.sin(21 * along - 9 * across)) * 8) };
}
export function cordate(p, b, f, z) {
  const x = Math.abs(z), dy = (f - 0.24) * 1.27, a = Math.atan2(z, dy), r = Math.sqrt(z * z + dy * dy);
  const margin = truthy(b.blade) && p.margin !== 'native' ? edge(p, (a * (b.teeth ?? 0)) / PI) : 0.024 * Math.sin(a * (b.teeth ?? 0) * 2);
  const rim = 0.68 + 0.38 * Math.cos(a) - 0.19 * Math.cos(3 * a) + 0.077 * Math.exp(-x * 16) + margin;
  let inside;
  if (p.apex > 0) {
    const narrow = 1 - 0.7 * p.apex, lower = clamp(f / narrow);
    const width = f < narrow ? 0.92 * Math.sin(PI * lower) ** 0.49 * (1.36 - 0.86 * lower) + 0.078 * f : (0.078 * (1 - f)) / (1 - narrow);
    inside = f > 0.023 + 0.117 * Math.exp(-x * 6) && x < width;
  } else inside = f > 0.035 + 0.203 * Math.exp(-x * 6) && f < 1 && r < rim;
  return { inside, vein: Math.exp(-x * 66) + 0.68 * Math.exp(-Math.abs(Math.sin(5 * a)) * r * 30), t: 0.0 };
}
export function tulip(b, f, x, k, serration) {
  const us = b.blade === 'American Tulip Tree';
  const top = us ? 0.837 + 0.15 * x + 0.011 * Math.sin(9 * x + k) : 0.79 + 0.19 * x + 0.017 * Math.sin(5 * x + k);
  const waist = us ? 0.97 - 0.34 * Math.exp(-136 * (f - 0.53) ** 2) - 0.14 * f : 0.92 - 0.43 * Math.exp(-86 * (f - 0.56) ** 2) - 0.42 * f * f * f;
  return { inside: f > 0.02 + 0.32 * x * x && f < top && x < waist + serration * 0.3, t: 0.0 };
}
export function maple(p, b, f, z, side, k) {
  const dy = (f - 0.386) * 1.63, a = Math.atan2(z, dy), r = Math.sqrt(z * z + dy * dy);
  const phase = a * (b.lobes ?? 5) + 0.081 * Math.sin(3 * a + k);
  const sector = phase / (2 * PI), wave = 1 - Math.abs(sector - Math.floor(sector + 0.5)) * 2;
  const web = Math.sin(wave * PI), sugar = b.palm === 'sugar', depth = b.depth ?? 0.52;
  const star = p.shape === 'star', ray = b.palm === 'star', broad = b.palm === 'broad', fine = b.palm === 'fine';
  const shoulder = broad ? 0.105 : sugar ? 0.09 : b.palm === 'silver' ? 0.043 : fine ? -0.051 : 0.032;
  const lobe = wave ** (ray ? 1.49 : fine ? 1.13 : 1.0) + web * (shoulder +
    (ray ? 0.0 : fine ? 0.037 : sugar ? 0.156 : 0.123) * Math.cos(3.8 * phase + side * 0.28));
  const sinus = broad ? depth * 1.23 : depth;
  const basal = clamp((-Math.cos(a) - 0.1) * 1.32);
  const radius = (0.972 - 0.09 * Math.abs(Math.sin(a))) * (1 - basal * (b.palm === 'red' ? 0.55 : sugar ? 0.39 : broad ? 0.38 : ray ? 0.15 : 0.28));
  const heel = 0.81 + 0.148 * Math.cos(a) - 0.16 * Math.max(0.0, -Math.cos(a)) ** 4;
  const lobule = (0.119 * Math.cos(3 * phase) + 0.035 * Math.cos(6 * phase)) * wave * (1 - wave) * 3.65;
  const rim = star && b.palm == null ? (1 - depth + depth * wave ** 1.65) * (0.87 + 0.08 * Math.cos(a))
    : b.palm == null ? (1 - depth + depth * wave ** 1.19 + lobule) * heel
    : (radius * (1 - sinus + sinus * lobe) + 0.023 * Math.sin(3 * phase + k) * web) * (0.994 + 0.033 * Math.sin(3 * a + k) + 0.028 * Math.sin(8 * a));
  const tip = p.margin === 'native' ? (b.tooth ?? 0.023) * (Math.sin(45 * a + k) + 0.48 * Math.sin(91 * a + side))
    : edge(p, (a * (truthy(b.teeth) ? b.teeth : 12)) / PI);
  const line = Math.abs(Math.sin(phase * 0.5)) * r;
  const branch = Math.abs(Math.sin(r * 26 - 6 * line));
  return { inside: f > 0 && f < 1 && r < rim + tip, vein: 0.89 * Math.exp(-line * 32) + 0.46 * Math.exp(-branch * 11) +
    (b.palm == null ? 0.0 : 0.43 * Math.exp(-Math.abs(Math.sin((r - 0.31 * line) * 42 + 0.35 * k)) * 12) * clamp(r * 2)), t: 0.0 };
}
// The mixed atlas uses the same organ art in both painters. Only the
// upper tile pair needs these per-pixel shape and pigment calculations.
function fruit(p, q, v, grain) {
  const d2 = q.x * q.x + ((q.f - 0.54) * 2.19) ** 2;
  const rim = flora.fruit_rim(p, q);
  const r = Math.max(0.0, 1 - d2);
  return { inside: q.stem || (v > 0 && v < 1 && d2 < rim * rim), vein: 1.32 * r + 0.22 * grain, t: q.t, bulge: Math.sqrt(r) };
}
export const organ = (p, b, q, v, k, speck, grain) =>
  p.organ === 'cone' ? flora.cone(q) : truthy(p.fruit) ? fruit(p, q, v, grain) : flora.flower(q, k, p, b, v, speck, grain);
const mix = (a, b, t) => add(a, mul(sub(b, a), t));
export function dye(p, b, q, v, k, section, t) {
  const color = mix(p.base, p.tip, t);
  if (section.dye != null) return section.dye;
  if (truthy(section.pollen)) return mix(p.organcolor, [1.0, 0.78, 0.35], 0.69);
  if (truthy(p.custom)) return p.organcolor;
  if (has(['brush', 'silk'], p.shape)) return mix(color, [1.0, 1.0, 1.0], (p.shape === 'silk' ? 0.75 : 0.27) * clamp(1 - 1.53 * q.f));
  if (p.shape === 'bloom') return flora.pigment(p, b, q, k, mix(color, [1.0, 1.0, 1.0], 0.06 + 0.26 * clamp(0.5 + Math.sin(v * 8) * 0.5)));
  return color;
}
export function scales(b, x, v, side, k) {
  const rows = b.rows ?? 7, phase = (v - (b.rise ?? 0.37) * x) * rows + side * 0.26;
  const row = Math.floor(phase + 0.5);
  const reach = (0.76 + 0.09 * Math.cos(row * 16 + k)) * (1 - 0.036 * row);
  const overlap = Math.abs(Math.sin((x * 16 + v * 19) * PI));
  const width = (0.34 + 0.088 * overlap) * clamp((reach - x) * 4);
  return { inside: (x < 0.095 * (1 - v * 0.64) && v < 0.97) || (row >= 1 && row <= rows - 2 && Math.abs(phase - row) < width),
    t: 0.0, vein: 0.44 * overlap + 0.32 * Math.exp(-Math.abs(phase - row) * 12) };
}
const dist = (x) => Math.abs(x - Math.floor(x + 0.5));
const tooth = (t, d) => 1 - d * (1 - (t - Math.floor(t)));
function palm(b, q) {
  const y = (q.f - 0.19) * 1.54, a = Math.atan2(q.signed, y);
  const half = ((b.fingers ?? 5) - 1) / 2, step = 1.26 / half;
  const ray = Math.max(-half, Math.min(half, Math.floor(a / step + 0.5))), delta = a - ray * step;
  const r = Math.sqrt(q.signed * q.signed + y * y), along = (r * Math.cos(delta)) / (1.18 - (0.288 * Math.abs(ray)) / half);
  const across = r * Math.abs(Math.sin(delta));
  const width = 0.18 * (b.fingerWidth ?? 1.0) * (2 / half) ** 0.65 * Math.sin(PI * clamp(along)) ** 0.89 * (0.86 + along * 0.22);
  return { inside: q.stem || (along > 0 && along < 1 && across < width),
    vein: Math.exp(-across * 94) + 0.36 * Math.exp(-Math.abs(Math.sin(26 * along - across * 15)) * 8) };
}
function lateral(b, i, t, d, side, k) {
  if (t >= 1 || d >= 0.69) return { inside: false, vein: 0.0 };
  if (b.pinnae > 0) {
    const cell = t * (b.pinnae + 0.42) - 0.72 * d - 0.27;
    const delta = dist(cell), fraction = d / (0.451 - 0.167 * t * t);
    const width = (0.35 + 0.042 * Math.sin(4 * cell + i + k)) * Math.sin(PI * clamp(fraction)) ** 0.53;
    return { inside: d < 0.048 || (cell > -0.48 && cell < b.pinnae - 0.5 && fraction < 1 && delta < width),
      vein: 0.71 * Math.exp(-d * 26) + 0.52 * Math.exp(-delta * 19) };
  }
  const width = (truthy(b.butterfly) ? 0.62 : 0.427) * Math.sin(PI * t) ** (truthy(b.butterfly) ? 0.37 : 0.68);
  return { inside: d < width * tooth(8 * t + 0.22 * k, b.tooth ?? 0.0),
    vein: 0.91 * Math.exp(-d * 31) + 0.37 * Math.exp(-Math.abs(Math.sin(22 * t - 6 * d + 0.3 * side)) * 9) };
}
function spray(b, x, y, side, k) {
  const n = b.pairs, stagger = b.stagger ?? 0.0, terminal = b.terminal !== false;
  const start = n === 1 ? 0.334 : 0.117;
  const end = n === 1 ? start : terminal ? 0.671 : 0.799;
  const step = n === 1 ? 0.45 : (end - start) / (n - 1);
  const along = (y - start - (b.rise ?? 0.145) * x - 0.023 * x * x - 0.011 * x * Math.sin(12 * y + k + 2.4 * side)) / step - stagger * side * 0.5;
  const i = Math.min(n - 1, Math.max(0.0, Math.floor(along + 0.5))), age = i / Math.max(1, n - 1);
  const reach = (0.936 - 0.257 * age * age) * (0.976 + 0.024 * Math.sin(4.8 * i + k + side));
  const axis = x < 0.024 && y > 0.003 && y < end + (terminal ? 0.15 : 0.023 + step * stagger * 0.5);
  const apex = clamp((y - end - 0.014) / (0.975 - end - 0.014));
  const width = (n === 1 ? 0.309 : 0.176) * Math.sin(PI * apex) ** 0.64 * (0.87 + 0.24 * apex);
  if (axis || (terminal && x < width * tooth(8 * apex, b.tooth ?? 0.0)))
    return { inside: true, vein: Math.exp(-x * 54) + 0.32 * Math.exp(-Math.abs(Math.sin(23 * apex - 13 * x)) * 9) };
  return lateral(b, i, x / reach, Math.abs(along - i), side, k);
}
function leaflet(b, x, y, side, k) {
  const n = b.pairs ?? 6, terminal = b.terminal !== false, pinnae = b.pinnae ?? 0;
  const limit = terminal ? 0.69 : 0.745;
  const start = n === 1 ? 0.37 : 0.13;
  const step = n === 1 ? 0.46 : (limit - start) / (n - 1);
  const row = (y - start - x * (n === 1 ? 0.28 : 0.141) - 0.015 * x * x) / step + 0.045 * side;
  const i = Math.min(n - 1, Math.max(0.0, Math.floor(row + 0.5))), d = Math.abs(row - i);
  const length = (0.91 - 0.28 * (i / Math.max(1, n - 1)) ** 2) * (0.96 + 0.037 * Math.sin(i * 29 + k + side));
  const t = clamp((x - 0.01) / length), secondary = t * pinnae + 0.14 * side;
  const width = (truthy(b.bifoliate) ? 0.66 : pinnae > 0 ? 0.45 : 0.42) * Math.sin(t * PI) ** (pinnae > 0 ? 0.34 : 0.61);
  const edge = pinnae > 0 ? 1 - 0.67 * Math.abs(Math.sin(PI * secondary)) ** 6 : 1.0;
  const first = n === 1 ? 0.48 : limit, tip = clamp((y - first) / (0.97 - first));
  const mid = terminal && x < (n === 1 ? 0.374 : 0.156) * Math.sin(tip * PI) ** 0.65;
  const stalk = x < 0.028 && y > 0 && y < (truthy(b.bifoliate) ? start + 0.02 : terminal ? 0.82 : limit + 0.026);
  return { inside: stalk || mid || (x < length && d < width * edge),
    vein: mid || stalk ? Math.exp(-x * 47) : 0.78 * Math.exp(-d * 24) + 0.35 * Math.exp(-Math.abs(Math.sin(PI * secondary + 3 * d)) * 8) };
}
export function sample(p, b, q, y, k) {
  const shape = has(['palmate', 'floss'], p.shape) || (truthy(b.fingers) && p.shape === 'bloom') ? palm(b, q)
    : truthy(b.blade) && truthy(b.pairs) ? spray(b, q.x, y, q.side, k) : leaflet(b, q.x, y, q.side, k);
  return { ...shape, t: 0.0 };
}

function lobes(b, f, x, side, k, arch, serration) {
  if (truthy(b.pointed)) {
    const wave = (f - 0.19 * x) * PI * (truthy(b.lobes) ? 2 * b.lobes : 8.6) + 0.43 * side + 0.2 * k;
    return (0.58 + (b.depth ?? 0.64) * 0.5 * (0.5 + 0.5 * Math.cos(wave)) ** 1.7 + 0.084 * Math.cos(3 * wave)) * arch ** 0.44;
  }
  const scallop = Math.cos((f - 0.115 * x) * PI * ((truthy(b.lobes) ? 2 * b.lobes : 9.4) + k * 0.59) + 0.53 * side + 0.18 * Math.sin(23 * f));
  const w = (0.75 + (b.depth ?? 0.288) * 0.5 * scallop - 0.037 * (2 * scallop * scallop - 1)) * arch ** 0.49 * (0.72 + 0.53 * f) + serration * 0.3;
  return truthy(b.waist) ? w * (0.82 + 0.27 * f - 0.54 * Math.exp(-((f - 0.49) ** 2) * 155)) : w;
}
export function silhouette(p, b, f, x, side, k, arch, speck, serration) {
  const blade = b.blade, form = b.form, teeth = b.teeth ?? 0;
  const fixed = blade != null ? blade_width(b, f, arch) : null;
  if (p.shape === 'oak') return lobes(b, f, x, side, k, arch, serration);
  if (has(['Coconut Palm', 'Cuban Royal Palm', 'Chilean Wine Palm'], blade)) {
    const wine = blade === 'Chilean Wine Palm', taper = wine ? 3.83 : blade === 'Cuban Royal Palm' ? 2.37 : 1.81;
    if (blade === 'Coconut Palm' && k % 2 === 1 && f > 0.983 - 0.138 * Math.exp(-x * 24)) return 0.0;
    return (wine ? 0.89 : 0.79) * (1 - f ** taper) ** 0.69 * (0.64 + 0.36 * (1 - (1 - f) ** 9));
  }
  if (fixed != null) return fixed;
  if (blade === 'Big Sagebrush') return f > 0.934 + 0.058 * Math.cos(7.5 * x + side * 0.22) ? 0.0 : 0.91 * arch ** 0.26 * (0.21 + 1.15 * f);
  if (form === 'fiddle') return arch ** 0.41 * (0.72 + 0.43 * f - 0.37 * Math.exp(-((f - 0.44) ** 2) * 48));
  if (form === 'spoon') return 0.95 * arch ** 0.42 * (0.25 + 1.6 * f * f);
  if (form === 'bilobed') return 0.92 * arch ** 0.33;
  if (form === 'mitten' || (form === 'mixed' && k % 2 === 1)) return arch ** 0.57 * (0.64 + 0.14 * f) +
    (side === (k === 3 ? -1 : 1) ? 0.38 * Math.exp(-((f - 0.45) ** 2) * 93) - 0.27 * Math.exp(-((f - 0.55) ** 2) * 137) : 0.0);
  if (form === 'mixed' && k === 2) return 0.61 * arch ** 0.56 + 0.38 * Math.exp(-((f - 0.46) ** 2) * 98) - 0.22 * Math.exp(-((f - 0.57) ** 2) * 111);
  if (form === 'lobed') {
    const dip = (0.5 + 0.5 * Math.cos((f - 0.175 * x - 0.031 * side) * PI * 2 * (b.lobes ?? 2) + 0.54 + 0.25 * Math.sin(18 * f + k))) ** 2.65;
    return 0.91 * arch ** 0.51 * (1 - (b.depth ?? 0.49) * dip);
  }
  if (form === 'rhombic') {
    const shoulder = 0.255 + 0.038 * side + 0.018 * k, u = f / shoulder;
    return 0.916 * (u < 1 ? (u * (2 - u)) ** 0.48 : ((1 - f) / (1 - shoulder)) ** 0.83);
  }
  if (p.shape === 'round' && form === 'notched') return 0.89 * arch ** 0.4 * (0.64 + 0.71 * f) + 0.022 * Math.sin(f * teeth * PI * 2 + k);
  if (p.shape === 'round') return 0.94 * arch ** 0.53 * (1.12 - 0.49 * f) + 0.023 * Math.sin(f * (teeth > 0 ? teeth : 18) * PI * 2 + k);
  if (form == null && has(['lance', 'wattle', 'frond'], p.shape)) return 0.9 * arch ** 0.63 * (0.99 + 0.18 * Math.sin(f * PI * 2)) + serration * 0.26;
  if (form == null) return 0.87 * arch ** 0.74 * (1.28 - 0.56 * f) + serration;
  const toothed = teeth > 0 && p.margin === 'native' ? 0.026 * Math.cos(f * PI * 2 * teeth + 0.44 * side + k) +
    0.012 * Math.cos(f * PI * 4 * teeth + k) : 0.0;
  return Math.min(0.94 - (b.bend ?? 0.0) * arch, form_width(form, f, side, k, arch, teeth) + toothed + 0.004 * (speck - 0.5));
}

// Fan, paddle, pleated, fern and succulent blades are not part of this port.
export function exotic(p) {
  throw new Error('Plant2 ' + p.shape + ' leaf masks are not ported');
}
// The scale mask replaces alpha and veins, retaining the underlying
// blade's gradient and outline for edge colour even in transparent texels.
export function sword(p, b, f, arch, serration) {
  const edge = b.blade === 'Monkey Puzzle' ? 0.91 * (1 - f) ** 0.79 * (0.74 + 1.69 * f)
    : b.blade === "Dragon's Blood Tree" ? 0.831 * (1 - f ** 2.6) ** 0.64
    : b.blade === 'Joshua Tree' ? 0.899 * (1 - f) ** 0.71 * (0.98 + 0.66 * f)
    : b.blade === 'Cabbage Tree' ? 0.87 * (1 - f ** 2.2) ** 0.51 * (0.67 + 0.37 * arch)
    : p.shape === 'sword' ? 0.82 * (1 - f) ** (b.form === 'strap' ? 0.34 : 0.63)
    : 0.91 * (1 - f) * (1 + f * 0.54) * (truthy(b.scales) ? 1.0 : 0.67 + 0.038 * (b.ribs ?? 8) + 0.18 * arch);
  return edge + (b.teeth > 0 ? 0.54 * serration : 0.0);
}
// Juniper fans and needle sprays are not part of this port.
export function needles() {
  throw new Error('Plant2 needle masks are not ported');
}
