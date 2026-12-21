// Port of plant/yucca.ls.
// TreeGen grow.js dragonBranch, yuccaArm, aloeFork and rosette.
// Preserve depth-first grid order and the parent of every fork. The wood
// plan can be generated without knowing the number of leaves at a tip.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as rng from '../botany/random.js';
import * as axis from './axes.js';

export function draws(p, k) {
  if (L.truthy(p?.dragon)) {
    return 2 + 29 + 2 * ((2 * p?.forks - 1) * 15 - 1);
  } else if (L.truthy(p?.quiver)) {
    return 2 + 18 * (p?.forks >= 6 ? 15 : 7) - 1;
  } else {
    return 33 + 21 * (1 + Math.trunc(Math.floor(rng.draw(p?.seed, k + 32) * p?.forks * 0.72)));
  }
}

function spray(p, a, tilt) {
  return {
    rosette: true,
    a,
    tilt,
    owner: p?.growth != null ? p?.seed : null,
    brushSeed: p?.growth != null ? L.add(p?.seed, 893) : null,
  };
}

function divide(p, base, a, u, radius, span, n, k, back, fraction) {
  const aloe = p?.quiver;
  const h = p?.height;
  const reach = h * p?.spread * span;
  const y = L.truthy(aloe)
    ? h * (0.101 + 0.022 * rng.signed(p?.seed, k) + 0.07 * p?.lift) * (0.814 + 0.16 * n)
    : h * (0.057 + 0.016 * rng.signed(p?.seed, k) + 0.009 * u);
  const d = m.radial(a, reach, y);
  const b = L.truthy(aloe)
    ? axis.limb(p, k + 1, base, d, radius, 5, 7, 1, -0.074, 0.67)
    : axis.limb(p, k + 1, base, d, radius, 4, 6, 2, -0.065, 0.68);
  const leaf = L.truthy(aloe) ? n === 0 : n === 1;
  const node = {
    ...b,
    back,
    fraction,
    spray: L.truthy(leaf) ? spray(p, a, 0.24) : null,
  };
  const next = k + (L.truthy(aloe) ? 17 : 14);
  if (L.truthy(leaf)) {
    return {
      parts: [node],
      next,
    };
  } else {
    const tip = b?.axis?.[L.len(b?.axis) - 1];
    const amp = L.truthy(aloe) ? 0.97 + 0.27 * rng.signed(p?.seed, next) : 0.99 - 0.55 * rng.signed(p?.seed, next);
    const l = L.truthy(aloe) ? n - 1 : L.idiv(n, 2);
    const size = L.truthy(aloe) ? span * 0.612 : 0.095;
    const width = radius * (L.truthy(aloe) ? 0.72 : 0.68);
    const left = divide(p, tip, a - amp, u, width, size, l, next + 1, 1, 1.0);
    const other = L.truthy(aloe) ? 0.97 + 0.27 * rng.signed(p?.seed, left?.next) : 0.99 + 0.55 * rng.signed(p?.seed, left?.next);
    const right = divide(
      p,
      tip,
      a + other,
      u,
      width,
      size,
      L.truthy(aloe) ? n - 1 : n - l,
      left?.next + 1,
      1 + L.len(left?.parts),
      1.0
    );
    return {
      parts: [node, ...left?.parts, ...right?.parts],
      next: right?.next,
    };
  }
}

