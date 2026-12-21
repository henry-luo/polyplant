// Port of plant/evergreen.ls.
// Species with their own branch hierarchy in grow.js and monterey.js.
// These functions still use the shared limb, spray and attachment machinery.
import * as L from '../lambda/core.js';
import * as axis from './axes.js';
import * as m from '../botany/mesh.js';
import * as rng from '../botany/random.js';
import * as v from '../lambda/scene/camera.js';

function draw(p, k) {
  return rng.signed(p?.seed, k);
}

export function draws(p) {
  if (p?.coast != null) {
    return 54 + 185 * p?.forks;
  } else if (L.truthy(p?.parana)) {
    return 51 + 114 * p?.forks;
  } else {
    return 52 + 36 * p?.forks;
  }
}

function pad(p, fork, k, a, vigour, r, site, i) {
  const t = 0.41 + (i + 0.55 + 0.3 * draw(p, k)) * 0.065;
  const origin = axis.at(fork?.axis, t);
  const span = p?.height * (0.067 + 0.032 * draw(p, k + 2)) * (0.22 + 0.78 * vigour);
  const step = L.add(
    m.radial(a + 2.4 * i + 0.49 * draw(p, k + 1), span, span * (0.55 + 0.63 * draw(p, k + 3) - 0.32 * p?.coastalExposure)),
    L.mul(p?.coast, span * p?.coastalExposure * 0.52)
  );
  const twig = axis.limb(p, k + 4, origin, step, r * 0.053, 4, 3, 3, 0.08);
  return {
    ...twig,
    back: i + 1,
    fraction: t,
    spray: site,
  };
}

function lee(p, arm, crown, damage, a, u, k, i) {
  const t = (i + 0.52 + 0.32 * draw(p, k)) / p?.forks;
  const fraction = 0.36 + 0.63 * t;
  const origin = axis.at(arm?.axis, fraction);
  const angle = a + (i % 2 === 1 ? 1 : -1) * (1.28 - 0.74 * t + 0.4 * draw(p, k + 1));
  const exposure = p?.coastalExposure;
  const burn = damage + exposure * L.max(0.0, -v.dot(p?.coast, m.radial(angle))) * 0.23;
  const vigour = L.max(0.0, L.min(1.0, 1.3 - 1.58 * burn + 0.22 * draw(p, k + 2)));
  const span = p?.height * p?.spread * (0.21 + 0.13 * draw(p, k + 3)) * (0.52 + 0.48 * vigour);
  const rise = (crown - origin?.[1] + 0.05 * p?.height * draw(p, k + 4)) * (0.38 + 0.57 * vigour);
  const step = L.add(m.radial(angle, span, rise), L.mul(p?.coast, exposure * span * 0.74));
  const fork = axis.limb(p, k + 6, origin, step, arm?.radius * (0.49 - t * 0.32), 8, 8, 2, 0.13 * draw(p, k + 5));
  const site = {
    tint: 0.72 + 0.36 * u + 0.18 * draw(p, k + 31),
    cluster: axis.at(fork?.axis, 0.75),
    mult: vigour * 1.14,
  };
  return [
    {
      ...fork,
      fraction,
      back: 1 + 10 * i,
    },
    ...L.range(0, 8).map((j) => pad(p, fork, k + 32 + 17 * j, angle, vigour, arm?.radius, site, j)),
  ];
}

