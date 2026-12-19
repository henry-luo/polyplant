// Port of home_flora/bloom_stage.ls. A single clock per flowering site.
// Order sites once, before splitting a flower into petal instances. Neither
// mesh reduction nor colour edits reroll it.
import * as seeds from '../botany/seed_profiles.js';
import * as life from '../botany/reproduction.js';
import * as g from './geometry.js';
import { add, sub, mul, sum, max, min, idiv, truthy, startsWith } from '../lambda/core.js';

// PolyPlant always runs the Flora v2 pipeline (FLORA_V2=1 in PolyWorld).
export const ENABLED = true;
export const PROFILES = [['Budding', 20], ['Full bloom', 100], ['Fruit', 150], ['Ripe', 200], ['Withering', 250]];
export const value = (plant) => (plant.bloomStage == null
  ? ((typeof plant.id === 'string' && seeds.find(plant.id) != null) || ['winterberry', 'hypericum', 'seeded-eucalyptus'].includes(plant.id) ? 200 : 100)
  : Math.trunc(max(0, min(300, plant.bloomStage))));
export const setting = (options) => (options.bloomStage != null ? { bloomStage: value(options) } : {});

// Lambda's `order by`: ascending and stable.
const sortBy = (list, key) => list.map((x, i) => [key(x, i), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((e) => e[2]);

function priority(phase, i, rising) {
  if (rising && i === 0 && phase === 'open') return -1;
  if (phase === 'fading') return 0;
  if (phase === 'alternate') return 1;
  if (phase === 'open') return i === 0 ? 5 : 2;
  return phase === 'half' ? 3 : 4;
}
// Buds and half-open flowers share a single allowance. Round down so
// at least four in five sites are fully open, even on a small plant.
export const late_limit = (n) => idiv(n, 5);
// The same seeded subset stays late on both sides of the peak.
function full(s, phases, n) {
  const limit = late_limit(n);
  // When only one site can stay late, finish opening a half-bloom
  // before promoting an unopened bud.
  const late = sortBy(phases.flatMap((phase, i) => (phase === 'bud' || phase === 'half' ? [[phase, i]] : [])),
    ([phase, i]) => (limit === 1 && phase === 'half' ? 1.0 : 0.0) + g.random(s.seed + 17 * i)).map((e) => e[1]);
  const keep = new Set(late.filter((i, j) => j < limit));
  return phases.map((phase, i) => (phase === 'fading' || ((phase === 'bud' || phase === 'half') && !keep.has(i)) ? 'open' : phase));
}
export function sequence(s, phases) {
  const t = s.bloomStage;
  const n = phases.length;
  const peak = t == null || n === 0 ? phases : full(s, phases, n);
  if (t == null || n === 0) return phases;
  if (life.bearing(s) || (truthy(s.seedHead) && t > 100 && life.fertile(s.sex || 'bisexual'))) {
    return peak.map((phase, i) => {
      const lag = phase === 'bud' ? 18 : phase === 'half' ? 11 : 0;
      return t > 100 + lag + Math.trunc(12 * g.random(s.seed + 47 * i)) ? 'fruit' : t > 100 + lag ? 'fading' : phase;
    });
  }
  if (s.sex === 'male' && t > 100) return peak.map(() => (t < 119 ? 'fading' : 'withered'));
  if (t >= 100 && t <= 200) return peak;
  if (t === 0 || t === 300) return phases.map(() => (t === 0 ? 'bud' : 'withered'));
  const rising = t < 100;
  const f = rising ? t * 0.01 : (t - 200) * 0.01;
  const count = Math.trunc(Math.floor(n * f + 0.5));
  const spent = Math.trunc(Math.floor(n * f * f + 0.5));
  const order = sortBy(phases.map((phase, i) => i),
    (i) => priority(phases[i] === 'fading' ? phases[i] : peak[i], i, rising) + g.random(s.seed * 137 + 71 * i));
  const ranks = new Map(order.map((i, rank) => [i, rank]));
  return peak.map((phase, i) => {
    const rank = ranks.get(i);
    if (rising) return rank < count ? phase : rank < n * f && phase !== 'bud' ? 'half' : 'bud';
    return rank < spent ? 'withered' : rank < count ? 'fading' : phase;
  });
}
export function sites(s, items) {
  const phases = sequence(s, items.map((q) => q.phase));
  return items.map((q, i) => ({ ...q, phase: phases[i] }));
}

// The whole plant loses water gradually. Flowers on it age in cohorts,
// so the earliest heads are already dry beside still-open neighbours.
export const season = (s) => (s.bloomStage == null || s.bloomStage <= 200 ? 0.0 : (s.bloomStage - 200) * 0.01);
export function depth(s, phase) {
  if (!ENABLED && s.woody !== true && s.bloomStage == null) return 0.0;
  if (phase === 'fruit') return 0.45 * season(s);
  if (phase === 'withered') return season(s) === 0 ? 1.0 : 0.43 + 0.57 * season(s);
  return phase === 'fading' && s.bloomStage != null ? 0.12 + 0.51 * season(s) : 0.0;
}

// Pale petals turn to parchment. Red and violet petals retain wine-coloured
// centres as pigment concentrates in the drying folds.
export function faded(c, wilt, edge) {
  const light = sum(mul(c, [0.28, 0.56, 0.16]));
  const paper = add([0.49, 0.31, 0.14], mul([0.46, 0.52, 0.49], light));
  const wine = add(mul(c, [0.45, 0.38, 0.48]), [0.19, 0.074, 0.059]);
  const core = add(wine, mul(sub(paper, wine), min(1.0, max(0.0, (light - 0.32) * 2.1))));
  const f = add(c, mul(sub(core, c), 0.82 * wilt));
  const ochre = add([0.34, 0.164, 0.057], mul([0.32, 0.245, 0.13], light));
  return add(f, mul(sub(ochre, f), edge * wilt));
}

// Work in petal coordinates, keeping the claw fixed. Flat rays fold
// toward the stamens, nested tiers crumple inwards, and trumpets pleat.
function dry_point(m, i, t, d, span, wilt, closed) {
  const p = m.positions.slice(i, i + 3);
  const c = m.colors.slice(i, i + 3);
  const wave = Math.sin(d * Math.PI * 5 + 7 * t) + 0.5 * Math.sin(Math.PI * 9 * d - 6 * t);
  const rim = t * t;
  const edge = closed ? 0.0 : d * d;
  const crease = 0.039 * wave + 0.095 * edge;
  const shrink = wilt * t;
  const r = 1 - shrink * (0.32 + 0.19 * t - 0.054 * wave);
  const x = p[0] * (r - 0.17 * shrink);
  const z = p[2] * r;
  const y = p[1] * (1 - 0.18 * shrink) + span * shrink * (crease + 0.27 * t - 0.12 * t ** 5);
  // A single radial field across the windings keeps neighbouring rose
  // petals nested even as the guard petals roll and the cup shrinks.
  const scale = 1 - wilt * (0.35 - 0.062 * Math.cos(0.54 * p[1]));
  let pos;
  if (m.bladeRows != null) {
    pos = [x + 0.075 * shrink * t * Math.sin(6 * t), p[1] * (1 - 0.89 * shrink) + shrink * (0.85 * t + crease - 0.39 * t ** 5), z];
  } else if (m.layerRows != null) {
    const ripple = Math.sin(0.43 * p[0] + 0.76 * p[1] - 0.32 * p[2]);
    const kink = span * shrink * t * (0.085 * ripple + 0.051 * wave);
    pos = [x + 0.53 * kink, y + kink, z + 0.74 * kink];
  } else if (closed) pos = [p[0] * r, y, z];
  else pos = [scale * p[0], p[1] * (1 - 0.06 * wilt) - 0.001 * wilt * (p[0] * p[0] + p[2] * p[2]), scale * p[2]];
  const stain = max(0.0, min(0.93, rim * (0.21 + 0.23 * wave + 0.54 * rim) + 0.39 * t * edge * edge));
  return g.vertex(pos, faded(c, wilt, stain));
}
export function dry(part, wilt) {
  const m = part.mesh;
  const patch = m.patches?.[0];
  const petal = startsWith(part.kind, 'flower') || part.kind === 'bell';
  const curled = startsWith(part.kind, 'flower-tepal');
  if (wilt === 0 || curled) return part;
  if (petal && (m.patches || []).length === 1 && patch[0] > 2 && patch[2] !== 2) {
    const rows = patch[0], cols = patch[1], closed = patch[2] === 1;
    const width = closed ? cols : cols + 1;
    const span = max(max(m.positions), -min(m.positions));
    const points = [];
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= width - 1; j++)
      points.push(dry_point(m, 3 * (i * width + j), i / rows, 2 * j / cols - 1, span, wilt, closed));
    const sheet = g.grid(rows, cols, closed, points);
    return { ...part, mesh: { ...m, ...sheet } };
  }
  // Keep composite flowers together about their insertion. Dry the
  // anthers, pollen and calyx without moving them off the filaments.
  const c = m.colors;
  const colors = [];
  for (let j = 0; j <= idiv(c.length, 3) - 1; j++) {
    const a = c.slice(3 * j, 3 * j + 3);
    colors.push(...(petal ? faded(a, wilt, 0.32) : add(a, mul(sub(add([0.33, 0.192, 0.062], mul(a, 0.19)), a), 0.88 * wilt))));
  }
  const r = 1.0 - 0.41 * wilt;
  return {
    ...part, mesh: { ...m, colors },
    matrices: !petal ? part.matrices : part.matrices.map((q) => [...mul(q.slice(0, 4), r), ...q.slice(4, 8), ...mul(q.slice(8, 12), r), ...q.slice(12, 16)]),
  };
}
