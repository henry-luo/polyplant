// Port of home_flora/shrub_organs.ls: TreeGen plants/shrub.js. Plan flower
// and fruit cards in leaf-stream order. Each blade reserves its three tint
// and curl draws at shade.
import * as rng from '../botany/random.js';
import * as m from '../botany/mesh.js';
import * as v from '../lambda/scene/camera.js';
import { add, sub, mul, neg, raise, error } from '../lambda/core.js';

const PI = Math.PI;
const HEADS = { sphere: 58, spire: 13, panicle: 14, candle: 34, globe: 23, flat: 21, protea: 56, single: 3, cluster: 5 };
const CHANCE = { pendant: 0.78, sphere: 0.18, protea: 0.1, candle: 0.085, single: 0.87, spire: 0.88 };
const TIP = { berries: [3, 0.81, 0.45], bells: [3, 0.48, 0.48], trumpets: [3, 0.48, 0.48],
  lantern: [3, 0.32, 0.48], rays: [2, 0.55, 0.48], lacecap: [3, 0.41, 0.5], bracts: [4, 0.89, 1.0],
  pincushion: [4, 0.64, 0.46], rings: [3, 0.83, 0.46], cylinder: [3, 0.83, 0.46], calotropis: [0, 0.48, 1.0] };
const petal = (s, k, base, dir, side, size, width, light, tile = null) =>
  ({ role: 'flower', base, dir, side, size, width, cluster: s.tip, shade: k, t: 1.0, tile, tint: s.tint * light });
