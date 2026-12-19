// Port of home_flora/papaya.ls. Papaya flowers and fruit grow along +Y from
// the same calyx.
import * as g from './geometry.js';
import * as b from './florist_bloom.js';
import * as p from './petals.js';
import * as life from '../botany/reproduction.js';
import { add, mul, max, min } from '../lambda/core.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const CREAM = [0.995, 0.973, 0.866];
const GOLD = [0.98, 0.66, 0.096];
const GREEN = [0.38, 0.54, 0.136];
const BROWN = [0.37, 0.205, 0.071];
const STEP = g.TAU / 5;

function calyx(r, c) {
  return [b.oval(p.ZERO, 0.88 * r, 0.47 * r, c, 9),
    ...[0, 1, 2, 3, 4].map((i) => b.blade(p.ZERO, (i + 0.5) * STEP, r * 1.45, r * 0.94, 0.41, 0.24, mul(c, 0.74), mul(c, 1.23), 0.74, 0.35, 7))];
}

// A petal cups the ovary in bud, then turns and reflexes at the rim.
// The short male lobes open above the mouth of the long corolla tube.
function petal(male, i, t) {
  const a = i * STEP;
  const length = (male ? 13.2 : 42.0) * (1 + 0.054 * sin(i * 13));
  const base = male ? 2.65 : 4.1;
  const tube = male ? 21.0 : 1.8;
  const openStage = max(0.0, (t - 0.17) / 0.83);
  const opening = openStage * openStage * (3 - 2 * openStage);
  const reach = male ? 0.92 : 0.74 + 0.07 * sin(a * 2);
  const width = male ? 2.82 : 10.7;
  const points = [];
  for (let j = 0; j <= 16; j++)
    for (let l = -6; l <= 6; l++) {
      const u = j / 16, v = l / 6;
      const arc = max(0.0, sin(PI * u)), twist = a + (male ? 0.53 : 0.39) * u + 0.18 * sin(u * 3);
      const envelope = (0.004 + arc ** 0.615) * (0.91 + 0.19 * u);
      const w = width * (0.41 * (1 - u) ** 3 + envelope) * (1 - 0.35 * (1 - opening) * u ** 3);
      const bud = base * (1 - u) + width * (male ? 0.91 : 0.78) * arc ** 0.88;
      const r = bud * (1 - opening) + opening * (base + length * reach * u * (0.97 + 0.03 * u) + 0.23 * width * arc);
      const lift = male ? 0.53 * u - 1.18 * u * u : 1.19 * u - 0.58 * u * u - 0.21 * u ** 5 + 0.056 * u * sin(3 * a);
      const y = tube + length * ((1 - opening) * u + opening * lift);
      const curl = w * (0.25 * v * v + 0.21 * v * (0.5 + u) + 0.051 * sin(8 * u + a) * v ** 3);
      const pleat = cos(11 * v + u + a), cream = p.mix(CREAM, [1.0, 0.842, 0.38], (1 - u) ** 3);
      const hue = p.mix([0.67, 0.754, 0.32], cream, 0.52 + 0.46 * opening + 0.02 * pleat);
      points.push(g.vertex(add(g.radial(twist, r - curl * (1 - opening * u), y + curl * opening), g.radial(twist + 1.5708, w * v, 0)),
        mul(hue, 0.83 + 0.121 * arc + 0.049 * u + 0.017 * pleat - 0.069 * v * v)));
    }
  return g.grid(16, 12, false, points);
}
function stamens() {
  const points = [];
  for (let i = 0; i <= 10; i++)
    for (let j = 0; j <= 17; j++) {
      const t = i / 10, a = -g.TAU * j / 18;
      const r = 1.74 + 0.42 * t + 1.01 * t ** 6 + 0.18 * cos(a * 5);
      points.push(g.vertex(g.radial(a, r, 21 * t), p.mix(GREEN, CREAM, t ** 0.56)));
    }
  const tube = g.grid(10, 18, true, points);
  return [tube, b.oval([0, 18.2, 0], 2.52, 1.32, [0.89, 0.63, 0.117], 10),
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((i) => {
      const a = i * STEP * 0.5, top = g.radial(a, 1.48 + 0.74 * (i % 2), 21.5 + 1.56 * (i % 2));
      return [g.stalk([g.radial(a, 1.1, 18.7), top], [0.37, 0.23], 5, CREAM, GOLD), b.oval(top, 0.52, 1.19, GOLD, 8)];
    })];
}
function pistil() {
  const points = [];
  for (let j = 0; j <= 16; j++)
    for (let i = 0; i <= 23; i++) {
      const t = j / 16, a = -g.TAU * i / 24;
      const r = (0.07 + sin(PI * t) ** 0.59) * (8.58 - 2.5 * t) * (1 - 0.055 * cos(5 * a));
      points.push(g.vertex(g.radial(a, r, 22 * t), p.mix(GREEN, [0.86, 0.875, 0.27], 0.22 + 0.64 * t)));
    }
  const ovary = g.grid(16, 24, true, points);
  // Five crinkled, flattened stigma branches spread from a short style.
  const lobes = [0, 1, 2, 3, 4].map((i) => {
    const a = i * STEP + 0.14, pts = [];
    for (let j = 0; j <= 8; j++)
      for (let l = -6; l <= 6; l++) {
        const u = j / 8, v = l / 6;
        const fringe = cos(13 * v + i), w = 0.82 + 2.19 * sin(1.94 * u);
        const r = 0.73 + u * (7.31 + 0.51 * fringe - 1.02 * v * v);
        const y = 21.7 + 9.4 * u - 6.6 * u * u + u * (0.65 * fringe + 0.76 * v * v + 0.32 * sin(a));
        const c = p.mix([0.98, 0.69, 0.16], CREAM, 0.33 + 0.55 * u);
        pts.push(g.vertex(add(g.radial(a, r, y), g.radial(a + 1.57, w * v, 0)), mul(c, 0.921 + 0.065 * fringe)));
      }
    return g.grid(8, 12, false, pts);
  });
  return [ovary, b.oval([0, 21, 0], 2.49, 2.72, [0.91, 0.76, 0.243], 9), ...lobes];
}
export function flower(male, t) {
  const core = male ? stamens() : pistil();
  const model = g.merge([...calyx(male ? 2.23 : 6.2, GREEN), ...core, ...[0, 1, 2, 3, 4].map((i) => petal(male, i, t))]);
  return { ...model, positions: mul(model.positions, 0.46 + 0.54 * t) };
}

