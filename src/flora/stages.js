// Port of flora/stages.ls. The apex stays in focus. Rank the other
// stems by a seeded permutation so even a small clump has distinct stages.
// Reuse meshes across like stages.
import * as g from './geometry.js';
import * as bloom from './bloom_stage.js';
import * as p from './petals.js';
import { max, mul } from '../lambda/core.js';

export const NAMES = ['open', 'half', 'bud', 'fading', 'alternate', 'withered'];
const ORDER = ['half', 'bud', 'fading', 'alternate', 'open', 'half', 'alternate', 'open', 'bud', 'fading', 'alternate'];
export function stage(seed, i, n) {
  const k = seed * 137 + n * 11;
  let rank = 0;
  for (let j = 1; j <= max(1, n - 1); j++) if (g.random(k + j) < g.random(k + i)) rank += 1;
  return i === 0 ? 'open' : ORDER[rank] ?? null;
}
export function tag(phase, parts, s) {
  const wilt = bloom.depth(s, phase);
  if (phase === 'open') return parts;
  return parts.map((raw) => {
    const part = wilt > 0 ? bloom.dry(raw, wilt) : raw;
    return { ...part, kind: part.kind === phase ? phase : part.kind + '-' + phase };
  });
}

export function profile(sp, s, phase) {
  const k = s.seed + 137 * NAMES.indexOf(phase);
  const half = phase === 'half', old = ['fading', 'withered'].includes(phase);
  const shift = phase === 'open' ? 0.0 : phase === 'alternate' ? 0.95 : old ? 0.27 : 0.62;
  const tint = shift * (0.74 + 0.26 * g.random(k + 13)) * s.color * 0.01;
  const tip = p.mix(sp.tip, sp.alt, tint);
  const base = p.mix(sp.base, sp.alt, tint * 0.29);
  const wilt = bloom.depth(s, phase);
  const aperture = s.opening * 0.01 * (wilt > 0 ? 1.0 - 0.39 * wilt : half ? 0.33 + 0.14 * g.random(k) : 1.0);
  return {
    ...sp, variation: s, key: k, stage: phase, opening: aperture, old, wilt,
    tip: old && (bloom.ENABLED || s.woody === true) ? p.mix(tip, [1.0, 0.94, 0.87], 0.12 * wilt) : old ? p.mix(tip, [0.91, 0.77, 0.64], 0.29) : tip,
    base: old && !bloom.ENABLED && s.woody !== true ? p.mix(base, [0.55, 0.36, 0.17], 0.29) : base,
  };
}

// Overlapping curved scales. The outer green bracts enclose a furled corolla.
function scale_point(sp, outer, u, v) {
  const long = ['lily', 'lily-raceme', 'calla', 'tulip', 'iris', 'crocus', 'hibiscus', 'petunia'].includes(sp.id);
  const disc = ['daisy', 'sunflower', 'coneflower', 'zinnia', 'chrysanthemum', 'dahlia'].includes(sp.id);
  const t = u * (outer ? (disc ? 0.88 : 0.68) : 1.0);
  const arc = max(0.0, Math.sin(Math.PI * t));
  const h = long ? 55.0 : disc ? 25.0 : 34.0;
  const w = long ? 9.5 : disc ? 18.5 : 15.5;
  // Leave a narrow tip so the last row has a well-defined surface normal.
  const a = v * (outer ? 0.54 : 0.83) * (1.0 - 0.98 * u ** 5.0) + t * (outer ? 0.16 : 1.1);
  const r = 0.4 + w * arc ** (long ? 0.76 : 0.47) * (1.0 + 0.058 * v) + (outer ? 0.94 + 1.95 * u ** 8.0 : 0.0);
  const col = outer ? p.mix([0.16, 0.28, 0.064], [0.48, 0.61, 0.16], u) : p.mix(sp.base, sp.tip, t);
  return g.vertex(g.radial(a, r, t * h + 0.55 * v * arc), mul(col, 0.92 - 0.12 * v * v + 0.037 * Math.cos(v * 15.0)));
}
export const bud = (sp) => [false, true].map((outer) => {
  const n = outer ? 8 : 5;
  const points = [];
  for (let i = 0; i <= 16; i++) for (let j = 0; j <= 10; j++) points.push(scale_point(sp, outer, i / 16.0, j / 5.0 - 1.0));
  const poses = [];
  for (let i = 0; i <= n - 1; i++) poses.push(g.pose(p.ZERO, (i * g.TAU) / n, 0.0, 1.0, 0.96 + 0.065 * g.random(sp.key + i), 1.0));
  return p.group(outer ? 'bract' : 'bud', g.grid(16, 10, false, points), poses);
});
