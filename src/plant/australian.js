// Port of plant/australian.ls.
// TreeGen plants/australian-trees.js. First grow co-dominant leaders,
// then distribute the boughs between them, including the central stem.
import * as L from '../lambda/core.js';
import * as axis from './axes.js';
import * as m from '../botany/mesh.js';
import * as rng from '../botany/random.js';

function arm(p, trunk, phase, split, count, k, i) {
  const f = p?.form;
  const rank = i / count;
  const a = phase + (i * 2 * Math.PI) / count + rng.signed(p?.seed, k) * (0.22 + 0.24 * p?.irregularity);
  const t = L.truthy(f?.basal) ? 0.012 + 0.041 * rank : split + (1 - split) * rank * 0.64;
  const base = axis.at(trunk?.axis, t);
  const reach = p?.spread * p?.height * f?.reach * (1.09 - 0.29 * rank + 0.19 * rng.signed(p?.seed, k + 1));
  const top = f?.height - f?.drop * (1.14 - 0.87 * rank + 0.38 * rng.signed(p?.seed, k + 2));
  const rise = L.max(0.052 * p?.height, p?.height * top - base?.[1]);
  const delta = L.add(m.radial(a, reach, rise), [p?.lean * rise, 0.0, 0.0]);
  const radius = L.truthy(f?.basal)
    ? 0.67 + 0.14 * rng.signed(p?.seed, k + 3)
    : 0.58 - 0.29 * rank + 0.053 * rng.signed(p?.seed, k + 3);
  const branch = axis.limb(
    p,
    k + 4,
    base,
    delta,
    p?.radius * radius,
    18,
    16,
    1,
    (L.truthy(f?.basal) ? -0.118 : -0.056) * f?.bend,
    0.095
  );
  return {
    ...branch,
    fraction: t,
    heading: a,
    weight: radius * 0.55,
  };
}

export function scaffold(p, base) {
  const phase = rng.signed(p?.seed, base?.cursor) * Math.PI;
  const count = L.min(p?.form?.arms, p?.branches - 1);
  const split = L.min(0.85, p?.start / p?.form?.height);
  const arms = L.range(0, count - 1).map((i) => arm(p, base?.axes?.[0], phase, split, count, base?.cursor + 1 + i * 59, i));
  return {
    axes: [...base?.axes, ...arms],
    stems: [0, ...L.range(0, count - 1).map((i) => L.len(base?.axes) + i)],
    cursor: base?.cursor + 1 + 59 * count,
  };
}

export function bough(p, stem, slot, n, item) {
  const f = p?.form;
  const k = item?.k + 2;
  const count = Math.ceil((p?.branches - slot) / n);
  const order = L.idiv(item?.i, n);
  const u = (order + 0.53 + 0.18 * rng.signed(p?.seed, k)) / count;
  const split = L.min(0.85, p?.start / f?.height);
  const start = slot > 0 ? (L.truthy(f?.fill) ? 0.22 : 0.38) : split + 0.34 * (1 - split);
  const t = order === count - 1 ? 0.987 : start + (1 - start) * u;
  const base = axis.at(stem?.axis, t);
  const a =
    slot === 0 ? item?.a : stem?.heading + ((order + slot) % 2 === 1 ? 1 : -1) * (1.42 - u + 0.42 * rng.signed(p?.seed, k + 1));
  const q = slot === 0 ? k + 1 : k + 2;
  const span = p?.spread * p?.height;
  const reach = span * (slot === 0 ? 0.36 : 0.46) * (1.25 - 0.45 * u + rng.signed(p?.seed, q) * (0.16 + 0.21 * p?.irregularity));
  const x = base?.[0] - p?.lean * base?.[1] + 0.77 * reach * Math.cos(a);
  const z = base?.[2] + 0.77 * reach * Math.sin(a);
  const edge = L.min(1.0, Math.sqrt(x * x + z * z) / span);
  const fall = L.truthy(f?.fill) ? 0.45 : L.truthy(f?.basal) ? 0.32 : 0.29;
  const target = 0.93 - (1 - p?.start) * (fall * edge ** 2 + 0.215 * (1 - u));
  const top = target + rng.signed(p?.seed, q + 1) * (L.truthy(f?.fill) ? 0.068 : 0.108);
  const rise = (p?.height * top - base?.[1]) * (0.46 + 0.84 * p?.lift) * (slot === 0 ? 1.0 : 0.66 + 0.27 * u);
  return {
    fraction: t,
    a,
    reach,
    rise,
    edge,
    radius: L.or(stem?.weight, 0.39) * (1.26 - 0.74 * t),
  };
}
