// Port of plant/palms.ls.
// TreeGen grow.js and plants/fronds.js. Pin each pair to the sampled
// rachis. Recompute the tangent where each leaflet actually attaches.
import * as L from '../lambda/core.js';
import * as axis from './axes.js';
import * as m from '../botany/mesh.js';
import * as rng from '../botany/random.js';
import * as v from '../lambda/scene/camera.js';
import * as join from './junction.js';

export function height(p, lateral) {
  const s = p?.species;
  const t = p?.start;
  const h =
    s === 'Quindío Wax Palm'
      ? 0.79 + 0.13 * t
      : s === 'Traveller’s Tree'
        ? 0.348
        : s === 'Cuban Royal Palm'
          ? 0.698 + 0.133 * t
          : s === 'Canary Island Date Palm'
            ? 0.514 + 0.26 * t
            : s === 'California Fan Palm'
              ? 0.727 + 0.11 * t
              : s === 'Silver Tree Fern'
                ? 0.72
                : s === 'Doum Palm'
                  ? 0.29 + 0.22 * t
                  : 0.55 + 0.31 * t;
  const rise = p?.habit === 'charred' ? L.mul(h, 0.85) : h;
  if (lateral === 1) {
    return rise;
  } else {
    return L.max(0.18, L.sub(1, L.mul(L.sub(1, rise), lateral)));
  }
}

export function radius(p, t, end) {
  const s = p?.species;
  if (s === 'Canary Island Date Palm') {
    return 1.07 - 0.23 * t + 0.35 * t ** 10 + 0.172 * (1 - t) ** 9;
  } else if (s === 'Date Palm') {
    return 0.924 - 0.13 * t + 0.147 * t ** 8 + 0.18 * (1 - t) ** 8;
  } else if (L.truthy(p?.treeFern)) {
    return 0.91 + 0.36 * (1 - t) ** 5 + (s === 'Silver Tree Fern' ? 0.34 : 0.57) * t ** 8;
  } else if (s === 'Windmill Palm') {
    return 0.76 + 0.29 * t + 0.04 * Math.cos(76 * t);
  } else if (L.truthy(p?.fanPalm)) {
    return 1.04 - 0.28 * t + 0.149 * t ** 7 + 0.18 * (1 - t) ** 8;
  } else if (L.truthy(p?.traveller)) {
    return 0.98 - 0.16 * t + 0.35 * t ** 5;
  } else if (s === 'Coconut Palm') {
    return 0.87 - 0.22 * t + 0.36 * (1 - t) ** 8 + 0.178 * t ** 9;
  } else if (s === 'Chilean Wine Palm') {
    return 1.17 - 0.21 * t - 0.37 * t ** 5;
  } else if (L.truthy(p?.wax)) {
    return 1 - 0.34 * t + 0.14 * (1 - t) ** 9 + 0.12 * t ** 12;
  } else if (s === 'Cuban Royal Palm') {
    return 0.83 + 0.24 * Math.sin(1.23 * Math.PI * t) + 0.21 * (1 - t) ** 8 - 0.168 * join.smooth(t, 0.74, 0.84);
  } else {
    return end + (1 - end) * (0.93 - 0.29 * t + 0.13 * Math.cos(t * 8) + 0.038 * Math.sin(t * 80));
  }
}

export function canes(p, base, start) {
  const count = p?.feather?.canes;
  const stems = (() => {
    const items = [];
    for (let i = 1, iEnd = count - 1; i <= iEnd; i++) {
      const k = start + (i - 1) * 51;
      const a = i * 2.4 + 0.2 * rng.signed(p?.seed, k);
      const reach = p?.height * p?.spread * (0.29 + 0.24 * rng.draw(p?.seed, k + 1));
      const d = m.radial(a, reach, p?.height * p?.palmHeight * (1 - (0.53 * i) / count));
      const b = axis.limb(p, k + 2, axis.at(base?.[0]?.axis, 0.01), d, p?.radius * 0.84, 16, 9, 1, -0.11, 0.82);
      items.push({
        ...b,
        fraction: 0.01,
      });
    }
    return items;
  })();
  return {
    axes: [...base, ...stems],
    stems: [0, ...L.range(0, count - 2).map((i) => L.len(base) + i)],
    cursor: start + (count - 1) * 51,
  };
}

export function draws(p) {
  return L.truthy(p?.fanPalm) ? 32 : L.truthy(p?.traveller) ? 39 : L.truthy(p?.wax) || p?.feather != null ? 71 : 58;
}