const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
function flower(s, i) {
  const f = s.kind, n = HEADS[f], t = (i + 0.5) / n, k = s.k + 6 * i;
  const a = i * 2.4 + s.bearing + 0.18 * rng.signed(s.seed, k);
  const scale = s.scale;
  let shape;
  if (f === 'sphere') {
    const y = 2 * t - 1;
    shape = { dir: m.radial(a, Math.sqrt(1 - y * y), y), pos: mul(m.UP, s.drop > 0 ? -s.drop : 0.88),
      size: 1.12, width: s.drop > 0 ? 0.499 : 0.226 };
  } else if (['candle', 'panicle', 'spire'].includes(f))
    shape = { dir: m.radial(a, 1.0, 0.34), pos: mul(m.UP, t * (f === 'candle' ? 3.3 : 2.1)),
      size: f === 'candle' ? 1.04 : f === 'spire' ? 0.62 : 1.45 - 0.68 * t };
  else if (f === 'protea') {
    const core = i < 30;
    const r = core ? Math.sqrt(i / 30) * 0.88 : 0.86 + (0.38 * (i - 30)) / 26;
    shape = { dir: m.radial(a, core ? 0.09 : 0.15 + (0.5 * (i - 30)) / 26, 1.0), pos: m.radial(a, r),
      size: core ? 2.1 - 0.52 * r * r : 1.83, width: core ? 0.112 : 0.234, tile: core ? 1 : 0 };
  } else {
    const dir = m.radial(a, 1.0, f === 'flat' ? 2.0 : 1.5 - t * 1.4);
    shape = { dir, pos: f === 'single' ? m.ZERO : add(mul(dir, Math.sqrt(t) * (['globe', 'flat'].includes(f) ? 1.37 : 0.96)),
      mul(m.UP, f === 'flat' ? 0.69 - 0.34 * t : 1.16 * (1 - t))),
      size: f === 'globe' ? 0.98 : f === 'flat' ? 1.01 : f === 'single' ? 1.42 : 1.24 };
  }
  const dir = m.unit(shape.dir);
  const side = m.rotate(m.radial(a + PI / 2), dir, 0.46 * rng.signed(s.seed, k + 1));
  return petal(s, k + 3, add(s.tip, mul(add(shape.pos, mul(m.UP, 0.08)), scale)), dir, side,
    scale * shape.size * (1 + 0.19 * rng.signed(s.seed, k + 2)), shape.width ?? 0.55, 1.24, shape.tile ?? null);
}
function head(s) {
  const drop = s.profile.flowerDrop ?? 0.0;
  const f = s.kind;
  const scale = s.unit * (f === 'single' ? 1.56 : f === 'spire' ? 1.84 : f === 'panicle' ? 1.32 : 1.0);
  const stem = drop > 0 ? [petal(s, s.k, s.tip, neg(m.UP), m.radial(s.bearing), scale * drop, 0.036, 1.0, 0)] : [];
  const spec = { ...s, scale, drop, k: s.k + 3 * stem.length };
  return [...stem, ...range(0, HEADS[f] - 1).map((i) => flower(spec, i))];
}
function berries(s) {
  const bunch = s.profile.berries, count = s.profile.nodes;
  const out = [];
  for (let n = 0; n <= count - 1; n++)
    for (let i = 0; i <= bunch - 1; i++)
      for (let plane = 0; plane <= 1; plane++) {
        const k = s.k + (n * bunch + i) * 7, a = s.angle + 2.4 * i + n, t = 1 - n * 0.205;
        const dir = m.unit(m.radial(a, 1.0, count === 1 ? 0.78 - 0.087 * i : -0.36 + 0.22 * (i % 3)));
        const side = m.rotate(m.radial(a + PI * 0.5), dir, (plane * PI) / 2);
        const size = s.unit * (bunch < 4 ? 1.04 : 0.676) * (1 + 0.12 * rng.signed(s.seed, k));
        out.push({ ...petal(s, k + 1 + plane * 3, m.at(s.line, t), dir, side, size, 0.415, 1.29, i % 2),
          role: 'fruit', origin: 'flower', plane, t });
      }
  return out;
}
function pendant(s) {
  const a = s.bearing, k = s.k + 3;
  const down = m.unit([0.09 * rng.signed(s.seed, s.k), -1.0, 0.09 * rng.signed(s.seed, s.k + 1)]);
  const side = m.radial(a + rng.signed(s.seed, s.k + 2));
  const length = (s.profile.tubeLength ?? 1.08) * s.unit;
  const base = add(s.tip, mul(down, length));
  if (s.profile.funnel != null)
    return [0, 1, 2].map((i) => petal(s, k + 3 * i, s.tip, down, m.radial(a + (i * PI) / 3), length, s.profile.funnel, 1.37, 0));
  const stem = s.profile.tubeLength != null ? [side, m.unit(v.cross(side, down))] : [side];
  const offset = k + stem.length * 3;
  return [...stem.map((d, i) => petal(s, k + i * 3, s.tip, down, d, length + s.unit * 0.07, 0.07, 1.0, 0)),
    ...[0, 1, 2, 3].flatMap((i) => {
      const out = m.unit(add(m.radial(a + (i * PI) / 2), mul(down, 0.68))), tangent = m.radial(a + ((i + 1) * PI) / 2);
      return [petal(s, offset + i * 6, base, out, tangent, s.unit * 1.17, 0.22, 1.42, 0),
        petal(s, offset + i * 6 + 3, base, m.unit(add(down, mul(out, 0.29))), tangent, s.unit * 1.25, 0.32, 1.58, 1)];
    })];
}
function station(s, t) {
  const spike = s.profile.bellSpike;
  return add(s.tip, m.radial(s.angle, s.scale * (truthy(spike) ? 0.48 : 1.8) * t,
    s.scale * (truthy(spike) ? 2.6 * t : 0.48 * Math.sin(PI * t) - 0.98 * t * t)));
}
function truthy(x) {
  return x != null && x !== false && x !== '';
}
function tubes(s) {
  const bell = s.kind === 'bells', n = bell ? 10 : 6;
  const spec = { ...s, scale: s.unit * (s.profile.bellScale ?? 1.0) };
  return range(0, n - 1).flatMap((i) => {
    const t = (i + 1) / n, k = s.k + i * (bell ? 9 : 7);
    const point = bell ? station(spec, t) : s.tip;
    const prev = bell ? station(spec, i / n) : null;
    const ray = m.radial(s.angle + 2.4 * i);
    const dir = m.unit(bell ? sub(ray, mul(m.UP, truthy(s.profile.bellSpike) ? 0.52 : 1.8))
      : add(ray, m.radial(s.angle, 0.65, 0.2 + 0.93 * t)));
    const cross = m.unit(v.cross(dir, m.UP));
    const size = spec.scale * (bell ? 0.84 - 0.28 * t : 1.6 + 0.32 * rng.signed(s.seed, k));
    return [...(bell ? [petal(s, k, prev, m.unit(sub(point, prev)), m.radial(s.angle + PI / 2), m.norm(sub(point, prev)) * 1.1, 0.086, 1.0, 1)] : []),
      ...[0, 1].map((plane) => petal(s, k + (bell ? 3 : 1) + 3 * plane, point, dir, m.rotate(cross, dir, (plane * PI) / 2),
        size, bell ? 0.34 : 0.24, 1.26, bell ? 0 : plane))];
  });
}
function cluster(s) {
  const f = s.kind;
  if (s.profile.berries != null) return berries(s);
  if (f === 'pendant') return pendant(s);
  if (['bells', 'trumpets'].includes(f)) return tubes(s);
  if (f === 'rays') return rays(s);
  if (f === 'bracts') return bracts(s);
  if (f === 'lacecap') return lacecap(s);
  if (f === 'pincushion') return cushion(s);
  if (f === 'lantern') return lantern(s);
  if (['rings', 'cylinder'].includes(f)) return whorls(s);
  if (f === 'calotropis') return milkweed(s);
  if (f === 'capparis') return caper(s);
  if (HEADS[f] != null) return head(s);
  raise(error('Unsupported flowering shoot ' + f));
}
export function grow(p, line, site, seed, k) {
  const kind = p.shrub.bloom;
  const sparse = p.variant === 'sparse';
  const gate = TIP[kind] ?? null;
  const spec = { ...site, line, tip: line[line.length - 1], unit: p.scale * (p.shrub.flowerScale ?? 1.0),
    seed, k: k + 1, profile: p.shrub, kind };
  const threshold = kind === 'capparis' ? p.density * (sparse ? 0.035 : 0.137)
    : gate != null ? gate[1] * p.density * (sparse ? gate[2] : 1.0)
    : (CHANCE[kind] ?? 0.26) * (0.34 + site.v) * p.density * (sparse ? 0.48 : 1.0) * (p.shrub.flowerFrequency ?? 1.0);
  if (kind === 'forsythia')
    return [1, 2, 3, 4, 5].reduce((acc, i) => bud(spec, acc, i, p.density * (sparse ? 0.32 : 0.82)), { organs: [], next: k });
  if (kind == null || (gate != null && site.shoot < gate[0]) || (['rings', 'cylinder'].includes(kind) && site.spike == null)) return { organs: [], next: k };
  if (rng.draw(seed, k) > threshold) return { organs: [], next: k + 1 };
  const group = cluster(spec);
  return { organs: group, next: group[group.length - 1].shade + 3 };
}

