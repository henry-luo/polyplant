// Port of plant2/stubs.ls: TreeGen dead-stub-settings.js and the last
// pass of grow.js. Independent draws keep every crown attachment stable
// while editing stubs.
import * as axis from './axes.js';
import * as rng from '../botany/random.js';
import * as m from '../botany/mesh.js';
import { add, mul, raise, error } from '../lambda/core.js';

const DEFAULTS = { amount: 0.5, low: 0.0, high: 1.0, scale: 0.5 };
function value(k, v) {
  if (DEFAULTS[k] == null || typeof v !== 'number') raise(error('Invalid dead stub ' + k));
  return k === 'scale' ? Math.min(3.0, Math.max(0.25, v)) : Math.min(1.0, Math.max(0.0, v));
}
export function settings(input_value) {
  if (input_value === true) return DEFAULTS;
  if (input_value == null || typeof input_value !== 'object' || Array.isArray(input_value)) raise(error('Invalid dead stub settings'));
  const options = Object.fromEntries(Object.entries(input_value).map(([k, v]) => [k, value(String(k), v)]));
  const spec = { ...DEFAULTS, ...options };
  return spec.low > spec.high ? { ...spec, low: spec.high, high: spec.low } : spec;
}
function stub(p, trunk, s, offset, acc, i) {
  const seed = s.seed;
  const z = acc.cursor, k = acc.axisCursor;
  const t = s.lo + (s.hi - s.lo) * ((i + 0.15 + 0.7 * rng.draw(seed, z)) / s.n);
  const a = offset + i * 2.39996 + 1.1 * rng.draw(seed, z + 1);
  const size = s.scale * (0.7 + 0.6 * rng.draw(seed, z + 2));
  const reach = p.height * p.spread * size * (0.035 + 0.22 * rng.draw(seed, z + 3) ** 1.35) * (1 - 0.22 * t);
  const pitch = rng.signed(seed, z + 4), tilt = rng.draw(seed, z + 6);
  const delta = m.radial(a, reach * (0.72 + 0.45 * rng.draw(seed, z + 5)),
    reach * (pitch < -0.25 ? -0.55 - 0.55 * tilt : pitch < 0.35 ? -0.12 + 0.35 * tilt : 0.25 + 0.7 * tilt));
  const want = p.radius * size * (0.12 + 0.26 * (1 - t)) * (0.55 + 0.55 * rng.draw(seed, z + 7));
  const r = Math.min(want, (axis.taper(p.radius, t, 0, 0.027) * 0.9) / 1.28);
  const b = axis.limb(p, k, axis.at(trunk.axis, t), delta, r, 5, 6, 1, -0.08 + 0.22 * rng.draw(seed, z + 8), 0.45 + 0.2 * rng.draw(seed, z + 9));
  const n = rng.draw(seed, z + 10) < 0.72 ? 1 + Math.trunc(Math.floor(rng.draw(seed, z + 11) * 2)) : 0;
  const shards = Array.from({ length: n }, (_, j) => {
    const c = z + 12 + j * 6;
    const step = add(mul(m.unit(delta), r * (0.55 + 1.8 * rng.draw(seed, c))),
      m.radial(a + j * 1.7 + rng.draw(seed, c + 1), r * (0.25 + 0.45 * rng.draw(seed, c + 2)), r * rng.signed(seed, c + 3)));
    const f = 0.88 + 0.1 * rng.draw(seed, c + 4);
    const q = axis.limb(p, k + 16 + j * 10, axis.at(b.axis, f), step, r * (0.18 + 0.12 * rng.draw(seed, c + 5)), 3, 4, 2, 0.0, 0.45);
    return { ...q, fraction: f, back: j + 1, stub: true };
  });
  return { cursor: z + (n === 0 ? 11 : 12 + n * 6), axisCursor: k + 16 + n * 10, items: [...acc.items, { ...b, fraction: t, stub: true }, ...shards] };
}
export function grow(p, trunk, offset) {
  const s = p.deadStubs;
  if (s == null || s.amount <= 0.001 || p.branchSketch?.trunk != null) return [];
  const lo = Math.max(0.03, s.low * 0.98);
  const n = Math.trunc(Math.floor(2 + s.amount * 30 + 0.5));
  const params = { seed: p.seed + 7919, lo, hi: Math.max(lo + 0.01, Math.min(0.98, s.high * 0.98)), n, scale: s.scale };
  const spec = { ...p, seed: p.seed + 7927 };
  let result = { cursor: 0, axisCursor: 0, items: [] };
  for (let i = 0; i <= n - 1; i++) result = stub(spec, trunk, params, offset, result, i);
  return result.items;
}