export function frond(p, trunk, stem, item) {
  const h = p?.height;
  const a = item?.a;
  const u = item?.u;
  const k = item?.k + 2;
  const f = p?.feather;
  const w = p?.wax;
  const t = L.truthy(w) ? 0.976 + 0.024 * u : f != null ? 0.96 + 0.039 * u : 0.914 + 0.086 * u;
  const origin = axis.at(trunk?.axis, t);
  const j = rng.signed(p?.seed, k);
  const r = rng.signed(p?.seed, k + 1);
  const bearing =
    L.truthy(p?.staged) &&
    L.inn(p?.species, ['Coconut Palm', 'High Plateau Coconut', 'Canary Island Date Palm', 'Solitary Açaí Palm']);
  const lift = L.truthy(bearing) ? 0.47 * (1 - u) ** 2 : 0.0;
  const angle = L.truthy(w)
    ? (u - 0.38) * 2.25 + (p?.lift - 0.5) * 0.9 + j * 0.12
    : f != null
      ? f?.low + (f?.high - f?.low) * u + 0.72 * (p?.lift - 0.54) - 0.42 * (p?.droop - 0.41) + 0.124 * j + lift
      : 0.0;
  const span =
    h *
    p?.spread *
    (L.truthy(w)
      ? 1.02 + 0.08 * r - 0.18 * u
      : f != null
        ? (1.02 - 0.29 * u ** 3) * (1 + 0.086 * r)
        : (1.04 - 0.49 * u) * (0.89 + 0.17 * j));
  const dy = f != null || L.truthy(w) ? span * Math.sin(angle) : p?.span * ((u - 0.54) * 0.44 + p?.lift * 0.22 - p?.droop * 0.16);
  const arch = L.truthy(w)
    ? (0.1 + 0.32 * p?.droop) * (1 - 0.75 * u)
    : f != null
      ? f?.arch * (0.69 + 0.76 * p?.droop) * (1 - 0.82 * u * u)
      : 0.18 + 0.18 * p?.droop;
  const curved = L.truthy(w) ? w : f != null;
  const line = axis.limb(
    p,
    L.truthy(curved) ? k + 2 : k + 1,
    origin,
    m.radial(a, span * Math.cos(angle), dy),
    p?.radius * L.or(f?.stalk, 0.24),
    L.truthy(curved) ? 22 : 18,
    7,
    1,
    arch,
    f != null ? 0.055 : 0.0
  );
  const pairs = Math.trunc(
    Math.floor(
      p?.density *
        (L.truthy(w)
          ? 42 + 3 * p?.forks
          : L.truthy(p?.treeFern)
            ? 12 + p?.forks
            : f != null
              ? 41 + 2 * p?.forks
              : 26 + 2 * p?.forks) +
        0.5
    )
  );
  return [
    {
      ...line,
      stem,
      fraction: t,
      spray: {
        frond: true,
        a,
        u,
        n: 2 * pairs,
        cluster: origin,
        seed: p?.growth == null ? null : L.add(p?.seed, 893),
      },
    },
  ];
}

export function leaflet(p, s, i) {
  const n = L.idiv(s?.n, 2);
  const row = L.idiv(i, 2);
  const sign = i % 2 === 0 ? -1 : 1;
  const k = s?.k + (6 + p?.tileDraws) * i;
  const f = p?.feather;
  const w = p?.wax;
  const q = rng.draw(s?.seed, k);
  const j = rng.signed(s?.seed, k + 1);
  const r = rng.signed(s?.seed, k + 2);
  const t =
    f == null
      ? 0.105 + ((L.truthy(w) ? 0.89 : 0.891) * (row + q)) / n
      : f?.start + (0.992 - f?.start) * ((row + 0.5) / n + (0.14 * (sign + 2 * q - 1)) / n);
  const common = {
    base: axis.at(s?.line, t),
    t,
    shade: k + 3,
    width: p?.profile?.width,
    cluster: s?.cluster,
  };
  if (f == null) {
    const pitch = L.truthy(w) ? s?.u * 1.1 - 1.72 * p?.droop - t * 0.3 + j * 0.19 : 0.26 - p?.droop * (1.3 - t) + j * 0.17;
    const a = s?.a + sign * (L.truthy(w) ? 1.49 - 0.91 * t : 1.22 - 0.88 * t);
    const factor = L.truthy(w)
      ? (0.63 + 2.67 * Math.sin(Math.PI * t) ** 0.63) * (1 + r * 0.13)
      : (0.98 + 2.8 * Math.sin(t * Math.PI) ** 0.68) * (1 + r * 0.16);
    return {
      ...common,
      dir: m.unit(m.radial(a, 1.0, pitch)),
      side: m.radial(s?.a, 1.0, L.truthy(w) ? 0.19 : 0.16),
      size: p?.scale * factor,
      tint: (L.truthy(w) ? 0.77 : 0.78) + 0.35 * s?.u,
    };
  } else {
    const z = L.min(L.len(s?.line) - 2, Math.trunc(Math.floor(t * (L.len(s?.line) - 1))));
    const h = (row + 0.5) / n;
    const along = m.unit(L.sub(s?.line?.[z + 1], s?.line?.[z]));
    const lateral = [-Math.sin(s?.a), 0.0, Math.cos(s?.a)];
    const normal = m.unit(v.cross(lateral, along));
    const bank = f?.pitch + f?.scatter * j - 0.43 * p?.droop * t;
    const sweep = L.truthy(p?.treeFern) ? 0.18 + 0.59 * h : 0.26 + 0.89 * h * h;
    const d = m.unit(L.add(L.add(L.mul(lateral, sign * Math.cos(bank)), L.mul(normal, Math.sin(bank))), L.mul(along, sweep)));
    const shape = Math.sin(Math.PI * h) ** (L.truthy(p?.treeFern) ? 0.75 : 0.62);
    const size = p?.scale * (L.truthy(p?.treeFern) ? 0.48 + 4.68 * shape : 0.62 + 2.47 * shape) * (1 + r * 0.088);
    return {
      ...common,
      dir: d,
      side: m.unit(L.sub(along, L.mul(d, v.dot(along, d)))),
      size,
      tint: 0.81 + s?.u * 0.33,
    };
  }
}