function rays(s) {
  const a = s.angle + rng.signed(s.seed, s.k);
  const dir = m.unit(m.radial(a, 1.0, 0.33 + 0.6 * rng.signed(s.seed, s.k + 1)));
  const side = m.unit(v.cross(dir, m.UP));
  return [petal(s, s.k + 2, s.tip, m.UP, side, s.unit * 2.75, 0.05, 1.0, 1),
    petal(s, s.k + 5, add(s.tip, mul(m.UP, s.unit * 2.39)), dir, side, s.unit * 1.57, 0.53, 1.44, 0)];
}
const lacecap = (s) => range(0, 23).flatMap((i) => {
  const rim = i >= 16, k = s.k + 6 * i;
  const a = s.angle + (rim ? (i * PI) / 4 : i * 2.4), side = m.radial(a + PI / 2);
  const d = mul(m.radial(a, rim ? 1.29 : 0.98 * Math.sqrt(i / 16), rim ? 0.48 : 0.82 - i * 0.016), s.unit);
  return [petal(s, k, s.tip, m.unit(d), side, m.norm(d) * 1.04, 0.037, 1.0, 1),
    petal(s, k + 3, add(s.tip, d), m.UP, side, s.unit * (rim ? 1.45 : 0.71), 0.52, 1.31, 0)];
});
const cushion = (s) => range(0, 36).flatMap((i) => {
  const t = Math.sqrt((i + 0.5) / 37), k = s.k + i * 10;
  const a = s.angle + 2.4 * i, side = m.radial(a + PI / 2), first = m.unit(m.radial(a, 1.63 * t, 1.0));
  const joint = add(s.tip, mul(first, s.unit * 0.89)), second = m.unit(m.radial(a, 0.39 * t, 1.0));
  const length = s.unit * (0.964 + 0.18 * rng.signed(s.seed, k + 3));
  return [petal(s, k, s.tip, first, side, s.unit * 0.934, 0.134, 1.0, 0),
    petal(s, k + 4, joint, second, side, length, 0.094, 1.23, 0),
    petal(s, k + 7, add(joint, mul(second, length * 0.89)), second, side, s.unit * 0.284, 0.424, 1.47, 1)];
});
function lantern(s) {
  const down = m.unit(m.radial(s.angle, 0.23, -1.0));
  return range(0, 23).map((i) => {
    const t = i / 24;
    const d = m.unit(add(m.radial(i * 2.4 + s.angle), mul(down, 0.46))), side = m.unit(v.cross(d, down));
    return petal(s, s.k + 3 * i, add(s.tip, mul(down, s.unit * (0.44 + 2.5 * t))), d, side,
      s.unit * (t < 0.62 ? 0.96 : 0.64), 0.29, 1.4, t < 0.62 ? 0 : 1);
  });
}
const bracts = (s) => range(0, 9).map((i) => {
  const a = s.angle + 2.4 * i;
  return petal(s, s.k + i * 3, s.tip, m.unit(m.radial(a, 1.0, 0.04 + 0.083 * i)), m.radial(a + PI / 2),
    s.unit * (2.24 - 0.138 * i), 0.314, 1.0, i % 2);
});