export function monterey(p, trunk, item) {
  const k = item?.k + 2;
  const u = item?.u;
  const a = item?.a;
  const h = p?.height;
  const exposure = p?.coastalExposure;
  const t = p?.start + u * (0.97 - p?.start);
  const origin = axis.at(trunk?.axis, t);
  const windward = L.max(0.0, -v.dot(m.radial(a), p?.coast));
  const damage = exposure * windward * (1.15 - 0.4 * u);
  const width = h * p?.spread * (0.67 + 0.37 * exposure) * (1 - 0.68 * u);
  const reach = width * (0.82 + p?.irregularity * 0.28 * draw(p, k)) * (1 - 0.58 * damage);
  const crown = h * (0.54 + 0.41 * u - exposure * (0.045 + 0.16 * u) + 0.065 * draw(p, k + 1));
  const rise = L.max(0.04 * h, (crown - origin?.[1]) * (0.31 + 0.72 * p?.lift) * (1 - 0.54 * damage));
  const step = L.add(m.radial(a, reach, rise), L.mul(p?.coast, width * exposure * (0.44 - 0.32 * windward)));
  const arm = axis.limb(
    p,
    k + 3,
    origin,
    step,
    p?.radius * (0.58 - 0.42 * u),
    16,
    L.truthy(p?.close) ? 26 : 16,
    1,
    0.08 * draw(p, k + 2) - 0.085,
    0.09
  );
  return [
    {
      ...arm,
      fraction: t,
    },
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = p?.forks - 1; i <= iEnd; i++) {
        for (const partValue of lee(p, arm, crown, damage, a, u, k + 52 + 185 * i, i)) items.push(partValue);
      }
      return items;
    })(),
  ];
}

function terminal(p, line, k, angle, f, i) {
  const t = i === 1 ? 1.0 : 0.7;
  const origin = axis.at(line?.axis, t);
  const step = m.radial(
    angle + (i - 1) * 1.17 + 0.32 * draw(p, k),
    p?.height * (0.041 + 0.016 * draw(p, k + 1)),
    p?.height * (0.025 + 0.015 * draw(p, k + 2))
  );
  const twig = axis.limb(p, k + 3, origin, step, p?.radius * 0.022, 3, 3, 3, -0.095);
  return {
    ...twig,
    fraction: t,
    back: i + 1,
    spray: {
      cluster: origin,
      tint: 0.82 + 0.36 * f,
      mult: 1.0,
    },
  };
}

function paired(p, arm, span, t, a, k, i) {
  const f = (L.idiv(i, 2) + 0.72) / p?.forks;
  const side = i % 2 === 1 ? 1 : -1;
  const fraction = L.truthy(p?.parana) ? 0.54 + 0.46 * f : f;
  const origin = axis.at(arm?.axis, fraction);
  const reach = L.truthy(p?.parana) ? p?.height * (0.04 + 0.092 * (1 - f)) : span * (0.31 - 0.21 * f) + p?.height * 0.012;
  const rise = L.truthy(p?.parana)
    ? p?.height * (0.052 + t * 0.01 + 0.029 * draw(p, k + 1)) + (arm?.axis?.[L.len(arm?.axis) - 1]?.[1] - origin?.[1]) * 0.59
    : reach * (0.13 - p?.droop * 0.61 + 0.33 * draw(p, k + 1));
  const step = m.radial(a + side * (0.51 + 0.69 * (1 - f) + 0.12 * draw(p, k)), reach, rise);
  const line = axis.limb(
    p,
    k + 2,
    origin,
    step,
    p?.radius * (L.truthy(p?.parana) ? 0.057 : 0.036),
    5,
    4,
    2,
    L.truthy(p?.parana) ? -0.12 : 0.085
  );
  if (L.truthy(p?.parana)) {
    return [
      {
        ...line,
        fraction,
        back: 1 + 4 * i,
      },
      ...L.range(0, 2).map((j) => terminal(p, line, k + 18 + 13 * j, a + side * 0.86, f, j)),
    ];
  } else {
    return [
      {
        ...line,
        fraction,
        back: 1 + i,
        spray: {
          cluster: origin,
          tint: 0.78 + 0.32 * f,
          mult: 1.15 - 0.4 * t,
        },
      },
    ];
  }
}