// A narrow stem end, rounded belly and a small persistent blossom scar.
// The colour break spreads from the blossom end in irregular streaks.
export function fruit(q, s, c) {
  const r = q.r, h = q.h * 2.12, dry = life.dry(s), progress = life.progress(s);
  const rows = 36, cols = 60;
  const points = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols - 1; j++) {
      const a = -g.TAU * j / cols;
      const t = 0.5 + 0.5 * sin(3.139 * (i / rows - 0.5)), rib = cos(5 * a + 0.76 * t);
      const ripple = sin(15 * a + 7 * t) * cos(23 * t - 6 * a);
      const shape = (4 * t * (1 - t)) ** 0.429 * (0.845 + 0.397 * t - 0.19 * t * t + 0.031 * sin(4.1 * t - 1.42));
      const w = r * shape * (1 + 0.024 * rib + 0.011 * sin(3 * a + 5 * t) + (0.003 + 0.097 * dry) * ripple);
      const curve = g.radial(1.26, 0.106 * r * sin(PI * t), 0);
      const freckle = cos(a * 13 + 4.2 * t) * sin(7 * a - 9 * t);
      const cloud = 0.132 * sin(a * 3 + t * 3) + 0.076 * rib + 0.065 * freckle + 0.031 * ripple;
      const blush = max(0.0, min(1.0, 0.18 + 1.40 * t + cloud - 2.41 * (1 - progress)));
      const gold = p.mix(mul(c, [1.04, 1.23, 0.84]), mul(c, [1.036, 0.708, 0.64]), t);
      const young = p.mix([0.142, 0.32, 0.095], [0.49, 0.672, 0.154], 0.24 + 0.49 * t + cloud);
      const fresh = p.mix(young, gold, blush * blush * (3 - 2 * blush));
      const tint = mul(p.mix(fresh, BROWN, 0.92 * dry), 0.962 + 0.026 * rib + 0.026 * freckle + 0.019 * ripple);
      points.push(g.vertex(add(curve, g.radial(a, w, h * t)), b.paint(tint)));
    }
  const body = g.grid(rows, cols, true, points);
  const scar = b.oval([0, h, 0], r * 0.071, r * 0.029, BROWN, 10);
  const cap = calyx(r * 0.179, p.mix(GREEN, BROWN, dry));
  const model = g.merge([body, ...cap, scar]);
  return { ...model, positions: mul(model.positions, life.scale(s)) };
}
