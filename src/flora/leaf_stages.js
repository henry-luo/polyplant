// Port of flora/leaf_stages.ls. Share a handful of blade surfaces
// across the plant. Older nodes are closer to the ground on an upright stem
// and farther out in a basal rosette.
import * as bloom from './bloom_stage.js';
import * as organic from './variation.js';
import * as g from './geometry.js';
import { add, sub, mul, max, min } from '../lambda/core.js';

export const CONTROLS = [
  ['leafVariation', 'Size variation (%)', 0, 100, 10],
  ['leafColor', 'Leaf colour (%)', 0, 100, 10],
  ['leafAge', 'Leaf ageing (%)', 0, 100, 10],
];
export const DEFAULTS = { leafVariation: 75, leafColor: 80, leafAge: 80 };
export const NAMES = ['leaf0', 'leaf1', 'leaf-young', 'leaf-aging'];
export function phase(k, f) {
  const rank = f + 0.16 * (g.random(k + 414) - 0.5);
  return rank < 0.12 ? 3 : rank > 0.78 ? 2 : g.random(k + 230) < 0.47 ? 1 : 0;
}
export function scale(s, k, stage) {
  const factor = stage === 2 ? -0.32 : stage === 3 ? 0.06 : 0.0;
  return (1.0 + s.leafVariation * 0.005 * (g.random(k + 839) - 0.5)) * (1.0 + factor * s.leafAge * 0.01);
}
// Emerging blades fold lengthwise. Older blades sag and dry first at the margins.
export function point(s, stage, t, d, width, length, pos, rgb) {
  const age = s.leafAge * 0.01;
  const young = stage === 2;
  const old = stage === 3;
  const edge = 0.49 * t * t + 0.37 * d ** 4.0 + 0.14 * Math.sin(27 * t + 14 * d);
  const stain = old ? max(0.0, min(1.0, (edge - 0.32) * 2.6)) : 0.0;
  const lift = young ? 0.24 * width * d * d * Math.sin(Math.PI * t) + 0.11 * length * t * t
    : old ? -0.087 * length * t * t + width * 0.055 * stain * Math.sin(23 * t) : 0.0;
  const tone = young ? [0.65, 0.81, 0.24] : old ? add([0.78, 0.65, 0.16], mul([-0.27, -0.37, -0.08], stain)) : stage === 1 ? [0.07, 0.24, 0.16] : rgb;
  const strength = old ? (0.42 + 0.44 * stain) * age : young ? 0.59 * age : 0.32;
  const k = organic.key(s) + stage * 79;
  const phase = Math.sin(k);
  const free = t * t * d;
  const notch = old && phase * pos[0] > 0 ? organic.spot((t - 0.61 - 0.18 * phase) * 13) * d ** 5.0 * s.imperfections * 0.003 : 0.0;
  const lean = width * t * t * phase * s.asymmetry * 0.00052;
  const curl = free * width * (s.irregularity * 0.00017 * Math.sin(19 * t + k) + phase * s.deformation * 0.00038);
  const x = pos[0] * (1.0 - (young ? 0.26 * age : 0.0) - notch + s.shapeVariation * 0.0007 * t * phase);
  const color = add(rgb, mul(sub(tone, rgb), s.leafColor * 0.01 * strength));
  const dry = old ? s.weathering * 0.004 * stain * d + notch : 0.0;
  const c = add(color, mul(sub([0.52, 0.31, 0.14], color), dry));
  const y = pos[1] + age * lift + curl;
  const wilt = bloom.season(s) * (old ? 1.0 : young ? 0.68 : stage === 1 ? 0.81 : 0.94);
  if (wilt === 0) return g.vertex([x + lean, y, pos[2]], c);
  // Roll each margin about the rib, twist the narrowing lamina, and
  // spend forward reach on the hanging tip. No offset at the petiole.
  const fold = wilt * t;
  const twist = fold * (1.36 * phase + 0.48 * Math.sin(k + 6 * t));
  const crinkle = Math.sin(27 * t + 5 * d + k) + 0.38 * Math.sin(45 * t - 7 * d);
  const side = (x + lean) * (1 - fold * (0.42 + 0.24 * d));
  const roll = width * fold * (0.21 * d * d + 0.038 * crinkle * d);
  const sag = length * t * fold * (0.40 + 0.064 * phase + 0.086 * Math.sin(6 * t));
  const pt = [side * Math.cos(twist) - roll * Math.sin(twist) + width * fold * 0.115 * Math.sin(7 * t + k),
    y - sag + side * Math.sin(twist) + roll * Math.cos(twist), pos[2] - length * fold * t * t * (0.47 + 0.124 * phase)];
  const scorch = min(1.0, max(0.0, edge + 0.29 * d * d + 0.14 * crinkle));
  const straw = add(add([0.61, 0.49, 0.16], mul([0.12, 0.045, 0.018], phase)), mul([-0.31, -0.32, -0.098], scorch));
  const dried = mul(straw, 0.71 + 0.51 * c[1] + 0.087 * crinkle);
  return g.vertex(pt, add(c, mul(sub(dried, c), wilt)));
}
