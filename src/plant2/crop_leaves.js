// Port of plant2/crop_leaves.ls: leaf surfaces from TreeGen
// crop-surfaces.js. The phase and colour consume two draws in broad(),
// independent of leaf tessellation.
import * as m from '../botany/mesh.js';
import * as s from '../botany/patch.js';
import * as rng from '../botany/random.js';
import * as v from '../lambda/scene/camera.js';
import { add, mul, or } from '../lambda/core.js';

const PALE = m.linear('#dbed92');
const RED = m.linear('#ae1934');
function palmate(p, base, d, size, width, rise, arch, col, style, phase) {
  const side = m.unit(v.cross(d, m.UP));
  const melon = style === 'melon';
  const cols = melon ? (p.detail === 'closeup' ? 120 : 80) : 50;
  const rows = melon && p.detail === 'closeup' ? 13 : 9;
  const depth = melon ? 0.54 : style === 'squash' ? 0.35 : 0.19;
  const points = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const t = (j + 0.01) / (rows + 0.01), x = (i / cols) * 2 - 1;
    const a = x * (melon ? 2.43 : 2.65), wave = 0.5 + 0.5 * Math.cos(x * 5 * Math.PI);
    const cuts = melon ? 1 - 0.22 * Math.sin(x * 12.5 * Math.PI) ** 4 * (0.95 - 0.34 * wave) + 0.04 * Math.sin(9 * a + phase) : 1.0;
    const edge = cuts * (1 - depth * (1 - wave) ** 2.26) * (1 - 0.52 * x * x) * (0.977 + 0.023 * Math.cos(a * 41 + phase));
    const reach = edge * t, roll = 0.113 * Math.sin(phase + t * 2) * Math.sin(a);
    const pos = add(add(add(base, mul(d, Math.cos(a) * size * reach)), mul(side, Math.sin(a) * width * reach * 1.26)), mul(m.UP,
      rise * reach + arch * 3.4 * reach * (1 - reach) + width * reach * (roll - 0.095 * wave + 0.041 * Math.sin(17 * a + phase))));
    const c = s.mix(mul(col, 0.67 + 0.39 * t + 0.046 * wave), PALE, wave ** 14 * (melon ? 0.064 : 0.21 - 0.114 * t));
    points.push(s.vertex(p, pos, c, 0, (x + 1) * 0.5, t));
  }
  return m.surface(points, rows, cols);
}
function lamina(p, base, d, size, width, rise, arch, col, style, phase) {
  const side = m.unit(v.cross(d, m.UP));
  const lettuce = style === 'lettuce', cabbage = style === 'cabbage', berry = style === 'berry', beet = style === 'beet';
  const crinkle = lettuce ? 0.24 : beet ? 0.125 : cabbage ? 0.072 : 0.052;
  const teeth = berry ? 0.112 : lettuce ? 0.09 : style === 'tomato' ? 0.14 : style === 'eggplant' ? 0.071 : 0.018;
  const ragged = ['tomato', 'eggplant'].includes(style);
  const rows = lettuce || cabbage ? 23 : berry ? 24 : ragged ? 14 : 10;
  const cols = lettuce || cabbage ? 12 : beet || berry ? 8 : 6;
  const serrations = ragged ? 4 : berry ? 10 : 7;
  const bulbous = lettuce || cabbage || berry;
  const tip = berry ? 0.48 : bulbous ? 0.37 : 0.69;
  const points = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const edge = 0.012 + Math.max(0.0, Math.sin(t * Math.PI)) ** tip * (1 + (t - 0.5) * (bulbous ? 0.46 : -0.17));
    const mid = s.at(base, d, size * t, rise * t + arch * 4 * t * (1 - t));
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, x = 2 * u - 1, a = Math.abs(x);
      const lobe = Math.sin(Math.PI * serrations * t + 0.25 * x) ** 2, span = edge * width * (1 - a * a * lobe * teeth);
      const vein = Math.cos(Math.PI * 2 * (t * (berry ? 8 : 5) - a * 1.64 + x * 0.18));
      const drift = lettuce ? crinkle * width * Math.sin(22 * x + t * 11 + phase) * t ** 5 : 0.0;
      const roll = Math.sin(phase + t * 3) * 0.23;
      const pos = add(add(add(add(mid, mul(side, x * span)), mul(d, drift)),
        mul(m.UP, span * ((cabbage ? 0.28 : lettuce ? 0.25 : 0.13) * x * x + roll * x + 0.034 * vein * a))),
        mul(m.UP, crinkle * width * (Math.sin(32 * t + phase + 6 * x) + 0.52 * Math.cos(39 * x + t * 16)) * a * a * edge));
      const c = mul(col, (0.68 + 0.44 * t) * (0.96 + vein * 0.048 + Math.sin(17 * t + phase + 7 * x) * 0.033));
      const rib = Math.exp(-a * 23) * (1 - t * 0.84);
      const tint = s.mix(c, beet ? RED : PALE, rib * (beet ? 0.94 : 0.29) + Math.max(0.0, vein) ** 12 * a * (beet ? 0.33 : 0.065));
      points.push(s.vertex(p, pos, tint, 0, u, t));
    }
  }
  return m.surface(points, rows, cols);
}
export function broad(p, k, base, d, size, width, rise, arch, style, col = null) {
  const phase = rng.draw(p.seed, k + 1) * 2 * Math.PI;
  const tint = mul(or(col, p.green), s.vary(p, k, 0.32));
  return ['squash', 'melon', 'cucumber'].includes(style)
    ? palmate(p, base, d, size, width, rise, arch, tint, style, phase)
    : lamina(p, base, d, size, width, rise, arch, tint, style, phase);
}
export function wrap(p, phase, r, reach, col) {
  const points = [];
  for (let j = 0; j <= 14; j++) for (let i = 0; i <= 16; i++) {
    const t = j / 14, x = (i - 8) / 8;
    const lat = -0.86 + t * (2.29 + reach - 0.68 * x * x + 0.035 * Math.cos(x * 11 + phase));
    const a = phase + x * (1.04 + 0.25 * t) + 0.4 * t;
    const pos = add(mul(s.radial(a), r * Math.cos(lat)), mul(m.UP, 0.485 + r * Math.sin(lat)));
    const tint = s.mix(mul(col, 0.83 + 0.24 * t), PALE, 0.39 * Math.exp(-Math.abs(x) * 13));
    points.push(s.vertex(p, pos, tint, 0, i / 16, t));
  }
  return m.surface(points, 14, 16);
}