function whorls(s) {
  const ring = s.kind === 'rings';
  const axis = m.unit(m.radial(s.angle, ring ? 0.22 : 0.79, 1.0));
  const side = m.radial(s.angle + PI / 2);
  const count = ring ? 36 : 64;
  return range(0, count - 1).map((i) => {
    const t = ring ? 0.2 + 0.34 * Math.trunc(i / 12) : 0.09 + (0.9 * i) / 64;
    const k = s.k + i * 4, ray = m.unit(add(m.rotate(side, axis, 2.4 * i), mul(axis, ring ? 0.43 : 0.13)));
    const size = s.unit * (ring ? 1.36 : 0.89) * (1 + 0.14 * rng.signed(s.seed, k));
    return { ...petal(s, k + 1, m.at(s.spike, t), ray, m.unit(v.cross(ray, axis)), size, ring ? 0.16 : 0.096, 1.38, 0), t };
  });
}
const milkweed = (s) => range(0, 7).map((i) => {
  const a = s.angle + 2.4 * i, t = 1 - i * 0.012;
  return { ...petal(s, s.k + 3 * i, m.at(s.line, t), m.unit(m.radial(a, 1.0, 0.39 + i * 0.26)), m.radial(a + PI / 2),
    s.unit * 0.64, 0.51, 1.45), cluster: s.cluster, t };
});
function caper(s) {
  const dir = m.unit(m.radial(s.angle, 1.0, 0.58 + rng.signed(s.seed, s.k)));
  const side = m.radial(s.angle + PI / 2);
  return [0, 1].map((i) => ({ ...petal(s, s.k + 1 + 3 * i, m.at(s.line, 0.76), dir, m.rotate(side, dir, (i * PI) / 2), s.unit * 1.11, 0.49, 1.49, i),
    cluster: s.cluster, t: 0.76 }));
}
function bud(s, acc, node, threshold) {
  const k = acc.next, t = node / 5;
  const a = s.angle + node * 2.4;
  if (rng.draw(s.seed, k) > threshold) return { ...acc, next: k + 1 };
  const axis = m.unit(m.radial(a, 1.0, 0.34 * rng.signed(s.seed, k + 1)));
  const side = m.radial(a + PI / 2);
  const pos = m.at(s.line, t);
  const petals = [0, 1, 2, 3].map((i) => {
    const ray = m.unit(add(m.rotate(side, axis, (i * PI) / 2), mul(axis, 0.62)));
    return { ...petal(s, k + 2 + 3 * i, pos, ray, m.unit(v.cross(axis, ray)), s.unit * 0.95, 0.31, 1.0, i % 2), cluster: pos, t };
  });
  return { organs: [...acc.organs, ...petals], next: k + 14 };
}