export function arm(p, trunk, item) {
  const a = item?.a;
  const u = item?.u;
  const k = item?.k + 2;
  const h = p?.height;
  const f = p?.start + ((L.truthy(p?.dragon) ? 0.986 : L.truthy(p?.quiver) ? 1.0 : 0.994) - p?.start) * u;
  const base = axis.at(trunk?.axis, f);
  if (L.truthy(p?.quiver)) {
    return divide(p, base, a, u, p?.radius * (0.41 - 0.12 * u), 0.503 * (1 - 0.75 * u), p?.forks >= 6 ? 3 : 2, k, null, f)?.parts;
  } else if (L.truthy(p?.dragon)) {
    const reach = h * p?.spread * (1 - 0.794 * u) * (0.704 + 0.094 * rng.signed(p?.seed, k) * p?.irregularity);
    const rise = h * (0.418 + 0.384 * u ** 0.913 + (p?.lift - 0.5) * 0.24) - base?.[1];
    const delta = L.add(m.radial(a, reach, rise), [L.truthy(p?.swept) ? L.mul(reach, 0.52) : 0.0, 0.0, 0.0]);
    const b = axis.limb(p, k + 1, base, delta, p?.radius * (0.49 - 0.24 * u), 9, 10, 1, -0.084, 0.64);
    const left = divide(p, b?.axis?.[9], a - 1.12, u, p?.radius * 0.21, 0.21, p?.forks, k + 29, 1, 1.0);
    const right = divide(p, b?.axis?.[9], a + 1.12, u, p?.radius * 0.21, 0.21, p?.forks, left?.next, 1 + L.len(left?.parts), 1.0);
    return [
      {
        ...b,
        fraction: f,
      },
      ...left?.parts,
      ...right?.parts,
    ];
  } else {
    const c = p?.cabbage;
    const span = h * p?.spread * (1.15 - 0.82 * u) * (0.88 + 0.33 * rng.signed(p?.seed, k));
    const rise = h * ((L.truthy(c) ? 0.15 : 0.053) + p?.lift * 0.19 + 0.089 * rng.signed(p?.seed, k + 1));
    const d = L.add(m.radial(a, span, rise), [L.truthy(p?.swept) ? L.mul(span, 0.43) : 0.0, 0.0, 0.0]);
    const b = axis.limb(
      p,
      k + 2,
      base,
      d,
      p?.radius * (L.truthy(c) ? 0.497 : 0.655),
      9,
      9,
      1,
      L.truthy(c) ? -0.093 : -0.17,
      0.78
    );
    const n = 1 + Math.trunc(Math.floor(rng.draw(p?.seed, k + 30) * p?.forks * 0.72));
    return [
      {
        ...b,
        fraction: f,
      },
      ...(() => {
        const items = [];
        for (let i = 0, iEnd = n - 1; i <= iEnd; i++) {
          const z = k + 31 + 21 * i;
          const t = 1 - (i / n) * 0.73;
          const angle = a + i * 2.4;
          const step = m.radial(
            angle,
            h * (0.044 + 0.1 * rng.draw(p?.seed, z)),
            h * (0.098 + (L.truthy(c) ? 0.109 : 0.17) * rng.draw(p?.seed, z + 1))
          );
          const tip = axis.limb(
            p,
            z + 2,
            axis.at(b?.axis, t),
            step,
            p?.radius * (L.truthy(c) ? 0.298 : 0.417),
            6,
            7,
            2,
            -0.09,
            0.77
          );
          items.push({
            ...tip,
            fraction: t,
            back: i + 1,
            spray: spray(p, angle, 0.29),
          });
        }
        return items;
      })(),
    ];
  }
}

export function plan(p, site, id, line, seed, k) {
  const n = Math.trunc(
    Math.floor(p?.density * (L.truthy(p?.dragon) ? 38 : L.truthy(p?.quiver) ? 68 : L.truthy(p?.cabbage) ? 142 : 172) + 0.5)
  );
  return {
    id,
    n,
    seed,
    tipPoint: line?.[L.len(line) - 1],
    tilt: site?.tilt,
    rosette: true,
    phase: L.truthy(p?.dragon) ? rng.draw(seed, k) * 2 * Math.PI : site?.a,
    k: L.truthy(p?.dragon) ? k + 1 : k,
    next: k + (L.truthy(p?.dragon) ? 1 + 5 * n : 4 * n) + p?.tileDraws * n,
  };
}

export function blade(p, s, i) {
  const t = i / s?.n;
  const k = s?.k + i * ((L.truthy(p?.dragon) ? 5 : 4) + p?.tileDraws);
  const a = s?.phase + i * (L.truthy(p?.dragon) ? 2.4 : 2.39996);
  const polar = L.truthy(p?.dragon)
    ? (1 - t) * 1.837 + p?.droop + 0.16 * rng.signed(s?.seed, k)
    : (L.truthy(p?.quiver) ? 1.42 : L.truthy(p?.cabbage) ? 1.85 : 2.025) * Math.sqrt(t) +
      p?.droop * 0.39 +
      0.092 * Math.sin(7 * a);
  const start = m.radial(a, Math.sin(polar), Math.cos(polar));
  const d = L.truthy(p?.dragon) ? start : m.unit(L.add(start, L.mul(m.radial(s?.phase), s?.tilt)));
  const dir = L.truthy(p?.cabbage) ? m.unit(L.sub(d, L.mul(m.UP, 0.81 * t ** 1.7))) : d;
  const dry = !L.truthy(p?.quiver) && !L.truthy(p?.dragon) && t > (L.truthy(p?.cabbage) ? 0.91 : 0.79) && p?.habit !== 'pruned';
  const size = L.truthy(p?.dragon)
    ? 2.12 + 0.46 * rng.signed(s?.seed, k + 1)
    : ((L.truthy(p?.quiver) ? 1.98 : L.truthy(p?.cabbage) ? 3.51 : 2.47) + 0.42 * rng.signed(s?.seed, k)) *
      (L.truthy(dry) ? 1.11 : 1.0);
  return {
    base: s?.tipPoint,
    dir: L.truthy(dry) ? m.unit(L.sub(dir, L.mul(m.UP, 1.04 + 1.7 * t))) : dir,
    side: m.radial(a + Math.PI / 2),
    size: size * p?.scale,
    width: p?.profile?.width,
    cluster: s?.tipPoint,
    tint: L.truthy(p?.dragon) ? 0.72 + 0.54 * t : 1.29 - 0.63 * t,
    dry: L.truthy(dry) && !L.truthy(p?.custom) && p?.shape === 'sword',
    shade: k + (L.truthy(p?.dragon) ? 2 : 1),
    t: 1.0,
  };
}