export function araucaria(p, trunk, item, offset) {
  const k = item?.k + 2;
  const i = item?.i;
  const tier = L.idiv(i, 5);
  const t = (tier + 0.48 + draw(p, k) * (L.truthy(p?.parana) ? 0.35 : 0.1)) / Math.ceil(p?.branches / 5);
  const a = offset + (i * 2 * Math.PI) / 5 + tier * 0.69 + draw(p, k + 1) * p?.irregularity * 0.58;
  const fraction = p?.start + (0.995 - p?.start) * t;
  const origin = axis.at(trunk?.axis, fraction);
  const span = p?.height * p?.spread * (L.truthy(p?.parana) ? 1.13 - 0.85 * t : (1 - t) ** 0.74) * (1 + 0.09 * draw(p, k + 2));
  const rise = L.truthy(p?.parana)
    ? (p?.height * (0.831 + t * 0.1) - origin?.[1]) * (0.52 + p?.lift)
    : span * (p?.lift - 0.34 + 0.11 * draw(p, k + 3));
  const step = L.add(m.radial(a, span, rise), L.truthy(p?.swept) ? [L.mul(span, 0.45), 0.0, 0.0] : m.ZERO);
  const start = k + (L.truthy(p?.parana) ? 3 : 4);
  const arm = axis.limb(
    p,
    start,
    origin,
    step,
    p?.radius * (L.truthy(p?.parana) ? 0.32 : 0.19) * (1 - 0.64 * t),
    15,
    8,
    1,
    L.truthy(p?.parana) ? -0.132 : -0.067
  );
  return [
    {
      ...arm,
      fraction,
    },
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 2 * p?.forks - 1; j <= jEnd; j++) {
        for (const partValue of paired(p, arm, span, t, a, start + 46 + j * (L.truthy(p?.parana) ? 57 : 18), j))
          items.push(partValue);
      }
      return items;
    })(),
  ];
}
// Monkey Puzzle foliage grows along the entire arm, including the
// segments between side forks. No independent spray leader is needed.

export function whorl(p, trunk, item, offset) {
  const i = item?.i;
  const u = item?.u;
  const k = item?.k + 2;
  const tier = L.idiv(i, 5);
  const t = (tier + 0.32) / Math.ceil(p?.branches / 5);
  const a = offset + (i * 2 * Math.PI) / 5 + tier * 0.54 + draw(p, k) * p?.irregularity * 0.24;
  const fraction = p?.start + (0.99 - p?.start) * t;
  const origin = axis.at(trunk?.axis, fraction);
  const reach = p?.height * p?.spread * (1 - t ** 2.37) * (0.98 + 0.134 * draw(p, k + 1));
  const delta = L.add(
    m.radial(a, reach, reach * (p?.lift - 0.49 + 0.35 * u - p?.droop * 0.4)),
    L.truthy(p?.swept) ? [L.mul(reach, 0.51), 0.0, 0.0] : m.ZERO
  );
  const main = axis.limb(p, k + 2, origin, delta, p?.radius * (0.19 - 0.11 * u), 21, 8, 1, -0.22);
  return [
    {
      ...main,
      fraction,
      spray: {
        scales: true,
        tint: 0.93,
      },
    },
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = p?.forks - 1; j <= jEnd; j++) {
        const q = k + 66 + 28 * j;
        const f = 0.23 + (0.72 * j) / p?.forks;
        const start = axis.at(main?.axis, f);
        const step = L.mul(
          m.radial(a + (j % 2 === 1 ? -1 : 1) * (0.993 + 0.27 * draw(p, q)), 1.0, 0.42 + p?.lift + 0.34 * draw(p, q + 1)),
          p?.height * (0.044 + 0.068 * (1 - u))
        );
        const tip = axis.limb(p, q + 2, start, step, p?.radius * 0.065, 8, 5, 2, -0.19);
        items.push({
          ...tip,
          back: j + 1,
          fraction: f,
          spray: {
            scales: true,
            tint: 0.93 + 0.17 * rng.draw(p?.seed, q + 27),
          },
        });
      }
      return items;
    })(),
  ];
}
